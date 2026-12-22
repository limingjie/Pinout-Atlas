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
  { id:"SOT-223", lr:[3,1], leadPos:[[0,1,2],[1]], chartL:[1,2,3], chartR:[4], tabW:3.0, type:"SOT", aliases:[], pins:4, sides:2, body:"3.5 × 6.5 mm", span:"7.0 mm", pitch:"2.3 mm", lead:"0.7 mm" },
  { id:"SOT-23-3", lr:[2,1], leadPos:[[0,2],[1]],type:"SOT", aliases:["SOT23"], pins:3, sides:2, body:"1.3 × 2.9 mm", span:"2.3 mm", pitch:"0.95 mm", lead:"0.4 mm" },
  { id:"SOT-23-5", lr:[3,2], leadPos:[[0,1,2],[0,2]], chartL:[1,2,3], chartR:[5,null,4],type:"SOT", aliases:["SOT23-5"], pins:5, sides:2, body:"1.6 × 2.9 mm", span:"2.8 mm", pitch:"0.95 mm", lead:"0.4 mm" },
  { id:"SC-70-5", lr:[3,2], leadPos:[[0,1,2],[0,2]], chartL:[1,2,3], chartR:[5,null,4], type:"SOT", aliases:["SOT-353"], pins:5, sides:2, body:"1.25 × 2.0 mm", span:"2.1 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"SC-70-6", type:"SOT", aliases:["SOT-363"], pins:6, sides:2, body:"1.25 × 2.0 mm", span:"2.1 mm", pitch:"0.65 mm", lead:"0.3 mm" },
  { id:"SOT-89", lr:[2,1], leadPos:[[0,2],[1]], chartL:[1,3], chartR:[2],  type:"SOT", aliases:[], pins:3, sides:2, body:"2.5 × 4.5 mm", span:"4.1 mm", pitch:"1.5 mm", lead:"0.45 mm" },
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
];
// Function sets: name -> block/text colors. Fully user-defined in the editor;
// the renderer makes no assumption about any label (T1, T2, ... treated equal).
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
export const epOf = pkg => !pkg?.ep ? null
  : { inherent: pkg.ep === "inherent",
      size: pkg.ep === "inherent" || pkg.ep === "varies" ? null : pkg.ep,
      varies: pkg.ep === "varies" };
export const pkgById = id => PACKAGES.find(p => p.id === id) || PACKAGES[0];
// Pins beyond the package count are kept greyed out in the editor in case
// the user reverts to a bigger package; they must not affect the chart.
export const pkgPinCount = state => state.pkg === "Custom"
  ? state.pkgCustom?.pins : pkgById(state.pkg)?.pins;
export const activePins = state => {
  const count = pkgPinCount(state);
  return (state.pins || []).filter(p => p.n === 0 || count == null || p.n <= count);
};

// fn: [label, category, kind?, column?, line?]  kind "r" = remap (dashed + _)
const F = (label, cat, kind, col, line) => ({ label, cat, kind, col, line });
const pad = (name, fns) => ({ name, fns });
const pin = (n, badges, pads, extra={}) => ({ n, badges, pads, ...extra });

export function blankPart(pkgId) {
  const p = pkgById(pkgId);
  return { part:"", pkg:pkgId, marking:[], logo:"",
    spec:"", pins:Array.from({length:p.pins},(_,i)=>pin(i+1,[],[pad("",[])])) };
}

// Generic starter example shown on first load: no specific part,
// just enough to show every element (sets, shared pad, badges).
export const GENERIC_EXAMPLE = {
  part:"EXAMPLE", pkg:"SOP-8", marking:["EXAMPLE","SOP-8"], logo:"",
  spec:"Generic example — edit anything, or open an example above",
  pins:[
    pin(1,["IO"],[pad("PA0",[F("PA0","GPIO",null,0,0),F("ADC0","ADC",null,1,0),F("TX","USART",null,2,0)])]),
    pin(2,["IO"],[pad("PA1",[F("PA1","GPIO",null,0,0),F("OSCI","XTAL",null,1,0)])]),
    pin(3,["IO"],[pad("PA2",[F("PA2","GPIO",null,0,0),F("OSCO","XTAL",null,1,0)])]),
    pin(4,["P"],[pad("VDD",[F("VDD","Power",null,0,0)])],{note:"3.3V"}),
    pin(5,["G"],[pad("GND",[F("GND","Ground",null,0,0)])]),
    pin(6,["IO"],[pad("PB0",[F("PB0","GPIO",null,0,0),F("SDA","I2C",null,1,0),F("PWM0","PWM",null,2,0)])]),
    pin(7,["IO"],[pad("PB1",[F("PB1","GPIO",null,0,0),F("SCL","I2C",null,1,0),F("RX_","USART","r",2,0)])]),
    pin(8,["IO"],[pad("PB2",[F("PB2","GPIO",null,0,0),F("SWIO","Debug",null,1,0)])]),
  ],
};

