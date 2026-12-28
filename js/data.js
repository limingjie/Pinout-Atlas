// Package metadata + catalogue data. Dimensions: KiCad footprint libraries /
// footprint-generator conventions, cross-checked against vendor drawings.
// ep = exposed pad (underside, usually GND/thermal). Outline is identical
// with/without EP for leaded families, so EP is a property of the existing
// package, not a duplicate variant (Amkor DS571 ePad list; TI HTSSOP PWP,
// HSOIC DDA/DTH/DWP, MSOP/VSSOP PowerPAD DGN/DGQ drawings). Sizes are
// nominal/typical — EP size varies by device ("varies"). DFN/WSON/QFN EP
// is inherent (always present, no checkbox). SSOP-36 (Amkor DS571 ePad
// SSOP: 7.6 x 10.3 body, 0.50 pitch, 10.40 span, MO-271; onsemi SSOP36 EP
// same outline, EP size varies by device) and SOP-20W/28W carry optional
// EP ("varies", nominal) with a checkbox. SSOP-16/20/24/28 have no
// verified same-outline EP version, so no ep property / no checkbox; if
// imported data carries Pin 0 it still renders (bottom style, render.js).
// EP is never drawn in the footprint dimension drawing (user decision).
// The catalogue lives in packages/*.json (one file per package,
// Q11 lazy loading); there is no in-code package table. The EP
// notes that used to head the table are recorded with the
// package-format documentation (docs/package-format.md): EP is a
// property of the package, never a duplicate variant, and is
// never drawn in the footprint dimension drawing.
// Function sets: name -> block/text colors. Fully user-defined in the editor;
// the renderer makes no assumption about any label (T1, T2, ... treated equal).
// FROZEN WIRE VOCABULARY: DEFAULT_SETS order/names/colors, package ids,
// lead/package color names and custom-package type order are encoded in
// p3 share links by index/mask/name. Append only; never reorder or rename.
// The "unknown set" fallback (duplication audit #9): the grey a category
// gets when no set matches its name — the same colours as the "Default"
// entry below. ONE definition; every former copy (render.js setOf,
// app.js setOf, format.js auto-add + per-field fallback) routes here.
// A FACTORY, not a shared object: canonicalize pushes the result into
// state.sets, whose entries the editor recolours in place, so a
// singleton would silently recolour every other unknown set with it.
export const DEFAULT_SET_COLORS = { bg: "#78909c", fg: "#ffffff" };
export const fallbackSet = name => ({ name, ...DEFAULT_SET_COLORS });
export const DEFAULT_SETS = [
  { name:"GPIO", bg:"#1e9bf0", fg:"#ffffff" }, { name:"Power", bg:"#ff0000", fg:"#ffffff" },
  { name:"Ground", bg:"#424242", fg:"#ffffff" }, { name:"Debug", bg:"#ff7043", fg:"#ffffff" },
  { name:"XTAL", bg:"#bbdefb", fg:"#0d2a6b" }, { name:"ADC", bg:"#ffc400", fg:"#111111" },
  { name:"I2C", bg:"#c04df0", fg:"#ffffff" }, { name:"SPI", bg:"#0d2a6b", fg:"#ffffff" },
  { name:"USART", bg:"#ec008c", fg:"#ffffff" }, { name:"Timer", bg:"#00796b", fg:"#ffffff" },
  { name:"OPAMP", bg:"#b6f000", fg:"#111111" }, { name:"Reset", bg:"#ff0000", fg:"#ffffff" },
  { name:"PWM", bg:"#00bcd4", fg:"#ffffff" }, { name:"CAP", bg:"#00bfa5", fg:"#ffffff" },
  { name:"USB", bg:"#90a4ae", fg:"#ffffff" }, { name:"Input", bg:"#607d8b", fg:"#ffffff" },
  { name:"Output", bg:"#37474f", fg:"#ffffff" }, { name:"LCD", bg:"#9e9d24", fg:"#111111" },
  { name:"Default", ...DEFAULT_SET_COLORS }, { name:"ANT", bg:"#b6f000", fg:"#111111" },
  { name:"UART", bg:"#5e35b1", fg:"#ffffff" },
];
// Colour tables (format rollout Phase 3, 2026-12-25): state and
// files carry the VALUES below (hex / null / "none" / the gradient
// string), never the names. The tables survive in two roles: the
// editor's preset list (the Phase 4 colour UI) and the legacy
// name->value map canonicalizeState (js/format.js) applies to
// pre-rollout names. No consumer resolves a state colour through
// them any more.
export const LEAD_COLORS = {
  "Shiny gold":"url(#leadGrad)", "Gold":"#d4a017", "Silver":"#c0c0c0",
  "Warm silver":"#c9bfae", "Copper":"#b87333" };
