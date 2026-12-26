// Pins editor: pin builder rows, side groups, gaps, drag,
// caret and the block popup (repo-structure Phase 2, split from app.js).
import { activePins, pkgPinCount } from "../data.js";
import { SIDE_KEYS, chartBands, chartSides, gapKFor, gapMM, orientOf, physicalBands, pitchMmOf, quadSides, rotateSides, selSidesOf } from "../model.js";
import { editorBands, editorSides, pkgOf } from "../render.js";
import { $, DD_SVG, bindNumField, caretHistory, historyIdx, pruneEmptyPin0, render, restore, setOf, state, view } from "../app.js";
import { closePopup, phoneView, popupEl, positionPopup, showPopup } from "./popups.js";
import { attachBlockInteraction, chipLabel, makeDropPlaceholder, movePlaceholder, placeholderCovered } from "./blockint.js";
import { selectedSet, setSelectedSet } from "./sets.js";
import { storeGet, storeRemove, storeSet } from "../storage.js";

export let lastUsedSet = null; // sticky: last set committed on a function/badge block
export let caret = null;
export const setCaret = c => { caret = c; };
function openBlockPopup(pin, ri, ci, block, anchor, startType, initLabel) {
  let type = startType || (block?.badge ? "badge" : block?.comment ? "comment" : block?.badgeSpacer ? "badgeSpacer" : block?.spacer ? "spacer" : "function");
  let cat = block?.cat || (state.sets.some(s => s.name === lastUsedSet) ? lastUsedSet : state.sets[selectedSet]?.name) || "Default";
  let dashed = block?.kind === "r";
  // Gap type target: a gap lands on the pin that FOLLOWS this pin in
  // its side group (the existing gap data model — the gap row renders
  // directly above its owner pin). No following pin (Pin 0, or the
  // last pin of a group) -> the Gap type is unavailable in the popup.
  const grp = pinGroups().find(g => g.pins.includes(pin));
  const nextPin = grp ? grp.pins[grp.pins.indexOf(pin) + 1] : undefined;
  showPopup(anchor, pop => {
    const types = document.createElement("div"); types.className = "popTypes";
    const SAMPLES = { badge:["IO","tBadge"], badgeSpacer:["","tBadgeSpacer"],
      function:["FUNC","tFunction"], spacer:["","tSpacer"], comment:["Comment","tComment"], newline:["↵","tNewline"], gap:["↕","tGap"] };
    const samples = {}; // live demo: samples update from text + set
    const typeBtns = {};
    // Two type rows on one shared column grid (prototype
    // block-popup-2row v3): row 1 = content types (Badge, Function,
    // Comment, Newline) — click selects, edit below, then Done.
    // Row 2 = no-content types (Badge Spacer, Function Spacer,
    // Gap) — there is nothing to edit, so a click INSERTS the item
    // at once and closes the popup. One Add entry point for every
    // row item, gaps included (consistency over brevity). The Gap
    // sample is the dashed ↕ block at full function-block size.
    const ROW1 = ["badge", "function", "comment", "newline"];
    const ROW2 = ["badgeSpacer", "spacer", "gap"];
    const mkTypeBtn = t => {
      // Even highlight: the sample sits in a box with a uniform 4px
      // pad on every side; the selected type's box turns card-white
      // with a soft shadow. Samples keep the blocks' true styles.
      const b = document.createElement("button"); b.type = "button";
      b.className = "popType"; b.dataset.type = t;
      const hl = document.createElement("span"); hl.className = "popHl";
      const sample = document.createElement("span");
      sample.className = "popSample " + SAMPLES[t][1];
      sample.textContent = SAMPLES[t][0];
      hl.appendChild(sample); b.appendChild(hl);
      samples[t] = sample; typeBtns[t] = b;
      b.dataset.tip = t === "badgeSpacer" ? "Badge Spacer" : t[0].toUpperCase() + t.slice(1);
      b.setAttribute("aria-label", b.dataset.tip);
      if (t === "gap" && !nextPin) {
        b.disabled = true; b.classList.add("popTypeOff");
        b.dataset.tip = "Gap — no pin below in this side";
        b.setAttribute("aria-label", b.dataset.tip);
      }
      b.addEventListener("click", () => { type = t; paint();
        // Row 2 inserts immediately (commit closes the popup); the
        // gap commits its prefilled values (the following pin's
        // current total, or 1 row + 0 pt) and is then edited in the
        // Pins-list gap row, like a Shift+Enter gap.
        if (ROW2.includes(t)) { commit(false); return; }
        input.focus(); });
      return b;
    };
    const typeRow1 = document.createElement("div"); typeRow1.className = "popTypeRow";
    ROW1.forEach(t => typeRow1.appendChild(mkTypeBtn(t)));
    const typeRow2 = document.createElement("div"); typeRow2.className = "popTypeRow";
    ROW2.forEach(t => typeRow2.appendChild(mkTypeBtn(t)));
    types.append(typeRow1, typeRow2);
    const input = document.createElement("input");
    input.value = initLabel ?? block?.label ?? block?.badge ?? block?.comment ?? "";
    // function-set dropdown (left) + text field (right), one row
    // Plain dropdown shell (name + chevron, fixed size); the open
    // menu is a plain list whose items are the real 80x22 set blocks.
    const setWrap = document.createElement("span"); setWrap.className = "popSetWrap";
    const setBtn = document.createElement("button"); setBtn.type = "button";
    setBtn.className = "popSetBtn btn btn--md";
    setBtn.innerHTML = `<span class="ddLabel"></span><span class="ddHandle" aria-hidden="true">${DD_SVG}</span>`;
    const setMenu = document.createElement("div"); setMenu.className = "popSetMenu";
    setMenu.hidden = true;
    for (const s of state.sets) {
      const item = document.createElement("div");
      item.className = "popSetItem"; item.dataset.name = s.name;
      item.setAttribute("role", "option");
      const chip = document.createElement("span");
      chip.className = "setChip"; chip.appendChild(chipLabel(s.name));
      chip.style.background = s.bg; chip.style.color = s.fg;
      // the chip sits in the same even-highlight box as everywhere
      // else (unified popup system): selected = track behind, the
      // box raised white on top of it
      const hl = document.createElement("span"); hl.className = "popHl";
      hl.appendChild(chip); item.appendChild(hl);
      item.addEventListener("click", () => {
        cat = s.name; setMenu.hidden = true; syncSetMenu(); paint(); input.focus(); });
      setMenu.appendChild(item);
    }
    // .menuOpen drives the handle chevron's 180 rotation (one spec).
    const syncSetMenu = () =>
      setWrap.classList.toggle("menuOpen", !setMenu.hidden);
    setBtn.addEventListener("click", e => {
      e.stopPropagation(); setMenu.hidden = !setMenu.hidden; syncSetMenu(); });
    pop.addEventListener("pointerdown", e => {
      if (!setWrap.contains(e.target)) { setMenu.hidden = true; syncSetMenu(); } }, true);
    setWrap.append(setBtn, setMenu);
    const editRow = document.createElement("div"); editRow.className = "popEditRow";
    const setField = document.createElement("div"); setField.className = "popField";
    const setLbl = document.createElement("label"); setLbl.textContent = "Function Set";
    setField.append(setLbl, setWrap);
    const textField = document.createElement("div"); textField.className = "popField grow";
    const textLbl = document.createElement("label"); textLbl.textContent = "Text";
    textField.append(textLbl, input);
    editRow.append(setField, textField);
    const styleRow = document.createElement("div"); styleRow.className = "popStyle";
    const styleLbl = document.createElement("span");
    styleLbl.textContent = "Remapping (dashed)";
    const styleSw = document.createElement("button"); styleSw.type = "button";
    styleSw.className = "tog"; styleSw.setAttribute("role", "switch");
    styleSw.setAttribute("aria-checked", String(dashed));
    styleSw.setAttribute("aria-label", "Remapping (dashed)");
    styleSw.innerHTML = `<span class="sw"></span>`;
    styleSw.addEventListener("click", () => {
      dashed = !dashed;
      styleSw.setAttribute("aria-checked", String(dashed)); paint(); });
    styleRow.append(styleLbl, styleSw);
    // Gap settings row: the SAME combined control as the gap row
    // in the Pins list (Gap label + the [rows + mm] cluster, same
    // clamps), prefilled from the following pin's
    // EFFECTIVE total gap when there is one (built-in + user, or
    // its override — so the popup also edits built-in gaps).
    const gapRow = document.createElement("div"); gapRow.className = "popGapRow";
    const nextTotal = nextPin ? gapTotalOf(nextPin) : null;
    const gapInit = nextTotal && (nextTotal.rows || nextTotal.mm)
      ? nextTotal : { rows: 1, mm: 0 };
    // Shared gap-field builder, manual mode: the popup's own
    // commit reads the fields back through the builder's clamped
    // readRows()/readMm() (the helper's commit parse), so no
    // per-field parsing or clamping lives here.
    const gapF = buildGapFields({
      rows: gapInit.rows || 0, mm: gapInit.mm || 0,
      rowsLabel: "Gap rows", mmLabel: "Gap mm", events: "none",
      onKeydown: e => {
        if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); commit(false); }
        else if (e.key === "Tab") { e.preventDefault(); e.stopPropagation();
          cycleType(e.shiftKey ? -1 : 1); }
        else if (e.key === "Escape") { e.stopPropagation(); closePopup(); }
      } });
    const gapRowsInp = gapF.rowsInp, gapMmInp = gapF.mmInp;
    gapRow.append(...gapF.parts);
    if (gapF.warn) gapRow.appendChild(gapF.warn);
    const paint = () => {
      pop.querySelectorAll(".popType").forEach(el =>
        el.classList.toggle("on", el.dataset.type === type));
      pop.querySelectorAll(".popSetItem").forEach(el =>
        el.classList.toggle("on", el.dataset.name === cat));
      setBtn.querySelector(".ddLabel").textContent = cat; // plain shell
      // live demo samples: text + set drive the function/badge/
      // comment samples; remap shows as a dashed outline on the
      // function sample. The text input itself stays plain.
      const s = setOf(cat), txt = input.value.trim();
      samples.function.textContent = txt || "FUNC";
      samples.function.style.background = s.bg;
      samples.function.style.color = s.fg;
      samples.function.style.outline = dashed ? `2px dashed ${s.bg}` : "none";
      samples.badge.textContent = (txt || "IO").slice(0, 2).toUpperCase();
      samples.badge.style.background = s.bg;
      samples.badge.style.color = s.fg;
      samples.comment.textContent = txt || "Comment";
      setField.style.display = (type === "comment" || type === "spacer" || type === "badgeSpacer" || type === "newline" || type === "gap") ? "none" : "";
      styleRow.style.display = type === "function" ? "" : "none";
      editRow.style.display = (type === "spacer" || type === "badgeSpacer" || type === "newline" || type === "gap") ? "none" : "";
      gapRow.style.display = type === "gap" ? "" : "none";
      input.placeholder = type === "badge" ? "IO, A, 5V, P, G…"
        : type === "comment" ? "2.7-5.5V" : "label, e.g. T2CH3_";
      input.className = "plainInput";
      positionPopup();
    };
    const foot = document.createElement("div"); foot.className = "popFoot";
    const commit = next => {
      const label = input.value.trim();
      if (type === "gap") {
        // Insert (or update) the gap on the FOLLOWING pin: its gap
        // row renders immediately below this pin's row in the group.
        // Converting an existing block removes the block — a gap is
        // a row, not a block. Zero rows + zero mm removes the gap,
        // same rule as the gap row's own fields.
        if (nextPin) {
          const rows = gapF.readRows();
          const mm = gapF.readMm();
          // Writes the TOTAL as the pin's single main entry
          // (override when built-in); any duplicated extra entries
          // fold into it — the popup edits the whole gap at once.
          setGapSeq(nextPin, [{ rows, mm }]);
          if (block) pin.rows[ri].splice(ci, 1);
          caret = { pin: nextPin.n, ri: 0, ci: 0, side: "func" };
        }
        buildPins(); render(); closePopup(); return;
      }
      if (type === "newline") { const row = pin.rows[ri]; pin.rows.splice(ri + 1, 0, row.splice(ci)); caret = { pin: pin.n, ri: ri + 1, ci: 0, side: "func" }; buildPins(); render(); closePopup(); return; }
      if (!label && type !== "spacer" && type !== "badgeSpacer") { closePopup(); return; }
      const b = type === "badgeSpacer" ? { badgeSpacer: true }
        : type === "spacer" ? { spacer: true }
        : type === "badge" ? { badge: label, cat }
        : type === "comment" ? { comment: label }
        : { label, cat, kind: dashed ? "r" : undefined };
      const row = pin.rows[ri];
      if (block && ci < row.length) row[ci] = b;
      else if (!block && ci <= row.length && type !== "badge" && type !== "badgeSpacer" && type !== "comment")
        row.splice(ci, 0, b);
      else if (type === "badge" || type === "badgeSpacer") {
        const at = row.findIndex(x => !x.badge && !x.badgeSpacer);
        row.splice(at < 0 ? row.length : at, 0, b);
      } else if (type === "function" || type === "spacer") {
        const at = row.findIndex(x => x.comment);
        row.splice(at < 0 ? row.length : at, 0, b);
      } else row.push(b);
      // keep badge-first / comment-last whatever the conversion was
      const sorted = [...row.filter(x => x.badge || x.badgeSpacer),
                      ...row.filter(x => !x.badge && !x.badgeSpacer && !x.comment),
                      ...row.filter(x => x.comment)];
      row.length = 0; row.push(...sorted);
      if (type === "function" || type === "badge") {
        lastUsedSet = cat; // sticky for the next new block
        setSelectedSet(Math.max(0, state.sets.findIndex(s => s.name === cat)));
      }
      caret = { pin: pin.n, ri, ci: row.indexOf(b) + 1 }; // cursor after last added
      buildPins(); render();
      if (next && type === "function") {
        const card = [...$("pinBuilder").children].find(c => +c.dataset.n === pin.n);
        const live = card?.querySelectorAll(".fnRow")[ri]
          ?.querySelector(".rowTools button") || anchor;
        openBlockPopup(pin, ri, row.length, null, live);
      }
      else closePopup();
    };
    pop._outsideCommit = () => {
      if (type === "gap") return false; // a gap commits via Done only
      if (!input.value.trim()) return false; // nothing typed: plain close
      commit(false); return true;
    };
    foot.append(styleRow);
    if (block) {
      // Duplicate lives in this popup too (mobile popups bundle):
      // on touch the badge ears never render, so every action a
      // badge or block has must be reachable inside this one
      // existing popup — no separate actions menu. It clones the
      // saved block, exactly like the desktop ear's duplicate.
      const dup = document.createElement("button"); dup.type = "button";
      dup.className = "popDup"; dup.textContent = "Duplicate";
      dup.addEventListener("click", () => {
        pin.rows[ri].splice(ci + 1, 0, structuredClone(block));
        caret = { pin: pin.n, ri, ci: ci + 2 };
        closePopup(); buildPins(); render(); });
      foot.appendChild(dup);
      const del = document.createElement("button"); del.type = "button";
      del.className = "popDel popDelRight"; del.textContent = "Delete";
      del.addEventListener("click", () => {
        pin.rows[ri].splice(ci, 1); closePopup(); buildPins(); render(); });
      foot.appendChild(del);
    }
    const done = document.createElement("button"); done.type = "button";
    done.className = "popDone"; done.textContent = block ? "Done" : "Add";
    done.addEventListener("click", () => commit(!block));
    foot.appendChild(done);
    input.addEventListener("input", paint);
    // Hidden-gem keyboard (no hint text anywhere): Tab / Shift+Tab
    // cycles the block type, ArrowUp/Down switches function set.
    // Spacer/badgeSpacer/newline hide the text row, which would
    // strand focus — so the type buttons carry the same keys, and
    // cycling hands focus to whichever control stays visible.
    const cycleType = dir => {
      // Tab order follows the two rows: row 1 left-to-right, then
      // row 2. Tab only SELECTS — it never inserts; Enter confirms
      // (row 1: focus the fields; row 2: the focused button's
      // native click inserts, exactly like a mouse click).
      const order = ["badge", "function", "comment", "newline", "badgeSpacer", "spacer"];
      if (nextPin) order.push("gap"); // unavailable gap is skipped, never landed on
      const i = order.indexOf(type);
      type = order[(i + dir + order.length) % order.length];
      paint();
      if (type === "gap") gapRowsInp.focus();
      else if (editRow.style.display === "none") typeBtns[type].focus();
      else input.focus();
    };
    const cycleSet = dir => {
      const names = state.sets.map(s => s.name);
      cat = names[(names.indexOf(cat) + dir + names.length) % names.length];
      paint();
    };
    input.addEventListener("keydown", e => {
      e.stopPropagation();
      if (e.key === "Tab") { e.preventDefault(); cycleType(e.shiftKey ? -1 : 1); }
      else if (e.key === "Enter") { e.preventDefault(); commit(false); } // Enter closes; Space = add next
      else if (e.key === " " && type === "function" && !block) {
        e.preventDefault(); commit(true); }
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") &&
          (type === "function" || type === "badge")) { e.preventDefault();
        cycleSet(e.key === "ArrowDown" ? 1 : -1); }
      if (e.key === "Escape") closePopup();
    });
    for (const b of Object.values(typeBtns))
      b.addEventListener("keydown", e => {
        if (e.key === "Tab") { e.preventDefault(); e.stopPropagation();
          cycleType(e.shiftKey ? -1 : 1); }
        else if ((e.key === "ArrowDown" || e.key === "ArrowUp") &&
            (type === "function" || type === "badge")) { e.preventDefault();
          e.stopPropagation(); cycleSet(e.key === "ArrowDown" ? 1 : -1); }
        else if (e.key === "Escape") { e.stopPropagation(); closePopup(); }
      });
    // Type is a labelled field like every other field (unified
    // popup system: a label on EVERY field, no exceptions).
    const typeField = document.createElement("div"); typeField.className = "popField";
    const typeLbl = document.createElement("label"); typeLbl.textContent = "Type";
    typeField.append(typeLbl, types);
    pop.append(typeField, editRow, gapRow, foot);
    paint();
  });
}
function moveBlock(fromPin, fromRi, fromCi, toPin, toRi, toCi) {
  const fromRow = fromPin.rows[fromRi], row = toPin.rows[toRi];
  if (!fromRow?.[fromCi] || !row) return;
  const [moved] = fromRow.splice(fromCi, 1);
  let at = Math.min(toCi, row.length);
  if (fromRow === row && fromCi < at) at--;
  row.splice(at, 0, moved);
  // The simplest drag rule (Mingjie 2026-12-24 12:36): the block
  // lands exactly where it was dropped and NOTHING else in the
  // row is reordered — the drag path used to re-sort the whole
  // destination row here (badges to the front, comment to the
  // end), a rider that could move other blocks; the placeholder
  // already constrains each block to its valid zone (badges in
  // the badge column, functions before any comment, comment at
  // the end), so no re-sort is needed.
  caret = { pin: toPin.n, ri: toRi, ci: row.indexOf(moved) + 1 };
  buildPins(); render();
}
// Pins in editor display order: Pin 0 (EP) first, then 1..N.
// state.pins keeps Pin 0 last, so anything walking rows visually
// (buildPins, caret ArrowUp/Down) must use this, not state order —
// otherwise Down from the top Pin 0 row clamps and Up jumps to the
// last pin.
// Pins grouped by side (unified side model): each group in chart
// order (perimeter parts run in reverse number order on the
// right). Pin numbers travel with pins. Every package groups this
// way — quad parts included (their pins fan out to the same
// left/right bands); only pins the sides do not claim (beyond
// the package count) fall into an ungrouped trailing group.
// Fixed group order (2026-12-24 side-order bundle, Mingjie's
// ruling): the named groups always appear Left -> Bottom ->
// Right -> Top, showing only the sides the part actually has in
// its effective selection — the Orientation readout lists the
// sides in the same fixed sequence. (The prototype's
// pin-journey order — groups sorted by their smallest pin
// number — was superseded by this ruling before it ever
// shipped; see decisions.md.)
const GROUP_ORDER = { L: 0, B: 1, R: 2, T: 3 };
export function sortGroupsFixed(groups) {
  groups.sort((a, b) => GROUP_ORDER[a.key] - GROUP_ORDER[b.key]);
  return groups;
}
function pinGroups() {
  const numbered = state.pins.filter(p => p.n !== 0);
  // Guard (duplication audit #6: written once here, not once
  // per branch below): a pin renders exactly once, in the first
  // group that claims it — corrupt side data must never
  // duplicate a row. Null slots (a 1-row header's empty left
  // column) are not pins. Pins no group claims fall into an
  // ungrouped trailing group.
  const seen = new Set();
  // Dedupe and membership are BY PIN NUMBER, resolving every
  // band entry back to its state pin: turned bands carry gap
  // clones (turnSolvedBands), so object identity would leave
  // exactly the cloned pins "unseen" and withExtra below would
  // append them a second time as an ungrouped extra group
  // (USB Micro-B, 2026-12-25: pins 1, 5, 6 listed twice — 9
  // rows for a 6-pin part). Pin 0 is consumed here but never
  // grouped: it is the special EP element, listed on top of
  // the groups by displayPins, never inside a side group.
  const once = (pins, seqSink) => {
    const out = [];
    for (const p of pins || []) {
      if (!p) continue;
      const sp = statePinOf(p);
      if (seen.has(sp.n)) continue;
      seen.add(sp.n);
      if (sp.n !== 0) { out.push(sp); if (seqSink) seqSink.push(p); }
    }
    return out;
  };
  // A group also carries its SOLVED SEQUENCE (item 7,
  // 2026-12-25): the band entries once() kept, in band order,
  // turned clones included, plus the band's solved trailing
  // term (.trail, set by the turn on reversed bands). The row
  // builder lists THIS sequence verbatim — gap cards ride the
  // attachment the solver produced — instead of re-deriving
  // gap placement from the state pins.
  const mkGroup = (name, key, band) => {
    const seq = [];
    const pins = once(band, seq);
    return { name, key, pins, seq, trail: band?.trail || null };
  };
  const withExtra = groups => {
    const extra = numbered.filter(p => !seen.has(p.n));
    if (extra.length) groups.push({ name: null, key: "X", pins: extra });
    return groups;
  };
  // Parts on the four-band path (a side selection other than
  // { Left, Right }, a stored band assignment, a rotation): the
  // editor groups by the chart's effective bands — Top, Left,
  // Right, Bottom, in that order — with the same rows/gaps/drag
  // machinery as the two-band path below.
  const bands = editorBands(state);
  if (bands) {
    // Groups mirror the sides the part HAS (2026-12-24): a side
    // with pins always groups; an empty side groups only when it
    // is selected AND this part's assignment is the user's to
    // change (an editable part's empty selected side is a place
    // to drop or add a pin into — a fixed package grows no group
    // for a side it doesn't have). A deselected side gets no
    // group — its pins fan into the selected bands. (The chart
    // keeps the design-v2 rule: a pin-less side allocates no
    // band there.)
    const pkg = pkgOf(state);
    // A 1-row header's selection for group purposes is the CHART
    // side its row occupies at the current orientation — the
    // bands above already resolved it (the stored Left/Right
    // pick names a part-frame edge, not a chart side; reading it
    // directly grew a phantom empty group for the pick's name at
    // rotated steps, where the row sits on a different side).
    const sel = pkg?.header?.rows === 1
      ? new Set(SIDE_KEYS.filter(k => bands[k].length))
      : selSidesOf(state, pkg);
    const keyOf = { top: "T", left: "L", right: "R", bottom: "B" };
    // Disabled side (2026-12-24, Mingjie): on an image
    // part, a DESELECTED side that physically carries pins keeps
    // its group — greyed (off), pins shown from the physical
    // assignment (chart frame), grips live so a pin can be
    // dragged out to an enabled side. Before this, a deselected
    // side got no group and its pins fanned into other groups.
    const physChart = pkg?.img
      ? rotateSides(physicalBands(pkg, numbered), orientOf(pkg, state).k)
      : null;
    const groups = sortGroupsFixed([mkGroup("Top", "T", bands.top),
                    mkGroup("Left", "L", bands.left),
                    mkGroup("Right", "R", bands.right),
                    mkGroup("Bottom", "B", bands.bottom)]
      .map(g => {
        const side = SIDE_KEYS.find(k => keyOf[k] === g.key);
        if (!g.pins.length && physChart && physChart[side].length &&
            !sel.has(side)) {
          const seq = [];
          const pins = once(physChart[side], seq);
          return { ...g, pins, seq, trail: null, off: true };
        }
        return g;
      })
      .filter(g => g.pins.length || (assignmentEditable() &&
        sel.has(SIDE_KEYS.find(k => keyOf[k] === g.key)))));
    return withExtra(groups);
  }
  const sides = editorSides(state);
  if (!sides) return [{ name: null, key: "X", pins: numbered }];
  const groups = sortGroupsFixed([mkGroup("Left", "L", sides.left),
                  mkGroup("Right", "R", sides.right)]);
  return withExtra(groups);
}
function displayPins() {
  // Pin 0 leads the list only when no group carries it; under
  // the bottom-band rule the Bottom group carries it (as its
  // first entry) and it walks in that group's position instead.
  const grouped = displayGroups().flatMap(g => g.pins);
  return [...state.pins.filter(p => p.n === 0 && !grouped.includes(p)),
          ...grouped];
}
// Fixed reading directions (Mingjie 2026-12-25 23:45,
// CANCELLING the per-side reorder of 2026-12-24): every side
// group lists its band verbatim in the chart's reading
// direction — Left and Right groups read TOP -> BOTTOM, Top
// and Bottom groups read LEFT -> RIGHT. There are no
// per-side direction picks (the sideDir field is no longer
// read here; it survives only as legacy data in the format), no
// display flip anywhere in the listing, and the drag
// commits read the DOM in chart order directly. pinGroups()
// returns the solver's bands in chart order and remains
// the internal model for gaps/drag commits; displayGroups()
// passes the groups through unflipped.
// Pin list order (2026-12-23 2-mode ruling, revised
// 2026-12-25 23:45): TWO listing modes. "sides" is the
// grouped band view (L, B, R, T group order). "number" is
// ONE ungrouped list, pins ascending 1->N top to down. The
// mode is chosen BY THE PART: a part with no gaps anywhere
// — no built-in package gaps, no pin gap totals, no
// trailing gaps — lists by number AUTOMATICALLY (the
// by-number view is its default, not a manual toggle); a
// part with gaps lists by sides. The header toggle remains
// a viewer preference (localStorage pinSort) for gapped
// parts. The mode never enters the part's state, the JSON
// or a share link, and the chart never changes. In Number
// mode every grip renders inert — a sort is not a sequence,
// so dragging cannot rewrite the band order from the
// numeric view.
let pinSort = "lr";
if (storeGet("pinSort") === "number") pinSort = "number";
const partGapless = () => {
  const pkg = pkgOf(state);
  if (pkg?.pkgGap && Object.values(pkg.pkgGap).some(v => v)) return false;
  if (state.gapEnd?.some(g => g && (g.rows || g.mm))) return false;
  return state.pins.every(p => {
    const g = gapMM(pkg, p); return !g.rows && !g.mm; });
};
const pinSortSorted = () => partGapless() || pinSort === "number";
// Side-group folding (2026-12-24, Mingjie: "Make each side
// expandable"): every named side group collapses from a chevron
// on its header; the header stays put with its controls live
// (direction toggle, + add) and only the group's rows — pin
// cards, gap cards, the trailing gap, the empty drop zone —
// hide. The folded set is a VIEWER preference in exactly the
// pinSort pattern above: localStorage pinFoldedSides, keyed by
// side key (L/B/R/T), so it persists across part switches and
// sessions — and it NEVER enters the part state, the JSON, the
// share codec or the chart: a link built with groups folded is
// byte-identical to one built expanded, and the chart render is
// identical either way. A folded group's rows stay in the DOM,
// CSS-hidden: both drag commits read group membership and order
// from the DOM, so removing the rows would read as the side
// losing its pins. Default: every group expanded.
let foldedSides = new Set();
try {
  const saved = JSON.parse(storeGet("pinFoldedSides") || "[]");
  if (Array.isArray(saved))
    foldedSides = new Set(saved.filter(k => ["L", "B", "R", "T"].includes(k)));
} catch {}
const sideFolded = key => foldedSides.has(key);
function setSideFolded(key, folded) {
  if (folded) foldedSides.add(key); else foldedSides.delete(key);
  storeSet("pinFoldedSides", JSON.stringify([...foldedSides]));
}
function displayGroups() {
  if (pinSortSorted()) {
    const all = pinGroups().flatMap(g => g.pins);
    return [{ name: null, key: "N", pins: all.sort((a, b) => a.n - b.n) }];
  }
  return pinGroups();
}
// Row drag: EVERY grouped pin row on EVERY package type carries
// the grip and drags within its own side group — the same
// operation for every package, quad parts included (their editor
// groups are the chart's left/right bands, never top/bottom).
// What a commit writes depends on where the side order lives:
// - default-split packages: the order IS state.pins order, so the
//   pins are rewritten (Left as shown, then Right reversed back,
//   since the chart shows the right side top->bottom in reverse;
//   Pin 0 stays last). EXCEPTION (Item B): a cross-side drag makes
//   the split unequal, which the flat order cannot represent, so
//   the exact partition is kept as state.sideOrder until a drag
//   balances the split again (see commitRowDrag).
// - package-defined sides (sidePins / header columns, incl.
//   pkgCustom ones like the Arduino): a drag creates a user
//   override, state.sideOrder = [[left chart order], [right chart
//   order]]; the package default is unchanged for new parts.
// - perimeter (quad) packages: the chart order is the perimeter
//   derivation (quadSides), so a drag that departs from it writes
//   the same state.sideOrder override; a drag back to the derived
//   order clears it (the Item B rebalance rule, one level up).
// Gap rows are items in the same sequence: a gap's settings travel
// with its card and land on the pin that follows it in the group.
function pkgDefinedSides() {
  const p = pkgOf(state);
  return !!(p.sidePins || p.sidePins4 || p.header);
}
// Whose pin-to-side assignment the user may edit (2026-12-24,
// as corrected — and re-corrected the same day): editability
// follows the package's KIND, never its origin. An IMAGE
// package is fully user-controllable no matter where it came
// from — the library's assignment (Pico, ESP32, Arduino) is
// only the starting default, never a lock — so the image test
// is the resolved package's own (pkgOf().img, the same signal
// the renderer keys on), not the "Custom" sentinel the state
// happened to arrive under. Any other Custom part the user
// defined themselves is editable too (its file metadata names
// no vendor; the app itself never sets one). The fixed
// remainder is the non-image catalogue: defined IC packages
// and connectors, whose pins are their definition. Fixed
// parts keep every control (Orientation toggles, rotation,
// reorder within a side); only the assignment is locked: no
// adding or removing pins, no dragging a pin to another side.
const assignmentEditable = () => {
  if (pkgOf(state)?.img) return true;
  if (state.pkg !== "Custom") return false;
  return !(state.meta && state.meta.vendor);
};
// One gap TOTAL per pin in the editor (gapMM in data.js): a
// package built-in gap (pkgGap, e.g. SOT-23-3's middle pin) and a
// user gap present as ONE row showing the total — never a hidden
// pkg+user addition the user cannot see. Editing writes the total
// back as a per-pin override (pin.gapSet) when the pin has a
// built-in gap, so what the editor shows is always exactly what
// the chart draws.
// The gap fine offset is in MILLIMETRES (2026-12-23): fields show
// it rounded to 2 decimals, but the stored value keeps its full
// precision until the user edits the field. The entry limit
// mirrors the canonical ±400 pt bound at the CURRENT scale
// (gapKFor from data.js — the one shared pair-pitch scale).
const gapTotalOf = pin => gapMM(pkgOf(state), pin);
// Gap values live on the PHYSICAL pins in state.pins. At a turned
// pose the band lists the editor groups by can carry turnBands
// CLONES whose gapSet is the chart-frame transformed total —
// showing or editing those would display chart-frame values and
// silently lose the edit, so every gap read/write below resolves
// its pin back to the state pin by number first.
const statePinOf = pin => state.pins.find(p => p.n === pin.n) || pin;
const fmtGapMM = v => Math.round((v || 0) * 100) / 100;
const gapKOf = () => gapKFor(state.style?.chipH || 50,
  pitchMmOf(pkgOf(state)));
