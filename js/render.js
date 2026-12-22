// SVG renderer simulating the WCH-MCU-Pinouts PNG design language:
// category columns, overflow wrap lines, shared-pad sub-rows with the lead
// anchored on one sub-row, rich-text chips, badges, dimension inset, legend.
import { pkgById, DEFAULT_SETS, normalizeState, activePins } from "./data.js";

const FONT = "'Noto Sans','Helvetica Neue',Arial,sans-serif";
const MONO = "'DejaVu Sans Mono',monospace";
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// One uniform block size for every pin function (legend included).
// Customize via state.style = {chipW, chipH} or the Style controls in the editor.
let CHIP_W = 132, CHIP_H = 54;
const PITCH = () => CHIP_W + 14, LINE_H = 68;

let SETS = DEFAULT_SETS;
const setOf = name => SETS.find(s => s.name === name) || { name, bg:"#78909c", fg:"#ffffff" };
function chip(x, cy, fn, dim) {
  const { bg:fill, fg } = setOf(fn.cat);
  const dash = fn.kind === "r" ? ` stroke="#222" stroke-width="2.5" stroke-dasharray="7 5"` : "";
  let fs = BFS, total = fn.label.length * fs * .62;
  if (total > CHIP_W - 14) { fs = Math.floor(fs * (CHIP_W - 14) / total); total = CHIP_W - 14; }
  // anchor at the exact centre: estimating text width drifts off-centre
  return `<g opacity="${dim ? .18 : 1}"><rect x="${x}" y="${cy-CHIP_H/2}" width="${CHIP_W}" height="${CHIP_H}" rx="9" fill="${fill}"${dash}/>` +
    `<text x="${(x+CHIP_W/2).toFixed(0)}" y="${(cy+fs*.36).toFixed(0)}" text-anchor="middle" font-family="${BFONT}" font-weight="${boldOf(STATE,'block','600')}" font-size="${fs}" fill="${fg}">${esc(fn.label)}</text></g>`;
}
function badge(cx, cy, b) {
  const text = typeof b === "string" ? b : b.badge;
  const s = b.cat ? setOf(b.cat) : null;
  const fill = s?.bg || {IO:"#1e9bf0",A:"#ffc400","5V":"#ff0000",P:"#ff0000",G:"#424242"}[text] || "#607d8b";
  const fg = s?.fg || (text === "A" ? "#111" : "#fff");
  return `<circle cx="${cx}" cy="${cy}" r="27" fill="${fill}"/>` +
    `<text x="${cx}" y="${cy+9}" text-anchor="middle" font-family="${FONT}" font-size="26" font-weight="700" fill="${fg}">${esc(text)}</text>`;
}
// Lines for a pin = its rows. Badges sit at the beginning of a row,
// a comment (longer text) only at the end, functions/spacers between.
// The lead row is empty of functions: the physical lead aligns with it.
function pinLines(pin, view) {
  return pin.rows.map(row => ({
    lead: !!row.lead,
    badges: row.filter(b => b.badge || b.badgeSpacer),
    comment: row.find(b => b.comment)?.comment,
    fns: row.filter(b => !b.badge && !b.badgeSpacer && !b.comment)
            .map((b, col) => ({ ...b, col }))
            .filter(b => b.spacer || view === "full" || b.kind !== "r"),
  }));
}

export const LEAD_COLORS = {
  "Shiny gold":"url(#leadGrad)", "Gold":"#d4a017", "Silver":"#c0c0c0",
  "Warm silver":"#c9bfae", "Copper":"#b87333" };
export const PKG_COLORS = {
  "Black":"#111111", "Charcoal":"#2b2b2b", "Dark blue":"#1a237e",
  "Dark green":"#1b3a2a", "White":"#f5f5f5" };
const leadFill = st => LEAD_COLORS[st?.style?.leadColor] || "#c0c0c0";
const pkgFill = st => PKG_COLORS[st?.style?.pkgColor] || "#111111";
const silkFill = st => (st?.style?.pkgColor === "White" ? "#111111" : "#ffffff");
const GRAD = `<defs><linearGradient id="leadGrad" x1="0" y1="0" x2="0" y2="1">` +
  `<stop offset="0" stop-color="#f6e27a"/><stop offset=".45" stop-color="#d4af37"/>` +
  `<stop offset=".55" stop-color="#aa771c"/><stop offset="1" stop-color="#f6e27a"/>` +
  `</linearGradient></defs>`;

