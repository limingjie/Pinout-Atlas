import { PACKAGES, pkgById, CP_FAMILY, epOf, DEFAULT_SETS, fallbackSet, blankPart, activePins, pkgPinCount, pinHasContent, gapMM, gapKFor, pitchMmOf, chartSides, selSidesOf, defaultSidesOf, SIDE_KEYS, orientOf, orientDefault, bodyDimsOf, physicalBands, rotateSides } from "./data.js";
import { renderSVG, renderPackagePreview, editorSides, editorBands, pkgOf, LEAD_COLORS, PKG_COLORS, MARKING_COLORS } from "./render.js";
import { encodeState, decodeState } from "./codec.js";
import { canonicalizeState, jsonV1Text, parseJsonV1, migrateLegacyState, DEFAULT_SPACING, headerPreset, parseNumText, fmtNum, stepNumText, CUSTOM_AUTO_KEYS, svgViewBoxSize } from "./format.js";
import { THEMES } from "./themes.js";
import { brandGroup, brandStackedGroup, brandStackW, brandStackH, brandWidth } from "./brand.js";

const $ = id => document.getElementById(id);
const DD_SVG = `<svg class="ddSvg" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#ddChevPath"/></svg>`;
/* Unified controls v9: [value | stacked +/- | unit]. Stack hidden
   idle, instant on hover/focus; buttons step the input itself and
   fire input/change so existing listeners update the chart live.
   Stepping rewrites the TEXT with stepNumText (decimal-exact, works
   from intermediate text) instead of native stepUp/stepDown, whose
   result the old parse-on-input handlers then mangled. */
/* One number-field helper (2026-12-23 bundle, morning suggestion
   1): bindNumField is the ONLY way a numeric input is wired.
   Every numeric field in the editor — the static custom-package,
   header and image fields, the spacing .sp fields, footW, chipW/chipH, the font
   size fields and the shared gap-field builder — goes through it,
   so the parse/hold/commit pattern lives in exactly one place:
   - live "input" (events: "input", the default): a COMPLETE
     number (parseNumText) applies via set(v) at once; intermediate
     text ("", "-", "2.", ".") HOLDS the model — set is not called,
     0 is never written, and the field's own text is never
     rewritten while it is focused (sync functions guard on
     document.activeElement). That is what makes the old
     "typing 2.54 lands as 542" bug class impossible: no handler
     anywhere parses a field with +value / parseFloat on keystrokes
     any more.
   - "change" (blur / Enter / stepper): commit() runs when given
     (resync the field from the model, or a field's special commit
     such as footW's cleared = Auto); gap fields use
     events: "change" instead, where set receives the COMMIT
     parse (readNumField: strict parse, else the trailing-dot
     float, else 0 — the old change-time +v || 0 / parseFloat
     semantics, kept for those commit-only fields).
   - events: "none" (the block popup's gap fields, read back by
     the popup's own commit): no listeners; the returned read()
     gives the same commit parse.
   get() supplies the model value: stepFieldBy steps FROM it when
   the field text is intermediate (stepNumText's fallback), so a
   stepper click mid-type can no longer restart from 0.
   unit/tag wrap the field in the unified [value | +/- | unit]
   control (makeNumCtl) when given; fields whose unit is a
   separate label (gap rows) or the layout overlay stack (.sp)
   omit them. */
const NUM_GET = new WeakMap();
const readNumField = (input, fallback = 0) => {
  const v = parseNumText(input.value);
  if (v !== null) return v;
  const f = parseFloat(input.value);
  return Number.isFinite(f) ? f : fallback;
};
function bindNumField(input, { get, set, step, unit, tag,
    events = "input", commit } = {}) {
  if (step != null) input.step = step;
  if (get) NUM_GET.set(input, get);
  const wrap = unit !== undefined || tag !== undefined
    ? wrapNum(input, unit, tag) : null;
  if (events === "input" && set)
    input.addEventListener("input", () => {
      const v = parseNumText(input.value);
      if (v === null) return; // intermediate text: hold
      set(v);
    });
  if (events === "change" && set)
    input.addEventListener("change", () => set(readNumField(input)));
  else if (commit && events !== "none")
    input.addEventListener("change", () => commit());
  return { input, wrap, read: (fallback = 0) => readNumField(input, fallback) };
}
const stepFieldBy = (input, dir) => {
  input.value = stepNumText(input.value, parseFloat(input.step) || 1, dir,
    NUM_GET.get(input)?.());
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
};
/* ---------- state→DOM sync: ONE mechanism (duplication audit
   #14) ---------- The editor's sync functions (syncColorZones,
   syncUndoButtons, syncEpControls, syncRemapControl,
   syncCleanupBtn, syncCustomPkg with its cpAuto switches,
   syncImgFields, syncLayoutChart, syncThemePicker, syncHeaderCfg,
   syncImageCfg) each hand-wrote the same pattern — write state
   into a control, never fight the focused field, toggle
   disabled / hidden / on — with per-copy variations. Every
   per-control write in them now goes through syncCtl; a spec
   names only the facets the control has:
     value (+ format, + guardFocus): the el.value write.
       guardFocus skips the write while the field is focused, so
       a sync never rewrites text the user is typing (the field
       resyncs on commit, or on any later sync once focus has
       left) — the guard syncCustomPkg's private put() used to
       own alone, now shared by the header and image syncs too.
     disabled / hidden: the boolean properties, verbatim.
     on (+ cls, + aria): boolean control state — the class toggle
       (cls, default "on"; null = no class) and the aria state
       attribute ("pressed" / "checked" / "selected") written
       together as "true"/"false", so class and aria can never
       disagree.
     text / tip / label / data: textContent, dataset.tip,
       aria-label, and extra dataset keys.
   Facets apply in the order above for every control, so two
   syncs cannot disagree about write order. What a spec cannot
   express stays a direct write inside its sync function, by
   design: content rebuilds (a colour zone's innerHTML, the
   theme swatch's outerHTML), style geometry (the Layout
   diagram's grid / flex writes), and #pkgAutoWrap's inline
   display (a stylesheet display:none would override the ""
   show value — see the pinning test). */
