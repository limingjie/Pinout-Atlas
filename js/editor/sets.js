// Function sets: chips, set popup, set library popup and
// unused-set cleanup (repo-structure Phase 2, split from app.js).
import { DEFAULT_SETS } from "../data.js";
import { $, DD_SVG, groupedColors, lastSnapAt, render, setLastSnapAt, state, syncCtl, undo } from "../app.js";
import { closePopup, phoneView, showConfirm, showPopup } from "./popups.js";
import { attachBlockInteraction, chipLabel, makeDropPlaceholder, movePlaceholder, placeholderCovered } from "./blockint.js";
import { buildPins, caret, lastUsedSet } from "./pins.js";

export let selectedSet = 0;
export const setSelectedSet = i => { selectedSet = i; };
function parseHex(v) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map(c => c + c).join("") : m[1];
  return "#" + h.toLowerCase();
}
function makeColorDropdown(label, get, set) {
  const wrap = document.createElement("span"); wrap.className = "colorWrap";
  const top = document.createElement("span"); top.className = "colorTopLabel";
  top.textContent = label;
  const ctl = document.createElement("span"); ctl.className = "colorCtl";
  const sw = document.createElement("span"); sw.className = "sw";
  const hex = document.createElement("input");
  hex.className = "hexInput"; hex.spellcheck = false;
  hex.setAttribute("aria-label", `${label} color hex`);
  const btn = document.createElement("button"); btn.type = "button";
  btn.className = "caret ddHandle";
  btn.innerHTML = DD_SVG;
  btn.setAttribute("aria-label", `${label} color palette`);
  const menu = document.createElement("span"); menu.className = "colorMenu";
  menu.hidden = true;
  const paint = () => {
    sw.style.background = get();
    if (document.activeElement !== hex)
      hex.value = get().toUpperCase();
    hex.classList.remove("invalid");
    hex.removeAttribute("aria-invalid");
    menu.querySelectorAll(".swatch").forEach(el =>
      el.classList.toggle("on", el.dataset.c === get()));
    const picker = menu.querySelector('input[type="color"]');
    if (picker) picker.value = get();
  };
  hex.addEventListener("input", () => {
    const v = parseHex(hex.value);
    hex.classList.toggle("invalid", !v);
    hex.setAttribute("aria-invalid", String(!v));
    if (v) { set(v); sw.style.background = v;
      menu.querySelectorAll(".swatch").forEach(el =>
        el.classList.toggle("on", el.dataset.c === v)); }
  });
  hex.addEventListener("blur", paint); // normalize / revert invalid
  hex.addEventListener("keydown", e => {
    e.stopPropagation();
    if (e.key === "Enter") { e.preventDefault(); hex.blur(); }
    if (e.key === "Escape") { hex.value = get().toUpperCase(); hex.blur(); }
  });
  hex.addEventListener("pointerdown", e => e.stopPropagation());
  for (const c of groupedColors()) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "swatch"; b.dataset.c = c;
    b.style.background = c; b.dataset.tip = c.toUpperCase();
    b.setAttribute("aria-label", c.toUpperCase());
    b.addEventListener("click", () => { set(c); menu.hidden = true;
      wrap.classList.remove("menuOpen"); paint(); });
    menu.appendChild(b);
  }
  const custom = document.createElement("label"); custom.className = "customColor";
  custom.innerHTML = `Custom <input type="color" value="${get()}">`;
  custom.querySelector("input").addEventListener("input", e => { set(e.target.value); paint(); });
  menu.appendChild(custom);
  // The whole control opens the palette (swatch, hex field or
  // chevron); typing a hex still applies live.
  const toggleMenu = force => {
    const was = menu.hidden;
    document.querySelectorAll(".colorMenu").forEach(m => m.hidden = true);
    document.querySelectorAll(".colorWrap.menuOpen")
      .forEach(w => w.classList.remove("menuOpen"));
    menu.hidden = force !== undefined ? !force : !was;
    wrap.classList.toggle("menuOpen", !menu.hidden);
  };
  btn.addEventListener("click", e => { e.stopPropagation(); toggleMenu(); });
  sw.addEventListener("click", e => { e.stopPropagation(); toggleMenu(); });
  hex.addEventListener("click", e => { e.stopPropagation(); if (menu.hidden) toggleMenu(true); });
  ctl.append(sw, hex, btn);
  wrap.append(top, ctl, menu); paint();
  return wrap;
}
/* Function-set removal (2026-12-22, prototype cleanup-titlebar-
   sequence, user: broom in title bar, plain lock, confirm): a set
   in use by any block (functions + badges, greyed beyond-count
   pins and hidden Pin 0 data included; synthesized EP GND counts
   as Ground in use) cannot be removed at all — no silent
   reassignment to another set. Unused sets are removed singly
   (x zone / popup Delete) or all at once via the broom cleanup
   in the Function Sets title bar, after confirmation. */