// Package dimension drawing: true proportions, values only (mm).
// bx,by = body top-left; S = px per mm; per = leads per side.
function footprintGroup(pkg, label, per, bx, by, S, colors = {}) {
  const parts = [];
  const _n = s => parseFloat(String(s).match(/[\d.]+/)?.[0] || 0);
  const _bw = _n(pkg.body), _bl = parseFloat(String(pkg.body).match(/[\d.]+/g)?.[1] || _bw);
  // Package drawing, bottom-left corner, true proportions:
  // body, lead length/width and pitch all drawn at one real scale (px per mm).
  // Dimension labels are values only, no descriptions.
    const bodyW = _bw, bodyL = _bl, span = _n(pkg.span) || _bw,
          pitch = _n(pkg.pitch), leadW = _n(pkg.lead);
    const bw = bodyL * S, bh = bodyW * S;
    const leadLen = Math.max(0, (span - bodyW) / 2) * S;
    // QFN-style: leads barely visible; draw a small stub so pitch and
    // lead width stay meaningful as a legend
    const stub = pkg.sides === 4 ? 6 : Math.max(leadLen, 14);
    const sameSpan = span <= bodyW + 0.01;
    if (pkg.sides === 4) per = Math.max(1, Math.round((pkg.pins || per * 2) / 4));
    const firstLead = bx + bw / 2 - (per - 1) * pitch * S / 2;
    const leadX = k => firstLead + k * pitch * S;
    const dim = "#1e88c7", fs = 60.75, aw = 11, ah = 5, k = 1;
    const hDim = (x1, x2, y, label, below, anchor = "middle", lx = (x1+x2)/2) => {
      const narrow = x2 - x1 < 34;   // arrows outside, pointing in
      const line = narrow
        ? `<line x1="${x1-30*k}" y1="${y}" x2="${x2+30*k}" y2="${y}" stroke="${dim}" stroke-width="2"/>` +
          `<path d="M${x1} ${y} l-${aw} -${ah} v${ah*2} z M${x2} ${y} l${aw} -${ah} v${ah*2} z" fill="${dim}"/>`
        : `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${dim}" stroke-width="2"/>` +
          `<path d="M${x1} ${y} l${aw} -${ah} v${ah*2} z M${x2} ${y} l-${aw} -${ah} v${ah*2} z" fill="${dim}"/>`;
      return line +
      `<text x="${lx}" y="${below ? y+27 : y-27}" text-anchor="${anchor}" font-family="${FONT}" font-size="${fs}" fill="${dim}" dominant-baseline="central">${label}</text>`;
    };
    const vDim = (y1, y2, x, label, left) => {
      const narrow = y2 - y1 < 34;
      const line = narrow
        ? `<line x1="${x}" y1="${y1-30*k}" x2="${x}" y2="${y2+30*k}" stroke="${dim}" stroke-width="2"/>` +
          `<path d="M${x} ${y1} l-5 -12 h10 z M${x} ${y2} l-5 12 h10 z" fill="${dim}"/>`
        : `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${dim}" stroke-width="2"/>` +
          `<path d="M${x} ${y1} l-5 11 h10 z M${x} ${y2} l-5 -11 h10 z" fill="${dim}"/>`;
      return line +
      `<text x="${left ? x-27 : x+27}" y="${(y1+y2)/2}" font-family="${FONT}" font-size="${fs}" fill="${dim}" transform="rotate(-90 ${left ? x-27 : x+27} ${(y1+y2)/2})" text-anchor="middle" dominant-baseline="central">${label}</text>`;
    };
    const isDIP = /^DIP/i.test(label), isQFN = pkg.sides === 4;
    const shoulderW = isDIP ? Math.min(pitch * .72, 1.55) * S : 0;
    const shoulderLen = isDIP ? stub * .55 : 0;
    const topN = pkg.lr ? pkg.lr[1] : per, botN = pkg.lr ? pkg.lr[0] : per; // more pins at bottom
    const posT = pkg.leadPos?.[1], posB = pkg.leadPos?.[0];
    const maxPos = Math.max(...(posT||[topN-1]), ...(posB||[botN-1]));
    const grid0 = bx + bw/2 - maxPos*pitch*S/2;
    const leadXt = k => grid0 + (posT ? posT[k] : k)*pitch*S;
    const leadXb = k => grid0 + (posB ? posB[k] : botN === 1 && topN > 1 ? .5 : k)*pitch*S;
    for (let k = 0; k < (isQFN ? 0 : Math.max(topN, botN)); k++) {
      const tw = pkg.tabW && topN === 1 ? pkg.tabW : leadW;
      let s = (k < topN ? `<rect x="${(leadXt(k)-tw*S/2).toFixed(1)}" y="${(by-stub).toFixed(1)}" width="${(tw*S).toFixed(1)}" height="${stub.toFixed(1)}" fill="${colors.lead || 'url(#leadGrad)'}"/>` : "") +
              (k < botN ? `<rect x="${(leadXb(k)-leadW*S/2).toFixed(1)}" y="${(by+bh).toFixed(1)}" width="${(leadW*S).toFixed(1)}" height="${stub.toFixed(1)}" fill="${colors.lead || 'url(#leadGrad)'}"/>` : "");
      if (isDIP) // wide shoulder at body, narrow leg beyond the bend
        s += `<rect x="${(leadX(k)-shoulderW/2).toFixed(1)}" y="${(by-shoulderLen).toFixed(1)}" width="${shoulderW.toFixed(1)}" height="${shoulderLen.toFixed(1)}" fill="${colors.lead || 'url(#leadGrad)'}"/>` +
             `<rect x="${(leadX(k)-shoulderW/2).toFixed(1)}" y="${(by+bh).toFixed(1)}" width="${shoulderW.toFixed(1)}" height="${shoulderLen.toFixed(1)}" fill="${colors.lead || 'url(#leadGrad)'}"/>`;
      parts.push(s);
    }
    if (isQFN) { // pads on all four sides, no rotation
      const side = Math.max(1, Math.round((pkg.pins || per * 2) / 4));
      const pad = (x, y, w, h) => parts.push(
        `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${colors.lead || 'url(#leadGrad)'}"/>`);
      for (let k = 0; k < side; k++) {
        const cx = bx + bw/2 - (side-1)*pitch*S/2 + k*pitch*S;
        const cy = by + bh/2 - (side-1)*pitch*S/2 + k*pitch*S;
        pad(cx-leadW*S/2, by-stub, leadW*S, stub);
        pad(cx-leadW*S/2, by+bh, leadW*S, stub);
        pad(bx-stub, cy-leadW*S/2, stub, leadW*S);
        pad(bx+bw, cy-leadW*S/2, stub, leadW*S);
      }
    }
    parts.push((isDIP
        ? (() => { const nr = Math.min(26, bh/4), cy = by + bh/2;
            return `<path d="M ${bx} ${by} H ${bx+bw} V ${by+bh} H ${bx} V ${cy+nr} A ${nr} ${nr} 0 0 0 ${bx} ${cy-nr} Z" fill="${colors.pkg || "#111"}"/>`; })()
        : `<rect x="${bx}" y="${by}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="${colors.pkg || "#111"}"/>`) +
      (isDIP ? "" : `<circle cx="${bx+15}" cy="${by+bh-15}" r="7" fill="${colors.silk || "#fff"}"/>`) +
      `<text x="${bx+bw/2}" y="${(by+bh/2+Math.min(30,(bw-16)/Math.max(1,label.length)/.58,bh*.5)*.36).toFixed(0)}" text-anchor="middle" font-family="${FONT}" font-size="${Math.min(30,(bw-16)/Math.max(1,label.length)/.58,bh*.5).toFixed(0)}" fill="${colors.silk || "#fff"}">${esc(label)}</text>`);
    // extension lines: exactly where each dimension starts and ends
    const ext = (x1,y1,x2,y2) =>
      `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
    // Pitch / lead-width dimensions anchor on the actual bottom leads,
    // so asymmetric packages (SOT-23-3: leads 2 pitches apart) measure
    // the real same-side spacing, not the underlying grid pitch.
    const botPos = k => posB ? posB[k] : k;
    const pitchX0 = leadXb(0), pitchX1 = pitchX0 + pitch * S;
    const pitchVal = pitch;
    const dimY = by + bh + stub + 44, lastX = leadXb(botN - 1);
    parts.push(`<g stroke="${dim}" stroke-width="1.4">` +
      ext(bx, by-leadLen, bx, by-leadLen-35) + ext(bx+bw, by-leadLen, bx+bw, by-leadLen-35) +   // length
      ext(bx+bw, by, bx+bw+35, by) + ext(bx+bw, by+bh, bx+bw+35, by+bh) +                       // body width
      (sameSpan ? "" : ext(bx-35, by-leadLen, bx, by-leadLen) +
      ext(bx-35, by+bh+leadLen, bx, by+bh+leadLen)) +                                      // span
      (botN > 1 ? ext(pitchX0, by+bh+stub, pitchX0, dimY-9) +
                 ext(pitchX1, by+bh+stub, pitchX1, dimY-9) : "") +                         // pitch
      ext(lastX-leadW*S/2, by+bh+stub, lastX-leadW*S/2, dimY-9) +
      ext(lastX+leadW*S/2, by+bh+stub, lastX+leadW*S/2, dimY-9) +                             // lead width
      `</g>`);
    parts.push(hDim(bx, bx+bw, by-leadLen-30, bodyL + " mm"));               // length
    parts.push(vDim(by, by+bh, bx+bw+30, bodyW + " mm"));                    // body width
    if (!sameSpan) parts.push(vDim(by-leadLen, by+bh+leadLen, bx-30, span + " mm", true)); // incl. leads
    // pitch on the first pair of bottom leads, lead width on the last one
    const last = lastX, dimLineY = by + bh + stub + 30;
    const pitchCx = botN > 1 ? (pitchX0 + pitchX1) / 2 : 0;
    const collide = botN > 1 && Math.abs(last - pitchCx) < 120;
    const pitchLabel = pitchVal.toFixed(2).replace(/0$/, "") + " mm";
    if (botN > 1) parts.push(collide
      ? hDim(pitchX0, pitchX1, dimLineY, pitchLabel, true, "end", pitchX1 - 6)
      : hDim(pitchX0, pitchX1, dimLineY, pitchLabel, true));
    const leadDimY = dimLineY;
    parts.push(collide
      ? hDim(last-leadW*S/2, last+leadW*S/2, leadDimY, leadW + " mm", true, "start", last + leadW*S/2 + 6)
      : hDim(last-leadW*S/2, last+leadW*S/2, leadDimY, leadW + " mm", true));

  return parts.join("\n");
}
export function renderPackagePreview(state) {
  const pkg = state.pkg === "Custom" && state.pkgCustom
    ? { body:`${state.pkgCustom.bodyW} × ${state.pkgCustom.bodyL} mm`,
        span:`${state.pkgCustom.span} mm`, pitch:`${state.pkgCustom.pitch} mm`,
        lead:`${state.pkgCustom.lead} mm`, pins: state.pkgCustom.pins, id: state.pkgCustom.type || "SOIC" }
    : pkgById(state.pkg);
  const _n = s => parseFloat(String(s).match(/[\d.]+/)?.[0] || 0);
  const bl = parseFloat(String(pkg.body).match(/[\d.]+/g)?.[1] || _n(pkg.body));
  const per0 = Math.max(1, Math.ceil((pkg.pins || state.pins.length) / 2));
  const rowLen = Math.max(bl, (per0 - 1) * _n(pkg.pitch) + _n(pkg.lead));
  const S = 520 / Math.max(bl,1);
  const per = Math.max(1, Math.ceil((pkg.pins || state.pins.length) / 2));
  const leadLen = Math.max(0, ((_n(pkg.span)||_n(pkg.body)) - _n(pkg.body)) / 2) * S; const stub = pkg.sides===4?6:Math.max(leadLen,14); const w = bl * S + 160; const by = 80 + stub; const h = by + _n(pkg.body) * S + stub + 80;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" width="100%">` + GRAD +
    footprintGroup(pkg, pkg.id || state.pkg, per, 80, by, S,
      { lead:leadFill(state), pkg:pkgFill(state), silk:silkFill(state) }) + "</svg>";
}