function syncCtl(el, spec) {
  if ("value" in spec &&
      !(spec.guardFocus && document.activeElement === el))
    el.value = spec.format ? spec.format(spec.value) : spec.value;
  if ("disabled" in spec) el.disabled = spec.disabled;
  if ("hidden" in spec) el.hidden = spec.hidden;
  if ("on" in spec) {
    if (spec.cls !== null) el.classList.toggle(spec.cls || "on", !!spec.on);
    if (spec.aria) el.setAttribute("aria-" + spec.aria, String(!!spec.on));
  }
  if ("text" in spec) el.textContent = spec.text;
  if ("tip" in spec) el.dataset.tip = spec.tip;
  if ("label" in spec) el.setAttribute("aria-label", spec.label);
  if ("data" in spec)
    for (const k of Object.keys(spec.data)) el.dataset[k] = spec.data[k];
  return el;
}
function makeNumCtl(input, unit, tag) {
  const wrap = document.createElement("span"); wrap.className = "numCtl";
  if (tag) { const t = document.createElement("span"); t.className = "tag";
    t.textContent = tag; t.setAttribute("aria-hidden", "true"); wrap.appendChild(t); }
  const arrows = document.createElement("span"); arrows.className = "arrows";
  for (const [label, dir] of [["+", 1], ["−", -1]]) {
    const b = document.createElement("button"); b.type = "button"; b.textContent = label;
    b.setAttribute("aria-label", (dir < 0 ? "Decrease " : "Increase ") +
      (input.getAttribute("aria-label") || "value"));
    b.addEventListener("click", () => stepFieldBy(input, dir));
    arrows.appendChild(b);
  }
  wrap.append(input, arrows);
  if (unit) { const u = document.createElement("span"); u.className = "unit";
    u.textContent = unit; wrap.appendChild(u); }
  return wrap;
}
function wrapNum(input, unit, tag) {
  if (!input) return null;
  if (input.closest(".numCtl")) return input.closest(".numCtl");
  const parent = input.parentNode, next = input.nextSibling;
  const wrap = makeNumCtl(input, unit, tag);
  // A not-yet-attached input (font rows build theirs detached)
  // has no parent to insert into: the caller places the wrap.
  if (parent) parent.insertBefore(wrap, next);
  return wrap;
}
function wrapLayoutNums() {
  document.querySelectorAll(".layoutChart input.sp").forEach(input => {
    if (input.closest(".layCtl")) return;
    const wrap = document.createElement("span"); wrap.className = "layCtl";
    for (const c of [...input.classList]) if (c.startsWith("pos")) {
      wrap.classList.add(c); input.classList.remove(c); }
    input.parentNode.insertBefore(wrap, input); wrap.appendChild(input);
    const stack = document.createElement("span"); stack.className = "layStack";
    for (const dir of [1, -1]) {
      const b = document.createElement("button"); b.type = "button";
      b.innerHTML = `<svg width="8" height="8" viewBox="0 0 8 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="${dir > 0 ? "M4 1v6M1 4h6" : "M1 4h6"}"/></svg>`;
      b.setAttribute("aria-label", (dir < 0 ? "Decrease " : "Increase ") +
        (input.getAttribute("aria-label") || "value"));
      b.addEventListener("click", () => stepFieldBy(input, dir));
      stack.appendChild(b);
    }
    wrap.appendChild(stack);
  });
}
{ // B2 wordmark in nav (always, incl. Read-Only: it is our IP)
  const fs = 22, w = brandWidth(fs) + 4; // 2px padding each side, s not cropped
  $("brandMark").innerHTML = `<svg viewBox="0 0 ${w} ${fs}" width="${w}" height="${fs}" font-family="system-ui,sans-serif" aria-hidden="true">` +
    brandGroup(2, fs - 3, fs, { ink: "currentColor", hole: "var(--card)" }) + `</svg>`;
}
{ // U3 stacked lockup (PINOUT over Atlas, centred): the narrow header
  // shows this mark instead of the one-line one (CSS swaps them).
  const fs = 13.7, w = brandStackW(fs) + 2, h = brandStackH(fs);
  $("brandMarkStacked").innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="system-ui,sans-serif" aria-hidden="true">` +
    brandStackedGroup(1, 0, fs, { ink: "currentColor", hole: "var(--card)" }) + `</svg>`;
}
{ // U4 menu button (narrow only, CSS shows it): opens the header's
  // actions as a popup-shell OVERLAY (Mingjie 2026-12-23, reversing
  // the in-flow expansion shipped earlier the same day: opening the
  // menu must not shift the chart). The real #navRight moves into
  // the popup and returns to the header on close, so every button
  // keeps its listeners and the read-only visibility rules keyed
  // off .navRight hold inside the panel. View behaviour only:
  // never state, never persisted.
  const btn = $("navMenuBtn"), header = document.querySelector("header"),
    navRight = $("navRight"), qb = $("queryBtn"), q = $("query"),
    highlightWrap = qb.parentElement;
  // Search parking (Highlight from the overlay, below): the field
  // lives as a direct header child until it collapses. The flag
  // keeps the restore single-shot — moving the focused field fires
  // its blur mid-move, and a second mover in that handler throws.
  let searchParked = false;
  const unparkSearch = () => {
    if (!searchParked) return;
    searchParked = false;
    q.removeEventListener("blur", putBackSearch);
    highlightWrap.appendChild(q);
  };
  const putBackSearch = () => { if (q.hidden) unparkSearch(); };
  const openNavMenu = () => {
    showPopup(btn, pop => {
      pop.classList.add("navMenuPopup");
      pop.setAttribute("role", "menu");
      pop.setAttribute("aria-label", "Menu");
      pop.appendChild(navRight);
      // A plain action closes the menu after its own handler ran
      // (this listener sits on the popup, so bubbling reaches it
      // last). The clicked button is found via composedPath, not
      // e.target: the theme and copy-link buttons replace their
      // own innerHTML inside their click handlers, orphaning
      // e.target mid-dispatch. Library / Download are excepted —
      // their own menus replace this one through the shell.
      pop.addEventListener("click", e => {
        const b = e.composedPath().find(n => n instanceof HTMLButtonElement);
        if (!b || b === $("examplesBtn") || b === $("downloadBtn")) return;
        // Highlight is the one action whose effect lives in the
        // nav itself, and it cannot survive the plain close: its
        // handler opened the search field inside the popup (the
        // restore move drops the field's focus, whose blur-collapse
        // undoes the open), and back in the header the field sits
        // inside the display:none nav row. So: blur it first (the
        // collapse runs harmlessly inside the closing menu), close,
        // move the field out to a direct header child — its <=600px
        // rule already positions it as the header's overlay — and
        // re-fire the button to open + focus it there. The field
        // returns to the highlight wrap when it next collapses.
        if (b === qb) {
          q.blur(); closePopup();
          header.appendChild(q); searchParked = true;
          q.addEventListener("blur", putBackSearch);
          qb.click();
          return;
        }
        closePopup();
      });
    }, {
      menuKey: "navMenu", align: "right", liveAnchor: true, gap: 6,
      scroll: "move", globalEsc: true,
      isAnchorTarget: t => btn.contains(t),
      onClose: () => {
        btn.setAttribute("aria-expanded", "false");
        header.appendChild(navRight);
      },
    });
    btn.setAttribute("aria-expanded", "true");
  };
  btn.addEventListener("click", () =>
    popupEl?._menuKey === "navMenu" ? closePopup() : openNavMenu());
  // Breakpoint cross with the menu open: on wide the button (the
  // live anchor) becomes display:none and its rect collapses, so
  // close instead of letting positionPopup park the panel top-left.
  // A search field parked as a header child (Highlight from the
  // overlay) also returns to the nav row, where wide shows it
  // inline when open.
  matchMedia("(max-width:600px)").addEventListener?.("change", () => {
    if (popupEl?._menuKey === "navMenu") closePopup();
    unparkSearch();
  });
}
const COLOR_ZONES = [["leadColor", LEAD_COLORS, "leadColor", "Silver", "Lead Color"],
                     ["pkgColor", PKG_COLORS, "pkgColor", "Black", "Package Color"],
                     ["markingColor", MARKING_COLORS, "markingColor", "Auto", "Marking Color"]];
const dotBg = (colors, name) => name === "Auto"
  ? "linear-gradient(135deg,#111 50%,#fff 50%)"
  : colors[name] === "none"
    ? "repeating-conic-gradient(#c9d2d9 0% 25%, #ffffff 0% 50%) 0 0/8px 8px"
  : colors[name] === "url(#leadGrad)"
    ? "linear-gradient(180deg,#f6e27a,#d4af37 45%,#aa771c 55%,#f6e27a)"
    : colors[name];
function syncColorZones() {
  for (const [id, colors, key, def, label] of COLOR_ZONES) {
    const btn = $(id); if (!btn) continue;
    // Image type with no explicit package colour: the body is
    // transparent (the photo is the body) — show the truth.
    const name = key === "pkgColor" && !state.style?.[key] &&
        state.pkgCustom?.type === "IMG" ? "Transparent"
      : state.style?.[key] || def;
    syncCtl(btn, { data: { value: name }, tip: `${label}: ${name}` });
    btn.innerHTML = `<span class="colorDot" style="background:${dotBg(colors, name)}"></span>` +
      `<span class="colorName">${name}</span><span class="colorCaret ddHandle" aria-hidden="true">${DD_SVG}</span>`;
  }
}
let state = canonicalizeState(blankPart("SOP-16"));
let prevPkg = state.pkg; // editor-only: seeds Custom package, never saved
let hdrCustomMode = false; // editor-only: header shows the Custom fields
  // ([1|2] x [N] count) vs the fixed-variant fields (Pitch/Lead only);
  // set by the Package dropdown choice, derived on load from whether
  // rows x positions matches a named HDR variant. Never saved.
let startupResolved = false; // draft writes wait until startup load decides
let view = "full", query = "", linkTimer = null, selectedSet = 0, skipStatusOnce = false;
let lastUsedSet = null; // sticky: last set committed on a function/badge block
const layoutPct = 30; // Package column fixed 30% of Layout diagram (never dynamic)

// Predefined colors for bg / text dropdowns, grouped by a fixed
// algorithm (prototype set-popup-narrow-colors): neutrals first (white -> grey -> black), then hue
// families by hue-angle bin — Reds, Oranges, Yellows,
// Yellow-Greens, Greens, Teals, Cyans, Blues, Purples, Pinks —
// within a family sorted by lightness (light -> dark; neutrals
// white -> black). Grouping is computed
// from HSL at menu build, so any future palette color groups
// itself; DEFAULT_SETS wire order is untouched.
const hslOf = hex => {
  const [r, g, bl] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, bl), mn = Math.min(r, g, bl), d = mx - mn;
  const l = (mx + mn) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  let h = 0;
  if (d) h = mx === r ? 60 * (((g - bl) / d) % 6)
    : mx === g ? 60 * ((bl - r) / d + 2) : 60 * ((r - g) / d + 4);
  return [h < 0 ? h + 360 : h, s, l];
};
const COLOR_FAMILIES = ["Neutrals", "Reds", "Oranges", "Yellows",
  "Yellow-Greens", "Greens", "Teals", "Cyans", "Blues", "Purples", "Pinks"];
function colorFamily(hex) {
  const [h, s] = hslOf(hex);
  if (s < 0.08) return "Neutrals";
  if (h < 15 || h >= 345) return "Reds";
  if (h < 45) return "Oranges";
  if (h < 70) return "Yellows";
  if (h < 100) return "Yellow-Greens";
  if (h < 150) return "Greens";
  if (h < 175) return "Teals";
  if (h < 200) return "Cyans";
  if (h < 260) return "Blues";
  if (h < 290) return "Purples";
  return "Pinks";
}
const COLORS = [...new Set([
  ["#1e9bf0","#ffffff"],["#ff0000","#ffffff"],["#424242","#ffffff"],["#ff7043","#ffffff"],
  ["#bbdefb","#0d2a6b"],["#ffc400","#111111"],["#c04df0","#ffffff"],["#0d2a6b","#ffffff"],
  ["#ec008c","#ffffff"],["#00796b","#ffffff"],["#b6f000","#111111"],["#00bcd4","#ffffff"],
  ["#00bfa5","#ffffff"],["#90a4ae","#ffffff"],["#607d8b","#ffffff"],["#37474f","#ffffff"],
  ["#9e9d24","#111111"],["#5e35b1","#ffffff"],["#00897b","#ffffff"],["#ef6c00","#ffffff"],
  ["#6d4c41","#ffffff"],["#283593","#ffffff"],["#ad1457","#ffffff"],["#2e7d32","#ffffff"],
  ["#78909c","#ffffff"], // Default set bg, was missing from the palette
].flat().concat([
  // expansion: a deep shade + a pastel per hue family, fuller
  // neutral ramp (prototype set-popup-narrow-colors)
  "#000000","#e0e0e0","#9e9e9e","#616161",
  "#b71c1c","#ff8a80","#bf360c","#ffccbc","#e65100","#ffe082","#f9a825","#fff59d",
  "#827717","#e6ee9c","#33691e","#a5d6a7","#004d40","#80cbc4","#006064","#81d4fa",
  "#01579b","#9fa8da","#1a237e","#ce93d8","#4a148c","#f48fb1","#880e4f","#a1887f",
]))];
function groupedColors() {
  // Flat ordered list (no label rows in the menu — "just colors"):
  // families in COLOR_FAMILIES order, light -> dark inside each
  // family; the 7 neutrals land in the first row of the 7-wide grid.
  const groups = new Map(COLOR_FAMILIES.map(f => [f, []]));
  for (const c of COLORS) groups.get(colorFamily(c)).push(c);
  for (const list of groups.values())
    list.sort((a, b) => hslOf(b)[2] - hslOf(a)[2]); // light -> dark
  return [...groups.values()].flat();
}
const setOf = name => (state.sets || []).find(s => s.name === name)
  || fallbackSet(name);

/* Undo/redo: snapshot state on every change (typing coalesced) */
let caret = null;
let history = [], historyIdx = -1, restoring = false, lastSnapAt = 0, caretHistory = [];
function snapshot() {
  if (restoring) return;
  const json = JSON.stringify(state), now = Date.now();
  if (history[historyIdx] === json) return;
  if (now - lastSnapAt < 700 && historyIdx === history.length - 1 && historyIdx > 0)
  { history[historyIdx] = json; caretHistory[historyIdx] = caret ? {...caret} : null; }
  else {
    history = history.slice(0, historyIdx + 1);
    history.push(json); caretHistory.push(caret ? {...caret} : null);
    if (history.length > 100) { history.shift(); caretHistory.shift(); }
    historyIdx = history.length - 1;
  }
  lastSnapAt = now;
  syncUndoButtons();
}
function syncUndoButtons() {
  syncCtl($("undoBtn"), { disabled: historyIdx <= 0 });
  syncCtl($("redoBtn"), { disabled: historyIdx >= history.length - 1 });
}
function restore(idx) {
  if (idx < 0 || idx >= history.length) return;
  historyIdx = idx; restoring = true;
  state = canonicalizeState(JSON.parse(history[idx])); caret = caretHistory[idx] ? {...caretHistory[idx]} : caret;
  closePopup(); buildEditor();
  restoring = false; syncUndoButtons();
}
const undo = () => restore(historyIdx - 1);
const redo = () => restore(historyIdx + 1);

/* Exposed pad: property of the existing package (outline identical
   with/without EP). ONE option (2026-12-22 merge): "Show Exposed Pad
   (EP / Pin 0)" = state.ep, shown when the package has EP (optional
   or inherent DFN/WSON/QFN) or Pin 0 data exists. On creates Pin 0
   (GND) if missing and shows it; off hides Pin 0 from the chart.
   Pin 0 row rule: row visible only if EP checked OR row has a
   function/block (then greyed, data kept); empty + unchecked the
   row is hidden and pruned. EP is not drawn in the footprint. */
function currentEp() {
  if (state.pkg === "Custom")
    return epOf({ ep: state.pkgCustom?.type === "QFN" ? "inherent"
      : ["SOIC","QFP"].includes(state.pkgCustom?.type) || !state.pkgCustom?.type ? "varies" : undefined });
  return epOf(pkgById(state.pkg));
}
function ensurePin0() {
  if (!state.pins.some(p => p.n === 0))
    state.pins.push({ n: 0, rows: [[{ label: "GND", cat: "Ground" }]] });
  if (state.sets && !state.sets.some(s => s.name === "Ground"))
    state.sets.push(structuredClone(DEFAULT_SETS.find(s => s.name === "Ground")));
}
/* Empty Pin 0 + EP unchecked => no row at all (prune the empty
   data). Runs in buildPins so unchecking EP and deleting the last
   Pin 0 block while unchecked both make the row disappear. */
function pruneEmptyPin0() {
  if (!state.ep)
    state.pins = state.pins.filter(p => p.n !== 0 || p.rows.flat().length);
}
function syncEpControls() {
  const ep = currentEp(), hasPin0 = state.pins.some(p => p.n === 0);
  // Single merged option; hidden only when there is nothing to show
  // (no EP on the package and no Pin 0 data, e.g. 74HC00 DIP-14).
  syncCtl($("epToggle"),
    { hidden: !(ep || hasPin0), on: !!state.ep, aria: "pressed" });
}
/* Show Remapping Functions greyed out when no remapping function is
   defined anywhere (kind "r" block); toggling would change nothing. */
function syncRemapControl() {
  const has = state.pins.some(p => p.rows?.flat().some(b => b.kind === "r"));
  syncCtl($("noRemapView"), { disabled: !has,
    tip: has ? "Show Remapping Functions" : "No remapping functions" });
}
// Sides + orientation (design v2 selection, v3 orientation,
// rollout control). ONE cluster in the Package section, its
// contents set by the package class:
// - The orientation control is a DEGREE LIST (the site's select):
//   0/45/.../315 for 4-sided ICs with a SQUARE body, only the 4
//   even steps for a rectangular quad (the L=W rule: a rectangle
//   has no 45° symmetry), 0/90/180/270 for everything else.
//   0° puts pin 1 on the bottom edge (the rollout zero point); a
//   2-side IC's classic pose reads 90°. Odd quad steps are the
//   DIAMOND family (sides forced { left, right } — the T/B edges
//   disable); even steps are the SQUARE family, selection live.
// - EVERY package (2026-12-24 unification, Mingjie: side
//   behaviour is the user's decision in the editor, never
//   metadata the user cannot edit): the LRTB selector and the
//   degree list show for every part — ICs, headers, Custom and
//   Image parts alike. Which sides carry pins is chosen here and
//   in the Pins editor, not by the package data.
// - Headers and connectors rotate like every other part
//   (unification completion, 2026-12-24): the degree list shows
//   for them too — the rollout had left this one family out,
//   which is the gap Mingjie caught ("connector cannot rotate,
//   it doesn't have the degree dropdown").
// - 1-row header: the selector in single-choice mode (exactly one
//   of Left/Right; T/B disabled) — the pick names the strip edge
//   the row sits on IN THE PART'S OWN FRAME, and the degree list
//   turns the part, pick included, like any two-side part.
// Toggling an edge writes state.sides (canonical order; the
// class default — { left, right }, or all four for a
// square-family quad — stored as the field's absence) and clears the
// sideOrder4 drag overrides made under the old selection. The
// last selected side cannot be switched off. Orientation writes
// state.orient (class default stored as absence) and clears BOTH
// drag overrides — they name chart edges of the old orientation.
function syncSidesRow() {
  const row = $("sidesRow");
  const pkg = pkgOf(state);
  const o = orientOf(pkg, state);
  const hdr1 = pkg?.header?.rows === 1;
  row.hidden = false;
  const degSel = $("orientSel");
  degSel.hidden = false;
  { // the degree list for the package class
    const dims = bodyDimsOf(pkg);
    const steps = o.quad
      ? (dims && dims[0] !== dims[1] ? [0, 2, 4, 6] : [0, 1, 2, 3, 4, 5, 6, 7])
      : [0, 1, 2, 3];
    const key = steps.join(",");
    if (degSel.dataset.steps !== key) {
      degSel.innerHTML = steps.map(i =>
        `<option value="${i}">${i * (o.quad ? 45 : 90)}°</option>`).join("");
      degSel.dataset.steps = key;
    }
    degSel.value = String(o.steps);
  }
  $("sideSel").hidden = false;
  $("sidesLab").textContent = "Orientation";
  const cap = k => k[0].toUpperCase() + k.slice(1);
  const eff = o.family === "diamond"
    ? new Set(["left", "right"]) : selSidesOf(state, pkg);
  // Offered sides (2026-12-24 framing): sides live in the part's
  // own frame and rotation maps them to chart sides, so a
  // two-side style offers exactly its inline pair, wherever the
  // current orientation puts it — 90°/270°: Left + Right;
  // 0°/180°: Top + Bottom — never a phantom side. Quad styles
  // and image parts offer all four (an image part's sides are
  // the user's to define). selSidesOf applies the same clamp,
  // so the toggles' on/off state never names a phantom either.
  const offered = pkg && pkg.sides !== 4 && !pkg.img
    ? new Set(o.k % 2 ? ["top", "bottom"] : ["left", "right"]) : null;
  // Locked-on sides (Mingjie's ruling, 2026-12-24 00:51): on a
  // non-image package, a side carrying pins at the current
  // orientation cannot be deselected — its toggle is disabled
  // ON (selSidesOf applies the same rule to the selection
  // itself, so no stored state enters the deselected-side
  // fanout either). Image parts keep every toggle live.
  const pinned = (() => {
    if (!pkg || pkg.img) return null;
    const phys = physicalBands(pkg, activePins(state));
    const chart = o.k ? rotateSides(phys, o.k) : phys;
    return new Set(SIDE_KEYS.filter(k => chart[k].length));
  })();
  row.querySelectorAll(".sideEdge").forEach(b => {
    const key = b.dataset.side, on = eff.has(key);
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
    b.disabled = o.family === "diamond" ||
      (hdr1 && key !== "left" && key !== "right") ||
      (offered && !offered.has(key)) ||
      (pinned && pinned.has(key));
  });
  // The readout lists the selected sides in the FIXED sequence
  // Left -> Bottom -> Right -> Top (2026-12-24 side-order
  // bundle, Mingjie's ruling) — the same order the Pins editor's
  // groups appear in (sortGroupsFixed).
  $("sideSelText").textContent = o.family === "diamond"
    ? "Left + Right"
    : hdr1 ? `${eff.has("left") ? "Left" : "Right"} only`
    : ["left", "bottom", "right", "top"].filter(k => eff.has(k)).map(cap).join(" + ");
}
// Rotation fix (L=W rule): a live body edit that makes a quad
// part rectangular migrates a stored diamond step DOWN to the
// preceding square step, so the state the editor holds is the
// step it shows (canonicalizeState does the same on load, and
// orientOf clamps either way — this keeps the stored field
// honest, drag overrides included).
function migrateOrientLW() {
  if (!Number.isInteger(state.orient) || state.orient % 2 === 0) return;
  const pkg = pkgOf(state);
  if (pkg?.sides !== 4) return;
  const d = bodyDimsOf(pkg);
  if (d && d[0] !== d[1]) {
    const step = state.orient - 1;
    if (step === orientDefault(pkg)) delete state.orient; else state.orient = step;
    delete state.sideOrder; delete state.sideOrder4;
  }
}
function setOrient(step) {
  const pkg = pkgOf(state);
  const def = orientDefault(pkg);
  if (step === def) delete state.orient; else state.orient = step;
  // The diamond family forces { left, right }: drop any stored
  // selection on entry so the state stays honest.
  if (pkg?.sides === 4 && step % 2 === 1) delete state.sides;
  delete state.sideOrder; delete state.sideOrder4;
  buildPins(); render();
}
$("orientSel").addEventListener("change", () => setOrient(+$("orientSel").value));
$("sideSel").addEventListener("click", e => {
  const b = e.target.closest(".sideEdge");
  if (!b || b.disabled) return;
  const key = b.dataset.side;
  if (pkgOf(state)?.header?.rows === 1) { // exactly one fixed side
    if (key !== "left" && key !== "right") return;
    state.sides = [key];
    delete state.sideOrder4;
    buildPins(); render();
    return;
  }
  const pkg = pkgOf(state);
  const sel = new Set(selSidesOf(state, pkg));
  if (sel.has(key)) { if (sel.size === 1) return; sel.delete(key); }
  else sel.add(key);
  const ordered = SIDE_KEYS.filter(k => sel.has(k));
  if (ordered.join() === defaultSidesOf(pkg, state).join()) delete state.sides;
  else state.sides = ordered;
  delete state.sideOrder4;
  buildPins(); render();
});
function render() {
  snapshot();
  // Nav mirrors the part live: title, then spec lines / package.
  // The chart keeps its own big centred title (exports stand alone).
  $("navTitle").textContent = state.part || "Untitled";
  $("navSubtitle").textContent = state.subtitle?.trim()
    ? `· ${state.subtitle.trim()}` : "";
  $("hdrPartChip").textContent = state.part || "Untitled";
  $("hdrPkgChip").textContent = `${state.pkg} · ${pkgPinCount(state)} pins`;
  $("hdrPinsChip").textContent = `${pkgPinCount(state)} pins` +
    (state.ep ? " · EP on" : "");
  { const n = state.sets.length; // always show all function sets
    $("hdrSetsChip").textContent = `${n} set${n === 1 ? "" : "s"}`; }
  const specTxt = String(state.spec || "").split("\n").map(x => x.trim()).filter(Boolean).join(" / ");
  $("navSpec").textContent = specTxt; // nav row 2: spec only, no package
  document.title = `${state.part || "Untitled"}${state.subtitle?.trim() ? " — " + state.subtitle.trim() : ""} · ${state.pkg} — Pinout Atlas`;
  $("chart").innerHTML = renderSVG(state, { view, query });
  { // reflect computed geometry: auto footW, Package block proportion, silk size
    const svg = $("chart").querySelector("svg"), d = svg?.dataset || {};
    if (d.footW) {
      const fw = +d.footW, cw = +d.contentW, auto = !state.style?.footW;
      syncLayoutChart();
      const slider = $("footSlider"), num = $("footW");
      // Max from pinout/title/spec width only (data-base-content-w):
      // contentW grows with footW, so a contentW-derived max recedes
      // and the thumb can never reach the right end.
      slider.max = Math.max(200, Math.round((+d.baseContentW || cw) * 0.6 / 5) * 5);
      if (document.activeElement !== slider) slider.value = fw;
      if (document.activeElement !== num) num.value = fw;
      num.classList.toggle("auto", auto);
      $("footAuto").setAttribute("aria-checked", String(auto));
    }
    const silkInp = document.querySelector('[data-fs-key="silkFs"]');
    if (silkInp && d.silkFs) silkInp.placeholder = d.silkFs;
  }
  $("pkgPreview").innerHTML = renderPackagePreview(state);
  syncSidesRow();
  const p = state.pkg === "Custom" && state.pkgCustom
    ? { body: `${state.pkgCustom.bodyW} × ${state.pkgCustom.bodyL} mm`,
        span:`${state.pkgCustom.span} mm`, pitch:`${state.pkgCustom.pitch} mm`,
        lead:`${state.pkgCustom.lead} mm`, aliases:[],
        header: state.pkgCustom.header || null }
    : pkgById(state.pkg);
  const ep = currentEp();
  { const rows = p.header
      ? [["Body", p.body], ["Pitch", p.pitch],
         [p.header.kind === "socket" ? "Slot" : "Head", p.lead],
         ["Strip", `${p.header.stripW} mm/row`],
         [p.header.kind === "socket" ? "Socket H" : "Post",
          `${p.header.kind === "socket" ? p.header.socketH : p.header.post} mm`]]
      : state.pkgCustom?.type === "IMG"
      ? [["Dimensions", p.body], ["Pitch", p.pitch]]
      : [["Body", p.body], ["Incl. leads", p.span], ["Pitch", p.pitch],
      ["Lead", p.lead],
      ...(ep ? [["EP", ep.size || (ep.inherent ? "inherent" : "available")]] : []),
      ...(p.aliases?.length ? [["Also known", p.aliases.join(", ")]] : [])];
    $("pkgSizes").innerHTML = rows.map(([k, v]) =>
      `<div><dt>${k}</dt><dd>${v}</dd></div>`).join(""); }
  syncEpControls(); syncRemapControl(); syncCleanupBtn();
  const saveDraft = frag => {
    if (!startupResolved) return;
    try { localStorage.setItem("draftV3", JSON.stringify({ version: 3, frag, state, view })); } catch {}
  };
  saveDraft(location.hash.replace(/^#/, ""));
  clearTimeout(linkTimer);
  linkTimer = setTimeout(() => { updateShareLink(); }, 350);
}

/* ---------- Function sets: dense chips, popup editor ---------- */
// Same popup as the function-block editor: preview, name, colours.
// Hex in the row (prototype color-sort-hex B, labels on top like
// custom fields): [swatch #00BFA5 | chevron], paste/type to update
// without opening the menu. Menu keeps sorted swatches + OS picker.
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
function syncCleanupBtn() {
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
function showConfirm({ title, body, confirmLabel, onConfirm, returnFocus }) {
  closePopup();
  const back = document.createElement("div"); back.className = "modalBack";
  const card = document.createElement("div"); card.className = "modalCard";
  card.setAttribute("role", "dialog"); card.setAttribute("aria-modal", "true");
  const h = document.createElement("h3");
  h.textContent = title;
  card.setAttribute("aria-label", h.textContent);
  card.appendChild(h);
  for (const part of Array.isArray(body) ? body : [body]) {
    if (part == null) continue;
    if (typeof part !== "string") { card.appendChild(part); continue; }
    const note = document.createElement("p"); note.className = "modalNote";
    note.textContent = part;
    card.appendChild(note);
  }
  const btns = document.createElement("div"); btns.className = "modalBtns";
  const cancel = document.createElement("button"); cancel.type = "button";
  cancel.textContent = "Cancel";
  const ok = document.createElement("button"); ok.type = "button";
  ok.className = "primary"; ok.textContent = confirmLabel;
  btns.append(cancel, ok);
  card.appendChild(btns); back.appendChild(card);
  document.body.appendChild(back);
  const close = () => {
    back.remove(); removeEventListener("keydown", onKey, true);
    returnFocus?.focus({ preventScroll: true });
  };
  const onKey = e => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
  };
  addEventListener("keydown", onKey, true);
  back.addEventListener("pointerdown", e => { if (e.target === back) close(); });
  cancel.addEventListener("click", close);
  ok.addEventListener("click", () => { if (onConfirm) onConfirm(close); else close(); });
  cancel.focus(); // safe default
}
function openCleanupConfirm() {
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
      lastSnapAt = 0; // cleanup is exactly one undo step, never coalesced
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
function openLibraryPopup(anchor) {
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
      lastSnapAt = 0; // whole multi-add is one undo step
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
function clearDropMarks() {
  document.querySelectorAll(".dropTarget,.dropBefore,.dropAfter")
    .forEach(el => el.classList.remove("dropTarget", "dropBefore", "dropAfter"));
}
/* Live sortable placeholder, shared by pin blocks, badges and sets:
   the source hides, a dashed slot of the same size occupies the exact
   landing position and neighbours shift around it. Insertion uses
   the pre-drag slot grid (see movePlaceholder) — never
   elementFromPoint at release, which disagreed with the marks shown
   during the drag. */
function makeDropPlaceholder(label, badge) {
  const ph = document.createElement("span");
  ph.className = "dropPlaceholder" + (badge ? " badgePh" : "");
  ph.textContent = label;
  return ph;
}
function movePlaceholder(ph, parent, items, x, y, endAnchor) {
  // Native-math sensitivity (2026-12-22 root cause): insertion is
  // computed against the PRE-DRAG slot grid, captured before the
  // placeholder enters a container, never against neighbours the
  // placeholder has already shifted. Same-row thresholds are the
  // midpoints between original slots, so one swap takes half a pitch
  // (42px for 80px blocks, 15px for badges) — the old live-centre
  // math needed a full 84px pitch and showed no feedback meanwhile.
  // Entering a different row/container uses item centres (native
  // half-chip: left half = before, right half = after), still on
  // captured centres so it cannot oscillate as neighbours shift.
  if (!ph._dragSource) {
    const r = ph.getBoundingClientRect();
    ph._dragSource = { parent: ph.parentNode,
      cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
  }
  if (ph._grid?.parent !== parent) {
    const rows = [];
    for (const el of items) {
      const r = el.getBoundingClientRect();
      const row = rows.find(q => Math.abs(q.top - r.top) < 4);
      const item = { el, cx: r.left + r.width / 2, w: r.width };
      if (row) row.items.push(item);
      else rows.push({ top: r.top, cy: r.top + r.height / 2, items: [item] });
    }
    ph._grid = { parent, rows };
  }
  const rows = ph._grid.rows;
  let before = null;
  if (rows.length) {
    let ri = 0, best = 1e9;
    rows.forEach((row, i) => {
      const d = Math.abs(y - row.cy);
      if (d < best) { best = d; ri = i; }
    });
    const src = ph._dragSource;
    const sameRow = parent === src.parent &&
      Math.abs(rows[ri].cy - src.cy) < 4;
    const hit = rows[ri].items.find(q => {
      const half = q.w / 2 + 2; // half pitch (block + 4px gap)
      const threshold = !sameRow ? q.cx
        : q.cx + (q.cx < src.cx ? half : -half);
      return x < threshold;
    });
    before = hit ? hit.el : (rows[ri + 1]?.items[0]?.el || null);
  }
  if (before) {
    if (ph.parentNode !== parent || ph.nextSibling !== before)
      parent.insertBefore(ph, before);
  } else {
    const anchor = endAnchor?.parentNode === parent ? endAnchor : null;
    if (ph.parentNode !== parent || ph.nextSibling !== anchor)
      parent.insertBefore(ph, anchor);
  }
}
function placeholderCovered(ph, ghostRect) {
  if (!ghostRect) return;
  const r = ph.getBoundingClientRect();
  const overlap =
    Math.max(0, Math.min(r.right, ghostRect.right) - Math.max(r.left, ghostRect.left)) *
    Math.max(0, Math.min(r.bottom, ghostRect.bottom) - Math.max(r.top, ghostRect.top));
  // Ghost mostly over its slot: hide the dashed outline so it cannot
  // peek out behind the chip and look like a stray dashed box.
  ph.classList.toggle("covered", overlap > 0.2 * r.width * r.height);
}
const LOCK_SVG = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;
function attachBlockInteraction(el, { badge = false, canRemove = true,
    locked = false, lockTip = "",
    edit, duplicate, remove, drop, dragOver, dragStart, dragCancel } = {}) {
  el.classList.add("blkInteract", badge ? "badgeEars" : "stripBlock");
  if (!canRemove && !locked) el.classList.add("noRemove");
  if (locked) el.classList.add("locked");
  for (const [cls, glyph] of [["dup", "⧉"], ["del", "×"]]) {
    const z = document.createElement("span");
    z.className = "blkZone " + cls;
    // In-use set: plain white lock outline (no emoji, no colour)
    // instead of x; the zone explains itself via the custom tooltip.
    if (cls === "del" && locked) { z.innerHTML = LOCK_SVG; z.dataset.tip = lockTip; }
    else z.textContent = glyph;
    z.setAttribute("aria-hidden", "true");
    el.appendChild(z);
  }
  const zoneOf = e => {
    const zoneEl = e.target.closest?.(".blkZone");
    if (badge) return zoneEl ? (zoneEl.classList.contains("dup") ? "dup" : "del") : "center";
    const r = el.getBoundingClientRect(), x = e.clientX - r.left;
    if (x < 18) return "dup";
    if (x > r.width - 18) return locked ? "lock" : canRemove ? "del" : "center";
    return "center";
  };
  let press = null;
  const cleanup = () => {
    if (press?.onBlur) removeEventListener("blur", press.onBlur);
    if (press?.onKey) removeEventListener("keydown", press.onKey, true);
    press?.ghost?.remove();
    el.classList.remove("dragSource", "dragHidden");
    document.body.classList.remove("blockDragging");
    clearDropMarks();
    press = null;
  };
  el.addEventListener("pointerdown", e => {
    if (e.button !== 0 || press) return;
    const r = el.getBoundingClientRect();
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, zone: zoneOf(e),
      dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height,
      active: false, ghost: null, cancelled: false, onBlur: null, onKey: null };
    // Window blur mid-drag can strand the ghost/placeholder if the
    // release happens outside the browser: cancel like Esc.
    press.onBlur = () => {
      if (!press) return;
      const wasActive = press.active;
      press.cancelled = true; cleanup();
      if (wasActive) dragCancel?.();
    };
    addEventListener("blur", press.onBlur);
    // Esc must cancel even when focus is not on the dragged block
    // (pointer capture does not guarantee keyboard focus).
    press.onKey = ev => {
      if (ev.key !== "Escape" || !press?.active) return;
      press.cancelled = true; cleanup(); dragCancel?.();
      ev.preventDefault(); ev.stopPropagation();
    };
    addEventListener("keydown", press.onKey, true);
    try { el.setPointerCapture(e.pointerId); } catch {}
    el.focus?.({ preventScroll: true });
    e.preventDefault(); // no text selection / native drag; click handled on release
  });
  el.addEventListener("pointermove", e => {
    if (!press || e.pointerId !== press.id || press.cancelled) return;
    if (!press.active) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 4) return;
      press.active = true;
      closePopup();
      document.querySelectorAll(".blkGhost").forEach(g => g.remove());
      // Capture look before dragStart hides the source: ghost lives on
      // <body>, outside the scoped chip CSS (badge circle, spacer and
      // comment colours would otherwise be lost).
      const cs = getComputedStyle(el);
      const look = { borderRadius: cs.borderRadius, background: cs.backgroundColor,
        color: cs.color, border: cs.border, font: cs.font };
      dragStart?.();
      const ghost = el.cloneNode(true);
      ghost.classList.add("blkGhost");
      ghost.classList.remove("sel", "dragHidden", "dragSource");
      ghost.removeAttribute("id");
      Object.assign(ghost.style, look);
      ghost.style.width = press.w + "px"; ghost.style.height = press.h + "px";
      document.body.appendChild(ghost);
      press.ghost = ghost;
      el.classList.add("dragSource");
      document.body.classList.add("blockDragging");
    }
    press.ghost.style.left = (e.clientX - press.dx) + "px";
    press.ghost.style.top = (e.clientY - press.dy) + "px";
    // Insertion follows the GHOST centre, not the pointer: grabbing a
    // block near its left edge otherwise lets the ghost cover the next
    // chip while the pointer is still left of its centre, so the
    // placeholder never moves and the drop returns to the original.
    press.gx = e.clientX - press.dx + press.w / 2;
    press.gy = e.clientY - press.dy + press.h / 2;
    // Panel edge auto-scroll (native HTML5 drag had it; pointer drag
    // lost it, so off-screen pin rows were unreachable).
    { const panel = $("panel"), pr = panel?.getBoundingClientRect();
      if (pr && e.clientX >= pr.left && e.clientX <= pr.right) {
        if (e.clientY < pr.top + 48) panel.scrollTop -= 14;
        else if (e.clientY > pr.bottom - 48) panel.scrollTop += 14;
      } }
    dragOver?.(press.gx, press.gy, press.ghost.getBoundingClientRect());
  });
  const finish = (e, cancelled) => {
    if (!press || e.pointerId !== press.id) return;
    const was = press;
    cleanup();
    if (cancelled || was.cancelled) { if (was.active) dragCancel?.(); return; }
    if (!was.active) {
      if (was.zone === "dup") duplicate?.();
      else if (was.zone === "del" && !locked) remove?.();
      else if (was.zone === "lock") { /* in use: plain lock, no remove */ }
      else edit?.();
    } else drop?.(was.gx ?? e.clientX, was.gy ?? e.clientY);
  };
  el.addEventListener("pointerup", e => finish(e, false));
  el.addEventListener("pointercancel", e => finish(e, true));
  el.addEventListener("lostpointercapture", e => {
    if (press?.active) finish(e, true);
  });
  el.addEventListener("keydown", e => {
    if (e.key === "Escape" && press?.active) {
      press.cancelled = true; cleanup(); dragCancel?.();
      e.preventDefault(); e.stopPropagation();
    } else if (e.key === "Enter") {
      e.preventDefault(); e.stopPropagation(); edit?.();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
      e.preventDefault(); e.stopPropagation(); duplicate?.();
    } else if (e.key === "Delete" && (canRemove || locked)) {
      e.preventDefault(); e.stopPropagation();
      if (!locked) remove?.();
    }
  });
  // Pointer clicks are handled on pointerup above; only keyboard
  // activation (detail 0, e.g. Space on a <button> set block) edits here.
  el.addEventListener("click", e => { if (e.detail === 0) edit?.(); });
}
function chipLabel(text) {
  const t = document.createElement("span");
  t.className = "chipLabel"; t.textContent = text;
  return t;
}

function buildSets() {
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
let popupEl = null;
function closePopup() {
  if (!popupEl) return;
  const el = popupEl; popupEl = null;
  el._cleanups?.forEach(fn => fn()); el.remove();
  el._onClose?.();
}
document.addEventListener("pointerdown", e => {
  if (popupEl && !popupEl.contains(e.target)) {
    // A menu's own anchor toggles it: leave the popup for the
    // anchor's click handler instead of closing it here.
    if (popupEl._isAnchorTarget?.(e.target)) return;
    // Keep typed text: a block popup with text commits on outside
    // click instead of discarding it (Esc still cancels).
    if (popupEl._outsideCommit?.()) return;
    closePopup();
  }
}, true);
/* showPopup(anchor, build, opts): the one popup shell. opts (menus,
   bundle 4): cls extra class(es); menuKey identifies an open menu
   for toggle checks; align "left"/"right" instead of centred;
   gap overrides the shell's 8px anchor gap (a menu whose old
   hand-rolled geometry used a different gap keeps it exactly);
   liveAnchor keeps the real element as anchor (menus reposition /
   close on scroll, opts.scroll "move"|"close"); prep(pop) runs at
   every positionPopup (menu width / max-height); focus(pop)
   overrides the default first-input focus; onClose() runs after
   removal (aria-expanded reset); globalEsc closes on any Esc;
   isAnchorTarget(target) marks the anchor for toggle clicks. */
function showPopup(anchor, build, opts = {}) {
  closePopup();
  popupEl = document.createElement("div"); popupEl.className = "blockPopup";
  if (opts.cls) popupEl.classList.add(...opts.cls.split(" "));
  popupEl._menuKey = opts.menuKey || null;
  popupEl._isAnchorTarget = opts.isAnchorTarget || null;
  popupEl._prep = opts.prep || null;
  popupEl._align = opts.align || null;
  popupEl._gap = opts.gap ?? null;
  popupEl._onClose = opts.onClose || null;
  popupEl._cleanups = [];
  if (opts.globalEsc) {
    const onKey = e => { if (e.key === "Escape") closePopup(); };
    document.addEventListener("keydown", onKey);
    popupEl._cleanups.push(() => document.removeEventListener("keydown", onKey));
  }
  if (opts.scroll) {
    const onScroll = e => {
      if (e.target === popupEl) return; // the menu's own scrolling
      if (opts.scroll === "close") closePopup(); else positionPopup();
    };
    document.addEventListener("scroll", onScroll, true);
    popupEl._cleanups.push(() =>
      document.removeEventListener("scroll", onScroll, true));
  }
  document.body.appendChild(popupEl);
  const rect = anchor?.getBoundingClientRect?.();
  popupEl._anchor = opts.liveAnchor ? anchor
    : rect ? { getBoundingClientRect: () => rect } : anchor;
  build(popupEl);
  positionPopup(); requestAnimationFrame(positionPopup);
  if (opts.focus) opts.focus(popupEl);
  else {
    popupEl.querySelector("input")?.focus();
    popupEl.querySelector("input")?.select();
  }
}
function positionPopup() {
  if (!popupEl?._anchor || popupEl._anchor.isConnected === false) return;
  popupEl._prep?.(popupEl);
  // Menus (any popup with a menuKey) never exceed the viewport: cap
  // width/height to the viewport minus the shell's 8px margins and
  // scroll internally when capped. A prep-set max-height (theme)
  // smaller than the cap is kept. Non-menu popups are untouched, and
  // on a desktop viewport the caps are larger than every menu, so
  // desktop geometry is unchanged.
  if (popupEl._menuKey) {
    const capH = innerHeight - 16, curH = parseFloat(popupEl.style.maxHeight);
    popupEl.style.maxHeight =
      (Number.isFinite(curH) ? Math.min(curH, capH) : capH) + "px";
    popupEl.style.maxWidth = (innerWidth - 16) + "px";
    popupEl.style.overflowY = "auto";
  }
  const r = popupEl._anchor.getBoundingClientRect();
  // Narrow screens (<= 600px, the phone layout breakpoint): the
  // popup centres STRICTLY on the visual viewport — both axes —
  // instead of anchoring to its trigger (an anchored popup hugs an
  // edge, and any visual-viewport shift on a phone — iOS focus
  // zoom, pinch — cuts its far side). The box is first capped to
  // the visual viewport minus the shell's 8px margins; a popup
  // taller than that ends up top-anchored at the margin by the
  // centring math itself and scrolls internally. Above 600px the
  // anchored placement below is byte-for-byte the old behaviour.
  const vv = window.visualViewport;
  const vw = vv?.width ?? innerWidth, vh = vv?.height ?? innerHeight;
  if (vw <= 600) {
    const capH = vh - 16, curH = parseFloat(popupEl.style.maxHeight);
    popupEl.style.maxHeight =
      (Number.isFinite(curH) ? Math.min(curH, capH) : capH) + "px";
    popupEl.style.maxWidth = (vw - 16) + "px";
    popupEl.style.overflowY = "auto";
    const w = popupEl.offsetWidth, h = popupEl.offsetHeight;
    const vx = vv?.offsetLeft ?? 0, vy = vv?.offsetTop ?? 0;
    popupEl.style.left = (vx + Math.max(8, (vw - w) / 2)) + "px";
    popupEl.style.top = (vy + Math.max(8, (vh - h) / 2)) + "px";
    return;
  }
  const w = popupEl.offsetWidth, h = popupEl.offsetHeight;
  // centred on the clicked block (menus align an edge instead),
  // clamped into the viewport
  const rawLeft = popupEl._align === "left" ? r.left
    : popupEl._align === "right" ? r.right - w
    : r.left + r.width / 2 - w / 2;
  popupEl.style.left = Math.max(8, Math.min(
    rawLeft, innerWidth - w - 8)) + "px";
  const gap = popupEl._gap ?? 8;
  const below = r.bottom + gap;
  const chosenTop = below + h <= innerHeight - 8 ? below
    : Math.max(8, r.top - h - gap);
  // Final clamp: top stays inside [8, innerHeight - h - 8] whenever
  // the popup fits the viewport height at all (identical to the old
  // below/above results in that case); a taller popup pins to 8.
  popupEl.style.top = Math.max(8, Math.min(
    chosenTop, innerHeight - h - 8)) + "px";
}
addEventListener("resize", positionPopup);
// One popup for every block type. Default: function. Badge and comment
// are the same popup with different options.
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
        selectedSet = Math.max(0, state.sets.findIndex(s => s.name === cat));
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
function sortRow(row) {
  // badges (and badge spacers) only at the beginning, comment only at the end
  const sorted = [...row.filter(b => b.badge || b.badgeSpacer),
                  ...row.filter(b => !b.badge && !b.badgeSpacer && !b.comment),
                  ...row.filter(b => b.comment)];
  row.length = 0; row.push(...sorted);
}
function moveBlock(fromPin, fromRi, fromCi, toPin, toRi, toCi) {
  const fromRow = fromPin.rows[fromRi], row = toPin.rows[toRi];
  if (!fromRow?.[fromCi] || !row) return;
  const [moved] = fromRow.splice(fromCi, 1);
  let at = Math.min(toCi, row.length);
  if (fromRow === row && fromCi < at) at--;
  row.splice(at, 0, moved);
  sortRow(row);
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
function sortGroupsFixed(groups) {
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
  const once = pins => pins.filter(p => p && !seen.has(p) && seen.add(p));
  const withExtra = groups => {
    const extra = numbered.filter(p => !seen.has(p));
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
    const groups = sortGroupsFixed([{ name: "Top", key: "T", pins: once(bands.top) },
                    { name: "Left", key: "L", pins: once(bands.left) },
                    { name: "Right", key: "R", pins: once(bands.right) },
                    { name: "Bottom", key: "B", pins: once(bands.bottom) }]
      .filter(g => g.pins.length || (assignmentEditable() &&
        sel.has(SIDE_KEYS.find(k => keyOf[k] === g.key)))));
    return withExtra(groups);
  }
  const sides = editorSides(state);
  if (!sides) return [{ name: null, key: "X", pins: numbered }];
  const groups = sortGroupsFixed([{ name: "Left", key: "L", pins: once(sides.left) },
                  { name: "Right", key: "R", pins: once(sides.right) }]);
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
// Per-side editor direction (2026-12-24 side-order bundle,
// Mingjie's rule): EVERY side group's list reads ASCENDING by
// default; the user can flip any one side to descending with the
// arrow toggle on its group header. The picks live in
// state.sideDir ({ side: "desc" } — flipped sides only),
// persisted per part in JSON + codec slot 26 — deliberately NOT
// slot 16 sideOrder, which is the chart side order written by
// row drags and read by the renderer. This replaces the retired
// rightOrder control (2026-12-23 Item A: a Natural/Reverse
// segment on the Right header, with package-derived defaults);
// legacy picks and links migrate in format.js/codec.js, and the
// trend formula below is the same one the old control used, so a
// migrated state shows the identical list. pinGroups() above
// stays in CHART order and remains the internal model for
// gaps/drag commits; displayGroups() is the one place a side's
// list is flipped for display: the chart pins are flipped
// exactly when their numeric trend disagrees with the desired
// reading direction, so a monotonic side reads ascending (or
// descending, when flipped) and a user-dragged (non-monotonic)
// chart order is shown either as-is or flipped whole.
// Re-sorting the view never rewrites state.pins, state.sideOrder
// or the chart — sideDir never reaches the renderer.
const SIDE_OF_KEY = { T: "top", L: "left", R: "right", B: "bottom" };
const sideFlipped = key => state.sideDir?.[SIDE_OF_KEY[key]] === "desc";
function sideDisplayFlipped(chartPins, key) {
  if (!SIDE_OF_KEY[key] || !chartPins || chartPins.length < 2) return false;
  const ascTrend = chartPins[0].n < chartPins[chartPins.length - 1].n;
  return ascTrend === sideFlipped(key);
}
// Pin list order (2026-12-23, Mingjie's 2-mode ruling): ONE toggle
// button in the Pins header switches between TWO orders. "lr"
// (default) is the grouped band view exactly as drawn today — each
// side's band sequence read top to down (a quad part's Left reads
// 22–28 then 1–7; a DIP's right side stays mirrored), with the
// per-side direction picks (state.sideDir) applying in this mode only.
// "number" is ONE ungrouped list, pins ascending 1→N top to down.
// The mode is a viewer preference (localStorage pinSort, the same
// pattern as openSection / panelW): never part of the part's state,
// the JSON or a share link, and the chart never changes. In Number
// mode every grip renders inert — a sort is not a sequence, so
// dragging cannot rewrite the band order from the numeric view.
let pinSort = "lr";
try { if (localStorage.getItem("pinSort") === "number") pinSort = "number"; } catch {}
const pinSortSorted = () => pinSort === "number";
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
  const saved = JSON.parse(localStorage.getItem("pinFoldedSides") || "[]");
  if (Array.isArray(saved))
    foldedSides = new Set(saved.filter(k => ["L", "B", "R", "T"].includes(k)));
} catch {}
const sideFolded = key => foldedSides.has(key);
function setSideFolded(key, folded) {
  if (folded) foldedSides.add(key); else foldedSides.delete(key);
  try { localStorage.setItem("pinFoldedSides", JSON.stringify([...foldedSides])); } catch {}
}
function displayGroups() {
  if (pinSortSorted()) {
    const all = pinGroups().flatMap(g => g.pins);
    return [{ name: null, key: "N", pins: all.sort((a, b) => a.n - b.n) }];
  }
  return pinGroups().map(g => !sideDisplayFlipped(g.pins, g.key)
    ? g : { ...g, pins: [...g.pins].reverse() });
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
    const next = g.pins[i + 1];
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
  const seqs = {};
  for (const [key, name] of [["T", "top"], ["L", "left"], ["R", "right"], ["B", "bottom"]]) {
    let items = itemsOf(key);
    if (sideDisplayFlipped(groups.find(g => g.key === key)?.pins, key))
      items = [...items].reverse();
    const pkg = pkgOf(state);
    const builtInOf = p => pkg?.pkgGap?.[p.n] || 0;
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
  const same = dflt && ["top", "left", "right", "bottom"].every(k =>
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
  let L = itemsOf("L"), R = itemsOf("R");
  if (!L.length && !R.length) return;
  // The DOM is in DISPLAY order (displayGroups): when a side's
  // list is flipped for display, the drop positions were measured
  // in displayed order, so flip that side's item sequence back to
  // chart order before the chart-order commit below runs — one
  // translation at the boundary, the rest of the commit (gaps,
  // sideOrder, state.pins split) is unchanged and unified.
  if (sideDisplayFlipped(pinGroups().find(g => g.key === "L")?.pins, "L"))
    L = [...L].reverse();
  if (sideDisplayFlipped(pinGroups().find(g => g.key === "R")?.pins, "R"))
    R = [...R].reverse();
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
  const applyGaps = (items, key) => {
    const pkg = pkgOf(state);
    const builtInOf = p => pkg?.pkgGap?.[p.n] || 0;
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
  applyGaps(L, "L"); applyGaps(R, "R");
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
    const bundle = dragBundleFor(drag, cardGrp);
    if (bundle.includes(card)) return;
    moveDragBundle(drag, bundle, cardGrp, after ? card.nextSibling : card);
  });
}
// The drag bundle for a pin card: the card plus its gap cards —
// a pin's gap cards travel WITH it (Item B, 2026-12-23): the gap
// sequence is stored on the pin, so the bundle is the pin card
// plus its adjacent gap cards — before it in chart order, after
// it in a flipped right display (the whole right sequence is
// reversed there, gaps included). Moving only the pin card left
// its gap behind, and commitRowDrag then landed that gap on the
// next pin of the side the pin had left. The bundle adopts the
// drop group together, gaps included, so the DOM commit sees the
// gap in the pin's new side, directly at its pin. (Gap cards
// themselves still drag alone, within their side.) Bundle order
// follows the DESTINATION display convention: gaps sit before
// their pin in chart order, but a flipped right display reverses
// the whole sequence, gaps included — there they sit after the
// pin, in reverse entry order. Inserting the bundle in source
// order into a flipped destination (or vice versa) would flip it
// once too few times, and the commit's flip-back would land the
// gap on the pin AFTER the dragged one instead of on it.
function dragBundleFor(drag, destGrp) {
  let bundle = [drag];
  if (!drag.classList.contains("gapCard")) {
    const gaps = [];
    let s = drag.previousElementSibling;
    while (s && s.classList.contains("gapCard") &&
           s.dataset.gapFor === drag.dataset.n) {
      gaps.push(s); s = s.previousElementSibling; }
    s = drag.nextElementSibling;
    while (s && s.classList.contains("gapCard") &&
           s.dataset.gapFor === drag.dataset.n) {
      gaps.push(s); s = s.nextElementSibling; }
    gaps.sort((a, b) => (+a.dataset.gapIdx || 0) - (+b.dataset.gapIdx || 0));
    const destFlipped = sideDisplayFlipped(
      pinGroups().find(g => g.key === destGrp)?.pins, destGrp);
    bundle = destFlipped ? [drag, ...gaps.reverse()] : [...gaps, drag];
  }
  return bundle;
}
// Move a drag bundle before refEl (null = the end of the list),
// adopting destGrp as the group of every element in it.
function moveDragBundle(drag, bundle, destGrp, refEl) {
  if (drag.dataset.group !== destGrp)
    for (const el of bundle) el.dataset.group = destGrp;
  // The fold class follows the destination group: a bundle
  // landing in a folded group hides with it (the folded-header
  // drop), and one moved back out reappears.
  for (const el of bundle)
    el.classList.toggle("pinFoldedRow", sideFolded(destGrp));
  const parent = (refEl || drag).parentNode;
  for (const el of bundle)
    refEl ? parent.insertBefore(el, refEl) : parent.appendChild(el);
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
function buildPins() {
  pruneEmptyPin0(); // empty Pin 0 + EP off: row hidden/pruned
  const wrap = $("pinBuilder"); wrap.innerHTML = "";
  // Number order (pinSort): every grip in the list is hidden by
  // one CSS rule keyed off this class — a sort is not a sequence,
  // so the inert greyed grips are pure noise there. Sides mode
  // removes the class and grips render exactly as before.
  wrap.classList.toggle("pinsNumber", pinSortSorted());
  // Custom display numbers: duplicates allowed but flagged (hint
  // below the list), never blocked — multi-connector boards repeat.
  const dispOf = p => p.num != null ? p.num : String(p.n);
  const labelCounts = {};
  for (const p of state.pins) { const l = dispOf(p);
    if (l !== "") labelCounts[l] = (labelCounts[l] || 0) + 1; }
  const dupLabels = new Set(Object.keys(labelCounts).filter(l => labelCounts[l] > 1));
  const gapRowEl = (pin, key, idx, val) => {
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
      grip.dataset.tip = "Drag to move this gap within its side";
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
      grip.dataset.tip = "Drag to move this gap within its side";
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
  // Per group, items are built in CHART order first (one gap item
  // per gap-sequence entry, directly before its pin; the trailing
  // gap last), then a group's item sequence is flipped whole when
  // its display is flipped (sideDisplayFlipped) — gap cards travel
  // with their pins (a gap stays adjacent to its pin, on the chart
  // side of it in displayed sequence) and the trailing gap lands at
  // the displayed start of a flipped group, which is its chart
  // end. One unified row/gap path for both orders.
  // Number order (pinSort): the groups merge into ONE list sorted
  // ascending by pin number — no side headers; per-side trailing
  // gaps trail the merged list (Left's, then Right's), still
  // editable. L/R order iterates pinGroups() exactly as before.
  const viewGroups = pinSortSorted()
    ? [{ name: null, key: "N",
         pins: pinGroups().flatMap(g => g.pins).sort((a, b) => a.n - b.n) }]
    : pinGroups();
  for (const g of viewGroups) {
    const folded = !!g.name && sideFolded(g.key);
    if (g.name) orderedItems.push({ hdr: g.name, key: g.key, pins: g.pins, folded });
    const items = [];
    for (const pin of g.pins) {
      if (pin.n !== 0)
        gapSeqOf(pin).forEach((gv, gi) => {
          if (gv.rows || gv.mm) items.push({ gap: pin, key: g.key, idx: gi, val: gv });
        });
      items.push({ pin, key: g.key });
    }
    if (g.key === "N") {
      if (gapEndOf("L")) items.push({ trail: "L" });
      if (gapEndOf("R")) items.push({ trail: "R" });
    } else if ((g.key === "L" || g.key === "R") && gapEndOf(g.key))
      items.push({ trail: g.key });
    if (sideDisplayFlipped(g.pins, g.key)) items.reverse();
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
  // bundle move as a card dragover); on dragend the band commit
  // writes the assignment. Gap cards never land here (a gap
  // belongs to its side's sequence, and this side has none).
  const groupZoneEl = key => {
    const z = document.createElement("div");
    z.className = "pinGroupEmpty"; z.dataset.group = key;
    z.textContent = "No pins on this side — drop a pin here, or + to add one";
    z.addEventListener("dragover", e => {
      const drag = wrap.querySelector(".pinCard.dragging");
      if (!drag || drag.classList.contains("gapCard")) return;
      if (drag.dataset.group === key) return;
      e.preventDefault();
      moveDragBundle(drag, dragBundleFor(drag, key), key, z);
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
      h.className = "pinSideHdr" + (item.folded ? " folded" : "");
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
      if (item.pins && item.pins.length >= 2) {
        // Per-side direction toggle: the arrow points the way
        // the displayed list's numbers run along that side on
        // the chart (the list travels toward the side's axis end
        // — bottom for Left/Right, right for Top/Bottom — unless
        // the display is flipped, when it runs the other way);
        // on a quad the four arrows trace the numbering around
        // the part (Bottom →, Right ↑, Top ←, Left ↓). The text
        // beside it shows the side's actual direction as the
        // first -> last pin labels of the displayed order.
        // Clicking flips THIS side only (state.sideDir) and
        // rebuilds the list — pin data and the chart are
        // untouched (render is byte-identical). A group with
        // fewer than 2 pins has no direction to show: name only.
        const flippedNow = sideDisplayFlipped(item.pins, item.key);
        const shown = flippedNow ? [...item.pins].reverse() : item.pins;
        const range = `${dispOf(shown[0])} → ${dispOf(shown[shown.length - 1])}`;
        const vertical = item.key === "L" || item.key === "R";
        const deg = vertical ? (flippedNow ? 180 : 0) : (flippedNow ? 90 : 270);
        const btn = document.createElement("button"); btn.type = "button";
        btn.className = "pinDirBtn" + (sideFlipped(item.key) ? " on" : "");
        btn.setAttribute("aria-pressed", String(sideFlipped(item.key)));
        btn.setAttribute("aria-label",
          `${item.hdr} pins read ${range} — tap to reverse this side only`);
        btn.dataset.tip =
          `${item.hdr} pins read ${range} — tap to reverse this side only`;
        btn.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g transform="rotate(${deg} 12 12)"><path d="M12 4v14"/><path d="m6 13 6 6 6-6"/></g></svg>`;
        btn.addEventListener("click", () => {
          const sd = { ...(state.sideDir || {}) };
          const side = SIDE_OF_KEY[item.key];
          if (sd[side] === "desc") delete sd[side]; else sd[side] = "desc";
          if (Object.keys(sd).length) state.sideDir = sd;
          else delete state.sideDir;
          buildPins(); render();
        });
        h.appendChild(btn);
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
        // appended: the bundle moves to the end of the group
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
          moveDragBundle(drag, dragBundleFor(drag, item.key), item.key, ref);
        });
      }
      wrap.appendChild(h); continue;
    }
    if (item.trail) {
      const t = gapTrailEl(item.trail);
      if (item.folded) t.classList.add("pinFoldedRow");
      wrap.appendChild(t); continue;
    }
    if (item.gap) {
      const gr = gapRowEl(item.gap, item.key, item.idx, item.val);
      if (item.folded) gr.classList.add("pinFoldedRow");
      wrap.appendChild(gr); continue;
    }
    const pin = item.pin;
    const card = document.createElement("div"); card.className = "pinCard"; card.dataset.n = pin.n;
    card.dataset.group = item.key;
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
    const numInp = document.createElement("input");
    numInp.className = "pinNumInput" +
      (dispOf(pin) !== "" && dupLabels.has(dispOf(pin)) ? " dup" : "");
    numInp.value = dispOf(pin); numInp.maxLength = 3;
    numInp.setAttribute("aria-label", `Pin ${pin.n} display number`);
    numInp.dataset.tip = "Pin number — click to customise (text allowed, ≤3 chars, empty = unnumbered)";
    numInp.addEventListener("change", () => {
      const v = numInp.value.trim();
      if (v === "") pin.num = "";
      else if (v === String(pin.n)) delete pin.num;
      else pin.num = v;
      buildPins(); render();
    });
    num.appendChild(numInp);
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
      grip.dataset.tip = "Drag to reorder, or move to the other side";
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
        x.addEventListener("click", ev => { ev.stopPropagation();
          row.push(...pin.rows[ri + 1]); pin.rows.splice(ri + 1, 1); buildPins(); render(); });
        nl.appendChild(x); funcWrap.appendChild(nl);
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
  if (dupLabels.size) {
    const hint = document.createElement("div"); hint.className = "dupHint";
    hint.textContent = `Duplicate pin number(s): ${[...dupLabels].join(", ")} — allowed, check it is intended.`;
    wrap.appendChild(hint);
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
function buildEditor() {
  $("part").value = state.part;
  $("subtitle").value = state.subtitle || "";
  // Package taxonomy (2026-12-23): classify the loaded state into
  // a branch — IMG custom -> Image; HDR custom -> Connector (Kind
  // from the saved header kind); anything else -> ICs with the
  // preset's family (a Custom keeps the family its shape came
  // from: the QFP shape serves both QFP families, filed under
  // LQFP — the shape, not the family, drives its geometry).
  if (state.pkg === "Custom" && state.pkgCustom?.type === "IMG") pkgBranch = "image";
  else if (state.pkg === "Custom" && state.pkgCustom?.type === "HDR") {
    pkgBranch = "connector";
    connKind = state.pkgCustom.header?.kind === "socket" ? "socket" : "header";
  } else {
    pkgBranch = "ics";
    pkgFamily = state.pkg !== "Custom" ? pkgById(state.pkg).type
      : ({ SOIC: "SOIC", DIP: "DIP", QFN: "QFN", SOT: "SOT", QFP: "LQFP" })[state.pkgCustom?.type] || "SOIC";
  }
  $("pkgType").value = pkgBranch;
  fillMidSel();
  fillPkgVariants(state.pkgCustom?.header
    ? `HDR-${state.pkgCustom.header.rows}x${state.pkgCustom.header.positions}` : state.pkg);
  if (state.pkgCustom?.header)
    hdrCustomMode = !HDR_VARIANT_KEYS.includes(
      `${state.pkgCustom.header.rows}x${state.pkgCustom.header.positions}`);
  $("marking").value = [...(state.marking || []), ...(state.logo ? [state.logo] : [])].join("\n");
  growMarking();
  $("silkRotate").setAttribute("aria-label", `Rotate marking text (${state.style?.silkRot ?? 90}°)`);
  $("silkRotate").querySelector("svg").style.transform = `rotate(${state.style?.silkRot ?? 90}deg)`;
  $("spec").value = state.spec || "";
  syncEpControls();
  $("noRemapView").setAttribute("aria-pressed", String(view === "full"));
  $("noRemapView").classList.toggle("on", view === "full");
  syncColorZones();
  syncLayoutChart();
  document.querySelectorAll("[data-lpos]").forEach(b =>
    b.classList.toggle("on", b.dataset.lpos === (state.style?.legendPos || "centre")));
  growSpec(); buildFontRows(); syncThemePicker();
  $("chipW").value = state.style?.chipW || 150;
  { const sp = { ...DEFAULT_SPACING, ...(state.style?.spacing || {}) };
    document.querySelectorAll("[data-sp]").forEach(x => x.value = sp[x.dataset.sp]);
    $("spMirror").textContent = sp.side;
    /* footW number/slider filled by render() from computed geometry */ }
  $("chipH").value = state.style?.chipH || 50;
  syncCustomPkg(); syncHeaderCfg(); syncImageCfg();
  buildSets(); buildPins(); render();
}
function load(newState) {
  history = []; historyIdx = -1; lastSnapAt = 0;
  state = canonicalizeState(structuredClone(newState));
  prevPkg = state.pkg;
  view = state.view || "full";
  selectedSet = 0; caret = null;
  query = ""; $("query").value = "";
  $("noRemapView").setAttribute("aria-pressed", String(view === "full"));
  $("noRemapView").classList.toggle("on", view === "full");
  startupResolved = true;
  buildEditor();
  backfillImageDims();
}
// Files written before image iw/ih existed carry no natural size;
// the Image-area Fit (height-driven) needs the aspect, so measure
// the bytes once on load and store them (render() persists them
// into the draft). SVG bytes resolve synchronously from viewBox.
function backfillImageDims() {
  const im = state.image;
  if (!im?.data || (im.iw > 0 && im.ih > 0)) return;
  if (im.data.startsWith("data:image/svg+xml")) {
    try { Object.assign(im, svgNaturalDims(
      decodeURIComponent(im.data.slice(im.data.indexOf(",") + 1)))); } catch {}
    if (im.iw > 0 && im.ih > 0) render();
    return;
  }
  const probe = new Image();
  probe.onload = () => {
    if (state.image?.data === im.data && probe.naturalWidth > 0) {
      state.image.iw = probe.naturalWidth;
      state.image.ih = probe.naturalHeight;
      render();
    }
  };
  probe.src = im.data;
}
function resizePins(count) {
  const gnd = state.pins.find(p => p.n === 0);
  let pins = state.pins.filter(p => p.n !== 0);
  while (pins.length < count) pins.push({ n: pins.length + 1, rows: [[]] });
  // Keep extra pins WITH content greyed out, in case the user
  // reverts to a bigger package; drop beyond-count pins with no
  // content — empty strays must not ghost the editor (the same
  // empty-pin rule canonicalizeState enforces on load/save).
  pins.forEach((p, i) => p.n = i + 1);
  pins = pins.filter(p => p.n <= count || pinHasContent(p));
  state.pins = gnd ? [...pins, gnd] : pins;
}
// CP_FAMILY (the Custom Auto derivation constants) is imported
// from data.js: it is derived there from the catalogue's reference
// part per type (duplication audit #11) — never restate it here.
const snapPins = (n, type) => ["QFN","QFP"].includes(type)
  ? Math.max(8, Math.round(n / 4) * 4) : Math.max(4, Math.round(n / 2) * 2);
function cpAutoValues() { // one-direction derivation, no reverse-solving
  const c = state.pkgCustom, f = CP_FAMILY[c.type || "SOIC"];
  const quad = ["QFN","QFP"].includes(c.type);
  const per = quad ? Math.ceil(c.pins / 4) : Math.ceil(c.pins / 2);
  const pitch = (c.auto || []).includes("pitch") ? f.pitch : c.pitch;
  const lead = (c.auto || []).includes("lead") ? f.lead : c.lead;
  const rowLen = (per - 1) * pitch + lead;
  const auto = { pitch: f.pitch, lead: f.lead, bodyW: f.bodyW, span: f.span,
    bodyL: Math.round((rowLen + 2 * f.margin) * 10) / 10 };
  if (quad) { auto.bodyL = auto.bodyW = Math.max(f.bodyW, auto.bodyL);
    auto.span = c.type === "QFP" ? auto.bodyW + 2 : auto.bodyW; }
  return { auto, rowLen };
}
function cpAuto() {
  const c = state.pkgCustom, { auto, rowLen } = cpAutoValues();
  c.auto = c.auto || ["bodyW","bodyL","span"];
  const isImg = c.type === "IMG";
  // Image type: only Pitch DERIVES. The other Auto keys fall back
  // to the family defaults (Length = the 70 mm board default, not
  // the row-length formula) — that is what Reset All to Auto
  // restores; typing in a field removes its key, as everywhere else.
  for (const k of c.auto) if (k in auto)
    c[k] = isImg && k === "bodyL" ? CP_FAMILY.IMG.bodyL : auto[k];
  $("cpWarn").textContent = !isImg && c.bodyL < rowLen
    ? `⚠ Body shorter than lead row (needs ≥ ${rowLen.toFixed(2)} mm)` : "";
  document.querySelectorAll("[data-auto-key]").forEach(b => {
    const k = b.dataset.autoKey, on = c.auto.includes(k);
    b.querySelector(".swTxt").textContent = on ? "Auto" : "Manual";
    syncCtl(b, { on, cls: null, aria: "checked",
      disabled: isImg && k !== "pitch",
      tip: on ? `${k} derived automatically — click for Manual`
        : `Auto would be ${auto[k]} mm — click to use Auto` });
  });
}
function syncCustomPkg() {
  const custom = state.pkg === "Custom";
  // Convert a stale pkgCustom shape BEFORE deciding which field group
  // shows: after leaving a Header custom, pkgCustom.type is still "HDR",
  // and computing isHdr from it hid the standard fields forever and
  // skipped this conversion (the early return below).
  if (custom && state.pkgCustom) {
    // DFN -> QFN shape, deliberately: DFN/WSON presets were typed
    // "QFN" until the 2026-12-23 family split, so a custom seeded
    // from one always took the QFN shape; CUSTOM_PKG_TYPES (the
    // codec vocabulary) has no DFN, so the shape stays QFN.
    const shape = ({DIP:"DIP",QFN:"QFN",DFN:"QFN",SOT:"SOT",LQFP:"QFP",TQFP:"QFP",Header:"HDR",Image:"IMG"})[engineType()] || "SOIC";
    if (state.pkgCustom.type !== shape) {
      state.pkgCustom.type = shape;
      const f = CP_FAMILY[shape];
      state.pkgCustom.pitch = f.pitch; state.pkgCustom.lead = f.lead;
      state.pkgCustom.auto = [...CUSTOM_AUTO_KEYS];
      if (shape === "IMG") {
        // Switching TO Image: Length/Width become the board's real
        // size in mm (fresh defaults), only Pitch stays derivable.
        // The body defaults to Transparent (the photo is the body)
        // when no package colour was explicitly picked.
        state.pkgCustom.bodyW = f.bodyW; state.pkgCustom.bodyL = f.bodyL;
        state.pkgCustom.span = f.span;
        state.pkgCustom.auto = ["pitch"];
        if (!state.style?.pkgColor || state.style.pkgColor === "Black") {
          state.style = state.style || {};
          state.style.pkgColor = "Transparent";
        }
      }
      state.pkgCustom.pins = snapPins(state.pkgCustom.pins, shape);
      resizePins(state.pkgCustom.pins);
    }
  }
  const isHdr = custom && state.pkgCustom?.type === "HDR";
  // USB selected (Connector branch): no geometry designed yet, so
  // the field groups hide — the row is the only thing that changed.
  syncCtl($("customPkg"), { hidden: !custom || isHdr || usbActive() });
  // "Auto" (Reset All to Auto) title-bar button: shown exactly
  // when the grouped Custom fields are (never for catalogue
  // packages or headers).
  $("pkgAutoWrap").style.display = custom && !isHdr ? "" : "none";
  if (isHdr) return;
  if (custom) {
    if (!state.pkgCustom) { // seed from the package being customized, pin 0 excluded
      const p = pkgById(prevPkg || "SOP-8"), _n = s => parseFloat(String(s).match(/[\d.]+/)?.[0] || 0);
      const nums = String(p.body).match(/[\d.]+/g).map(Number);
      const seedType = ({DIP:"DIP",QFN:"QFN",DFN:"QFN",SOT:"SOT",LQFP:"QFP",TQFP:"QFP",Header:"HDR",Image:"IMG"})[engineType()] || "SOIC";
      if (seedType === "IMG" &&
          (!state.style?.pkgColor || state.style.pkgColor === "Black")) {
        // Image seed: body Transparent by default (photo = body).
        state.style = state.style || {};
        state.style.pkgColor = "Transparent";
      }
      state.pkgCustom = seedType === "IMG"
        ? { pins: p.pins, type: "IMG",
            bodyW: CP_FAMILY.IMG.bodyW, bodyL: CP_FAMILY.IMG.bodyL,
            span: CP_FAMILY.IMG.span, pitch: CP_FAMILY.IMG.pitch,
            lead: CP_FAMILY.IMG.lead, auto: ["pitch"] }
        : { pins: p.pins, type: seedType,
            bodyW: nums[0], bodyL: nums[1] || nums[0], span: _n(p.span) || nums[0],
            pitch: _n(p.pitch), lead: _n(p.lead), auto: [] };
    }
    if (state.pins.filter(x => x.n !== 0).length < state.pkgCustom.pins)
      resizePins(state.pkgCustom.pins);
    cpAuto();
    // Never rewrite the field the user is typing in: putting the
    // model value back mid-type ate the decimal point ("2." -> "2")
    // and jumped the caret, mangling 2.54 into 254. The focused
    // field keeps the user's text; it is resynced on commit
    // (change) or by any later sync once focus has left —
    // syncCtl's guardFocus facet is that guard, shared by every
    // sync now (it used to be this function's private put()).
    const put = (id, v) => syncCtl($(id),
      { value: v, format: fmtNum, guardFocus: true });
    put("cpPins", state.pkgCustom.pins);
    $("cpPins").step = ["QFN","QFP"].includes(state.pkgCustom.type) ? 4 : 2;
    $("cpPins").min = ["QFN","QFP"].includes(state.pkgCustom.type) ? 8 : 4;
    put("cpBodyW", state.pkgCustom.bodyW);
    put("cpBodyL", state.pkgCustom.bodyL);
    put("cpSpan", state.pkgCustom.span);
    put("cpPitch", state.pkgCustom.pitch);
    put("cpLead", state.pkgCustom.lead);
    syncImgFields(state.pkgCustom.type === "IMG");
    // Switching to Image may have defaulted the package colour to
    // Transparent above — refresh the colour zones to match.
    syncColorZones();
  }
}
/* Image type field state: Lead + Span are greyed out (disabled,
   values ignored — there are no leads). Length/Width/Pitch stay
   in mm for every type: for Image they are the board's real
   dimensions, and pitch defines the pin row height (one scale).
   Everything reverses for the IC types. */
function syncImgFields(isImg) {
  for (const id of ["cpLead", "cpSpan"]) {
    const inp = $(id);
    syncCtl(inp, { disabled: isImg });
    const wrap = inp.closest(".numCtl");
    if (wrap) {
      syncCtl(wrap, { on: isImg, cls: "dimOff" });
      wrap.querySelectorAll("button")
        .forEach(b => syncCtl(b, { disabled: isImg }));
    }
    const autoParent = document.querySelector(
      `[data-auto-key="${id === "cpLead" ? "lead" : "span"}"]`)?.parentElement;
    if (autoParent) syncCtl(autoParent, { on: isImg, cls: "dimOff" });
  }
}


const growText = el => { if (!el) return;
  el.style.height = "auto";
  el.style.height = Math.max(44, el.scrollHeight + 2) + "px"; };
const growSpec = () => growText($("spec"));
const growPartText = () => { growText($("marking")); growText($("spec")); };
const FONT_ROWS = [["title","Title","titleFs",100],["subtitle","Subtitle","subtitleFs",42],
                   ["block","Block","blockFs",36],
                   ["spec","Spec","specFs",36],["silk","Marking","silkFs",0]];
const DEFAULT_FONT_PRESETS = ["Condensed","Mono","Sans","Serif","Arial","Arial Narrow","Avenir Next","Avenir Next Condensed","DIN Condensed","Futura","Gill Sans","Helvetica","Helvetica Neue","Impact","Optima","Palatino","Times New Roman","Georgia","Verdana","Tahoma","Trebuchet MS","Courier New","Menlo","Monaco","Consolas","SF Mono","Roboto","Open Sans","Noto Sans","Noto Sans Condensed","Inter","IBM Plex Sans","IBM Plex Mono","Source Code Pro","JetBrains Mono"];
let FONT_PRESETS = [...DEFAULT_FONT_PRESETS];
function buildFontRows() {
  // Fonts A (attached segmented table): label | family | size pt | B I.
  // Size zone shrunk to 3 digits; family takes the freed width.
  const wrap = $("fontRows"); wrap.innerHTML = "";
  for (const [key, label, fsKey, def] of FONT_ROWS) {
    const row = document.createElement("div"); row.className = "fontRow";
    const name = document.createElement("span"); name.className = "muted"; name.textContent = label;
    const seg = document.createElement("div"); seg.className = "segCtl fontSeg";
    const font = document.createElement("select"); font.className = "fontSel";
    const cur = state.style?.fonts?.[key] ||
      (key === "block" || key === "silk" ? "Mono" : "Sans");
    const names = FONT_PRESETS.includes(cur) ? FONT_PRESETS : [cur, ...FONT_PRESETS];
    font.innerHTML = names.map(f =>
      `<option ${f===cur?"selected":""} style="font-family:'${f.replace(/'/g,"")}'">${f}</option>`).join("");
    font.setAttribute("aria-label", label + " font");
    font.addEventListener("change", () => {
      state.style = state.style || {}; state.style.fonts = state.style.fonts || {};
      state.style.fonts[key] = font.value; render(); });
    const size = document.createElement("input"); size.type = "number"; size.step = 2;
    size.dataset.fsKey = fsKey;
    size.value = state.style?.[fsKey] ?? (key === "silk" ? "" : def);
    if (key === "silk") size.placeholder = "auto";
    size.setAttribute("aria-label", label + " size (pt)" + (key==="silk" ? ", blank = auto" : ""));
    // One number-field helper: complete numbers apply live (0 or
    // a cleared field = undefined, i.e. the default / silk auto —
    // the cleared case lands on commit, like every other field).
    const sizeCtl = bindNumField(size, { unit: "pt",
      get: () => state.style?.[fsKey],
      set: v => { (state.style = state.style || {})[fsKey] = v || undefined; render(); },
      commit: () => { (state.style = state.style || {})[fsKey] =
        sizeCtl.read() || undefined; render(); } });
    const sizeWrap = sizeCtl.wrap;
    const fmt = document.createElement("span"); fmt.className = "fmtBtns";
    for (const [prop, glyph, word] of [["bold","B","Bold"],["italic","I","Italic"]]) {
      const b = document.createElement("button"); b.type = "button";
      b.textContent = glyph;
      const defOn = prop === "bold" &&
        (key === "title" || key === "block" || key === "spec");
      const on = state.style?.[prop]?.[key] ?? defOn;
      b.className = "fmt" + glyph + (on ? " on" : "");
      b.setAttribute("aria-label", `${label} ${word}`);
      b.setAttribute("aria-pressed", String(!!on));
      b.addEventListener("click", () => {
        state.style = state.style || {}; state.style[prop] = state.style[prop] || {};
        state.style[prop][key] = !(state.style[prop][key] ?? defOn);
        b.classList.toggle("on", !!state.style[prop][key]);
        b.setAttribute("aria-pressed", String(!!state.style[prop][key]));
        render(); });
      fmt.appendChild(b);
    }
    seg.append(font, sizeWrap, fmt);
    row.append(name, seg); wrap.appendChild(row);
  }
}
$("localFonts").addEventListener("click", async () => {
  if (!window.queryLocalFonts) { $("localFonts").textContent = "System Fonts: Chrome Only"; return; }
  try {
    const fonts = await window.queryLocalFonts();
    const names = [...new Set(fonts.map(f => f.family))].sort();
    FONT_PRESETS = ["Condensed","Mono","Sans","Serif", ...names];
    buildFontRows();
    $("localFonts").textContent = `System Fonts (${names.length})`;
  } catch { $("localFonts").textContent = "System Fonts: Permission Denied"; }
});
$("resetFonts").addEventListener("click", () => {
  if (state.style) for (const k of ["fonts","bold","italic","titleFs","subtitleFs","blockFs","specFs","silkFs"])
    delete state.style[k];
  FONT_PRESETS = [...DEFAULT_FONT_PRESETS]; // forget loaded system fonts too
  $("localFonts").textContent = "System Fonts";
  buildFontRows(); render(); });
$("footMove").addEventListener("click", () => setLayout("footPos", state.style?.footPos === "right" ? "left" : "right"));
document.querySelectorAll("[data-lpos]").forEach(b =>
  b.addEventListener("click", () => setLayout("legendPos",
    state.style?.legendPos === b.dataset.lpos ? "centre" : b.dataset.lpos)));
function syncLayoutChart() {
  const right = state.style?.footPos === "right", row = $("layoutRow");
  if (row) {
    // Package column is a fixed 30% of the diagram, whatever the
    // chart package size is; the mini "Pkg" label covers narrow panels.
    const pkgCol = `${layoutPct}%`;
    row.style.gridTemplateColumns = right ? `1fr ${pkgCol}` : `${pkgCol} 1fr`;
    $("pkgSec").style.gridColumn = right ? "2" : "1";
    for (const [id, r] of [["legendSec", "1"], ["specSec", "3"]]) {
      $(id).style.gridColumn = right ? "1" : "2"; $(id).style.gridRow = r;
    }
    const shared = $("sharedRow");
    shared.style.flexDirection = right ? "row-reverse" : "row";
    $("pkgBtnWrap").style.flexBasis = layoutPct + "%";
  }
  // Same direction icons as Legend/Spec: arrow shows where Package moves to.
  const mv = $("footMove");
  if (mv) syncCtl(mv, { text: right ? "⇤" : "⇥",
    label: right ? "Move Package to the Left" : "Move Package to the Right" });
  const align = state.style?.legendPos || "centre";
  // Block labels stay exactly centred (switch floats at the right);
  // alignment buttons move the chart legend/spec, not the block text.
  for (const id of ["pinoutSec","legendSec","specSec"]) { const el = $(id); if (el) el.style.textAlign = "center"; }
  // Show/hide switches + hidden blocks + disabled dependents.
  const shown = { bands: state.showPinBands !== false,
    pkg: state.showFootprint !== false, legend: state.showLegend !== false,
    spec: state.style?.showSpec !== false,
    pinNums: state.pinNums !== "hidden" };
  document.querySelectorAll(".tog[data-show]").forEach(b =>
    syncCtl(b, { on: !!shown[b.dataset.show], cls: null, aria: "checked" }));
  for (const [id, on] of [["pkgSec", shown.pkg], ["legendSec", shown.legend],
      ["specSec", shown.spec]]) {
    const el = $(id); if (el) syncCtl(el, { on: !on, cls: "hiddenSec" });
  }
  // Pinout block never greys: its switch is Pin Bands only, no bands bg.
  if (mv) syncCtl(mv, { disabled: !shown.pkg });
  const sizeRow = $("sizeRow");
  if (sizeRow) { syncCtl(sizeRow, { on: !shown.pkg, cls: "disabled" });
    sizeRow.querySelectorAll("input,button")
      .forEach(el => syncCtl(el, { disabled: !shown.pkg })); }
  const sizeBlock = $("sizeBlock");
  if (sizeBlock) syncCtl(sizeBlock, { on: !shown.pkg, cls: "disabled" });
  // Layout diagram matches the chart: empty subtitle = no Subtitle
  // bar and no 12pt gap row (zero extra height).
  const hasSub = !!state.subtitle?.trim();
  if ($("subtitleSec")) syncCtl($("subtitleSec"), { hidden: !hasSub });
  if ($("subtitleGapWrap")) syncCtl($("subtitleGapWrap"), { hidden: !hasSub });
  document.querySelectorAll("[data-lpos]").forEach(b =>
    syncCtl(b, { disabled: !(shown.legend || shown.spec) }));
  const gapInp = document.querySelector('[data-sp="legendSpecGap"]');
  if (gapInp) { syncCtl(gapInp, { disabled: !(shown.legend && shown.spec) });
    gapInp.closest(".layCtl")?.querySelectorAll(".layStack button")
      .forEach(b => syncCtl(b, { disabled: gapInp.disabled })); }
  const gap = $("legendGap");
  if (gap) gap.style.justifyContent = align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center";
}
/* Narrow panel / small Package column: vertical "Pkg" instead of truncation. */
if (typeof ResizeObserver !== "undefined") {
  const chart = document.querySelector(".layoutChart"), pkg = $("pkgSec");
  new ResizeObserver(() => {
    if (chart) chart.classList.toggle("narrow", chart.clientWidth <= 350);
    if (pkg) pkg.classList.toggle("mini", pkg.clientWidth < 58);
    syncLayoutChart();
  }).observe(chart);
  if (pkg) new ResizeObserver(() =>
    pkg.classList.toggle("mini", pkg.clientWidth < 58)).observe(pkg);
}
function setLayout(key, val) {
  (state.style = state.style || {})[key] = val;
  // legend/spec align within the area beside the package: left = that
  // area's left edge, right = its right edge, neither = centre. Both
  // buttons always work, whichever side the package is on.
  syncLayoutChart();
  document.querySelectorAll("[data-lpos]").forEach(b =>
    b.classList.toggle("on", b.dataset.lpos === (state.style.legendPos || "centre")));
  render();
}

/* Chart theme picker: one dropdown button (current swatch + name);
   custom popup menu, grouped, swatch per theme. Keyboard: arrows /
   Home / End move, Enter/Space select, Esc closes, letter typeahead. */
const themeSwatch = t =>
  `<span class="themeSw" aria-hidden="true" style="background:${t.bg}">` +
  `<i style="background:${t.ink}"></i><i style="background:${t.muted}"></i>` +
  `<i style="background:${t.band}"></i></span>`;
function buildThemeMenu(pop) {
  // Menu order is grouped; theme index (wire format) is not, so walk
  // groups in display order and keep index order inside each group.
  const groups = ["Professional", "Screen", "Accessibility", "Print", "Fun"]
    .filter(g => THEMES.some(t => t.group === g));
  const order = groups.flatMap(g =>
    THEMES.map((t, i) => [t, i]).filter(([t]) => t.group === g));
  let lastGroup = "", groupEl = null;
  order.forEach(([t, i]) => {
    if (t.group !== lastGroup) { lastGroup = t.group;
      groupEl = document.createElement("div");
      groupEl.className = "themeGroupWrap";
      groupEl.setAttribute("role", "group");
      groupEl.setAttribute("aria-label", t.group);
      const h = document.createElement("div"); h.className = "themeGroup";
      h.textContent = t.group; groupEl.appendChild(h); pop.appendChild(groupEl); }
    const o = document.createElement("div");
    o.className = "themeOption"; o.dataset.theme = i; o.tabIndex = -1;
    o.id = "themeOpt" + i;
    o.setAttribute("role", "option"); o.setAttribute("aria-label", t.name);
    o.innerHTML = themeSwatch(t) +
      `<span class="themeOptName">${t.name}</span><span class="themeCheck" aria-hidden="true">✓</span>`;
    o.addEventListener("click", () => selectTheme(i));
    o.addEventListener("mousemove", () => { if (document.activeElement !== o) o.focus(); });
    groupEl.appendChild(o);
  });
  syncThemePicker();
}
function syncThemePicker() {
  const cur = Math.min(THEMES.length - 1, Math.max(0, state.style?.chartTheme ?? 0));
  const t = THEMES[cur];
  $("themeSelectSw").outerHTML =
    themeSwatch(t).replace('class="themeSw"', 'id="themeSelectSw" class="themeSw"');
  syncCtl($("themeSelectName"), { text: t.name });
  syncCtl($("hdrThemeChip"), { text: t.name });
  document.querySelectorAll(".themeOption").forEach(o =>
    syncCtl(o, { on: +o.dataset.theme === cur, aria: "selected" }));
}
function selectTheme(i) {
  (state.style = state.style || {}).chartTheme = i;
  // Paper Notebook: pin bands default off (ruled lines are the rows);
  // the user can turn them back on in Layout.
  if (THEMES[i]?.id === "notebook") state.showPinBands = false;
  syncThemePicker(); closePopup(); render();
  $("themeSelectBtn").focus();
}
function openThemeMenu(focusCur = true) {
  const btn = $("themeSelectBtn");
  showPopup(btn, pop => {
    pop.classList.add("themePopup");
    pop.setAttribute("role", "listbox");
    pop.setAttribute("aria-label", "Chart Theme");
    buildThemeMenu(pop);
    pop.addEventListener("keydown", e => {
      const opts = [...pop.querySelectorAll(".themeOption")];
      const i = opts.indexOf(document.activeElement);
      const move = j => { e.preventDefault();
        const o = opts[Math.max(0, Math.min(opts.length - 1, j))];
        o.focus(); o.scrollIntoView({ block: "nearest" }); };
      if (e.key === "ArrowDown") move(i + 1);
      else if (e.key === "ArrowUp") move(i - 1);
      else if (e.key === "Home") move(0);
      else if (e.key === "End") move(opts.length - 1);
      else if (e.key === "PageDown") move(i + 8);
      else if (e.key === "PageUp") move(i - 8);
      else if ((e.key === "Enter" || e.key === " ") && i >= 0) {
        e.preventDefault(); selectTheme(+opts[i].dataset.theme); }
      else if (e.key === "Escape") { e.preventDefault(); closePopup();
        btn.focus(); }
      else if (e.key === "Tab") closePopup();
      else if (/^[a-z0-9]$/i.test(e.key)) { // typeahead by first letter
        const from = i + 1;
        const hit = [...opts.slice(from), ...opts.slice(0, from)]
          .find(o => THEMES[+o.dataset.theme].name.toLowerCase()
            .startsWith(e.key.toLowerCase()));
        if (hit) move(opts.indexOf(hit)); }
    });
  }, {
    menuKey: "theme", align: "left", liveAnchor: true, scroll: "move",
    isAnchorTarget: t => btn.contains(t),
    prep: pop => {
      const r = btn.getBoundingClientRect();
      const below = innerHeight - r.bottom - 12, above = r.top - 12;
      const up = below < 240 && above > below;
      pop.style.width = r.width + "px";
      pop.style.maxHeight =
        Math.max(160, Math.min(440, up ? above : below)) + "px";
    },
    onClose: () => btn.setAttribute("aria-expanded", "false"),
    focus: focusCur ? pop => {
      const cur = pop.querySelector(".themeOption.on") ||
        pop.querySelector(".themeOption");
      cur?.focus(); cur?.scrollIntoView({ block: "nearest" });
    } : null,
  });
  btn.setAttribute("aria-expanded", "true");
}
$("themeSelectBtn").addEventListener("click", () =>
  popupEl?._menuKey === "theme" ? closePopup() : openThemeMenu());
$("themeSelectBtn").addEventListener("keydown", e => {
  if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
    e.preventDefault(); openThemeMenu(); } });

