import { CP_REFERENCE, DEFAULT_SETS, LEAD_COLORS, MARKING_COLORS, PKG_COLORS, blankPart, ensurePackage, epOf, pin0DefinedFor, fallbackSet, loadPackageIndex, pkgById, pkgPinCount } from "./data.js";
import { SIDE_KEYS, bodyDimsOf, defaultSidesOf, orientDefault, orientOf, rotateSideKeys, selSidesOf, sideCapability } from "./model.js";
import { DEFAULT_SPACING, canonicalizeState, fmtNum, parseNumText, stepNumText } from "./format.js";
import { decodeState } from "./codec.js";
import { storeGet, storeRemove, storeSet } from "./storage.js";
import { pkgOf, renderPackagePreview, renderSVG } from "./render.js";
import { brandGroup, brandStackH, brandStackW, brandStackedGroup, brandWidth } from "./brand.js";
import { closePopup, popupEl, positionPopup, showConfirm, showPopup } from "./editor/popups.js";
import { makeColorControl } from "./editor/colorctl.js";
import { buildPins, caret, resetPinSortSession, setCaret, sortGroupsFixed, syncPinSortBtn } from "./editor/pins.js";
import { buildSets, openCleanupConfirm, openLibraryPopup, setSelectedSet, syncCleanupBtn } from "./editor/sets.js";
import { classifyPkg, designJson, examplesBtn, fetchLibraryPart, fillMidSel, fillPkgVariants, growMarking, initPackageFields, libraryJsons, libraryReady, pkgBranch, syncCustomPkg, syncHeaderCfg } from "./editor/package.js";
import { initImageFields, svgNaturalDims, syncImageCfg, syncImgFields } from "./editor/image.js";
import { buildFontRows, growPartText, growSpec, initLayoutFields, syncLayoutChart } from "./editor/layout.js";
import { syncThemePicker } from "./editor/theme-picker.js";
import { download, updateShareLink } from "./editor/files.js";

