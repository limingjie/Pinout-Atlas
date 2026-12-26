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
  { id:"SOP-16W", ep:"varies", type:"SOIC", aliases:["SOIC-16W"], pins:16, sides:2, body:"7.5 × 10.3 mm", span:"10.3 mm", pitch:"1.27 mm", lead:"0.4 mm" },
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
  { id:"DIP-14", type:"DIP", aliases:["PDIP-14"], pins:14, sides:2, body:"6.35 × 19.05 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-16", type:"DIP", aliases:["PDIP-16"], pins:16, sides:2, body:"6.35 × 19.05 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-18", type:"DIP", aliases:[], pins:18, sides:2, body:"6.35 × 22.9 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-20", type:"DIP", aliases:[], pins:20, sides:2, body:"6.35 × 25.4 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-24", type:"DIP", aliases:[], pins:24, sides:2, body:"13.8 × 30.5 mm", span:"15.24 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-28", type:"DIP", aliases:[], pins:28, sides:2, body:"13.8 × 35.6 mm", span:"15.24 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-28N", type:"DIP", aliases:[], pins:28, sides:2, body:"7.3 × 34.7 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-40", type:"DIP", aliases:[], pins:40, sides:2, body:"13.7 × 52.3 mm", span:"15.24 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-64", type:"DIP", aliases:[], pins:64, sides:2, body:"20.4 × 81.5 mm", span:"22.86 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  // QFN / DFN (4-sided)
  { id:"QFN-16", ep:"inherent", type:"QFN", aliases:[], pins:16, sides:4, body:"3.0 × 3.0 mm", span:"3.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
  { id:"QFN-20", ep:"inherent", type:"QFN", aliases:[], pins:20, sides:4, body:"3.0 × 3.0 mm", span:"3.0 mm", pitch:"0.4 mm", lead:"0.2 mm" },
  { id:"QFN-24", ep:"inherent", type:"QFN", aliases:[], pins:24, sides:4, body:"4.0 × 4.0 mm", span:"4.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
  { id:"QFN-28", ep:"inherent", type:"QFN", aliases:["QFN28"], pins:28, sides:4, body:"4.0 × 4.0 mm", span:"4.0 mm", pitch:"0.4 mm", lead:"0.2 mm", note:"45° diamond layout" },
  { id:"QFN-32", ep:"inherent", type:"QFN", aliases:[], pins:32, sides:4, body:"5.0 × 5.0 mm", span:"5.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
  { id:"QFN-48", ep:"inherent", type:"QFN", aliases:[], pins:48, sides:4, body:"7.0 × 7.0 mm", span:"7.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
  // SOT
  { id:"SOT-23-6",type:"SOT", aliases:["SOT23-6"], pins:6, sides:2, body:"1.6 × 2.9 mm", span:"2.8 mm", pitch:"0.95 mm", lead:"0.4 mm" },
  { id:"SOT-23-8",type:"SOT", aliases:["SOT23-8"], pins:8, sides:2, body:"1.6 × 2.9 mm", span:"2.8 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"TO-220-3", lr:[3,1], leadPos:[[0,1,2],[1]], sidePins:[[1,2,3],[]], tabW:7.9, tabL:6.0, tabHole:3.7, tabHoleQ:2.79, tabSide:"right", type:"TO", aliases:["TO-220"], pins:3, sides:2, body:"15.0 × 10.2 mm", span:"28.8 mm", pitch:"2.54 mm", lead:"0.8 mm" },
  { id:"TO-220-2", lr:[2,1], leadPos:[[0,2],[1]], sidePins:[[1,2],[]], pkgGap:{2:1}, tabW:7.9, tabL:6.0, tabHole:3.7, tabHoleQ:2.79, tabSide:"right", type:"TO", aliases:["TO-220AC"], pins:2, sides:2, body:"15.0 × 10.2 mm", span:"28.8 mm", pitch:"2.54 mm", lead:"0.8 mm" },
  { id:"TO-220-5", lr:[5,1], leadPos:[[0,1,2,3,4],[1]], sidePins:[[1,2,3,4,5],[]], tabW:7.9, tabL:6.0, tabHole:3.7, tabHoleQ:2.79, tabSide:"right", type:"TO", aliases:[], pins:5, sides:2, body:"15.0 × 10.2 mm", span:"28.8 mm", pitch:"1.70 mm", lead:"0.8 mm" },
  { id:"TO-220F-3", lr:[3,1], leadPos:[[0,1,2],[1]], sidePins:[[1,2,3],[]], tabW:10.2, tabL:6.7, tabHole:3.2, tabHoleQ:3.3, tabSide:"right", tabPlastic:true, type:"TO", aliases:["TO-220FP"], pins:3, sides:2, body:"15.9 × 10.2 mm", span:"29.6 mm", pitch:"2.54 mm", lead:"0.8 mm" },
  { id:"TO-220F-2", lr:[2,1], leadPos:[[0,2],[1]], sidePins:[[1,2],[]], pkgGap:{2:1}, tabW:10.2, tabL:6.7, tabHole:3.2, tabHoleQ:3.3, tabSide:"right", tabPlastic:true, type:"TO", aliases:["TO-220FP-2"], pins:2, sides:2, body:"15.9 × 10.2 mm", span:"29.6 mm", pitch:"2.54 mm", lead:"0.8 mm" },
  { id:"TO-252-3", lr:[3,1], leadPos:[[0,1,2],[1]], sidePins:[[1,2,3],[]], tabW:5.2, tabSide:"right", type:"TO", aliases:["DPAK"], pins:3, sides:2, body:"6.1 × 6.5 mm", span:"9.9 mm", pitch:"2.29 mm", lead:"0.8 mm" },
  { id:"TO-252-3C", lr:[2,1], leadPos:[[0,2],[1]], sidePins:[[1,3],[]], pkgGap:{3:1}, tabW:5.2, tabSide:"right", type:"TO", aliases:["DPAK"], pins:2, sides:2, body:"6.1 × 6.5 mm", span:"9.9 mm", pitch:"2.29 mm", lead:"0.8 mm" },
  { id:"TO-252-5", lr:[5,1], leadPos:[[0,1,2,3,4],[1]], sidePins:[[1,2,3,4,5],[]], tabW:5.3, tabSide:"right", type:"TO", aliases:["DPAK"], pins:5, sides:2, body:"6.1 × 6.5 mm", span:"9.9 mm", pitch:"1.27 mm", lead:"0.5 mm" },
  { id:"TO-263-3", lr:[3,1], leadPos:[[0,1,2],[1]], sidePins:[[1,2,3],[]], tabW:8.4, tabSide:"right", type:"TO", aliases:["D2PAK"], pins:3, sides:2, body:"9.1 × 10.2 mm", span:"15.3 mm", pitch:"2.54 mm", lead:"0.8 mm" },
  { id:"TO-263-3C", lr:[2,1], leadPos:[[0,2],[1]], sidePins:[[1,3],[]], pkgGap:{3:1}, tabW:8.4, tabSide:"right", type:"TO", aliases:["D2PAK 2L", "D2PAK"], pins:2, sides:2, body:"9.1 × 10.2 mm", span:"15.3 mm", pitch:"2.54 mm", lead:"0.8 mm" },
  { id:"TO-263-5", lr:[5,1], leadPos:[[0,1,2,3,4],[1]], sidePins:[[1,2,3,4,5],[]], tabW:8.4, tabSide:"right", type:"TO", aliases:["D2PAK"], pins:5, sides:2, body:"9.1 × 10.2 mm", span:"15.3 mm", pitch:"1.70 mm", lead:"0.8 mm" },
  { id:"TO-126", lr:[3,1], leadPos:[[0,1,2],[1]], sidePins:[[1,2,3],[]], tabW:7.5, tabL:5.3, tabHole:3.1, tabHoleQ:3.75, tabSide:"right", type:"TO", aliases:["SOT-32"], pins:3, sides:2, body:"10.8 × 7.5 mm", span:"26.7 mm", pitch:"2.29 mm", lead:"0.8 mm" },
  { id:"TO-218-3", lr:[3,1], leadPos:[[0,1,2],[1]], sidePins:[[1,2,3],[]], tabW:11.0, tabL:6.0, tabHole:4.05, tabHoleQ:4.0, tabSide:"right", type:"TO", aliases:["SOT-93"], pins:3, sides:2, body:"20.3 × 15.0 mm", span:"31.0 mm", pitch:"5.45 mm", lead:"0.65 mm" },
  { id:"TO-247-3", lr:[3,1], leadPos:[[0,1,2],[1]], sidePins:[[1,2,3],[]], tabW:14.5, tabL:7.3, tabHole:3.6, tabHoleQ:5.5, tabSide:"right", type:"TO", aliases:["TO-247AC"], pins:3, sides:2, body:"21.0 × 15.9 mm", span:"33.9 mm", pitch:"5.45 mm", lead:"1.2 mm" },
  { id:"TO-251-3", lr:[3,1], leadPos:[[0,1,2],[1]], sidePins:[[1,2,3],[]], tabW:5.2, tabL:1.1, tabSide:"right", type:"TO", aliases:["IPAK"], pins:3, sides:2, body:"7.2 × 6.5 mm", span:"16.5 mm", pitch:"2.29 mm", lead:"0.8 mm" },
  { id:"TO-262-3", lr:[3,1], leadPos:[[0,1,2],[1]], sidePins:[[1,2,3],[]], tabW:10.1, tabL:1.65, tabSide:"right", type:"TO", aliases:["I2PAK"], pins:3, sides:2, body:"10.7 × 10.2 mm", span:"24.5 mm", pitch:"2.54 mm", lead:"0.8 mm" },
  { id:"TO-92-3", lr:[3,0], leadPos:[[0,1,2],[]], sidePins:[[1,2,3],[]], type:"TO", aliases:["TO-92"], pins:3, sides:2, body:"5.2 × 4.5 mm", span:"19.3 mm", pitch:"1.27 mm", lead:"0.4 mm" },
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
  { id:"DIP-4",   type:"DIP", aliases:["PDIP-4"], pins:4, sides:2, body:"6.5 × 4.6 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
  { id:"DIP-24N", type:"DIP", aliases:[], pins:24, sides:2, body:"6.35 × 31.75 mm", span:"7.62 mm rows", pitch:"2.54 mm", lead:"0.5 mm" },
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
  { id:"QFN-28-5x5", ep:"inherent", type:"QFN", aliases:["QFN-28 · 5×5"], pins:28, sides:4, body:"5.0 × 5.0 mm", span:"5.0 mm", pitch:"0.5 mm", lead:"0.25 mm" },
  { id:"QFN-28-4x4-045", ep:"inherent", type:"QFN", aliases:["QFN-28 · 4×4 · 0.45"], pins:28, sides:4, body:"4.0 × 4.0 mm", span:"4.0 mm", pitch:"0.45 mm", lead:"0.22 mm" },
  { id:"QFN-56", ep:"inherent", type:"QFN", aliases:[], pins:56, sides:4, body:"7.0 × 7.0 mm", span:"7.0 mm", pitch:"0.4 mm", lead:"0.2 mm" },
  { id:"QFN-60", ep:"inherent", type:"QFN", aliases:[], pins:60, sides:4, body:"7.0 × 7.0 mm", span:"7.0 mm", pitch:"0.4 mm", lead:"0.2 mm" },
  { id:"QFN-48-6x6", ep:"inherent", type:"QFN", aliases:["QFN-48 · 6×6"], pins:48, sides:4, body:"6.0 × 6.0 mm", span:"6.0 mm", pitch:"0.4 mm", lead:"0.2 mm" },
  { id:"PLCC-52", type:"PLCC", aliases:["PLCC52"], pins:52, sides:4, body:"19.1 × 19.1 mm", span:"20.07 mm", pitch:"1.27 mm", lead:"0.43 mm" },
  // ch32fun typicals blockers (WCH datasheets, package chapters):
  // QFN-32 4x4/0.4 (CH32V006DS0 V1.8 Ch.4; also CH32V203DS0 V3.0
  // Ch.5 for K8U7), QFN-48 5x5/0.35 (CH583DS1 V1.8 Ch.21 for
  // CH582M/CH583M; same form as CH32V208DS0's QFN48X5), QFN-12
  // 2x2/0.4 (CH32V006DS0 V1.8 Ch.4 — pitch is 0.4, not 0.5),
  // QFN-68 8x8/0.4 + QFN-88 10x10/0.4 + QFN-128 12.3x12.3/0.35 +
  // QFN60x6 6x6/0.35 (CH32H417DS0 V1.9 Ch.4 packages table; the
  // 12.3 body is as printed, not a typo), QSOP-24 3.9x8.7/0.635
  // (CH32V006DS0 V1.8 Ch.4), QSOP-28 3.9x9.9/0.635 (CH32V203DS0
  // V3.0 Ch.5). QSOP is its own type since 2026-12-25 (JEDEC
  // MO-137: 3.9 body / 0.635 pitch / 6.0 span, vs SSOP MO-150
  // 5.3 / 0.65 / 7.8 — genuinely different; the split changed
  // no dimension). QFN-60-6x6 is body-suffixed because the
  // RP2350 7x7 entry holds the plain QFN-60 id.
  { id:"QFN-32-4x4", ep:"inherent", type:"QFN", aliases:["QFN-32 · 4×4"], pins:32, sides:4, body:"4.0 × 4.0 mm", span:"4.0 mm", pitch:"0.4 mm", lead:"0.2 mm" },
  { id:"QFN-48-5x5", ep:"inherent", type:"QFN", aliases:["QFN-48 · 5×5"], pins:48, sides:4, body:"5.0 × 5.0 mm", span:"5.0 mm", pitch:"0.35 mm", lead:"0.18 mm" },
  { id:"QFN-12", ep:"inherent", type:"QFN", aliases:[], pins:12, sides:4, body:"2.0 × 2.0 mm", span:"2.0 mm", pitch:"0.4 mm", lead:"0.2 mm" },
  { id:"QFN-68", ep:"inherent", type:"QFN", aliases:[], pins:68, sides:4, body:"8.0 × 8.0 mm", span:"8.0 mm", pitch:"0.4 mm", lead:"0.2 mm" },
  { id:"QFN-60-6x6", ep:"inherent", type:"QFN", aliases:["QFN-60 · 6×6"], pins:60, sides:4, body:"6.0 × 6.0 mm", span:"6.0 mm", pitch:"0.35 mm", lead:"0.18 mm" },
  { id:"QFN-88", ep:"inherent", type:"QFN", aliases:[], pins:88, sides:4, body:"10.0 × 10.0 mm", span:"10.0 mm", pitch:"0.4 mm", lead:"0.2 mm" },
  { id:"QFN-128", ep:"inherent", type:"QFN", aliases:[], pins:128, sides:4, body:"12.3 × 12.3 mm", span:"12.3 mm", pitch:"0.35 mm", lead:"0.18 mm" },
  { id:"QSOP-24", type:"QSOP", aliases:[], pins:24, sides:2, body:"3.9 × 8.7 mm", span:"6.0 mm", pitch:"0.635 mm", lead:"0.3 mm" },
  { id:"QSOP-28", type:"QSOP", aliases:[], pins:28, sides:2, body:"3.9 × 9.9 mm", span:"6.0 mm", pitch:"0.635 mm", lead:"0.3 mm" },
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
  SOT: "SOT-23-6", QFP: "LQFP-64-10x10", QSOP: "QSOP-24",
  TO: "TO-220-3", PLCC: "PLCC-52" };
const CP_MARGIN = { SOIC: 0.3, DIP: 1.2, QFN: 0.6, SOT: 0.5, QFP: 0.3,
  QSOP: 0.7, TO: 0.5, PLCC: 1.7 };
const cpNum = s => parseFloat(String(s).match(/[\d.]+/)?.[0] || 0);
const cpEntry = type => { const p = pkgById(CP_REFERENCE[type]);
  return { bodyW: cpNum(p.body), span: cpNum(p.span), margin: CP_MARGIN[type],
    pitch: cpNum(p.pitch), lead: cpNum(p.lead) }; };
export const CP_FAMILY = { SOIC: cpEntry("SOIC"), DIP: cpEntry("DIP"),
  QFN: cpEntry("QFN"), SOT: cpEntry("SOT"), QFP: cpEntry("QFP"),
  QSOP: cpEntry("QSOP"), TO: cpEntry("TO"), PLCC: cpEntry("PLCC"),
  // Image type: bodyW/bodyL/pitch are the board's real dimensions
  // in mm (Width x Length, pitch = the real pin pitch). The chart
  // scales them by one factor k = pair pitch / pitch, so pitch
  // defines the pin row height and the area follows the same
  // scale. Span mirrors bodyW (unused — no leads), lead unused.
  // Defaults (2026-12-24, Mingjie): a 16-pin board, 8 pins a side
  // at the standard 2.54 pitch — Length 20.32 = 8 x 2.54 fits the
  // 8-pin rows exactly, Width 12.7 = 5 x 2.54, lead 0 (no leads).
  IMG:{bodyW:12.7,bodyL:20.32,span:12.7,margin:2.5,pitch:2.54,lead:0} };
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
// badgeSpacer, remap) or a user gap (gap / gapSet / gapList).
// Anything else is an empty pin entry.
export const pinHasContent = pin =>
  (pin.rows || []).some(row => row.length > 0) ||
  !!pin.gap || !!pin.gapSet ||
  (Array.isArray(pin.gapList) && pin.gapList.length > 0);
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
