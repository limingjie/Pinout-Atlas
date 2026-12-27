// Pins editor: pin builder rows, side groups, gaps, drag,
// caret and the block popup (repo-structure Phase 2, split from app.js).
import { activePins, pkgPinCount, pin0DefOf } from "../data.js";
import { deriveSidePins4 } from "../format.js";
import { SIDE_KEYS, chartBands, chartSides, unitKFor, orientOf, physicalBands, pitchMmOf, quadSides, rotateSides, selSidesOf, solveBadgeReserve, solveSideSequences } from "../model.js";
import { editorBands, editorSides, pkgOf } from "../render.js";
import { $, DD_SVG, bindNumField, caretHistory, historyIdx, pin0Defined, pruneEmptyPin0, readNumField, render, restore, setOf, state, view } from "../app.js";
import { closePopup, phoneView, popupEl, positionPopup, showPopup } from "./popups.js";
import { attachBlockInteraction, chipLabel, chipMarkupLabel, makeDropPlaceholder, movePlaceholder, placeholderCovered } from "./blockint.js";
import { markupToHtml, parseLabelRuns, stripMarkup } from "../markup.js";
import { selectedSet, setSelectedSet } from "./sets.js";
import { storeGet, storeRemove, storeSet } from "../storage.js";

export let lastUsedSet = null; // sticky: last set committed on a function/badge block
export let caret = null;
export const setCaret = c => { caret = c; };
function openBlockPopup(pin, ri, ci, block, anchor, startType, initLabel) {
  let type = startType || (block?.badge ? "badge" : block?.comment ? "comment" : block?.badgeSpacer ? "badgeSpacer" : block?.spacer ? "spacer" : "function");
  let cat = block?.cat || (state.sets.some(s => s.name === lastUsedSet) ? lastUsedSet : state.sets[selectedSet]?.name) || "Default";
  let dashed = block?.kind === "r";
  // The popup edits PINS only (B31, Mingjie 2026-12-26): there is
  // no Offset type here — offsets are added from the side header's
  // Offset button (or Shift+Enter) and edited in place as rows in
  // the Pins list.
  showPopup(anchor, pop => {
    const types = document.createElement("div"); types.className = "popTypes";
    const SAMPLES = { badge:["IO","tBadge"], badgeSpacer:["","tBadgeSpacer"],
      function:["FUNC","tFunction"], spacer:["","tSpacer"], comment:["Comment","tComment"], newline:["↵","tNewline"] };
    const samples = {}; // live demo: samples update from text + set
    const typeBtns = {};
    // Two type rows on one shared column grid (prototype
    // block-popup-2row v3): row 1 = content types (Badge, Function,
    // Comment, Newline) — click selects, edit below, then Done.
    // Row 2 = no-content types (Badge Spacer, Function Spacer) —
    // there is nothing to edit, so a click INSERTS the item at
    // once and closes the popup. (B31: the Offset type that used
    // to sit in row 2 is REMOVED — the popup edits pins only.)
    const ROW1 = ["badge", "function", "comment", "newline"];
    const ROW2 = ["badgeSpacer", "spacer"];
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
      b.addEventListener("click", () => { type = t; paint();
        // Row 2 inserts immediately (commit closes the popup).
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
      // Samples are FORMATTED previews of the raw input (B42 §4.4):
      // the input itself always holds the markup text verbatim.
      samples.function.innerHTML = markupToHtml(txt || "FUNC");
      samples.function.style.background = s.bg;
      samples.function.style.color = s.fg;
      samples.function.style.outline = dashed ? `2px dashed ${s.bg}` : "none";
      // Badge sample: plain text keeps the 2-character upper-case
      // shaping; markup-bearing input gets the formatted treatment
      // instead (slicing raw markup could cut a construct in half).
      const bTxt = txt || "IO";
      if (parseLabelRuns(bTxt).some(r => r.over || r.sub))
        samples.badge.innerHTML = markupToHtml(bTxt.toUpperCase());
      else samples.badge.textContent = bTxt.slice(0, 2).toUpperCase();
      samples.badge.style.background = s.bg;
      samples.badge.style.color = s.fg;
      samples.comment.innerHTML = markupToHtml(txt || "Comment");
      setField.style.display = (type === "comment" || type === "spacer" || type === "badgeSpacer" || type === "newline") ? "none" : "";
      styleRow.style.display = type === "function" ? "" : "none";
      editRow.style.display = (type === "spacer" || type === "badgeSpacer" || type === "newline") ? "none" : "";
      input.placeholder = type === "badge" ? "IO, A, 5V, P, G…"
        : type === "comment" ? "2.7-5.5V" : "label, e.g. T2CH3_, ~{RST}, V_{CC}";
      input.className = "plainInput";
      positionPopup();
    };
    const foot = document.createElement("div"); foot.className = "popFoot";
    const commit = next => {
      const label = input.value.trim();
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
      const i = order.indexOf(type);
      type = order[(i + dir + order.length) % order.length];
      paint();
      if (editRow.style.display === "none") typeBtns[type].focus();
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
    pop.append(typeField, editRow, foot);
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
  // rows for a 6-pin part).
  // Pin 0 (Function 7 P5, §1.6/§5.1): an ordinary element of
  // side A's sequence — when the band carries it (the chart's
  // bottom-band seating), it groups WITH its side like any
  // pin, at its sequence position; it is no longer pulled out
  // as a special on-top element. When no band carries it,
  // displayPins still leads the list with it, as before.
  const once = (pins, seqSink) => {
    const out = [];
    for (const p of pins || []) {
      if (!p) continue;
      const sp = statePinOf(p);
      if (seen.has(sp.n)) continue;
      seen.add(sp.n);
      out.push(sp); if (seqSink) seqSink.push(p);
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
    // B39 ONE CONSTRUCTION: the group's ITEM list is the
    // solver's band item list (band.solvedItems) verbatim —
    // offset elements as items alongside pins, each carrying
    // its home (stored) side + stored sequence index, its
    // band position and the band's reversed flag. Pin cards,
    // offset cards, the drag commit and the header buttons
    // all consume THIS list; nothing re-derives a mapping.
    let items = null;
    if (band?.solvedItems) {
      const claimed = new Set(pins.map(p => p.n));
      items = band.solvedItems
        .filter(it => it.kind === "offset" || claimed.has(it.n))
        .map(it => ({ ...it }));
      items.forEach((it, i) => { it.bandPos = i; it.bandLen = items.length; });
    }
    return { name, key, pins, seq, trail: band?.trail || null,
             trailSeq: !!band?.trailSeq,
             seqsolved: band?.solvedEntries || null,
             items, homeSide: band?.homeSide || null,
             homeRev: !!band?.homeRev,
             governed: !!band?.seqGoverned };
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
          return { ...g, pins, seq, trail: null, seqsolved: null,
                   off: true };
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
// mode never enters the part's state, the JSON or a share
// link, and the chart never changes. In Number mode every
// grip renders inert — a sort is not a sequence, so
// dragging cannot rewrite the band order from the
// numeric view.
// Mode DEFAULT (Function 7 P5, Q9 + §5.4 — supersedes the
// gapless heuristic): the default follows WHO OWNS THE
// GEOMETRY. A catalogue part lists BY NUMBER — its geometry
// is the package's definition, there is nothing to
// rearrange (its by-sides view exists, READ-ONLY). A Custom
// part lists BY SIDES when it carries offsets (sequence
// offset elements, or legacy gap data), by number when it
// doesn't. The header toggle stores an explicit viewer
// override (localStorage pinSort) that wins over the class
// default on Custom parts. On a CATALOGUE part the stored
// override no longer follows the viewer across loads
// (Bug Bundle 1, B5 — Mingjie 2026-12-26: predefined opens
// by number, by-sides is opt-in): loading one asserts the
// by-number default, and only a toggle made during THIS
// part's session (pinSortSession, reset by load()) switches
// it — the stored value is untouched by the assertion and
// keeps applying to Custom parts as before.
let pinSort = null;
if (storeGet("pinSort") === "number") pinSort = "number";
if (storeGet("pinSort") === "lr") pinSort = "lr";
let pinSortSession = null;
export const resetPinSortSession = () => { pinSortSession = null; };
const partHasOffsets = () => {
  // P7: offsets are sequence elements only — the legacy gap
  // carriers (pin.gap / gapSet / gapList, state.gapEnd) are
  // deleted, so nothing else can make a part "have offsets".
  const pkg = pkgOf(state);
  return !!(pkg?.sidesABCD && Object.values(pkg.sidesABCD).some(seq =>
    Array.isArray(seq) && seq.some(el =>
      el && typeof el === "object" && "offset" in el)));
};
const defaultByNumber = () => state.pkg !== "Custom" || !partHasOffsets();
const pinSortSorted = () => {
  // B5: a catalogue part asserts by-number on load; the
  // stored override applies only through a toggle made
  // during this part's own session.
  if (isCataloguePart())
    return pinSortSession ? pinSortSession === "number" : true;
  return (pinSort ?? (defaultByNumber() ? "number" : "lr")) === "number";
};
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
// What a commit writes depends on where the side order lives
// (Function 7 P7 — the state-level order overrides are retired):
// - default-split packages: the order IS state.pins order, so the
//   pins are rewritten (Left as shown, then Right reversed back,
//   since the chart shows the right side top->bottom in reverse;
//   Pin 0 stays last). A cross-side drag makes the split unequal,
//   which the flat order cannot represent, so the exact partition
//   is kept as pkgCustom.sidePins until a drag balances the split
//   again (see commitRowDrag).
// - Custom parts with their own assignment (pkgCustom.sidePins /
//   sidePins4, incl. header columns): a drag rewrites THAT
//   assignment; the package default is unchanged for new parts.
// - governed Custom parts (pkgCustom.sides): the sequence IS
//   the order; the sequence commit writes it (commitSeqDrag).
// - catalogue parts: no drag is armed at all (Q9) — the order
//   is the package definition's.
// Sequence offset cards are items in the same listing: an
// offset's value travels with its card inside its side.
function pkgDefinedSides() {
  const p = pkgOf(state);
  return !!(p.sidePins || p.sidePins4 || p.header);
}
// Whose pin-to-side assignment the user may edit (2026-12-24,
// as corrected — and re-corrected the same day; vendor
// condition dropped 2026-12-27, B34): editability follows the
// package's KIND, never its origin. An IMAGE package is fully
// user-controllable no matter where it came from — the
// library's assignment (Pico, ESP32, Arduino) is only the
// starting default, never a lock — so the image test is the
// resolved package's own (pkgOf().img, the same signal the
// renderer keys on), not the "Custom" sentinel the state
// happened to arrive under. Any other Custom part is editable
// too — ALWAYS (Mingjie 2026-12-27 01:02: "Drop the vendor
// condition — Custom is always assignment-editable"): a
// library Custom part carrying meta.vendor (e.g. a non-image
// HDR Custom) is no longer locked by that metadata. The fixed
// remainder is the non-image, non-Custom catalogue: defined IC
// packages and connectors, whose pins are their definition.
// Fixed parts keep every control (Orientation toggles,
// rotation, reorder within a side); only the assignment is
// locked: no adding or removing pins, no dragging a pin to
// another side.
const assignmentEditable = () => {
  if (pkgOf(state)?.img) return true;
  return state.pkg === "Custom";
};
// ---- Function 7 P5: sequence-governed parts ----
// A part is SEQUENCE-GOVERNED when its package carries the
// filled ABCD sequences (a catalogue package's sidesABCD, or
// a Custom part's pkgCustom.sides — pkgOf exposes both as
// sidesABCD). For those parts the by-sides listing is the
// DEFINITION ITSELF, posed by the orientation transform —
// offset cards are sequence elements, never projections of
// per-pin totals (the pre-P5 sides view re-derived its cards
// from pin gap data, so a migrated part's offsets — Pico's
// two end offsets above all — appeared nowhere, and a
// catalogue part's structural offset could be edited or
// deleted as if it were user data: the SOT-23 failure mode).
// Catalogue (Q9): the by-sides view is READ-ONLY in full —
// offset cards render but cannot be edited, dragged,
// duplicated or deleted; pins cannot be dragged; pin order
// cannot change. Custom (§5.2): the sequence is the user's
// own data — offset cards edit the elements in place, new
// offsets are appended at the END of a side's list, and drag
// commits write the sequence itself.
// B39: the editor's private definition-sequence handle is
// DELETED with the second mapping — the one remaining
// existence check reads pkgOf directly.
// (B31: leadingSeqEl / writeSeqSpace are DELETED with the block
// popup's Offset type — they existed only to read/write the
// following pin's leading offset element from that popup. In-
// place offset cards write their own element via writeSeqOffsetPair.)
const isCataloguePart = () => state.pkg !== "Custom";
const seqCustom = () => !isCataloguePart() && !!state.pkgCustom?.sides;
const sidesReadonly = () => isCataloguePart() && !!pkgOf(state)?.sidesABCD && !pinSortSorted();
// (B8, 2026-12-26: the Q2 rows+mm decomposition is DELETED
// with the two-field editor — offsets are edited as one signed
// mm value, the unit they are stored in; the decomposition
// helpers have no remaining callers.)
// B32 (2026-12-27): offset values are exact to 4dp (package-format
// §2.3 as rewritten) — the offset paths below round at 4dp, not the
// old 2dp, so a value like 0.8225 survives materialisation and the
// compensator instead of regressing to 0.82.
const round4 = v => Math.round(v * 10000) / 10000;
// AUTO-CALCULATION (B9/B10, 2026-12-26): on a governed Custom
// side, the LAST element is always an offset — the compensator.
// After any insert / remove / value edit of the side's other
// elements, the compensator is re-derived from the SOLVER's
// fill accounting (solveSideSequences — the computation
// materialiseSides reads; NOT a hand walk, which would be
// blind to multi-row pins): compensator = axis − (the last
// pin's solved centre). The side therefore always fills its
// axis exactly; the compensator may go negative (a signed
// offset, legal as a side's last element). A side with no pins
// has nothing to compensate and is left alone. Callers run
// this BEFORE syncSidePins4 / buildPins so the derived
// assignment and the listing see the compensated sequence.
const compensateSide = (side, keepTrailing = false) => {
  const pc = state.pkgCustom;
  const seq = pc?.sides?.[side];
  if (!seq) return;
  // The last PIN element splits the sequence: everything after
  // it is trailing offsets. The final element is the
  // compensator slot; any OTHER trailing offsets (just
  // inserted after the last pin) are real elements that stay,
  // and the compensator absorbs them too — an offset after the
  // last pin moves no centre, so the solver alone cannot see
  // it: the compensator = axis - last pin's solved centre -
  // the other trailing offsets (plain mm, read off the data).
  let lastPinIdx = -1;
  seq.forEach((el, i) => {
    if (typeof el === "number" || el?.pin != null) lastPinIdx = i;
  });
  if (lastPinIdx < 0) return;
  const trailing = seq.slice(lastPinIdx + 1);
  if (!trailing.every(el => el && typeof el === "object" && "offset" in el))
    return; // not the governed shape; leave the side alone
  // The compensator slot is the LAST trailing offset — except
  // when the caller just REMOVED the compensator itself
  // (keepTrailing): then every remaining trailing offset is a
  // real element and a fresh compensator is appended after
  // them (the compensator cannot be deleted, only re-derived).
  const others = keepTrailing ? trailing : trailing.slice(0, -1);
  const otherSum = others.reduce((a, el) => a + el.offset, 0);
  const body = seq.slice(0, lastPinIdx + 1);
  const saved = pc.sides[side];
  pc.sides[side] = body;
  const pkg = pkgOf(state);
  const bands = physicalBands(pkg,
    activePins(state).filter(p => p.n !== 0));
  const solved = bands && solveSideSequences(pkg, bands, state);
  const screen = { A: "left", B: "bottom", C: "right", D: "top" }[side];
  const sol = solved?.[screen];
  if (!sol?.entries?.length && !sol?.epEntry) { pc.sides[side] = saved; return; }
  const centres = (sol.entries || []).map(e => e.centreFromEdge);
  if (sol.epEntry) centres.push(sol.epEntry.entry.centreFromEdge);
  const axis = (side === "A" || side === "C") ? pc.bodyL : pc.bodyW;
  const trail = axis - Math.max(...centres) / solved.unitK - otherSum;
  pc.sides[side] = [...body, ...others, { offset: round4(trail) }];
};
// B39 ONE CONSTRUCTION — the group registry and the ONE
// commit path. buildPins registers every emitted group here,
// keyed by group key, with the group's solver item list
// (groupItems). Every sequence mutation — offset edit, offset
// remove, drag commit, add-pin, header add-offset,
// Shift+Enter add-offset, pin remove — builds the group's new
// element list IN BAND ORDER from that item list and writes it
// through commitGroupSequence, which stores it (un-reversing
// for a reversed band) and applies compensation AT THE BAND'S
// TRAILING END: the band's last offset element is the
// compensator slot. For an unreversed band that is the stored
// sequence's last element (compensateSide); for a reversed
// band it is the stored sequence's FIRST element
// (compensateLeading, the exact mirror). An edit OF the
// band-trailing element itself skips compensation — the
// element IS the compensator, its entered value stands (the
// band-frame form of the old trailing-edit rule).
const groupItems = new Map();
// The group's stored-form elements in BAND order, read off
// its solver items (identity comes from the item's home side
// + stored index — never from a re-derived match).
const bandElsOf = grp => {
  const seq = state.pkgCustom?.sides?.[grp?.homeSide] || [];
  return (grp?.items || []).map(it => {
    if (it.kind === "offset") {
      const el = seq[it.idx];
      return el && typeof el === "object" && "offset" in el
        ? { ...el } : { offset: it.mm };
    }
    const el = seq[it.idx];
    return el && typeof el === "object" ? { ...el } : it.n;
  });
};
// Mirror of compensateSide for a reversed band: re-derive the
// stored LEADING offset (the band's trailing element) as
// axis − last pin's solved centre − trailing offsets − the
// other leading offsets, solving the side with its leading
// offsets removed (the same solver read compensateSide uses).
const compensateLeading = side => {
  const pc = state.pkgCustom;
  const seq = pc?.sides?.[side];
  if (!seq) return;
  let firstPinIdx = -1, lastPinIdx = -1;
  seq.forEach((el, i) => {
    if (typeof el === "number" || el?.pin != null) {
      if (firstPinIdx < 0) firstPinIdx = i;
      lastPinIdx = i;
    }
  });
  if (firstPinIdx <= 0 || lastPinIdx < 0) return;
  const leading = seq.slice(0, firstPinIdx);
  if (!leading.every(el => el && typeof el === "object" && "offset" in el))
    return;
  const others = leading.slice(1);
  const otherSum = others.reduce((a, el) => a + el.offset, 0);
  const trailingSum = seq.slice(lastPinIdx + 1)
    .reduce((a, el) => a + (el?.offset || 0), 0);
  const body = seq.slice(firstPinIdx);
  const saved = pc.sides[side];
  pc.sides[side] = body;
  const pkg = pkgOf(state);
  const bands = physicalBands(pkg,
    activePins(state).filter(p => p.n !== 0));
  const solved = bands && solveSideSequences(pkg, bands, state);
  const screen = { A: "left", B: "bottom", C: "right", D: "top" }[side];
  const sol = solved?.[screen];
  if (!sol?.entries?.length && !sol?.epEntry) { pc.sides[side] = saved; return; }
  const centres = (sol.entries || []).map(e => e.centreFromEdge);
  if (sol.epEntry) centres.push(sol.epEntry.entry.centreFromEdge);
  const axis = (side === "A" || side === "C") ? pc.bodyL : pc.bodyW;
  const comp = axis - Math.max(...centres) / solved.unitK
    - trailingSum - otherSum;
  pc.sides[side] = [{ offset: round4(comp) }, ...others, ...body];
};
// THE one commit path (B39): write a group's band-order
// element list to its home side and compensate at the band's
// trailing end (unless the mutation edited that element
// itself). Returns true when a governed group was written.
const commitGroupSequence = (grp, bandEls, opts = {}) => {
  const pc = state.pkgCustom;
  if (!pc?.sides || !grp?.homeSide || !grp.governed) return false;
  const side = grp.homeSide;
  pc.sides[side] = grp.homeRev ? [...bandEls].reverse() : [...bandEls];
  if (!opts.skipCompensate) {
    if (grp.homeRev) compensateLeading(side);
    else compensateSide(side);
  }
  syncSidePins4();
  return true;
};
// Insert an offset element into a governed group (B9/B10:
// the side header's Offset button and Shift+Enter share this
// one path), in BAND order: at the end of the pin run — just
// before the band-trailing compensator, or appended when the
// band has none yet — valued at one pitch; the commit then
// re-derives the compensator, so the side's fill is conserved.
// atPin (Shift+Enter) inserts directly after that pin in band
// order instead. Returns the inserted element's stored
// { side, idx } for focus, or null.
const insertSeqOffset = (grp, atPin = null) => {
  if (!grp?.homeSide || !state.pkgCustom?.sides) return null;
  const pitch = pitchMmOf(pkgOf(state)) || 2.54;
  const els = bandElsOf(grp);
  let bp;
  if (atPin != null) {
    const pi = els.findIndex(el =>
      (typeof el === "number" ? el : el?.pin) === atPin);
    if (pi < 0) return null;
    bp = pi + 1;
  } else {
    const lastEl = els[els.length - 1];
    bp = lastEl && typeof lastEl === "object" && "offset" in lastEl
      ? els.length - 1 : els.length;
  }
  els.splice(bp, 0, { offset: pitch });
  if (!commitGroupSequence(grp, els)) return null;
  return { side: grp.homeSide,
           idx: grp.homeRev ? els.length - 1 - bp : bp };
};
// §5.3 materialisation: a user Custom package's sequences are
// derived from its parameters until the first offset edit —
// that edit writes them into the part (pkgCustom.sides) via
// the same centre-extraction the P6 migration used (centres
// from the current solver, buildSeq semantics: 4dp half-up
// (B32 — was 2dp), trailing absorbs the residual, interior ==
// pitch omitted).
function materialiseSides() {
  const pc = state.pkgCustom;
  if (!pc || pc.sides) return;
  const pkg = pkgOf(state);
  const bands = physicalBands(pkg,
    activePins(state).filter(p => p.n !== 0));
  if (!bands) return;
  const solved = solveSideSequences(pkg, bands, state);
  if (!solved) return;
  const byN = new Map(state.pins.map(p => [p.n, p]));
  const sides = {};
  for (const [screen, key] of [["left", "A"], ["bottom", "B"], ["right", "C"], ["top", "D"]]) {
    const s = solved[screen];
    const axis = (key === "A" || key === "C") ? pc.bodyL : pc.bodyW;
    const centres = new Map();
    for (const e of s?.entries || []) centres.set(e.pin.n, e.centreFromEdge / solved.unitK);
    if (s?.epEntry) centres.set(0, s.epEntry.entry.centreFromEdge / solved.unitK);
    const pins = (bands[screen] || []).filter(Boolean).map(p => p.n);
    if (s?.epEntry) pins.splice(s.epEntry.index, 0, 0);
    const els = [];
    let prev = 0;
    const pushOff = v => { const r = round4(v); if (els.length && els.at(-1)?.offset != null) els.at(-1).offset = round4(els.at(-1).offset + r); else els.push({ offset: r }); };
    pins.forEach((n, i) => {
      const c = centres.get(n);
      if (c == null) return;
      const d = c - prev;
      if (i === 0 || Math.abs(d - pc.pitch) > 0.004) pushOff(d);
      const pin = byN.get(n);
      const rows = pin?.rows?.length || 1;
      els.push(rows > 1 && n !== 0 ? { pin: n, rows } : n);
      prev = c;
    });
    // Trailing: the residual, so the side fills its axis
    // exactly (pushOff merges it into a trailing offset the
    // walk already emitted, the solver's accumulation rule).
    pushOff(axis - prev);
    sides[key] = els;
  }
  pc.sides = sides;
  syncSidePins4(); // B18: the derived assignment follows the sequences
}
// Offset values live on the PHYSICAL pins in state.pins. At a turned
// pose the band lists the editor groups by can carry turnBands
// CLONES whose gapSet is the chart-frame transformed total —
// showing or editing those would display chart-frame values and
// silently lose the edit, so every gap read/write below resolves
// its pin back to the state pin by number first.
const statePinOf = pin => state.pins.find(p => p.n === pin.n) || pin;
// Display format for offset values (B8, kept by B27): the
// value at its own precision — trailing float noise past 4dp
// is trimmed (B32 — was 3dp: a stored 0.8225 displayed as
// 0.823), nothing is re-rounded to 2dp (the old
// fmtOffsetMM display was one half of the B17 fidelity
// complaint). Used by the pair field's two inputs and by
// the catalogue cards' plain-mm figure.
// (B27: B8's clampOffsetMM is DELETED with the single-mm
// field — the pair composes its total exactly as entered,
// no clamp, no roll-up, no warning.)
const fmtOffsetVal = v => { const x = Math.round((v || 0) * 10000) / 10000;
  return Object.is(x, -0) ? 0 : x; };
const round3 = v => { const x = Math.round((+v || 0) * 1000) / 1000;
  return Object.is(x, -0) ? 0 : x; };
/* B27 (2026-12-26, Mingjie's offset-field requirement;
   prototyped in four iterations, approved, shipped as
   built there): seed pair for a
   stored offset total. The element's own entered pair wins
   when it still composes to the stored total (rows × pitch +
   signed mm, within float noise); pair-less data (catalogue
   materialisation, older files) falls back to the legacy
   decomposition — rows = nearest whole pitches, signed
   remainder within ±½ pitch — used ONLY as the opening seed:
   once the user edits, their pair is what is stored and
   shown. B38 (2026-12-27): the pair is {rows, signed mm} —
   the B27-era {r, s, m} seed (a separate sign × magnitude)
   still composes through its s × m product, so pairs stored
   by a B27 session keep re-opening as entered. */
const pairSeedFor = (el, total, pitch) => {
  const p = el?.pair;
  if (p && p.s != null &&
      Math.abs(p.r * pitch + p.s * p.m - total) < 0.0005)
    return { rows: p.r, mm: round3(p.s * p.m) };
  if (p && p.m != null && p.s == null &&
      Math.abs(p.r * pitch + p.m - total) < 0.0005)
    return { rows: p.r, mm: p.m };
  const rows = Math.round(total / pitch);
  const rem = round3(total - rows * pitch);
  return { rows, mm: rem };
};
/* B27 — the offset field, Mingjie's format:
   [−] [rows] [+] row  +  [−] [mm] [+] mm — explicit
   flanking steppers on BOTH fields (not the numCtl's
   hover-revealed stacked arrows). ITERATION 2 (same day,
   his correction — "Our pattern is everything in one box"):
   each group is ONE box in the numCtl pattern, decrease,
   field, increase and unit inside a single border; iteration
   1's separately bordered flanking buttons broke that
   pattern. ITERATION 3 (same day, his verdict on iteration
   2): every following zone inside a box carries a straight
   left border — the shipped controls' divider construction
   (.numCtl .unit and .numCtl .arrows in style.css) — so the
   decrease | field | increase | unit boundaries are plain
   vertical lines, and an input's focus ring moves to the
   whole box instead of outlining one field segment.
   (The block popup site is gone entirely by his
   B31 ruling — offsets live in their in-place rows only;
   this builder's one site is the offset card.) The user may combine rows
   and mm in ANY combination: the total is rows × pitch +
   signed mm, committed exactly as composed — the pair is
   NEVER rolled up (no renormalising mm into rows or rows
   into mm) and nothing warns. B38 (2026-12-27, Mingjie:
   "Use +, deliver it."): the B27 clickable +/− sign toggle
   between the groups is GONE — in its place a STATIC "+"
   glyph, plain text, no handler, no focus; and the mm field
   is SIGNED: it displays its own minus sign, its steppers
   step the signed value by 0.5 CONTINUOUSLY THROUGH ZERO
   in both directions (+0.5 → 0 → −0.5 → −1.0 and back),
   and typing a negative value directly is accepted. (The
   toggle could not step through zero: the magnitude
   clamped at 0, and crossing meant leaving the stepper to
   flip the sign by hand.) Each stepper step is 0.5 of its
   own unit (0.5 rows / 0.5 mm); the rows field likewise
   carries its own sign and accepts typed negatives.
   Typing is free-form and exact. Change-mode sites commit
   on field change and on every stepper click; a manual-mode
   caller would use events: "none" and read back through
   readPair(). */
function buildOffsetPairField({ pair, pitch, events = "change",
    onCommit, onKeydown, ariaBase = "Offset" } = {}) {
  const cur = { rows: +pair?.rows || 0, mm: +pair?.mm || 0 };
  const seg = document.createElement("div");
  seg.className = "offsetPairSeg";
  const wrap = document.createElement("div"); wrap.className = "offPair";
  const mkStep = (field, dir) => {
    const b = document.createElement("button"); b.type = "button";
    b.className = "offStep" + (dir > 0 ? " offStepInc" : "");
    b.textContent = dir < 0 ? "−" : "+";
    b.setAttribute("aria-label", (dir < 0 ? "Decrease " : "Increase ") +
      ariaBase + (field === "rows" ? " rows by 0.5" : " mm by 0.5"));
    b.addEventListener("click", () => step(field, dir));
    return b;
  };
  const mkUnit = t => { const u = document.createElement("span");
    u.className = "offUnit"; u.textContent = t; return u; };
  const rowsInp = document.createElement("input");
  rowsInp.type = "number"; rowsInp.step = "0.5";
  rowsInp.className = "offInp offRowsInp";
  rowsInp.setAttribute("aria-label", `${ariaBase} (rows)`);
  // B38: a STATIC "+" between the boxes — plain text in a
  // span, the visual weight the toggle's sign had, but not a
  // button: no click handler, no focus, nothing to press.
  // The mm value carries its own sign now.
  const plusEl = document.createElement("span");
  plusEl.className = "offPlus";
  plusEl.textContent = "+";
  plusEl.setAttribute("aria-hidden", "true");
  const mmInp = document.createElement("input");
  mmInp.type = "number"; mmInp.step = "0.5";
  mmInp.className = "offInp offMmInp";
  mmInp.setAttribute("aria-label", `${ariaBase} (mm)`);
  const mkBox = (...kids) => { const s = document.createElement("span");
    s.className = "offBox"; s.append(...kids); return s; };
  wrap.append(
    mkBox(mkStep("rows", -1), rowsInp, mkStep("rows", 1), mkUnit("row")),
    plusEl,
    mkBox(mkStep("mm", -1), mmInp, mkStep("mm", 1), mkUnit("mm")));
  seg.append(wrap);
  const total = () => round3(cur.rows * pitch + cur.mm);
  const paint = () => {
    rowsInp.value = String(fmtOffsetVal(cur.rows));
    mmInp.value = String(fmtOffsetVal(cur.mm));
  };
  const readInputs = () => {
    cur.rows = readNumField(rowsInp, cur.rows);
    cur.mm = readNumField(mmInp, cur.mm);
  };
  const commit = () => { if (onCommit)
    onCommit({ rows: cur.rows, mm: cur.mm, total: total() }); };
  const step = (field, dir) => {
    readInputs();
    if (field === "rows") cur.rows = round3(cur.rows + dir * 0.5);
    else cur.mm = round3(cur.mm + dir * 0.5);
    paint(); commit();
  };
  if (events !== "none")
    for (const inp of [rowsInp, mmInp])
      inp.addEventListener("change", () => { readInputs(); paint(); commit(); });
  if (onKeydown)
    for (const inp of [rowsInp, mmInp])
      inp.addEventListener("keydown", onKeydown);
  paint();
  return { seg, rowsInp, mmInp, plusEl,
    readPair: () => { readInputs();
      return { rows: cur.rows, mm: cur.mm, total: total() }; } };
}
// Shift+Enter on a pin row: insert an offset directly after
// that pin in its side (B9/B10: the same insertion path as
// the side header's Offset button — the old end-append row is
// deleted). A part without sequences materialises them first
// (§5.3). Catalogue parts take no new offsets at all (Q9:
// their geometry is the package definition). The new card's
// mm field is focused so the size can be typed immediately.
function addOffsetBelow(pinN) {
  if (isCataloguePart()) return;
  if (!state.pkgCustom) return;
  if (!state.pkgCustom.sides) { materialiseSides(); buildPins(); }
  if (!state.pkgCustom.sides) return;
  // B39: the pin's group + position come from the one
  // construction's registry — no scan of the stored sides.
  for (const grp of groupItems.values()) {
    if (!grp.governed) continue;
    if (!(grp.items || []).some(it => it.kind === "pin" && it.n === pinN))
      continue;
    const r = insertSeqOffset(grp, pinN);
    if (!r) return;
    buildPins(); render();
    focusOffsetField(`.seqOffCard[data-seq-side="${r.side}"]` +
      `[data-seq-idx="${r.idx}"]`);
    return;
  }
}
// The side header's Offset button (B9/B10): inserting elements
// is the header's job — this button beside the pin button, no
// menu. B39: the group's home side is the one construction's
// (groupItems, registered by buildPins from the solver's band
// items) — the pin-set fallback derivation is DELETED. A part
// that doesn't carry its sequences yet materialises them first
// (§5.3, the store's constructor, upstream of the construction)
// and rebuilds so the registry reflects them.
function addOffsetToSide(key) {
  if (!state.pkgCustom) return;
  let grp = groupItems.get(key);
  if (!grp?.homeSide && !state.pkgCustom.sides) {
    materialiseSides();
    buildPins();
    grp = groupItems.get(key);
  }
  if (!grp?.homeSide || !grp.governed) return;
  const r = insertSeqOffset(grp);
  if (!r) return;
  buildPins(); render();
  focusOffsetField(`.seqOffCard[data-seq-side="${r.side}"]` +
    `[data-seq-idx="${r.idx}"]`);
}
const focusOffsetField = sel => requestAnimationFrame(() => {
  const inp = document.querySelector(`${sel} input`);
  if (inp) { inp.focus(); inp.select(); }
});
// Sequence drag commit (Function 7 P5, §5.2): on a governed
// Custom part, a drag in the by-sides listing writes the
// SEQUENCE ITSELF — there is no sideOrder/sideOrder4
// translation layer for these parts any more. Each governed
// group's DOM cards, in listing order, ARE its side's
// elements posed by the turn: pin cards contribute their pin
// element (a {pin, rows} element keeps its form), offset
// cards their stored value; the list is reversed back when
// the group reads reversed, and written to pkgCustom.sides.
// Pin 0 is an element like any other. Groups the listing did
// not build from a definition (fanout) are not written —
// their cards keep the legacy commits' behaviour, and a pin
// dragged out of a governed group into one leaves the
// sequence (it lists as ungrouped until dragged back).
// Keep the derived assignment in step with the sequences:
// pkgCustom.sidePins4 is DERIVED from pkgCustom.sides (the one
// derivation, format.js deriveSidePins4 — the same one
// canonicalizeState applies), and every sequence writer must
// refresh it, or the two stores disagree: the listing's group
// registry (groupItems) then no longer recognises the side as
// governed and it falls back to a bare pin-only listing — its
// offset cards vanish and later drags in it are swallowed
// (B18, Mingjie 2026-12-26: a pin-to-pin drag "wipes all
// pins"; a gap-to-pin drag never reorders pins, so the stores
// never disagreed and it survived).
const syncSidePins4 = () => {
  const pc = state.pkgCustom;
  if (!pc?.sides) return;
  const sp4 = deriveSidePins4(pc.sides, pc.type);
  if (sp4) pc.sidePins4 = sp4; else delete pc.sidePins4;
};
function commitSeqDrag(wrap) {
  if (!seqCustom()) return false;
  let wrote = false;
  // B39: iterate the ONE construction's registry — an entry
  // exists for every emitted group (empty groups included, so
  // a group whose cards all left still commits its empty
  // sequence and no element resurrects, B37), each with its
  // home side + reversed flag from the solver.
  for (const [key, grp] of groupItems) {
    if (!grp.governed || !grp.homeSide) continue;
    const cards = [...wrap.querySelectorAll(
      `.pinCard[data-group="${key}"]`)];
    const cur = state.pkgCustom.sides[grp.homeSide] || [];
    // No cards left AND nothing stored: nothing to write. No
    // cards but a stored sequence: every element was dragged
    // out (e.g. pin 0 into the EP section) — write the empty
    // sequence, or the departed element would resurrect.
    if (!cards.length && !cur.length) continue;
    const formOf = n => {
      const el = cur.find(e => e === n ||
        (e && typeof e === "object" && e.pin === n));
      return el && typeof el === "object" ? { ...el } : n;
    };
    const els = [];
    for (const c of cards) {
      if (c.dataset.seqOff) els.push({ offset: +c.dataset.seqMm });
      else if (c.dataset.n != null) els.push(formOf(+c.dataset.n));
    }
    // DOM order IS band order; the one commit path stores it
    // (un-reversing) and compensates at the band's trailing end.
    if (commitGroupSequence(grp, els)) wrote = true;
  }
  if (wrote) { syncSidePins4(); buildPins(); render(); }
  return wrote;
}
// Four-band drag commit (Custom parts under a non-{L,R} side
// selection): the band order is the part's own assignment,
// written to pkgCustom.sidePins4 (P7: state.sideOrder4 is a
// retired mechanism), and cleared when a drag restores the
// derived default. Pin 0 never enters the stored assignment:
// its band placement is derived by chartBands (bottom-band
// rule), so the commit records numbered pins only — and the
// default comparison reads the default bands the same way.
// Catalogue parts never reach here (their grips are inert).
function commitBandDrag(wrap) {
  if (commitSeqDrag(wrap)) return; // governed Custom: the sequence is the commit (P5)
  if (isCataloguePart() || !state.pkgCustom) { buildPins(); render(); return; }
  const itemsOf = key => [...wrap.querySelectorAll(
    `.pinCard[data-group="${key}"]`)].map(c => ({ n: +c.dataset.n }));
  const seqs = {};
  for (const [key, name] of [["T", "top"], ["L", "left"], ["R", "right"], ["B", "bottom"]])
    seqs[name] = itemsOf(key).filter(i => i.n != null && i.n !== 0).map(i => i.n);
  const pc = state.pkgCustom;
  const keep = pc.sidePins4;
  delete pc.sidePins4;
  const dflt = editorBands(state);
  if (keep) pc.sidePins4 = keep;
  const same = dflt && SIDE_KEYS.every(k =>
    seqs[k].join() === dflt[k].filter(p => p.n !== 0).map(p => p.n).join());
  if (same) delete pc.sidePins4;
  else {
    // The DOM lists are CHART-frame band lists, posed by the
    // orientation turn; sidePins4 is a PART-frame store. Route
    // the commit through the one core frame mapping — model.js
    // rotateSides, the same turn the chart applies — un-turned
    // by k, instead of storing the posed lists verbatim.
    // Verbatim storage applied the turn a second time on the
    // next build: at any non-zero orientation the whole
    // assignment flipped and the dragged pair landed swapped
    // at the wrong end of the other side (B15, Mingjie
    // 2026-12-26: "a mapping problem in different
    // orientation"). At k = 0 the un-turn is the identity, so
    // 0-degree behaviour is unchanged.
    const k = orientOf(pkgOf(state), state).k;
    pc.sidePins4 = rotateSides(seqs, -k);
  }
  buildPins(); render();
}

function commitRowDrag(wrap) {
  if (seqCustom() && commitSeqDrag(wrap)) return; // governed Custom (P5)
  if (editorBands(state)) return commitBandDrag(wrap);
  if (isCataloguePart()) { buildPins(); render(); return; }
  const itemsOf = key => [...wrap.querySelectorAll(
    `.pinCard[data-group="${key}"]`)].map(c => ({ n: +c.dataset.n }));
  const L = itemsOf("L"), R = itemsOf("R");
  if (!L.length && !R.length) return;
  // The DOM lists the bands in chart order under the fixed
  // reading directions, so the commit reads the item sequences
  // exactly as listed — no display translation at this
  // boundary (the per-side display flip is cancelled,
  // 2026-12-25 23:45). P7: gaps no longer travel with drags —
  // offsets are sequence elements, moved by the sequence
  // commit on governed parts and by nothing here.
  const byN = n => state.pins.find(p => p.n === n);
  const leftNs = L.filter(i => i.n != null).map(i => i.n);
  const rightNs = R.filter(i => i.n != null).map(i => i.n);
  const pc = state.pkgCustom;
  if (pc && pc.sidePins) {
    // Custom part with a stored two-side assignment: the drag
    // IS the assignment (pkgCustom.sidePins — the retired
    // state.sideOrder's successor for the user's own parts).
    pc.sidePins = [leftNs, rightNs];
  } else if (pkgOf(state)?.sides === 4) {
    // Perimeter (quad) Custom part in the two-band view: the
    // view's L/R bands are a projection of the four-side
    // assignment, not the assignment itself — a drag here has
    // no honest home and changes nothing (the four-band view
    // edits pkgCustom.sidePins4). Rebuild and return.
    buildPins(); render(); return;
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
    // and the re-split would silently move the boundary pin of
    // the fuller side across. Keep the exact partition as the
    // part's own sidePins assignment instead (pkgCustom is
    // always present on this path — the part is Custom); a
    // drag back to the balanced split clears it and the part
    // returns to the pure flat model.
    const draggedTotal = leftNs.length + rightNs.length;
    if (pc) {
      if (leftNs.length !== Math.ceil(draggedTotal / 2))
        pc.sidePins = [leftNs, rightNs];
      else delete pc.sidePins;
    }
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
    e.dataTransfer.setData("text/plain", String(card.dataset.n));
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
    // Offset cards stay within their own side group (an offset
    // belongs to its side's sequence). PIN rows may also be
    // dragged into the OTHER side group on Custom parts: the
    // card adopts the group it is dropped into, and the drag
    // commit rewrites the assignment from the DOM. Catalogue
    // pin rows are never armed (Q9: order is the definition's).
    if (drag.classList.contains("seqOffCard") && dragGrp !== cardGrp) return;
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
  // Governed Custom (P5 + B39): the assignment IS the
  // sequence — the new pin element lands at the end of the
  // group's pin run IN BAND ORDER (before the band-trailing
  // compensator, which stays last in the band), through the
  // one commit path; no legacy carrier is written.
  const grp39 = groupItems.get(key);
  if (seqCustom() && grp39?.governed && grp39.homeSide) {
    const els = bandElsOf(grp39);
    const lastEl = els[els.length - 1];
    if (lastEl && typeof lastEl === "object" && "offset" in lastEl)
      els.splice(els.length - 1, 0, n);
    else els.push(n);
    commitGroupSequence(grp39, els);
    buildPins(); render();
    return;
  }
  const name = { T: "top", L: "left", R: "right", B: "bottom" }[key];
  const strip = arr => arr.filter(m => m !== n);
  const pc = state.pkgCustom;
  const bands = editorBands(state);
  if (bands) {
    // Pin 0 is derived placement (bottom-band rule), never a
    // stored assignment entry — keep it out of sidePins4.
    const seqs = { top: strip(bands.top.map(p => p.n)).filter(m => m !== 0),
      left: strip(bands.left.map(p => p.n)).filter(m => m !== 0),
      right: strip(bands.right.map(p => p.n)).filter(m => m !== 0),
      bottom: strip(bands.bottom.map(p => p.n)).filter(m => m !== 0) };
    seqs[name].push(n); // unplaced pins stay unplaced (not listed)
    // Same frame rule as the drag commit (B15): bands are
    // chart-frame, sidePins4 is part-frame — store un-turned
    // through the core mapping.
    if (pc) pc.sidePins4 = rotateSides(seqs,
      -orientOf(pkgOf(state), state).k);
  } else if (pc?.sidePins4) {
    // Two-band path with a stored band assignment: extend the
    // target side in place.
    const so = { top: strip(pc.sidePins4.top || []),
      left: strip(pc.sidePins4.left || []),
      right: strip(pc.sidePins4.right || []),
      bottom: strip(pc.sidePins4.bottom || []) };
    so[name].push(n);
    pc.sidePins4 = so;
  } else {
    // Two-band path: the same writes a cross-side drag commit
    // makes (commitRowDrag) — a stored side assignment records
    // the partition in pkgCustom.sidePins, the flat model
    // rewrites state.pins and keeps an unequal split the same
    // way. Only Left/Right groups exist on this path, so the
    // target is one of those.
    const sides2 = editorSides(state);
    const leftNs = strip(sides2.left.filter(Boolean).map(p => p.n));
    const rightNs = strip(sides2.right.filter(Boolean).map(p => p.n));
    (name === "left" ? leftNs : rightNs).push(n);
    const byN = m => state.pins.find(p => p.n === m);
    if (pc && pc.sidePins) {
      pc.sidePins = [leftNs, rightNs];
    } else if (pkgOf(state)?.sides === 4) {
      // Quad part in the two-band view: the pin joins the
      // four-side assignment's matching chart-side list.
      if (pc) {
        const sp4 = pc.sidePins4 || { top: [], left: [], right: [], bottom: [] };
        (name === "left" ? sp4.left : sp4.right).push(n);
        pc.sidePins4 = sp4;
      }
    } else {
      const numbered = [...leftNs, ...[...rightNs].reverse()]
        .map(byN).filter(Boolean);
      const seen = new Set();
      const uniq = numbered.filter(p => !seen.has(p) && seen.add(p));
      const inDrag = new Set(uniq.map(p => p.n));
      const rest = state.pins.filter(p => p.n !== 0 && !inDrag.has(p.n));
      const pin0 = state.pins.filter(p => p.n === 0);
      state.pins = [...uniq, ...rest, ...pin0];
      if (pc) {
        if (leftNs.length !== Math.ceil((leftNs.length + rightNs.length) / 2))
          pc.sidePins = [leftNs, rightNs];
        else delete pc.sidePins;
      }
    }
  }
  buildPins(); render();
}
function removePin(pin) {
  if (!assignmentEditable() || pin.n === 0) return;
  const n = pin.n;
  state.pins = state.pins.filter(p => p !== pin);
  // Governed Custom (P5 + B39): the pin's element leaves its
  // group through the one commit path — the group is the one
  // construction's registry entry containing the pin (the old
  // scan of all four stored sides is DELETED); the commit's
  // compensation absorbs the removed pin's advance (B9/B10).
  if (seqCustom())
    for (const grp of groupItems.values()) {
      if (!grp.governed || !grp.homeSide) continue;
      if (!(grp.items || []).some(it => it.kind === "pin" && it.n === n))
        continue;
      const els = bandElsOf(grp).filter(el => el !== n &&
        !(el && typeof el === "object" && el.pin === n));
      commitGroupSequence(grp, els);
      break;
    }
  const strip = arr => (arr || []).filter(m => m !== n);
  if (state.pkgCustom?.sidePins4)
    for (const k of SIDE_KEYS)
      state.pkgCustom.sidePins4[k] = strip(state.pkgCustom.sidePins4[k]);
  if (state.pkgCustom?.sidePins)
    state.pkgCustom.sidePins = state.pkgCustom.sidePins.map(strip);
  buildPins(); render();
}
export function buildPins() {
  pruneEmptyPin0(); // empty Pin 0 + EP off: row hidden/pruned
  syncPinSortBtn(); // B5: the face marks the order THIS list renders in — keep it synced on every build, loads included
  const wrap = $("pinBuilder"); wrap.innerHTML = "";
  // B30 (2026-12-26): the SILENT EP drop. The pin-0 drop
  // zone's hint line is gone (Mingjie 23:10: it "doesn't make
  // any sense in any case" — it printed even on parts with no
  // EP at all) and no zone element renders for EP in any
  // state; unplacing still works — a pin-0 card dragged onto
  // the FIRST side header (or the list area above it) adopts
  // the EP group and lands ahead of that header, and the
  // dragend commit reads it there (pin 0 in no side =
  // unplaced = the corner callout). Pin 0 only: every other
  // card keeps the headers' own rules (a folded header joins
  // its side — the guard below leaves a folded first header's
  // own drop alone; an unfolded one is no target).
  wrap.addEventListener("dragover", e => {
    if (pinSortSorted() || !seqCustom()) return;
    const drag = wrap.querySelector(".pinCard.dragging");
    if (!drag || drag.dataset.n !== "0" ||
        drag.classList.contains("offsetCard")) return;
    const hdr = wrap.querySelector(".pinSideHdr");
    if (!hdr) return;
    if (hdr.classList.contains("folded") && hdr.contains(e.target)) return;
    const r = hdr.getBoundingClientRect();
    if (e.clientY >= r.bottom) return;
    e.preventDefault();
    if (drag.dataset.group !== "EP") moveDragCard(drag, "EP", hdr);
  });
  // Number order (pinSort): every grip in the list is hidden by
  // one CSS rule keyed off this class — a sort is not a sequence,
  // so the inert greyed grips are pure noise there. Sides mode
  // removes the class and grips render exactly as before.
  wrap.classList.toggle("pinsNumber", pinSortSorted());
  // Sequence offset card (Function 7 P5): a card for ONE
  // offset ELEMENT of a definition sequence — the datum
  // itself, at its own position in the listing. B27
  // PROTOTYPE: Custom cards carry the pair control
  // ([-] rows [+] row + [-] signed mm [+] mm; the pair is the
  // element's own entered pair, never rolled up);
  // Catalogue cards are read-only in full (Q9) and show a
  // plain mm figure only — no fields, inert grip. Custom:
  // the control writes the element in place, × removes the
  // element, and the grip drags it within its side (the
  // sequence drag commit rewrites the side from the DOM).
  const seqOffsetRowEl = (item, key) => {
    // B39: the card's identity is its solver band item — home
    // side + stored idx, band position + band length — carried
    // in from the one construction, never re-derived.
    const { side, idx, mm } = item;
    const ro = isCataloguePart();
    const row = document.createElement("div");
    row.className = "pinCard offsetCard seqOffCard"; row.dataset.seqOff = "1";
    row.dataset.seqSide = side; row.dataset.seqIdx = idx;
    row.dataset.seqMm = String(mm);
    if (!pinSortSorted()) {
      row.dataset.group = key;
      const grip = document.createElement("span");
      if (ro || !seqCustom()) {
        grip.className = "pinGrip pinGripOff"; grip.textContent = "⠿";
        grip.setAttribute("aria-label", "Package offset cannot be dragged");
      } else {
        grip.className = "pinGrip"; grip.textContent = "⠿";
        grip.setAttribute("aria-label", "Drag offset within its side");
      }
      row.appendChild(grip);
      if (!ro && seqCustom()) armCardDrag(wrap, row, grip);
    }
    const seq = () => state.pkgCustom?.sides?.[side] || [];
    // B39: position names are BAND-frame (the frame the user
    // sees): the group's first card is its Leading offset.
    const posName = item.bandPos === 0 ? "Leading offset"
      : item.bandPos === item.bandLen - 1 ? "End offset" : "Offset";
    const pitch = pitchMmOf(pkgOf(state)) || 2.54;
    // B27, ITERATION 3 (Mingjie 2026-12-26 23:29):
    // no column wrapper on this row. The ↕ icon, the word
    // "Offset" and the control are direct flex items flowing
    // left after the grip, with the row's ordinary spacing;
    // the × tools stay at the right. (This supersedes B25's
    // two-cell label span.)
    // ITERATION 4 (23:37): the icon is an inline SVG,
    // symmetric about its centre — the ↕ text glyph's ink
    // rides its font's line box and sat ~0.8px below the
    // box's midline; the SVG's ink is centred by
    // construction, in a 26px cell (see CSS). BUILD (B27):
    // the glyph is Mingjie's picked SPACING icon (two bars
    // with a double-headed arrow in the gap between them —
    // the unbadged half of the Spacing + Plus pair whose
    // badged half is the side header's add-offset button,
    // B33), centred on the box midline by the same cell.
    const icon = document.createElement("span");
    icon.className = "offsetIcon";
    icon.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">` +
      `<path d="M4 5h16M4 19h16M12 7.5v9M9 10.5 12 7.5l3 3M9 13.5l3 3 3-3" fill="none" ` +
      `stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    icon.setAttribute("aria-hidden", "true");
    const lbl = document.createElement("span"); lbl.className = "offsetLbl";
    lbl.textContent = "Offset";
    lbl.dataset.tip = ro
      ? "Package offset — part of the package definition (read-only, shown in mm)"
      : "Offset element of this side's sequence: rows × pitch + signed mm, exactly as entered (no roll-up)";
    let segNode;
    if (ro) {
      // B27 (requirement point 3): a CATALOGUE
      // offset is display-only and shows a PLAIN MM FIGURE —
      // never decoded into rows + mm, no field at all.
      row.classList.add("seqReadonly");
      segNode = document.createElement("div");
      segNode.className = "offsetPairSeg";
      const t = document.createElement("span"); t.className = "offMmOnly";
      t.textContent = `${fmtOffsetVal(mm)} mm`;
      segNode.appendChild(t);
    } else {
      const offsetF = buildOffsetPairField({
        pair: pairSeedFor(seq()[idx], mm, pitch), pitch,
        ariaBase: `${posName} offset, side ${side}`,
        onCommit: p => writeSeqOffsetPair(item, p, row) });
      segNode = offsetF.seg;
    }
    row.append(icon, lbl, segNode);
    if (!ro && seqCustom()) {
      const tools = document.createElement("span");
      tools.className = "rowTools offsetTools";
      const rm = document.createElement("button"); rm.type = "button";
      rm.textContent = "×";
      rm.setAttribute("aria-label", `Remove offset from side ${side}`);
      rm.addEventListener("click", () => {
        // B39: removal goes through the one commit path, in
        // band order. Removing the band-trailing compensator
        // re-derives it at the exact-fill value (a fresh
        // placeholder takes its band-end slot and the commit's
        // compensation re-derives it) — it cannot be deleted.
        const grp = groupItems.get(key);
        if (!grp) return;
        const els = bandElsOf(grp);
        els.splice(item.bandPos, 1);
        if (item.bandPos === item.bandLen - 1) els.push({ offset: 0 });
        commitGroupSequence(grp, els);
        buildPins(); render();
      });
      tools.append(rm);
      row.appendChild(tools);
    }
    return row;
  };
  const writeSeqOffsetPair = (item, p, rowEl) => {
    // B27: the pair composes the element total
    // (rows × pitch + signed mm) and is preserved ON the
    // element exactly as entered — no roll-up, no clamp.
    // B38: the stored pair is {r, signed mm} — the sign
    // lives in the mm value itself.
    // B39: the write goes through the ONE commit path, in
    // band order, addressed by the card's solver item.
    // Compensation absorbs at the band's TRAILING end —
    // EXCEPT when the edited card IS the band-trailing
    // element: that element is the compensator slot, its
    // entered value stands (skipCompensate).
    const grp = groupItems.get(item.key);
    if (!grp?.homeSide) return;
    const els = bandElsOf(grp);
    const el = els[item.bandPos];
    if (!el || typeof el !== "object" || !("offset" in el)) return;
    el.offset = p.total;
    el.pair = { r: p.rows, m: p.mm };
    if (rowEl) rowEl.dataset.seqMm = String(p.total);
    commitGroupSequence(grp, els,
      { skipCompensate: item.bandPos === item.bandLen - 1 });
    buildPins(); render();
  };
  // Badge reserve (A28, Function 7 P5): the editor READS the
  // solver's one computation (solveBadgeReserve — the same
  // value the chart's layout consumes) instead of re-deriving
  // it here. The editor's rows keep their badges even when
  // the chart's Show Badges is off, so it reads with badges
  // shown (the solver's default).
  const badgeReserve = solveBadgeReserve(activePins(state), true);
  // Build order: Pin 0 first (no header) — or, when the
  // bottom-band rule places it in the Bottom group (chartBands
  // carries it in the band assignment), as that group's first
  // row below — then side groups with quiet headers (fixed
  // Left -> Bottom -> Right -> Top order), gap row directly
  // above its pin.
  const orderedItems = [];
  // Pin 0 groups when a band seats it (pinGroups) OR when a
  // sequence-governed listing carries it in its side-A group
  // (§1.6 — the listing shows the definition, pin 0 included,
  // at every pose); only an ungrouped pin 0 leads the list.
  // B39: pin 0 groups exactly when a solver band carries it
  // (its item is in that band's item list like any pin's) —
  // the side-A pin-set IIFE derivation is DELETED.
  const pin0Grouped = pinGroups().some(g => g.pins.some(p => p.n === 0));
  // EP ROWS (EP build, 2026-12-26; B26, same day; B30, same
  // day): pin 0 UNPLACED (no sequence carries it) heads the
  // list — pinned permanently on top, belonging to NO side;
  // the editor face of the callout rule. B26 removed the
  // "EP / Pin 0" section title/header (Mingjie 2026-12-26
  // 22:43): the pin-0 row simply shows first, with NO title
  // bar and no collapse toggle of its own; when no pin 0 is
  // defined for the part, nothing renders in its place. B30
  // removed the drop zone's hint line entirely (Mingjie
  // 2026-12-26 23:10): NO zone element renders for EP in any
  // state — unplacing is the silent wrap dragover armed at
  // the head of buildPins (pin 0 dragged onto the first side
  // header unplaces it; dragged into a side it becomes
  // placed, a normal pin that lists in that side's verbatim
  // group like any element, and the sequence commit drops
  // it from the side when it leaves). Catalogue parts get
  // the rows when pin 0 is defined and unplaced — its rows
  // stay editable like every catalogue pin, but its grip is
  // inert (placement is the package's data).
  const p0pins = state.pins.filter(p => p.n === 0);
  if (!pin0Grouped) {
    const showEp = !pinSortSorted() &&
      (seqCustom() || (pin0Defined() && p0pins.length));
    if (showEp) {
      for (const pin of p0pins) {
        orderedItems.push({ pin, key: "EP" });
      }
    } else {
      for (const pin of p0pins) orderedItems.push({ pin, key: "0" });
    }
  }
  // Per group, items are built in CHART order and listed
  // exactly so — the fixed reading directions (2026-12-25
  // 23:45) mean the listed order IS the chart order; nothing
  // is flipped for display. Number order (pinSort): the groups
  // merge into ONE list sorted ascending by pin number — no
  // side headers. L/R order iterates pinGroups() exactly as
  // before.
  const viewGroups = pinSortSorted()
    ? [{ name: null, key: "N",
         pins: pinGroups().flatMap(g => g.pins).sort((a, b) => a.n - b.n) }]
    : pinGroups();
  const offKeys = new Set(viewGroups.filter(g => g.off).map(g => g.key));
  // SEQUENCE-GOVERNED groups (Function 7 P5, rebuilt B39):
  // a governed group's items are built from the group's own
  // SOLVER BAND ITEMS (group.items — the one construction):
  // every offset element is a card at its own band position,
  // both end offsets included, pins at theirs, pin 0 among
  // them when the band seats it. No second mapping matches
  // pin numbers against stored sequences any more: the
  // second mapping and its registry are DELETED, and the
  // registry below (groupItems) is populated for EVERY
  // emitted group — empty groups included — so the one commit
  // path always has an entry per group (B37).
  groupItems.clear();
  for (const g of viewGroups) {
    const folded = !!g.name && sideFolded(g.key);
    if (g.name) orderedItems.push({ hdr: g.name, key: g.key, pins: g.pins, folded, off: !!g.off });
    if (!pinSortSorted()) groupItems.set(g.key, g);
    const items = [];
    const gov = !pinSortSorted() && g.governed && g.items;
    if (gov) {
      for (const it of g.items) {
        if (it.kind === "offset")
          items.push({ seqOff: { ...it, key: g.key }, key: g.key });
        else {
          const pin = state.pins.find(p => p.n === it.n);
          if (pin) items.push({ pin, key: g.key });
        }
      }
    } else {
    // Ungoverned listing (fanout groups, header parts, the
    // by-number merge): pin cards only. P7 deleted the legacy
    // gap cards that used to interleave here — their data
    // (per-pin gap totals, turned-entry gap datums, trailing
    // gapEnd) has no carrier any more; offsets live in the
    // governed verbatim listing above, as sequence elements.
    for (const pin of g.pins) items.push({ pin, key: g.key });
    }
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
  // commit writes the assignment. Offset cards never land here (a
  // gap belongs to its side's sequence, and this side has none).
  // (EP has no zone element since B30: the pin-0 drop is the
  // silent wrap dragover armed at the head of buildPins.)
  const groupZoneEl = key => {
    const z = document.createElement("div");
    z.className = "pinGroupEmpty"; z.dataset.group = key;
    z.textContent = "No pins on this side — drop a pin here, or + to add one";
    z.addEventListener("dragover", e => {
      const drag = wrap.querySelector(".pinCard.dragging");
      if (!drag || drag.classList.contains("offsetCard")) return;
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
      if (assignmentEditable() && item.key !== "EP") {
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
      // B9/B10: TWO header buttons, no menu — the Offset button
      // beside the pin button. Its domain is the EDITABLE
      // OFFSET CARDS' domain (a governed Custom sequence, or an
      // own part whose sequences can materialise), which is
      // wider than assignmentEditable: a catalogue part wearing
      // a Custom package edits its offsets but does not own its
      // pin list. The EP section is not a side and gets no
      // button (the item.key !== "EP" gate).
      if (item.key !== "EP" &&
          (seqCustom() || (!isCataloguePart() && state.pkgCustom))) {
        const addOff = document.createElement("button"); addOff.type = "button";
        addOff.className = "pinSideAdd pinSideAddOff";
        // B33 (2026-12-26): the glyph is Mingjie's picked
        // SPACING + PLUS icon (the badged twin of the offset
        // row's Spacing glyph, B27) as an inline SVG — the
        // ↕ text glyph read as "expand". The source file's
        // white knockout underlay under the plus is dropped:
        // the plus crosses no other stroke (the bottom bar
        // is shortened to clear it), so the glyph is
        // background-independent as drawn.
        addOff.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">` +
          `<path d="M4 5h16M4 19h10.5M12 7.5v9M9 10.5 12 7.5l3 3M9 13.5l3 3 3-3M18.5 16.5v5M16 19h5" fill="none" ` +
          `stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
        addOff.setAttribute("aria-label", `Add an offset to the ${item.hdr} side`);
        addOff.dataset.tip = `Add an offset to the ${item.hdr} side`;
        addOff.addEventListener("click", () => {
          setSideFolded(item.key, false);
          addOffsetToSide(item.key);
        });
        h.appendChild(addOff);
      }
      if (item.folded) {
        // A pin dragged onto a FOLDED header joins that side,
        // appended: the card alone moves to the end of the group
        // (just before the next group's header) and hides with
        // it; the dragend commit reads it there, so cross-side
        // drag works without unfolding first. Offset cards never
        // land here (a gap belongs to its own side's sequence),
        // and crossing sides keeps the assignmentEditable gate
        // the card dragover enforces.
        h.addEventListener("dragover", e => {
          const drag = wrap.querySelector(".pinCard.dragging");
          if (!drag || drag.classList.contains("offsetCard")) return;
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
    if (item.seqOff) {
      const gr = seqOffsetRowEl(item.seqOff, item.key);
      if (item.folded) gr.classList.add("pinFoldedRow");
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
    // Offset cards are orderedItems of their own now (built above,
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
    // Pin 0 gets the same grip, so its number/badges/blocks share
    // the exact column geometry of every other row instead of
    // shifting left. On a governed Custom part it drags like any
    // pin (§5.2 — it is an ordinary sequence element, and the
    // sequence commit writes it); everywhere else the grip is
    // greyed out and inert.
    if (pin.n === 0) {
      const grip0 = document.createElement("span");
      if (seqCustom() && !pinSortSorted() && item.key !== "N") {
        grip0.className = "pinGrip"; grip0.textContent = "⠿";
        grip0.setAttribute("aria-label", "Drag pin 0 within its side");
        card.appendChild(grip0);
        armCardDrag(wrap, card, grip0);
      } else {
        grip0.className = "pinGrip pinGripOff"; grip0.textContent = "⠿";
        grip0.setAttribute("aria-label", "Pin 0 cannot be dragged");
        card.appendChild(grip0);
      }
    } else if (isCataloguePart()) {
      // Catalogue (Q9): pin order is the package's definition
      // in every view — the grip renders inert, no drag is
      // armed. (P7: the sideOrder writers a catalogue drag
      // used to feed are retired; there is nothing to write.)
      const gripR = document.createElement("span");
      gripR.className = "pinGrip pinGripOff"; gripR.textContent = "⠿";
      gripR.setAttribute("aria-label", `Pin ${pin.n} cannot be dragged (package definition)`);
      card.appendChild(gripR);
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
    // No hover "Offset" action here, and none in the block popup
    // either (B31): offsets are inserted from the side header's
    // Offset button or Shift+Enter, and edited in place.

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
        // Function/badge/comment chips render their markup (B42
        // §4.4); spacers keep the plain builder. The aria-label
        // reads the stripped text ("RST", not "~{RST}").
        chip.appendChild(block.spacer || block.badgeSpacer ? chipLabel(label) : chipMarkupLabel(label));
        chip.setAttribute("aria-label", block.badgeSpacer ? "Badge spacer"
          : block.spacer ? "Spacer" : block.badge ? `${stripMarkup(label)} badge` : stripMarkup(label));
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
    e.preventDefault(); addOffsetBelow(pin.n); }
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
        !card.classList.contains("offsetCard") && card.dataset.n) {
      // Shift+Enter on a focused pin row (no caret active): gap
      // below the row — the caret handler above covers the
      // caret case; gap cards and inputs are excluded.
      e.preventDefault();
      addOffsetBelow(+card.dataset.n);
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
  pinSortSession = pinSort; // B5: the toggle speaks for this part's session
  storeSet("pinSort", pinSort);
  syncPinSortBtn();
  buildPins();
});