export const PKG_COLORS = {
  "Black":"#111111", "Charcoal":"#2b2b2b", "Dark blue":"#1a237e",
  "Dark green":"#1b3a2a", "White":"#f5f5f5",
  // No body fill at all (SVG fill "none") — the default for the
  // Image package type, whose photo IS the body; pickable anywhere.
  "Transparent":"none" };
// Marking (text + pin-1 dot) colour. Auto preserves the historic
// behaviour exactly: white, black on a White package. Explicit choices
// override; themes with their own body colour still win in render.js.
export const MARKING_COLORS = {
  "Auto":null, "White":"#ffffff", "Grey":"#9e9e9e",
  "Black":"#111111", "Gold":"#d4a017" };
// EP presence (EP consistency build, 2026-12-26 — Mingjie's
// unified EP model): a package's `ep` is a BOOLEAN — whether the
// package could have an exposed pad or not. No size is stored:
// the recorded position since 2026-12-22 is that EP sizes are
// nominal and vary by device, so the {w, l} object the EP build
// shipped for a few hours is gone again (decisions.md, EP
// consistency entry). Any truthy legacy form ({} / {w, l} in an
// unmigrated file) still reads as present; absence reads null.
export const epOf = pkg => (pkg?.ep ? true : null);
// Pin 0's PLACEMENT in a package definition: pin0DefOf scans the
// package's ABCD sequences for the pin-0 element and reports its
// side and its index among that side's pin elements, or null
// when no sequence places pin 0 (the EP is then UNPLACED and the
// renderer draws the corner callout).
export const pin0DefOf = pkg => {
  const sides = pkg?.sidesABCD;
  if (!sides) return null;
  for (const k of ["A", "B", "C", "D"]) {
    const seq = sides[k];
    if (!Array.isArray(seq)) continue;
    let index = 0;
    for (const el of seq) {
      const n = typeof el === "number" ? el
        : el && typeof el === "object" && "pin" in el ? el.pin : undefined;
      if (n === undefined) continue;
      if (n === 0) return { side: k, index };
      index++;
    }
  }
  return null;
};
// THE pin-0 definition (EP build, 2026-12-26 — ONE rule shared by
// format.js epAvailable, app.js pin0Defined and render.js): pin 0
// is defined iff the package carries `ep` (EP present, a boolean
// since the EP consistency build) OR a sequence places pin 0.
// A bare package TYPE never synthesises one (the Custom type
// clauses are deleted). For a Custom part, its own pin-0 row
// WITH content also defines it — a Custom package's "package
// file" is the part itself, and the row is where an unplaced
// EP's data lives (the editor's EP section).
export const pin0DefinedFor = (pkg, state) => {
  if (epOf(pkg) || pin0DefOf(pkg)) return true;
  if (state?.pkg === "Custom") {
    const own = (state.pins || []).find(p => p.n === 0);
    if (own && pinHasContent(own)) return true;
  }
  return false;
};
// The Pin 0 (EP) entry for a state, or null when the EP is off:
// the state's own Pin 0 data when it carries any, else the
// synthesized GND entry for a package with an EP — the same
// entry render.js's gndPin has always fallen back to. The
// bottom-band rule (chartBands below) seats this entry in the
// bottom band; render.js keeps it for the fallback drawings.
// NOTE: this synthesis serves PLACED pin 0 only (the solver and
// the seating paths call it when a sequence carries pin 0); the
// unplaced callout never synthesises — it draws the part's own
// row or an empty pin.
export const epPinOf = (pkg, state) => {
  if (!state?.ep) return null;
  const own = (state.pins || []).find(p => p.n === 0);
  if (own) return own;
  return pkg?.ep ? { n: 0, rows: [[{ label: "GND", cat: "Ground" }]] } : null;
};
// Package registry (Function 7 P2/P7, PLAN-REVISED §1.1/§6): the
// packages/*.json files are the catalogue — the in-code table and
// its fallback are deleted. A package FILE carries its ABCD
// sequences under "sides"; the runtime shape keeps the numeric
// side count in "sides" (from packages/index.json) and the
// sequences under "sidesABCD" — the one adaptation shim (audit
// A30), applied here and nowhere else. Everything the retired
// table used to carry beyond the file is DERIVED from the
// sequences in the shim (see derivePkgOffsets / deriveFrame below);
// the derivations reproduce the table's values exactly for all
// 107 packages (verified at P7 against the table before its
// deletion, work/check-derive.mjs in the run records).
const PKG_REGISTRY = new Map();
let PKG_ORDER = [];
let PKG_INDEX = null;
// File tab.side speaks ABCD (§1.2); the pre-P4 runtime speaks the
// stored frame, so the shim translates back (A=left, B=bottom,
// C=right, D=top — the inverse of the generation translation).
const TAB_SIDE_BACK = { A: "left", B: "bottom", C: "right", D: "top" };
const seqPinsOf = seq => (seq || [])
  .filter(e => typeof e === "number" || (e && typeof e === "object" && "pin" in e))
  .map(e => typeof e === "number" ? e : e.pin);
