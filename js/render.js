// SVG renderer simulating the WCH-MCU-Pinouts PNG design language:
// category columns, overflow wrap lines, shared-pad sub-rows with the lead
// anchored on one sub-row, rich-text chips, badges, dimension inset, legend.
import { pkgById } from "./data.js";

export const CAT = {
  g:["#1e9bf0","#fff","GPIO"], p:["#ff0000","#fff","Power"], n:["#424242","#fff","Ground"],
  d:["#ff7043","#fff","SWIO"], x:["#bbdefb","#0d2a6b","XTAL"], a:["#ffc400","#111","ADC"],
  i:["#c04df0","#fff","I2C"], s:["#0d2a6b","#fff","SPI"], u:["#ec008c","#fff","USART"],
  t:["#00796b","#fff","Timer"], o:["#b6f000","#111","OPAMP"], r:["#ff0000","#fff","Reset"],
  pwm:["#00bcd4","#fff","PWM"], c:["#00bfa5","#fff","CAP"], usb:["#90a4ae","#fff","USB"],
  in:["#607d8b","#fff","Input"], out:["#37474f","#fff","Output"], lcd:["#9e9d24","#111","LCD"],
};
const PRIORITY = ["g","p","n","r","d","a","x","i","s","u","usb","pwm","c","t","o","in","out","lcd"];
const FONT = "'Noto Sans Condensed','Arial Narrow',sans-serif";
const MONO = "'DejaVu Sans Mono',monospace";
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// One uniform block size for every pin function (legend included).
// Customize via state.style = {chipW, chipH} or the Style controls in the editor.
let CHIP_W = 132, CHIP_H = 54;
const PITCH = () => CHIP_W + 14, LINE_H = 68;

function segments(label, cat) {
  if (cat === "g" && label[0] === "P") return [[label[0],"#ffeb3b",1],[label.slice(1),"#fff",1]];
  if (cat === "a") { const n = label.startsWith("AE") ? 2 : 1;
    return [[label.slice(0,n),"#1565c0",1],[label.slice(n),"#111",1]]; }
  if (cat === "t" && /\d/.test(label[1]||"")) return [[label.slice(0,2),"#ffeb3b",.72],[label.slice(2),"#fff",1]];
  if (cat === "o" && label.startsWith("OPA")) return [["OPA","#1565c0",1],[label.slice(3),"#111",1]];
  return [[label, (CAT[cat]||CAT.g)[1], 1]];
}
function chip(x, cy, fn, dim) {
  const [fill] = CAT[fn.cat] || CAT.g;
  const dash = fn.kind === "r" ? ` stroke="#222" stroke-width="2.5" stroke-dasharray="7 5"` : "";
  const segs = segments(fn.label, fn.cat);
  let fs = 40, total = segs.reduce((a,[t,,s]) => a + t.length * fs * .47 * s, 0);
  if (total > CHIP_W - 14) { fs = Math.floor(fs * (CHIP_W - 14) / total); total = CHIP_W - 14; }
  const tx = x + (CHIP_W - total) / 2;
  const tspans = segs.map(([t,c,s]) => `<tspan fill="${c}" font-size="${(fs*s).toFixed(0)}">${esc(t)}</tspan>`).join("");
  return `<g opacity="${dim ? .18 : 1}"><rect x="${x}" y="${cy-CHIP_H/2}" width="${CHIP_W}" height="${CHIP_H}" rx="9" fill="${fill}"${dash}/>` +
    `<text x="${tx.toFixed(0)}" y="${(cy+fs*.36).toFixed(0)}" font-family="${FONT}" font-weight="600">${tspans}</text></g>`;
}
function badge(cx, cy, text) {
  const fill = {IO:"#1e9bf0",A:"#ffc400","5V":"#ff0000",P:"#ff0000",G:"#424242"}[text] || "#607d8b";
  return `<circle cx="${cx}" cy="${cy}" r="27" fill="${fill}"/>` +
    `<text x="${cx}" y="${cy+9}" text-anchor="middle" font-family="${FONT}" font-size="26" font-weight="700" fill="${text==="A"?"#111":"#fff"}">${esc(text)}</text>`;
}
// Lines for a pin: [{pad, fns:[{...fn,col}]}] honouring explicit col/line,
// otherwise category-priority columns with wrap after 6.
function pinLines(pin, view) {
  const lines = [];
  for (const pad of pin.pads) {
    let fns = pad.fns.filter(f => view === "full" || f.kind !== "r");
    if (!fns.length) { if (pin.pads.length === 1) lines.push({pad:pad.name, fns:[]}); continue; }
    if (fns.some(f => f.col !== undefined)) {
      const byLine = {};
      for (const f of fns) (byLine[f.line||0] ||= []).push(f);
      for (const k of Object.keys(byLine).map(Number).sort((a,b)=>a-b))
        lines.push({pad:pad.name, fns:byLine[k]});
    } else {
      fns = [...fns].sort((a,b) => PRIORITY.indexOf(a.cat) - PRIORITY.indexOf(b.cat));
      for (let i = 0; i < fns.length; i += 6)
        lines.push({pad:pad.name, fns:fns.slice(i,i+6).map((f,j)=>({...f,col:j}))});
    }
  }
  return lines.length ? lines : [{pad:"",fns:[]}];
}