function setUsage(name) {
  let fn = 0, badge = 0;
  for (const pin of state.pins || []) for (const b of pin.rows.flat())
    if (b.cat === name) { if (b.badge) badge++; else if (b.label) fn++; }
  if (name === "Ground" && state.ep && !state.pins.some(p => p.n === 0)) fn++;
  return { fn, badge, total: fn + badge };
}
function unusedSets() {
  if (!state.sets?.length) return [];
  const unused = state.sets.filter(s => !setUsage(s.name).total);
  // Always keep at least one set: if none is used, keep the selected.
  return unused.length === state.sets.length
    ? unused.filter(s => s !== state.sets[selectedSet]) : unused;
}
export function syncCleanupBtn() {
  const btn = $("cleanupSetsBtn"); if (!btn || !state.sets) return;
  const n = unusedSets().length;
  const badge = $("cleanupSetsBadge");
  const label = n ? `Clean Up ${n} Unused Set${n === 1 ? "" : "s"}`
    : "No Unused Sets";
  syncCtl(btn, { disabled: !n, tip: label, label });
  syncCtl(badge, { hidden: !n, text: n });
}
/* One confirm-dialog builder (morning suggestion 3): every modal
   confirm goes through showConfirm, so the backdrop, Esc handling,
   button order (Cancel, then the primary action) and safe-default
   focus can never drift apart between dialogs. `body` is a string
   (rendered as one .modalNote paragraph), a DOM node, or an array
   mixing both, appended in order between the title and the buttons.
   onConfirm receives close() so each caller keeps its own
   close/action ordering; returnFocus is the element refocused on
   close. */