// The package built-in gap rows per pin, derived from the
// sequences: a non-first pin whose leading offset is an exact
// pitch multiple carries rows = offset/pitch − 1; a side's sole
// pin carries round(offset/pitch − 0.5) when positive (the old
// stack's centred lone-pin gap). Absent when no pin qualifies.
const derivePkgOffsets = (sides, pitch) => {
  const pg = {};
  for (const k of ["A", "B", "C", "D"]) {
    const seq = sides?.[k] || [];
    const pinCount = seqPinsOf(seq).length;
    let seenPin = false, pending = null;
    for (const el of seq) {
      if (el && typeof el === "object" && "offset" in el) { pending = el.offset; continue; }
      const n = typeof el === "number" ? el : el?.pin;
      if (n === undefined) continue;
      if (seenPin && pending != null) {
        const r = pending / pitch - 1;
        if (r > 0 && Math.abs(r - Math.round(r)) < 0.01) pg[n] = Math.round(r);
      } else if (!seenPin && pinCount === 1 && pending != null) {
        const r = Math.round(pending / pitch - 0.5);
        if (r > 0) pg[n] = r;
      }
      seenPin = true; pending = null;
    }
  }
  return Object.keys(pg).length ? pg : undefined;
};
// The explicit footprint frame (sidePins / lr / leadPos in the
// stored frame) exists only for packages whose nature needs it —
// a tab side, a derived built-in gap, or the TO type; exactly the
// set the retired table used to mark. leadPos slots are pitch-
// grid indices from each side's solved centres, centred over the
// widest span; a tab side's slot is [1] (the table's convention).
const deriveFrame = (filePkg, sides, pitch, pkgOffsets) => {
  if (!filePkg.tab?.side && !pkgOffsets && filePkg.type !== "TO") return null;
  const centresOf = seq => {
    const out = []; let travel = 0, prevPin = false;
    for (const el of seq || []) {
      if (el && typeof el === "object" && "offset" in el) { travel += el.offset; prevPin = false; continue; }
      if (prevPin) travel += pitch;
      out.push(travel); prevPin = true;
    }
    return out;
  };
  const rawSlots = seq => {
    const cs = centresOf(seq);
    if (!cs.length) return [];
    return cs.map(c => Math.round((c - cs[0]) / pitch));
  };
  const sA = rawSlots(sides?.A), sC = rawSlots(sides?.C);
  const spanOf = s => s.length ? s[s.length - 1] - s[0] : 0;
  const maxSpan = Math.max(spanOf(sA), spanOf(sC));
  const centred = s => s.map(v => v + (maxSpan - spanOf(s)) / 2);
  return {
    sidePins: [seqPinsOf(sides?.A), seqPinsOf(sides?.C)],
    lr: [seqPinsOf(sides?.A).length,
         seqPinsOf(sides?.C).length + (filePkg.tab?.side ? 1 : 0)],
    leadPos: [centred(sA), filePkg.tab?.side ? [1] : centred(sC)],
  };
};
// F2 (2026-12-27): the file stores measures as numbers — body
// an {w, l} object, span/pitch/lead plain numbers, mm implied —
// and the runtime keeps the display strings it has always
// carried, so composition happens here and nowhere else, the
// same shim discipline as the tab expansion below. The decimal
// rule (Mingjie, 2026-12-27): minimum 1 decimal place, more
// when the number needs it (String(n) is the shortest exact
// form; an integer gains ".0"). A DIP span is a row-to-row
// measure, so its composed form carries the "rows" qualifier,
// derived from the type — it is not stored (the 13 pre-F2
// "mm rows" carriers were exactly the 13 type-DIP packages).
const fmtMm = n => { const s = String(n); return s.includes(".") ? s : `${s}.0`; };
const adaptPackage = (filePkg, indexEntry) => {
  const { sides, tab, body, span, pitch, lead, ...rest } = filePkg;
  const derived = (sides?.B?.length || sides?.D?.length) ? 4 : 2;
  const pkgOffsets = pitch > 0 ? derivePkgOffsets(sides, pitch) : undefined;
  const frame = pitch > 0 ? deriveFrame(filePkg, sides, pitch, pkgOffsets) : null;
  // F1 (2026-12-27): the file groups the tab fields into one `tab`
  // object (lowercase keys, side in ABCD); the runtime keeps the
  // flat fields it has always carried, so the expansion happens
  // here and nowhere else — the same shim discipline as the
  // tabSide translation below.
  return { ...rest,
    body: `${fmtMm(body.w)} × ${fmtMm(body.l)} mm`,
    span: filePkg.type === "DIP" ? `${fmtMm(span)} mm rows` : `${fmtMm(span)} mm`,
    pitch: `${fmtMm(pitch)} mm`, lead: `${fmtMm(lead)} mm`,
    ...(pkgOffsets ? { pkgOffsets } : {}), ...(frame || {}),
    sides: indexEntry?.sides ?? derived, sidesABCD: sides,
    ...(tab ? { tabW: tab.w,
      ...(tab.l !== undefined ? { tabL: tab.l } : {}),
      ...(tab.hole !== undefined ? { tabHole: tab.hole } : {}),
      ...(tab.holeQ !== undefined ? { tabHoleQ: tab.holeQ } : {}),
      ...(tab.side ? { tabSide: TAB_SIDE_BACK[tab.side] || tab.side } : {}),
      // F6: the pin-tab's pin number rides along —
      // pinDefOf (model.js) consumes it; before F6 the shim
      // dropped it and the footprint had to guess the tab side
      // from the lead counts.
      ...(tab.pin !== undefined ? { tabPin: tab.pin } : {}),
      ...(tab.plastic ? { tabPlastic: true } : {}) } : {}) };
};
export const registerPackage = (filePkg, indexEntry) => {
  if (!filePkg?.id) return;
  PKG_REGISTRY.set(filePkg.id, adaptPackage(filePkg, indexEntry));
  if (!PKG_ORDER.includes(filePkg.id)) PKG_ORDER.push(filePkg.id);
};
// The blank-start placeholder package (P7): the app creates and
// renders a blank SOP-16 state before any fetch can complete
// (and on file://, where fetches fail outright), so this ONE
// package — the placeholder's own definition, not a catalogue
// table — is registered synchronously at module load. Its
// content is packages/SOP-16.json verbatim; a suite test pins
// the two equal, and ensurePackage re-registers the file's own
// copy over it at startup.
export const PLACEHOLDER_PACKAGE = {
  id: "SOP-16", ep: true, type: "SOIC", silkRot: 90,
  aliases: ["SOIC-16"], pins: 16,
  sides: {
    A: [{ offset: 0.505 }, 1, 2, 3, 4,
        5, 6, 7, 8, { offset: 0.505 }],
    B: [],
    C: [{ offset: 0.505 }, 16, 15, 14, 13, 12, 11, 10, 9, { offset: 0.505 }],
    D: [],
  },
  body: { w: 3.9, l: 9.9 }, span: 6, pitch: 1.27, lead: 0.4,
};
registerPackage(PLACEHOLDER_PACKAGE, null);
export const registerPackages = (index, filesById) => {
  PKG_INDEX = index;
  PKG_ORDER = [];
  for (const e of index) if (filesById[e.id]) registerPackage(filesById[e.id], e);
};
export const hasPackage = id => PKG_REGISTRY.has(id);
// The catalogue for listings: with the index loaded, its order
// rules — each entry resolves to the registered package when
// fetched, else the index entry itself stands in as a stub
// (id/type/pins/sides/body only; geometry arrives with
// ensurePackage). Before the index loads, whatever is
// registered (the placeholder) is the list.
export const allPackages = () => PKG_INDEX
  ? PKG_INDEX.map(e => PKG_REGISTRY.get(e.id) || e)
  : PKG_ORDER.map(id => PKG_REGISTRY.get(id));
