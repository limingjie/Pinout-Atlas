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
  { id:"DFN-6", ep:"inherent",   type:"DFN", aliases:["DFN6"], pins:6, sides:2, body:"2.0 × 2.0 mm", span:"2.0 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"DFN-8", ep:"inherent",   type:"DFN", aliases:["DFN8"], pins:8, sides:2, body:"2.0 × 3.0 mm", span:"2.0 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"DFN-10", ep:"inherent",  type:"DFN", aliases:[], pins:10, sides:2, body:"3.0 × 3.0 mm", span:"3.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
  { id:"WSON-8", ep:"inherent",  type:"DFN", aliases:[], pins:8, sides:2, body:"2.0 × 2.0 mm", span:"2.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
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
// Marking (text + pin-1 dot) colour. Auto preserves the historic
// behaviour exactly: white, black on a White package. Explicit choices
// override; themes with their own body colour still win in render.js.
export const MARKING_COLORS = {
  "Auto":null, "White":"#ffffff", "Grey":"#9e9e9e",
  "Black":"#111111", "Gold":"#d4a017" };
export const epOf = pkg => !pkg?.ep ? null
  : { inherent: pkg.ep === "inherent",
      size: pkg.ep === "inherent" || pkg.ep === "varies" ? null : pkg.ep,
      varies: pkg.ep === "varies" };
// The Pin 0 (EP) entry for a state, or null when the EP is off:
// the state's own Pin 0 data when it carries any, else the
// synthesized GND entry for a package with an EP — the same
// entry render.js's gndPin has always fallen back to. The
// bottom-band rule (chartBands below) seats this entry in the
// bottom band; render.js keeps it for the fallback drawings.
export const epPinOf = (pkg, state) => {
  if (!state?.ep) return null;
  const own = (state.pins || []).find(p => p.n === 0);
  if (own) return own;
  return pkg?.ep ? { n: 0, rows: [[{ label: "GND", cat: "Ground" }]] } : null;
};
export const pkgById = id => PACKAGES.find(p => p.id === id) || PACKAGES[0];
// Custom-package Auto geometry (duplication audit #11): ONE source
// of truth. The editor's per-type derivation constants used to
// restate these dimensions as numbers in app.js — a second copy of
// the catalogue's facts, free to drift (correct a dimension above
// and Custom's Auto values kept the old number). Now each type's
// bodyW/span/pitch/lead is PARSED from its reference catalogue part
// (CP_REFERENCE) at load, with the codebase's number pattern (the
// first [\d.]+ run, as in pitchMmOf and the editor's seed parse);
// correcting a dimension in PACKAGES corrects the Auto values with
// it. The reference parts are the catalogue entries whose geometry
// the Custom defaults have always carried — note QFN's is QFN-28,
// not the first QFN entry (QFN-16 differs on all four values), and
// QFP's is LQFP-64-10x10 (TQFP-64-10x10 carries identical geometry).
// Only the type-specific extras are stated here: margin (the
// body-length derivation fudge, not a catalogue dimension) and the
// IMG entry (board defaults — no catalogue part exists).
export const CP_REFERENCE = { SOIC: "SOP-8", DIP: "DIP-8", QFN: "QFN-28",
  SOT: "SOT-23-6", QFP: "LQFP-64-10x10" };
const CP_MARGIN = { SOIC: 0.3, DIP: 1.2, QFN: 0.6, SOT: 0.5, QFP: 0.3 };
const cpNum = s => parseFloat(String(s).match(/[\d.]+/)?.[0] || 0);
const cpEntry = type => { const p = pkgById(CP_REFERENCE[type]);
  return { bodyW: cpNum(p.body), span: cpNum(p.span), margin: CP_MARGIN[type],
    pitch: cpNum(p.pitch), lead: cpNum(p.lead) }; };
export const CP_FAMILY = { SOIC: cpEntry("SOIC"), DIP: cpEntry("DIP"),
  QFN: cpEntry("QFN"), SOT: cpEntry("SOT"), QFP: cpEntry("QFP"),
  // Image type: bodyW/bodyL/pitch are the board's real dimensions
  // in mm (Width x Length, pitch = the real pin pitch). The chart
  // scales them by one factor k = pair pitch / pitch, so pitch
  // defines the pin row height and the area follows the same
  // scale. Span mirrors bodyW (unused — no leads), lead unused.
  // Defaults: a 50 x 70 mm board at the standard 2.54 pitch.
  IMG:{bodyW:50,bodyL:70,span:50,margin:2.5,pitch:2.54,lead:0.64} };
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
const setsNamed = names => structuredClone(names.map(n =>
  DEFAULT_SETS.find(s => s.name === n)));

export function blankPart(pkgId) {
  const p = pkgById(pkgId);
  return { part: "", subtitle: "", pkg: pkgId, marking: [], logo: "", spec: "",
    sets: setsNamed(["GPIO", "Power", "Ground", "Default"]),
    pins: Array.from({ length: p.pins }, (_, i) => ({ n: i + 1, rows: [[]] })) };
}

// Fresh start for the nav "+ New" button and the pre-load placeholder
// state: blankPart("SOP-16") — unnamed, no functions, default sets.
// First load lands on the LM358 library part instead (see app.js init);
// the retired embedded EXAMPLE state is gone (2026-12-23 library plan).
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
  if (h.rows === 1) {
    // 1-row header: exactly ONE fixed side (design v3) — the
    // user's single choice of Left or Right (pkgOf bakes it into
    // h.flip1 from state.sides; absent = Right, the side today's
    // charts already use).
    const pinsRow = Array.from({ length: pos }, (_, i) => byN(i + 1));
    return h.flip1 ? { left: pinsRow, right: Array(pos).fill(null) }
                   : { left: Array(pos).fill(null), right: pinsRow };
  }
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
// "Take pins by number, each at most once" — the ONE
// implementation (duplication audit #6; the pattern used to be
// written out in chartSides' three branches, in physicalBands
// and in chartBands' sideOrder4 branch, each with its own
// byN + seen + take). Resolve lists of pin numbers against
// `numbered`, in list order: the first list that claims a pin
// wins, so corrupt data naming a pin on two sides still places
// it exactly once. Returns the resolved lists plus the claim
// set (chartSides' override branch reads its size for the
// completeness check). Plain positional lookups (headerColumns,
// quadSides, the perimeter seq in physicalBands) are a
// different operation — they build null-slotted or sequenced
// arrays with no claiming — and keep their own find.
export function takeByNumber(numbered, lists) {
  const byN = n => numbered.find(p => p.n === n) || null;
  const seen = new Set();
  const taken = lists.map(arr => (arr || []).map(byN).filter(p =>
    p && !seen.has(p) && seen.add(p)));
  return { taken, seen };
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
    const { taken, seen } = takeByNumber(numbered,
      [sideOrder[0], sideOrder[1]]);
    if (seen.size === numbered.length)
      return { left: taken[0], right: taken[1] };
  }
  if (pkg.sides === 4) return quadSides(pkg, numbered);
  if (pkg.header) return headerColumns(pkg.header, numbered);
  if (pkg.sidePins4) {
    // The two-band projection of the four-side assignment: the
    // left/right lists as stored; top/bottom pins are not part
    // of the two-band world (they surface through chartBands).
    const b = pkg.sidePins4;
    const { taken } = takeByNumber(numbered, [b.left, b.right]);
    return { left: taken[0], right: taken[1] };
  }
  if (pkg.sidePins) {
    const { taken } = takeByNumber(numbered,
      [pkg.sidePins[0], pkg.sidePins[1]]);
    return { left: taken[0], right: taken[1] };
  }
  const half = Math.ceil(numbered.length / 2);
  return { left: numbered.slice(0, half),
           right: [...numbered.slice(half)].reverse() };
}
// ---- Side selection + four-side bands (2026-12-23 design v2) ----
// A part may carry a SIDE SELECTION (state.sides): any non-empty
// subset of { top, left, right, bottom }, chosen in the Package
// section. Absent = the class default (defaultSidesOf below):
// { left, right } for most parts — the world every existing
// non-quad part and link lives in, reproduced byte-identically
// because the renderer and editor only leave the two-band path
// when the selection differs from { left, right }.
//
// Every pin has a PHYSICAL side: for perimeter (quad) packages the
// edge its number falls on; for Custom parts the pkgCustom
// .sidePins4 lists; for sidePins parts the left/right lists; for
// default-split and header parts the chartSides split. A pin is
// drawn on its physical side when that side is selected; when its
// side is DESELECTED the pin FANS OUT to a selected side (below).
// A side that ends up with no pins — deselected, or selected but
// physically pin-less — allocates no band, no strip and no editor
// group: the layout closes up around the content that exists.
export const SIDE_KEYS = ["top", "left", "right", "bottom"];
export const SIDE_BITS = { top: 1, left: 2, right: 4, bottom: 8 };
// The DEFAULT selection — what an absent state.sides means for a
// package, in canonical SIDE_KEYS order. Mingjie's ruling
// (2026-12-23, on the rollout STM32 screenshot): a four-side part
// presented on two sides "is not 4 sides" — its deselected pins
// fan out through 45° diagonal leaders that cross (240 crossings
// measured on the STM32 default). So a QUAD package in the SQUARE
// family defaults to ALL FOUR sides: the true 4-side pinout,
// every leader straight. The DIAMOND family keeps { left, right }
// (forced there in any case — the classic diamond is a 2-side
// presentation), and every other package keeps the historic
// { left, right } default, so the {L,R}=absence convention for
// non-quads is unchanged. canonicalizeState (format.js) stores a
// selection only when it differs from this default — an explicit
// { left, right } on a square-family quad is therefore a real
// stored selection, honoured as stored.
export function defaultSidesOf(pkg, state) {
  if (pkg?.sides === 4 && orientOf(pkg, state).family === "square")
    return [...SIDE_KEYS];
  return ["left", "right"];
}
export function selSidesOf(state, pkg) {
  const s = new Set(Array.isArray(state?.sides)
    ? state.sides.filter(k => SIDE_KEYS.includes(k)) : []);
  let sel = s.size ? s : new Set(defaultSidesOf(pkg, state));
  // A two-side style's selection can only ever name its own
  // sides (2026-12-24 framing): sides live in the part's frame
  // and rotation maps them to chart sides, so the selectable
  // pair is { left, right } at 90°/270° and { top, bottom } at
  // 0°/180° — a stored selection naming any other chart side is
  // clamped to the pair (never a phantom side). Quad packages
  // and image parts (user-defined sides) are not clamped; a
  // 2-row header's columns are a two-side pair like any other
  // and clamp the same way, while a 1-row header is not clamped
  // (its stored selection is the part-frame single-side pick,
  // not a chart-side selection).
  if (pkg && !(pkg.sides === 4) && !pkg.img && pkg.header?.rows !== 1) {
    const pair = orientOf(pkg, state).k % 2 ? ["top", "bottom"] : ["left", "right"];
    const clamped = new Set([...sel].filter(k => pair.includes(k)));
    sel = clamped.size ? clamped : new Set(pair);
  }
  // A known package cannot turn off a side it has pins on
  // (Mingjie's ruling, 2026-12-24 00:51): for every non-image
  // package the effective selection always includes each chart
  // side carrying pins at the current orientation, so a stored
  // deselection of a pinned side migrates in effect to that
  // side selected — the part never enters the deselected-side
  // diagonal-fanout state. Side DESELECTION is an image-package
  // freedom only: an image part's selection is returned as
  // stored, pinned sides included or not.
  if (pkg && !pkg.img) {
    const numbered = (state?.pins || []).filter(p => p.n !== 0);
    if (numbered.length) {
      const o = orientOf(pkg, state);
      const chart = o.k ? rotateSides(physicalBands(pkg, numbered), o.k)
        : physicalBands(pkg, numbered);
      for (const k of SIDE_KEYS) if (chart[k].length) sel.add(k);
    }
  }
  return sel;
}
export const isLRSelection = sel =>
  sel.size === 2 && sel.has("left") && sel.has("right");
// Physical band assignment, in BAND READING ORDER for every side
// (left/right: top -> bottom; top/bottom: left -> right — the
// order the band reads on the chart). THE one side model
// (2026-12-24 unification, Mingjie: side behaviour is the user's
// decision in the editor, never package metadata): EVERY package
// resolves to this four-side assignment — sidePins4 lists when
// the part carries them, the perimeter derivation for quad
// packages, and for two-side data (sidePins lists, header
// columns, the default split) the same assignment with top and
// bottom empty. Never returns null.
export function physicalBands(pkg, numbered) {
  const byN = n => numbered.find(p => p.n === n) || null;
  if (pkg.sidePins4) {
    const b = pkg.sidePins4;
    // Style capability (2026-12-24): a two-side style (DIP /
    // SOIC / SOT — pkg.sides 2, not an image, not a header) has
    // no top/bottom assignment, whatever a stored sidePins4
    // says; canonicalize empties those lists and this is the
    // same guard for in-memory states.
    const twoSideStyle = !(pkg.sides === 4) && !pkg.img && !pkg.header;
    const { taken } = takeByNumber(numbered,
      [twoSideStyle ? [] : b.top, b.left, b.right,
       twoSideStyle ? [] : b.bottom]);
    return { top: taken[0], left: taken[1], right: taken[2],
             bottom: taken[3] };
  }
  if (pkg.sides === 4) {
    // Perimeter edges from the pin numbers (s = N/4): the left
    // edge runs 1..s top -> bottom, the bottom edge s+1..2s
    // left -> right, the right edge 2s+1..3s bottom -> top (band
    // order top -> bottom = descending), the top edge 3s+1..N
    // right -> left (band order left -> right = descending).
    // These are exactly the segments quadSides concatenates:
    // left band = top ++ left, right band = bottom-desc ++ right.
    const N = pkg.pins, s = Math.round(N / 4);
    const seq = (a, b) => Array.from({ length: Math.abs(b - a) + 1 },
      (_, i) => byN(a + Math.sign(b - a) * i)).filter(Boolean);
    return { top: seq(N, 3 * s + 1), left: seq(1, s),
             right: seq(3 * s, 2 * s + 1), bottom: seq(s + 1, 2 * s) };
  }
  if (pkg.sidePins) {
    const { taken } = takeByNumber(numbered,
      [pkg.sidePins[0], pkg.sidePins[1]]);
    return { top: [], left: taken[0], right: taken[1], bottom: [] };
  }
  if (pkg.header) {
    const cols = headerColumns(pkg.header, numbered);
    const { taken } = takeByNumber(numbered,
      [cols.left.map(p => p?.n), cols.right.map(p => p?.n)]);
    return { top: [], left: taken[0], right: taken[1], bottom: [] };
  }
  const half = Math.ceil(numbered.length / 2);
  const { taken } = takeByNumber(numbered,
    [numbered.slice(0, half).map(p => p.n),
     [...numbered.slice(half)].reverse().map(p => p.n)]);
  return { top: [], left: taken[0], right: taken[1], bottom: [] };
}
// Fanout redistribution. The perimeter walk (the direction pin
// numbering travels) is left -> bottom -> right -> top -> left.
// A deselected side's pins travel along the walk to the NEXT
// SELECTED side (cascading through other deselected sides) and
// land at the HEAD of that side's band, as one block per source
// side, nearest-upstream block first. Inside a block the pins are
// ordered by the target band's axis coordinate of their physical
// points — pad Y for the vertical bands, pad X for the rotated
// horizontal bands — which is the slope table below (a segment's
// pad coordinate rises or falls with the walk index w depending
// on which edge the pin sits on and which way the band reads).
// This rule reproduces today's two-band fanout EXACTLY for the
// { left, right } selection (top block ascending into Left,
// bottom block descending into Right — the quadSides sequences),
// and collapses to it: callers only invoke it off that path.
const WALK = ["left", "bottom", "right", "top"];
const AXIS_SLOPE = { // [target][segment] -> sign of axis coord vs w
  left:   { left: 1, bottom: -1, right: -1, top: 1 },
  right:  { left: 1, bottom: -1, right: -1, top: 1 },
  bottom: { left: 1, bottom: 1, right: -1, top: -1 },
  top:    { left: 1, bottom: 1, right: -1, top: -1 },
};
export function fanoutBands(physical, sel) {
  const walkIdx = new Map(); // pin -> walk position w
  { let w = 0;
    for (const seg of WALK) {
      const list = seg === "right" || seg === "top"
        ? [...physical[seg]].reverse() : physical[seg];
      for (const p of list) walkIdx.set(p, w++);
    } }
  const segOf = new Map();
  for (const seg of SIDE_KEYS) for (const p of physical[seg]) segOf.set(p, seg);
  // claimant[seg] = the selected side its pins land on (itself when
  // selected). Walk order is cyclic; every segment claims forward.
  const claimant = {};
  for (let i = 0; i < WALK.length; i++) {
    if (sel.has(WALK[i])) { claimant[WALK[i]] = WALK[i]; continue; }
    for (let j = 1; j <= WALK.length; j++)
      if (sel.has(WALK[(i + j) % WALK.length])) {
        claimant[WALK[i]] = WALK[(i + j) % WALK.length]; break;
      }
  }
  const out = { top: [], left: [], right: [], bottom: [] };
  for (const target of SIDE_KEYS) {
    if (!sel.has(target)) continue;
    // blocks from deselected segments claiming this target,
    // nearest-upstream first (walk distance from segment to target)
    const dist = seg => {
      const d = (WALK.indexOf(target) - WALK.indexOf(seg) +
        WALK.length) % WALK.length;
      return d === 0 ? WALK.length : d;
    };
    const blocks = WALK.filter(seg => seg !== target &&
      claimant[seg] === target && physical[seg].length)
      .sort((a, b) => dist(a) - dist(b));
    const pins = [];
    for (const seg of blocks) {
      const slope = AXIS_SLOPE[target][seg];
      pins.push(...[...physical[seg]].sort((a, b) =>
        slope * (walkIdx.get(a) - walkIdx.get(b))));
    }
    out[target] = [...pins, ...physical[target]];
  }
  return out;
}
// ---- Orientation (2026-12-23 design v3, rollout zero point) ----
// ONE orientation value per part (state.orient): a step index.
// 4-sided ICs step in 45° increments (the square's symmetry makes
// all 8 steps meaningful — the pin assignment rotates with the
// part); every other package steps in 90° increments (a rectangle
// has no 45° symmetry).
//
// THE ZERO POINT (Mingjie's rollout ruling, 2026-12-23): 0° is the
// pose with PIN 1 ON THE BOTTOM edge — the marking reads at the
// bottom. A quad's default is that pose (the axis-aligned SQUARE
// with pin 1 on its bottom side); a 2-side IC's familiar default
// pose (pins left/right, pin 1 top-left) is therefore 90° in this
// numbering, and its render is unchanged. The DEFAULT orientation
// is stored as the field's absence — step 0 for quad parts, step 1
// (90°) for everything else — so every existing file and link
// decodes to the same state as before; only the quad parts'
// default RENDER changes (deliberately, per the ruling).
//
// Parity splits the quad steps into two families: EVEN steps
// (0/90/180/270) draw the package as an axis-aligned SQUARE with
// the side selection live; ODD steps (45/135/225/315) draw the 45°
// DIAMOND with the sides forced to { left, right }. Within a
// family, k counts quarter turns (90° steps) of the part itself
// from the family's unrotated assignment: square k = step/2 + 3,
// diamond k = (step - 1)/2 (mod 4), flat k = step + 3 (mod 4) —
// the +3 is the zero-point shift above (k = 3 turns the physical
// left edge onto the bottom, putting pin 1 there). ONE anchor
// serves both quad families (rotation fix, 2026-12-23): every
// step adds 45° CLOCKWISE from the zero above — the diamond's k
// used to anchor at the historic 135° classic pose instead, so
// its degree labels lagged the square family's by 90° (a diamond
// labelled 45° rendered the pose the square family calls 135°).
// k remaps the physical assignment BEFORE the side-selection /
// fanout machinery runs (rotateSides below): the LRTB selector
// and the editor groups always name CHART edges, so fanout,
// collapse and drag downstream never see the rotation. Headers
// and connectors are flat parts like any other (unification
// completion, 2026-12-24): their columns are the part's two
// part-frame sides, and a 1-row header's single side — chosen in
// the part frame by the stored Left/Right pick (flip1 in
// headerColumns) — turns with the part exactly as a two-side
// package's sides do. Before this, orientOf reported k = 0 for
// headers and the degree list hid for them, the one family the
// rollout had left out.
//
// THE L=W RULE (rotation fix, Mingjie): the 45° steps exist only
// for a SQUARE body — a rectangle has no 45° symmetry. A quad
// part whose stored body has L != W offers only the 4 even steps;
// a stored diamond step on such a part degrades DOWN to the
// preceding square step (45° -> 0°, 135° -> 90°, 225° -> 180°,
// 315° -> 270°), in canonicalizeState on load and in orientOf
// below for states built or edited in memory.
export function orientOf(pkg, state) {
  const raw = Number.isInteger(state?.orient) ? state.orient : null;
  if (pkg?.sides === 4) {
    const s = raw == null ? 0 : ((raw % 8) + 8) % 8;
    const diamond = s % 2 === 1;
    const o = { steps: s, deg: s * 45, quad: true,
      family: diamond ? "diamond" : "square",
      k: diamond ? (((s - 1) % 8 + 8) % 8) / 2 : (s / 2 + 3) % 4 };
    if (o.family === "diamond") {
      const d = bodyDimsOf(pkg);
      if (d && d[0] !== d[1]) {
        const step = s - 1;
        return { steps: step, deg: step * 45, quad: true, family: "square",
          k: (step / 2 + 3) % 4 };
      }
    }
    return o;
  }
  const s = raw == null ? 1 : ((raw % 4) + 4) % 4;
  return { steps: s, deg: s * 90, family: "flat", k: (s + 3) % 4, quad: false };
}
// Stored body dimensions [W, L] in mm, parsed from the resolved
// package's body string ("7 × 5 mm"); null when the package
// carries no two-number body. The L=W rule above and the
// diamond's true-rectangle corners (render.js) both read it.
export const bodyDimsOf = pkg => {
  const m = typeof pkg?.body === "string" &&
    pkg.body.match(/([\d.]+)\s*×\s*([\d.]+)/);
  return m ? [+m[1], +m[2]] : null;
};
// The class-default step (stored as the field's absence).
export function orientDefault(pkg) {
  return pkg?.sides === 4 ? 0 : 1;
}
// Rotate a physical band assignment { top, left, right, bottom }
// (band reading order on every side) by k quarter turns CLOCKWISE
// — the part itself turns, so its edges cycle top -> right ->
// bottom -> left, and the two edges whose reading direction runs
// against the turn reverse. Verified against the DIP-8: at k = 1
// the left edge [1,2,3,4] becomes the top band [4,3,2,1] (pin 1
// lands on the top-right corner) and the right edge [8,7,6,5]
// becomes the bottom band [5,6,7,8].
const revList = a => [...a].reverse();
export function rotateSides(P, k) {
  let out = P;
  for (let i = 0; i < (((k % 4) + 4) % 4); i++)
    out = { top: revList(out.left), right: out.top,
            bottom: revList(out.right), left: out.bottom };
  return out;
}
// The two-band assignment (chart left/right lists) for the state:
// chartSides as always, EXCEPT a quad part in the diamond family
// at k > 0, whose bands are the rotated physical edges fanned
// into the two bands by the ONE diamond construction (rotation
// fix D2): left = reversed(top) ++ left, right = right ++
// reversed(bottom), over P = rotateSides(physical, k). The left
// band runs from the diamond's top vertex down its upper-left
// edge — the turned layout's top edge read END FIRST — then down
// the left edge; the old construction read that segment forward
// (top ++ left), which reversed one segment of the left band at
// every non-classic diamond step (measured: 66 inversions on the
// STM32's left band). At k = 0 the formula reproduces the
// quadSides sequences exactly (reversed physical top ++ physical
// left), so the k = 0 path still routes through chartSides,
// which is also where a complete sideOrder override is honoured.
// sideOrder is an orientation-relative override (the editor
// clears it when the orientation changes), so the rotated path
// recomputes from the physical assignment.
export function twoBandSides(pkg, numbered, state) {
  const o = orientOf(pkg, state);
  if (o.family === "diamond" && o.k) {
    const P = rotateSides(physicalBands(pkg, numbered), o.k);
    return { left: [...revList(P.top), ...P.left],
             right: [...P.right, ...revList(P.bottom)] };
  }
  return chartSides(pkg, numbered, state?.sideOrder);
}
// Effective chart bands for a state: a stored state.sideOrder4
// (the Pins editor's four-band assignment — drags, pin adds and
// removals write it) names chart edges directly, and a numbered
// pin it does not list is UNPLACED (the same rule the physical
// sidePins4 assignment applies). It is honoured wherever the
// band path is in play (see the guard at its use below): sides
// live in the part's own frame and rotation maps them to chart
// sides, so at 0° a DIP's two sides legitimately sit on the
// chart's top/bottom bands — what a two-side style can never
// have is a THIRD side.
// Otherwise the bands are the fanout of the physical assignment
// under the state's side selection. Returns
// { top, left, right, bottom } or null when the caller should use
// the two-band path. The two-band path is left only when nothing
// four-side is in play: selection { left, right } at the default
// orientation of a non-quad part. A quad part in the SQUARE family
// and any part at k > 0 always resolve here (their pins may sit
// on any chart edge); a quad in the DIAMOND family never does
// (its sides are forced to { left, right } — twoBandSides above).
// Parts with no stored selection and no four-side assignment of
// their own (normal ICs, two-side Custom parts) fan out under
// "every chart edge" — at k = 0 their top/bottom are physically
// empty, so that is exactly the { left, right } world; at k > 0
// the rotated pins stay on their rotated edges instead of being
// dragged back. Once the user stores a selection (the Sides row
// exists for every package now), the selection rules.
export function chartBands(pkg, numbered, state) {
  const o = orientOf(pkg, state);
  if (o.family === "diamond") return null;
  let physical = physicalBands(pkg, numbered);
  if (!pkg.sidePins4 && !pkg.sidePins && !(pkg.sides === 4)) {
    // Two-band-sourced packages (header columns, default split):
    // a complete state.sideOrder (a two-band drag) repartitions
    // their left/right lists, and the fanout below runs over the
    // user's partition — the pre-unification fallback, kept.
    const cs = chartSides(pkg, numbered, state?.sideOrder);
    physical = { top: [], left: cs.left.filter(Boolean),
                 right: cs.right.filter(Boolean), bottom: [] };
  }
  if (o.k) physical = rotateSides(physical, o.k);
  // Bottom-band rule (Mingjie 2026-12-24): "The EP pad is always
  // placed on bottom, if the IC has bottom pins, place it on the
  // left of the left most one on bottom, the same vertical style.
  // For IC without bottom pin, keep the current style." Pin 0 is
  // a member of the bottom band: when that band carries pins it
  // is prepended as the band's first entry and drawn exactly
  // like its neighbours; when the band is empty nothing changes
  // here and render.js's fallback drawings (QFN centre row,
  // centred band below the chart) run as before.
  const withEP = bands => {
    const ep = epPinOf(pkg, state);
    if (ep && bands.bottom.length && !bands.bottom.some(p => p.n === 0))
      return { ...bands, bottom: [ep, ...bands.bottom] };
    return bands;
  };
  // The four-band override is honoured wherever the band path
  // is genuinely in play: quad and image parts always; any part
  // turned from its default pose (k !== 0 — the rotated editor
  // groups ARE the band path there, for a DIP at 0° its two
  // sides sit on the chart's top/bottom); and any part whose
  // stored selection is not the plain { left, right }. At the
  // default two-band pose of a two-side style it is ignored —
  // a DIP has no third side for it to name.
  if (state?.sideOrder4 && (pkg.sides === 4 || pkg.img || o.k !== 0 ||
      !isLRSelection(selSidesOf(state, pkg)))) {
    const { taken } = takeByNumber(numbered,
      [state.sideOrder4.top, state.sideOrder4.left,
       state.sideOrder4.right, state.sideOrder4.bottom]);
    return withEP({ top: taken[0], left: taken[1],
      right: taken[2], bottom: taken[3] });
  }
  // 1-row header: exactly one side, living in the part frame —
  // the stored Left/Right pick chose the physical edge (flip1 in
  // headerColumns, baked by pkgOf), and the rotation above has
  // already mapped that edge to its chart side. The fanout under
  // that side is the identity on the assignment, at every step.
  // (Before headers took orientation this read the stored pick
  // directly — the same side at k = 0, where every legacy state
  // lives; a stored pick naming a side the part does not have,
  // e.g. ["top"] from a hand-written file, now resolves to the
  // physical side instead of fanning the row onto it.)
  if (pkg.header?.rows === 1) {
    const side = SIDE_KEYS.find(k => physical[k].length) || "right";
    return fanoutBands(physical, new Set([side]));
  }
  const sel = selSidesOf(state, pkg);
  const stored = Array.isArray(state?.sides) && state.sides.length > 0;
  const capable = pkg.sides === 4 || !!pkg.sidePins4;
  const fanSel = stored || capable ? sel : new Set(SIDE_KEYS);
  const forced = o.family === "square" || o.k > 0;
  if (!forced && isLRSelection(sel)) return null;
  return withEP(fanoutBands(physical, fanSel));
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
// Right-side editor order (2026-12-23, Item A; RETIRED as a state
// field by the 2026-12-24 side-order bundle): the Pins editor's
// RIGHT group could list pins in Natural order (pin numbers
// ascending top-to-bottom) or Reverse order (descending), with a
// package-derived default — Natural for normal packages, Reverse
// for Image packages and for Header packages with odd/even
// numbering. The per-side direction model (state.sideDir) replaced
// it: every side reads ascending by default, flipped sides are
// stored per side. These helpers remain ONLY as migration
// vocabulary — format.js/codec.js use the package default to
// migrate legacy rightOrder picks and legacy links (see
// legacyDefaultOrder in format.js). Nothing in the editor or the
// renderer reads them any more.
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
// Row-pitch scale (duplication-audit #4): the ONE definition of the
// gap scale every layer shares. A pin-pair row is lineHeightPt tall
// (block height + 14, floored at 68 so rows never overlap tall
// blocks); the pair pitch adds 16. gapKFor converts gap millimetres
// to chart points at a part's pitch: pair pitch (pt) / pitch (mm).
// The renderer (render.js LINE_H + gapK), the load-time legacy
// pt -> mm conversion (format.js) and the editor's gap clamp
// (app.js gapKOf) all call these — never restate the arithmetic.
export const lineHeightPt = chipH => Math.max(68, chipH + 14);
export const pairPitchPt = chipH => lineHeightPt(chipH) + 16;
export const gapKFor = (chipH, pitchMm) => pairPitchPt(chipH) / pitchMm;