/* ---------- Controls ---------- */
/* Package taxonomy layer (2026-12-23, prototypes pkg-row-unified
   v1–v3): the Package row speaks Type -> Family/Kind -> Package in
   the panel's one labelled-row grammar. Three branches — ICs,
   Image, Connector — over the untouched engine: engineType()
   reports the family string the pre-taxonomy code expected from
   the Type select, and every engine read goes through it. The
   middle select (#hdrKindSel) carries package Families for ICs
   (the presets' `type` field) and connector Kinds for Connector
   (USB / Pin Header / Pin Socket over the engine kind values
   header/socket). USB has no package geometry designed yet:
   choosing it changes only the row. */
let pkgBranch = "ics";   // "ics" | "image" | "connector"
let connKind = "header"; // "usb" | "header" | "socket"
let pkgFamily = "SOIC";  // a PACKAGES preset type
const PKG_FAMILIES = [...new Set(PACKAGES.map(p => p.type))]
  .sort((x, y) => x.localeCompare(y, undefined, { numeric: true }));
const engineType = () => pkgBranch === "image" ? "Image"
  : pkgBranch === "connector" ? "Header" : pkgFamily;
const usbActive = () => pkgBranch === "connector" && connKind === "usb";
for (const [label, value] of [["ICs", "ics"], ["Image", "image"], ["Connector", "connector"]])
  $("pkgType").add(new Option(label, value));