export const pkgById = id => PKG_REGISTRY.get(id);
// Every catalogue id validation may accept: the index's ids plus
// anything registered. Empty only before any catalogue source
// exists (module-load placeholder states), when callers skip
// the unknown-package check rather than guess.
export const knownPackageIds = () => {
  const ids = new Set(PKG_ORDER);
  for (const e of PKG_INDEX || []) ids.add(e.id);
  return ids;
};
// Browser loader (Q11): index at startup, one fetch per package on
// first use, cached for the session. Node/tests never call these —
// they register from disk instead (tests/harness.mjs).
let pkgIndexPromise = null;
export const loadPackageIndex = () => pkgIndexPromise ??=
  fetch("packages/index.json").then(r => {
    if (!r.ok) throw new Error(`packages/index.json: ${r.status}`);
    return r.json();
  }).then(idx => { PKG_INDEX = idx; return idx; });
export const ensurePackage = async id => {
  if (!id || id === "Custom" || PKG_REGISTRY.has(id)) return;
  const idx = PKG_INDEX || await loadPackageIndex().catch(() => null);
  const entry = idx?.find(e => e.id === id);
  if (!entry) return;
  const r = await fetch(entry.url);
  if (!r.ok) throw new Error(`${entry.url}: ${r.status}`);
  registerPackage(await r.json(), entry);
};
// Custom-package Auto geometry (duplication audit #11): ONE source
// of truth. The editor's per-type derivation constants used to
// restate these dimensions as numbers in app.js — a second copy of
// the catalogue's facts, free to drift (correct a dimension above
// and Custom's Auto values kept the old number). Now each type's
// bodyW/span/pitch/lead is PARSED from its reference catalogue part
// (CP_REFERENCE) at load, with the codebase's number pattern (the
// first [\d.]+ run, as in pitchMmOf and the editor's seed parse);
// correcting a dimension in a package file corrects the Auto
// values with it. The reference parts are the catalogue entries whose geometry
// the Custom defaults have always carried — note QFN's is QFN-28,
// not the first QFN entry (QFN-16 differs on all four values), and
// QFP's is LQFP-64-10x10 (TQFP-64-10x10 carries identical geometry).
// Only the type-specific extras are stated here: margin (the
// body-length derivation fudge, not a catalogue dimension) and the
// IMG entry (board defaults — no catalogue part exists).
export const CP_REFERENCE = { SOIC: "SOP-8", DIP: "DIP-8", QFN: "QFN-28",
  SOT: "SOT-23-6", QFP: "LQFP-64-10x10", QSOP: "QSOP-24",
  TO: "TO-220-3", PLCC: "PLCC-52" };