// Rows model: a pin is a list of rows of blocks, like lines in a text
// editor. A block is a function {label,cat,kind} or a spacer {spacer:true}
// occupying one block slot. Old pad-based data converts: each pad line
// becomes a row, column gaps become spacers.

// Each part carries only the function sets it uses; the rest stay in the
// predefined library (DEFAULT_SETS) for the user to add when needed.
function usedSets(part) {
  const cats = new Set();
  JSON.stringify(part.pins, (k, v) => { if (k === "cat") cats.add(v); return v; });
  const ORDER = part.setsOrder || ["GPIO","Power","XTAL","ANT","USB","Timer","Debug","SPI","I2C","PWM","USART","ADC","LCD"];
  const sets = DEFAULT_SETS.filter(s => cats.has(s.name))
    .sort((a,b) => (ORDER.indexOf(a.name)+99*(ORDER.indexOf(a.name)<0)) -
                   (ORDER.indexOf(b.name)+99*(ORDER.indexOf(b.name)<0)));
  return sets.length ? structuredClone(sets)
    : structuredClone(DEFAULT_SETS.filter(s =>
        ["GPIO", "Power", "Ground", "Default"].includes(s.name)));
}
for (const part of [GENERIC_EXAMPLE])
  if (!part.sets) part.sets = usedSets(part);

export function normalizeState(state) {
  for (const pin of state.pins || []) {
    if (pin.rows) continue;
    pin.rows = [];
    for (const pad of pin.pads || []) {
      const byLine = {};
      for (const f of pad.fns) (byLine[f.line || 0] ||= []).push(f);
      const keys = Object.keys(byLine).map(Number).sort((a,b) => a-b);
      if (!keys.length) { pin.rows.push([]); continue; }
      for (const k of keys) {
        const row = [];
        for (const f of byLine[k].sort((a,b) => (a.col||0)-(b.col||0))) {
          while (row.length < (f.col || 0)) row.push({ spacer:true });
          row.push({ label:f.label, cat:f.cat, kind:f.kind });
        }
        pin.rows.push(row);
      }
    }
    if (!pin.rows.length) pin.rows = [[]];
    delete pin.pads;
  }
  for (const pin of state.pins || []) {
    // legacy lead rows merge into the following function row:
    // badges lead the row, comment ends it
    for (let i = pin.rows.length - 1; i >= 0; i--) {
      if (!pin.rows[i].lead) continue;
      const [leadRow] = pin.rows.splice(i, 1);
      const target = pin.rows[i] || pin.rows[i - 1] || (pin.rows[0] = []);
      target.unshift(...leadRow.filter(b => b.badge));
      target.push(...leadRow.filter(b => b.comment));
    }
    if (pin.badges?.length || pin.note || pin.leadLine) {
      const target = pin.rows[Math.min(pin.leadLine || 0, pin.rows.length - 1)];
      target.unshift(...(pin.badges || []).map(label => ({ badge: label })));
      if (pin.note) target.push({ comment: pin.note });
      delete pin.badges; delete pin.note; delete pin.leadLine;
    }
    if (!pin.rows.length) pin.rows = [[]];
    // badge colour is defined by its function set, everywhere
    const badgeCat = { IO:"GPIO", A:"ADC", "5V":"Power", P:"Power", G:"Ground" };
    for (const row of pin.rows) for (const b of row)
      if (b.badge && !b.cat && badgeCat[b.badge]) b.cat = badgeCat[b.badge];
  }
  // CH592F column corrections for drafts saved before the audit
  if (state.part === "CH592F") for (const pin of state.pins || [])
    for (const row of pin.rows) {
      const fns = row.filter(b => b.label);
      const setCol = (label, col) => { const f = fns.find(b => b.label === label);
        if (f) f.col = col; };
      for (const f of fns) {
        if (/^(SEG|COM)/.test(f.label)) f.col = 6;
        if (/^AIN/.test(f.label)) f.col = 5;
      }
      setCol("RI_",5); setCol("DCD_",5);
      setCol("TXD0",3); setCol("RXD0",3); setCol("PWM9",4); setCol("PWM7",4);
      setCol("PWM5",2); setCol("PWM4",2);
      for (const f of fns) if (/^P[AB]\d+$/.test(f.label)) f.col = 0;
      setCol("ANT",0); setCol("VINTA",0); setCol("X32MO",0); setCol("X32MI",0);
      setCol("VDCID",0); setCol("VSW",0); setCol("VDCIA",0); setCol("GND",0);
      const rx = fns.find(b => b.label === "RXD1" && pin.n === 11);
      if (rx) { rx.label = "RXD1_"; rx.kind = "r"; }
    }
  // definition order is outward from the IC: A/5V first, IO second
  for (const pin of state.pins || []) for (const row of pin.rows) {
    const bi = row.findIndex(b => b.badge === "IO");
    if (bi >= 0 && row[bi + 1]?.badge) [row[bi], row[bi + 1]] = [row[bi + 1], row[bi]];
  }
  return state;
}
export const pinFns = pin => (pin.rows || []).flat().filter(b => !b.spacer);