export function renderSVG(state, opts = {}) {
  const view = opts.view || state.view || "full";
  const query = (opts.query || "").trim().toLowerCase();
  const pkg = pkgById(state.pkg);
  const half = Math.ceil(state.pins.length / 2);
  const left = state.pins.slice(0, half), right = [...state.pins.slice(half)].reverse();
  const rows = Math.max(left.length, right.length);
  const linesOf = p => pinLines(p, view);
  // lead spacing from tallest pin pair
  const spacing = rows <= 5 ? 140 : rows <= 8 ? 128 : 116;
  CHIP_W = state.style?.chipW || 132; CHIP_H = state.style?.chipH || 54;
  const W = 2800, headerH = 210; // IC and title exactly centered at W/2
  const leadY = i => headerH + 190 + i * spacing;
  const bodyBottom = leadY(rows - 1) + spacing * .75;
  const legendY = bodyBottom + 70, H = legendY + 150;
  const pkgW = 340, pkgX = W/2 - pkgW/2, pkgTop = leadY(0) - 95, pkgBot = leadY(rows-1) + 95;
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H.toFixed(0)}" viewBox="0 0 ${W} ${H.toFixed(0)}">`,
    `<title>${esc(state.part)} pinout (${esc(state.pkg)})</title>`,
    `<rect width="${W}" height="${H.toFixed(0)}" fill="#fff"/>`];
  // header
  out.push(`<rect x="40" y="38" width="265" height="74" rx="10" fill="#111"/>` +
    `<text x="172" y="92" text-anchor="middle" font-family="${FONT}" font-size="56" fill="#fff">PINOUT</text>` +
    `<text x="330" y="95" font-family="${FONT}" font-size="56" fill="#111">by Mingjie Li</text>` +
    `<text x="40" y="162" font-family="${MONO}" font-size="38" fill="#111">https://limingjie.github.io/Pinout-Atlas/</text>` +
    `<text x="${W/2}" y="158" text-anchor="middle" font-family="${FONT}" font-size="168" fill="#111" letter-spacing="-3">${esc(state.part)}</text>`);
  if (view !== "full")
    out.push(`<rect x="1935" y="42" width="445" height="82" rx="12" fill="#e8e8e8" stroke="#111" stroke-width="3" stroke-dasharray="12 8"/>` +
      `<text x="2157" y="102" text-anchor="middle" font-family="${FONT}" font-size="58" fill="#111">No Remapping</text>`);
  out.push(`<text x="${pkgX+pkgW/2}" y="${pkgTop-28}" text-anchor="middle" font-family="${FONT}" font-size="58" fill="#111">${esc(state.pkg)}</text>`);
  const usedCats = new Set();
  const drawPin = (pin, i, side) => {
    const lines = linesOf(pin);
    const leadLine = Math.min(pin.leadLine ?? pin.leadPad ?? 0, lines.length - 1);
    const top = leadY(i) - leadLine * LINE_H - LINE_H / 2;
    const bx0 = side === "L" ? 36 : 1655, bx1 = side === "L" ? 1145 : W - 36;
    lines.forEach((ln, li) => {
      const fill = pin.pads.length > 1 && li % 2 === 0 ? "#d9d9d9" : "#e6e6e6";
      out.push(`<rect x="${bx0}" y="${(top+li*LINE_H).toFixed(0)}" width="${bx1-bx0}" height="${LINE_H-5}" fill="${fill}"/>`);
      const cy = top + li * LINE_H + LINE_H / 2;
      for (const fn of ln.fns) {
        usedCats.add(fn.cat);
        const x = side === "L" ? 855 - fn.col * PITCH() : 1795 + fn.col * PITCH();
        out.push(chip(x, cy, fn, query && !fn.label.toLowerCase().includes(query)));
      }
    });
    const ly = leadY(i);
    if (side === "L") {
      out.push(`<rect x="1145" y="${ly-13}" width="85" height="26" fill="#c9c9c9"/>` +
        `<text x="1187" y="${ly+11}" text-anchor="middle" font-family="${FONT}" font-size="32" fill="#111">${pin.n}</text>`);
      (pin.badges||[]).forEach((b,j) => out.push(badge(1020 + j*58, ly, b)));
      if (pin.note) out.push(`<rect x="470" y="${ly-27}" width="205" height="54" rx="10" fill="#fff" stroke="#bbb" stroke-width="2"/>` +
        `<text x="572" y="${ly+13}" text-anchor="middle" font-family="${FONT}" font-size="36" fill="#555">${esc(pin.note)}</text>`);
    } else {
      out.push(`<rect x="${pkgX+pkgW}" y="${ly-13}" width="85" height="26" fill="#c9c9c9"/>` +
        `<text x="${pkgX+pkgW+42}" y="${ly+11}" text-anchor="middle" font-family="${FONT}" font-size="32" fill="#111">${pin.n}</text>`);
      (pin.badges||[]).forEach((b,j) => out.push(badge(1685 + j*58, ly, b)));
      if (pin.pill) out.push(chip(1650, ly + LINE_H, {label:pin.pill, cat:"d"}, false));
      if (pin.note) out.push(`<rect x="1950" y="${ly-27}" width="205" height="54" rx="10" fill="#fff" stroke="#bbb" stroke-width="2"/>` +
        `<text x="2052" y="${ly+13}" text-anchor="middle" font-family="${FONT}" font-size="36" fill="#555">${esc(pin.note)}</text>`);
    }
    return { top, lines };
  };
  const drawn = {};
  left.forEach((p,i) => drawn[p.n] = drawPin(p,i,"L"));
  right.forEach((p,i) => drawn[p.n] = drawPin(p,i,"R"));
  // crystal annotation
  for (const a of state.annotations || []) {
    if (a.type !== "crystal") continue;
    const i1 = left.findIndex(p => p.n === a.fromPin), i2 = left.findIndex(p => p.n === a.toPin);
    if (i1 < 0 || i2 < 0) continue;
    const cx = 855 - PITCH() + CHIP_W/2, y1 = leadY(i1) + CHIP_H/2, y2 = leadY(i2) - CHIP_H/2, my = (y1+y2)/2;
    out.push(`<line x1="${cx}" y1="${y1}" x2="${cx}" y2="${my-16}" stroke="#111" stroke-width="3"/>` +
      `<line x1="${cx}" y1="${my+16}" x2="${cx}" y2="${y2}" stroke="#111" stroke-width="3"/>` +
      `<rect x="${cx-34}" y="${my-16}" width="68" height="32" fill="#bbdefb" stroke="#111" stroke-width="3"/>` +
      `<line x1="${cx-34}" y1="${my}" x2="${cx+34}" y2="${my}" stroke="#111" stroke-width="3"/>` +
      `<text x="${cx-52}" y="${my+14}" text-anchor="end" font-family="${FONT}" font-size="42" fill="#0d2a6b">${esc(a.label)}</text>`);
  }
  // package body
  const midY = (pkgTop + pkgBot) / 2;
  out.push(`<rect x="${pkgX}" y="${pkgTop}" width="${pkgW}" height="${pkgBot-pkgTop}" fill="#111"/>` +
    `<circle cx="${pkgX+42}" cy="${pkgTop+42}" r="17" fill="#fff"/>` +
    `<g transform="rotate(-90 ${pkgX+pkgW/2} ${midY})">` +
    (state.marking||[]).map((m,i) => `<text x="${pkgX+pkgW/2}" y="${midY-58+i*66}" text-anchor="middle" font-family="${FONT}" font-size="62" fill="#fff">${esc(m)}</text>`).join("") +
    (state.logo ? `<text x="${pkgX+pkgW/2-170}" y="${midY+92}" text-anchor="middle" font-family="${FONT}" font-size="76" font-weight="700" font-style="italic" fill="#fff">${esc(state.logo)}</text>` : "") +
    `</g>`);
  // dimension inset
  const ix = 150, iy = legendY - 172;
  out.push(`<g stroke="#1e88c7" stroke-width="2.5" fill="none">` +
    `<line x1="${ix}" y1="${iy-28}" x2="${ix+190}" y2="${iy-28}"/>` +
    `<line x1="${ix+230}" y1="${iy-40}" x2="${ix+230}" y2="${iy+205}"/></g>` +
    `<rect x="${ix}" y="${iy}" width="190" height="150" fill="#111"/>` +
    `<circle cx="${ix+28}" cy="${iy+118}" r="9" fill="#fff"/>`);
  const per = Math.min(10, half);
  for (let k = 0; k < per; k++) {
    const lx = ix + 12 + k * (166 / Math.max(1, per - 1 || 1));
    out.push(`<rect x="${lx.toFixed(0)}" y="${iy-26}" width="14" height="26" fill="#c9c9c9"/>` +
      `<rect x="${lx.toFixed(0)}" y="${iy+150}" width="14" height="26" fill="#c9c9c9"/>`);
  }
  out.push(`<text x="${ix+95}" y="${iy+80}" text-anchor="middle" font-family="${FONT}" font-size="27" fill="#fff">${esc((state.marking||[state.part])[0])}</text>` +
    `<text x="${ix+95}" y="${iy-42}" text-anchor="middle" font-family="${FONT}" font-size="38" fill="#1e88c7">${esc(pkg.body)}</text>` +
    `<text x="${ix+262}" y="${iy+82}" text-anchor="middle" font-family="${FONT}" font-size="38" fill="#1e88c7" transform="rotate(-90 ${ix+262} ${iy+82})">span ${esc(pkg.span)}</text>` +
    `<text x="${ix}" y="${iy+238}" font-family="${FONT}" font-size="38" fill="#1e88c7">lead ${esc(pkg.lead)}  pitch ${esc(pkg.pitch)}</text>`);
  // legend + spec + CC
  let x = 560;
  for (const cat of PRIORITY) {
    if (!usedCats.has(cat) || cat === "n") continue;
    const label = CAT[cat][2], w = CHIP_W;
    out.push(chip(x, legendY + 27, {label, cat}, false));
    x += w + 14;
  }
  if (view === "full" && state.pins.some(p => p.pads.some(pd => pd.fns.some(f => f.kind === "r"))))
    out.push(`<rect x="${x}" y="${legendY}" width="140" height="54" rx="9" fill="#fff" stroke="#222" stroke-width="2.5" stroke-dasharray="7 5"/>` +
      `<text x="${x+70}" y="${legendY+40}" text-anchor="middle" font-family="${FONT}" font-size="40" fill="#111">Remap</text>`);
  out.push(`<text x="560" y="${legendY+112}" font-family="${FONT}" font-size="42" fill="#111">${esc(state.spec||"")}</text>`);
  const ccx = W - 360, ccy = legendY - 12;
  out.push(`<rect x="${ccx}" y="${ccy}" width="320" height="118" rx="8" fill="#c9c9c9" stroke="#111" stroke-width="3"/>` +
    `<rect x="${ccx}" y="${ccy+82}" width="320" height="36" fill="#111"/>`);
  ["cc","i","$","↻"].forEach((t,j) => {
    const cx2 = ccx + 48 + j * 76;
    out.push(`<circle cx="${cx2}" cy="${ccy+42}" r="34" fill="#fff" stroke="#111" stroke-width="4"/>` +
      `<text x="${cx2}" y="${ccy+56}" text-anchor="middle" font-family="${FONT}" font-size="38" font-weight="700" fill="#111">${t}</text>`);
  });
  ["","BY","NC","SA"].forEach((t,j) => { if (t)
    out.push(`<text x="${ccx+48+j*76}" y="${ccy+108}" text-anchor="middle" font-family="${FONT}" font-size="28" fill="#fff">${t}</text>`); });
  out.push("</svg>");
  return out.join("\n");
}