const CP_MARGIN = { SOIC: 0.3, DIP: 1.2, QFN: 0.6, SOT: 0.5, QFP: 0.3,
  QSOP: 0.7, TO: 0.5, PLCC: 1.7 };
const cpNum = s => parseFloat(String(s).match(/[\d.]+/)?.[0] || 0);
const cpEntry = type => { const p = pkgById(CP_REFERENCE[type]);
  if (!p) return null;
  return { bodyW: cpNum(p.body), span: cpNum(p.span), margin: CP_MARGIN[type],
    pitch: cpNum(p.pitch), lead: cpNum(p.lead) }; };
// CP_FAMILY resolves LAZILY (P7): the reference packages register
// on first use (Q11), so each entry is a getter that computes from
// the registered file on first read after registration and caches
// only a successful read — a read before registration yields a
// zero entry and is NOT cached.
const cpCache = {};
export const CP_FAMILY = {};
for (const type of ["SOIC", "DIP", "QFN", "SOT", "QFP", "QSOP", "TO", "PLCC"])
  Object.defineProperty(CP_FAMILY, type, { enumerable: true, get() {
    if (!cpCache[type]) { const e = cpEntry(type); if (e) cpCache[type] = e; }
    return cpCache[type] ||
      { bodyW: 0, span: 0, margin: CP_MARGIN[type], pitch: 0, lead: 0 };
  } });