const clampGapMM = v => { const lim = 400 / gapKOf();
  return Math.max(-lim, Math.min(lim, +v || 0)); };
const clampGapRows = v => Math.max(0, Math.min(99, Math.round(v)));
/* One shared gap-field builder (2026-12-23 bundle, morning
   suggestion 2): the Rows + mm gap editor is built ONCE here and
   used by all three sites that used to hand-build it — the block
   popup's Gap row, the Pins-list gap card and the trailing-gap
   card. It builds on bindNumField (suggestion 1): change-mode
   sites commit through the helper's commit parse, the popup uses
   events: "none" and reads back through readRows()/readMm().
   The clamps/conversions live only here, so every site behaves
   identically: rows clamp to an integer 0..99 (clampGapRows), mm
   displays fmtGapMM (2 decimals) with step 0.01 and commits
   through clampGapMM (the ±400 pt bound at the current scale),
   and the .gapWarn warning ("mm beyond ±½ pitch") is computed
   once, from the same half-pitch threshold. The two fields are
   returned as ONE combined .segCtl cluster (gap-UI Design 2,
   shipped 2026-12-23): [rows numCtl | "+" divider | mm numCtl],
   each half the STANDARD unit-wrapped numCtl (bindNumField's
   unit wrap — the +/- steppers overlay the unit cell exactly as
   in every other control; the gap unit cell is simply wider,
   34px in CSS, so "rows" fits beneath them). Returns the label,
   the cluster (parts = [label, cluster]), the two inputs, the
   warning element (or null) and the clamped read-backs for
   manual-commit callers. */