export function openCleanupConfirm() {
  const unused = unusedSets();
  if (!unused.length) return;
  const list = document.createElement("div"); list.className = "modalList";
  for (const s of unused) {
    const row = document.createElement("div"); row.className = "modalRow";
    const dot = document.createElement("span"); dot.className = "modalDot";
    dot.style.background = s.bg;
    const name = document.createElement("span"); name.textContent = s.name;
    row.append(dot, name); list.appendChild(row);
  }
  showConfirm({
    title: `Clean up ${unused.length} unused set${unused.length === 1 ? "" : "s"}?`,
    body: [list, "Chart and legend will not change. One undo step restores " +
      (unused.length === 1 ? "it." : `all ${unused.length}.`)],
    confirmLabel: "Clean Up",
    returnFocus: $("cleanupSetsBtn"),
    onConfirm: close => {
      const keep = state.sets[selectedSet];
      const gone = new Set(unused.map(s => s.name));
      state.sets = state.sets.filter(s => !gone.has(s.name));
      selectedSet = Math.max(0, state.sets.indexOf(keep));
      setLastSnapAt(0); // cleanup is exactly one undo step, never coalesced
      close(); buildSets(); render();
    }
  });
}
function openSetPopup(i, anchor, isNew) {
  const cur = state.sets[i];
  let prevName = cur.name;
  showPopup(anchor, pop => {
    pop.classList.add("setPopup"); // narrower than the block popup
    const preview = document.createElement("div"); preview.className = "setPreview";
    const input = document.createElement("input"); input.value = cur.name;
    input.className = "plainInput"; // same plain shell as the block popup
    input.placeholder = "set name";
    const paint = () => {
      preview.style.background = cur.bg; preview.style.color = cur.fg;
      preview.textContent = input.value.trim() || "SET";
    };
    const apply = () => { paint(); buildSets(); buildPins(); render(); };
    const row = document.createElement("div"); row.className = "popEditRow";
    row.append(
      makeColorDropdown("Background", () => cur.bg, v => { cur.bg = v; apply(); }),
      makeColorDropdown("Text", () => cur.fg, v => { cur.fg = v; apply(); }));
    const nameNote = document.createElement("div"); nameNote.className = "muted";
    input.addEventListener("input", () => {
      const name = input.value.trim();
      // Duplicate/empty names would corrupt block->set references:
      // preview the typed name but do not apply it until it is valid.
      const dup = state.sets.some((s, j) => j !== i && s.name === name);
      nameNote.textContent = !name ? "Set name cannot be empty."
        : dup ? `Another set is already named "${name}".` : "";
      input.setAttribute("aria-invalid", String(!!nameNote.textContent));
      if (nameNote.textContent) { paint(); return; }
      cur.name = name;
      for (const pin of state.pins) for (const b of pin.rows.flat())
        if (b.cat === prevName) b.cat = name;
      prevName = name;
      apply();
    });
    input.addEventListener("keydown", e => {
      e.stopPropagation();
      if (e.key === "Enter") closePopup();
      if (e.key === "Escape") closePopup();
    });
    const foot = document.createElement("div"); foot.className = "popFoot";
    if (!isNew) {
      // Phone only (mobile bundle, Mingjie 2026-12-24): the set
      // chip's duplicate ear is hidden there, so Duplicate sits
      // in this popup beside Delete — the same arrangement as the
      // block popup's. It clones the set exactly like the ear's
      // duplicate. Desktop keeps the ear; this popup is unchanged
      // there.
      if (phoneView()) {
        const dup = document.createElement("button"); dup.type = "button";
        dup.className = "popDup"; dup.textContent = "Duplicate";
        dup.addEventListener("click", () => {
          let name = `${cur.name} copy`, n = 2;
          while (state.sets.some(s => s.name === name)) name = `${cur.name} copy ${n++}`;
          state.sets.splice(i + 1, 0, { ...cur, name });
          selectedSet = i + 1;
          closePopup(); buildSets(); buildPins(); render(); });
        foot.appendChild(dup);
      }
      // Delete sits on the right with Done; in use = plain disabled
      // (short tooltip only, no explanatory sentence in the popup).
      const use = setUsage(cur.name);
      const del = document.createElement("button"); del.type = "button";
      del.className = "popDel popDelRight"; del.textContent = "Delete";
      del.disabled = !!use.total || state.sets.length <= 1;
      if (del.disabled) del.dataset.tip = "In use";
      del.addEventListener("click", () => {
        if (setUsage(cur.name).total || state.sets.length <= 1) return;
        state.sets.splice(i, 1);
        selectedSet = Math.min(i, state.sets.length - 1);
        closePopup(); buildSets(); buildPins(); render(); });
      foot.appendChild(del);
    }
    const done = document.createElement("button"); done.type = "button";
    done.className = "popDone"; done.textContent = "Done";
    done.addEventListener("click", closePopup);
    foot.appendChild(done);
    // Unified popup system: a label on EVERY field (Preview / Set
    // Name / Background / Text — the colour row labels itself).
    const mkField = (label, el) => {
      const f = document.createElement("div"); f.className = "popField";
      const l = document.createElement("label"); l.textContent = label;
      f.append(l, el); return f; };
    pop.append(mkField("Preview", preview), mkField("Set Name", input),
      nameNote, row, foot);
    paint();
  });
}