Object.assign(CP_FAMILY, {
  // Image type: bodyW/bodyL/pitch are the board's real dimensions
  // in mm (Width x Length, pitch = the real pin pitch). The chart
  // scales them by one factor k = pair pitch / pitch, so pitch
  // defines the pin row height and the area follows the same
  // scale. Span mirrors bodyW (unused — no leads), lead unused.
  // Defaults (2026-12-24, Mingjie): a 16-pin board, 8 pins a side
  // at the standard 2.54 pitch — Length 20.32 = 8 x 2.54 fits the
  // 8-pin rows exactly, Width 12.7 = 5 x 2.54, lead 0 (no leads).
  IMG:{bodyW:12.7,bodyL:20.32,span:12.7,margin:2.5,pitch:2.54,lead:0} });
// Pins beyond the package count WITH user content are kept greyed
// out in the editor in case the user reverts to a bigger package;
// they must not affect the chart. Beyond-count pins with NO content
// are dropped instead (empty-pin cleanup, 2026-12-23: stray empty
// entries must not ghost the editor) — canonicalizeState drops them
// on load/save and the editor's resizePins drops them on a package
// switch / pin-count change.
export const pkgPinCount = state => state.pkg === "Custom"
  ? state.pkgCustom?.pins : pkgById(state.pkg)?.pins;
// A pin is DEFINED (has content) when it carries anything the user
// put there: any block in any row (function, badge, comment, spacer,
// badgeSpacer, remap). Anything else is an empty pin entry.
// (Function 7 P7: the user-gap carriers gap/gapSet/gapList are
// deleted — they no longer count as content.)
export const pinHasContent = pin =>
  (pin.rows || []).some(row => row.length > 0);
export const activePins = state => {
  const count = pkgPinCount(state);
  return (state.pins || []).filter(p => p.n === 0 || count == null || p.n <= count);
};

// Rows model: a pin is a list of rows of blocks, like lines in a text
// editor. A block is a function {label,cat,kind?} (kind "r" = remap,
// dashed), a badge {badge,cat} at the row beginning, a comment
// {comment} at the row end, or a spacer/badgeSpacer holding one slot.
// js/format.js canonicalizeState() is the only entry point that
// validates/normalizes state; there is no legacy pad model any more.
const setsNamed = names => structuredClone(names.map(n =>
  DEFAULT_SETS.find(s => s.name === n)));

export function blankPart(pkgId) {
  const p = pkgById(pkgId);
  return { part: "", subtitle: "", pkg: pkgId, marking: [], logo: "", spec: "",
    sets: setsNamed(["GPIO", "Power", "Ground", "Default"]),
    pins: Array.from({ length: p?.pins || 0 }, (_, i) => ({ n: i + 1, rows: [[]] })) };
}

// Fresh start for the nav "+ New" button and the pre-load placeholder
// state: blankPart("SOP-16") — unnamed, no functions, default sets.
// First load lands on the LM358 library part instead (see app.js init);
// the retired embedded EXAMPLE state is gone (2026-12-23 library plan).