const fontFamily = name => ({ mono:"ui-monospace,Menlo,Consolas,monospace",
  condensed:FONT, sans:"system-ui,sans-serif", serif:"Georgia,serif" }
  [String(name||"").toLowerCase()] || `'${String(name).replace(/'/g,"")}',sans-serif`);
const fontOf = (st, key, def="Sans") => fontFamily(st?.style?.fonts?.[key] || def);
const boldOf = (st, key, def) => st?.style?.bold?.[key] ? "700" : def;
let STATE = null;
let TS = 1, BFS = 40, BFONT = "ui-monospace,Menlo,Consolas,monospace"; // text scale, one control for every text size
export function renderSVG(state, opts = {}) {
  TS = 1; STATE = state;
  BFS = (state.style?.blockFs || 40) * TS;
  BFONT = fontFamily(state.style?.fonts?.block || state.style?.blockFont || "Mono");
  normalizeState(state);
  const view = opts.view || state.view || "full";
  const query = (opts.query || "").trim().toLowerCase();
  const pkg = state.pkg === "Custom" && state.pkgCustom
    ? { id:state.pkgCustom.type || "SOIC", pins:state.pkgCustom.pins,
        body:`${state.pkgCustom.bodyW} × ${state.pkgCustom.bodyL} mm`,
        span:`${state.pkgCustom.span} mm`, pitch:`${state.pkgCustom.pitch} mm`,
        lead:`${state.pkgCustom.lead} mm` }
    : pkgById(state.pkg);
  const isQFN = pkg.sides === 4 || pkg.id === "QFN";
  const active = activePins(state);
  const half = Math.ceil(active.filter(p=>p.n).length / 2);
  let left = active.slice(0, half), right = [...active.slice(half)].reverse();
  if (pkg.chartL) { const byN2 = n => state.pins.find(p => p.n === n);
    left = pkg.chartL.map(byN2).filter(Boolean);
    right = pkg.chartR.map(n => n ? byN2(n) : null); }
  if (isQFN) { // 45° diamond: left 22-28,[0],1-7 · right 21-15,14-8 (28-pin)
    const byN = n => state.pins.find(p => p.n === n);
    const N = pkg.pins, side = Math.round(N / 4);
    const seq = (a, b) => Array.from({length: Math.abs(b-a)+1},
      (_, i) => byN(a + Math.sign(b-a) * i)).filter(Boolean);
    const showGnd = state.showGndPad !== false && byN(0);
    left = [...seq(3*side+1, N), ...(showGnd ? [byN(0)] : []), ...seq(1, side)];
    // pin 14 aligns with pin 1; pin 0 (GND pad) is the extra centre row
    right = [...seq(3*side, 2*side+1), ...(showGnd ? [null] : []), ...seq(2*side, side+1)];
  }
  const rows = Math.max(left.length, right.length);
  const linesOf = p => pinLines(p, view);
  // Row height from content: 84 base, +68 per extra line on taller side
  const leadIdxOf = p => Math.max(0, linesOf(p).findIndex(l => l.badges.length));
  const pairH = [], pairTop = [], leadYs = [];
  const SP = state.style?.spacing || [50,50,50,50,50,50,25];
  const titleFs0 = Math.round(Math.min(state.style?.titleFs || 104, 1500 / Math.max(1, String(state.part).length) / .52));
  { let y = SP[0] + titleFs0 * 0.72 + SP[4];
    for (let i = 0; i < rows; i++) {
      const lp = left[i], rp = right[i];
      const lines = Math.max(lp ? linesOf(lp).length : 1, rp ? linesOf(rp).length : 1);
      const leadIdx = Math.max(lp ? leadIdxOf(lp) : 0, rp ? leadIdxOf(rp) : 0);
      const h = 84 + (lines - 1) * 68;
      pairH.push(h); pairTop.push(y);
      leadYs.push(y + leadIdx * 68 + 42);
      y += h;
    } }
  SETS = state.sets?.length ? state.sets : DEFAULT_SETS;
  CHIP_W = state.style?.chipW || 132; CHIP_H = state.style?.chipH || 54;
  const qfnSd = isQFN ? Math.max(1, Math.round(pkg.pins / 4)) : 0;
  const W = isQFN ? Math.max(3600, 2400 + qfnSd * 280) : 2800; // QFN: wider fan-out area both sides // IC and title exactly centered at W/2
  const leadY = i => leadYs[i];
  const bodyBottom = pairTop[rows - 1] + pairH[rows - 1];
  const showFoot = state.showFootprint !== false;
  const SP2 = state.style?.spacing || [50,50,50,50,50,50,25];
  const footY = bodyBottom + SP2[5];
  const _n = s => parseFloat(String(s).match(/[\d.]+/)?.[0] || 0);
  const _bw = _n(pkg.body), _bl = parseFloat(String(pkg.body).match(/[\d.]+/g)?.[1] || _bw);
  const footScale = 520 / Math.max(_bl,1); const footK = (state.style?.footW || 300) / (520 + 160);
  const _leadLen = Math.max(0, ((_n(pkg.span)||_bw)-_bw)/2)*footScale; const _stub = pkg.sides===4?6:Math.max(_leadLen,14); const footH = showFoot ? (80 + _stub + _bw * footScale + _stub + 80) * footK : 0;
  const legendY = footY + 26;
  const specLineCount = state.style?.showSpec === false ? 0 : String(state.spec || "").split("\n").filter(s=>s.trim()).length;
  const showLegend = state.showLegend !== false;
  const legendH = showLegend ? 68 : 0;
  const specH = specLineCount ? (state.style?.spacing?.[6] ?? 25) + 19 + specLineCount * 52 : 0;
  const footerH = Math.max(footH, legendH + specH);
  const H = footerH ? footY + footerH + SP2[2] : bodyBottom + SP2[2];
  // Body width from real proportion, clamped; height = lead span + margins
  const pkgTop = pairTop[0] - 6, pkgBot = bodyBottom + 6;
  const pkgW = isQFN ? Math.max(420, qfnSd * 95)
    : Math.max(150, Math.min(300, (pkgBot - pkgTop) * (_bw / Math.max(_bl, .1)))),
        pkgX = W/2 - pkgW/2;
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H.toFixed(0)}" viewBox="0 0 ${W} ${H.toFixed(0)}">`,
    `<title>${esc(state.part)} pinout (${esc(state.pkg)})</title>`,
    `<rect width="${W}" height="${H.toFixed(0)}" fill="none"/>`, GRAD];
  // header: part title only, centered
  const titleFs = Math.round(Math.min(state.style?.titleFs || 104, (1500) / Math.max(1, String(state.part).length) / .52) * TS);
  const specLines = state.style?.showSpec === false ? [] : String(state.spec || "").split("\n").filter(s => s.trim());
  const specFs = Math.round(Math.min(state.style?.specFs || 38, (1500) / Math.max(1, ...specLines.map(s=>s.length), 1) / .30) * TS);
  out.push(    `<text x="${W/2}" y="${(state.style?.spacing?.[0] ?? 50) + titleFs * 0.72}" text-anchor="middle" font-family="${fontOf(state,'title')}" font-weight="${boldOf(state,'title','400')}" font-size="${titleFs}" fill="#111" letter-spacing="-3">${esc(state.part)}</text>`);
  const usedCats = new Set();
  const badgeReserve = Math.max(0, ...active.flatMap(p =>
    p.rows.map(row => row.filter(b => b.badge || b.badgeSpacer).length)));
  const GAP = PITCH() - CHIP_W, BP = 54 + GAP;
  const stubW = isQFN ? Math.max(180, qfnSd * 22) : 76; // QFN bands pushed out so leaders run pure 45°                       // short pin stub, number sits on it
  const bandEndL = pkgX - stubW;
  const badge0 = bandEndL - 37;
  const fn0 = badge0 - Math.max(0, badgeReserve - 1) * BP + (badgeReserve ? 0 : 27 + GAP) - 27 - GAP - CHIP_W;
  // outermost content column (functions + comment) on either side
  let maxExtent = 1;
  for (const pin of active) for (const ln of linesOf(pin)) {
    const cols = ln.fns.reduce((m,f)=>Math.max(m,f.col+1),0);
    const commentCols = ln.comment
      ? Math.max(1, Math.ceil((CHIP_W + GAP) / PITCH())) : 0;
    maxExtent = Math.max(maxExtent, cols + commentCols);
  }
  const contentX = Math.max(24, fn0 - (maxExtent - 1) * PITCH() - 7);
  if (view !== "full" && state.showNoRemapBadge !== false)
    out.push(`<rect x="${W-contentX-445}" y="24" width="445" height="72" rx="12" fill="#e8e8e8" stroke="#111" stroke-width="3" stroke-dasharray="12 8"/>` +
      `<text x="${W-contentX-222}" y="76" text-anchor="middle" font-family="${FONT}" font-size="58" fill="#111">No Remapping</text>`);
  const drawPin = (pin, i, side) => {
    const lines = linesOf(pin);
    const leadIdx = Math.max(0, lines.findIndex(l => l.badges.length));
    const top = leadY(i) - leadIdx * LINE_H - LINE_H / 2;
    const bx0 = side === "L" ? contentX : W - bandEndL, bx1 = side === "L" ? bandEndL : W - contentX;
    // badge reserve = longest badge run anywhere; no badges, no reserve:
    // function columns move right up beside the lead
    // one gap everywhere: badge-badge, badge-function, function-function,
    // function-comment all = PITCH-CHIP_W (14)
    const fnX = col => side === "L"
      ? fn0 - col * PITCH()
      : W - (fn0 - col * PITCH()) - CHIP_W;
    lines.forEach((ln, li) => {
      const fill = lines.length > 1 && li % 2 === 0 ? "#d9d9d9" : "#e6e6e6";
      const cols = Math.max(1, ln.fns.reduce((m,f)=>Math.max(m,f.col+1),0));
      const cw = ln.comment ? CHIP_W + 14 : 0;
      const ext = Math.max((bandEndL - fn0 - CHIP_W) + CHIP_W + (cols - 1) * PITCH() + cw + 14, badgeReserve * BP + 60);
      const ex0 = bx0, ex1 = bx1; // all pin bands same width: longest extent
      if (state.showPinBands !== false) out.push(`<rect x="${ex0.toFixed(0)}" y="${(top+li*LINE_H).toFixed(0)}" width="${(ex1-ex0).toFixed(0)}" height="${LINE_H}" fill="${fill}"/>`);
      const cy = top + li * LINE_H + LINE_H / 2;
      ln.badges.forEach((b, j) => { if (b.badgeSpacer) return; out.push(badge(
        side === "L" ? badge0 - j * BP
                     : W - badge0 + j * BP, cy, b)); }); // definition order from pin outward
      let lastCol = -1;
      for (const fn of ln.fns) {
        lastCol = Math.max(lastCol, fn.col);
        if (fn.spacer) continue;
        usedCats.add(fn.cat);
        out.push(chip(fnX(fn.col), cy, fn, query && !(fn.label.toLowerCase().includes(query) || (fn.cat||"").toLowerCase().includes(query))));
      }
      if (ln.comment) {
        const w = CHIP_W;
        const x = side === "L" ? fnX(lastCol + 1) + CHIP_W - w : fnX(lastCol + 1);
        out.push(`<rect x="${x}" y="${cy-CHIP_H/2}" width="${w}" height="${CHIP_H}" rx="10" fill="#fff" stroke="#bbb" stroke-width="2"/>` +
          `<text x="${x+w/2}" y="${cy+13}" text-anchor="middle" font-family="${BFONT}" font-size="${Math.min(Math.round(36*TS), Math.floor((w-14)/(ln.comment.length*.62)))}" fill="#555">${esc(ln.comment)}</text>`);
      }
    });
    const ly = leadY(i);
    const stubH = 40;
    if (isQFN) {
      const midY0 = (pairTop[0] + bodyBottom) / 2, R = pkgW / 2;
      const N = pkg.pins, sd = Math.round(N / 4);
      let ex, ey;
      if (pin.n === 0) { ex = W/2 - R; ey = midY0; }
      else {
        const edge = Math.floor((pin.n - 1) / sd);
        const t = ((pin.n - 1) % sd + .5) / sd;
        const V = [[W/2-R,midY0],[W/2,midY0+R],[W/2+R,midY0],[W/2,midY0-R]];
        const a = V[edge], b = V[(edge+1)%4];
        ex = a[0] + (b[0]-a[0]) * t; ey = a[1] + (b[1]-a[1]) * t;
      }
      // 45° out of the pad, then horizontal: pin numbers in one vertical column
      const nx = side === "L" ? bandEndL + 38 : W - bandEndL - 38;
      const bendX = side === "L" ? ex - Math.abs(ly - ey) : ex + Math.abs(ly - ey);
      const pts = `${nx},${ly} ${bendX.toFixed(0)},${ly} ${ex.toFixed(0)},${ey.toFixed(0)}`;
      out.push(`<polyline points="${pts}" fill="none" stroke="#888" stroke-width="2.5"/>` +
        `<circle cx="${nx}" cy="${ly}" r="24" fill="#fff" stroke="#888" stroke-width="2"/>` +
        `<text x="${nx}" y="${ly+11}" text-anchor="middle" font-family="${FONT}" font-size="${Math.round(28*TS)}" fill="#111">${pin.n === 0 ? "*" : pin.n}</text>`);
      return { top, lines };
    }
    if (side === "L")
      out.push(`<rect x="${bandEndL.toFixed(0)}" y="${ly-stubH/2}" width="${stubW}" height="${stubH}" fill="${leadFill(state)}"/>` +
        `<text x="${(bandEndL+stubW/2).toFixed(0)}" y="${ly+11}" text-anchor="middle" font-family="${FONT}" font-size="${Math.round(30*TS)}" fill="#111">${pin.n === 0 ? "*" : pin.n}</text>`);
    else
      out.push(`<rect x="${(pkgX+pkgW).toFixed(0)}" y="${ly-stubH/2}" width="${stubW}" height="${stubH}" fill="${leadFill(state)}"/>` +
        `<text x="${(pkgX+pkgW+stubW/2).toFixed(0)}" y="${ly+11}" text-anchor="middle" font-family="${FONT}" font-size="${Math.round(30*TS)}" fill="#111">${pin.n === 0 ? "*" : pin.n}</text>`);
    return { top, lines };
  };
  const drawn = {};
  left.forEach((p,i) => drawn[p.n] = drawPin(p,i,"L"));
  right.forEach((p,i) => { if (p) drawn[p.n] = drawPin(p,i,"R"); });

  // package body
  const midY = (pkgTop + pkgBot) / 2;
  const silk = [...(state.marking || []), ...(state.logo ? [state.logo] : [])].filter(Boolean);
  const silkRot = state.style?.silkRot || 0;
  const vertical = silkRot % 180 !== 0;
  const silkW = (vertical ? pkgBot - pkgTop : pkgW) - 24;
  const silkH = (vertical ? pkgW : pkgBot - pkgTop) - 40;
  const silkFs = Math.max(16, Math.min(state.style?.silkFs || 54,
    silkW / Math.max(1, ...silk.map(s => s.length)) / 0.58,
    silkH / Math.max(1, silk.length) / 1.25));
  out.push((isQFN
    ? `<polygon points="${W/2},${midY-pkgW/2} ${W/2+pkgW/2},${midY} ${W/2},${midY+pkgW/2} ${W/2-pkgW/2},${midY}" fill="${pkgFill(state)}"/>`
    : /^DIP/i.test(state.pkg)
      ? (() => { const nr = Math.min(34, pkgW/5);
          return `<path d="M ${pkgX} ${pkgTop} H ${W/2-nr} A ${nr} ${nr} 0 0 0 ${W/2+nr} ${pkgTop} H ${pkgX+pkgW} V ${pkgBot} H ${pkgX} Z" fill="${pkgFill(state)}"/>`; })()
      : `<rect x="${pkgX}" y="${pkgTop}" width="${pkgW}" height="${pkgBot-pkgTop}" fill="${pkgFill(state)}"/>`) +
    (isQFN
      ? `<circle cx="${(W/2 - pkgW/2 + pkgW/2/14 + 26).toFixed(0)}" cy="${(midY + pkgW/2/14 - 26).toFixed(0)}" r="14" fill="${silkFill(state)}"/>`
      : /^DIP/i.test(pkg.id) ? ""
      : `<circle cx="${pkgX+34}" cy="${pkgTop+34}" r="14" fill="${silkFill(state)}"/>`) +
    `<g transform="rotate(${(isQFN ? 45 : 0) + silkRot} ${W/2} ${midY})">` +
    silk.map((m,i) => `<text x="${W/2}" y="${(midY + (i-(silk.length-1)/2)*silkFs*1.25 + silkFs*.36).toFixed(0)}" text-anchor="middle" font-family="${fontOf(state,'silk')}" font-weight="${boldOf(state,'silk','400')}" font-size="${silkFs.toFixed(0)}" fill="${silkFill(state)}">${esc(m)}</text>`).join("") +
    `</g>`);
  const footW = state.style?.footW || Math.round((W - contentX*2)/6);
  const footX = state.style?.footPos === "right" ? W - contentX - footW : contentX;
  if (showFoot)
    out.push(`<g transform="translate(${footX} ${footY}) scale(${footK})">` + footprintGroup(pkg, pkg.id || state.pkg, Math.max(1, Math.ceil((pkg.pins || half * 2) / 2)),
      80, 80 + (pkg.sides===4?6:Math.max(Math.max(0, ((_n(pkg.span)||_bw)-_bw)/2)*footScale,14)), footScale,
      { lead:leadFill(state), pkg:pkgFill(state), silk:silkFill(state) }) + "</g>");
  // Footer row: footprint left, legend/spec right of it — never overlapping.
  // Legend shifts right (not centred) when footprint is wide; wraps if needed.
  const legendCats = state.showLegend === false ? [] :
    SETS.map(s => s.name).filter(c => usedCats.has(c) && c !== "Ground" && c !== "Reset");
  const hasRemap = state.showLegend !== false && view === "full" && active.some(p => p.rows.flat().some(f => f.kind === "r"));
  const items = [...legendCats.map(c => ({label:c, cat:c})),
                 ...(hasRemap ? [{label:"Remap", remap:true}] : [])];
  const footRight = showFoot && state.style?.footPos !== "right" ? contentX + footW : contentX;
  const footLeftEdge = showFoot && state.style?.footPos === "right" ? W - contentX - footW : W - contentX;
  const legendTotalW = items.length * (CHIP_W + 14) - 14;
  const specTotalW = Math.max(0, ...specLines.map(s=>s.length)) * 11.5;
  const blockW = Math.max(legendTotalW, specTotalW);
  const centredX = (W - blockW) / 2;
  let availX = contentX, availW = (W - contentX) - contentX;
  const lpos = state.style?.legendPos || "centre";
  if (lpos === "left") { availX = Math.max(contentX, footRight + 40); availW = footLeftEdge - availX; }
  else if (lpos === "right") { availW = Math.min(footLeftEdge - contentX, Math.max(blockW, 600));
    availX = Math.max(contentX, Math.min(footLeftEdge - availW, W - contentX - availW)); }
  else { availX = contentX; availW = W - contentX * 2; }
  const perRow = Math.max(1, Math.floor((availW + 14) / (CHIP_W + 14)));
  const rowsTotal = Math.max(1, Math.ceil(items.length / perRow));
  const vOff = Math.max(0, (footerH - (rowsTotal * 68 + (specLineCount ? 60 : 0))) / 2);
  items.forEach((it, i) => {
    const row = Math.floor(i / perRow), col = i % perRow;
    const rowCount = Math.min(perRow, items.length - row * perRow);
    const rowW = rowCount * (CHIP_W + 14) - 14;
    const x = availX + (lpos==="left" ? 0 : lpos==="right" ? Math.max(0, availW-rowW) : Math.max(0,(availW-rowW)/2)) + col * (CHIP_W + 14);
    const y = legendY + row * 68 + vOff;
    out.push(it.remap
      ? `<rect x="${x.toFixed(0)}" y="${y+27-CHIP_H/2}" width="${CHIP_W}" height="${CHIP_H}" rx="9" fill="#fff" stroke="#222" stroke-width="2.5" stroke-dasharray="7 5"/>` +
        `<text x="${(x+CHIP_W/2).toFixed(0)}" y="${y+40}" text-anchor="middle" font-family="${FONT}" font-size="${Math.round(40*TS)}" fill="#111">Remap</text>`
      : chip(x, y + 27, it, false));
  });
  const legendRows = Math.max(1, Math.ceil(items.length / perRow));
  const specX = lpos==="left" ? availX : lpos==="right" ? availX+availW : availX+availW/2;
  const specAnchor = lpos==="left" ? "start" : lpos==="right" ? "end" : "middle";
  const specY0 = items.length ? legendY + vOff + legendRows*68 + (state.style?.spacing?.[6] ?? 25) + 19
    : legendY + footerH/2 + 14;
  specLines.forEach((line, i) =>
    out.push(`<text x="${specX.toFixed(0)}" y="${specY0 + i*52}" text-anchor="${specAnchor}" font-family="${fontOf(state,'spec')}" font-weight="${boldOf(state,'spec','400')}" font-size="${specFs}" fill="#111">${esc(line)}</text>`));
  out.push("</svg>");
  // Crop to content (symmetric, so centre stays exact) + clear boundary.
  const titleHalf = String(state.part).length * titleFs * 0.30 + 48;
  const specHalf = Math.max(0, ...specLines.map(s=>s.length)) * 11 + 30;
  const footLeft = showFoot ? contentX + 8 : W / 2;
  const cropX = Math.max(8, Math.min(contentX - (state.style?.spacing?.[3] ?? 50), W / 2 - titleHalf,
    W / 2 - specHalf, footLeft - 20));
  const cropW = W - cropX * 2;
  out[0] = `<svg xmlns="http://www.w3.org/2000/svg" width="${cropW.toFixed(0)}" height="${H.toFixed(0)}" viewBox="${cropX.toFixed(0)} 0 ${cropW.toFixed(0)} ${H.toFixed(0)}">`;
  out.splice(2, 0, `<rect x="${cropX.toFixed(0)}" y="0" width="${cropW.toFixed(0)}" height="${H.toFixed(0)}" fill="#ffffff"/>`);
  return out.join("\n");
}