function fillMidSel() {
  const sel = $("hdrKindSel"), lab = $("pkgKindLabel");
  sel.innerHTML = "";
  if (pkgBranch === "image") { sel.hidden = true; lab.hidden = true; }
  else if (pkgBranch === "connector") {
    lab.textContent = "Kind"; lab.hidden = false;
    sel.setAttribute("aria-label", "Kind"); sel.dataset.tip = "Kind";
    sel.hidden = false;
    sel.add(new Option("USB", "usb"));
    sel.add(new Option("Pin Header", "header"));
    sel.add(new Option("Pin Socket", "socket"));
    sel.value = connKind;
  } else {
    lab.textContent = "Family"; lab.hidden = false;
    sel.setAttribute("aria-label", "Family"); sel.dataset.tip = "Family";
    sel.hidden = false;
    for (const f of PKG_FAMILIES) sel.add(new Option(f, f));
    sel.value = pkgFamily;
  }
  $("pkgRow").classList.toggle("connMode", pkgBranch === "connector");
  $("pkgRow").classList.toggle("midOff", pkgBranch === "image");
}
const HDR_VARIANTS = [[2,8],[1,8],[2,20],[1,6],[2,40]];
const HDR_VARIANT_KEYS = HDR_VARIANTS.map(([r, n]) => `${r}x${n}`);
function fillPkgVariants(keep) {
  const sel = $("pkg");
  sel.innerHTML = "";
  if (pkgBranch === "image") {
    // Image branch: geometry is always user-defined — Custom only.
    sel.disabled = false;
    sel.add(new Option("Custom…", "Custom"));
    return;
  }
  if (pkgBranch === "connector") {
    if (connKind === "usb") {
      // USB: no package geometry designed yet — a disabled
      // placeholder; the state, chart and preview stay untouched.
      sel.add(new Option("Not designed yet", ""));
      sel.disabled = true;
      return;
    }
    sel.disabled = false;
    for (const [r, n] of HDR_VARIANTS)
      sel.add(new Option(`HDR-${r}x${n} (${r*n} pins)`, `HDR-${r}x${n}`));
    sel.add(new Option("Custom…", "Custom"));
    if (keep && [...sel.options].some(o => o.value === keep)) sel.value = keep;
    else if (keep) sel.value = "Custom"; // non-variant size = Custom
    return;
  }
  sel.disabled = false;
  for (const p of PACKAGES.filter(p => p.type === pkgFamily).sort((x,y)=>x.id.localeCompare(y.id,undefined,{numeric:true})))
    sel.add(new Option(`${p.id} (${p.pins} pins)`, p.id));
  sel.add(new Option("Custom…", "Custom"));
  if (keep && [...sel.options].some(o => o.value === keep)) sel.value = keep;
}
$("pkgType").addEventListener("change", e => {
  pkgBranch = e.target.value;
  fillMidSel();
  fillPkgVariants();
  // Landing on USB changes only the row (no package dispatch);
  // the syncs just apply its field-group hiding.
  if (usbActive()) { syncCustomPkg(); syncHeaderCfg(); }
  else {
    $("pkg").dispatchEvent(new Event("change"));
    // A header seeded by the dispatch defaults to kind "header";
    // apply the remembered connector Kind (Pin Socket) to it.
    if (pkgBranch === "connector" && state.pkgCustom?.header &&
        state.pkgCustom.header.kind !== connKind)
      updateHeader({ kind: connKind });
  }
});
let libraryEntries = [];
const fetchLibraryPart = async c => {
  const r = await fetch(c.url);
  if (!r.ok) throw new Error(`Could not load ${c.part} (${r.status})`);
  return parseJsonV1(await r.text());
};
/* designJson of every state loaded from the library, untouched:
   such a state holds nothing the library cannot give back, so
   "+ New" treats it as "nothing to lose" (the role the retired
   embedded EXAMPLE used to play for the landing state). */