// Predefined library: add only the sets this IC needs, or a custom one.
export function openLibraryPopup(anchor) {
  showPopup(anchor, pop => {
    pop.classList.add("libPopup"); // unified width (chip panel sets it)
    const grid = document.createElement("div"); grid.className = "libGrid";
    const have = new Set(state.sets.map(s => s.name));
    const chosen = new Set();
    const footMulti = document.createElement("div"); footMulti.className = "popFoot";
    const addMulti = document.createElement("button"); addMulti.type = "button";
    addMulti.className = "popDone"; addMulti.disabled = true;
    addMulti.textContent = "Add Sets";
    const syncMulti = () => {
      addMulti.disabled = !chosen.size;
      addMulti.textContent = chosen.size
        ? `Add ${chosen.size} Set${chosen.size === 1 ? "" : "s"}` : "Add Sets";
    };
    addMulti.addEventListener("click", () => {
      if (!chosen.size) return;
      for (const s of DEFAULT_SETS) // library order
        if (chosen.has(s.name)) state.sets.push(structuredClone(s));
      selectedSet = state.sets.length - 1; // last added; lastUsedSet untouched
      setLastSnapAt(0); // whole multi-add is one undo step
      closePopup(); buildSets(); render();
    });
    footMulti.appendChild(addMulti);
    for (const s of DEFAULT_SETS) {
      const added = have.has(s.name);
      // Unified selection: the chip sits in an even-highlight box on
      // the grey track; chosen = the box raised white (no ink ring,
      // no check). Already-added = chip at 45% + a corner check —
      // the only check in the system, and it means "already yours".
      const b = document.createElement("button"); b.type = "button";
      b.className = "libCell" + (added ? " libAdded" : "");
      const hl = document.createElement("span"); hl.className = "popHl";
      const chip = document.createElement("span"); chip.className = "setChip";
      chip.appendChild(chipLabel(s.name));
      chip.style.background = s.bg; chip.style.color = s.fg;
      hl.appendChild(chip); b.appendChild(hl);
      b.disabled = added;
      b.setAttribute("aria-pressed", "false");
      if (added) b.setAttribute("aria-label", `${s.name} set, already added`);
      b.addEventListener("click", () => {
        if (chosen.has(s.name)) chosen.delete(s.name); else chosen.add(s.name);
        b.classList.toggle("libChosen", chosen.has(s.name));
        b.setAttribute("aria-pressed", String(chosen.has(s.name)));
        syncMulti();
      });
      grid.appendChild(b);
    }
    // Custom set fields, directly in this popup. Unified system:
    // the name is a PLAIN input (never painted) with the preview
    // chip beside it, under a plain field label.
    const draft = { name: "", bg: "#607d8b", fg: "#ffffff" };
    const customRow = document.createElement("div"); customRow.className = "popCustomRow";
    const input = document.createElement("input");
    input.className = "plainInput";
    input.placeholder = "Custom set name";
    input.setAttribute("aria-label", "Custom set name");
    const chipPrev = document.createElement("span"); chipPrev.className = "setChip";
    chipPrev.appendChild(chipLabel("CUSTOM"));
    const paint = () => {
      chipPrev.style.background = draft.bg; chipPrev.style.color = draft.fg;
      chipPrev.querySelector(".chipLabel").textContent =
        input.value.trim() || "CUSTOM";
    };
    input.addEventListener("input", paint);
    customRow.append(input, chipPrev);
    const row = document.createElement("div"); row.className = "popEditRow";
    row.append(
      makeColorDropdown("Background", () => draft.bg, v => { draft.bg = v; paint(); }),
      makeColorDropdown("Text", () => draft.fg, v => { draft.fg = v; paint(); }));
    const foot = document.createElement("div"); foot.className = "popFoot";
    const addBtn = document.createElement("button"); addBtn.type = "button";
    addBtn.className = "popDone"; addBtn.textContent = "Add custom set";
    const customNote = document.createElement("div"); customNote.className = "muted";
    const commitCustom = () => {
      draft.name = input.value.trim() || "NewSet";
      if (state.sets.some(s => s.name === draft.name)) {
        customNote.textContent = `Another set is already named "${draft.name}".`;
        input.focus(); return;
      }
      state.sets.push({ ...draft });
      selectedSet = state.sets.length - 1;
      closePopup(); buildSets(); render();
    };
    addBtn.addEventListener("click", commitCustom);
    input.addEventListener("keydown", e => {
      e.stopPropagation();
      if (e.key === "Enter") commitCustom();
      if (e.key === "Escape") closePopup();
    });
    foot.appendChild(addBtn);
    paint();
    const mkField = (label, el) => {
      const f = document.createElement("div"); f.className = "popField";
      const l = document.createElement("label"); l.textContent = label;
      f.append(l, el); return f; };
    pop.append(mkField("Predefined Sets", grid), footMulti,
      mkField("Define a Custom Set", customRow), customNote, row, foot);
  });
}

/* ---------- Unified block interaction (pin blocks + function-set blocks) ----------
   One rule everywhere (prototypes block-interaction / badge-ears, user
   approved 2026-12-22 "ship it"):
   - Press anywhere + move >= 4px = drag/move, even starting on the
     duplicate/remove overlay. The threshold wins over the zone, so a
     drag never duplicates/removes/edits.
   - Release within 4px = click, zone decides: left duplicate, center
     edit, right remove. 80x22 blocks: 18px overlay strips inside each
     edge, shown instantly on hover/focus, no animation, label frozen.
   - Badges (26x26): duplicate/remove are 16px "Mickey ears" straddling
     the top corners, so the whole badge stays the edit/drag target.
   - Keyboard: Enter edit, Ctrl/Cmd+D duplicate, Delete remove. */