export function $(id) { return document.getElementById(id); }
export const DD_SVG = `<svg class="ddSvg" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#ddChevPath"/></svg>`;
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
   - events: "none": no listeners; the returned read() gives
     the same commit parse, for a caller that commits manually
     (no current caller — the block popup's gap fields, its last
     user, were removed with the popup's Offset type, B31).
   get() supplies the model value: stepFieldBy steps FROM it when
   the field text is intermediate (stepNumText's fallback), so a
   stepper click mid-type can no longer restart from 0.
   unit/tag wrap the field in the unified [value | +/- | unit]
   control (makeNumCtl) when given; fields whose unit is a
   separate label (gap rows) or the layout overlay stack (.sp)
   omit them. */
const NUM_GET = new WeakMap();
/* Opt-in stepper floor: bindNumField's `min` registers a value
   stepFieldBy's rewritten text never crosses, so the +/- buttons
   stop AT the floor instead of stepping past it. Only the Fonts
   size rows register one (5 pt, 2026-12-27); every other field
   steps exactly as before. Typed values are the caller's own
   set/commit business, not this hook's. */
const NUM_MIN = new WeakMap();
export const readNumField = (input, fallback = 0) => {
  const v = parseNumText(input.value);
  if (v !== null) return v;
  const f = parseFloat(input.value);
  return Number.isFinite(f) ? f : fallback;
};
export function bindNumField(input, { get, set, step, unit, tag, min,
    events = "input", commit } = {}) {
  if (step != null) input.step = step;
  if (get) NUM_GET.set(input, get);
  if (min != null) NUM_MIN.set(input, min);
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
  let t = stepNumText(input.value, parseFloat(input.step) || 1, dir,
    NUM_GET.get(input)?.());
  const mn = NUM_MIN.get(input);
  if (mn != null) { const v = parseNumText(t); if (v !== null && v < mn) t = fmtNum(mn); }
  input.value = t;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
};
/* ---------- state→DOM sync: ONE mechanism (duplication audit
   #14) ---------- The editor's sync functions (syncColorZones,
   syncUndoButtons, syncEpControls, syncRemapControl,
   syncCleanupBtn, syncCustomPkg,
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
   theme swatch's outerHTML) and style geometry (the Layout
   diagram's grid / flex writes). */
export function syncCtl(el, spec) {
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
  // Toggle (Mingjie 2026-12-24: "Tapping the menu button does
  // nothing" on his iPhone — the button was inert there while the
  // same code works in desktop/touch emulation). The tap's
  // synthesized click is the one event iOS Safari gates behind
  // its hover / double-tap-zoom handling; pointer events fire
  // straight from the touch, so a touch/pen pointerup toggles
  // too, and the stamp keeps the click that still follows it
  // from toggling straight back. Mouse keeps the click path
  // alone, so desktop behaviour is unchanged.
  let navToggleAt = 0;
  const toggleNavMenu = () => {
    const now = Date.now();
    if (now - navToggleAt < 300) return;
    navToggleAt = now;
    popupEl?._menuKey === "navMenu" ? closePopup() : openNavMenu();
  };
  btn.addEventListener("click", toggleNavMenu);
  btn.addEventListener("pointerup", e => {
    if (e.pointerType === "touch" || e.pointerType === "pen") toggleNavMenu();
  });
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
/* Colour zones (format rollout C4, 2026-12-25): since C3 the
   state carries the paint itself (hex / null / "none" / gradient),
   so a zone's default below is the default PAINT and a control
   writes paints, never names. The data.js tables survive as the
   preset list + the legacy name map's source.
   Shared control (2026-12-25, Mingjie: "use exactly the same
   color popup with function set color fields for
   lead/package/marking"): the zones are built by
   editor/colorctl.js's makeColorControl — the function sets'
   own control — configured per zone: presets = the zone's
   table (its common colours, in table order), nameOf names the
   preset whose paint the state holds (an IMG part's "none"
   names itself Transparent through the table — the old IMG
   special case, subsumed), seed = the hex the native picker
   starts from when the current paint is a special. */
export const COLOR_ZONES = [["leadColor", LEAD_COLORS, "leadColor", "#c0c0c0", "Lead Color"],
                     ["pkgColor", PKG_COLORS, "pkgColor", "#111111", "Package Color"],
                     ["markingColor", MARKING_COLORS, "markingColor", null, "Marking Color"]];
export const colorNameOf = (colors, value) => {
  for (const [name, v] of Object.entries(colors)) if (v === value) return name;
  return null;
};
export const dotBg = value => value === null
  ? "linear-gradient(135deg,#111 50%,#fff 50%)"
  : value === "none"
    ? "repeating-conic-gradient(#c9d2d9 0% 25%, #ffffff 0% 50%) 0 0/8px 8px"
  : value === "url(#leadGrad)"
    ? "linear-gradient(180deg,#f6e27a,#d4af37 45%,#aa771c 55%,#f6e27a)"
    : value;
const ZONE_PICKER_SEED = { leadColor: "#d4a017", pkgColor: "#111111",
  markingColor: "#ffffff" };
export const colorZoneCtls = {}; // zone id -> the shared control element
export function buildColorZones() {
  for (const [id, colors, key, def, label] of COLOR_ZONES) {
    const mount = $(id); if (!mount) continue;
    const ctl = makeColorControl({
      label: label.replace(/ Color$/, ""),
      get: () => state.style?.[key] ?? def,
      set: v => { state.style = { ...(state.style || {}), [key]: v }; render(); },
      presets: Object.entries(colors).map(([name, value]) => ({ name, value })),
      nameOf: v => colorNameOf(colors, v),
      seed: ZONE_PICKER_SEED[key],
      bgOf: dotBg,
    });
    mount.appendChild(ctl);
    colorZoneCtls[id] = ctl;
  }
}
export function syncColorZones() {
  // Lead Color is disabled for image packages (2026-12-24,
  // Mingjie): an image part has no leads to colour (the renderer
  // draws none), so the zone greys out like every other disabled
  // control; the stored value is kept and returns with the next
  // non-image part. The gate is the package's img kind, so
  // catalogue boards (ESP32/Pico/Arduino) disable it too, not
  // just Custom IMG. (The header family's marking gate is
  // package.js's, through the same setOff.)
  colorZoneCtls.leadColor?.setOff(!!pkgOf(state)?.img);
  for (const ctl of Object.values(colorZoneCtls)) ctl.repaint();
}
export let state = canonicalizeState(blankPart("SOP-16"));
export let prevPkg = state.pkg; // editor-only: seeds Custom package, never saved
// Cross-module writes go through setters (ES module imports are
// read-only bindings); each setter sits beside the state it writes.
export const setState = s => { state = s; };
export const setPrevPkg = p => { prevPkg = p; };
export let startupResolved = false; // draft writes wait until startup load decides
/* Audit #3: a draft is written only after the first user edit.
   load() clears this; snapshot() sets it when a render records a
   state change beyond the load's baseline snapshot (every editor
   mutation funnels through render -> snapshot, so that diff IS the
   edit signal — caret moves and unchanged renders record nothing).
   restore() (undo/redo) and the Remap view toggle set it directly:
   both are user actions on the current design whose change load /
   the restoring flag would otherwise hide from snapshot(). */
export let draftEdited = false;
let draftArmSuspend = 0; // programmatic post-load renders (image-dims backfill) must not arm
export let view = "full", query = "", linkTimer = null, skipStatusOnce = false;
/* Measurements overlay (Layout toggle, 2026-12-27): a UI-only
   flag, deliberately NOT chart state — share links and the
   draft never carry it, and only render() below passes it to
   renderSVG, so exports never see the overlay. */
export let measureMode = false;
export const setMeasureMode = v => { measureMode = v; };
export const setSkipStatusOnce = v => { skipStatusOnce = v; };
/* The ONE draft write (audit Batch D #2): render() passes the
   current hash frag; files.js's updateShareLink passes the frag
   it just encoded. Same gate (#3), same payload, one site — the
   two copies this replaces differed only in where their frag
   came from. (The startup legacy-migration write further down
   is a separate one-time rescue, not this routine save.) */
export function saveDraft(frag) {
  if (!startupResolved || !draftEdited) return; // audit #3: render alone never saves
  // B4R (Bug Bundle 2): the draft carries its write time — the
  // startup precedence between the draft and the open-part
  // record below is "the newer claim wins" (see the init block).
  storeSet("draftV3", JSON.stringify({ version: 3, frag, state, view, ts: Date.now() }));
}
/* Bug Bundle 2, B4R: the OPEN-PART record — which part is open
   right now, persisted SYNCHRONOUSLY at every load() and again
   (with its frag) at every link refresh (updateShareLink in
   files.js). It replaces Bug Bundle 1's sessionStorage mirror,
   which failed Mingjie's refreshes two ways (2026-12-26 15:37 /
   15:40 / 15:52 reports, reproduced in the bundle record): the
   mirror was written only by the debounced, async link refresh,
   so a refresh inside the ~350ms-plus-encode window after a
   load read a stale (or, in a clean profile, absent) record;
   and sessionStorage dies with the tab, so a browser that
   reloads by recreating its web view (in-app browsers) lost it
   entirely. The record lives in localStorage like the draft,
   is written the moment a part loads — before any debounce —
   and load() clears the previous part's hash frag at the same
   moment, so at any refresh the persisted state is either the
   current part's record or the current part's own link, never
   an earlier part's. It is NOT the draft: opening a part is
   not editing it (audit #3 stands — the draft stays edit-gated
   in draftV3); the record simply names the open part. */
export function saveOpenPart(frag = null) {
  storeSet("openPartV1", JSON.stringify(
    { version: 1, frag, state, view, ts: Date.now() }));
}
/* Errors surface (audit B3): an error written only to #status sits
   inside the usually-closed Share section, where nobody sees it
   ("Image upload failed" was the audit's example). Every error
   report goes through this one helper instead: it opens the Share
   section so the message is on screen, and skipStatusOnce keeps
   the next routine "Share link ready" refresh from overwriting it
   before it is read. Success and info messages keep writing
   #status directly and stay in the Share section, exactly as
   before (Mingjie 2026-12-22: Share status in the Share section,
   the header stays clean). The user dismisses an error the way
   they dismiss anything in the panel: read it and carry on — the
   next status write replaces it, and the section closes by hand. */
export const showError = msg => {
  $("shareStep").open = true; skipStatusOnce = true;
  $("status").textContent = msg;
};
export const layoutPct = 30; // Package column fixed 30% of Layout diagram (never dynamic)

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
export function groupedColors() {
  // Flat ordered list (no label rows in the menu — "just colors"):
  // families in COLOR_FAMILIES order, light -> dark inside each
  // family; the 7 neutrals land in the first row of the 7-wide grid.
  const groups = new Map(COLOR_FAMILIES.map(f => [f, []]));
  for (const c of COLORS) groups.get(colorFamily(c)).push(c);
  for (const list of groups.values())
    list.sort((a, b) => hslOf(b)[2] - hslOf(a)[2]); // light -> dark
  return [...groups.values()].flat();
}
export const setOf = name => (state.sets || []).find(s => s.name === name)
  || fallbackSet(name);

/* Undo/redo: snapshot state on every change (typing coalesced) */
export let history = [], historyIdx = -1, restoring = false, lastSnapAt = 0, caretHistory = [];
export const setLastSnapAt = v => { lastSnapAt = v; };
function snapshot() {
  if (restoring) return;
  const json = JSON.stringify(state), now = Date.now();
  if (history[historyIdx] === json) return;
  // The first snapshot after a load (empty history) is the loaded
  // state itself, not an edit; anything recorded past it is one.
  if (history.length && !draftArmSuspend) draftEdited = true;
  if (now - lastSnapAt < 700 && historyIdx === history.length - 1 && historyIdx > 0)
  { history[historyIdx] = json; caretHistory[historyIdx] = caret ? {...caret} : null; }
  else {
    history = history.slice(0, historyIdx + 1);
    caretHistory = caretHistory.slice(0, historyIdx + 1); // audit B2: truncate with history, or a later restore reads a discarded branch's caret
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
export function restore(idx) {
  if (idx < 0 || idx >= history.length) return;
  historyIdx = idx; restoring = true;
  draftEdited = true; // undo/redo is a user edit (audit #3): the restored state is the draft now
  state = canonicalizeState(JSON.parse(history[idx])); setCaret(caretHistory[idx] ? {...caretHistory[idx]} : caret);
  closePopup(); buildEditor();
  restoring = false; syncUndoButtons();
}
export const undo = () => restore(historyIdx - 1);
export const redo = () => restore(historyIdx + 1);

/* Exposed pad: property of the existing package (outline identical
   with/without EP). ONE option (2026-12-22 merge): "Show Exposed Pad
   (EP / Pin 0)" = state.ep, shown when the package has EP (optional
   or inherent DFN/WSON/QFN) or Pin 0 data exists. On creates Pin 0
   (GND) if missing and shows it; off hides Pin 0 from the chart.
   Pin 0 row rule: row visible only if EP checked OR row has a
   function/block (then greyed, data kept); empty + unchecked the
   row is hidden and pruned. EP is not drawn in the footprint. */
export function currentEp() {
  if (state.pkg === "Custom")
    return epOf({ ep: state.pkgCustom?.ep });
  return epOf(pkgById(state.pkg));
}
// THE pin-0 definition (EP build, 2026-12-26): one rule with
// data.js pin0DefinedFor and format.js epAvailable — pin 0 is
// defined iff the package carries `ep` (EP present, a boolean
// since the EP consistency build) OR a sequence places pin 0
// (a Custom part's own pin-0 row with content also defines it).
// A bare package TYPE never synthesises one. The EP toggle is
// enabled iff pin 0 is defined.
export function pin0Defined() {
  return pin0DefinedFor(pkgOf(state), state);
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
export function pruneEmptyPin0() {
  if (!state.ep)
    state.pins = state.pins.filter(p => p.n !== 0 || p.rows.flat().length);
}
export function syncEpControls() {
  // Single merged option; shown iff pin 0 is DEFINED (the one
  // definition — ep flag or sequence placement), e.g. hidden
  // for 74HC00 DIP-14, which has neither.
  syncCtl($("epToggle"),
    { hidden: !pin0Defined(), on: !!state.ep, aria: "pressed" });
}
/* Show Remapping Functions greyed out when no remapping function is
   defined anywhere (kind "r" block); toggling would change nothing. */
function syncRemapControl() {
  const has = state.pins.some(p => p.rows?.flat().some(b => b.kind === "r"));
  syncCtl($("noRemapView"), { disabled: !has,
    tip: has ? "Show Remapping Functions" : "No remapping functions" });
}
/* The Remap button's pressed state (aria-pressed + .on, from
   the module view): written in ONE place (audit Batch D #2) —
   load, buildEditor and the toggle's own click handler all
   reflect the view through here. */
function syncRemapView() {
  $("noRemapView").setAttribute("aria-pressed", String(view === "full"));
  $("noRemapView").classList.toggle("on", view === "full");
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
// Toggling an edge writes state.sides (PART frame — the stored
// selection names the part's edges and turns with it, see
// selSidesOf in model.js; canonical order; the class default —
// { left, right }, or all four for a square-family quad — stored
// as the field's absence) and clears the
// sideOrder4 drag overrides made under the old selection. The
// last selected side cannot be switched off. Orientation writes
// state.orient (class default stored as absence) and clears BOTH
// drag overrides — they name chart edges of the old orientation.
// The ONE pressable decision for a side toggle (2026-12-24,
// completing the side-capability fix): a side is pressable
// exactly when the capability model calls it "free" — an image
// package's sides, a capable side that carries no pins, a
// 1-row header's pick alternatives. "off" (the package's nature
// gives the side no pins, ever) and "locked" (pinned on a known
// package) are never pressable, and the diamond family forces
// its pair with the selector disabled outright. syncSidesRow
// paints the toggles' disabled state from this decision and
// the click handler refuses by it, so the decision is enforced
// where the click lands, not only where the toggle is painted.
export function sideToggleEnabled(pkg, state, key) {
  if (orientOf(pkg, state).family === "diamond") return false;
  return sideCapability(pkg, state).cap[key] === "free";
}
function syncSidesRow() {
  const row = $("sidesRow");
  const pkg = pkgOf(state);
  const o = orientOf(pkg, state);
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
  // The toggles read the ONE capability model (sideCapability in
  // model.js, derived from the package's nature): a "locked"
  // side is disabled ON, an "off" side — one the package's
  // nature never gives pins (a two-side style's cross pair, a
  // 1-row header's top/bottom) — is disabled OFF, and a "free"
  // side is live and reads the selection. A 1-row header is the
  // pick: its two long sides are the free alternatives, exactly
  // one of them on (the pick itself, from the resolved package),
  // at every orientation — the chart-frame selection selSidesOf
  // computes for multi-side parts is NOT the pick and must not
  // drive these toggles (it defaults to { left, right } and
  // unions in the rotated column's chart side, which lit up two
  // or three "on" sides for a one-sided part and disabled the
  // pick itself at 0°/180° — Mingjie's 2026-12-24 08:46 report).
  const cm = sideCapability(pkg, state);
  row.querySelectorAll(".sideEdge").forEach(b => {
    const key = b.dataset.side, c = cm.cap[key];
    const on = o.family === "diamond"
      ? key === "left" || key === "right"
      : cm.kind === "hdr1" ? key === cm.pick
      : c === "locked" || (c === "free" && eff.has(key));
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
    b.disabled = !sideToggleEnabled(pkg, state, key);
    // A toggle that cannot be pressed must not ANSWER a press
    // either (Mingjie 2026-12-24 10:10: a DIP's disabled Bottom
    // still showed its "Bottom Side" tip while pressed, so it
    // felt clickable). The custom tooltip is armed by a delegated
    // document mouseover, and a touch tap's synthesized mouseover
    // targets even a disabled button, so the tip follows the
    // SAME pressability decision as the disable: pressable
    // toggles carry their "… Side" tip, the rest carry none.
    // (The stylesheet's :disabled rule likewise suppresses the
    // tap highlight — see .sideEdge:disabled in style.css.)
    if (b.disabled) b.removeAttribute("data-tip");
    else b.dataset.tip = `${cap(key)} Side`;
  });
  // The readout lists the selected sides in the FIXED sequence
  // Left -> Bottom -> Right -> Top (2026-12-24 side-order
  // bundle, Mingjie's ruling) — the same order the Pins editor's
  // groups appear in (sortGroupsFixed). A 1-row header names its
  // pick (the part-frame side the row sits on).
  $("sideSelText").textContent = o.family === "diamond"
    ? "Left + Right"
    : cm.kind === "hdr1" ? `${cap(cm.pick)} only`
    : ["left", "bottom", "right", "top"].filter(k => eff.has(k)).map(cap).join(" + ");
}
// Rotation fix (L=W rule): a live body edit that makes a quad
// part rectangular migrates a stored diamond step DOWN to the
// preceding square step, so the state the editor holds is the
// step it shows (canonicalizeState does the same on load, and
// orientOf clamps either way — this keeps the stored field
// honest, drag overrides included).
export function migrateOrientLW() {
  if (!Number.isInteger(state.orient) || state.orient % 2 === 0) return;
  const pkg = pkgOf(state);
  if (pkg?.sides !== 4) return;
  const d = bodyDimsOf(pkg);
  if (d && d[0] !== d[1]) {
    const step = state.orient - 1;
    if (step === orientDefault(pkg)) delete state.orient; else state.orient = step;
  }
}
function setOrient(step) {
  const pkg = pkgOf(state);
  const def = orientDefault(pkg);
  if (step === def) delete state.orient; else state.orient = step;
  // The diamond family forces { left, right }: drop any stored
  // selection on entry so the state stays honest.
  if (pkg?.sides === 4 && step % 2 === 1) delete state.sides;
  buildPins(); render();
}
$("orientSel").addEventListener("change", () => setOrient(+$("orientSel").value));
$("sideSel").addEventListener("click", e => {
  const b = e.target.closest(".sideEdge");
  if (!b || b.disabled) return;
  const key = b.dataset.side;
  // Enforced at the handler too, not only painted on the toggle:
  // a side the capability model calls "off" or "locked" can
  // never be toggled, however the click reached the handler.
  if (!sideToggleEnabled(pkgOf(state), state, key)) return;
  if (pkgOf(state)?.header?.rows === 1) { // exactly one fixed side
    if (key !== "left" && key !== "right") return;
    state.sides = [key];
    buildPins(); render();
    return;
  }
  const pkg = pkgOf(state);
  const sel = new Set(selSidesOf(state, pkg)); // chart frame
  if (sel.has(key)) { if (sel.size === 1) return; sel.delete(key); }
  else sel.add(key);
  // state.sides is stored in the PART frame (the frame note at
  // selSidesOf in model.js): the cross names chart edges, so the
  // pick is turned back by the orientation's k before storing —
  // the side the user picked is an edge of the part and turns
  // with it.
  const partSel = rotateSideKeys(sel, -orientOf(pkg, state).k);
  const ordered = SIDE_KEYS.filter(k => partSel.has(k));
  if (ordered.join() === defaultSidesOf(pkg, state).join()) delete state.sides;
  else state.sides = ordered;
  buildPins(); render();
});
export function render() {
  snapshot();
  // Nav mirrors the part live: title, then spec lines / package.
  // The chart keeps its own big centred title (exports stand alone).
  $("navTitle").textContent = state.part || "Untitled";
  $("navSubtitle").textContent = state.subtitle?.trim()
    ? `· ${state.subtitle.trim()}` : "";
  $("hdrPartChip").textContent = state.part || "Untitled";
  { // Package chip = the Package row's three selects as displayed,
    // joined with " · " (Type · Kind · Package): one composition at
    // this one site, read from the selects themselves — no taxonomy
    // derivation, no pin count (the Pins chip carries the count).
    // A hidden select (Kind on the Image branch) drops its segment;
    // the Package text loses its "(N pins)" suffix and the Custom
    // entry's "…" so it reads as the plain package name.
    const selText = id => { const s = $(id);
      if (!s || s.hidden) return "";
      const o = s.options[s.selectedIndex];
      return o ? o.textContent.trim() : ""; };
    const pkgText = selText("pkg")
      .replace(/\s*\(\d+ pins?\)$/, "").replace(/…$/, "");
    $("hdrPkgChip").textContent =
      [selText("pkgType"), selText("hdrKindSel"), pkgText]
        .filter(Boolean).join(" · ");
  }
  $("hdrPinsChip").textContent = `${pkgPinCount(state)} pins` +
    (state.ep ? " · EP on" : "");
  { const n = state.sets.length; // always show all function sets
    $("hdrSetsChip").textContent = `${n} set${n === 1 ? "" : "s"}`; }
  const specTxt = String(state.spec || "").split("\n").map(x => x.trim()).filter(Boolean).join(" / ");
  $("navSpec").textContent = specTxt; // nav row 2: spec only, no package
  document.title = `${state.part || "Untitled"}${state.subtitle?.trim() ? " — " + state.subtitle.trim() : ""} · ${state.pkg} — Pinout Atlas`;
  $("chart").innerHTML = renderSVG(state, { view, query, measure: measureMode });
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
      ...(ep ? [["EP", "available"]] : []),
      ...(p.aliases?.length ? [["Also known", p.aliases.join(", ")]] : [])];
    $("pkgSizes").innerHTML = rows.map(([k, v]) =>
      `<div><dt>${k}</dt><dd>${v}</dd></div>`).join(""); }
  syncEpControls(); syncRemapControl(); syncCleanupBtn();
  saveDraft(location.hash.replace(/^#/, ""));
  clearTimeout(linkTimer);
  linkTimer = setTimeout(() => { updateShareLink(); }, 350);
}

/* ---------- Function sets: dense chips, popup editor ---------- */
// Same popup as the function-block editor: preview, name, colours.
// Hex in the row (prototype color-sort-hex B, labels on top like
// custom fields): [swatch #00BFA5 | chevron], paste/type to update
// without opening the menu. Menu keeps sorted swatches + OS picker.
function buildEditor() {
  $("part").value = state.part;
  $("subtitle").value = state.subtitle || "";
  classifyPkg();
  $("pkgType").value = pkgBranch;
  fillMidSel();
  fillPkgVariants(state.pkgCustom?.header
    ? `HDR-${state.pkgCustom.header.rows}x${state.pkgCustom.header.positions}` : state.pkg);
  // A stored Custom whose family no longer offers Custom… (TO,
  // dropped 2026-12-25) rebuilt the select onto the same-count
  // catalogue landing in fillPkgVariants; make the state follow
  // the select through the ordinary pkg change path, so the
  // editor never shows a preset while the state stays Custom.
  if (pkgBranch === "ics" && state.pkg === "Custom" && $("pkg").value !== "Custom")
    $("pkg").dispatchEvent(new Event("change"));
  $("marking").value = [...(state.marking || []), ...(state.logo ? [state.logo] : [])].join("\n");
  growMarking();
  $("silkRotate").setAttribute("aria-label", `Rotate marking text (${state.style?.silkRot ?? 0}°)`);
  $("silkRotate").querySelector("svg").style.transform = `rotate(${state.style?.silkRot ?? 0}deg)`;
  $("spec").value = state.spec || "";
  syncEpControls();
  syncRemapView();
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
export function load(newState) {
  history = []; caretHistory = []; historyIdx = -1; lastSnapAt = 0; // audit B2: caretHistory resets with history
  draftEdited = false; // audit #3: a loaded state is not the user's draft until they edit it
  resetPinSortSession(); // B5: a fresh load re-asserts the Pins order class default
  state = canonicalizeState(structuredClone(newState));
  prevPkg = state.pkg;
  view = state.view || "full";
  // B4R: persist the newly open part synchronously and drop the
  // previous part's frag from the URL (see saveOpenPart above):
  // from this line on, a refresh at any moment restores THIS
  // part — via the record while the new frag is still being
  // encoded (~350ms), via the frag once the link refresh lands.
  saveOpenPart();
  if (window.location.hash)
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
  setSelectedSet(0); setCaret(null);
  query = ""; $("query").value = "";
  syncRemapView();
  startupResolved = true;
  document.body.classList.remove("booting");
  buildEditor();
  backfillImageDims();
}
/* Audit #5: one replace guard for every entry point that swaps the
   current chart through load() — Library pick, Import, drag-and-drop
   and + New. load() resets the Undo history, so a replaced design
   cannot be brought back; ask first with the site modal, but only
   when work would actually be lost. The loss test is + New's
   original rule, shared verbatim: the untouched blank state and any
   library part loaded untouched (libraryJsons) count as "nothing to
   lose" and proceed at once; anything else — the user's edits, a
   restored draft, an opened file they have since changed — asks.
   (draftEdited is not the test: it gates draft WRITES, and load()
   itself clears it, so it cannot see a restored draft's work.)
   onConfirm receives the modal's close callback; on the
   proceed-at-once path it receives a no-op close. */
export function confirmReplace({ title, body, confirmLabel, returnFocus, onConfirm }) {
  let cur = null, blank = null;
  try { cur = designJson(state); blank = designJson(blankPart("SOP-16")); } catch {}
  if (cur === blank || libraryJsons.has(cur)) { onConfirm(() => {}); return; }
  showConfirm({ title, body, confirmLabel, returnFocus, onConfirm });
}
// Files written before image iw/ih existed carry no natural size;
// the Image-area Fit (height-driven) needs the aspect, so measure
// the bytes once on load and store them (they ride into the draft
// with the user's first edit; until then they are re-measured on
// each load — audit #3: this programmatic render must not arm the
// draft). SVG bytes resolve synchronously from viewBox.
function backfillImageDims() {
  const im = state.image;
  const source = im?.data || im?.src || "";
  if (!source || (im.iw > 0 && im.ih > 0)) return;
  if (source.startsWith("data:image/svg+xml")) {
    try { Object.assign(im, svgNaturalDims(
      decodeURIComponent(source.slice(source.indexOf(",") + 1)))); } catch {}
    if (im.iw > 0 && im.ih > 0) { draftArmSuspend++; render(); draftArmSuspend--; }
    return;
  }
  const probe = new Image();
  probe.onload = () => {
    if ((state.image?.data || state.image?.src) === source && probe.naturalWidth > 0) {
      state.image.iw = probe.naturalWidth;
      state.image.ih = probe.naturalHeight;
      draftArmSuspend++; render(); draftArmSuspend--;
    }
  };
  probe.src = source;
}
$("noRemapView").addEventListener("click", () => {
  // A view switch, not a load (audit Batch B #1): the old handler
  // routed through load(), which reset the Undo history to empty
  // and cleared the highlight search — losing the user's place in
  // their own work for what is only a change of view. The toggle
  // now flips the view and re-renders, nothing more: history,
  // caret, highlight and editor state survive exactly as they do
  // across any other render(). state.view stays in sync with the
  // module view (the invariant load() used to re-establish), the
  // button reflects the new view (through the one syncRemapView
  // write, the same one buildEditor and load run), and the
  // render runs under `restoring` so snapshot() records no
  // history step for a non-edit.
  view = view === "full" ? "no-remap" : "full";
  state.view = view;
  syncRemapView();
  // The toggle is a user action on the current design, not a fresh
  // load: arm the draft so the new view persists (audit #3).
  draftEdited = true;
  restoring = true; render(); restoring = false;
});
$("query").addEventListener("input", e => { query = e.target.value; render(); });
{ const q = $("query"), qb = $("queryBtn");
  qb.addEventListener("click", () => { q.hidden = false; qb.hidden = true; q.focus(); });
  const collapse = () => { if (!q.value) { q.hidden = true; qb.hidden = false; } };
  q.addEventListener("blur", collapse);
  q.addEventListener("keydown", e => { if (e.key === "Escape") { q.value = ""; query = ""; render(); q.blur(); } });
}
$("epToggle").addEventListener("click", () => {
  state.ep = $("epToggle").getAttribute("aria-pressed") !== "true";
  if (state.ep) ensurePin0(); // checking creates Pin 0 if missing
  // off: chart hides Pin 0; row greys if it has a function, an
  // empty row is pruned by buildPins (no grey ghost)
  buildPins(); syncEpControls(); render(); });
/* Show/hide switches on the Layout blocks (prototype v6). */
/* ---------- Splitter: drag, or focus + arrow keys ---------- */
{
  const main = document.querySelector("main"), sp = $("splitter");
  const saved = storeGet("panelW");
  if (saved) main.style.setProperty("--panelW",
    Math.max(350, Math.min(1000, +saved || 460)) + "px");
  /* Keyboard operation (audit C3): the handle is a focusable
     role="separator"; Left/Right step the panel width 10px
     (Shift: 50px), Home/End go to the clamp ends. Every path —
     drag, keys, the saved-width restore above — lands on the
     same --panelW + stored panelW pair, and aria-valuenow
     tracks the width so the separator announces it. */
  let panelW = Math.max(350, Math.min(1000, +saved || 460));
  const syncSplitterNow = () =>
    sp.setAttribute("aria-valuenow", String(Math.round(panelW)));
  syncSplitterNow();
  sp.addEventListener("keydown", e => {
    const step = e.shiftKey ? 50 : 10;
    let w = null;
    if (e.key === "ArrowLeft") w = panelW + step; // separator left: panel wider
    else if (e.key === "ArrowRight") w = panelW - step;
    else if (e.key === "Home") w = 350;
    else if (e.key === "End") w = 1000;
    if (w === null) return;
    e.preventDefault();
    panelW = Math.max(350, Math.min(1000, w));
    main.style.setProperty("--panelW", panelW + "px");
    storeSet("panelW", panelW);
    syncSplitterNow();
  });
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
    storeSet("panelW", w);
    panelW = w; syncSplitterNow();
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
  /* Audit #4: apply() takes a persist flag — only a deliberate
     button/keyboard toggle writes the stored preference. Startup
     applies the URL parameter (or the stored preference) for this
     visit only: before the fix, apply() wrote unconditionally, so
     one read-only link visit stored readOnly=1 and every later
     plain visit opened read-only too. The legacy panelHidden pref
     is read as a fallback at startup and is cleared only when a
     toggle persists (the write that replaces it). */
  const apply = (ro, persist = false) => {
    document.body.classList.toggle("readOnly", ro);
    document.documentElement.dataset.readOnly = ro ? "1" : "0";
    btn.setAttribute("aria-pressed", String(ro));
    if (persist) { storeSet("readOnly", ro ? "1" : "0");
          storeRemove("panelHidden"); }
    if (!ro && new URLSearchParams(location.search).get("view") === "readonly") {
      const url = new URL(location.href); url.searchParams.delete("view");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
  };
  apply(new URLSearchParams(location.search).get("view") === "readonly" ||
        (storeGet("readOnly") ??
         storeGet("panelHidden")) === "1");
  btn.addEventListener("click", () => apply(true, true));
  edit.addEventListener("click", () => apply(false, true));
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.code === "Backslash") {
      e.preventDefault();
      apply(!document.body.classList.contains("readOnly"), true);
    } else if (e.key === "Escape" && document.body.classList.contains("readOnly")
               && !document.querySelector(".blockPopup")) {
      apply(false, true);
    }
  });
}

/* Same-tab link navigation (audit #2): the app's own share-link
   refresh writes the URL with history.replaceState, which never
   fires hashchange — so a hashchange here means the user navigated
   (pasted a link into the address bar, or went back/forward). Load
   the new hash whenever it differs from the frag the current draft
   was saved under; an equal frag is the draft itself (startup or a
   refresh already restored it) and an emptied hash leaves the work
   alone. A damaged link reports its error and keeps the current
   chart — unlike at startup there is work on screen worth keeping.
   Audit #3: load() no longer persists the loaded link over the
   saved draft — the draft is written only after the first user
   edit, so following a link here leaves the old draft intact. */
let hashNavSeq = 0;
window.addEventListener("hashchange", async () => {
  if (!startupResolved) return; // startup itself decides the first hash
  const frag = location.hash.replace(/^#/, "");
  if (!frag || location.hash.length <= 4) return;
  let cur = "";
  try { cur = JSON.parse(storeGet("draftV3"))?.frag || ""; } catch {}
  if (frag === cur) return;
  const seq = ++hashNavSeq;
  try {
    const next = await decodeState(location.hash);
    await ensurePackage(next.pkg).catch(() => {});
    if (seq !== hashNavSeq || location.hash.replace(/^#/, "") !== frag) return;
    load(next);
  } catch (e) {
    showError(e.message + " Keeping your current chart.");
  }
});

(async () => {
  // Q11: the package index loads at startup; each package file is
  // fetched lazily by ensurePackage before a state that needs it is
  // loaded. The SOP-16 blank placeholder's package is ensured up
  // front (P7: no in-code table remains to render it from).
  // B4R (Bug Bundle 2): the index load is AWAITED, not merely
  // fired. Every persisted state below — draft, open-part
  // record, share hash — is validated by canonicalizeState /
  // decodeState against knownPackageIds(), which the index
  // populates; validating first raced the fetch, and the loser
  // was intermittent: a perfectly good link or record failed
  // with "Unknown package" and the startup fell back to the
  // blank part (Mingjie's "refresh goes to new", reproduced
  // with a 300ms-delayed index: 3/3 blank, error naming the
  // part's real package). A failed index (offline, file://)
  // still proceeds on the placeholder registry, as before.
  await loadPackageIndex().catch(() => {});
  await ensurePackage("SOP-16").catch(() => {});
  // B13: the Custom-package seeds and type-switch conversions
  // read CP_FAMILY, which parses the CP_REFERENCE packages
  // lazily — a read before a reference registers yields its
  // zero entry, and the seed baked those zeros into the new
  // pkgCustom as plain values (74HC00 -> SOIC Custom arrived
  // with body/span/pitch/lead all 0). ensureForState below
  // already ensures the references for a Custom state loaded
  // at startup; ensure them for every session, so no live
  // switch path can read the zero entry either.
  await Promise.all(Object.values(CP_REFERENCE)
    .map(id => ensurePackage(id).catch(() => {})));
  // Draft rescue: current drafts live under draftV3 {version:3,...}.
  // (The pre-cleanup "draft" key is no longer read: the one-time
  // migrateLegacyState rescue was removed on 2026-12-25, Mingjie
  // ruling the continuous deploys since 2026-12-22 as the release
  // the shim waited for — see decisions.md.)
  let draft = null, draftError = null;
  try { draft = JSON.parse(storeGet("draftV3")); } catch {}
  if (draft?.state) {
    try { draft.state = canonicalizeState(draft.state); }
    catch (e) { draftError = e; draft = null; }
  }
  // B4R: the open-part record (written synchronously by load()
  // and at every link refresh — see saveOpenPart). A damaged
  // record is ignored silently: it is a safety net, never the
  // only copy. (Bug Bundle 1's sessionStateV1 sessionStorage
  // mirror is retired — localStorage survives the tab and
  // web-view recreation that killed it.)
  let open = null;
  try { open = JSON.parse(storeGet("openPartV1")); } catch {}
  if (open?.state) {
    try { open.state = canonicalizeState(open.state); }
    catch { open = null; }
  }
  const hashFrag = location.hash.replace(/^#/, "");
  // The draft wins only when the URL names the draft itself (no hash,
  // or the hash the draft was saved under): a refresh then restores
  // the current work. A hash that DIFFERS from draft.frag is a link
  // opened in this tab, and it loads — in a used tab exactly as in a
  // fresh one (audit #2; the old sameTab rule let the draft beat any
  // differing hash on a same-tab load, so the link was ignored and
  // the URL then overwritten with the draft's own frag).
  // A Custom state seeds from the CP reference packages (P7 lazy
  // CP_FAMILY): ensure them before loading one.
  const ensureForState = async st => {
    await ensurePackage(st?.pkg).catch(() => {});
    if (st?.pkg === "Custom")
      await Promise.all(Object.values(CP_REFERENCE)
        .map(id => ensurePackage(id).catch(() => {})));
  };
  // B4R: the ONE startup precedence. A hash the URL carries
  // decides first (the branches below): it is either a link the
  // user opened — it always wins — or the current part's own
  // frag, because load() clears any replaced part's frag and
  // the link refresh writes only the open part's. With NO hash,
  // the open-part record and the draft are two claims to "the
  // state the user last had" (the record written at every load
  // and link refresh, the draft at edits): the NEWER timestamp
  // wins, and a tie goes to the draft. The loser is never
  // deleted — the draft below a restored record stays stored,
  // exactly as the record of an unedited part outlives nothing.
  if (!hashFrag) {
    if (open?.state && (!draft?.state || (open.ts || 0) > (draft.ts || 0))) {
      await ensureForState(open.state);
      load({ ...open.state, view: open.view || open.state.view }); return;
    }
    if (draft?.state) {
      await ensureForState(draft.state);
      load({ ...draft.state, view: draft.view || draft.state.view }); return;
    }
  }
  if (draft?.state && hashFrag && hashFrag === draft.frag) {
    await ensureForState(draft.state);
    load({ ...draft.state, view: draft.view || draft.state.view }); return;
  }
  // Image-refresh fix (2026-12-27, B3-B): the hash also names the
  // OPEN-PART record when it is the frag updateShareLink wrote
  // together with that record's full state (saveOpenPart(frag) in
  // files.js). "Matches" means exactly this string equality:
  // hashFrag === open.frag. It can only hold for the current
  // part's OWN link — load() clears a replaced part's frag from
  // the URL and the link refresh writes only the open part's frag
  // — never for a foreign shared link, whose frag differs and
  // falls through to the hash decode below, and never with no
  // record, which also falls through. Restoring the record
  // instead of the decode matters because the codec carries no
  // image bytes (only an optional downscaled image.link copy that
  // must fit the link budget): a refresh of an untouched part
  // with a large embedded image used to decode image.data === ""
  // and silently render no image, while the full bytes sat in
  // this record the whole time.
  if (open?.state && hashFrag && open.frag && hashFrag === open.frag) {
    await ensureForState(open.state);
    load({ ...open.state, view: open.view || open.state.view }); return;
  }
  if (location.hash.length > 4) {
    try { const st = await decodeState(location.hash);
      await ensureForState(st); load(st); return; }
    catch (e) {
      // Old/damaged link: explicit error, and fall back to the
      // persisted state the no-hash precedence above would
      // restore (the newer of the open-part record and the
      // draft) when there is one instead of overwriting it.
      const fb = open?.state && (!draft?.state || (open.ts || 0) > (draft.ts || 0))
        ? open : draft;
      if (fb?.state) await ensureForState(fb.state);
      load(fb?.state ? { ...fb.state, view: fb.view || fb.state.view }
                     : blankPart("SOP-16"));
      showError(e.message +
        (fb?.state ? " Showing your last part instead." : " Showing a blank part instead."));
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
    showError(`Your saved draft could not be migrated (${draftError.message}) It was left untouched in this browser.`);
  }
})();

/* Unified section headers: options live in the title bar when expanded
   (real controls, moved not copied); the info icon opens a floating
   help popup — never an inline area, content does not move. Clicks on
   header options/info must not toggle the section. */
{
  const HELP = {
    Part: "<b>Part</b> — name is the chart title, subtitle sits under it (empty = no space). Marking is the text printed on the body, one line each; ↻ rotates it. Spec is the strip under the pinout.",
    Package: "<b>Package</b> — type + package, preview, then Lead / Package / Marking colors (Marking Auto = white, black on White). The Orientation row shows for every package: the LRTB selector chooses which chart sides carry bands and the degree list turns the part — headers and connectors included (a 1-row header's Left/Right choice picks the strip edge its row sits on, in the part's own frame, and the degree list turns that with the part). On a defined IC package or connector, which pin sits on which side is the package's own and fixed; on an Image package — library boards included — and on your own Custom parts, the assignment starts from the package data and is yours to change in Pins. Custom = your own Pins / Body sizes in mm, seeded with the type's defaults (family pitch / lead / width, Length from the pin rows) and plain values from there — there is no Auto/Manual; edit any field directly. The Image type starts at 16 pins (8 a side), 2.54 mm pitch, 20.32 x 12.7 mm, lead 0; Length / Width are the board's real size in mm and Pitch (mm) defines the pin row height — one scale for the rows and the image area — while Lead / Span are greyed out and Lead Color is disabled (an image area has no leads) and the body is Transparent unless you pick a colour (the photo is the body). Pin Header / Socket: the top row squeezes Type / Kind / Package into one row; the only size fields are Pitch and Lead Size (a named variant) or [1 | 2] × [N], Pitch and Lead Size (Custom), with Numbering under Pins — strip, post and socket sizes derive from the pitch, the pin 1 marker is always shown, and headers have no marking. Exposed pad is toggled in Pins (EP).",
    "Image Overlay": "<b>Image Overlay</b> — an image on the part; there is no mode to pick: on an IC package it is an overlay clipped inside the body (transparent artwork — own marking / internal structure); on the Image package type it fills the area defined by Length × Width (mm, scaled by the pitch) in the Package section. Fit = on an IC package, largest size inside the body keeping the ratio; on the Image type, the image height fills the area height exactly (width follows the ratio), so a board photo cropped to the board outline aligns at the entered Length × Width and Pitch. Stretch = fill both axes, Custom = your Scale % (uniform — it scales the whole image and keeps its current ratio, natural or stretched), Stretch Y % (the only control that changes the ratio) and Move X/Y in pt (math coordinates: +X right, +Y up; steppers ±1, Shift+arrow ±10) — the image is scaled and moved only in this section; the chart itself never drags or zooms it. Switching to Custom starts from the current Fit/Stretch geometry with Move at 0. At a diagonal Rotate angle, Fit shrinks the image by the exact factor that keeps its rotated outline inside the body/area. Opacity is a percent slider with the same control set as Scale and Stretch Y. The title-bar buttons mirror the image (Flip X / Flip Y, highlighted when on); the Centre button in the Move row centres it (Move back to 0, keeping Scale/Stretch). The − / + buttons at the ends of the Scale, Stretch Y and Opacity sliders step by 1%. Pin offsets in the Pins section line the rows up with a board photo's contacts.",
    "Function Sets": "<b>Function Sets</b> — colour groups you define; legend is built from sets actually used. Click centre to edit, drag to reorder legend, left ⧉ duplicate, right × remove. A set in use shows a plain lock and cannot be removed until its blocks are gone; the broom in the title bar cleans up all unused sets at once (asks first).",
    Pins: "<b>Pins</b> — one row per pin, blocks in definition order.<br>Centre click edit · drag move · left ⧉ duplicate · right × remove.<br>Click empty row for cursor · Space = spacer · type = new function.<br>+ add block · ↵ new row (× joins next row) · double-click empty space to add.<br>Badge ears duplicate/remove. Greyed pins exceed the package or have EP off; data is kept.<br>The number cell shows the pin's true number — every pin prints it, even one a package leaves unnumbered; for custom text by a pin, add a badge block. Pins are grouped by side in chart order, mirroring Orientation in Package — groups appear in a fixed order (Left, Bottom, Right, Top) and are exactly the sides the part has; on an Image package or your own Custom part, a selected side with no pins yet also shows, as a drop zone. In the + add-block popup, the Offset type (after Newline) sets the space before the next pin in its side — on your own Custom part it writes that side's sequence offset (Rows + mm at the side's pitch, shown as an offset row in the Sides list); on a defined package the offsets are the package's own and cannot be changed. Shift+Enter on a pin row appends an offset at the end of the pin's side (Custom parts). Drag a row by its ⠿ grip to reorder within its side. On an Image package or your own Custom part you can also drag a pin row into another side group to move the pin to that side, add a pin with the + in a side header, and remove one with the × at a row's right edge; on a defined IC package or connector the assignment is fixed, so rows stay in their side. Every group header carries a direction toggle beside the side name: the arrow shows the way the list's numbers run along that side on the chart, and the text beside it gives the side's first → last pin numbers — tap it to reverse that side only. Every side reads ascending until you flip it, and your flips are saved with the part. It changes only the editor list order — the chart and the pin data never move.",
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
//
// B14: the cascade must never close the step the user is working
// in. Committing a field can make the debounced share-link encode
// fail (e.g. a field momentarily 0); files.js surfaces that via
// showError, which OPENS the Share step — and the cascade then
// closed the Package step under the user's hands ("after I enter
// 20 in length, the package section collapse"). One preservation
// path for every section: the step that last took a pointer or
// keyboard interaction is exempt from the cascade. A deliberate
// summary click lands in the step it opens first (pointerdown /
// focusin precede the toggle), so the user's own navigation
// keeps the one-open behaviour exactly.
{
  const steps = [...document.querySelectorAll("details.step")];
  const titleOf = st => st.querySelector(".stepTitle").textContent.trim();
  let saved = null;
  saved = storeGet("openSection");
  if (saved && steps.some(st => titleOf(st) === saved))
    steps.forEach(st => { st.open = titleOf(st) === saved; });
  let activeStep = steps.find(st => st.open) || null;
  steps.forEach(step => {
    step.addEventListener("pointerdown", () => { activeStep = step; }, true);
    step.addEventListener("focusin", () => { activeStep = step; });
    step.addEventListener("toggle", () => {
      if (!step.open) return;
      storeSet("openSection", titleOf(step));
      steps.forEach(other => {
        if (other !== step && other !== activeStep) other.open = false;
      });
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

$("undoBtn").addEventListener("click", undo);
syncPinSortBtn();
$("redoBtn").addEventListener("click", redo);
document.addEventListener("keydown", e => {
  if (!(e.ctrlKey || e.metaKey)) return;
  const k = e.key.toLowerCase();
  if (k === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
  else if ((k === "z" && e.shiftKey) || k === "y") { e.preventDefault(); redo(); }
});

/* Colors Lead | Package | Marking: the shared colour control
   (editor/colorctl.js) mounted in the panel — the same control
   the function-set colour fields use, per-zone presets. Built
   here, with the entry's own tail, because the controls read
   COLOR_ZONES and the live state. */
buildColorZones();
syncColorZones();
// Section field wiring (the sections' bindNumField blocks,
// wrapped as init functions in their modules) runs here,
// in the sections' original relative order.
initPackageFields();
initLayoutFields();
initImageFields();
// Every static numeric field was wrapped by its bindNumField
// call above (unit/tag); font rows wrap in buildFontRows; Layout
// numbers get the overlay stack here.
wrapLayoutNums();
render();