const libraryJsons = new Set();
const loadLibraryEntry = async c => {
  try {
    load(await fetchLibraryPart(c));
    try { libraryJsons.add(designJson(state)); } catch {}
    return true;
  }
  catch (e) { $("shareStep").open = true; $("status").textContent = e.message; return false; }
};
/* The library index: the dist build's catalogue.json when present,
   else the committed library/index.json (local dev / branch-served
   Pages). libraryReady resolves with the entries either way ([] when
   both fetches fail) — first load awaits it to land on the LM358. */
const libraryReady = fetch("catalogue.json")
  .then(r => { if (!r.ok) throw 0; return r.json(); })
  .catch(() => fetch("library/index.json").then(r => r.json()))
  .then(idx => { libraryEntries = idx; return idx; })
  .catch(() => []);
/* Browse Library: ONE library surface, opened from the nav Library
   button — the plan's text tree (2026-12-23 library plan, Phase 2),
   replacing both the flat Examples dropdown and the Share step's
   separate Browse Library popup. Two groupings over the same
   entries, switched by the two-icon toggle in the panel header and
   remembered in localStorage:
   - By category: category > vendor > family > part, the vendor
     level shown ONLY under MCU and Dev Boards.
   - By vendor: vendor > category > family > part.
   The stored vendor value "generic" reads "Generic" inside the
   category hierarchy and "Multi-vendor" in the vendor view, where
   it sorts last (Mingjie's rule #6). Groups are collapsed by
   default and carry part counts; searching filters the tree and
   forces the matching branches open. A part row carries a Verified
   tag iff its layer is "Verified" — Community parts are unmarked. */
const LIB_CAT_LABELS = { mcu: "MCU", logic: "Logic",
  analog: "Analog", board: "Dev Boards" };
const LIB_VENDOR_LABELS = { wch: "WCH", st: "ST", espressif: "Espressif",
  arduino: "Arduino", "raspberry-pi": "Raspberry Pi" };
const LIB_FAM_LABELS = { ch32v003: "CH32V003", ch55x: "CH55x",
  ch59x: "CH59x", stm32f1: "STM32F1", "74xx": "74xx", opamp: "OpAmp",
  timer: "Timer", comparator: "Comparator", uno: "Uno", gpio: "GPIO",
  pico: "Pico", esp32: "ESP32" };
const libLabel = (map, key) => map[key] ||
  key.replace(/(^|-)(\w)/g, (m, sep, ch) => (sep ? " " : "") + ch.toUpperCase());
const libVendorLabel = (key, view) => key === "generic"
  ? (view === "vendor" ? "Multi-vendor" : "Generic")
  : libLabel(LIB_VENDOR_LABELS, key);
const libNat = (a, b) => a.localeCompare(b, undefined,
  { numeric: true, sensitivity: "base" });
let libMode = "category";
try {
  const m = localStorage.getItem("libGroupBy");
  if (m === "vendor" || m === "category") libMode = m;
} catch {}
const libOpen = new Set(); // open group paths; empty = all collapsed
/* Group entries through a sequence of levels. A level maps an entry
   to {key, label, sortLast?} or null — null skips the level for that
   entry and groups it by the remaining levels at the same depth
   (the vendor level under Logic/Analog, a collapsed board family). */
function libGroup(entries, levels, path) {
  if (!levels.length)
    return entries.map(c => ({ entry: c, label: c.part, count: 1 }))
      .sort((a, b) => libNat(a.label, b.label));
  const [fn, ...rest] = levels;
  const buckets = new Map(); const skipped = [];
  for (const c of entries) {
    const g = fn(c);
    if (!g) { skipped.push(c); continue; }
    if (!buckets.has(g.key))
      buckets.set(g.key, { label: g.label, sortLast: !!g.sortLast, items: [] });
    buckets.get(g.key).items.push(c);
  }
  const nodes = [...buckets.entries()].map(([key, b]) => {
    const kids = libGroup(b.items, rest, `${path}/${key}`);
    return { label: b.label, sortLast: b.sortLast, key: `${path}/${key}`,
      count: kids.reduce((n, k) => n + k.count, 0), children: kids };
  });
  if (skipped.length) nodes.push(...libGroup(skipped, rest, path));
  return nodes.sort((a, b) =>
    (a.sortLast ? 1 : 0) - (b.sortLast ? 1 : 0) || libNat(a.label, b.label));
}
function libTree(entries, mode) {
  // A Dev Boards family holding a single part (within its vendor)
  // collapses: the part lists directly under the family node's
  // parent instead of under a one-item family node.
  const famCount = new Map();
  for (const c of entries) {
    const k = `${c.category}|${c.vendor}|${c.family || ""}`;
    famCount.set(k, (famCount.get(k) || 0) + 1);
  }
  const famLevel = c => (c.category === "board" &&
    famCount.get(`${c.category}|${c.vendor}|${c.family || ""}`) === 1)
    ? null
    : { key: "f:" + (c.family || ""), label: libLabel(LIB_FAM_LABELS, c.family || "") };
  const catLevel = c => ({ key: "c:" + (c.category || ""),
    label: libLabel(LIB_CAT_LABELS, c.category || "") });
  if (mode === "vendor") return libGroup(entries, [
    c => ({ key: "v:" + (c.vendor || ""),
      label: libVendorLabel(c.vendor || "", "vendor"),
      sortLast: (c.vendor || "") === "generic" }),
    catLevel, famLevel,
  ], mode);
  return libGroup(entries, [
    catLevel,
    c => (c.category === "mcu" || c.category === "board")
      ? { key: "v:" + (c.vendor || ""),
          label: libVendorLabel(c.vendor || "", "category") }
      : null,
    famLevel,
  ], mode);
}
const libHay = c => [c.part, c.pkg, c.layer || "", c.spec || "",
  c.category || "", libLabel(LIB_CAT_LABELS, c.category || ""),
  c.vendor || "", libVendorLabel(c.vendor || "", "category"),
  libVendorLabel(c.vendor || "", "vendor"),
  c.family || "", libLabel(LIB_FAM_LABELS, c.family || "")]
  .join(" ").toLowerCase();
const LIB_MODE_ICONS = {
  category: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/></svg>',
  vendor: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3.4 13.4A2 2 0 0 1 3 12V4a1 1 0 0 1 1-1h8a2 2 0 0 1 1.4.6l7.2 7.2a2 2 0 0 1 0 2.6Z"/><circle cx="8" cy="8" r="1.5" fill="currentColor" stroke="none"/></svg>',
};
/* Library panel: built fresh from libraryEntries on every open,
   through the shared popup shell like Download/theme/colour
   (menuKey "library", right-aligned to the button, live anchor,
   repositions on scroll, Esc closes). */
const examplesBtn = $("examplesBtn");
function openLibraryPanel() {
  // Anchor is the #examples span, not the button: the old Examples
  // menu was positioned from the span, whose right edge is fractional
  // (1293.8px at 1440 wide) — anchoring to the button would shift
  // the panel 0.2px and re-rasterise every entry's text. From the
  // narrow nav overlay the span sits inside that popup, which the
  // shell closes (restoring the span into the hidden header row)
  // before positioning, so fall back to the menu button — the
  // fallback never triggers on wide.
  const anchor = popupEl?.contains($("examples")) ? $("navMenuBtn") : $("examples");
  showPopup(anchor, pop => {
    pop.classList.add("libraryPopup");
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "Browse Library");
    const head = document.createElement("div"); head.className = "libHead";
    const q = document.createElement("input");
    q.type = "search"; q.placeholder = "Search part, package, vendor\u2026";
    q.setAttribute("aria-label", "Search library");
    const modes = document.createElement("div"); modes.className = "libModes";
    modes.setAttribute("role", "group");
    modes.setAttribute("aria-label", "Group library by");
    const modeBtns = {};
    for (const [mode, label] of [["category", "By category"], ["vendor", "By vendor"]]) {
      const b = document.createElement("button"); b.type = "button";
      b.className = "libModeBtn";
      b.innerHTML = LIB_MODE_ICONS[mode];
      b.title = label; b.setAttribute("aria-label", label);
      b.addEventListener("click", () => {
        if (libMode === mode) return;
        libMode = mode;
        try { localStorage.setItem("libGroupBy", mode); } catch {}
        paint();
      });
      modeBtns[mode] = b; modes.appendChild(b);
    }
    head.append(q, modes);
    const list = document.createElement("div"); list.className = "libBrowse";
    const partBtn = (c, depth) => {
      const b = document.createElement("button"); b.type = "button";
      b.className = "libPart";
      b.style.paddingLeft = (9 + depth * 14) + "px";
      b.textContent = `${c.part} \u00b7 ${c.pkg}` +
        (c.layer === "Verified" ? " \u00b7 Verified" : "");
      b.addEventListener("click", () => { closePopup(); loadLibraryEntry(c); });
      return b;
    };
    const renderNodes = (nodes, depth, forceOpen) => {
      for (const n of nodes) {
        if (n.entry) { list.appendChild(partBtn(n.entry, depth)); continue; }
        const open = forceOpen || libOpen.has(n.key);
        const head2 = document.createElement("button"); head2.type = "button";
        head2.className = "libGroup";
        head2.style.paddingLeft = (9 + depth * 14) + "px";
        head2.setAttribute("aria-expanded", String(open));
        const caret = document.createElement("span");
        caret.textContent = open ? "\u25be " : "\u25b8 ";
        const lab = document.createElement("span"); lab.textContent = n.label;
        const cnt = document.createElement("span");
        cnt.className = "libCount"; cnt.textContent = n.count;
        head2.append(caret, lab, cnt);
        head2.addEventListener("click", () => {
          open ? libOpen.delete(n.key) : libOpen.add(n.key); paint();
        });
        list.appendChild(head2);
        if (open) renderNodes(n.children, depth + 1, forceOpen);
      }
    };
    const paint = () => {
      for (const [mode, b] of Object.entries(modeBtns))
        b.setAttribute("aria-pressed", String(mode === libMode));
      list.innerHTML = "";
      if (!libraryEntries.length) {
        const none = document.createElement("div"); none.className = "muted";
        none.textContent = "Library is still loading\u2026";
        list.appendChild(none); return;
      }
      const needle = q.value.trim().toLowerCase();
      const entries = needle
        ? libraryEntries.filter(c => libHay(c).includes(needle))
        : libraryEntries;
      if (!entries.length) {
        const none = document.createElement("div"); none.className = "muted";
        none.textContent = "No matches."; list.appendChild(none); return;
      }
      renderNodes(libTree(entries, libMode), 0, !!needle);
    };
    q.addEventListener("input", paint);
    q.addEventListener("keydown", ev => {
      ev.stopPropagation();
      if (ev.key === "Escape") closePopup();
      if (ev.key === "Enter") list.querySelector("button.libPart")?.click();
    });
    pop.append(head, list); paint();
  }, {
    menuKey: "library", align: "right", liveAnchor: true, gap: 6,
    scroll: "move", globalEsc: true,
    isAnchorTarget: t => examplesBtn.contains(t),
    onClose: () => examplesBtn.setAttribute("aria-expanded", "false"),
  });
  examplesBtn.setAttribute("aria-expanded", "true");
}

/* External URLs always open in a new tab (never lose the editor). */
document.addEventListener("click", e => {
  const a = e.target.closest?.("a[href]");
  if (!a) return;
  try {
    const u = new URL(a.href, location.href);
    if (/^https?:$/.test(u.protocol) && u.origin !== location.origin) {
      a.target = "_blank"; a.rel = "noopener noreferrer";
    }
  } catch {}
}, true);
/* "+ New": start a completely new design from the blank state
   (blankPart("SOP-16") — unnamed, no functions, default sets). When
   the current draft holds work, ask first with the site modal: load()
   resets the Undo history, so a replaced draft cannot be restored —
   the modal says so. The untouched blank state — and any library
   part loaded untouched — counts as "nothing to lose" and skips
   the question. */
