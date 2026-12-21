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
  let fs = 40, total = segs.reduce((a,[t,,s]) => a + t.length * fs * .53 * s, 0);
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
  const showFoot = state.showFootprint !== false;
  const footY = bodyBottom + 36, footH = showFoot ? 410 : 0;
  const legendY = footY + footH + 26, H = legendY + 150;
  const pkgW = 340, pkgX = W/2 - pkgW/2, pkgTop = leadY(0) - 95, pkgBot = leadY(rows-1) + 95;
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H.toFixed(0)}" viewBox="0 0 ${W} ${H.toFixed(0)}">`,
    `<title>${esc(state.part)} pinout (${esc(state.pkg)})</title>`,
    `<rect width="${W}" height="${H.toFixed(0)}" fill="#fff"/>`];
  // header: part title only, centered
  out.push(    `<text x="${W/2}" y="158" text-anchor="middle" font-family="${FONT}" font-size="168" fill="#111" letter-spacing="-3">${esc(state.part)}</text>`);
  if (view !== "full")
    out.push(`<rect x="${W/2-222}" y="24" width="445" height="72" rx="12" fill="#e8e8e8" stroke="#111" stroke-width="3" stroke-dasharray="12 8"/>` +
      `<text x="${W/2}" y="76" text-anchor="middle" font-family="${FONT}" font-size="58" fill="#111">No Remapping</text>`);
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
        const x = side === "L" ? 855 - fn.col * PITCH() : W - (855 - fn.col * PITCH()) - CHIP_W;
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
      (pin.badges||[]).forEach((b,j) => out.push(badge(W - (1020 + (pin.badges.length-1-j)*58), ly, b)));
      if (pin.pill) out.push(chip(1650, ly + LINE_H, {label:pin.pill, cat:"d"}, false));
      if (pin.note) out.push(`<rect x="2125" y="${ly-27}" width="205" height="54" rx="10" fill="#fff" stroke="#bbb" stroke-width="2"/>` +
        `<text x="2227" y="${ly+13}" text-anchor="middle" font-family="${FONT}" font-size="36" fill="#555">${esc(pin.note)}</text>`);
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
  // footprint / package dimension drawing, in its own reserved zone
  if (showFoot) {
    const nums = (pkg.body.match(/[\d.]+/g) || []).map(Number);
    const bodyW = nums[0], bodyL = nums[1] ?? nums[0];
    const bw = 430, bh = 190, leadH = 40;
    const bx = W/2 - bw/2 - 230, by = footY + 150;
    const per = Math.min(10, half);
    const leadX = k => bx + 36 + k * ((bw - 72) / Math.max(1, per - 1));
    const dim = "#1e88c7";
    const hDim = (x1, x2, y, label) =>
      `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${dim}" stroke-width="2.5"/>` +
      `<path d="M${x1} ${y} l14 -6 v12 z M${x2} ${y} l-14 -6 v12 z" fill="${dim}"/>` +
      `<text x="${(x1+x2)/2}" y="${y-12}" text-anchor="middle" font-family="${FONT}" font-size="38" fill="${dim}">${label}</text>`;
    const vDim = (y1, y2, x, label, side = 1) =>
      `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${dim}" stroke-width="2.5"/>` +
      `<path d="M${x} ${y1} l-6 14 h12 z M${x} ${y2} l-6 -14 h12 z" fill="${dim}"/>` +
      `<text x="${x + side*30}" y="${(y1+y2)/2}" font-family="${FONT}" font-size="38" fill="${dim}" transform="rotate(-90 ${x + side*30} ${(y1+y2)/2})" text-anchor="middle">${label}</text>`;
    out.push(`<text x="${W/2}" y="${footY+52}" text-anchor="middle" font-family="${FONT}" font-size="46" fill="#111">Footprint — ${esc(state.pkg)}</text>`);
    for (let k = 0; k < per; k++) {
      out.push(`<rect x="${(leadX(k)-13).toFixed(0)}" y="${by-leadH}" width="26" height="${leadH}" fill="#c9c9c9"/>` +
               `<rect x="${(leadX(k)-13).toFixed(0)}" y="${by+bh}" width="26" height="${leadH}" fill="#c9c9c9"/>`);
    }
    out.push(`<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="#111"/>` +
      `<circle cx="${bx+34}" cy="${by+bh-34}" r="13" fill="#fff"/>` +
      `<text x="${bx+bw/2}" y="${by+bh/2+14}" text-anchor="middle" font-family="${FONT}" font-size="40" fill="#fff">${esc((state.marking||[state.part])[0])}</text>`);
    // extension lines + dimensions: length, body width, width incl. leads, pitch
    out.push(`<g stroke="${dim}" stroke-width="1.6" stroke-dasharray="6 5">` +
      `<line x1="${bx}" y1="${by-leadH-64}" x2="${bx}" y2="${by-leadH-8}"/>` +
      `<line x1="${bx+bw}" y1="${by-leadH-64}" x2="${bx+bw}" y2="${by-leadH-8}"/>` +
      `<line x1="${bx+bw+18}" y1="${by}" x2="${bx+bw+86}" y2="${by}"/>` +
      `<line x1="${bx+bw+18}" y1="${by+bh}" x2="${bx+bw+86}" y2="${by+bh}"/>` +
      `<line x1="${bx+bw+18}" y1="${by-leadH}" x2="${bx+bw+150}" y2="${by-leadH}"/>` +
      `<line x1="${bx+bw+18}" y1="${by+bh+leadH}" x2="${bx+bw+150}" y2="${by+bh+leadH}"/></g>`);
    out.push(hDim(bx, bx+bw, by-leadH-34, `length ${bodyL} mm`));
    out.push(vDim(by, by+bh, bx+bw+62, `body width ${bodyW} mm`, -1));
    out.push(vDim(by-leadH, by+bh+leadH, bx+bw+126, `width incl. leads ${esc(pkg.span)}`));
    if (per > 1) out.push(hDim(leadX(0), leadX(1), by+bh+leadH+52, `pitch ${esc(pkg.pitch)}`));
    out.push(`<text x="${bx+bw+230}" y="${by+40}" font-family="${FONT}" font-size="38" fill="${dim}">lead width ${esc(pkg.lead)}</text>`);
  }
  // legend + spec + CC
  const legendCats = PRIORITY.filter(c => usedCats.has(c) && c !== "n");
  const hasRemap = view === "full" && state.pins.some(p => p.pads.some(pd => pd.fns.some(f => f.kind === "r")));
  const legendW = legendCats.length * (CHIP_W + 14) - 14 + (hasRemap ? 154 : 0);
  let x = (W - legendW) / 2;
  for (const cat of PRIORITY) {
    if (!usedCats.has(cat) || cat === "n") continue;
    const label = CAT[cat][2], w = CHIP_W;
    out.push(chip(x, legendY + 27, {label, cat}, false));
    x += w + 14;
  }
  if (hasRemap)
    out.push(`<rect x="${x}" y="${legendY}" width="140" height="54" rx="9" fill="#fff" stroke="#222" stroke-width="2.5" stroke-dasharray="7 5"/>` +
      `<text x="${x+70}" y="${legendY+40}" text-anchor="middle" font-family="${FONT}" font-size="40" fill="#111">Remap</text>`);
  out.push(`<text x="${W/2}" y="${legendY+112}" text-anchor="middle" font-family="${FONT}" font-size="42" fill="#111">${esc(state.spec||"")}</text>`);
  out.push("</svg>");
  return out.join("\n");
}
