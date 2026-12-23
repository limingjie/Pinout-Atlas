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
export const PACKAGES = [
  // SOIC / SOP
  { id:"SOP-8", ep:"2.3 × 2.3 mm",  type:"SOIC", aliases:["SOIC-8","SO-8"], pins:8,  sides:2, body:"3.9 × 5.0 mm", span:"6.0 mm", pitch:"1.27 mm", lead:"0.45 mm" },
  { id:"SOP-14", ep:"varies", type:"SOIC", aliases:["SOIC-14"], pins:14, sides:2, body:"3.9 × 8.7 mm", span:"6.0 mm", pitch:"1.27 mm", lead:"0.4 mm" },
  { id:"SOP-16", ep:"2.4 × 5.1 mm", type:"SOIC", aliases:["SOIC-16"], pins:16, sides:2, body:"3.9 × 9.9 mm", span:"6.0 mm", pitch:"1.27 mm", lead:"0.4 mm" },
  { id:"SOP-20W", ep:"varies", type:"SOIC", aliases:["SOIC-20W"], pins:20, sides:2, body:"7.5 × 12.8 mm", span:"10.3 mm", pitch:"1.27 mm", lead:"0.4 mm" },
  { id:"SOP-28W", ep:"varies", type:"SOIC", aliases:["SOIC-28W"], pins:28, sides:2, body:"7.5 × 17.9 mm", span:"10.3 mm", pitch:"1.27 mm", lead:"0.4 mm" },
  // SSOP / TSSOP / MSOP
  { id:"SSOP-20", type:"SSOP", aliases:[], pins:20, sides:2, body:"5.3 × 7.2 mm", span:"7.8 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"SSOP-28", type:"SSOP", aliases:[], pins:28, sides:2, body:"5.3 × 10.2 mm", span:"7.8 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"SSOP-36", ep:"varies", type:"SSOP", aliases:[], pins:36, sides:2, body:"7.6 × 10.3 mm", span:"10.4 mm", pitch:"0.5 mm", lead:"0.27 mm" },
  { id:"TSSOP-14", ep:"varies",type:"TSSOP",aliases:[], pins:14, sides:2, body:"4.4 × 5.0 mm", span:"6.4 mm", pitch:"0.65 mm", lead:"0.25 mm" },
  { id:"TSSOP-16", ep:"3.0 × 3.0 mm",type:"TSSOP",aliases:[], pins:16, sides:2, body:"4.4 × 5.0 mm", span:"6.4 mm", pitch:"0.65 mm", lead:"0.25 mm" },
  { id:"TSSOP-20", ep:"3.0 × 4.2 mm",type:"TSSOP",aliases:["TSSOP20"], pins:20, sides:2, body:"4.4 × 6.5 mm", span:"6.4 mm", pitch:"0.65 mm", lead:"0.25 mm" },
  { id:"TSSOP-24", ep:"varies",type:"TSSOP",aliases:[], pins:24, sides:2, body:"4.4 × 7.8 mm", span:"6.4 mm", pitch:"0.65 mm", lead:"0.25 mm" },
  { id:"TSSOP-28", ep:"3.0 × 5.5 mm",type:"TSSOP",aliases:[], pins:28, sides:2, body:"4.4 × 9.7 mm", span:"6.4 mm", pitch:"0.65 mm", lead:"0.25 mm" },
  { id:"MSOP-8", ep:"1.73 × 2.39 mm",  type:"MSOP", aliases:[], pins:8,  sides:2, body:"3.0 × 3.0 mm", span:"4.9 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"MSOP-10", ep:"1.73 × 2.39 mm", type:"MSOP", aliases:["MSOP10"], pins:10, sides:2, body:"3.0 × 3.0 mm", span:"4.9 mm", pitch:"0.5 mm", lead:"0.22 mm" },
  // DIP
  { id:"DIP-8",  type:"DIP", aliases:["PDIP-8"], pins:8,  sides:2, body:"6.35 × 9.8 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-14", type:"DIP", aliases:["PDIP-14"], pins:14, sides:2, body:"6.35 × 19 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-16", type:"DIP", aliases:["PDIP-16"], pins:16, sides:2, body:"6.35 × 19 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-18", type:"DIP", aliases:[], pins:18, sides:2, body:"6.35 × 22.9 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-20", type:"DIP", aliases:[], pins:20, sides:2, body:"6.35 × 25.4 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-24", type:"DIP", aliases:[], pins:24, sides:2, body:"15.24 × 30.5 mm", span:"15.24 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-28", type:"DIP", aliases:[], pins:28, sides:2, body:"15.24 × 35.6 mm", span:"15.24 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-40", type:"DIP", aliases:[], pins:40, sides:2, body:"15.24 × 50.8 mm", span:"15.24 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  // QFN / DFN (4-sided)
  { id:"QFN-16", ep:"inherent", type:"QFN", aliases:[], pins:16, sides:4, body:"3.0 × 3.0 mm", span:"3.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
  { id:"QFN-20", ep:"inherent", type:"QFN", aliases:[], pins:20, sides:4, body:"3.0 × 3.0 mm", span:"3.0 mm", pitch:"0.4 mm", lead:"0.2 mm" },
  { id:"QFN-24", ep:"inherent", type:"QFN", aliases:[], pins:24, sides:4, body:"4.0 × 4.0 mm", span:"4.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
  { id:"QFN-28", ep:"inherent", type:"QFN", aliases:["QFN28"], pins:28, sides:4, body:"4.0 × 4.0 mm", span:"4.0 mm", pitch:"0.4 mm", lead:"0.2 mm", note:"45° diamond layout" },
  { id:"QFN-32", ep:"inherent", type:"QFN", aliases:[], pins:32, sides:4, body:"5.0 × 5.0 mm", span:"5.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
  { id:"QFN-48", ep:"inherent", type:"QFN", aliases:[], pins:48, sides:4, body:"7.0 × 7.0 mm", span:"7.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
  // SOT
  { id:"SOT-23-6",type:"SOT", aliases:["SOT23-6"], pins:6, sides:2, body:"1.6 × 2.9 mm", span:"2.8 mm", pitch:"0.95 mm", lead:"0.4 mm" },
  { id:"SOT-223", lr:[3,1], leadPos:[[0,1,2],[1]], sidePins:[[1,2,3],[4]], pkgGap:{4:1}, tabW:3.0, type:"SOT", aliases:[], pins:4, sides:2, body:"3.5 × 6.5 mm", span:"7.0 mm", pitch:"2.3 mm", lead:"0.7 mm" },
  { id:"SOT-23-3", lr:[2,1], leadPos:[[0,2],[1]], sidePins:[[1,2],[3]], pkgGap:{2:1,3:1},type:"SOT", aliases:["SOT23"], pins:3, sides:2, body:"1.3 × 2.9 mm", span:"2.3 mm", pitch:"0.95 mm", lead:"0.4 mm" },
  { id:"SOT-23-5", lr:[3,2], leadPos:[[0,1,2],[0,2]], sidePins:[[1,2,3],[5,4]], pkgGap:{4:1},type:"SOT", aliases:["SOT23-5"], pins:5, sides:2, body:"1.6 × 2.9 mm", span:"2.8 mm", pitch:"0.95 mm", lead:"0.4 mm" },
  { id:"SC-70-5", lr:[3,2], leadPos:[[0,1,2],[0,2]], sidePins:[[1,2,3],[5,4]], pkgGap:{4:1}, type:"SOT", aliases:["SOT-353"], pins:5, sides:2, body:"1.25 × 2.0 mm", span:"2.1 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"SC-70-6", type:"SOT", aliases:["SOT-363"], pins:6, sides:2, body:"1.25 × 2.0 mm", span:"2.1 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"SOT-89", lr:[2,1], leadPos:[[0,2],[1]], sidePins:[[1,3],[2]], pkgGap:{3:1,2:1},  type:"SOT", aliases:[], pins:3, sides:2, body:"2.5 × 4.5 mm", span:"4.1 mm", pitch:"1.5 mm", lead:"0.45 mm" },
  { id:"DFN-6", ep:"inherent",   type:"QFN", aliases:["DFN6"], pins:6, sides:2, body:"2.0 × 2.0 mm", span:"2.0 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"DFN-8", ep:"inherent",   type:"QFN", aliases:["DFN8"], pins:8, sides:2, body:"2.0 × 3.0 mm", span:"2.0 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"DFN-10", ep:"inherent",  type:"QFN", aliases:[], pins:10, sides:2, body:"3.0 × 3.0 mm", span:"3.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
  { id:"WSON-8", ep:"inherent",  type:"QFN", aliases:[], pins:8, sides:2, body:"2.0 × 2.0 mm", span:"2.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
  { id:"VSSOP-8", ep:"≈1.8 × 2.0 mm", type:"MSOP", aliases:["DGK"], pins:8, sides:2, body:"3.0 × 3.0 mm", span:"4.9 mm", pitch:"0.65 mm", lead:"0.25 mm" },
  { id:"VSSOP-10", ep:"1.83 × 2.1 mm",type:"MSOP", aliases:[], pins:10, sides:2, body:"3.0 × 3.0 mm", span:"4.9 mm", pitch:"0.5 mm", lead:"0.2 mm" },
  { id:"SOP-24W", ep:"varies", type:"SOIC", aliases:["SOIC-24W"], pins:24, sides:2, body:"7.5 × 15.4 mm", span:"10.3 mm", pitch:"1.27 mm", lead:"0.4 mm" },
  { id:"SSOP-16", type:"SSOP", aliases:[], pins:16, sides:2, body:"5.3 × 6.2 mm", span:"7.8 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"SSOP-24", type:"SSOP", aliases:[], pins:24, sides:2, body:"5.3 × 8.2 mm", span:"7.8 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"TSSOP-8", ep:"varies", type:"TSSOP", aliases:[], pins:8, sides:2, body:"4.4 × 3.0 mm", span:"6.4 mm", pitch:"0.65 mm", lead:"0.25 mm" },
  { id:"TSSOP-38", ep:"varies",type:"TSSOP", aliases:[], pins:38, sides:2, body:"4.4 × 9.7 mm", span:"6.4 mm", pitch:"0.5 mm", lead:"0.22 mm" },
  { id:"DIP-6",   type:"DIP", aliases:[], pins:6, sides:2, body:"6.35 × 7.6 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-24N", type:"DIP", aliases:[], pins:24, sides:2, body:"6.35 × 30.5 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"QFN-40", ep:"inherent",  type:"QFN", aliases:[], pins:40, sides:4, body:"5.0 × 5.0 mm", span:"5.0 mm", pitch:"0.4 mm", lead:"0.2 mm" },
  { id:"QFN-64", ep:"inherent",  type:"QFN", aliases:[], pins:64, sides:4, body:"9.0 × 9.0 mm", span:"9.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },

  // LQFP/TQFP (4-sided gull-wing, span = body + 2.0 mm; EP varies)
  { id:"LQFP-32", ep:"varies", type:"LQFP", aliases:[], pins:32, sides:4, body:"7.0 × 7.0 mm", span:"9.0 mm", pitch:"0.8 mm", lead:"0.35 mm" },
  { id:"LQFP-44", ep:"varies", type:"LQFP", aliases:[], pins:44, sides:4, body:"10.0 × 10.0 mm", span:"12.0 mm", pitch:"0.8 mm", lead:"0.35 mm" },
  { id:"LQFP-48", ep:"varies", type:"LQFP", aliases:[], pins:48, sides:4, body:"7.0 × 7.0 mm", span:"9.0 mm", pitch:"0.5 mm", lead:"0.22 mm" },
  { id:"LQFP-52", ep:"varies", type:"LQFP", aliases:[], pins:52, sides:4, body:"10.0 × 10.0 mm", span:"12.0 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"LQFP-64-10x10", ep:"varies", type:"LQFP", aliases:["LQFP-64 · 10×10"], pins:64, sides:4, body:"10.0 × 10.0 mm", span:"12.0 mm", pitch:"0.5 mm", lead:"0.22 mm" },
  { id:"LQFP-80", ep:"varies", type:"LQFP", aliases:[], pins:80, sides:4, body:"12.0 × 12.0 mm", span:"14.0 mm", pitch:"0.5 mm", lead:"0.22 mm" },
  { id:"LQFP-100", ep:"varies", type:"LQFP", aliases:[], pins:100, sides:4, body:"14.0 × 14.0 mm", span:"16.0 mm", pitch:"0.5 mm", lead:"0.22 mm" },
  { id:"LQFP-128", ep:"varies", type:"LQFP", aliases:[], pins:128, sides:4, body:"14.0 × 14.0 mm", span:"16.0 mm", pitch:"0.4 mm", lead:"0.18 mm" },
  { id:"LQFP-144", ep:"varies", type:"LQFP", aliases:[], pins:144, sides:4, body:"20.0 × 20.0 mm", span:"22.0 mm", pitch:"0.5 mm", lead:"0.22 mm" },
  { id:"LQFP-176", ep:"varies", type:"LQFP", aliases:[], pins:176, sides:4, body:"20.0 × 20.0 mm", span:"22.0 mm", pitch:"0.4 mm", lead:"0.18 mm" },
  { id:"TQFP-32-5x5", ep:"varies", type:"TQFP", aliases:["TQFP-32 · 5×5"], pins:32, sides:4, body:"5.0 × 5.0 mm", span:"7.0 mm", pitch:"0.5 mm", lead:"0.22 mm" },
  { id:"TQFP-44", ep:"varies", type:"TQFP", aliases:[], pins:44, sides:4, body:"10.0 × 10.0 mm", span:"12.0 mm", pitch:"0.8 mm", lead:"0.35 mm" },
  { id:"TQFP-48", ep:"varies", type:"TQFP", aliases:[], pins:48, sides:4, body:"7.0 × 7.0 mm", span:"9.0 mm", pitch:"0.5 mm", lead:"0.22 mm" },
  { id:"TQFP-64-10x10", ep:"varies", type:"TQFP", aliases:["TQFP-64 · 10×10"], pins:64, sides:4, body:"10.0 × 10.0 mm", span:"12.0 mm", pitch:"0.5 mm", lead:"0.22 mm" },
  { id:"TQFP-80", ep:"varies", type:"TQFP", aliases:[], pins:80, sides:4, body:"12.0 × 12.0 mm", span:"14.0 mm", pitch:"0.5 mm", lead:"0.22 mm" },
  { id:"TQFP-100", ep:"varies", type:"TQFP", aliases:[], pins:100, sides:4, body:"14.0 × 14.0 mm", span:"16.0 mm", pitch:"0.5 mm", lead:"0.22 mm" },
  { id:"TQFP-128", ep:"varies", type:"TQFP", aliases:[], pins:128, sides:4, body:"14.0 × 14.0 mm", span:"16.0 mm", pitch:"0.4 mm", lead:"0.18 mm" },
  { id:"TQFP-144", ep:"varies", type:"TQFP", aliases:[], pins:144, sides:4, body:"16.0 × 16.0 mm", span:"18.0 mm", pitch:"0.4 mm", lead:"0.18 mm" },
  { id:"TQFP-176", ep:"varies", type:"TQFP", aliases:[], pins:176, sides:4, body:"20.0 × 20.0 mm", span:"22.0 mm", pitch:"0.4 mm", lead:"0.18 mm" },
];
// Function sets: name -> block/text colors. Fully user-defined in the editor;
// the renderer makes no assumption about any label (T1, T2, ... treated equal).
// FROZEN WIRE VOCABULARY: DEFAULT_SETS order/names/colors, package ids,
// lead/package color names and custom-package type order are encoded in
// p3 share links by index/mask/name. Append only; never reorder or rename.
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
  { name:"Default", bg:"#78909c", fg:"#ffffff" }, { name:"ANT", bg:"#b6f000", fg:"#111111" },
];
export const LEAD_COLORS = {
  "Shiny gold":"url(#leadGrad)", "Gold":"#d4a017", "Silver":"#c0c0c0",
  "Warm silver":"#c9bfae", "Copper":"#b87333" };
export const PKG_COLORS = {
  "Black":"#111111", "Charcoal":"#2b2b2b", "Dark blue":"#1a237e",
  "Dark green":"#1b3a2a", "White":"#f5f5f5",
  // No body fill at all (SVG fill "none") — the default for the
  // Image package type, whose photo IS the body; pickable anywhere.
  "Transparent":"none" };
// Marking (silkscreen + pin-1 dot) colour. Auto preserves the historic
// behaviour exactly: white, black on a White package. Explicit choices
// override; themes with their own body colour still win in render.js.
export const MARKING_COLORS = {
  "Auto":null, "White":"#ffffff", "Grey":"#9e9e9e",
  "Black":"#111111", "Gold":"#d4a017" };
export const epOf = pkg => !pkg?.ep ? null
  : { inherent: pkg.ep === "inherent",
      size: pkg.ep === "inherent" || pkg.ep === "varies" ? null : pkg.ep,
      varies: pkg.ep === "varies" };
export const pkgById = id => PACKAGES.find(p => p.id === id) || PACKAGES[0];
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
// badgeSpacer, remap), a user gap (gap / gapSet / gapList), or a
// custom display number (num). Anything else is an empty pin entry.
export const pinHasContent = pin =>
  (pin.rows || []).some(row => row.length > 0) ||
  !!pin.gap || !!pin.gapSet ||
  (Array.isArray(pin.gapList) && pin.gapList.length > 0) ||
  pin.num != null;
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
const fn = (label, cat, kind) => kind ? { label, cat, kind } : { label, cat };
const badge = (text, cat) => ({ badge: text, cat });
const setsNamed = names => structuredClone(names.map(n =>
  DEFAULT_SETS.find(s => s.name === n)));

export function blankPart(pkgId) {
  const p = pkgById(pkgId);
  return { part: "", subtitle: "", pkg: pkgId, marking: [], logo: "", spec: "",
    sets: setsNamed(["GPIO", "Power", "Ground", "Default"]),
    pins: Array.from({ length: p.pins }, (_, i) => ({ n: i + 1, rows: [[]] })) };
}

// Generic starter example shown on first load: no specific part,
// just enough to show every element (sets, badges, comment, remap).
// Carries only the sets it uses, in legend order; the rest stay in the
// predefined library (DEFAULT_SETS) for the user to add when needed.
export const GENERIC_EXAMPLE = {
  part: "EXAMPLE", subtitle: "", pkg: "SOP-8", marking: ["EXAMPLE", "SOP-8"], logo: "",
  spec: "Generic example — edit anything, or open an example above",
  sets: setsNamed(["GPIO", "Power", "XTAL", "Debug", "I2C", "PWM", "USART", "ADC", "Ground"]),
  pins: [
    { n: 1, rows: [[badge("IO", "GPIO"), fn("PA0", "GPIO"), fn("ADC0", "ADC"), fn("TX", "USART")]] },
    { n: 2, rows: [[badge("IO", "GPIO"), fn("PA1", "GPIO"), fn("OSCI", "XTAL")]] },
    { n: 3, rows: [[badge("IO", "GPIO"), fn("PA2", "GPIO"), fn("OSCO", "XTAL")]] },
    { n: 4, rows: [[badge("P", "Power"), fn("VDD", "Power"), { comment: "3.3V" }]] },
    { n: 5, rows: [[badge("G", "Ground"), fn("GND", "Ground")]] },
    { n: 6, rows: [[badge("IO", "GPIO"), fn("PB0", "GPIO"), fn("SDA", "I2C"), fn("PWM0", "PWM")]] },
    { n: 7, rows: [[badge("IO", "GPIO"), fn("PB1", "GPIO"), fn("SCL", "I2C"), fn("RX_", "USART", "r")]] },
    { n: 8, rows: [[badge("IO", "GPIO"), fn("PB2", "GPIO"), fn("SWIO", "Debug")]] },
  ],
};

// Fresh start for the nav "+ New" button: the generic example's own
// defaults (SOP-8 package, the same function sets) with all sample
// content removed — no part name, no silkscreen, no spec line, and
// every pin row empty.
export function blankExample() {
  return {
    part: "", subtitle: "", pkg: "SOP-8", marking: [], logo: "", spec: "",
    sets: setsNamed(["GPIO", "Power", "XTAL", "Debug", "I2C", "PWM", "USART", "ADC", "Ground"]),
    pins: Array.from({ length: 8 }, (_, i) => ({ n: i + 1, rows: [[]] })),
  };
}
export const pinFns = pin => (pin.rows || []).flat().filter(b => !b.spacer);

// ---- Unified side model (2026-12-22 gap bundle) ----
// Every 2-sided package resolves to the same shape: each side is a
// list of pins in chart order (top -> bottom). There is no per-package
// slot/null behaviour any more: an offset pin (SOT-23-3 pin 3 in the
// middle row, SOT-223 tab, ...) is expressed as a built-in gap
// (pkgGap = whole rows before that pin, in package data) and user gaps
// (pin.gap {rows, mm}) add on top of it through the same cumulative
// per-side offset in the renderer. Header columns use the same shape.
export function headerColumns(h, pins) {
  const byN = n => pins.find(p => p.n === n) || null;
  const pos = h.positions;
  if (h.rows === 1)
    return { left: Array(pos).fill(null),
             right: Array.from({ length: pos }, (_, i) => byN(i + 1)) };
  if (h.numbering === "sequential")
    return { left: Array.from({ length: pos }, (_, i) => byN(i + 1)),
             right: Array.from({ length: pos }, (_, i) => byN(pos + i + 1)) };
  return { left: Array.from({ length: pos }, (_, i) => byN(2 * i + 1)),
           right: Array.from({ length: pos }, (_, i) => byN(2 * i + 2)) };
}
// Perimeter (4-sided) packages in the unified side model: the
// chart's left band carries the top edge then the left edge
// (pins 3s+1..N, then 1..s), the right band carries the bottom
// edge then the right edge (pins 3s..2s+1, then 2s..s+1), with
// s = N/4 — the 45° diamond sequences the renderer has always
// drawn (28-pin: left 22-28, 1-7 · right 21-15, 14-8). The Pins
// editor groups quad parts by these same two sides, so a quad
// part's rows carry grips and drag exactly like a 2-sided part's.
export function quadSides(pkg, numbered) {
  const byN = n => numbered.find(p => p.n === n) || null;
  const N = pkg.pins, side = Math.round(N / 4);
  const seq = (a, b) => Array.from({ length: Math.abs(b - a) + 1 },
    (_, i) => byN(a + Math.sign(b - a) * i)).filter(Boolean);
  return { left: [...seq(3 * side + 1, N), ...seq(1, side)],
           right: [...seq(3 * side, 2 * side + 1), ...seq(2 * side, side + 1)] };
}
export function chartSides(pkg, numbered, sideOrder) {
  // User side-order override (state.sideOrder, created by dragging
  // rows in the Pins editor). For package-defined sides
  // (sidePins / header columns) and for perimeter packages it is
  // the only place a drag order can live. For default-split parts
  // the order normally IS the state.pins order, but a CROSS-SIDE
  // drag can make the split unequal (|Left| != ceil(N/2)), which
  // the flat pins order cannot represent — its re-split would
  // silently move the boundary pin to the other side (Item B,
  // 2026-12-23). So a COMPLETE override (every numbered pin
  // listed exactly once) wins on every package, quad included;
  // an incomplete one falls through to the package default below.
  // A pin is placed at most once: the first side that claims it
  // wins, so corrupt data renders once, never duplicated across
  // both sides.
  if (sideOrder) {
    const byN = n => numbered.find(p => p.n === n) || null;
    const seen = new Set();
    const take = arr => (arr || []).map(byN).filter(p =>
      p && !seen.has(p) && seen.add(p));
    const left = take(sideOrder[0]), right = take(sideOrder[1]);
    if (seen.size === numbered.length) return { left, right };
  }
  if (pkg.sides === 4) return quadSides(pkg, numbered);
  if (pkg.header) return headerColumns(pkg.header, numbered);
  if (pkg.sidePins) {
    const byN = n => numbered.find(p => p.n === n) || null;
    const seen = new Set();
    const take = arr => arr.map(byN).filter(p =>
      p && !seen.has(p) && seen.add(p));
    return { left: take(pkg.sidePins[0]), right: take(pkg.sidePins[1]) };
  }
  const half = Math.ceil(numbered.length / 2);
  return { left: numbered.slice(0, half),
           right: [...numbered.slice(half)].reverse() };
}
// Effective gap before a pin: package built-in rows + user gap.
// Effective gap before a pin: the editor shows ONE total per pin.
// pin.gapSet is a per-pin TOTAL override (replaces built-in + user
// gap for that pin, including 0/0 = built-in suppressed); without
// it, the total is the package built-in gap (pkgGap) plus the
// user's pin.gap. pin.gapList entries are INDEPENDENT extra gap
// rows before the same pin (created only by duplicating a gap
// card, 2026-12-23): each is its own editable card in the editor,
// and the chart simply sums the whole sequence — rendering is
// unchanged from when the same total lived in one entry.
//
// The gap fine offset is stored in MILLIMETRES (2026-12-23 unit
// conversion; page/layout values stay pt, font sizes stay pt).
// gapMM is the total in stored units {rows, mm} — what the editor
// shows and edits. effGap converts to chart pt for the renderer:
// pt = mm x k, with k = pair pitch (pt) / pitch (mm) — the same
// scale the Image area uses (imgK in render.js), so a gap offset
// means the same physical distance at any block height. Legacy
// files/links carrying {rows, pt} are converted to mm on load in
// canonicalizeState (format.js), at the file's own scale.
export const gapMM = (pkg, pin) => {
  const base = pin.gapSet
    ? { rows: pin.gapSet.rows || 0, mm: pin.gapSet.mm || 0 }
    : { rows: (pkg?.pkgGap?.[pin.n] || 0) + (pin.gap?.rows || 0),
        mm: pin.gap?.mm || 0 };
  for (const g of pin.gapList || [])
    { base.rows += g.rows || 0; base.mm += g.mm || 0; }
  return base;
};
export const effGap = (pkg, pin, k = 1) => {
  const g = gapMM(pkg, pin);
  return { rows: g.rows, pt: g.mm * k };
};
// Numeric pitch (mm) of an effective package object: pkgOf always
// exposes pitch as a "N.NN mm" string (catalogue data, custom dims
// and header pitch alike). Falls back to 2.54 when unparseable.
// Right-side editor order (2026-12-23, Item A): the Pins editor's
// RIGHT group can list pins in Natural order (pin numbers ascending
// top-to-bottom, the same reading direction as LEFT) or Reverse
// order (descending). The default is package-derived: Natural for
// normal packages, Reverse for Image packages and for Header
// packages with odd/even numbering. This is an EDITOR display
// preference only (state.rightOrder, persisted per part) — it never
// changes chartSides, pin data or the chart.
export const RIGHT_ORDERS = ["natural", "reverse"];
export function defaultRightOrder(pkg) {
  if (pkg?.img) return "reverse";
  if (pkg?.header && pkg.header.numbering !== "sequential") return "reverse";
  return "natural";
}
export function effectiveRightOrder(pkg, stored) {
  return RIGHT_ORDERS.includes(stored) ? stored : defaultRightOrder(pkg);
}
export const pitchMmOf = pkg => {
  const v = parseFloat(String(pkg?.pitch ?? "").match(/[\d.]+/)?.[0]);
  return v > 0 ? v : 2.54;
};