const designJson = s => {
  const c = canonicalizeState(structuredClone(s)); delete c.view;
  return JSON.stringify(c);
};
function startNew() {
  load(blankPart("SOP-16"));
  const step = $("part").closest("details.step");
  if (step) step.open = true;
  $("part").focus();
}
function openNewConfirm() {
  showConfirm({
    title: "Start a new pinout?",
    body: "Your current draft will be replaced by a blank design. " +
      "It can't be brought back with Undo — copy the share link or download " +
      "the JSON first if you want to keep it.",
    confirmLabel: "Start New",
    returnFocus: $("newBtn"),
    onConfirm: close => { close(); startNew(); }
  });
}
$("newBtn").addEventListener("click", () => {
  let cur = null;
  try { cur = designJson(state); } catch {}
  if (cur === designJson(blankPart("SOP-16")) || libraryJsons.has(cur))
    startNew();
  else openNewConfirm();
});
examplesBtn.addEventListener("click", e => {
  e.stopPropagation();
  if (popupEl?._menuKey === "library") closePopup();
  else openLibraryPanel();
});
$("part").addEventListener("input", e => { state.part = e.target.value; render(); });
$("subtitle").addEventListener("input", e => {
  state.subtitle = e.target.value; syncLayoutChart(); render(); });
function growMarking() { growText($("marking")); }
$("silkRotate").addEventListener("click", () => {
  const rot = ((state.style?.silkRot ?? 90) + 90) % 360;
  state.style = { ...(state.style || {}), silkRot: rot };
  $("silkRotate").setAttribute("aria-label", `Rotate marking text (${rot}°)`);
  $("silkRotate").querySelector("svg").style.transform = `rotate(${rot}deg)`;
  render();
});
$("marking").addEventListener("input", e => {
  growMarking();
  state.marking = e.target.value.split(/[\n/]/).map(s => s.trim()).filter(Boolean);
  state.logo = ""; render(); });
$("spec").addEventListener("input", e => { growSpec(); state.spec = e.target.value; render(); });
$("pkg").addEventListener("change", e => {
  prevPkg = state.pkg;
  const hdrMatch = /^HDR-([12])x(\d+)$/.exec(e.target.value);
  if (hdrMatch || (engineType() === "Header" && e.target.value === "Custom")) {
    hdrCustomMode = !hdrMatch; // named variant = fixed fields, Custom = count fields
    const rows = hdrMatch ? +hdrMatch[1] : state.pkgCustom?.header?.rows || 2;
    const positions = hdrMatch ? +hdrMatch[2] : state.pkgCustom?.header?.positions || 8;
    const pitch = state.pkgCustom?.header?.pitch || 2.54;
    state.pkg = "Custom";
    state.pkgCustom = { pins: rows * positions, type: "HDR", auto: [],
      bodyW: rows * pitch, bodyL: positions * pitch, span: rows * pitch,
      pitch, lead: headerPreset(pitch).head,
      header: { ...(state.pkgCustom?.header || {}), rows, positions, pitch } };
    state.ep = false;
    state = canonicalizeState(state); // fills header preset dimensions
    resizePins(rows * positions);
    syncCustomPkg(); syncHeaderCfg(); syncEpControls(); buildPins(); render();
    return;
  }
  state.pkg = e.target.value;
  // Switching to a package with no EP and no Pin 0 data clears the
  // flag; canonicalizeState enforces the same on save/share.
  if (state.ep && !currentEp() && !state.pins.some(p => p.n === 0)) state.ep = false;
  if (state.pkg !== "Custom") resizePins(pkgById(state.pkg).pins);
  syncCustomPkg(); syncHeaderCfg(); syncEpControls(); buildPins(); render();
});
/* Custom-package fields, all through the one number-field
   helper: complete numbers apply live (chart follows the typing),
   intermediate text ("", "-", "2.") HOLDS the model — never 0 —
   and syncCustomPkg's focus guard keeps the typed text intact.
   Commit (change: blur / Enter / stepper) resyncs the fields from
   the model, so invalid or cleared text reverts cleanly instead
   of sticking. cpPins is the integer count: its set() body is the
   old handler verbatim, now fed only complete numbers. */
bindNumField($("cpPins"), { unit: "",
  get: () => state.pkgCustom?.pins,
  set: v => {
    state.pkgCustom.pins = v;
    state.pkgCustom.pins = snapPins(state.pkgCustom.pins, state.pkgCustom.type);
    resizePins(state.pkgCustom.pins); buildPins();
    syncCustomPkg(); render();
  },
  commit: () => { syncCustomPkg(); render(); } });
for (const [id, key] of [["cpBodyW","bodyW"],["cpBodyL","bodyL"],
                         ["cpSpan","span"],["cpPitch","pitch"],["cpLead","lead"]])
  bindNumField($(id), { unit: "mm",
    get: () => state.pkgCustom?.[key],
    set: v => {
      state.pkgCustom[key] = v;
      if (CUSTOM_AUTO_KEYS.includes(key)) // typed = yours, no longer auto
        state.pkgCustom.auto = (state.pkgCustom.auto || []).filter(k => k !== key);
      syncCustomPkg(); migrateOrientLW(); render();
    },
    commit: () => { syncCustomPkg(); migrateOrientLW(); render(); } });

document.querySelectorAll("[data-auto-key]").forEach(b =>
  b.addEventListener("click", () => {
    const k = b.dataset.autoKey, c = state.pkgCustom; if (!c) return;
    c.auto = c.auto.includes(k) ? c.auto.filter(x => x !== k) : [...c.auto, k];
    syncCustomPkg(); render();
  }));
$("cpResetAuto").addEventListener("click", () => {
  if (!state.pkgCustom) return;
  state.pkgCustom.auto = [...CUSTOM_AUTO_KEYS]; syncCustomPkg(); render();
});
$("noRemapView").addEventListener("click", () =>
  load({ ...state, view: view === "full" ? "no-remap" : "full" }));
$("query").addEventListener("input", e => { query = e.target.value; render(); });
{ const q = $("query"), qb = $("queryBtn");
  qb.addEventListener("click", () => { q.hidden = false; qb.hidden = true; q.focus(); });
  const collapse = () => { if (!q.value) { q.hidden = true; qb.hidden = false; } };
  q.addEventListener("blur", collapse);
  q.addEventListener("keydown", e => { if (e.key === "Escape") { q.value = ""; query = ""; render(); q.blur(); } });
}
bindNumField($("footW"), { unit: "pt",
  get: () => state.style?.footW,
  set: v => {
    const st = state.style = state.style || {};
    if (v > 0) { st.footW = v; render(); } // blank handled on commit -> Auto
  },
  commit: () => {
    const el = $("footW"), v = readNumField(el);
    if (!(v > 0)) { // cleared = Auto (chart width / 6)
      if (state.style) delete state.style.footW;
      el.blur(); render();
    } else { // text that held live (e.g. "2.") lands its float here
      (state.style = state.style || {}).footW = v; render();
    }
  } });
$("footSlider").addEventListener("input", e => {
  (state.style = state.style || {}).footW = +e.target.value; render(); });
$("footAuto").addEventListener("click", () => {
  if (state.style?.footW) { delete state.style.footW; } // switch on = Auto
  else { // switch off = Manual: freeze the current effective width
    const fw = +document.querySelector("#chart svg")?.dataset.footW;
    if (fw > 0) (state.style = state.style || {}).footW = fw;
  }
  render(); });
document.querySelectorAll("[data-sp]").forEach(inp => {
  bindNumField(inp, {
    get: () => ({ ...DEFAULT_SPACING, ...(state.style?.spacing || {}) })[inp.dataset.sp],
    set: v => {
      const st = state.style = state.style || {};
      st.spacing = { ...DEFAULT_SPACING, ...(st.spacing || {}) };
      st.spacing[inp.dataset.sp] = v;
      if (inp.dataset.sp === "side") $("spMirror").textContent = v; // side margin mirrored
      render(); },
    // Commit: refill from the model so cleared/invalid text reverts.
    commit: () => {
      if (document.activeElement === inp) return;
      const sp = { ...DEFAULT_SPACING, ...(state.style?.spacing || {}) };
      inp.value = fmtNum(sp[inp.dataset.sp]);
      if (inp.dataset.sp === "side") $("spMirror").textContent = sp.side;
    } });
});
for (const [id, key, unit, tag] of [["chipW","chipW","×","W"],["chipH","chipH","pt","H"]])
  bindNumField($(id), { unit, tag,
    get: () => state.style?.[key],
    set: v => { (state.style = state.style || {})[key] = v || undefined; render(); },
    commit: () => { (state.style = state.style || {})[key] =
      readNumField($(id)) || undefined; render(); } });
$("epToggle").addEventListener("click", () => {
  state.ep = $("epToggle").getAttribute("aria-pressed") !== "true";
  if (state.ep) ensurePin0(); // checking creates Pin 0 if missing
  // off: chart hides Pin 0; row greys if it has a function, an
  // empty row is pruned by buildPins (no grey ghost)
  buildPins(); syncEpControls(); render(); });
/* Show/hide switches on the Layout blocks (prototype v6). */
const SHOW_TOGGLES = {
  bands: [() => state.showPinBands !== false, v => state.showPinBands = v],
  pkg:   [() => state.showFootprint !== false, v => state.showFootprint = v],
  legend:[() => state.showLegend !== false, v => state.showLegend = v],
  spec:  [() => state.style?.showSpec !== false,
          v => (state.style = state.style || {}).showSpec = v],
  pinNums: [() => state.pinNums !== "hidden",
          v => state.pinNums = v ? "shown" : "hidden"],
};
document.querySelectorAll(".tog[data-show]").forEach(b =>
  b.addEventListener("click", () => {
    const [get, set] = SHOW_TOGGLES[b.dataset.show];
    set(!get()); syncLayoutChart(); render();
  }));

const download = (name, blob) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
const svgText = () => renderSVG(state, { view });
const downloadSvg = () =>
  download(`${state.part}_pinout.svg`, new Blob([svgText()], {type:"image/svg+xml"}));
$("dlSvg").addEventListener("click", downloadSvg);
$("dlJson").addEventListener("click", () => {
  try {
    download(`${state.part || "pinout"}.pinout.json`,
      new Blob([jsonV1Text({ ...state, view })], { type: "application/json" }));
    $("status").textContent = "JSON v1 downloaded — reopen it any time with Import in the nav bar.";
  } catch (e) { $("status").textContent = e.message; }
});
/* Library Submission is a plain link in the Share grid (to
   docs/library-submission.md on GitHub) — no JS behaviour. */
async function openJsonFile(file) {
  if (!file) return;
  try {
    if (file.size > 5 * 1024 * 1024) throw new Error("That JSON file is larger than 5 MB.");
    load(parseJsonV1(await file.text()));
    $("shareStep").open = true; skipStatusOnce = true;
    $("status").textContent = `Opened ${file.name} — ${state.part} (${state.pkg}).`;
  } catch (e) {
    $("shareStep").open = true; skipStatusOnce = true;
    $("status").textContent = `Could not open ${file.name}: ${e.message}`;
  }
}
$("openJson").addEventListener("click", () => $("openJsonFile").click());
$("openJsonFile").addEventListener("change", e => {
  openJsonFile(e.target.files[0]); e.target.value = "";
});
for (const ev of ["dragover", "drop"]) document.addEventListener(ev, e => {
  if (![...(e.dataTransfer?.types || [])].includes("Files")) return;
  e.preventDefault();
  if (ev === "drop") openJsonFile(e.dataTransfer.files[0]);
});
const downloadPng = () => {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = img.width * 2; c.height = img.height * 2;
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    c.toBlob(b => download(`${state.part}_pinout.png`, b), "image/png");
  };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgText());
};
$("dlPng").addEventListener("click", downloadPng);
/* Share links: editor link opens editable; read-only link adds
   ?view=readonly (same p3 fragment) and opens distraction-free.
   Share grid rows: Links / Images / JSON. Read-Only nav copy icon
   copies the read-only
   link (you are already viewing it that way). */
const linkFor = readOnly => {
  const url = new URL(location.href);
  if (readOnly) url.searchParams.set("view", "readonly");
  else url.searchParams.delete("view");
  return url.href;
};
/* Share-link image copy: a downscaled copy of the IC image rides in
   the link only while the whole link stays <= 16,000 characters
   (long links break in chat apps, email and QR codes). The choice
   lives in state.image.link (null = no copy); full-resolution bytes
   stay in JSON/draft. Whenever the link will go out without the
   image, Share shows a clear warning — never a silent loss.
   Exception: the explicit "Original — full resolution" choice
   bypasses the budget for that copy only, when the original fits
   the format's own cap for an image in a link (LINK_IMAGE_CAP,
   enforced in format.js). Auto never takes that path. */
const LINK_LIMIT = 16000;
const LINK_IMAGE_CAP = 60000;
let linkImgChoice = "auto", linkSeq = 0, linkImgSeq = 0;
try { linkImgChoice = localStorage.getItem("linkImgChoice") || "auto"; } catch {}
let linkCopyCache = { key: "", copies: {} };
async function makeLinkCopy(data, targetW) {
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = data; });
  const nw = img.naturalWidth || targetW;
  const w = Math.min(targetW, nw);
  const h = Math.max(1, Math.round((img.naturalHeight || w) * w / nw));
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const ctx = cv.getContext("2d"); ctx.drawImage(img, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;
  let alpha = false;
  for (let i = 3; i < px.length; i += 16) if (px[i] < 250) { alpha = true; break; }
  return alpha ? cv.toDataURL("image/png") : cv.toDataURL("image/webp", 0.8);
}
async function refreshLinkImage() {
  /* Sequenced like updateShareLink (linkSeq): refreshes interleave
     at their awaits, and without a token a slow run for the previous
     part can finish after the current part's run and write its
     readout / message / option state over it (seen when switching
     from the LM358's 741-char image to a photo part). Only the
     newest run writes. */
  const mySeq = ++linkImgSeq;
  const wrap = $("shareImg"), im = state.image;
  if (!im?.data) { wrap.hidden = true; return; }
  wrap.hidden = false;
  if (document.activeElement !== $("imgLinkSize"))
    $("imgLinkSize").value = linkImgChoice;
  const urlBase = linkFor(false).split("#")[0].length;
  const fragLen = async link => {
    try { return (await encodeState({ ...state, view, image: { ...im, link } })).length; }
    catch { return Infinity; } // e.g. copy over the format cap: unusable
  };
  const baseLen = urlBase + await fragLen(null);
  const key = im.data.length + ":" + im.data.slice(0, 48);
  if (linkCopyCache.key !== key) linkCopyCache = { key, copies: {} };
  const candidates = []; // largest first
  if (im.data.length <= 50000) candidates.push(["Original", im.data]);
  for (const w of [480, 320, 240, 160]) {
    if (!(w in linkCopyCache.copies)) {
      try { linkCopyCache.copies[w] = await makeLinkCopy(im.data, w); }
      catch { linkCopyCache.copies[w] = null; }
    }
    if (linkCopyCache.copies[w]) candidates.push([`${w} px`, linkCopyCache.copies[w]]);
  }
  const totals = [];
  for (const [label, data] of candidates)
    totals.push({ label, data, total: urlBase + await fragLen(data) });
  /* The Original at full resolution: encodeState is the ground
     truth for the format cap (fragLen is Infinity when it throws),
     so the choice is offered exactly when a link carrying the
     untouched original encodes. origEst is the would-be length
     when it cannot (deflate is ~neutral on image data URIs —
     measured x1.014 on the ESP32 — so base + data x 1.014). */
  const origTotal = urlBase + await fragLen(im.data);
  const origFits = isFinite(origTotal);
  const origEst = baseLen + Math.round(im.data.length * 1.014);
  /* Why the Original may be unoffered: over the format cap — or
     not a raster a link can carry at all (image.link must be
     PNG/JPEG/WebP, so an SVG original like the LM358's diagram
     can only ride as a downscaled raster copy, which is what
     Auto already picks). The UI states the true reason. */
  const origWhy = origFits ? "" :
    im.data.length > LINK_IMAGE_CAP ? "cap" :
    !/^data:image\/(png|jpeg|webp)[;,]/.test(im.data) ? "svg" : "other";
  if (mySeq !== linkImgSeq) return; // superseded: the newest run writes
  const origOpt = $("imgLinkSize").querySelector('option[value="orig"]');
  if (origOpt) {
    origOpt.disabled = !origFits;
    origOpt.textContent = origFits ? "Original — full resolution"
      : origWhy === "cap" ? "Original — full resolution (too large for a link)"
      : origWhy === "svg" ? "Original — full resolution (SVG — can't ride in a link)"
      : "Original — full resolution (not available for this part)";
  }
  let chosen = null, warn = null, warnT = null;
  if (linkImgChoice === "none") warn = "none";
  else if (linkImgChoice === "auto") {
    chosen = totals.find(t => t.total <= LINK_LIMIT) || null;
    if (!chosen) { warn = "toobig"; warnT = totals[totals.length - 1]; }
  } else if (linkImgChoice === "orig") {
    if (origFits) chosen = { label: "Original", data: im.data, total: origTotal, fullRes: true };
    else warn = "orig" + origWhy;
  } else {
    const want = `${linkImgChoice} px`;
    const t = totals.find(t => t.label === want);
    if (t && t.total <= LINK_LIMIT) chosen = t;
    else { warn = "toobig"; warnT = t || { label: want, total: Infinity }; }
  }
  state.image.link = chosen ? chosen.data : null;
  const total = chosen ? chosen.total : baseLen;
  const origNote = origFits ? "" : origWhy === "cap" ?
    `<br>The original image (<b>${im.data.length.toLocaleString()}</b> chars) is over the format's ${LINK_IMAGE_CAP.toLocaleString()}-character limit for an image in a link — a full-resolution link would run ≈<b>${origEst.toLocaleString()}</b> characters, so the Original choice is not offered for this part.` :
    origWhy === "svg" ?
    `<br>The original image is an <b>SVG</b> — an image in a link must be a PNG/JPEG/WebP copy, so the Original choice is not offered for this part. The raster copies above still ride in the link.` :
    `<br>The original image cannot be carried in a link, so the Original choice is not offered for this part.`;
  $("linkLen").innerHTML = (chosen
    ? chosen.fullRes
      ? `Link length <b>${total.toLocaleString()}</b> characters — over the ${LINK_LIMIT.toLocaleString()} budget by your choice: the original full-resolution image copy (<b>${chosen.data.length.toLocaleString()}</b> chars) rides inside this link`
      : `Link length <b>${total.toLocaleString()}</b> / ${LINK_LIMIT.toLocaleString()} characters — image copy: <b>${chosen.data.length.toLocaleString()}</b> chars${linkImgChoice === "auto" ? ` (Auto picked ${chosen.label})` : ""}`
    : `Link length <b>${total.toLocaleString()}</b> / ${LINK_LIMIT.toLocaleString()} characters — no image copy in this link`) + origNote;
  const bar = $("linkMeterBar");
  bar.style.width = Math.min(100, total / LINK_LIMIT * 100) + "%";
  bar.classList.toggle("over", total > LINK_LIMIT);
  const msg = $("shareImgMsg");
  if (chosen && chosen.fullRes) {
    msg.hidden = false; msg.className = "okBox";
    msg.innerHTML = `<b>✓ Image included in this link</b> — the original full-resolution copy (${chosen.data.length.toLocaleString()} chars) rides inside the link. The link is <b>${total.toLocaleString()}</b> characters, over the usual ${LINK_LIMIT.toLocaleString()} budget — long links can break in chat apps, email and QR codes. Anyone opening it sees the full chart, full-resolution image included.`;
  } else if (chosen) {
    msg.hidden = false; msg.className = "okBox";
    msg.innerHTML = `<b>✓ Image included in this link</b> — the ${chosen.label} copy (${chosen.data.length.toLocaleString()} chars) rides inside the link, under the ${LINK_LIMIT.toLocaleString()}-character budget. Anyone opening it sees the full chart, image included.`;
  } else if (warn === "origcap") {
    msg.hidden = false; msg.className = "warnBox";
    msg.innerHTML = `<div class="wt">▲ Original image too large for a share link</div>` +
      `The original image is <b>${im.data.length.toLocaleString()}</b> characters — over the format's ${LINK_IMAGE_CAP.toLocaleString()}-character limit for an image in a link (a full-resolution link would run ≈<b>${origEst.toLocaleString()}</b> characters), so the Original choice is not offered for this part.<br>` +
      `If you copy this link anyway, it will be sent <b>without</b> the image and the chart will render with <b>no image</b> in its place.<br>` +
      `Fix: pick <b>Auto</b> or a smaller copy above — or <b>Download JSON</b>, which always keeps the full-resolution image.`;
  } else if (warn === "origsvg" || warn === "origother") {
    msg.hidden = false; msg.className = "warnBox";
    msg.innerHTML = `<div class="wt">▲ This link contains NO image</div>` +
      (warn === "origsvg"
        ? `The original image is an <b>SVG</b> — an image in a link must be a PNG/JPEG/WebP copy, so the Original choice can't be used for this part.<br>`
        : `The original image cannot be carried in a link, so the Original choice can't be used for this part.<br>`) +
      `If you copy this link anyway, it will be sent <b>without</b> the image and the chart will render with <b>no image</b> in its place.<br>` +
      `Fix: pick <b>Auto</b> or a size above — a raster copy rides in the link — or <b>Download JSON</b>, which always keeps the original image.`;
  } else if (warn === "none") {
    msg.hidden = false; msg.className = "warnBox";
    msg.innerHTML = `<div class="wt">▲ This link contains NO image</div>` +
      `The chart will render <b>without the image</b> — the pinout itself is complete and recipients can still edit all pins. To keep the image with the chart, include a copy above or <b>Download JSON</b> (full-resolution image included).`;
  } else {
    msg.hidden = false; msg.className = "warnBox";
    const t = warnT;
    msg.innerHTML = `<div class="wt">▲ Image too large for a share link</div>` +
      (t && isFinite(t.total)
        ? `The ${t.label} copy would make the link <b>${t.total.toLocaleString()}</b> characters, over the ${LINK_LIMIT.toLocaleString()} limit (long links break in chat apps, email and QR codes).<br>`
        : t ? `The ${t.label} copy cannot fit a ${LINK_LIMIT.toLocaleString()}-character link at all (long links break in chat apps, email and QR codes).<br>` : "") +
      `If you copy this link anyway, it will be sent <b>without</b> the image and the chart will render with <b>no image</b> in its place.<br>` +
      `Fix: pick <b>Auto</b> or a smaller copy above — or <b>Download JSON</b>, which always keeps the full-resolution image.`;
  }
}
async function updateShareLink() {
  const seq = ++linkSeq;
  try { await refreshLinkImage(); }
  catch { if (state.image) state.image.link = null; } // never block the link itself
  let frag;
  try { frag = await encodeState({ ...state, view }); }
  catch (e) { $("status").textContent = e.message; return; }
  if (seq !== linkSeq) return; // a newer update superseded this one
  window.history.replaceState(null, "", "#" + frag);
  if (startupResolved) {
    try { localStorage.setItem("draftV3", JSON.stringify({ version: 3, frag, state, view })); } catch {}
  }
  if (skipStatusOnce) skipStatusOnce = false; // keep the link warning visible
  else $("status").textContent = `Share link ready (${frag.length} chars) — nothing is stored on a server.`;
}
$("imgLinkSize").addEventListener("change", e => {
  linkImgChoice = e.target.value;
  try { localStorage.setItem("linkImgChoice", linkImgChoice); } catch {}
  updateShareLink();
});
const copyEditorLink = async () => {
  await updateShareLink();
  await navigator.clipboard.writeText(linkFor(false));
  $("status").textContent = "Editor link copied — it opens this exact pinout, editable.";
};
const copyReadOnlyLink = async () => {
  await updateShareLink();
  await navigator.clipboard.writeText(linkFor(true));
  $("status").textContent = "Read-only link copied — it opens this pinout distraction-free, with Edit to change it.";
};
$("copyLink").addEventListener("click", copyEditorLink);
$("copyReadOnly").addEventListener("click", copyReadOnlyLink);
/* Read-Only nav: copy read-only link (icon only, check feedback) +
   download select SVG/PNG. */
{
  const btn = $("copyNavBtn"), orig = btn.innerHTML; let timer = null;
  btn.addEventListener("click", async () => {
    await copyReadOnlyLink();
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 12.5 5 5L20 6.5"/></svg>';
    btn.dataset.tip = "Copied";
    clearTimeout(timer);
    timer = setTimeout(() => { btn.innerHTML = orig; btn.dataset.tip = "Copy Read-Only Link"; }, 1600);
  });
  const dlBtn = $("downloadBtn");
  const openDownloadMenu = () => {
    // Same overlay case as Library: opened from the narrow nav
    // menu, the button sits inside that popup and is restored into
    // the hidden header row before positioning — anchor on the
    // menu button instead. Never triggers on wide.
    const anchor = popupEl?.contains(dlBtn) ? $("navMenuBtn") : dlBtn;
    showPopup(anchor, pop => {
      pop.classList.add("downloadPopup");
      pop.setAttribute("role", "menu");
      const mk = (id, label, fn) => {
        const b = document.createElement("button");
        b.type = "button"; b.id = id;
        b.setAttribute("role", "menuitem"); b.textContent = label;
        b.addEventListener("click", () => { closePopup(); fn(); });
        pop.appendChild(b);
      };
      mk("dlSvgNav", "Download SVG", downloadSvg);
      mk("dlPngNav", "Download PNG", downloadPng);
    }, {
      menuKey: "download", align: "right", liveAnchor: true,
      scroll: "move", globalEsc: true,
      isAnchorTarget: t => dlBtn.contains(t),
      onClose: () => dlBtn.setAttribute("aria-expanded", "false"),
    });
    dlBtn.setAttribute("aria-expanded", "true");
  };
  dlBtn.addEventListener("click", e => {
    e.stopPropagation();
    if (popupEl?._menuKey === "download") closePopup();
    else openDownloadMenu();
  });
}
/* ---------- Splitter: click-and-drag only ---------- */
{
  const main = document.querySelector("main"), sp = $("splitter");
  const saved = localStorage.getItem("panelW");
  if (saved) main.style.setProperty("--panelW",
    Math.max(350, Math.min(1000, +saved || 460)) + "px");
  let dragging = false;
  sp.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    dragging = true;
    sp.classList.add("drag"); sp.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  sp.addEventListener("pointermove", e => {
    if (!dragging || !(e.buttons & 1)) return; // hover never moves it
    const w = Math.min(1000, Math.max(350, innerWidth - e.clientX - 18));
    main.style.setProperty("--panelW", w + "px");
    localStorage.setItem("panelW", w);
  });
  const end = () => { dragging = false; sp.classList.remove("drag"); };
  sp.addEventListener("pointerup", end);
  sp.addEventListener("pointercancel", end);
  sp.addEventListener("lostpointercapture", end);
}