export function buildSets() {
  if (!state.sets?.length) state.sets = structuredClone(DEFAULT_SETS);
  selectedSet = Math.min(selectedSet, state.sets.length - 1);
  // Rebuilding the chips ends any set drag: never leave a stale ghost
  // or dashed placeholder behind (wrap.innerHTML clears the latter).
  document.querySelectorAll(".blkGhost").forEach(g => g.remove());
  document.body.classList.remove("blockDragging");
  const wrap = $("setChips"); wrap.innerHTML = "";
  state.sets.forEach((set, i) => { // always show all function sets
    const b = document.createElement("button");
    b.type = "button"; b.className = "setChip"; // no selected border: click edits, drag moves
    b.dataset.i = i;
    b.style.background = set.bg; b.style.color = set.fg;
    b.appendChild(chipLabel(set.name));
    const use = setUsage(set.name);
    b.setAttribute("aria-label", use.total
      ? `${set.name} set, in use by ${use.total} block${use.total === 1 ? "" : "s"}`
      : `${set.name} set`);
    const refocus = () => requestAnimationFrame(() =>
      wrap.querySelector(`.setChip[data-i="${selectedSet}"]`)?.focus({ preventScroll: true }));
    attachBlockInteraction(b, {
      canRemove: state.sets.length > 1 && !use.total,
      locked: !!use.total,
      lockTip: `${set.name} is in use by ${use.total} block${use.total === 1 ? "" : "s"} — remove those first`,
      edit: () => { selectedSet = i; buildSets();
        openSetPopup(i, wrap.querySelector(`.setChip[data-i="${i}"]`)); },
      duplicate: () => {
        let name = `${set.name} copy`, n = 2;
        while (state.sets.some(x => x.name === name)) name = `${set.name} copy ${n++}`;
        state.sets.splice(i + 1, 0, { ...set, name });
        selectedSet = i + 1;
        buildSets(); buildPins(); render(); refocus();
      },
      remove: () => {
        // In-use sets are locked (plain lock zone): never remove,
        // never silently reassign their blocks to another set.
        if (state.sets.length <= 1 || setUsage(set.name).total) return;
        state.sets.splice(i, 1);
        selectedSet = Math.min(i, state.sets.length - 1);
        closePopup(); buildSets(); buildPins(); render(); refocus();
      },
      // Live sortable: a dashed placeholder occupies the exact slot the
      // set will land in and the other chips shift around it, so the
      // ghost never just overlaps a chip with a hidden 3px mark.
      // All sets are visible; on drop the DOM order becomes
      // state.sets order directly, so legend order = chip order.
      dragStart: () => {
        const ph = makeDropPlaceholder(set.name, false);
        ph.dataset.forI = i;
        b.after(ph);
        b.classList.add("dragHidden");
      },
      dragOver: (x, y, ghostRect) => {
        const ph = wrap.querySelector(".dropPlaceholder");
        if (!ph) return;
        const chips = [...wrap.querySelectorAll(".setChip[data-i]")]
          .filter(c => c !== b);
        movePlaceholder(ph, wrap, chips, x, y, null);
        placeholderCovered(ph, ghostRect);
      },
      dragCancel: () => buildSets(),
      drop: (x, y) => {
        const ph = wrap.querySelector(".dropPlaceholder");
        if (!ph) { buildSets(); return; } // never strand the hidden source chip
        const wr = (wrap.closest("details.step") || wrap).getBoundingClientRect();
        if (x < wr.left - 96 || x > wr.right + 96 ||
            y < wr.top - 96 || y > wr.bottom + 96) {
          buildSets(); return; // dropped outside: cancel, nothing moves
        }
        // New visible order = DOM order with the placeholder as the
        // moved set; the source chip itself is excluded.
        const newOrder = [];
        for (const node of wrap.children) {
          if (node === ph) newOrder.push(i);
          else if (node !== b && node.dataset?.i != null)
            newOrder.push(+node.dataset.i);
        }
        const selectedObj = state.sets[selectedSet];
        state.sets = newOrder.map(k => state.sets[k]);
        selectedSet = state.sets.indexOf(selectedObj);
        buildSets(); render(); refocus();
      },
    });
    wrap.appendChild(b);
  });
  syncCleanupBtn();
  // No inner "+ set": + Add Set lives in the expanded section header.
}

/* ---------- Pin builder: rows of blocks, like a text editor ----------
   Each pin is rows of blocks. A block is a function chip or a spacer
   holding one slot. Add: pick the function set from the dropdown first,
   then type the label inside the chip; Enter commits and opens the next. */