function buildGapFields({ rows = 0, mm = 0, rowsLabel, mmLabel,
    labelTip, events = "change", onRows, onMm, onKeydown } = {}) {
  const lbl = document.createElement("span"); lbl.className = "gapLbl";
  lbl.textContent = "Gap";
  if (labelTip) lbl.dataset.tip = labelTip;
  const mk = (val, label, step, apply, unit) => {
    const inp = document.createElement("input");
    inp.type = "number"; inp.value = val;
    inp.setAttribute("aria-label", label);
    const ctl = bindNumField(inp, { events, unit,
      ...(step != null ? { step } : {}),
      ...(apply ? { set: v => apply(v) } : {}) });
    inp.readValue = ctl.read;
    if (onKeydown) inp.addEventListener("keydown", onKeydown);
    return { inp, ctl, wrap: ctl.wrap }; };
  const r = mk(rows || 0, rowsLabel, null,
    v => onRows && onRows(clampGapRows(v)), "rows");
  const m = mk(fmtGapMM(mm || 0), mmLabel, "0.01",
    v => onMm && onMm(clampGapMM(v)), "mm");
  // rows PLUS mm — the "+" is a fixed divider cell between the
  // two halves of the cluster, not implied.
  const seg = document.createElement("div");
  seg.className = "segCtl gapSeg";
  const plus = document.createElement("span"); plus.className = "gapPlus";
  plus.textContent = "+"; plus.setAttribute("aria-hidden", "true");
  seg.append(r.wrap, plus, m.wrap);
  let warn = null;
  if (Math.abs(mm || 0) > pitchMmOf(pkgOf(state)) / 2) {
    warn = document.createElement("span"); warn.className = "gapWarn";
    warn.textContent = "mm beyond ±½ pitch — convert to rows";
  }
  return { parts: [lbl, seg], label: lbl, seg,
    rowsInp: r.inp, mmInp: m.inp, warn,
    readRows: () => clampGapRows(r.ctl.read()),
    readMm: () => clampGapMM(m.ctl.read()) };
}
const setGapTotal = (pin, t) => {
  const builtIn = pkgOf(state)?.pkgGap?.[pin.n] || 0;
  if (builtIn) { pin.gapSet = { rows: t.rows || 0, mm: t.mm || 0 }; delete pin.gap; }
  else { delete pin.gapSet;
    if (t.rows || t.mm) pin.gap = { rows: t.rows || 0, mm: t.mm || 0 };
    else delete pin.gap; }
};
// A pin's gap SEQUENCE (2026-12-23 duplicate simplification):
// entry 0 is the pin's main gap — for a pin WITHOUT extras it is
// the effective total (gapTotalOf, built-in inclusive); entries
// 1.. are independent extra gap rows (pin.gapList), each its own
// editable card, created ONLY by duplicating a gap card. The copy
// sits directly below the original in the sequence; it never
// merges into a following pin's total and never extends the
// trailing gap. The chart sums the sequence (gapMM), so
// rendering is unchanged. When extras exist, entry 0 stores only
// the FIRST entry's share of the total (setGapTotal writes it as
// the pin's main gap; gapMM adds the extras back on top).
const gapSeqOf = pin => {
  const extras = (pin.gapList || []).map(g => ({ rows: g.rows || 0, mm: g.mm || 0 }));
  if (!extras.length) return [gapTotalOf(pin)];
  const total = gapTotalOf(pin);
  return [{ rows: total.rows - extras.reduce((a, g) => a + g.rows, 0),
            mm: total.mm - extras.reduce((a, g) => a + g.mm, 0) },
          ...extras];
};
const setGapSeq = (pin, seq) => {
  const [main, ...rest] = seq;
  setGapTotal(pin, main || { rows: 0, mm: 0 });
  const extras = rest.filter(g => g.rows || g.mm)
    .map(g => ({ rows: g.rows || 0, mm: g.mm || 0 }));
  if (extras.length) pin.gapList = extras; else delete pin.gapList;
};
// Trailing gap: a gap BELOW the last pin of a side (state.gapEnd
// [Left, Right]) — the one place a gap cannot live on a following
// pin, because there is none. Created by Shift+Enter on the side's
// last row, or by dragging a gap card to the end of its group.
// (Duplicating a gap card no longer creates/extends it — the copy
// stays inside the owner's own sequence, 2026-12-23.)
const gapEndOf = key => state.gapEnd?.[key === "L" ? 0 : 1] || null;
const setGapEnd = (key, t) => {
  const ge = [state.gapEnd?.[0] || null, state.gapEnd?.[1] || null];
  ge[key === "L" ? 0 : 1] =
    t && (t.rows || t.mm) ? { rows: t.rows || 0, mm: t.mm || 0 } : null;
  if (ge[0] || ge[1]) state.gapEnd = ge; else delete state.gapEnd;
};
// Shift+Enter on a pin row: create a gap BELOW that row. On any
// pin but the side's last, the gap lands on the following pin
// (the usual model, default 1 row + 0 pt when none exists yet);
// on the side's LAST pin it creates the side's trailing gap —
// the case the + popup cannot reach (its Gap type needs a pin
// below). The new gap card's Rows field is focused so the size
// can be typed immediately.
function addGapBelow(pinN) {
  for (const g of pinGroups()) {
    const i = g.pins.findIndex(p => p.n === pinN);
    if (i < 0) continue;
    const next = g.pins[i + 1] ? statePinOf(g.pins[i + 1]) : null;
    if (next) {
      const t = gapTotalOf(next);
      if (!t.rows && !t.mm) setGapTotal(next, { rows: 1, mm: 0 });
      buildPins(); render();
      focusGapRows(`.gapCard[data-gap-for="${next.n}"]`);
    } else if (g.key === "L" || g.key === "R") {
      if (!gapEndOf(g.key)) setGapEnd(g.key, { rows: 1, mm: 0 });
      buildPins(); render();
      focusGapRows(`.gapCard[data-gap-trail="${g.key}"]`);
    }
    return;
  }
}
const focusGapRows = sel => requestAnimationFrame(() => {
  const inp = document.querySelector(`${sel} input`);
  if (inp) { inp.focus(); inp.select(); }
});
// Four-band drag commit (parts under a non-{L,R} side selection):
// the same transport rules as commitRowDrag — gap sequences travel
// with their cards and land on the next pin of the band — but the
// order lives in state.sideOrder4 ({ top, left, right, bottom }),
// written only when the drop departs from the effective bands and
// cleared when a drag restores them. Two simplifications vs the
// two-band path: gap parts left over at a band's end fold into the
// band's last pin as one extra entry (the chart sums the sequence,
// so the drawn displacement is identical), and the L/R-only
// trailing gap (state.gapEnd) is left untouched.
function commitBandDrag(wrap) {
  const itemsOf = key => [...wrap.querySelectorAll(
    `.pinCard[data-group="${key}"]`)].map(c => c.classList.contains("gapCard")
      ? (c.dataset.gapTrail ? { gapTrail: c.dataset.gapTrail }
         : { gapFor: +c.dataset.gapFor, gapIdx: +(c.dataset.gapIdx || 0) })
      : { n: +c.dataset.n });
  const byN = n => state.pins.find(p => p.n === n);
  const groups = pinGroups();
  const pkg = pkgOf(state);
  const builtInOf = p => pkg?.pkgGap?.[p.n] || 0;
  const captureSettings = items => {
    const settings = new Map();
    for (const it of items) if (it.gapFor != null) {
      const owner = byN(it.gapFor);
      if (!owner) continue;
      const entry = gapSeqOf(owner)[it.gapIdx || 0];
      if (!entry) continue;
      const part = (it.gapIdx || 0) === 0
        ? { rows: entry.rows - builtInOf(owner), mm: entry.mm || 0 }
        : { rows: entry.rows || 0, mm: entry.mm || 0 };
      if (!settings.has(it.gapFor)) settings.set(it.gapFor, []);
      settings.get(it.gapFor).push(part);
    }
    return settings;
  };
  // Capture EVERY band's gap settings before any band's pins are
  // cleared below (simplest-drag rule, 2026-12-24): a pin dragged
  // out of its side leaves its gap card behind in the old side,
  // so at commit time a gap card and its owner pin can sit in
  // DIFFERENT bands — clearing the owner's new band first would
  // delete the gap before its own band's pass could read it, and
  // the gap that should have stayed would silently vanish.
  const captured = {};
  for (const key of ["T", "L", "R", "B"]) {
    const items = itemsOf(key);
    captured[key] = { items, settings: captureSettings(items) };
  }
  const seqs = {};
  for (const [key, name] of [["T", "top"], ["L", "left"], ["R", "right"], ["B", "bottom"]]) {
    const { items, settings } = captured[key];
    const bandPins = items.filter(i => i.n != null)
      .map(i => byN(i.n)).filter(Boolean);
    for (const p of bandPins) { delete p.gap; delete p.gapSet; delete p.gapList; }
    let pending = [], lastPin = null;
    const assigned = new Set();
    for (const it of items) {
      if (it.gapFor != null) {
        const parts = settings.get(it.gapFor);
        if (parts?.length) pending.push(parts.shift());
        continue;
      }
      if (it.gapTrail) continue; // gapEnd is L/R state; untouched here
      const p = byN(it.n); if (!p) continue;
      if (pending.length) {
        const [first, ...rest] = pending;
        setGapSeq(p, [{ rows: builtInOf(p) + first.rows, mm: first.mm },
                      ...rest.map(({ rows, mm }) => ({ rows, mm }))]);
        assigned.add(p.n); pending = [];
      }
      lastPin = p;
    }
    if (pending.length && lastPin) {
      const seq = gapSeqOf(lastPin);
      seq.push({ rows: pending.reduce((a, g) => a + (g.rows || 0), 0),
                 mm: pending.reduce((a, g) => a + (g.mm || 0), 0) });
      setGapSeq(lastPin, seq);
    }
    for (const n of settings.keys())
      if (!assigned.has(n)) { const p = byN(n); if (p) setGapSeq(p, []); }
    // Pin 0 never enters the stored assignment: its band
    // placement is derived by chartBands (bottom-band rule),
    // so the drag commit records numbered pins only — and the
    // default comparison below reads the default bands the
    // same way.
    seqs[name] = items.filter(i => i.n != null && i.n !== 0).map(i => i.n);
  }
  const dflt = editorBands({ ...state, sideOrder4: undefined });
  const same = dflt && SIDE_KEYS.every(k =>
    seqs[k].join() === dflt[k].filter(p => p.n !== 0).map(p => p.n).join());
  if (same) delete state.sideOrder4;
  else state.sideOrder4 = seqs;
  buildPins(); render();
}
function commitRowDrag(wrap) {
  if (editorBands(state)) return commitBandDrag(wrap);
  const itemsOf = key => [...wrap.querySelectorAll(
    `.pinCard[data-group="${key}"]`)].map(c => c.classList.contains("gapCard")
      ? (c.dataset.gapTrail ? { gapTrail: c.dataset.gapTrail }
         : { gapFor: +c.dataset.gapFor, gapIdx: +(c.dataset.gapIdx || 0) })
      : { n: +c.dataset.n });
  const L = itemsOf("L"), R = itemsOf("R");
  if (!L.length && !R.length) return;
  // The DOM lists the bands in chart order under the fixed
  // reading directions, so the commit below reads the item
  // sequences exactly as listed — no display translation at
  // this boundary (the per-side display flip is cancelled,
  // 2026-12-25 23:45).
  const byN = n => state.pins.find(p => p.n === n);
  // Gaps first, as SEQUENCES (gapSeqOf): each gap card transports
  // its USER part — entry 0 carries (its share of the total minus
  // its owner's built-in rows), an extra entry (a duplicated card)
  // carries its own value — and the parts keep their DOM order.
  // Landing on a pin writes built-in(that pin) + first part as
  // the new main entry and the remaining parts as that pin's
  // extra entries, via setGapSeq. Clear each side's gap fields,
  // reassign by item walk — gap cards' settings land on the next
  // pin card in their group. A pin whose gap cards moved away and
  // got nothing keeps NO gap: setGapSeq([]) suppresses a built-in
  // that would resurrect.
  const pkg = pkgOf(state);
  const builtInOf = p => pkg?.pkgGap?.[p.n] || 0;
  const captureSettings = items => {
    const settings = new Map();
    for (const it of items) if (it.gapFor != null) {
      const owner = byN(it.gapFor);
      if (!owner) continue;
      const entry = gapSeqOf(owner)[it.gapIdx || 0];
      if (!entry) continue;
      const part = (it.gapIdx || 0) === 0
        ? { rows: entry.rows - builtInOf(owner), mm: entry.mm || 0 }
        : { rows: entry.rows || 0, mm: entry.mm || 0 };
      if (!settings.has(it.gapFor)) settings.set(it.gapFor, []);
      settings.get(it.gapFor).push(part);
    }
    return settings;
  };
  // Capture BOTH sides' gap settings before either side's pins
  // are cleared (same cross-group hazard as commitBandDrag: a
  // pin dragged across sides leaves its gap card behind, and the
  // first side's clear would delete that gap before the second
  // side's pass read it).
  const settingsL = captureSettings(L), settingsR = captureSettings(R);
  const applyGaps = (items, key, settings) => {
    // A trailing gap card transports its FULL value (no built-in
    // anywhere at the end of a side); capture before clearing.
    const trailItem = items.find(i => i.gapTrail);
    const trailVal = trailItem ? gapEndOf(key) : null;
    const sidePins = items.filter(i => i.n != null)
      .map(i => byN(i.n)).filter(Boolean);
    for (const p of sidePins) { delete p.gap; delete p.gapSet; delete p.gapList; }
    setGapEnd(key, null); // rewritten below if a gap ends trailing
    let pending = [], lastPin = null;
    const assigned = new Set();
    for (const it of items) {
      if (it.gapFor != null) {
        const parts = settings.get(it.gapFor);
        if (parts?.length) pending.push(parts.shift());
        continue;
      }
      if (it.gapTrail) {
        if (trailVal) pending.push({ rows: trailVal.rows || 0,
                                  mm: trailVal.mm || 0, isTotal: true });
        continue;
      }
      const p = byN(it.n); if (!p) continue;
      if (pending.length) {
        const [first, ...rest] = pending;
        const main = first.isTotal ? { rows: first.rows, mm: first.mm }
          : { rows: builtInOf(p) + first.rows, mm: first.mm };
        setGapSeq(p, [main, ...rest.map(({ rows, mm }) => ({ rows, mm }))]);
        assigned.add(p.n); pending = [];
      }
      lastPin = p;
    }
    // Gap entries left over at the end of the group become the
    // side's TRAILING gap (gapEnd) — they no longer merge into
    // the last pin's own gap (that moved the pin instead of
    // extending the side below it). gapEnd holds ONE value, so a
    // dragged sequence sums into it; that merge is drag-only —
    // duplicating a card never touches the trailing gap.
    if (pending.length) setGapEnd(key, {
      rows: pending.reduce((a, g) => a + (g.rows || 0), 0),
      mm: pending.reduce((a, g) => a + (g.mm || 0), 0) });
    for (const n of settings.keys())
      if (!assigned.has(n)) { const p = byN(n); if (p) setGapSeq(p, []); }
  };
  applyGaps(L, "L", settingsL); applyGaps(R, "R", settingsR);
  const pinSeq = items => items.filter(i => i.n != null).map(i => i.n);
  const leftNs = pinSeq(L), rightNs = pinSeq(R);
  if (pkgDefinedSides()) {
    state.sideOrder = [leftNs, rightNs];
  } else if (pkgOf(state)?.sides === 4) {
    // Perimeter (quad) packages: the flat state.pins order does
    // not drive the chart (the perimeter derivation does), so a
    // drag lives in state.sideOrder, like package-defined sides.
    // Written only when the drop order actually departs from the
    // derivation; a drag back to the derived order clears it, so
    // a no-op drag on a pristine quad part changes nothing.
    const act = activePins(state).filter(p => p.n !== 0);
    const dflt = chartSides(pkgOf(state), act);
    if (leftNs.join() === dflt.left.map(p => p.n).join() &&
        rightNs.join() === dflt.right.map(p => p.n).join())
      delete state.sideOrder;
    else state.sideOrder = [leftNs, rightNs];
  } else {
    const numbered = [...leftNs, ...[...rightNs].reverse()]
      .map(byN).filter(Boolean);
    const seen = new Set();
    const uniq = numbered.filter(p => !seen.has(p) && seen.add(p));
    const inDrag = new Set(uniq.map(p => p.n));
    // NOTE: inDrag holds pin NUMBERS — test p.n, never the pin
    // object (has(p) silently kept every pin in `rest` and the
    // 2026-12-22 drag duplicated the whole list into state).
    const rest = state.pins.filter(p => p.n !== 0 && !inDrag.has(p.n));
    const pin0 = state.pins.filter(p => p.n === 0);
    state.pins = [...uniq, ...rest, ...pin0];
    // Cross-side drag (Item B, 2026-12-23): the flat state.pins
    // order re-splits at ceil(N/2), so it can only represent a
    // BALANCED split. A cross-side move makes the split unequal,
    // and the re-split silently moved the boundary pin of the
    // fuller side across to the other side on commit (the pin the
    // user never touched changed sides). Keep the exact partition
    // as a sideOrder override instead — chartSides honours a
    // complete override on every 2-sided package. A drag back to
    // the balanced split clears the override and the part returns
    // to the pure flat model, byte-identical to before.
    const draggedTotal = leftNs.length + rightNs.length;
    if (leftNs.length !== Math.ceil(draggedTotal / 2))
      state.sideOrder = [leftNs, rightNs];
    else delete state.sideOrder;
  }
  buildPins(); render();
}
// Arm one card (pin row or gap row) as a drag item: the grip is the
// only drag source; dragstart/dragend/dragover are shared so pin
// rows and gap rows behave identically within their side group.
function armCardDrag(wrap, card, grip) {
  grip.addEventListener("mousedown", () => { card.draggable = true; });
  grip.addEventListener("mouseup", () => { card.draggable = false; });
  card.addEventListener("dragstart", e => {
    card.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain",
      card.classList.contains("gapCard") ? `gap:${card.dataset.gapFor}` : String(card.dataset.n));
  });
  card.addEventListener("dragend", () => {
    card.classList.remove("dragging"); card.draggable = false;
    commitRowDrag(wrap);
  });
  card.addEventListener("dragover", e => {
    const drag = wrap.querySelector(".pinCard.dragging");
    if (!drag || drag === card) return;
    const dragGrp = drag.dataset.group, cardGrp = card.dataset.group;
    if (!dragGrp || !cardGrp) return;
    // Gap cards stay within their own side (a gap belongs to its
    // side's sequence). PIN rows may also be dragged into the
    // OTHER side group: the card adopts the group it is dropped
    // into, and commitRowDrag rewrites both sides from the DOM
    // (sideOrder for package-defined sides, the state.pins split
    // for default parts) — the chart follows the same model.
    if (drag.classList.contains("gapCard") && dragGrp !== cardGrp) return;
    // Known packages' assignments are fixed (2026-12-24
    // refinement): a pin row may reorder within its own side
    // group only — crossing into another group is reserved for
    // the user's own Custom parts (assignmentEditable).
    if (dragGrp !== cardGrp && !assignmentEditable()) return;
    e.preventDefault();
    const r = card.getBoundingClientRect();
    const after = (e.clientY - r.top) > r.height / 2;
    moveDragCard(drag, cardGrp, after ? card.nextSibling : card);
  });
}
// The simplest drag rule (Mingjie 2026-12-24 12:36, superseding
// the Item B drag bundle of 2026-12-23): ONLY the dragged card
// moves — a pin card leaves its gap cards behind, a gap card
// moves alone, and nothing else travels, rewrites or reassigns
// as a rider. The gap a pin leaves behind stays in its original
// side at its original sequence position (the drag commit then
// reads it there, as the gap of the pin that now follows it);
// the moved pin lands in the destination with no gap attached.
// Move the one dragged card before refEl (null = the end of the
// list), adopting destGrp as its group.
function moveDragCard(drag, destGrp, refEl) {
  drag.dataset.group = destGrp;
  // The fold class follows the destination group: a card landing
  // in a folded group hides with it (the folded-header drop),
  // and one moved back out reappears.
  drag.classList.toggle("pinFoldedRow", sideFolded(destGrp));
  const parent = (refEl || drag).parentNode;
  refEl ? parent.insertBefore(drag, refEl) : parent.appendChild(drag);
}
// ---- Pin add / remove (2026-12-24 unification) ----
// On Custom parts the pin list is the user's own data (the
// package supplies only a pin-number ceiling), so any side group
// can grow a pin and any pin can be removed outright — which side
// carries which pins is the user's decision, made here and with
// the Sides row and drags, never in package metadata. The new pin
// takes the next free number and lands at the end of the group it
// was added from; the assignment write mirrors the drag commits —
// the four-band assignment (sideOrder4) on the band path, the
// two-band writes (sideOrder / the state.pins split) on the
// two-band path. Removing a pin strips its number from every
// assignment list that names it. Catalogue packages define their
// pins, so neither action exists there.
function addPinToSide(key) {
  if (!assignmentEditable()) return;
  const n = Math.max(0, ...state.pins.map(p => p.n)) + 1;
  const pin = { n, rows: [[]] };
  const gnd = state.pins.find(p => p.n === 0);
  state.pins = [...state.pins.filter(p => p.n !== 0), pin,
                ...(gnd ? [gnd] : [])];
  if (state.pkgCustom && n > (state.pkgCustom.pins || 0))
    state.pkgCustom.pins = n;
  const name = { T: "top", L: "left", R: "right", B: "bottom" }[key];
  const strip = arr => arr.filter(m => m !== n);
  const bands = editorBands(state);
  if (bands) {
    // Pin 0 is derived placement (bottom-band rule), never a
    // stored assignment entry — keep it out of sideOrder4.
    const seqs = { top: strip(bands.top.map(p => p.n)).filter(n => n !== 0),
      left: strip(bands.left.map(p => p.n)).filter(n => n !== 0),
      right: strip(bands.right.map(p => p.n)).filter(n => n !== 0),
      bottom: strip(bands.bottom.map(p => p.n)).filter(n => n !== 0) };
    seqs[name].push(n); // unplaced pins stay unplaced (not listed)
    state.sideOrder4 = seqs;
  } else if (state.sideOrder4) {
    // Two-band path with a stored band assignment (the chart
    // honours it): extend the target side in place.
    const so = { top: strip(state.sideOrder4.top || []),
      left: strip(state.sideOrder4.left || []),
      right: strip(state.sideOrder4.right || []),
      bottom: strip(state.sideOrder4.bottom || []) };
    so[name].push(n);
    state.sideOrder4 = so;
  } else {
    // Two-band path: the same writes a cross-side drag commit
    // makes (commitRowDrag) — package-defined sides record a
    // sideOrder, a quad records it against the perimeter
    // derivation, the flat model rewrites state.pins and keeps
    // an unequal split as a sideOrder. Only Left/Right groups
    // exist on this path, so the target is one of those.
    const sides2 = editorSides(state);
    const leftNs = strip(sides2.left.filter(Boolean).map(p => p.n));
    const rightNs = strip(sides2.right.filter(Boolean).map(p => p.n));
    (name === "left" ? leftNs : rightNs).push(n);
    const byN = m => state.pins.find(p => p.n === m);
    if (pkgDefinedSides()) {
      state.sideOrder = [leftNs, rightNs];
    } else if (pkgOf(state)?.sides === 4) {
      const act = activePins(state).filter(p => p.n !== 0);
      const dflt = chartSides(pkgOf(state), act);
      if (leftNs.join() === dflt.left.map(p => p.n).join() &&
          rightNs.join() === dflt.right.map(p => p.n).join())
        delete state.sideOrder;
      else state.sideOrder = [leftNs, rightNs];
    } else {
      const numbered = [...leftNs, ...[...rightNs].reverse()]
        .map(byN).filter(Boolean);
      const seen = new Set();
      const uniq = numbered.filter(p => !seen.has(p) && seen.add(p));
      const inDrag = new Set(uniq.map(p => p.n));
      const rest = state.pins.filter(p => p.n !== 0 && !inDrag.has(p.n));
      const pin0 = state.pins.filter(p => p.n === 0);
      state.pins = [...uniq, ...rest, ...pin0];
      if (leftNs.length !== Math.ceil((leftNs.length + rightNs.length) / 2))
        state.sideOrder = [leftNs, rightNs];
      else delete state.sideOrder;
    }
  }
  buildPins(); render();
}
function removePin(pin) {
  if (!assignmentEditable() || pin.n === 0) return;
  const n = pin.n;
  state.pins = state.pins.filter(p => p !== pin);
  const strip = arr => (arr || []).filter(m => m !== n);
  if (state.sideOrder) {
    const so = [strip(state.sideOrder[0]), strip(state.sideOrder[1])];
    if (so[0].length || so[1].length) state.sideOrder = so;
    else delete state.sideOrder;
  }
  if (state.sideOrder4) {
    const so = { top: strip(state.sideOrder4.top),
      left: strip(state.sideOrder4.left),
      right: strip(state.sideOrder4.right),
      bottom: strip(state.sideOrder4.bottom) };
    if (Object.values(so).some(a => a.length)) state.sideOrder4 = so;
    else delete state.sideOrder4;
  }
  if (state.pkgCustom?.sidePins4)
    for (const k of SIDE_KEYS)
      state.pkgCustom.sidePins4[k] = strip(state.pkgCustom.sidePins4[k]);
  if (state.pkgCustom?.sidePins)
    state.pkgCustom.sidePins = state.pkgCustom.sidePins.map(strip);
  buildPins(); render();
}
export function buildPins() {
  pruneEmptyPin0(); // empty Pin 0 + EP off: row hidden/pruned
  const wrap = $("pinBuilder"); wrap.innerHTML = "";
  // Number order (pinSort): every grip in the list is hidden by
  // one CSS rule keyed off this class — a sort is not a sequence,
  // so the inert greyed grips are pure noise there. Sides mode
  // removes the class and grips render exactly as before.
  wrap.classList.toggle("pinsNumber", pinSortSorted());
  // Every pin's number cell shows its true n — pin-number
  // customization was removed (2026-12-24); custom text rides in
  // a badge block, so there is no display override to resolve and
  // no duplicate-label detection to run.
  const gapRowEl = (pin, key, idx, val) => {
    pin = statePinOf(pin); // gap cards edit the physical pin
    // A gap row is a NORMAL pin row (same .pinCard shell, height,
    // zebra, padding) whose content holds settings instead of
    // functions/badges: Rows stepper, mm field, x delete. A pin
    // with a single gap shows ONE card with its EFFECTIVE total —
    // including rows that exist only because of a package built-in
    // gap (pkgGap, e.g. SOT-23-3's middle pin), visually identical
    // to user gap rows, in the correct side group and position.
    // A pin whose gap was DUPLICATED shows one card per sequence
    // entry (gapSeqOf): entry 0 is the main share of the total,
    // the rest are independent extras — every card shows exactly
    // its own value and the chart draws the sum, so there is still
    // no hidden addition. Editing or deleting writes that entry
    // back (setGapSeq). It is a drag item in its side group
    // exactly like a pin row — same grip; dragging it moves the
    // gap within the side and the Rows/mm settings travel with it.
    const g = val, row = document.createElement("div");
    row.className = "pinCard gapCard"; row.dataset.n = pin.n;
    row.dataset.gapFor = pin.n; row.dataset.gapIdx = idx;
    if (((key === "L" || key === "R") && !pinSortSorted()) ||
        ((key === "T" || key === "B") && !pinSortSorted())) {
      row.dataset.group = key;
      const grip = document.createElement("span");
      grip.className = "pinGrip"; grip.textContent = "⠿";
      grip.setAttribute("aria-label", `Drag gap before pin ${pin.n} within its side`);
      row.appendChild(grip);
      armCardDrag(wrap, row, grip);
    } else if (editorSides(state)) {
      // Ungrouped gap row in a grouped list: inert greyed grip, so
      // it aligns with the pin rows (same rule as Pin 0 / greyed
      // beyond-count pin rows).
      const gripX = document.createElement("span");
      gripX.className = "pinGrip pinGripOff"; gripX.textContent = "⠿";
      gripX.setAttribute("aria-label", `Gap before pin ${pin.n} cannot be dragged here`);
      row.appendChild(gripX);
    }
    // Shared gap-field builder, change mode: the callbacks receive
    // the already-clamped values (rows integer 0..99, mm clamped),
    // never the raw field text.
    const gapF = buildGapFields({
      rows: g.rows || 0, mm: g.mm || 0,
      rowsLabel: `Gap rows before pin ${pin.n}`,
      mmLabel: `Gap mm before pin ${pin.n}`,
      onRows: v => {
        const seq = gapSeqOf(pin);
        seq[idx] = { rows: v, mm: g.mm || 0 };
        setGapSeq(pin, seq);
        buildPins(); render(); },
      onMm: v => {
        const seq = gapSeqOf(pin);
        seq[idx] = { rows: g.rows || 0, mm: v };
        setGapSeq(pin, seq);
        buildPins(); render(); } });
    // Row actions at the RIGHT edge, in the pin rows' action
    // language (.rowTools, 28px borderless): [duplicate] [x].
    const tools = document.createElement("span");
    tools.className = "rowTools gapTools";
    const dup = document.createElement("button"); dup.type = "button";
    dup.textContent = "⧉";
    dup.setAttribute("aria-label", `Duplicate gap before pin ${pin.n} below itself`);
    dup.dataset.tip = "Duplicate this gap below";
    dup.addEventListener("click", () => {
      // The copy is an identical, INDEPENDENT entry placed
      // directly below this card in the pin's own gap sequence
      // (2026-12-23 simplification) — it does NOT add into the
      // following pin's total and does NOT become or extend the
      // trailing gap, even on the side's last pin.
      const seq = gapSeqOf(pin);
      seq.splice(idx + 1, 0, { rows: g.rows || 0, mm: g.mm || 0 });
      setGapSeq(pin, seq);
      buildPins(); render();
    });
    const rm = document.createElement("button"); rm.type = "button";
    rm.textContent = "×";
    rm.setAttribute("aria-label", `Remove gap before pin ${pin.n}`);
    rm.addEventListener("click", () => {
      const seq = gapSeqOf(pin);
      seq.splice(idx, 1);
      setGapSeq(pin, seq);
      buildPins(); render(); });
    tools.append(dup, rm);
    // The "Gap" label sits in the pin-number column (Mingjie
    // 2026-12-23): a .gapNumCol box with the .pinNum column's own
    // metrics, so the combined control starts where a pin row's
    // content starts and gap rows share the pin rows' column grid.
    const numCol = document.createElement("div");
    numCol.className = "gapNumCol";
    numCol.appendChild(gapF.label);
    row.append(numCol, gapF.seg);
    if (gapF.warn) row.appendChild(gapF.warn);
    row.appendChild(tools);
    return row;
  };
  // Trailing gap row: the gap BELOW a side's last pin (gapEnd).
  // Same normal-row shell and controls as a gap row; its settings
  // live in state.gapEnd, not on a pin. Draggable within its side
  // like any gap card — dragging it up turns it into a normal gap
  // on the pin it lands before (commitRowDrag).
  const gapTrailEl = key => {
    const t = gapEndOf(key) || { rows: 0, mm: 0 };
    const row = document.createElement("div");
    row.className = "pinCard gapCard"; row.dataset.gapTrail = key;
    row.dataset.group = key;
    const grip = document.createElement("span");
    if (pinSortSorted()) {
      // Number order: inert greyed grip, like Pin 0's — a sort is
      // not a sequence, so nothing in this view drags.
      grip.className = "pinGrip pinGripOff"; grip.textContent = "⠿";
      grip.setAttribute("aria-label", "Trailing gap cannot be dragged in numeric order");
    } else {
      grip.className = "pinGrip"; grip.textContent = "⠿";
      grip.setAttribute("aria-label", `Drag the trailing gap of the ${key === "L" ? "left" : "right"} side within its side`);
      armCardDrag(wrap, row, grip);
    }
    row.appendChild(grip);
    // Shared gap-field builder, change mode (same clamped
    // callbacks as the Pins-list gap card).
    const gapF = buildGapFields({
      rows: t.rows || 0, mm: t.mm || 0,
      rowsLabel: `Trailing gap rows, ${key} side`,
      mmLabel: `Trailing gap mm, ${key} side`,
      labelTip: "Trailing gap — below the last pin of this side",
      onRows: v => {
        setGapEnd(key, { rows: v, mm: t.mm || 0 });
        buildPins(); render(); },
      onMm: v => {
        setGapEnd(key, { rows: t.rows || 0, mm: v });
        buildPins(); render(); } });
    const tools = document.createElement("span");
    tools.className = "rowTools gapTools";
    // No duplicate button here (2026-12-23): the trailing gap is
    // the LAST item of its side — there is no row below it for an
    // independent copy to land on, and the old button just added
    // the values into the trailing gap itself (the accumulation
    // the user asked to remove). Only x remains.
    const rm = document.createElement("button"); rm.type = "button";
    rm.textContent = "×";
    rm.setAttribute("aria-label", "Remove trailing gap");
    rm.addEventListener("click", () => { setGapEnd(key, null); buildPins(); render(); });
    tools.append(rm);
    // Label in the pin-number column, exactly as the gap card
    // above (one column grid for every row kind).
    const numCol = document.createElement("div");
    numCol.className = "gapNumCol";
    numCol.appendChild(gapF.label);
    row.append(numCol, gapF.seg);
    if (gapF.warn) row.appendChild(gapF.warn);
    row.appendChild(tools);
    return row;
  };
  // badge reserve like the chart: every row pads to the longest badge run
  const badgeReserve = Math.max(0, ...activePins(state).flatMap(p =>
    p.rows.map(r => r.filter(b => b.badge || b.badgeSpacer).length)));
  // Build order: Pin 0 first (no header) — or, when the
  // bottom-band rule places it in the Bottom group (chartBands
  // carries it in the band assignment), as that group's first
  // row below — then side groups with quiet headers (fixed
  // Left -> Bottom -> Right -> Top order), gap row directly
  // above its pin.
  const orderedItems = [];
  const pin0Grouped = pinGroups().some(g => g.pins.some(p => p.n === 0));
  for (const pin of state.pins.filter(p => p.n === 0 && !pin0Grouped))
    orderedItems.push({ pin, key: "0" });
  // Per group, items are built in CHART order (one gap item
  // per gap-sequence entry, directly before its pin; the
  // trailing gap last) and listed exactly so — the fixed
  // reading directions (2026-12-25 23:45) mean the listed
  // order IS the chart order; nothing is flipped for display.
  // Number order (pinSort): the groups merge into ONE list sorted
  // ascending by pin number — no side headers; per-side trailing
  // gaps trail the merged list (Left's, then Right's), still
  // editable. L/R order iterates pinGroups() exactly as before.
  const viewGroups = pinSortSorted()
    ? [{ name: null, key: "N",
         pins: pinGroups().flatMap(g => g.pins).sort((a, b) => a.n - b.n) }]
    : pinGroups();
  const offKeys = new Set(viewGroups.filter(g => g.off).map(g => g.key));
  // A turned band's FIRST entry carries, folded into its
  // gapSet total, the source side's trailing term PLUS the
  // frame slack (the pair-field / image-area alignment space
  // the mirror centres the band in). The slack is frame
  // geometry, not sequence data — it is never a gap card.
  // trailInOf recovers the real part: the source side's
  // trailing term (state.gapEnd for a physical Left/Right
  // source, none for Top/Bottom), found by matching the
  // group's pin set against the physical bands. undefined
  // when no physical side matches (a fanned band) — the
  // caller then keeps the entry's full total.
  const physNow = physicalBands(pkgOf(state),
    activePins(state).filter(p => p.n !== 0));
  const trailInOf = g => {
    const set = new Set(g.pins.map(p => p.n));
    for (const side of SIDE_KEYS) {
      const arr = physNow[side] || [];
      if (arr.length && arr.length === set.size &&
          arr.every(p => set.has(p.n)))
        return side === "left" ? (state.gapEnd?.[0] || null)
          : side === "right" ? (state.gapEnd?.[1] || null) : null;
    }
    return undefined;
  };
  // The listing IS the solved sequence (one-path item 7,
  // 2026-12-25, Mingjie's SOT-23 case): gap cards come from
  // each band entry's OWN solved leading gap — the attachment
  // chartBands / editorSides produced, turned clones
  // included — never re-derived from the state pin's physical
  // gap sequence, and no placement rule moves a card across
  // its pin. An unturned entry IS its state pin, so its cards
  // are the pin's gap sequence as always. A turned entry (a
  // gap clone) carries its leading gap as ONE solved total
  // (gapSet, the summed sequence the chart draws); the card's
  // editing owner is the pin whose physical gap that total
  // is: reverseGapSeq gives turned entry j the source
  // leading total of the pin at turned position j-1, so the
  // owner is the PREVIOUS entry's pin. At the sequence head
  // (the source side's trailing term + field slack, which
  // has no pin owner) the card rides the entry's own pin,
  // as the pre-verbatim builder did for that slot. The band's
  // solved trailing term (.trail — the source side's head
  // end space, carried to the tail by the turn) renders
  // after the last pin, owned by that pin (the source
  // side's head pin). Interior gaps stay interior and end
  // spaces stay at the ends at every pose, for every part,
  // because the sequence says so — Micro-B's 2.23 mm end
  // space and SOT-23's interior gap alike.
  for (const g of viewGroups) {
    const folded = !!g.name && sideFolded(g.key);
    if (g.name) orderedItems.push({ hdr: g.name, key: g.key, pins: g.pins, folded, off: !!g.off });
    const items = [];
    const seq = g.seq && g.seq.length === g.pins.length ? g.seq : null;
    g.pins.forEach((pin, pos) => {
      const gapItems = [];
      if (pin.n !== 0) {
        const entry = seq ? seq[pos] : null;
        if (entry && entry !== statePinOf(entry)) {
          const T = gapMM(pkgOf(state), entry);
          const lead = pos === 0 ? trailInOf(g) : T;
          const val = lead === undefined ? T : lead;
          if (val && (val.rows || val.mm)) {
            const owner = pos > 0
              ? statePinOf(seq[pos - 1]) : statePinOf(entry);
            gapItems.push({ gap: owner, key: g.key, idx: 0,
              val: { rows: val.rows || 0, mm: val.mm || 0 } });
          }
        } else {
          const spin = statePinOf(pin);
          gapSeqOf(spin).forEach((gv, gi) => {
            if (gv.rows || gv.mm) gapItems.push({ gap: spin, key: g.key, idx: gi, val: gv });
          });
        }
      }
      items.push(...gapItems);
      items.push({ pin, key: g.key });
    });
    if (seq && g.trail && (g.trail.rows || g.trail.mm) &&
        g.pins.length) {
      const trailCard = { gap: statePinOf(seq[seq.length - 1]),
        key: g.key, idx: 0,
        val: { rows: g.trail.rows || 0, mm: g.trail.mm || 0 } };
      // A one-pin band's turned trail is that pin's own
      // leading gap come full circle (the mirror of a
      // one-entry sequence fixes its pin; the gap datum is
      // the pin's leading gap in the side's own sequence,
      // e.g. SOT-23's [Gap, 3]) — it lists in front of its
      // pin. Multi-pin bands carry the trail at the tail
      // (Micro-B's end space after pin 5).
      if (g.pins.length === 1) items.splice(items.length - 1, 0, trailCard);
      else items.push(trailCard);
    }
    if (g.key === "N") {
      if (gapEndOf("L")) items.push({ trail: "L" });
      if (gapEndOf("R")) items.push({ trail: "R" });
    } else if ((g.key === "L" || g.key === "R") && gapEndOf(g.key))
      items.push({ trail: g.key });
    if (folded) for (const it of items) it.folded = true;
    orderedItems.push(...items);
    // A selected side with nothing in it still gets a presence:
    // a drop zone under its header, so a pin can be dragged or
    // added into it (2026-12-24 unification).
    if (!items.length && g.name && !pinSortSorted())
      orderedItems.push({ zone: g.key, folded });
  }
  // Drop zone for a selected side group that carries no pins
  // yet: a pin card dragged over it adopts the group (the same
  // single-card move as a card dragover); on dragend the band
  // commit writes the assignment. Gap cards never land here (a
  // gap belongs to its side's sequence, and this side has none).
  const groupZoneEl = key => {
    const z = document.createElement("div");
    z.className = "pinGroupEmpty"; z.dataset.group = key;
    z.textContent = "No pins on this side — drop a pin here, or + to add one";
    z.addEventListener("dragover", e => {
      const drag = wrap.querySelector(".pinCard.dragging");
      if (!drag || drag.classList.contains("gapCard")) return;
      if (drag.dataset.group === key) return;
      e.preventDefault();
      moveDragCard(drag, key, z);
    });
    return z;
  };
  for (const item of orderedItems) {
    if (item.zone) {
      const z = groupZoneEl(item.zone);
      if (item.folded) z.classList.add("pinFoldedRow");
      wrap.appendChild(z); continue;
    }
    if (item.hdr) {
      const h = document.createElement("div");
      h.className = "pinSideHdr" + (item.folded ? " folded" : "") +
        (item.off ? " sideOff" : "");
      h.dataset.group = item.key;
      // Header layout (2026-12-24 side-order bundle, Mingjie's
      // spec): [fold chevron | side name | SVG direction toggle |
      // direction text] — the name sits in a fixed-width cell so
      // the four toggles form one aligned column, and the toggle
      // sits beside the name, never floated to the header's right
      // edge. The chevron leads EVERY header identically, so the
      // toggle column keeps its one x position, folded or not.
      const foldBtn = document.createElement("button"); foldBtn.type = "button";
      foldBtn.className = "pinSideFold";
      foldBtn.setAttribute("aria-expanded", String(!item.folded));
      foldBtn.setAttribute("aria-label",
        `${item.folded ? "Expand" : "Collapse"} the ${item.hdr} side group`);
      foldBtn.dataset.tip =
        `${item.folded ? "Expand" : "Collapse"} the ${item.hdr} side group`;
      foldBtn.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
      foldBtn.addEventListener("click", () => {
        setSideFolded(item.key, !sideFolded(item.key));
        buildPins();
      });
      h.appendChild(foldBtn);
      const lbl = document.createElement("span");
      lbl.className = "pinSideName"; lbl.textContent = item.hdr;
      h.appendChild(lbl);
      if (item.off) {
        const tag = document.createElement("span");
        tag.className = "pinSideOffTag";
        tag.textContent = "Side disabled — not on chart · drag a pin out to move it";
        h.appendChild(tag);
      }
      if (item.pins && item.pins.length >= 2) {
        // Fixed direction indicator (Mingjie 2026-12-25
        // 23:45: the per-side reorder is CANCELLED): the
        // arrow shows the group's FIXED reading direction —
        // down for Left/Right (top -> bottom), right for
        // Top/Bottom (left -> right) — and the text beside
        // it shows the listed range, first -> last pin of
        // the band as listed. Neither is a control: the
        // listing always reads in this direction.
        const range = `${item.pins[0].n} → ${item.pins[item.pins.length - 1].n}`;
        const vertical = item.key === "L" || item.key === "R";
        const deg = vertical ? 0 : 270;
        const ind = document.createElement("span");
        ind.className = "pinDirBtn";
        ind.dataset.tip =
          `${item.hdr} pins read ${range} (${vertical ? "top to bottom" : "left to right"})`;
        ind.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g transform="rotate(${deg} 12 12)"><path d="M12 4v14"/><path d="m6 13 6 6 6-6"/></g></svg>`;
        h.appendChild(ind);
        const txt = document.createElement("span");
        txt.className = "pinDirText"; txt.textContent = range;
        h.appendChild(txt);
      }
      if (assignmentEditable()) {
        // Editable parts (assignmentEditable: image packages
        // from any origin, the user's own Custom parts) own
        // their pin list: any side group can grow a pin (the
        // pin-number ceiling grows with it). Fixed packages
        // get no button.
        const add = document.createElement("button"); add.type = "button";
        add.className = "pinSideAdd"; add.textContent = "+";
        add.setAttribute("aria-label", `Add a pin to the ${item.hdr} side`);
        add.dataset.tip = `Add a pin to the ${item.hdr} side`;
        add.addEventListener("click", () => {
          // Adding to a folded group unfolds it first, so the
          // user sees where the new pin went.
          setSideFolded(item.key, false);
          addPinToSide(item.key);
        });
        h.appendChild(add);
      }
      if (item.folded) {
        // A pin dragged onto a FOLDED header joins that side,
        // appended: the card alone moves to the end of the group
        // (just before the next group's header) and hides with
        // it; the dragend commit reads it there, so cross-side
        // drag works without unfolding first. Gap cards never
        // land here (a gap belongs to its own side's sequence),
        // and crossing sides keeps the assignmentEditable gate
        // the card dragover enforces.
        h.addEventListener("dragover", e => {
          const drag = wrap.querySelector(".pinCard.dragging");
          if (!drag || drag.classList.contains("gapCard")) return;
          const dragGrp = drag.dataset.group;
          if (!dragGrp || dragGrp === item.key) return;
          if (!assignmentEditable()) return;
          e.preventDefault();
          let ref = h.nextElementSibling;
          while (ref && !ref.classList.contains("pinSideHdr"))
            ref = ref.nextElementSibling;
          moveDragCard(drag, item.key, ref);
        });
      }
      wrap.appendChild(h); continue;
    }
    if (item.trail) {
      const t = gapTrailEl(item.trail);
      if (item.folded) t.classList.add("pinFoldedRow");
      // A trailing gap in a disabled group greys exactly like
      // that group's pins (same .pinInactive treatment; its grip
      // and fields behave as the greyed pins' do).
      if (offKeys.has(item.trail)) t.classList.add("pinInactive");
      wrap.appendChild(t); continue;
    }
    if (item.gap) {
      const gr = gapRowEl(item.gap, item.key, item.idx, item.val);
      if (item.folded) gr.classList.add("pinFoldedRow");
      // A gap row in a disabled group greys exactly like that
      // group's pins (Mingjie 2026-12-24: "The gap in the bottom
      // side should be greyed out too") — same .pinInactive
      // treatment; its grip stays live and its fields behave as
      // the greyed pins' fields do.
      if (offKeys.has(item.key)) gr.classList.add("pinInactive");
      wrap.appendChild(gr); continue;
    }
    const pin = item.pin;
    const card = document.createElement("div"); card.className = "pinCard"; card.dataset.n = pin.n;
    card.dataset.group = item.key;
    // Disabled side: a disabled side's pins grey out
    // like beyond-count pins (.pinInactive) but their grips stay
    // LIVE (the armCardDrag branch below does not check this
    // class) — greyed, excluded from the chart, still draggable.
    if (offKeys.has(item.key)) card.classList.add("pinInactive");
    const pkgPins = pkgPinCount(state);
    if (pin.n > pkgPins) card.classList.add("pinInactive");
    // Pin 0 with a function but EP option off: grey like beyond-count
    // pins (data kept/editable, excluded from chart, revives on enable;
    // empty Pin 0 was pruned above, so no grey ghost row)
    if (pin.n === 0 && !state.ep) {
      card.classList.add("pinInactive");
    }
    // Gap cards are orderedItems of their own now (built above,
    // so a flipped right group carries them with their pins).
    const num = document.createElement("div"); num.className = "pinNum";
    const numVal = document.createElement("span");
    numVal.className = "pinNumVal";
    numVal.textContent = String(pin.n);
    numVal.setAttribute("aria-label", `Pin ${pin.n}`);
    numVal.dataset.tip = "The pin's true number — for custom text by a pin, add a badge block";
    num.appendChild(numVal);
    const rowsWrap = document.createElement("div"); rowsWrap.className = "pinRows";
    // Grip handle: the ONLY drag source for the row — every
    // grouped row on every package type gets one (default split,
    // sidePins, headers, quad perimeter bands). Blocks/caret/
    // keyboard inside the row are untouched (drag is armed from
    // the grip alone).
    // Pin 0 gets the same grip, greyed out and inert (Pin 0 is not
    // draggable), so its number/badges/blocks share the exact column
    // geometry of every other row instead of shifting left.
    if (pin.n === 0) {
      if (editorSides(state)) {
        const grip0 = document.createElement("span");
        grip0.className = "pinGrip pinGripOff"; grip0.textContent = "⠿";
        grip0.setAttribute("aria-label", "Pin 0 cannot be dragged");
        card.appendChild(grip0);
      }
    } else if (((item.key === "L" || item.key === "R") && !pinSortSorted()) ||
               ((item.key === "T" || item.key === "B") && !pinSortSorted())) {
      const grip = document.createElement("span");
      grip.className = "pinGrip"; grip.textContent = "⠿";
      grip.setAttribute("aria-label", `Drag pin ${pin.n} to reorder, or move to the other side`);
      card.appendChild(grip);
      armCardDrag(wrap, card, grip);
    } else if (editorSides(state)) {
      // Ungrouped rows in a grouped list (pins beyond the package
      // count, shown greyed): same grip, greyed out and inert like
      // Pin 0's, so their number/blocks share the exact column
      // geometry of the active rows instead of shifting left.
      const gripX = document.createElement("span");
      gripX.className = "pinGrip pinGripOff"; gripX.textContent = "⠿";
      gripX.setAttribute("aria-label", `Pin ${pin.n} is beyond the package pin count`);
      card.appendChild(gripX);
    }
    card.append(num, rowsWrap);
    if (assignmentEditable() && pin.n !== 0) {
      // Editable parts own their pin list: a pin can be
      // removed outright (the rowTools species, at the card's
      // right edge like the gap rows' tools). Its number is
      // stripped from every assignment list (removePin).
      const tools = document.createElement("span");
      tools.className = "rowTools";
      const rm = document.createElement("button"); rm.type = "button";
      rm.textContent = "×";
      rm.setAttribute("aria-label", `Remove pin ${pin.n}`);
      rm.dataset.tip = "Remove this pin";
      rm.addEventListener("click", () => removePin(pin));
      tools.appendChild(rm);
      card.appendChild(tools);
    }
    // No hover "Gap" action here: gaps are inserted from the row's
    // Add (+) block popup, Gap type — one entry point for every row
    // item (2026-12-22, merged for consistency).

    pin.rows.forEach((row, ri) => {
      const rowEl = document.createElement("div");
      rowEl.className = "fnRow";
      rowEl.dataset.pin = pin.n; rowEl.dataset.ri = ri;
      const badgeCol = document.createElement("span"); badgeCol.className = "badgeCol";
      badgeCol.style.flexBasis = (badgeReserve * 30 - 4) + "px";
      if (badgeReserve) rowEl.appendChild(badgeCol);
      const funcWrap = document.createElement("span"); funcWrap.className = "funcWrap";
      rowEl.appendChild(funcWrap);
      const runLen = row.filter(b => b.badge || b.badgeSpacer).length;
      const displayRow = [...row.slice(0, runLen),
        ...Array(ri===0?Math.max(0, badgeReserve - runLen):0).fill(null), ...row.slice(runLen)];
      displayRow.forEach((block, dci) => {
        if (!block) { const e=document.createElement("span");
          e.className="fnChip badgeChip emptySlot"; e.setAttribute("aria-label", "Add badge");
          e.addEventListener("click",()=>openBlockPopup(pin,ri,runLen,null,e,"badge"));
          badgeCol.append(e); return; }
        const ci = row.indexOf(block);
        const chip = document.createElement("span");
        chip.dataset.ci = ci; chip.dataset.pin = pin.n; chip.dataset.ri = ri;
        chip.tabIndex = 0;
        const isBadge = !!(block.badge || block.badgeSpacer);
        let label;
        if (block.badge || block.comment) {
          chip.className = "fnChip " + (block.badge ? "badgeChip" : "commentChip");
          if (block.badge && block.cat) { const st = setOf(block.cat);
            chip.style.background = st.bg; chip.style.color = st.fg; }
          label = block.badge || block.comment;
        } else if (block.badgeSpacer) {
          chip.className = "fnChip badgeChip badgeSpacerChip";
          label = "␣";
        } else if (block.spacer) {
          chip.className = "fnChip spacer";
          label = "␣";
        } else {
          const st = setOf(block.cat);
          chip.className = "fnChip" + (block.kind === "r" ? " remap" : "");
          chip.style.background = st.bg; chip.style.color = st.fg;
          label = block.label;
        }
        chip.appendChild(chipLabel(label));
        chip.setAttribute("aria-label", block.badgeSpacer ? "Badge spacer"
          : block.spacer ? "Spacer" : block.badge ? `${label} badge` : label);
        const refocusAt = (n, r2, c2) => requestAnimationFrame(() =>
          document.querySelector(
            `.fnChip[data-pin="${n}"][data-ri="${r2}"][data-ci="${c2}"]`)
            ?.focus({ preventScroll: true }));
        /* Pin drag = same live sortable as sets. Placeholder is
           constrained to the block's valid zone (badges in the badge
           column, functions before any comment, comment at the end),
           so the slot shown is exactly where the block lands. */
        const isComment = !!block.comment;
        let ph = null;
        const placePh = (x, y, ghostRect) => {
          if (!ph) return;
          const builder = $("pinBuilder");
          const br = (builder.closest("details.step") || builder).getBoundingClientRect();
          const outside = x < br.left - 96 || x > br.right + 96 ||
                          y < br.top - 96 || y > br.bottom + 96;
          ph.classList.toggle("invalid", outside);
          if (outside) return; // slot stays; drop outside cancels
          // nearest pin row by vertical centre (gaps between cards
          // belong to the closer row, never to "end of some row")
          let target = null, best = 1e9;
          for (const rEl of builder.querySelectorAll(".fnRow")) {
            const r = rEl.getBoundingClientRect();
            const d = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
            if (d < best) { best = d; target = rEl; }
          }
          if (!target) return;
          builder.querySelectorAll(".fnRow.dropTarget")
            .forEach(rEl => { if (rEl !== target) rEl.classList.remove("dropTarget"); });
          target.classList.add("dropTarget");
          // restore any badge empty-slot hidden for a previous slot
          builder.querySelectorAll(".emptySlot.phHidden")
            .forEach(e => e.classList.remove("phHidden"));
          if (isBadge) {
            const col = target.querySelector(".badgeCol");
            if (!col) return;
            const items = [...col.querySelectorAll(".fnChip[data-ci]")]
              .filter(c => c !== chip);
            movePlaceholder(ph, col, items, x, y,
              col.querySelector(".emptySlot"));
            // placeholder replaces one reserve slot: hide an empty
            // slot so the badge column width never grows mid-drag
            col.querySelector(".emptySlot")?.classList.add("phHidden");
          } else {
            const fw = target.querySelector(".funcWrap");
            const anchor = fw.querySelector(".newlineChip, .rowTools");
            if (isComment) {
              movePlaceholder(ph, fw, [], x, y, anchor);
            } else {
              const items = [...fw.querySelectorAll(".fnChip[data-ci]")]
                .filter(c => c !== chip && !c.classList.contains("commentChip"));
              const comment = fw.querySelector(".commentChip:not(.dragHidden)");
              movePlaceholder(ph, fw, items, x, y,
                comment && comment !== chip ? comment : anchor);
            }
          }
          placeholderCovered(ph, ghostRect);
        };
        attachBlockInteraction(chip, {
          badge: isBadge,
          edit: () => { caret = { pin: pin.n, ri, ci: ci + 1 };
            openBlockPopup(pin, ri, ci, block, chip); },
          duplicate: () => {
            row.splice(ci + 1, 0, structuredClone(block));
            caret = { pin: pin.n, ri, ci: ci + 2 };
            buildPins(); render(); refocusAt(pin.n, ri, ci + 1);
          },
          remove: () => {
            row.splice(ci, 1);
            caret = { pin: pin.n, ri, ci };
            buildPins(); render();
            refocusAt(pin.n, ri, Math.min(ci, row.length - 1));
          },
          dragStart: () => {
            ph = makeDropPlaceholder(label, isBadge);
            chip.after(ph);
            chip.classList.add("dragHidden");
          },
          dragOver: placePh,
          dragCancel: () => buildPins(),
          drop: (x, y) => {
            const builder = $("pinBuilder");
            const br = (builder.closest("details.step") || builder).getBoundingClientRect();
            if (!ph?.isConnected || ph.classList.contains("invalid") ||
                x < br.left - 96 || x > br.right + 96 ||
                y < br.top - 96 || y > br.bottom + 96) {
              buildPins(); return; // outside: cancel, nothing moves
            }
            const target = ph.closest(".fnRow");
            const toPin = state.pins.find(p2 => p2.n === +target.dataset.pin);
            const toRi = +target.dataset.ri;
            // final index = real chips before the placeholder in DOM
            // order (badge column, then function wrap), source excluded
            let count = 0;
            for (const c of target.querySelectorAll(".fnChip[data-ci]")) {
              if (c === chip) continue;
              if (ph.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_PRECEDING)
                count++;
            }
            const sameRow = toPin === pin && toRi === ri;
            moveBlock(pin, ri, ci, toPin, toRi,
              sameRow && ci <= count ? count + 1 : count);
          },
        });
        (block.badge||block.badgeSpacer?badgeCol:funcWrap).appendChild(chip);
      });
      if (caret && caret.pin === pin.n && caret.ri === ri) {
        // Absolute overlay: takes no layout space. Anchor on the actual
        // block chips (badges live inside .badgeCol, so rowEl.children
        // indices do not match row indices).
        const c = document.createElement("span"); c.className = "rowCaret";
        rowEl.appendChild(c);
        requestAnimationFrame(() => {
          const chips = [...rowEl.querySelectorAll(".fnChip[data-ci]")];
          const prev = chips.filter(x => +x.dataset.ci < caret.ci).pop();
          const next = chips.find(x => +x.dataset.ci >= caret.ci);
          const ref = prev || next;
          if (ref) {
            c.style.left = (prev ? prev.offsetLeft + prev.offsetWidth + 1 + (caret.side === "func" && next ? (next.offsetLeft - 3) - (prev.offsetLeft + prev.offsetWidth + 1) : 0)
                                 : Math.max(0, next.offsetLeft - 3 - (caret.side === "badge" ? 8 : 0))) + "px";
            c.style.top = ref.offsetTop + "px";
            c.style.height = ref.offsetHeight + "px";
          } else {
            c.style.left = (badgeReserve ? badgeCol.offsetLeft + badgeCol.offsetWidth + 2 : 0) + "px";
            c.style.top = "3px"; c.style.height = "22px";
          }
        });
      }
      const tools = document.createElement("span"); tools.className = "rowTools";
      const mk = (label, title, fn) => {
        const b = document.createElement("button");
        b.type = "button"; b.textContent = label; b.setAttribute("aria-label", title);
        b.addEventListener("click", () => fn(b)); tools.appendChild(b);
      };
      mk("+", "Add block", btn =>
        openBlockPopup(pin, ri, row.length, null, btn));
      if (ri < pin.rows.length - 1) {
        const nl = document.createElement("span");
        nl.className = "fnChip newlineChip"; nl.textContent = "↵";
        nl.setAttribute("aria-label", "Newline");
        const x = document.createElement("span"); x.textContent = "×";
        x.className = "blkZone del earOnly"; x.setAttribute("aria-label", "Join next row");
        const joinNext = () => {
          row.push(...pin.rows[ri + 1]); pin.rows.splice(ri + 1, 1);
          buildPins(); render(); };
        x.addEventListener("click", ev => { ev.stopPropagation(); joinNext(); });
        nl.appendChild(x);
        // Phone: the ear is hidden (mobile bundle), so tapping
        // the chip itself opens the one popup shell carrying the
        // same Join action — the action is never lost with the
        // ear. Desktop: the chip body stays inert, as before.
        nl.addEventListener("click", () => {
          if (!phoneView()) return;
          showPopup(nl, pop => {
            const b = document.createElement("button"); b.type = "button";
            b.className = "joinAction"; b.textContent = "Join next row";
            b.addEventListener("click", () => { closePopup(); joinNext(); });
            pop.appendChild(b);
          }, { focus: pop => pop.querySelector("button")?.focus() });
        });
        funcWrap.appendChild(nl);
      }
      rowEl.addEventListener("click", e => {
        if (e.target.closest(".fnChip,button")) return;
        const chips = [...rowEl.querySelectorAll(".fnChip[data-ci]")];
        let best = { ci: row.length, d: 1e9 };
        for (const ch of chips) { const r = ch.getBoundingClientRect(), ci = +ch.dataset.ci;
          for (const [x, c] of [[r.left, ci], [r.right, ci + 1]]) {
            const d = Math.hypot(e.clientX - x, e.clientY - (r.top + r.height / 2)); if (d < best.d) best = { ci: c, d }; } }
        caret = { pin: pin.n, ri, ci: best.ci }; buildPins();
      });
      rowEl.addEventListener("dblclick", e => {
        if (e.target.closest(".fnChip,button")) return;
        // anchor at the click point itself, not the far-away row tools
        const pt = { getBoundingClientRect: () =>
          ({ left: e.clientX, right: e.clientX, top: e.clientY,
             bottom: e.clientY, width: 0, height: 0 }) };
        openBlockPopup(pin, ri, row.length, null, pt);
      });
      funcWrap.appendChild(tools);
      rowsWrap.appendChild(rowEl);
    });
    if (item.folded) card.classList.add("pinFoldedRow");
    wrap.appendChild(card);
  }
}


function caretAnchor(pin, ci) {
  const card = [...$("pinBuilder").children].find(c => +c.dataset.n === pin.n);
  const rowEl = card?.querySelectorAll(".fnRow")[caret.ri];
  if (!rowEl) return rowEl;
  const chips = [...rowEl.querySelectorAll(".fnChip[data-ci]")];
  return chips.find(x => +x.dataset.ci >= ci) ||
         chips.filter(x => +x.dataset.ci < ci).pop() || rowEl;
}
document.addEventListener("keydown", e => {
  if (!caret || popupEl) return;
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "")) return;
  const pin = state.pins.find(p => p.n === caret.pin);
  const row = pin?.rows[caret.ri]; if (!row) return;
  const ci = Math.min(caret.ci, row.length);
  const runLen0 = row.filter(b => b.badge || b.badgeSpacer).length;
  if (e.key === "ArrowLeft") {
    if (ci === runLen0 && caret.side === "func") caret.side = "badge";
    else if (ci === 0 && caret.side === "func") caret.side = "badge";
    else { caret.ci = Math.max(0, ci - 1); caret.side = caret.ci === runLen0 ? "func" : undefined; }
    buildPins(); caretHistory[historyIdx] = {...caret}; }
  else if (e.key === "ArrowRight") {
    if (ci === runLen0 && caret.side !== "func") caret.side = "func";
    else { caret.ci = Math.min(row.length, ci + 1); caret.side = undefined; }
    buildPins(); caretHistory[historyIdx] = {...caret}; }
  else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
    e.preventDefault();
    const flat = displayPins().flatMap(p => p.rows.map((r, ri) => ({ pin: p.n, ri, len: r.length })));
    const i = flat.findIndex(x => x.pin === caret.pin && x.ri === caret.ri);
    const j = Math.max(0, Math.min(flat.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)));
    caret = { pin: flat[j].pin, ri: flat[j].ri, ci: Math.min(ci, flat[j].len) };
    buildPins(); caretHistory[historyIdx] = {...caret};
    document.querySelector(".rowCaret")?.scrollIntoView({ block: "nearest" });
  }
  else if (e.key === "Backspace" && ci === 0 && caret.ri > 0) {
    e.preventDefault(); const prev = pin.rows[caret.ri - 1], at = prev.length;
    prev.push(...row); pin.rows.splice(caret.ri, 1);
    caret = { pin: pin.n, ri: caret.ri - 1, ci: at }; buildPins(); render(); }
  else if (e.key === "Backspace" && ci > 0) {
    e.preventDefault(); row.splice(ci - 1, 1); caret.ci = ci - 1; buildPins(); render(); }
  else if (e.key === "Delete" && ci < row.length) {
    row.splice(ci, 1); buildPins(); render(); }
  else if (e.key === " ") {
    e.preventDefault();
    const prev = row[ci - 1];
    const runLenS = row.filter(x => x.badge || x.badgeSpacer).length;
    const b = (ci < runLenS || (ci === runLenS && caret.side !== "func"))
      ? { badgeSpacer: true } : { spacer: true };
    row.splice(ci, 0, b); caret.ci = ci + 1; buildPins(); render(); }
  else if (e.key === "Enter" && e.shiftKey) {
    // Shift+Enter = gap below this pin's row (trailing gap on
    // the side's last pin) — NOT a row split.
    e.preventDefault(); addGapBelow(pin.n); }
  else if (e.key === "Enter") {
    pin.rows.splice(caret.ri + 1, 0, row.splice(ci));
    caret = { pin: pin.n, ri: caret.ri + 1, ci: 0, side: "func" }; buildPins(); render(); }
  else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
    const runLen = row.filter(b => b.badge || b.badgeSpacer).length;
    openBlockPopup(pin, caret.ri, ci, null, caretAnchor(pin, ci),
      (ci < runLen || (ci === runLen && caret.side !== "func")) ? "badge" : "function", e.key);
  }
});

/* ---------- Editor sync ---------- */
/* Pin keyboard navigation (Compact is the only density) */
{
  storeRemove("density");
  $("pinBuilder").addEventListener("keydown", e => {
    if (e.target.matches("input,textarea,select")) return;
    const cards = [...$("pinBuilder").querySelectorAll(".pinCard")];
    const card = e.target.closest(".pinCard");
    const i = cards.indexOf(card);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      // With an edit caret active, ArrowUp/Down move the caret
      // (document handler); also jumping focus here would fight it
      // and buildPins() would destroy the focused button anyway.
      if (caret) return;
      e.preventDefault();
      const next = cards[i + (e.key === "ArrowDown" ? 1 : -1)];
      next?.querySelector(".rowTools button")?.focus();
    } else if (e.key === "+" && card) {
      e.preventDefault();
      card.querySelector(".rowTools button")?.click();
    } else if (e.key === "Enter" && e.shiftKey && card && !caret &&
        !card.classList.contains("gapCard") && card.dataset.n) {
      // Shift+Enter on a focused pin row (no caret active): gap
      // below the row — the caret handler above covers the
      // caret case; gap cards and inputs are excluded.
      e.preventDefault();
      addGapBelow(+card.dataset.n);
    }
  });
}

// Pin-sort toggle face: an inline-SVG glyph for the CURRENT order
// plus the order's mark in words beside it ("123" in Number mode,
// "Sides" in grouped mode) — never icon-only, so the current
// order is always named on the button itself. One tap toggles
// between the two orders. Glyphs follow the header icons' style
// (24 viewBox, stroke, round caps): Number = three rows labelled
// 1/2/3; Sides = two side columns with down arrows (each side
// read top to down).
const PIN_SORT_GLYPH = {
  number: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><text x="2" y="8.8" fill="currentColor" stroke="none" font-size="8" font-weight="700">1</text><text x="2" y="14.8" fill="currentColor" stroke="none" font-size="8" font-weight="700">2</text><text x="2" y="20.8" fill="currentColor" stroke="none" font-size="8" font-weight="700">3</text><path d="M10 6h11M10 12h11M10 18h11"/></svg>`,
  lr: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3v12M4.6 12.4 7 14.8l2.4-2.4M17 3v12M14.6 12.4 17 14.8l2.4-2.4"/><path d="M4 20h6M14 20h6"/></svg>`
};
export function syncPinSortBtn() {
  const btn = $("pinSortBtn"), num = pinSortSorted();
  btn.innerHTML = PIN_SORT_GLYPH[num ? "number" : "lr"] +
    `<span>${num ? "123" : "Sides"}</span>`;
  const label = `Order: ${num ? "by pin number" : "grouped by side, top to down"} — tap to change`;
  btn.setAttribute("aria-label", label);
  btn.dataset.tip = label;
  btn.setAttribute("aria-pressed", String(num));
}
$("pinSortBtn").addEventListener("click", e => {
  e.preventDefault(); // a header control, not the section toggle
  pinSort = pinSortSorted() ? "lr" : "number";
  storeSet("pinSort", pinSort);
  syncPinSortBtn();
  buildPins();
});