/* ---------- Read-Only: distraction-free chart ----------
   Brand + title/spec + copy-link/download icons + Edit remain; panel, splitter and header
   controls hide. Panel width (--panelW) is untouched, so Edit
   restores the exact editor layout. Esc or Ctrl/⌘+\\ exits;
   Ctrl/⌘+\\ also enters. (Supersedes Hide Panel; its stored
   panelHidden preference migrates to readOnly.) */
{
  const btn = $("panelBtn"), edit = $("editBtn");
  const apply = ro => {
    document.body.classList.toggle("readOnly", ro);
    document.documentElement.dataset.readOnly = ro ? "1" : "0";
    btn.setAttribute("aria-pressed", String(ro));
    try { localStorage.setItem("readOnly", ro ? "1" : "0");
          localStorage.removeItem("panelHidden"); } catch {}
    if (!ro && new URLSearchParams(location.search).get("view") === "readonly") {
      const url = new URL(location.href); url.searchParams.delete("view");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
  };
  apply(new URLSearchParams(location.search).get("view") === "readonly" ||
        (localStorage.getItem("readOnly") ??
         localStorage.getItem("panelHidden")) === "1");
  btn.addEventListener("click", () => apply(true));
  edit.addEventListener("click", () => apply(false));
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.code === "Backslash") {
      e.preventDefault();
      apply(!document.body.classList.contains("readOnly"));
    } else if (e.key === "Escape" && document.body.classList.contains("readOnly")
               && !document.querySelector(".blockPopup")) {
      apply(false);
    }
  });
}

(async () => {
  // Draft rescue: current drafts live under draftV3 {version:3,...}.
  // A pre-cleanup draft under "draft" is migrated once through
  // migrateLegacyState (the only compatibility shim), saved as
  // draftV3, and the old key removed — work in progress is not lost.
  // If migration fails the old draft is left untouched for rescue.
  let draft = null, draftError = null;
  try { draft = JSON.parse(localStorage.getItem("draftV3")); } catch {}
  if (!draft?.state) {
    let old = null;
    try { old = JSON.parse(localStorage.getItem("draft")); } catch {}
    if (old?.state) {
      try {
        draft = { version: 3, frag: old.frag || "",
          state: migrateLegacyState(old.state), view: old.view || "full" };
        localStorage.setItem("draftV3", JSON.stringify(draft));
        localStorage.removeItem("draft");
      } catch (e) { draftError = e; }
    }
  } else {
    try { draft.state = canonicalizeState(draft.state); }
    catch (e) { draftError = e; draft = null; }
  }
  const hashFrag = location.hash.replace(/^#/, "");
  const sameTab = sessionStorage.getItem("pinoutTab") === "1";
  sessionStorage.setItem("pinoutTab", "1");
  // Refresh in the same tab always restores the draft, whatever the hash
  // says; a shared link opened fresh (new tab) still loads the link.
  if (draft?.state && (sameTab || !hashFrag || hashFrag === draft.frag)) {
    load({ ...draft.state, view: draft.view || draft.state.view }); return;
  }
  if (location.hash.length > 4) {
    try { load(await decodeState(location.hash)); return; }
    catch (e) {
      // Old/damaged link: explicit error, and fall back to the saved
      // draft when there is one instead of overwriting it.
      load(draft?.state ? { ...draft.state, view: draft.view || draft.state.view }
                        : blankPart("SOP-16"));
      $("shareStep").open = true; skipStatusOnce = true;
      $("status").textContent = e.message +
        (draft?.state ? " Showing your saved draft instead." : " Showing a blank part instead.");
      return;
    }
  }
  // No draft and no link: land on the LM358 library part — a real,
  // finished chart in place of the retired embedded EXAMPLE. If the
  // library index or the part file cannot be fetched (offline,
  // file://), fall back to the blank SOP-16 start.
  const lm358 = (await libraryReady).find(c => c.part === "LM358");
  let landed = false;
  if (lm358) {
    try {
      load(await fetchLibraryPart(lm358));
      try { libraryJsons.add(designJson(state)); } catch {}
      landed = true;
    } catch {}
  }
  if (!landed) load(blankPart("SOP-16"));
  if (draftError) {
    $("shareStep").open = true; skipStatusOnce = true;
    $("status").textContent = `Your saved draft could not be migrated (${draftError.message}) It was left untouched in this browser.`;
  }
})();

/* Unified section headers: options live in the title bar when expanded
   (real controls, moved not copied); the info icon opens a floating
   help popup — never an inline area, content does not move. Clicks on
   header options/info must not toggle the section. */
{
  const HELP = {
    Part: "<b>Part</b> — name is the chart title, subtitle sits under it (empty = no space). Marking is the text printed on the body, one line each; ↻ rotates it. Spec is the strip under the pinout.",
    Package: "<b>Package</b> — type + package, preview, then Lead / Package / Marking colors (Marking Auto = white, black on White). The Orientation row shows for every package: the LRTB selector chooses which chart sides carry bands and the degree list turns the part — headers and connectors included (a 1-row header's Left/Right choice picks the strip edge its row sits on, in the part's own frame, and the degree list turns that with the part). On a defined IC package or connector, which pin sits on which side is the package's own and fixed; on an Image package — library boards included — and on your own Custom parts, the assignment starts from the package data and is yours to change in Pins. Custom = your own Pins / Body sizes in mm; the title-bar Auto button resets every custom field to its derived value. The Image type: Length / Width are the board's real size in mm and Pitch (mm) defines the pin row height — one scale for the rows and the image area — while Lead / Span are greyed out (an image area has no leads) and the body is Transparent unless you pick a colour (the photo is the body). Pin Header / Socket: the top row squeezes Type / Kind / Package into one row; the only size fields are Pitch and Lead Size (a named variant) or [1 | 2] × [N], Pitch and Lead Size (Custom), with Numbering under Pins — strip, post and socket sizes derive from the pitch, the pin 1 marker is always shown, and headers have no marking. Exposed pad is toggled in Pins (EP).",
    "Image Overlay": "<b>Image Overlay</b> — an image on the part; there is no mode to pick: on an IC package it is an overlay clipped inside the body (transparent artwork — own marking / internal structure); on the Image package type it fills the area defined by Length × Width (mm, scaled by the pitch) in the Package section. Fit = on an IC package, largest size inside the body keeping the ratio; on the Image type, the image height fills the area height exactly (width follows the ratio), so a board photo cropped to the board outline aligns at the entered Length × Width and Pitch. Stretch = fill both axes, Custom = your Scale % (X), Stretch Y % and Move X/Y in pt (math coordinates: +X right, +Y up; steppers ±1, Shift+arrow ±10, drag/wheel on the chart for coarse moves — dragging switches to Custom, which starts from the current Fit/Stretch geometry with Move at 0). At a diagonal Rotate angle, Fit shrinks the image by the exact factor that keeps its rotated outline inside the body/area. Opacity is a percent slider with the same control set as Scale and Stretch Y. The title-bar buttons mirror the image (Flip X / Flip Y, highlighted when on); the Centre button in the Move row centres it (Move back to 0, keeping Scale/Stretch). The − / + buttons at the ends of the Scale, Stretch Y and Opacity sliders step by 1%. Pin gaps in the Pins section line the rows up with a board photo's contacts.",
    "Function Sets": "<b>Function Sets</b> — colour groups you define; legend is built from sets actually used. Click centre to edit, drag to reorder legend, left ⧉ duplicate, right × remove. A set in use shows a plain lock and cannot be removed until its blocks are gone; the broom in the title bar cleans up all unused sets at once (asks first).",
    Pins: "<b>Pins</b> — one row per pin, blocks in definition order.<br>Centre click edit · drag move · left ⧉ duplicate · right × remove.<br>Click empty row for cursor · Space = spacer · type = new function.<br>+ add block · ↵ new row (× joins next row) · double-click empty space to add.<br>Badge ears duplicate/remove. Greyed pins exceed the package or have EP off; data is kept.<br>The number cell is the pin's display number — type any text (≤3 chars, empty = unnumbered); duplicates are flagged, not blocked. Pins are grouped by side in chart order, mirroring Orientation in Package — groups appear in a fixed order (Left, Bottom, Right, Top) and are exactly the sides the part has; on an Image package or your own Custom part, a selected side with no pins yet also shows, as a drop zone. In the + add-block popup, the Gap type (after Newline) adds a gap below that pin's row — it lands on the next pin in the side (a normal row holding Rows + mm settings; cumulative down its side) to line blocks up with a photo's contacts. Shift+Enter on a pin row adds a gap below it too — on the last row of a side it adds a trailing gap at that side's end. Drag a row by its ⠿ grip to reorder within its side. On an Image package or your own Custom part you can also drag a pin row into another side group to move the pin to that side, add a pin with the + in a side header, and remove one with the × at a row's right edge; on a defined IC package or connector the assignment is fixed, so rows stay in their side. Every group header carries a direction toggle beside the side name: the arrow shows the way the list's numbers run along that side on the chart, and the text beside it gives the side's first → last pin numbers — tap it to reverse that side only. Every side reads ascending until you flip it, and your flips are saved with the part. It changes only the editor list order — the chart and the pin data never move.",
    Display: "<b>Display</b> — chart theme, Package Width, fonts (B/I/U), Block Dimension. Layout diagram = chart areas in pt: margins and gaps are the small number boxes, switches show/hide Package, Legend, Spec, Pin Bands and Pin Numbers, ⇤/⇥ move Package and Legend/Spec. Pin Numbers is one switch for every package: on, each number sits on the lead where the package has leads, and in a circle with a leader line where it has none (perimeter pads, connectors, images); off, no numbers anywhere and the space goes to the function blocks. Brand sits in the title row.",
    Share: "<b>Share</b> — the link is the file; nothing is stored on a server. Editor link opens editable, read-only link opens distraction-free. JSON reopens with Import (nav bar) or drag-drop. With an IC image, a downscaled copy rides in the link while the whole link stays under 16,000 characters (Auto picks the largest that fits); when it cannot fit, a warning shows and the link goes out without the image — the JSON always keeps the full image. Verify against the datasheet.",
  };
  const pop = $("infoPop");
  let popBtn = null;
  const closeInfo = () => {
    pop.hidden = true;
    popBtn?.setAttribute("aria-expanded", "false");
    popBtn = null;
  };
  const placeInfo = () => {
    if (!popBtn) return;
    const r = popBtn.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(r.right - 300, innerWidth - 308)) + "px";
    const below = r.bottom + 8;
    pop.style.top = (below + pop.offsetHeight <= innerHeight - 8
      ? below : Math.max(8, r.top - pop.offsetHeight - 8)) + "px";
  };
  document.querySelectorAll(".hdrOpts").forEach(opts =>
    opts.addEventListener("click", e => e.stopPropagation()));
  document.querySelectorAll(".infoBtn").forEach(btn =>
    btn.addEventListener("click", e => {
      e.preventDefault(); e.stopPropagation();
      if (popBtn === btn) { closeInfo(); return; }
      closeInfo(); popBtn = btn;
      btn.setAttribute("aria-expanded", "true");
      pop.innerHTML = '<button type="button" class="x" aria-label="Close Help">×</button>' +
        HELP[btn.dataset.help];
      pop.hidden = false; placeInfo();
      pop.querySelector(".x").addEventListener("click", closeInfo);
    }));
  document.addEventListener("pointerdown", e => {
    if (popBtn && !pop.contains(e.target) && e.target !== popBtn &&
        !popBtn.contains(e.target)) closeInfo();
  }, true);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeInfo();
  });
  addEventListener("resize", placeInfo);
  $("panel").addEventListener("scroll", closeInfo, { passive: true });
  document.querySelectorAll("details.step").forEach(step =>
    step.addEventListener("toggle", closeInfo));
  $("addSetBtn").addEventListener("click", () => openLibraryPopup($("addSetBtn")));
  $("cleanupSetsBtn").addEventListener("click", openCleanupConfirm);
}

// Accordion: opening a step auto-collapses the others. The opened
// section is remembered (localStorage openSection, viewer preference
// only) so a page refresh keeps editing where you left off.
{
  const steps = [...document.querySelectorAll("details.step")];
  const titleOf = st => st.querySelector(".stepTitle").textContent.trim();
  let saved = null;
  try { saved = localStorage.getItem("openSection"); } catch {}
  if (saved && steps.some(st => titleOf(st) === saved))
    steps.forEach(st => { st.open = titleOf(st) === saved; });
  steps.forEach(step => {
    step.addEventListener("toggle", () => {
      if (!step.open) return;
      try { localStorage.setItem("openSection", titleOf(step)); } catch {}
      steps.forEach(other => { if (other !== step) other.open = false; });
    });
  });
}

/* Part textareas: regrow when width/visibility changes (example load
   while Part collapsed, splitter drag, section open) so no line clips. */
document.querySelectorAll("details.step").forEach(step =>
  step.addEventListener("toggle", () => requestAnimationFrame(growPartText)));
addEventListener("resize", growPartText);
if (typeof ResizeObserver !== "undefined")
  new ResizeObserver(() => growPartText()).observe($("panel"));

/* Pin keyboard navigation (Compact is the only density) */
{
  try { localStorage.removeItem("density"); } catch {}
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

/* ---------- Editor theme: Light / Dark / Auto ----------
   Viewer preference only: localStorage, never in the share link or JSON.
   The chart SVG stays light; only editor chrome follows the theme.
   The inline <head> script sets the initial theme before first paint. */
{
  const btn = $("themeBtn"), mq = matchMedia("(prefers-color-scheme: dark)");
  const order = ["auto", "light", "dark"];
  // Fixed 19px SVG icons (same as every other nav icon): a text glyph
  // changed size with font. Auto's filled half shows the
  // effective system scheme: right filled = system Dark, left = Light.
  const svg = inner => `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  const icon = {
    autoDark: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor" stroke="none"/>'),
    autoLight: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 0 0 17Z" fill="currentColor" stroke="none"/>'),
    light: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19"/>'),
    dark: svg('<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"/>'),
  };
  const apply = pref => {
    if (!order.includes(pref)) pref = "auto";
    const effective = pref === "auto" ? (mq.matches ? "dark" : "light") : pref;
    document.documentElement.dataset.themePref = pref;
    document.documentElement.dataset.theme = effective;
    btn.innerHTML = pref === "auto" ? icon[effective === "dark" ? "autoDark" : "autoLight"] : icon[pref];
    btn.dataset.tip = `Editor Theme: ${pref[0].toUpperCase() + pref.slice(1)}` +
      (pref === "auto" ? ` (system ${mq.matches ? "Dark" : "Light"})` : "");
    btn.setAttribute("aria-pressed", String(pref !== "auto"));
    btn.setAttribute("aria-label", `Editor Theme: ${pref[0].toUpperCase() + pref.slice(1)}` +
      (pref === "auto" ? `, currently ${effective}` : ""));
    try { localStorage.setItem("uiTheme", pref); } catch {}
  };
  apply(localStorage.getItem("uiTheme") || "auto");
  btn.addEventListener("click", () =>
    apply(order[(order.indexOf(document.documentElement.dataset.themePref) + 1) % 3]));
  mq.addEventListener?.("change", () => {
    if (document.documentElement.dataset.themePref === "auto") apply("auto");
  });
}

$("undoBtn").addEventListener("click", undo);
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
function syncPinSortBtn() {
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
  try { localStorage.setItem("pinSort", pinSort); } catch {}
  syncPinSortBtn();
  buildPins();
});
syncPinSortBtn();
$("redoBtn").addEventListener("click", redo);
document.addEventListener("keydown", e => {
  if (!(e.ctrlKey || e.metaKey)) return;
  const k = e.key.toLowerCase();
  if (k === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
  else if ((k === "z" && e.shiftKey) || k === "y") { e.preventDefault(); redo(); }
});

/* Colors Lead | Package | Marking: custom popup zones with a colour
   dot + name + chevron (native select cannot show a dot). Popup is
   the theme-dropdown language: dot + name + check, keyboard
   arrows/Home/End/Enter/Esc, flips up when space below is short. */
function openColorMenu(id, colors, key, def, label) {
  const btn = $(id);
  if (popupEl?._menuKey === "color:" + id) { closePopup(); return; }
  const cur = state.style?.[key] || def;
  showPopup(btn, pop => {
    pop.classList.add("colorPopup");
    pop.setAttribute("role", "listbox");
    pop.setAttribute("aria-label", label);
    const opts = [];
    for (const name of Object.keys(colors)) {
      const o = document.createElement("div");
      o.className = "colorOption" + (name === cur ? " on" : "");
      o.setAttribute("role", "option"); o.tabIndex = -1;
      o.setAttribute("aria-selected", String(name === cur));
      o.innerHTML = `<span class="colorDot" style="background:${dotBg(colors, name)}"></span>` +
        `<span class="colorName">${name}</span><span class="themeCheck">✓</span>`;
      o.addEventListener("click", () => pick(name));
      pop.appendChild(o); opts.push(o);
    }
    function pick(name) {
      state.style = { ...(state.style || {}), [key]: name };
      closePopup(); syncColorZones(); render(); btn.focus();
    }
    pop.addEventListener("keydown", e => {
      const i = opts.indexOf(document.activeElement);
      if (e.key === "Escape") { e.preventDefault(); closePopup(); btn.focus(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); opts[Math.min(opts.length - 1, i + 1)]?.focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); opts[Math.max(0, i - 1)]?.focus(); }
      else if (e.key === "Home") { e.preventDefault(); opts[0]?.focus(); }
      else if (e.key === "End") { e.preventDefault(); opts[opts.length - 1]?.focus(); }
      else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault(); if (i >= 0) pick(Object.keys(colors)[i]); }
    });
  }, {
    menuKey: "color:" + id, align: "left", liveAnchor: true,
    scroll: "close",
    isAnchorTarget: t => btn.contains(t),
    prep: pop => {
      const r = btn.getBoundingClientRect();
      pop.style.width = Math.max(r.width, 168) + "px";
    },
    onClose: () => btn.setAttribute("aria-expanded", "false"),
    focus: pop => (pop.querySelector(".colorOption.on") ||
      pop.querySelector(".colorOption"))?.focus(),
  });
  btn.setAttribute("aria-expanded", "true");
}
for (const zone of COLOR_ZONES)
  $(zone[0]).addEventListener("click", e => { e.stopPropagation(); openColorMenu(...zone); });
syncColorZones();

/* Custom tooltip only — native title is never used (it clips at the
   viewport edge and overlaps). Short labels only: nav icons, undo/redo,
   info icons, header switches, colour/type identity, and labels that
   are actually truncated (full text, nothing instructional). Block /
   set / cursor guidance lives in the section info-icon help.
   400ms delay so passing the mouse over the editor shows nothing. */
{
  const tip = $("tip"); let timer = null, anchor = null;
  const hide = () => { clearTimeout(timer); tip.hidden = true; anchor = null; };
  const truncatedText = el => {
    const cand = el.closest?.(".setChip,.fnChip,.themeOption,#navTitle,#navSpec");
    if (!cand) return null;
    const label = cand.querySelector(".chipLabel,.themeOptName") || cand;
    return label.scrollWidth > label.clientWidth + 1
      ? { el: cand, text: label.textContent.trim() } : null;
  };
  const show = (el, text) => {
    anchor = el; tip.textContent = text; tip.hidden = false;
    const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8)) + "px";
    tip.style.top = (r.bottom + 6 + h <= innerHeight - 8 ? r.bottom + 6 : r.top - h - 6) + "px";
  };
  const arm = e => {
    const tipped = e.target.closest?.("[data-tip]");
    const trunc = tipped ? null : truncatedText(e.target);
    const el = tipped || trunc?.el;
    if (!el || el === anchor) return;
    hide(); timer = setTimeout(() => show(el, tipped ? el.dataset.tip : trunc.text), 400);
  };
  document.addEventListener("mouseover", arm);
  document.addEventListener("focusin", arm);
  document.addEventListener("mouseout", e => { if (anchor && !anchor.contains(e.relatedTarget)) hide(); });
  document.addEventListener("focusout", hide);
  document.addEventListener("click", hide, true);
  document.addEventListener("scroll", hide, true);
  addEventListener("resize", hide);
}

/* ---------- Pin header/socket + IC image ---------- */
/* Simplified header config (2026-12-23): the top row squeezes
   Type / Kind / Package (layout D) while the Header family is
   active; the config is a single Pins group — Custom adds a
   [1|2] x [N] count, fixed variants show Pitch + Lead Size only —
   with Numbering under Pins in both states and every other size
   derived from the pitch. Marking colour is greyed out and the
   marking field disabled: a header has no body to print on.
   The pin 1 marker is always shown (no option). */
function syncHeaderCfg() {
  const h = state.pkgCustom?.header;
  // USB selected: the header field group hides with the rest —
  // choosing USB changed only the row, never the state.
  syncCtl($("headerCfg"), { hidden: usbActive() ||
    !(state.pkg === "Custom" && state.pkgCustom?.type === "HDR" && h) });
  const hdrFamily = pkgBranch === "connector";
  // The live header's kind is authoritative for the Kind select —
  // except in USB placeholder mode, where the select keeps USB.
  if (hdrFamily && h && connKind !== "usb") {
    connKind = h.kind;
    syncCtl($("hdrKindSel"), { value: connKind });
  }
  const mk = $("markingColor");
  syncCtl(mk, { disabled: hdrFamily, on: hdrFamily, cls: "off" });
  syncCtl($("marking"), { disabled: hdrFamily });
  syncCtl($("silkRotate"), { disabled: hdrFamily });
  if (!h) return;
  document.querySelectorAll("[data-hdr-rows]").forEach(b =>
    syncCtl(b, { on: +b.dataset.hdrRows === h.rows }));
  syncCtl($("hdrCountCell"), { hidden: !hdrCustomMode });
  syncCtl($("hdrCountLabel"), { hidden: !hdrCustomMode });
  syncCtl($("hdrPinsSeg"), { on: !hdrCustomMode, cls: "fixed" });
  syncCtl($("hdrPinsLabels"), { on: !hdrCustomMode, cls: "fixed" });
  if (hdrCustomMode)
    syncCtl($("hdrPerRow"), { value: h.positions, guardFocus: true });
  syncCtl($("hdrPitchMm"), { value: h.pitch, guardFocus: true });
  syncCtl($("hdrLead"),
    { value: h.kind === "socket" ? h.slot : h.head, guardFocus: true });
  document.querySelectorAll("[data-hdr-numbering]").forEach(b =>
    syncCtl(b, { on: b.dataset.hdrNumbering === h.numbering }));
  syncCtl($("hdrDerived"), { text: "Derived from pitch — " +
    `Strip ${h.stripW} × ${h.stripH} mm · ` +
    (h.kind === "socket" ? `Socket height ${h.socketH} mm` : `Post ${h.post} mm`) });
}
function updateHeader(patch, refillDims = false) {
  const c = state.pkgCustom; if (!c?.header) return;
  Object.assign(c.header, patch);
  if (refillDims) Object.assign(c.header, headerPreset(c.header.pitch),
    { stripW: c.header.pitch });
  // canonicalize derives body/span/lead/pins from the header config
  state = canonicalizeState(state);
  resizePins(state.pkgCustom.pins);
  syncHeaderCfg(); buildPins(); render();
}
document.querySelectorAll("[data-hdr-rows]").forEach(b =>
  b.addEventListener("click", () => updateHeader({ rows: +b.dataset.hdrRows })));
$("hdrKindSel").addEventListener("change", e => {
  if (pkgBranch === "ics") {
    // Family: the Package list narrows to the family's presets.
    pkgFamily = e.target.value;
    fillPkgVariants();
    $("pkg").dispatchEvent(new Event("change"));
    return;
  }
  // Connector Kind.
  connKind = e.target.value;
  if (connKind === "usb") { // row only: swap in the disabled slot
    fillPkgVariants(); syncCustomPkg(); syncHeaderCfg(); return;
  }
  if (state.pkg === "Custom" && state.pkgCustom?.header) {
    const h = state.pkgCustom.header;
    fillPkgVariants(`HDR-${h.rows}x${h.positions}`);
    updateHeader({ kind: connKind }); // re-kind the live header in place
    syncCustomPkg();
  } else {
    fillPkgVariants();
    $("pkg").dispatchEvent(new Event("change"));
    if (state.pkgCustom?.header && state.pkgCustom.header.kind !== connKind)
      updateHeader({ kind: connKind });
  }
});
bindNumField($("hdrPerRow"), { unit: "",
  get: () => state.pkgCustom?.header?.positions,
  set: v => updateHeader({ positions: Math.max(2, Math.min(40, v)) }),
  commit: () => syncHeaderCfg() });
bindNumField($("hdrPitchMm"), { unit: "mm",
  get: () => state.pkgCustom?.header?.pitch,
  // Pitch is the one driver: editing it re-derives every preset
  // dimension (head/slot/strip/post/socket height), as the old
  // pitch preset dropdown did. Complete numbers only (the helper
  // holds intermediate text like "2." instead of re-deriving
  // from a half-typed 2).
  set: v => { if (v > 0) updateHeader({ pitch: v }, true); },
  // Commit resync: a cleared/invalid field refills from the model
  // (syncHeaderCfg already skips the focused field while typing).
  commit: () => syncHeaderCfg() });
bindNumField($("hdrLead"), { unit: "mm",
  get: () => state.pkgCustom?.header?.kind === "socket"
    ? state.pkgCustom?.header?.slot : state.pkgCustom?.header?.head,
  set: v => { if (v > 0)
    updateHeader(state.pkgCustom.header.kind === "socket" ? { slot: v } : { head: v }); },
  commit: () => syncHeaderCfg() });
document.querySelectorAll("[data-hdr-numbering]").forEach(b =>
  b.addEventListener("click", () => updateHeader({ numbering: b.dataset.hdrNumbering })));

/* Image mode is implicit (2026-12-23): no Mode control. An image
   on an IC package renders as an overlay clipped inside the body;
   on the Image package type it renders in the defined area. No
   image bytes (e.g. a link without a copy) simply shows no image —
   there is no missing/error state anywhere. */
function syncImageCfg() {
  const im = state.image;
  syncCtl($("imgControls"), { hidden: !im });
  syncCtl($("imgName"), { value: im?.name || "" });
  syncCtl($("imgRemoveBtn"), { disabled: !im });
  syncCtl($("hdrImgChip"), { text: !im ? "No Image"
    : state.pkgCustom?.type === "IMG" ? "Image Area" : "Overlay" });
  if (!im) { // title-bar image buttons have nothing to act on
    for (const id of ["imgFlipXBtn", "imgFlipYBtn", "imgCentreBtn"])
      syncCtl($(id), { disabled: true, on: false, aria: "pressed" });
    return;
  }
  document.querySelectorAll("[data-img-fit]").forEach(b =>
    syncCtl(b, { on: b.dataset.imgFit === im.fit }));
  // Scale + Move only take effect in Custom fit (the renderer
  // ignores them in Fit/Stretch), so their rows show only there.
  // Values stay in state, untouched, while the rows are hidden.
  const custom = im.fit === "custom";
  syncCtl($("imgScaleRow"), { hidden: !custom });
  syncCtl($("imgStretchRow"), { hidden: !custom });
  syncCtl($("imgMoveRow"), { hidden: !custom });
  syncCtl($("imgMarking"), { value: im.marking });
  syncCtl($("imgRotate"), { value: String(im.rotate || 0) });
  syncCtl($("imgOpacity"),
    { value: Math.round((im.opacity ?? 1) * 1000) / 10, guardFocus: true });
  syncCtl($("imgOpacityRange"), { value: Math.round((im.opacity ?? 1) * 100) });
  syncCtl($("imgScalePct"),
    { value: Math.round((im.scale || 1) * 1000) / 10, guardFocus: true });
  syncCtl($("imgScaleRange"), { value: Math.round((im.scale || 1) * 100) });
  syncCtl($("imgScaleYPct"), { value: Math.round((im.scaleY ?? im.scale ?? 1) * 1000) / 10,
    guardFocus: true });
  syncCtl($("imgScaleYRange"),
    { value: Math.round((im.scaleY ?? im.scale ?? 1) * 100) });
  syncCtl($("imgPtX"), { value: Math.round(im.ptX || 0), guardFocus: true });
  syncCtl($("imgPtY"), { value: Math.round(im.ptY || 0), guardFocus: true });
  // Title-bar toggles (Flip X / Flip Y live in the section title
  // bar, the established expanded-only hdrOpts pattern): stateful
  // .on + aria-pressed, disabled without an image. Centre is part
  // of the Move control row (Item E) and is disabled the same way.
  for (const [id, on] of [["imgFlipXBtn", im.flipX], ["imgFlipYBtn", im.flipY]])
    syncCtl($(id), { on: !!on, aria: "pressed", disabled: false });
  syncCtl($("imgCentreBtn"), { disabled: false });
  syncCtl($("imgNote"), { text: im.data
    ? `Image loaded (${Math.round(im.data.length / 1024)} KB in JSON).` : "" });
}
function updateImage(patch) {
  if (!state.image) return;
  Object.assign(state.image, patch);
  syncImageCfg(); render();
}
/* Entering Custom (2026-12-23): Custom starts from the CURRENT
   mode's effective geometry — no jump, no re-fit. Move defaults
   to 0 (X = 0, Y = 0, offsets 0). From Stretch the image fills the
   box, so scale = scaleY = 1 reproduces it (Custom fills its box
   exactly). From Fit the displayed content is the contain result
   (IC body) or the height-driven result (Image area): with image
   aspect a and target-box aspect b, the content occupies the
   fractions fx = min(1, a/b), fy = min(1, b/a) of the box (area:
   fx = a/b, fy = 1) — those fractions become scale / scaleY. At a
   diagonal rotation the renderer's Fit additionally applies its
   rotated-bounding-box factor k (render.js imageEl), so the entry
   scales are multiplied by the same k: entering Custom at 45°
   keeps the exact displayed size. Without known image dims the
   entry falls back to scale = scaleY = 1. Scales clamp to the
   canonical 0.1..4 range, as everywhere. */
function customEntryPatch() {
  const im = state.image;
  const patch = { fit: "custom", scale: 1, scaleY: 1,
    offsetX: 0, offsetY: 0, ptX: 0, ptY: 0 };
  if (!im || im.fit !== "fit") return patch;
  const iw = im.iw, ih = im.ih;
  if (!(iw > 0 && ih > 0)) return patch;
  const a = iw / ih;
  let b, fx, fy;
  if (state.pkgCustom?.type === "IMG") {
    b = (state.pkgCustom.bodyW || 1) / (state.pkgCustom.bodyL || 1);
    fx = a / b; fy = 1;
  } else {
    const el = document.querySelector("#chart [data-ic-image]");
    if (!el) return patch;
    b = (+el.getAttribute("width") || 1) / (+el.getAttribute("height") || 1);
    fx = Math.min(1, a / b); fy = Math.min(1, b / a);
  }
  let k = 1;
  const rot = ((im.rotate || 0) % 360 + 360) % 360;
  if (rot % 90 !== 0) { // the renderer's diagonal-Fit factor
    const r = rot * Math.PI / 180,
          c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r)),
          cw = fx * b, ch = fy; // content size, box height = 1
    k = Math.min(1, b / (cw * c + ch * s), 1 / (cw * s + ch * c));
  }
  const clampS = v => Math.min(4, Math.max(0.1, Math.round(v * 10000) / 10000));
  patch.scale = clampS(fx * k); patch.scaleY = clampS(fy * k);
  return patch;
}
document.querySelectorAll("[data-img-fit]").forEach(b =>
  b.addEventListener("click", () => {
    const target = b.dataset.imgFit;
    if (target === "custom" && state.image && state.image.fit !== "custom")
      updateImage(customEntryPatch());
    else updateImage({ fit: target });
  }));
$("imgRemoveBtn").addEventListener("click", () => {
  state.image = null; syncImageCfg(); render(); });
$("imgBrowseBtn").addEventListener("click", () => $("imgFile").click());
// Natural size of an SVG from its viewBox (or width/height attrs):
// the aspect is all the renderer needs (Image-area height-driven
// Fit); raster uploads take the canvas size instead. The viewBox
// parse itself is format.js' svgViewBoxSize (audit #10); what is
// editor-only here is ROUNDING the size into the stored iw/ih and
// the width/height-attr fallback for viewBox-less files — the
// renderer's own fallback deliberately has neither.
function svgNaturalDims(text) {
  const size = svgViewBoxSize(text);
  if (size) return { iw: Math.round(size[0]), ih: Math.round(size[1]) };
  const w = String(text).match(/<svg[^>]*\swidth\s*=\s*"([\d.]+)"/),
        h = String(text).match(/<svg[^>]*\sheight\s*=\s*"([\d.]+)"/);
  if (w && h) return { iw: Math.round(+w[1]), ih: Math.round(+h[1]) };
  return {};
}
// SVG whitelist sanitize: strip metadata/scripts/handlers/href/url()
function sanitizeSvg(text) {
  const doc = new DOMParser().parseFromString(text, "image/svg+xml");
  const root = doc.documentElement;
  if (root.tagName !== "svg") throw new Error("Not an SVG file.");
  const okTags = new Set(["svg","g","path","circle","rect","line","polyline","polygon","ellipse","text","tspan"]);
  const okAttrs = /^(d|x|y|x1|y1|x2|y2|cx|cy|r|rx|ry|width|height|viewBox|fill|stroke|stroke-width|stroke-linecap|stroke-linejoin|stroke-dasharray|opacity|transform|font-family|font-size|font-weight|text-anchor|points)$/;
  const walk = el => {
    for (const child of [...el.children]) {
      if (!okTags.has(child.tagName)) { child.remove(); continue; }
      for (const a of [...child.attributes])
        if (!okAttrs.test(a.name) || /url\s*\(|javascript:/i.test(a.value))
          child.removeAttribute(a.name);
      walk(child);
    }
  };
  for (const a of [...root.attributes])
    if (!["viewBox","xmlns"].includes(a.name)) root.removeAttribute(a.name);
  root.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  walk(root);
  return new XMLSerializer().serializeToString(root);
}
$("imgFile").addEventListener("change", async e => {
  const file = e.target.files[0]; e.target.value = "";
  if (!file) return;
  if (!state.image) // Browse creates the image; mode stays implicit
    state.image = { data: "", name: "", fit: "fit", opacity: 1, scale: 1, scaleY: 1,
      offsetX: 0, offsetY: 0, ptX: 0, ptY: 0, rotate: 0,
      flipX: false, flipY: false, marking: "over" };
  try {
    let data, dims = {};
    if (/svg/.test(file.type) || /\.svg$/i.test(file.name)) {
      const clean = sanitizeSvg(await file.text());
      data = "data:image/svg+xml," + encodeURIComponent(clean);
      dims = svgNaturalDims(clean);
    } else {
      // downscale to <=1000px, WebP (PNG when transparency matters)
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
      const cv = document.createElement("canvas");
      cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
      const ctx = cv.getContext("2d"); ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
      const px = ctx.getImageData(0, 0, cv.width, cv.height).data;
      let alpha = false;
      for (let i = 3; i < px.length; i += 16) if (px[i] < 250) { alpha = true; break; }
      data = alpha ? cv.toDataURL("image/png") : cv.toDataURL("image/webp", 0.85);
      dims = { iw: cv.width, ih: cv.height };
      if (state.pkgCustom?.type !== "IMG" && !alpha)
        $("status").textContent = "Opaque image on an IC package — transparent background works best for marking/internal artwork.";
    }
    // A fresh upload starts centred + fitted (Fit mode, transform
    // identity); the user adjusts from there (the Move row's Centre
    // button re-centres it). Fit mode always renders against the
    // current area/body box, so Length/Width edits re-fit it.
    Object.assign(state.image, { data, name: file.name, fit: "fit",
      scale: 1, scaleY: 1, offsetX: 0, offsetY: 0, ptX: 0, ptY: 0, ...dims });
    syncImageCfg(); render();
  } catch (err) { $("status").textContent = "Image upload failed: " + err.message; }
});
for (const [id, key, num] of [["imgMarking","marking"],
    ["imgRotate","rotate",1]])
  $(id).addEventListener("input", e =>
    updateImage({ [key]: num ? +e.target.value : e.target.value }));
/* Opacity is a PERCENT control (Mingjie 2026-12-23): the same
   control set as Scale / Stretch Y — slider, % field and the
   steppers further below — while the model stays 0..1. The field
   shows percent (one decimal max, like the Scale field) and
   keeps the typed-float discipline: complete numbers only (the
   helper holds intermediate text — the old write-on-every-
   keystroke handler silently set opacity 0 when the field was
   cleared). Commit resyncs the field from the model. */
bindNumField($("imgOpacity"), { unit: "%",
  get: () => state.image ? Math.round((state.image.opacity ?? 1) * 1000) / 10 : undefined,
  set: v => updateImage({ opacity: Math.min(1, Math.max(0, v / 100)) }),
  commit: () => syncImageCfg() });
$("imgOpacityRange").addEventListener("input", e =>
  updateImage({ opacity: Math.min(1, Math.max(0, (+e.target.value || 0) / 100)) }));
/* Precise image controls: Scale % (slider + field) and Move X/Y in
   pt (chart units, math coordinates: +X right, +Y up). Steppers
   step 1 (the field's step), Shift+arrow steps 10. Drag on the
   photo and wheel-over-photo write back here. */
bindNumField($("imgScalePct"), { unit: "%",
  get: () => state.image ? Math.round((state.image.scale || 1) * 1000) / 10 : undefined,
  set: v => { if (v > 0)
    updateImage({ scale: Math.min(4, Math.max(0.1, v / 100)) }); },
  commit: () => syncImageCfg() });
$("imgScaleRange").addEventListener("input", e =>
  updateImage({ scale: Math.min(4, Math.max(0.1, (+e.target.value || 100) / 100)) }));
/* Stretch Y: the independent Y scale (Custom only). Scale % is the
   X scale; Stretch Y % is the Y scale — together they set the
   Custom box the image fills exactly, so the aspect can be
   changed deliberately. Wired like Scale % (helper + slider). */
bindNumField($("imgScaleYPct"), { unit: "%",
  get: () => state.image ? Math.round((state.image.scaleY ?? state.image.scale ?? 1) * 1000) / 10 : undefined,
  set: v => { if (v > 0)
    updateImage({ scaleY: Math.min(4, Math.max(0.1, v / 100)) }); },
  commit: () => syncImageCfg() });
$("imgScaleYRange").addEventListener("input", e =>
  updateImage({ scaleY: Math.min(4, Math.max(0.1, (+e.target.value || 100) / 100)) }));
/* Fine steppers (Item E): ONE reusable pattern for the slider rows
   — the − / + buttons at the ends of the percent sliders step the
   value by exactly 1 percentage point (the fine step; the sliders
   and number fields stay in sync through updateImage ->
   syncImageCfg). Scale / Stretch Y clamp to the canonical
   10..400% range, like their sliders and fields; Opacity (same
   control set, Mingjie 2026-12-23) clamps to its own 0..100%. */
function bindPctSteppers(minusId, plusId, get, set, min = 10, max = 400) {
  const stepBy = dir => { if (!state.image) return;
    const cur = Math.round((get() ?? 1) * 1000) / 10;
    set(Math.min(max, Math.max(min, Math.round((cur + dir) * 10) / 10))); };
  $(minusId).addEventListener("click", () => stepBy(-1));
  $(plusId).addEventListener("click", () => stepBy(1));
}
bindPctSteppers("imgScaleMinus", "imgScalePlus",
  () => state.image?.scale, v => updateImage({ scale: v / 100 }));
bindPctSteppers("imgScaleYMinus", "imgScaleYPlus",
  () => state.image?.scaleY ?? state.image?.scale, v => updateImage({ scaleY: v / 100 }));
bindPctSteppers("imgOpacityMinus", "imgOpacityPlus",
  () => state.image?.opacity, v => updateImage({ opacity: v / 100 }), 0, 100);
for (const [id, key] of [["imgPtX", "ptX"], ["imgPtY", "ptY"]])
  bindNumField($(id), { unit: "pt",
    get: () => state.image?.[key],
    // Complete numbers only: a lone "-" used to write 0 to the
    // model (the image jumped) before the digits arrived.
    set: v => updateImage({ [key]: Math.max(-4000, Math.min(4000, Math.round(v))) }),
    commit: () => syncImageCfg() });
for (const id of ["imgPtX", "imgPtY", "imgScalePct", "imgScaleYPct", "imgOpacity"])
  $(id).addEventListener("keydown", e => {
    if (!e.shiftKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    e.preventDefault(); e.stopPropagation();
    const dir = e.key === "ArrowUp" ? 1 : -1;
    e.target.value = stepNumText(e.target.value,
      10 * (parseFloat(e.target.step) || 1), dir);
    e.target.dispatchEvent(new Event("input", { bubbles: true }));
  });
/* Image buttons (2026-12-23): Flip X / Flip Y are stateful
   toggles in the section title bar; Centre is part of the Move
   control (Item E, in the Move row beside the X/Y fields) — it
   resets Move to 0 and centres the image, keeping the current
   scale / stretch ratio and fit mode (it is NOT the old
   Centre & Fit reset). */
$("imgFlipXBtn").addEventListener("click", () => {
  if (state.image) updateImage({ flipX: !state.image.flipX }); });
$("imgFlipYBtn").addEventListener("click", () => {
  if (state.image) updateImage({ flipY: !state.image.flipY }); });
$("imgCentreBtn").addEventListener("click", () => {
  if (state.image) updateImage({ offsetX: 0, offsetY: 0, ptX: 0, ptY: 0 }); });
// Drag the photo itself = coarse move in pt; wheel over it = scale.
// Both write back into the precise Scale/Move fields (updateImage
// syncs them), so precision is never lost. Dragging implies the
// user is placing the image by hand, so it switches Fit to Custom
// (in Fit/Stretch the transform is ignored by the renderer).
// Move uses math coordinates: dragging up increases Y.
$("chart").addEventListener("pointerdown", e => {
  if (!e.target.closest?.("[data-ic-image]") || !state.image?.data) return;
  e.preventDefault();
  if (state.image.fit !== "custom") updateImage(customEntryPatch());
  const svg = $("chart").querySelector("svg");
  const toSvg = ev => new DOMPoint(ev.clientX, ev.clientY)
    .matrixTransform(svg.getScreenCTM().inverse());
  const start = toSvg(e), ptX0 = state.image.ptX || 0, ptY0 = state.image.ptY || 0;
  const move = ev => {
    const p = toSvg(ev);
    updateImage({ ptX: Math.round(ptX0 + p.x - start.x),
                  ptY: Math.round(ptY0 - (p.y - start.y)) });
  };
  const up = () => { removeEventListener("pointermove", move);
                     removeEventListener("pointerup", up); };
  addEventListener("pointermove", move); addEventListener("pointerup", up);
});
$("chart").addEventListener("wheel", e => {
  if (!e.target.closest?.("[data-ic-image]") || !state.image?.data) return;
  e.preventDefault();
  if (state.image.fit !== "custom") updateImage(customEntryPatch());
  // Wheel zoom is uniform: scaleY follows scale by the same ratio,
  // so a deliberate stretch ratio survives a zoom.
  const s0 = state.image.scale || 1,
        y0 = state.image.scaleY ?? s0,
        s = Math.min(4, Math.max(0.1, Math.round((s0 + (e.deltaY < 0 ? 0.01 : -0.01)) * 1000) / 1000));
  updateImage({ scale: s,
    scaleY: Math.min(4, Math.max(0.1, Math.round(y0 * s / s0 * 1000) / 1000)) });
}, { passive: false });
// (Anchor-dot dragging removed with the unified gap model: image
// alignment is gaps + Scale/Offset only, no dots on the chart.)

// Every static numeric field was wrapped by its bindNumField
// call above (unit/tag); font rows wrap in buildFontRows; Layout
// numbers get the overlay stack here.
wrapLayoutNums();
render();
