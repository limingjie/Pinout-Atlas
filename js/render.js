// SVG renderer simulating the WCH-MCU-Pinouts PNG design language:
// category columns, overflow wrap lines, shared-pad sub-rows with the lead
// anchored on one sub-row, rich-text chips, badges, dimension inset, legend.
import { pkgById, DEFAULT_SETS, fallbackSet, activePins } from "./data.js";
import { chartSides, chartBands, twoBandSides, physicalBands, rotateSides, turnBands, rotateSideKeys, orientOf, bodyDimsOf, effGap, pitchMmOf, lineHeightPt, gapKFor, ratioCapable } from "./model.js";
import { DEFAULT_SPACING, svgViewBoxSize } from "./format.js";
import { themeByIndex, themeSetColor, mix } from "./themes.js";
import { brandGroup, brandWidth } from "./brand.js";

const FONT = "'Noto Sans','Helvetica Neue',Arial,sans-serif";
const MONO = "'DejaVu Sans Mono',monospace";
export const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// One uniform block size for every pin function (legend included).
// Customize via state.style = {chipW, chipH} or the Style controls in the editor.
let CHIP_W = 150, CHIP_H = 50;
const PITCH = () => CHIP_W + 14;
let LINE_H = 68, BADGE_R = 27; // scale with block height (see renderSVG)

let SETS = DEFAULT_SETS;
const setOf = name => SETS.find(s => s.name === name) || fallbackSet(name);
let THEME = themeByIndex(0);
const REDACT = () => THEME.id === "redacted";
// Redacted: labels are stripped, not covered — nothing leaks into the
// exported SVG text/metadata. First function + GND stay readable.
let redactKeep = new Set();
function chip(x, cy, fn, dim, legend = false) {
  const set = setOf(fn.cat);
  const { bg:fill, fg, edge } = themeSetColor(THEME, set);
  const redacted = REDACT() && !legend && fn.label !== "GND" && !redactKeep.has(fn._src || fn);
  const label = redacted ? "REDACTED" : fn.label;
  const dash = fn.kind === "r" ? ` stroke="${THEME.ink}" stroke-width="2.5" stroke-dasharray="7 5"` : "";
  const rx = THEME.rx === "pill" ? CHIP_H / 2 : THEME.rx;
  let fs = BFS, total = label.length * fs * .62;
  if (total > CHIP_W - 14) { fs = Math.floor(fs * (CHIP_W - 14) / total); total = CHIP_W - 14; }
  const y = cy - CHIP_H / 2;
  const stroke = dash || (edge ? ` stroke="${edge}" stroke-width="3"`
    : THEME.chipStroke ? ` stroke="${THEME.chipStroke}" stroke-width="${THEME.chipStrokeW || 2.5}"` : "");
  let shape;
  if (redacted)
    shape = `<rect x="${x}" y="${y}" width="${CHIP_W}" height="${CHIP_H}" fill="#111"/>`;
  else if (THEME.form === "studs" || THEME.form === "roundStuds") {
    // Studs + block = one merged silhouette, one border.
    const sw = CHIP_W * .22, sh = 12, x1 = x + CHIP_W * .16, x2 = x + CHIP_W * .62;
    const r = THEME.form === "roundStuds" ? 14 : 0;
    shape = THEME.form === "studs"
      ? `<path d="M${x} ${y+CHIP_H} V${y} H${x1} V${y-sh} H${x1+sw} V${y} H${x2} V${y-sh} H${x2+sw} V${y} H${x+CHIP_W} V${y+CHIP_H} Z" fill="${fill}"${stroke}/>`
      : `<path d="M${x} ${y+CHIP_H} V${y+r} Q${x} ${y} ${x+r} ${y} H${x1} a${sw/2} ${sh} 0 0 1 ${sw} 0 H${x2} a${sw/2} ${sh} 0 0 1 ${sw} 0 H${x+CHIP_W-r} Q${x+CHIP_W} ${y} ${x+CHIP_W} ${y+r} V${y+CHIP_H} Z" fill="${fill}"${stroke}/>`;
  } else
    shape = `<rect x="${x}" y="${y}" width="${CHIP_W}" height="${CHIP_H}" rx="${rx}" fill="${fill}"${stroke}/>`;
  let extra = "";
  if (!redacted && THEME.form === "glow")
    extra = `<rect x="${x-5}" y="${y-5}" width="${CHIP_W+10}" height="${CHIP_H+10}" rx="${rx+5}" fill="none" stroke="${edge || fill}" stroke-width="3" opacity=".45"/>`;
  if (!redacted && THEME.form === "sticky")
    extra = `<rect x="${x}" y="${y}" width="${CHIP_W}" height="11" fill="${edge || fill}"/>` +
      `<circle cx="${x+CHIP_W/2}" cy="${y+5}" r="6" fill="#c62828" stroke="#7f0000" stroke-width="1.5"/>`;
  if (!redacted && THEME.form === "stripe")
    extra = `<rect x="${x}" y="${y}" width="12" height="${CHIP_H}" fill="${edge || fill}"/>`;
  if (!redacted && THEME.form === "strip") // pattern strip: colour never the only cue
    extra = `<rect x="${x}" y="${y+CHIP_H-9}" width="${CHIP_W}" height="9" fill="url(#hcPat${(set.name.length) % 4})"/>`;
  if (!redacted && THEME.form === "hatch")
    extra = `<rect x="${x}" y="${y}" width="${CHIP_W}" height="${CHIP_H}" fill="url(#bwPat${(set.name.length) % 4})" opacity=".35"/>`;
  const tilt = THEME.form === "sticky" ? ` transform="rotate(${((x + cy) % 3) - 1} ${x+CHIP_W/2} ${cy})"` : "";
  const textFill = redacted ? "#ffffff" : fg;
  // anchor at the exact centre: estimating text width drifts off-centre
  return `<g opacity="${dim ? .18 : 1}"${tilt}>${THEME.form === "glow" ? extra + shape : shape + extra}` +
    `<text x="${(x+CHIP_W/2).toFixed(0)}" y="${(cy+fs*.36).toFixed(0)}" text-anchor="middle" font-family="${BFONT}" ${textAttrs(STATE,'block')} font-size="${fs}" fill="${textFill}">${esc(label)}</text></g>`;
}
function badge(cx, cy, b, counterRot = 0) {
  const set = setOf(b.cat);
  const { bg:fill, fg } = themeSetColor(THEME, set);
  const redacted = REDACT() && Math.round((cx + cy) / 10) % 2 === 0; // ~50%
  const text = redacted ? "█" : b.badge;
  const bfs = BADGE_R * 26 / 27;
  // Badges always upright (Mingjie 2026-12-25): a caller drawing
  // in a rotated frame passes the counter-rotation and the GLYPH
  // (never the shape) rotates back about the badge centre — the
  // pin-number treatment in drawBandTB, applied to badges. Only
  // the rotation-invariant forms take it: the circular forms
  // (circle / tile / ring) and the square — a square turned -90
  // coincides with itself, so an upright letter inside it is
  // never wrong. The remaining shaped forms (jam, the redacted
  // rect) keep the frame's rotation — their shape is not
  // rotation-invariant, so their glyph rule is separate.
  const spin = counterRot && !redacted &&
    (THEME.badgeForm === "circle" || THEME.badgeForm === "tile" || THEME.badgeForm === "ring" || THEME.badgeForm === "square")
    ? ` transform="rotate(${counterRot} ${cx} ${cy})"` : "";
  const label = `<text x="${cx}" y="${(cy+bfs*.36).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="${bfs.toFixed(1)}" font-weight="700" fill="${redacted ? "#fff" : fg}"${spin}>${esc(text)}</text>`;
  if (redacted) return `<rect x="${cx-BADGE_R}" y="${cy-BADGE_R}" width="${BADGE_R*2}" height="${BADGE_R*2}" fill="#111"/>` + label;
  if (THEME.badgeForm === "tile") // round 1x1 toy tile + raised stud
    return `<circle cx="${cx}" cy="${cy}" r="${BADGE_R}" fill="${fill}"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${BADGE_R*.68}" fill="${mix(fill, "#ffffff", .22)}"/>` + label;
  if (THEME.badgeForm === "jam")
    return `<path d="M${cx-BADGE_R} ${cy} a${BADGE_R} ${BADGE_R*.85} 0 1 1 ${BADGE_R*2} 0 q-${BADGE_R*.4} ${BADGE_R*.5} -${BADGE_R} ${BADGE_R*.35} q-${BADGE_R*.6} ${BADGE_R*.15} -${BADGE_R} -${BADGE_R*.35} Z" fill="${fill}"/>` + label;
  if (THEME.badgeForm === "ring") // jumper-wire ring with centre hole
    return `<circle cx="${cx}" cy="${cy}" r="${BADGE_R}" fill="${fill}"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${BADGE_R*.38}" fill="${THEME.bg}"/>` + label;
  if (THEME.badgeForm === "square")
    return `<rect x="${cx-BADGE_R}" y="${cy-BADGE_R}" width="${BADGE_R*2}" height="${BADGE_R*2}" fill="${fill}" stroke="#000" stroke-width="3"/>` + label;
  return `<circle cx="${cx}" cy="${cy}" r="${BADGE_R}" fill="${fill}"/>` + label;
}
// The comment chip at a line's end: ONE drawing for both band
// paths (audit Batch D #2 — the L/R path and the turned T/B path
// each carried a copy; they emitted the same rect + text, the
// font shrinking to fit). Each path passes its own x; everything
// else — width, redact rule, fit — is shared here.
function commentChip(x, cy, pin, comment) {
  const w = CHIP_W;
  const cRedact = REDACT() && pin.n % 2 === 0;
  const cLabel = cRedact ? "REDACTED" : comment;
  const cFs = Math.min(BFS, Math.floor((w - 14) / (cLabel.length * .62)));
  return `<rect x="${x}" y="${cy - CHIP_H / 2}" width="${w}" height="${CHIP_H}" rx="${THEME.rx === "pill" ? CHIP_H / 2 : Math.min(THEME.rx, 10)}" fill="${cRedact ? "#111" : THEME.bg}" stroke="${THEME.muted}" stroke-width="2"/>` +
    `<text x="${x + w / 2}" y="${(cy + cFs * .36).toFixed(1)}" text-anchor="middle" font-family="${BFONT}" ${textAttrs(STATE, 'block')} font-size="${cFs}" fill="${cRedact ? "#fff" : THEME.muted}">${esc(cLabel)}</text>`;
}
// Lines for a pin = its rows. Badges sit at the beginning of a row,
// a comment (longer text) only at the end, functions/spacers between.
// The lead row is empty of functions: the physical lead aligns with it.
function pinLines(pin, view) {
  return pin.rows.map(row => ({
    lead: !!row.lead,
    badges: STATE?.showBadges === false ? [] : row.filter(b => b.badge || b.badgeSpacer),
    comment: row.find(b => b.comment)?.comment,
    fns: row.filter(b => !b.badge && !b.badgeSpacer && !b.comment)
            .map((b, col) => ({ ...b, col, _src: b }))
            .filter(b => b.spacer || view === "full" || b.kind !== "r"),
  }));
}

// Colours are paints in state since format rollout Phase 3
// (2026-12-25): the fills pass the state value through — a
// #rrggbb hex, "none" (Transparent package), "url(#leadGrad)"
// (Shiny gold leads) — with the historic defaults as fallbacks.
const leadFill = st => st?.style?.leadColor || "#c0c0c0";
const pkgFill = st => st?.style?.pkgColor || "#111111";
// Image type: the body is TRANSPARENT by default — the photo IS
// the body, so with no explicit package colour the area rect gets
// no fill at all. An explicit colour (incl. "none") wins.
const imgFill = st => st?.style?.pkgColor ? pkgFill(st) : "none";
// Marking Auto (null in state): white, black on a White package.
const silkFill = st => st?.style?.markingColor ||
  (st?.style?.pkgColor === "#f5f5f5" ? "#111111" : "#ffffff"); // Auto default
const GRAD = `<defs><linearGradient id="leadGrad" x1="0" y1="0" x2="0" y2="1">` +
  `<stop offset="0" stop-color="#f6e27a"/><stop offset=".45" stop-color="#d4af37"/>` +
  `<stop offset=".55" stop-color="#aa771c"/><stop offset="1" stop-color="#f6e27a"/>` +
  `</linearGradient>` +
  // Pin-1 dimple shading (Mingjie's pick from the body-details
  // prototype, 2026-12-25): a radial gradient with its focal point
  // low in the bowl (fy .72) and the rim shadowed, so the dot reads
  // as a moulded depression — a carve — not a printed disc or a hole.
  `<radialGradient id="dimpleG" cx="0.5" cy="0.5" r="0.55" fx="0.5" fy="0.72">` +
  `<stop offset="0" stop-color="#f2f2f2"/><stop offset="0.5" stop-color="#b5b5b5"/>` +
  `<stop offset="0.8" stop-color="#7d7d7d"/><stop offset="1" stop-color="#5c5c5c"/>` +
  `</radialGradient></defs>`;
// Pin-1 dot: ONE size rule for every package and BOTH views (chart
// + footprint), replacing the fixed pixel sizes (chart r14, footprint
// r7, at unrelated scales — the same package showed a different dot
// in each view and the size did not track the body). The diameter
// derives from the package's real body millimetres and each view's
// own scale, so both views show the SAME physical dot:
//   diameter = 13.3% of the body's shorter side, clamped [0.5, 1.5] mm
// (anchored on the historic chart dot: 28 px at the 2.54 mm pitch
// chart scale of 33.07 px/mm is 0.85 mm on a 6.35 mm body — a
// DIP-14-sized body keeps a 0.85 mm dot). The centre sits 2.4 radii
// in from the two edges of pin 1's corner. DIPs gain the dot beside
// the notch (they relied on the notch alone); headers keep their
// triangle marker.
// DIP notch: ONE size rule for both views too, replacing the fixed
// pixel caps (chart min(34, W/5) = a constant 1.03 mm at chart
// scale; footprint min(26, H/4) swinging 0.49–2.62 mm part to
// part): radius = 10% of the body's across-pins width, clamped
// [0.45, 0.9] mm (0.64 mm on DIP-8/14, 0.90 at the cap on DIP-40).
// The notch stays a true carve: it is an arc of the body outline
// itself, never a filled overlay — only its size rule changes.
const pin1DotDiaMm = shorterMm => Math.min(1.5, Math.max(0.5, 0.133 * shorterMm));
const dipNotchRMm = bodyWidthMm => Math.min(0.9, Math.max(0.45, 0.10 * bodyWidthMm));
const PIN1_DOT_INSET = 2.4; // dot-centre distance from each body edge, in dot radii
const dimpleDot = (cx, cy, r) =>
  `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="url(#dimpleG)" stroke="#595959" stroke-width="${(r * 0.07).toFixed(2)}"/>`;

// Package dimension drawing: true proportions, values only (mm).
// bx,by = body top-left; S = px per mm; per = leads per side.
// One geometry source: footprintBox() computes the exact box (per-side
// reserves from the dimensions actually drawn, label widths included,
// uniform pad); preview and chart both draw inside that box, so the
// drawn width always equals the reserved width.
// DIM_TEXT is the one text-clearance knob: every dimension label's
// centre sits DIM_TEXT from its dimension line, horizontal and
// vertical alike (27 crowded the arrowheads).
const DIM_FS = 60.75, DIM_PAD = 8, DIM_ARROW = 30, DIM_TEXT = 36;
const dimTextW = s => String(s).length * DIM_FS * 0.60;
// Dimension-label ink model for the placement solver in
// footprintGroup: a label's ink is dimTextW wide and ~0.71 x the
// font size tall (cap height; raster-measured 43 units at DIM_FS
// in Noto Sans — DIM_INK_H carries a small margin). Two labels
// sharing a row keep DIM_LABEL_GAP of clear ink between them.
const DIM_INK_H = 46, DIM_LABEL_GAP = 12;
export function footprintBox(pkg, label, turns = 0) {
  const _n = s => parseFloat(String(s).match(/[\d.]+/)?.[0] || 0);
  let bodyW = _n(pkg.body), bodyL = parseFloat(String(pkg.body).match(/[\d.]+/g)?.[1] || bodyW);
  // Rotation fix D4: at an odd quarter turn (footTurns, computed
  // by the callers) the drawing TRANSPOSES — body W and L swap
  // roles, dimension labels swap with them — so the footprint
  // stays the axis-aligned physical view in the same pose as the
  // chart. Only quad parts ever pass a nonzero turns.
  if (turns % 2 === 1) [bodyW, bodyL] = [bodyL, bodyW];
  if (pkg.img) {
    // Image area drawing: the body rectangle only (no leads, no
    // lead dimensions), Length/Width in mm (real board dimensions).
    // Reserves cover the two dimension labels that ARE drawn
    // (length on top, width right).
    const S = 520 / Math.max(bodyL, 1), bw = bodyL * S, bh = bodyW * S;
    const sideNeed = DIM_ARROW + DIM_TEXT + DIM_FS / 2;
    const lenLabel = bodyL + " mm";
    const left = DIM_PAD + Math.max(0, dimTextW(lenLabel) / 2 - bw / 2);
    const right = DIM_PAD + sideNeed;
    const top = DIM_PAD + sideNeed, bottom = top;
    return { S, bw, bh, stub: 0, leadLen: 0, sameSpan: true,
             left, right, top, bottom,
             bd: { x: left, y: top, w: bw, h: bh },
             width: left + bw + right, height: top + bh + bottom };
  }
  const span = _n(pkg.span) || bodyW, pitch = _n(pkg.pitch), leadW = _n(pkg.lead);
  const S = 520 / Math.max(bodyL, 1), bw = bodyL * S, bh = bodyW * S;
  const leadLen = Math.max(0, (span - bodyW) / 2) * S;
  // PLCC (own family, Mingjie 2026-12-24: "PLCC requires a separate
  // family"): J-leads curl under the body, so the top view shows
  // only the true protrusion past the body edge — no QFP floor.
  const stub = pkg.type === "PLCC" ? leadLen
    : pkg.sides === 4 && span <= bodyW + 0.01 ? 6 : Math.max(leadLen, 14); // QFN pad stub; QFP true lead
  const sameSpan = span <= bodyW + 0.01;
  const per = Math.max(1, Math.ceil((pkg.pins || 8) / (pkg.sides === 4 ? 4 : 2)));
  const topN = pkg.lr ? pkg.lr[1] : per, botN = pkg.lr ? pkg.lr[0] : per;
  const posB = pkg.leadPos?.[0], posT = pkg.leadPos?.[1];
  const maxPos = Math.max(...(posT || [topN - 1]), ...(posB || [botN - 1]));
  const grid0 = bw / 2 - maxPos * pitch * S / 2;
  const leadXb = k => grid0 + (posB ? posB[k] : botN === 1 && topN > 1 ? .5 : k) * pitch * S;
  const pitchX0 = leadXb(0), pitchX1 = pitchX0 + pitch * S, lastX = leadXb(botN - 1);
  const collide = botN > 1 && Math.abs(lastX - (pitchX0 + pitchX1) / 2) < 120;
  const pitchLabel = pitch.toFixed(2).replace(/0$/, "") + " mm";
  const leadLabel = leadW + " mm", lenLabel = bodyL + " mm";
  // horizontal extents of every label/arrow, relative to body left (bx)
  let lo = Math.min(0, bw / 2 - dimTextW(lenLabel) / 2, leadXb(0) - leadW * S / 2);
  let hi = Math.max(bw, bw / 2 + dimTextW(lenLabel) / 2, lastX + leadW * S / 2);
  if (botN > 1) {
    const pl = collide ? pitchX1 - 6 - dimTextW(pitchLabel)
                       : (pitchX0 + pitchX1) / 2 - dimTextW(pitchLabel) / 2;
    const pr = collide ? pitchX1 - 6
                       : (pitchX0 + pitchX1) / 2 + dimTextW(pitchLabel) / 2;
    lo = Math.min(lo, pl, pitch * S < 34 ? pitchX0 - DIM_ARROW : pitchX0);
    hi = Math.max(hi, pr, pitch * S < 34 ? pitchX1 + DIM_ARROW : pitchX1);
  }
  const ll = collide ? lastX + leadW * S / 2 + 6 : lastX - dimTextW(leadLabel) / 2;
  const lr2 = collide ? ll + dimTextW(leadLabel) : lastX + dimTextW(leadLabel) / 2;
  lo = Math.min(lo, ll, leadW * S < 34 ? lastX - leadW * S / 2 - DIM_ARROW : lastX);
  hi = Math.max(hi, lr2, leadW * S < 34 ? lastX + leadW * S / 2 + DIM_ARROW : lastX);
  const sideNeed = DIM_ARROW + DIM_TEXT + DIM_FS / 2; // arrow line + text centre + half text
  // Left reserve is only what is actually drawn left of the body:
  // span dimension text (span > body), or the left pads of a 4-sided
  // package. A 2-sided no-lead package (DFN/WSON) draws nothing there,
  // so its left reserve is just the pad — no stub, no text reserve.
  // 4-sided leaded (QFP): side leads occupy stub on left/right too,
  // so side dimension lines/text sit outside the lead tips exactly
  // like top/bottom (square box for square packages). QFN sameSpan
  // keeps its 6-unit pad stub reserve.
  const sideLead = pkg.sides === 4 && !sameSpan ? stub : 0;
  const leftBase = sameSpan ? (pkg.sides === 4 ? stub : 0) : sideNeed + sideLead;
  // pitch/lead labels are clamped inward in footprintGroup, so they never
  // widen the box beyond the base reserves
  lo = Math.max(lo, -leftBase);
  hi = Math.min(hi, bw + sideNeed);
  const left = DIM_PAD + Math.max(leftBase, -lo);
  const right = DIM_PAD + Math.max(sideNeed + sideLead, hi - bw);
  // One-sided protrusion + tab side (generic, data-driven; mirrored
  // in footprintGroup — one geometry source): a side with no pins
  // gets no lead row, and a side whose single pin is a tab (tabW +
  // tabL in the data — a TO-220's thermal tab, package drawing,
  // not a numbered pin) draws the tab inside the body extent, not
  // a stub.
  // Either way that side's stub is 0 and the populated side carries
  // the whole protrusion (span − body), so the drawn incl.-leads
  // extent is the true one-sided total (a TO-220's tab-to-tip).
  // SOT-223's tab carries no tabL: its wide-stub path is untouched.
  // Two-sided and 4-sided packages keep stubT === stubB === stub.
  const tabSideFB = pkg.tabW && pkg.tabL && pkg.sides !== 4
    ? (topN === 1 ? "top" : botN === 1 ? "bottom" : null) : null;
  let stubT = stub, stubB = stub;
  const zeroT = topN === 0 || tabSideFB === "top",
        zeroB = botN === 0 || tabSideFB === "bottom";
  if (pkg.sides !== 4 && zeroT !== zeroB) {
    const full = Math.max(0, span - bodyW) * S;
    stubT = zeroT ? 0 : Math.max(full, 14);
    stubB = zeroB ? 0 : Math.max(full, 14);
  }
  const top = DIM_PAD + stubT + sideNeed, bottom = DIM_PAD + stubB + sideNeed;
  // The BODY rect footprintGroup itself draws, in box
  // coordinates — the full body rect, except a drawn tab side
  // (mirroring footprintGroup's tabSide test, DIP labels excluded)
  // where the black rect is the body minus the tab strip. Callers
  // use it as the footprint's placement reference (body centre).
  const tabDrawn = tabSideFB && !/^DIP/i.test(label) ? tabSideFB : null;
  const tabPxB = tabDrawn ? pkg.tabL * S : 0;
  const bd = { x: left, y: top + (tabDrawn === "top" ? tabPxB : 0), w: bw,
               h: bh - tabPxB };
  return { S, bw, bh, stub, stubT, stubB, leadLen, sameSpan, left, right, top, bottom,
           bd, width: left + bw + right, height: top + bh + bottom };
}
function footprintGroup(pkg, label, per, bx, by, S, colors = {}, turns = 0) {
  const parts = [];
  const _n = s => parseFloat(String(s).match(/[\d.]+/)?.[0] || 0);
  const _bw = _n(pkg.body), _bl = parseFloat(String(pkg.body).match(/[\d.]+/g)?.[1] || _bw);
  // Package drawing, bottom-left corner, true proportions:
  // body, lead length/width and pitch all drawn at one real scale (px per mm).
  // Dimension labels are values only, no descriptions.
  // Rotation fix D4: same transposition as footprintBox (odd
  // footTurns swap the body W/L roles, labels included).
    const bodyW = turns % 2 === 1 ? _bl : _bw,
          bodyL = turns % 2 === 1 ? _bw : _bl, span = _n(pkg.span) || bodyW,
          pitch = _n(pkg.pitch), leadW = _n(pkg.lead);
    const bw = bodyL * S, bh = bodyW * S;
    const leadLen = Math.max(0, (span - bodyW) / 2) * S;
    // QFN-style: leads barely visible; draw a small stub so pitch and
    // lead width stay meaningful as a legend. PLCC J-leads (own
    // family): true protrusion only, as in footprintBox above.
    const stub = pkg.type === "PLCC" ? leadLen
      : pkg.sides === 4 && span <= bodyW + 0.01 ? 6 : Math.max(leadLen, 14); // QFN pad stub; QFP true lead
    const sameSpan = span <= bodyW + 0.01;
    if (pkg.sides === 4) per = Math.max(1, Math.round((pkg.pins || per * 2) / 4));
    const firstLead = bx + bw / 2 - (per - 1) * pitch * S / 2;
    const leadX = k => firstLead + k * pitch * S;
    const dim = colors.dim || "#1e88c7", fs = DIM_FS, aw = 11, ah = 5, k = 1;
    const hDim = (x1, x2, y, label, below, anchor = "middle", lx = (x1+x2)/2) => {
      const narrow = x2 - x1 < 34;   // arrows outside, pointing in
      const line = narrow
        ? `<line x1="${x1-30*k}" y1="${y}" x2="${x2+30*k}" y2="${y}" stroke="${dim}" stroke-width="2"/>` +
          `<path d="M${x1} ${y} l-${aw} -${ah} v${ah*2} z M${x2} ${y} l${aw} -${ah} v${ah*2} z" fill="${dim}"/>`
        : `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${dim}" stroke-width="2"/>` +
          `<path d="M${x1} ${y} l${aw} -${ah} v${ah*2} z M${x2} ${y} l-${aw} -${ah} v${ah*2} z" fill="${dim}"/>`;
      return line +
      `<text x="${lx}" y="${below ? y+DIM_TEXT : y-DIM_TEXT}" text-anchor="${anchor}" font-family="${FONT}" font-size="${fs}" fill="${dim}" dominant-baseline="central">${label}</text>`;
    };
    const vDim = (y1, y2, x, label, left, cyOff = 0) => {
      const narrow = y2 - y1 < 34;
      const line = narrow
        ? `<line x1="${x}" y1="${y1-30*k}" x2="${x}" y2="${y2+30*k}" stroke="${dim}" stroke-width="2"/>` +
          `<path d="M${x} ${y1} l-5.5 -10 h11 z M${x} ${y2} l-5.5 10 h11 z" fill="${dim}"/>`
        : `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${dim}" stroke-width="2"/>` +
          `<path d="M${x} ${y1} l-5.5 10 h11 z M${x} ${y2} l-5.5 -10 h11 z" fill="${dim}"/>`;
      const cy = (y1 + y2) / 2 + cyOff, tx = left ? x - DIM_TEXT : x + DIM_TEXT;
      return line +
      `<text x="${tx}" y="${cy}" font-family="${FONT}" font-size="${fs}" fill="${dim}" transform="rotate(-90 ${tx} ${cy})" text-anchor="middle" dominant-baseline="central">${label}</text>`;
    };
    // Dimension-label placement solver (generic; no per-package
    // cases). Two collision shapes existed: (1) the two labels on
    // the bottom dimension row (pitch + lead/head) sit closer than
    // their ink widths — the old |last - pitchCx| < 120 heuristic
    // compared centres while the labels are ~250 wide; (2) a rotated
    // side label (span / body width) longer than its dimension
    // spills past the dimension's ends into the bottom (or top)
    // label row at the corner. The solver works in estimated ink
    // space (dimTextW x DIM_INK_H): side labels first slide along
    // their own axis to clear the row they spill into; whatever
    // spill remains becomes an obstacle interval for the bottom
    // row, whose labels are then separated in centre space inside
    // the existing box clamps. When nothing collides, the callers
    // emit their historic placement byte-identically (the solver
    // returns dy 0 / null). No box reserve changes: at footprint
    // scale bw is always 520 and the widest label pair + gap
    // (~522) always fits the row the box already reserves (~617+).
    const inkHalf = DIM_INK_H / 2;
    // cx/cy0: the side label's text centre; label: its string.
    // botInk: ink x-ranges of the bottom-row labels; lenInk: the
    // top (length) label's ink x-range. Returns the slide dy and,
    // if the label still reaches the bottom row afterwards, the
    // obstacle interval (its ink column, gap included).
    const sideLabelSlide = (cx, cy0, label, botBandTop, topBandBot, botInk, lenInk, boxTop, boxBot) => {
      const half = dimTextW(label) / 2, colL = cx - inkHalf, colR = cx + inkHalf;
      const hitBot = botInk.some(([l, r]) => colR > l && colL < r);
      const hitTop = colR > lenInk[0] && colL < lenInk[1];
      const spillB = hitBot ? (cy0 + half) - (botBandTop - DIM_LABEL_GAP) : 0;
      const spillT = hitTop ? (topBandBot + DIM_LABEL_GAP) - (cy0 - half) : 0;
      let dy = 0;
      if (spillB > 0 && spillT > 0) dy = spillB <= spillT ? -spillB : spillT;
      else if (spillB > 0) dy = -spillB;
      else if (spillT > 0) dy = spillT;
      dy = Math.max(dy, boxTop + 2 - (cy0 - half));
      dy = Math.min(dy, boxBot - 2 - (cy0 + half));
      const obstacle = hitBot && (cy0 + dy + half) > botBandTop - DIM_LABEL_GAP
        ? [colL - DIM_LABEL_GAP, colR + DIM_LABEL_GAP] : null;
      return { dy, obstacle };
    };
    // items: [{c, w}] left-to-right (1 or 2 bottom-row labels) at
    // their candidate centres; obstacles: side-label intervals or
    // nulls; lo/hi: the row's existing centre clamps (labelLo /
    // labelHi). Returns resolved centres, or null when the
    // candidates already sit clear of each other and the obstacles.
    const solveBottomRow = (items, obstacles, lo, hi) => {
      const ink = items.map(it => [it.c - it.w / 2, it.c + it.w / 2]);
      const clear = (a, b) => a[1] + DIM_LABEL_GAP <= b[0] || b[1] + DIM_LABEL_GAP <= a[0];
      let engaged = items.length === 2 && !clear(ink[0], ink[1]);
      for (let i = 0; i < items.length && !engaged; i++)
        for (const ob of obstacles)
          if (ob && !clear(ink[i], ob)) { engaged = true; break; }
      if (!engaged) return null;
      const cs = items.map(it => it.c);
      const separate = () => {
        if (items.length !== 2) return;
        const deficit = (cs[0] + items[0].w / 2 + DIM_LABEL_GAP) - (cs[1] - items[1].w / 2);
        if (deficit > 0) { cs[0] -= deficit / 2; cs[1] += deficit / 2; }
      };
      separate();
      for (let i = 0; i < items.length; i++) {
        for (const ob of obstacles) {
          if (!ob) continue;
          const l = cs[i] - items[i].w / 2, r = cs[i] + items[i].w / 2;
          if (r > ob[0] && l < ob[1])
            cs[i] = cs[i] <= (ob[0] + ob[1]) / 2 ? ob[0] - items[i].w / 2 : ob[1] + items[i].w / 2;
        }
        cs[i] = Math.min(Math.max(cs[i], lo + items[i].w / 2), hi - items[i].w / 2);
      }
      separate(); // an obstacle push or clamp may have re-closed the pair
      for (let i = 0; i < items.length; i++)
        cs[i] = Math.min(Math.max(cs[i], lo + items[i].w / 2), hi - items[i].w / 2);
      return cs;
    };
    // Extension lines: ONE shared helper + group for every branch
    // (IC, image, header) — a thin line from the measured feature to
    // 5 units past its dimension line, so every arrowhead visibly
    // meets the feature it measures. The header branch originally
    // drew none and returned early (Mingjie: "the lines near the
    // arrows are missing for header"); it now uses this same group.
    const ext = (x1, y1, x2, y2) =>
      `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
    const extGroup = ls => `<g stroke="${dim}" stroke-width="1.4">${ls.join("")}</g>`;
    if (pkg.header) { // top view, length horizontal: pitch cells,
      // post/slot centred, pin 1 marker; dims length/width/pitch/head.
      const h = pkg.header;
      const cellX = bw / h.positions, stripHpx = bh / h.rows;
      let g = `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="${colors.pkg || "#111"}"/>`;
      const sz = Math.min((h.kind === "socket" ? h.slot : h.head) * S, cellX * .8, stripHpx * .8);
      for (let r = 0; r < h.positions; r++) for (let c = 0; c < h.rows; c++) {
        const cx = bx + cellX * (r + .5), cy = by + stripHpx * (c + .5);
        g += h.kind === "socket"
          ? `<rect x="${cx-sz/2}" y="${cy-sz/2}" width="${sz}" height="${sz}" fill="#000" stroke="${colors.lead || 'url(#leadGrad)'}" stroke-width="3"/>`
          : `<rect x="${cx-sz/2}" y="${cy-sz/2}" width="${sz}" height="${sz}" fill="${colors.lead || 'url(#leadGrad)'}"/>`;
      }
      if (h.pin1) g += `<path d="M${bx+4} ${by+4} h26 l-26 26 Z" fill="${colors.silk || "#fff"}"/>`;
      const dimY = by + bh + DIM_ARROW;
      const p0 = bx + cellX / 2, lastCx = bx + cellX * (h.positions - .5);
      // Bottom row (pitch + head/slot) and the rotated width label
      // go through the shared placement solver (see above vDim).
      const pitchLblH = pitch + " mm", headLblH = (h.kind === "socket" ? h.slot : h.head) + " mm";
      const wpH = dimTextW(pitchLblH), whH = dimTextW(headLblH);
      const pitchC0H = Math.max(p0 + cellX / 2, DIM_PAD + wpH / 2);
      const headC0H = Math.min(lastCx, bx + bw + DIM_ARROW + DIM_TEXT + DIM_FS / 2 - dimTextW("0.64 mm") / 2);
      const sideNeedH = DIM_ARROW + DIM_TEXT + DIM_FS / 2;
      const wSlideH = sideLabelSlide(bx + bw + DIM_ARROW + DIM_TEXT, by + bh / 2, bodyW + " mm",
        dimY + DIM_TEXT - inkHalf, by - DIM_ARROW - DIM_TEXT + inkHalf,
        [[pitchC0H - wpH / 2, pitchC0H + wpH / 2], [headC0H - whH / 2, headC0H + whH / 2]],
        [bx + bw / 2 - dimTextW(bodyL + " mm") / 2, bx + bw / 2 + dimTextW(bodyL + " mm") / 2],
        by - (DIM_PAD + stub + sideNeedH), by + bh + (DIM_PAD + stub + sideNeedH));
      const solvedH = solveBottomRow([{ c: pitchC0H, w: wpH }, { c: headC0H, w: whH }],
        [wSlideH.obstacle], DIM_PAD, bx + bw + DIM_ARROW + DIM_TEXT + DIM_FS / 2);
      return g +
        extGroup([
          ext(bx, by, bx, by - DIM_ARROW - 5), ext(bx + bw, by, bx + bw, by - DIM_ARROW - 5), // length
          ext(bx + bw, by, bx + bw + DIM_ARROW + 5, by), ext(bx + bw, by + bh, bx + bw + DIM_ARROW + 5, by + bh), // width
          ext(p0, by + bh, p0, dimY + 5), ext(p0 + cellX, by + bh, p0 + cellX, dimY + 5), // pitch
          ext(lastCx - sz / 2, by + bh, lastCx - sz / 2, dimY + 5),
          ext(lastCx + sz / 2, by + bh, lastCx + sz / 2, dimY + 5)]) + // head/slot width
        hDim(bx, bx+bw, by-DIM_ARROW, bodyL + " mm") +
        vDim(by, by+bh, bx+bw+DIM_ARROW, bodyW + " mm", false, wSlideH.dy) +
        (solvedH
          ? hDim(p0, p0 + cellX, dimY, pitchLblH, true, "middle", solvedH[0]) +
            hDim(lastCx - sz/2, lastCx + sz/2, dimY, headLblH, true, "middle", solvedH[1])
          : hDim(p0, p0 + cellX, dimY, pitch + " mm", true, "middle",
                 Math.max(p0 + cellX / 2, DIM_PAD + dimTextW(pitch + " mm") / 2)) +
            hDim(lastCx - sz/2, lastCx + sz/2, dimY,
                 (h.kind === "socket" ? h.slot : h.head) + " mm", true, "middle",
                 Math.min(lastCx, bx + bw + DIM_ARROW + DIM_TEXT + DIM_FS / 2 - dimTextW("0.64 mm") / 2)));
    }
    if (pkg.img) { // image area: body rectangle + Length/Width (mm)
      // dimensions only — no leads, no pitch/lead/span dimensions.
      parts.push(`<rect x="${bx}" y="${by}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="${colors.pkg || "#111"}"/>`);
      parts.push(extGroup([
        ext(bx, by, bx, by - DIM_ARROW - 5), ext(bx + bw, by, bx + bw, by - DIM_ARROW - 5),
        ext(bx + bw, by, bx + bw + DIM_ARROW + 5, by),
        ext(bx + bw, by + bh, bx + bw + DIM_ARROW + 5, by + bh)]));
      parts.push(hDim(bx, bx + bw, by - DIM_ARROW, bodyL + " mm"));
      parts.push(vDim(by, by + bh, bx + bw + DIM_ARROW, bodyW + " mm"));
      return parts.join("\n");
    }
    const isDIP = /^DIP/i.test(label), isQFN = pkg.sides === 4;
    const shoulderW = isDIP ? Math.min(pitch * .72, 1.55) * S : 0;
    const shoulderLen = isDIP ? stub * .55 : 0;
    const topN = pkg.lr ? pkg.lr[1] : per, botN = pkg.lr ? pkg.lr[0] : per; // more pins at bottom
    const posT = pkg.leadPos?.[1], posB = pkg.leadPos?.[0];
    const maxPos = Math.max(...(posT||[topN-1]), ...(posB||[botN-1]));
    const grid0 = bx + bw/2 - maxPos*pitch*S/2;
    const leadXt = k => grid0 + (posT ? posT[k] : k)*pitch*S;
    const leadXb = k => grid0 + (posB ? posB[k] : botN === 1 && topN > 1 ? .5 : k)*pitch*S;
    // One-sided protrusion + tab side, mirroring footprintBox
    // exactly (one geometry source) — see there. The tab side's
    // single pin IS the tab: no stub rect in the lead loop below;
    // the body drawing renders the tab + its hole instead.
    const tabSide = pkg.tabW && pkg.tabL && pkg.sides !== 4 && !isDIP
      ? (topN === 1 ? "top" : botN === 1 ? "bottom" : null) : null;
    const tabPx = tabSide ? pkg.tabL * S : 0;
    // SMD tab (tabW + tabSide declared, no tabL — TO-252 / TO-263
    // plates): the chart draws the plate CENTRED on the tab edge
    // (tabSmdDraw in renderSVG), and the footprint mirrors it —
    // one geometry source. Without this the plate fell into the
    // lead loop below as a wide stub seated on leadPos's top
    // slot: centred only by luck on the 3-lead entries (slot 1
    // of 0..2), one pitch off centre on the 5-lead entries
    // (TO-252-5 / TO-263-5, slot 1 of 0..4 — measured offset
    // exactly one pitch, 1.27 mm on TO-252-5). SOT-223 declares
    // no tabSide: its numbered wide-stub pin keeps the old path.
    const tabSmdSide = !tabSide && pkg.tabSide && pkg.tabW && !pkg.tabL &&
        pkg.sides !== 4 && !isDIP
      ? (topN === 1 ? "top" : botN === 1 ? "bottom" : null) : null;
    // The mounting hole as a TRUE CUTOUT (Mingjie, 2026-12-25:
    // "Yes, perfect"): tab outline and hole circle as ONE path
    // with fill-rule="evenodd", so nothing at all is painted
    // inside the hole and whatever is behind the drawing shows
    // through. (The fallback below paints a body-colour disc.)
    const tabHoleCut = tabSide && pkg.tabHole ? (() => {
      const tx = bx + (bw - pkg.tabW * S) / 2,
            ty = tabSide === "top" ? by : by + bh - tabPx,
            tw = pkg.tabW * S, r = pkg.tabHole * S / 2,
            cx = bx + bw / 2,
            cy = tabSide === "top" ? by + (pkg.tabHoleQ || pkg.tabL / 2) * S
                                   : by + bh - (pkg.tabHoleQ || pkg.tabL / 2) * S;
      return `<path d="M ${tx.toFixed(1)} ${ty.toFixed(1)} h ${tw.toFixed(1)} v ${tabPx.toFixed(1)} h ${(-tw).toFixed(1)} Z ` +
        `M ${(cx - r).toFixed(1)} ${cy.toFixed(1)} a ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0 a ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0" ` +
        `fill-rule="evenodd" fill="${pkg.tabPlastic ? (colors.pkg || "#111") : (colors.lead || 'url(#leadGrad)')}"/>`;
    })() : null;
    let stubT = stub, stubB = stub;
    const zeroT = topN === 0 || tabSide === "top",
          zeroB = botN === 0 || tabSide === "bottom";
    if (pkg.sides !== 4 && zeroT !== zeroB) {
      const full = Math.max(0, span - bodyW) * S;
      stubT = zeroT ? 0 : Math.max(full, 14);
      stubB = zeroB ? 0 : Math.max(full, 14);
    }
    // The SMD plate string: tabW wide, one stub long, centred on
    // the body edge — the chart's tabSmdDraw form. It rides the
    // lead loop's first emission (below), exactly where the loop
    // used to emit its wide stub, so the entries whose stub was
    // already centred (TO-252-3 / TO-263-3) stay byte-identical.
    const tabSmdRect = tabSmdSide
      ? `<rect x="${(bx + (bw - pkg.tabW * S) / 2).toFixed(1)}" y="${(tabSmdSide === "top" ? by - stubT : by + bh).toFixed(1)}" width="${(pkg.tabW * S).toFixed(1)}" height="${(tabSmdSide === "top" ? stubT : stubB).toFixed(1)}" fill="${colors.lead || 'url(#leadGrad)'}"/>` : "";
    for (let k = 0; k < (isQFN ? 0 : Math.max(topN, botN)); k++) {
      const tw = pkg.tabW && topN === 1 ? pkg.tabW : leadW;
      let s = (k === 0 && tabSmdRect ? tabSmdRect : "") +
              (k < topN && tabSide !== "top" && tabSmdSide !== "top" ? `<rect x="${(leadXt(k)-tw*S/2).toFixed(1)}" y="${(by-stubT).toFixed(1)}" width="${(tw*S).toFixed(1)}" height="${stubT.toFixed(1)}" fill="${colors.lead || 'url(#leadGrad)'}"/>` : "") +
              (k < botN && tabSide !== "bottom" && tabSmdSide !== "bottom" ? `<rect x="${(leadXb(k)-leadW*S/2).toFixed(1)}" y="${(by+bh).toFixed(1)}" width="${(leadW*S).toFixed(1)}" height="${stubB.toFixed(1)}" fill="${colors.lead || 'url(#leadGrad)'}"/>` : "");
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
        ? (() => { const nr = dipNotchRMm(_bw) * S, cy = by + bh/2;
            return `<path d="M ${bx} ${by} H ${bx+bw} V ${by+bh} H ${bx} V ${cy+nr} A ${nr} ${nr} 0 0 0 ${bx} ${cy-nr} Z" fill="${colors.pkg || "#111"}"/>`; })()
        : tabSide
          ? `<rect x="${bx}" y="${(tabSide === "top" ? by + tabPx : by).toFixed(1)}" width="${bw.toFixed(1)}" height="${(bh - tabPx).toFixed(1)}" fill="${colors.pkg || "#111"}"/>` +
            (tabHoleCut || `<rect x="${(bx + (bw - pkg.tabW * S) / 2).toFixed(1)}" y="${(tabSide === "top" ? by : by + bh - tabPx).toFixed(1)}" width="${(pkg.tabW * S).toFixed(1)}" height="${tabPx.toFixed(1)}" fill="${pkg.tabPlastic ? (colors.pkg || "#111") : (colors.lead || 'url(#leadGrad)')}"/>`)
          : `<rect x="${bx}" y="${by}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="${colors.pkg || "#111"}"/>`) +
      // Pin-1 dot: the shared rule (pin1DotDiaMm above) — every
      // package incl. DIP, at pin 1's corner (footprint bottom-left),
      // drawn as the shaded dimple. Same physical dot as the chart's.
      (() => { const dr = pin1DotDiaMm(Math.min(_bw, _bl)) / 2 * S, off = PIN1_DOT_INSET * dr;
          return dimpleDot(bx + off, by + bh - off, dr); })() +
      (() => { // package name marking scales with the body: fill most of
        // the width, capped so short names on square bodies stay tasteful
        // and flat bodies (DIP-24N) keep clear of the edges. Was fixed 30,
        // unreadable on MSOP-10 (520x520 body, 7-char label -> now 84).
        const fs = Math.min(84, (bw-48)/Math.max(1,label.length)/.58, bh*.32);
        // The marking centres on the BODY rect drawn above (the
        // black rect), not on the outline box: for a tab package
        // the box includes the tab strip, so box-centring sat the
        // name half a tab above the body's centre (Mingjie
        // 2026-12-25: "Move the marking to the red cross" — the
        // body centre the footprint placement itself uses). The
        // body rect equals the outline box for every non-tab
        // package, so only tab packages' markings move.
        const bdY = tabSide === "top" ? by + tabPx : by,
              bdH = tabSide ? bh - tabPx : bh;
        return `<text x="${bx+bw/2}" y="${(bdY+bdH/2+fs*.36).toFixed(0)}" text-anchor="middle" font-family="${FONT}" font-size="${fs.toFixed(0)}" fill="${colors.silk || "#fff"}">${esc(label)}</text>`; })());
    if (tabSide && pkg.tabHole && !tabHoleCut) // fallback: a
      // body-colour disc, kept for any tab side the cutout path
      // above does not cover.
      parts.push(`<circle cx="${(bx + bw / 2).toFixed(1)}" cy="${(tabSide === "top" ? by + (pkg.tabHoleQ || pkg.tabL / 2) * S : by + bh - (pkg.tabHoleQ || pkg.tabL / 2) * S).toFixed(1)}" r="${(pkg.tabHole * S / 2).toFixed(1)}" fill="${colors.pkg || "#111"}"/>`);
    // extension lines (shared ext/extGroup above): exactly where
    // each dimension starts and ends
    // Pitch / lead-width dimensions anchor on the actual bottom leads,
    // so asymmetric packages (SOT-23-3: leads 2 pitches apart) measure
    // the real same-side spacing, not the underlying grid pitch.
    const botPos = k => posB ? posB[k] : k;
    const pitchX0 = leadXb(0), pitchX1 = pitchX0 + pitch * S;
    const pitchVal = pitch;
    const dimY = by + bh + stubB + DIM_ARROW + 5, lastX = leadXb(botN - 1);
    const sideLead = pkg.sides === 4 && !sameSpan ? stub : 0;
    parts.push(`<g stroke="${dim}" stroke-width="1.4">` +
      ext(bx, by-stubT, bx, by-stubT-DIM_ARROW-5) + ext(bx+bw, by-stubT, bx+bw, by-stubT-DIM_ARROW-5) + // length
      ext(bx+bw+sideLead, by, bx+bw+sideLead+DIM_ARROW+5, by) + ext(bx+bw+sideLead, by+bh, bx+bw+sideLead+DIM_ARROW+5, by+bh) + // body width
      (sameSpan ? "" : ext(bx-sideLead-DIM_ARROW-5, by-stubT, bx-sideLead, by-stubT) +
      ext(bx-sideLead-DIM_ARROW-5, by+bh+stubB, bx-sideLead, by+bh+stubB)) +                          // span
      (botN > 1 ? ext(pitchX0, by+bh+stubB, pitchX0, dimY) +
                 ext(pitchX1, by+bh+stubB, pitchX1, dimY) : "") +                                   // pitch
      ext(lastX-leadW*S/2, by+bh+stubB, lastX-leadW*S/2, dimY) +
      ext(lastX+leadW*S/2, by+bh+stubB, lastX+leadW*S/2, dimY) +                                     // lead width
      `</g>`);
    parts.push(hDim(bx, bx+bw, by-stubT-DIM_ARROW, bodyL + " mm"));           // length
    // pitch on the first pair of bottom leads, lead width on the last one
    const last = lastX, dimLineY = by + bh + stubB + DIM_ARROW;
    const pitchCx = botN > 1 ? (pitchX0 + pitchX1) / 2 : 0;
    const collide = botN > 1 && Math.abs(last - pitchCx) < 120;
    const pitchLabel = pitchVal.toFixed(2).replace(/0$/, "") + " mm";
    // clamp pitch/lead labels inside the box instead of overflowing it
    const labelLo = DIM_PAD, labelHi = bx + bw + sideLead + DIM_ARROW + DIM_TEXT + DIM_FS / 2;
    const leadLabel = leadW + " mm";
    // Candidate centres of the historic placements, in centre space
    // (collide mode anchors end/start at the dimension edges; the
    // centre follows from the estimated ink width).
    const wpL = dimTextW(pitchLabel), wlL = dimTextW(leadLabel);
    const pitchC0 = botN > 1 ? (collide
      ? Math.max(pitchX1 - 6, labelLo + wpL) - wpL / 2
      : Math.max(pitchCx, labelLo + wpL / 2)) : null;
    const leadC0 = collide
      ? Math.min(last + leadW*S/2 + 6, labelHi - wlL) + wlL / 2
      : Math.min(last, labelHi - wlL / 2);
    // Side labels (body width right, span left) slide along their
    // axis to clear the bottom row, or stand as its obstacles.
    const sideNeedG = DIM_ARROW + DIM_TEXT + DIM_FS / 2;
    const botBandTop = dimLineY + DIM_TEXT - inkHalf;
    const topBandBot = by - stubT - DIM_ARROW - DIM_TEXT + inkHalf;
    const lenInk = [bx + bw/2 - dimTextW(bodyL + " mm")/2, bx + bw/2 + dimTextW(bodyL + " mm")/2];
    const botInk = botN > 1 ? [[pitchC0 - wpL/2, pitchC0 + wpL/2], [leadC0 - wlL/2, leadC0 + wlL/2]]
                            : [[leadC0 - wlL/2, leadC0 + wlL/2]];
    const boxTopG = by - stubT - DIM_PAD - sideNeedG, boxBotG = by + bh + stubB + DIM_PAD + sideNeedG;
    const wSlide = sideLabelSlide(bx + bw + sideLead + DIM_ARROW + DIM_TEXT, by + bh/2, bodyW + " mm",
      botBandTop, topBandBot, botInk, lenInk, boxTopG, boxBotG);
    const sSlide = !sameSpan ? sideLabelSlide(bx - sideLead - DIM_ARROW - DIM_TEXT, (2*by + bh + stubB - stubT)/2, span + " mm",
      botBandTop, topBandBot, botInk, lenInk, boxTopG, boxBotG) : { dy: 0, obstacle: null };
    const solved = solveBottomRow(
      botN > 1 ? [{ c: pitchC0, w: wpL }, { c: leadC0, w: wlL }] : [{ c: leadC0, w: wlL }],
      [sSlide.obstacle, wSlide.obstacle], labelLo, labelHi);
    parts.push(vDim(by, by+bh, bx+bw+sideLead+DIM_ARROW, bodyW + " mm", false, wSlide.dy));             // body width
    if (!sameSpan) parts.push(vDim(by-stubT, by+bh+stubB, bx-sideLead-DIM_ARROW, span + " mm", true, sSlide.dy)); // incl. leads
    if (!solved) {
      if (botN > 1) parts.push(collide
        ? hDim(pitchX0, pitchX1, dimLineY, pitchLabel, true, "end",
               Math.max(pitchX1 - 6, labelLo + dimTextW(pitchLabel)))
        : hDim(pitchX0, pitchX1, dimLineY, pitchLabel, true, "middle",
               Math.max(pitchCx, labelLo + dimTextW(pitchLabel) / 2)));
      parts.push(collide
        ? hDim(last-leadW*S/2, last+leadW*S/2, dimLineY, leadLabel, true, "start",
               Math.min(last + leadW*S/2 + 6, labelHi - dimTextW(leadLabel)))
        : hDim(last-leadW*S/2, last+leadW*S/2, dimLineY, leadLabel, true, "middle",
               Math.min(last, labelHi - dimTextW(leadLabel) / 2)));
    } else if (botN > 1) {
      parts.push(hDim(pitchX0, pitchX1, dimLineY, pitchLabel, true, "middle", solved[0]));
      parts.push(hDim(last-leadW*S/2, last+leadW*S/2, dimLineY, leadLabel, true, "middle", solved[1]));
    } else {
      parts.push(hDim(last-leadW*S/2, last+leadW*S/2, dimLineY, leadLabel, true, "middle", solved[0]));
    }

  return parts.join("\n");
}
// Effective package object for chart/preview, incl. generated
// pin header/socket (HDR-1xN / HDR-2xN, pitch-cell symmetric).
export function pkgOf(state) {
  if (state.pkg === "Custom" && state.pkgCustom) {
    const c = state.pkgCustom, h = c.header;
    // Image type: bodyW/bodyL/pitch are the board's real dimensions
    // in mm. The chart scales them by ONE factor k (pt per mm) =
    // pair pitch / pitch, derived in renderSVG — the same k as the
    // pin rows, so the area is Width x k pt wide by Length x k pt
    // tall. No leads anywhere (footprint, dimensions, chart).
    if (c.type === "IMG")
      return { id: "IMG", img: true,
        pins: c.pins, header: null, sidePins: c.sidePins || undefined,
        sidePins4: c.sidePins4 || undefined,
        body: `${c.bodyW} × ${c.bodyL} mm`, span: `${c.bodyW} mm`,
        pitch: `${c.pitch} mm`, lead: `${c.lead} mm`,
        sides: 2, ep: undefined };
    return { id: h ? `HDR-${h.rows}x${h.positions}` : c.type || "SOIC",
      // The custom's type rides along (phase (a2)): the footprint
      // and preview key the PLCC J-lead stub off pkg.type, as they
      // do for the catalogue PLCC entry. No other branch reads it.
      type: c.type || "SOIC",
      pins: c.pins,
      // Tab pass-through (phase (a2)): a TO custom's canonical tab
      // fields reach the renderer with the catalogue's field names,
      // so the tab plate / hole / plastic constructions above and
      // in the footprint draw a custom TO exactly like TO-220-3.
      ...(c.type === "TO" && c.tabW && c.tabL ? {
        tabW: c.tabW, tabL: c.tabL,
        ...(c.tabHole ? { tabHole: c.tabHole } : {}),
        ...(c.tabHoleQ ? { tabHoleQ: c.tabHoleQ } : {}),
        tabSide: c.tabSide || "right",
        ...(c.tabPlastic ? { tabPlastic: true } : {}) } : {}),
      // 1-row header fixed side (design v3): state.sides holds the
      // single choice; ["left"] flips the column to the left band.
      header: h ? { ...h, flip1: h.rows === 1 &&
        state.sides?.length === 1 && state.sides[0] === "left" } : null,
      sidePins: c.sidePins || undefined,
      sidePins4: c.sidePins4 || undefined,
      body: `${c.bodyW} × ${c.bodyL} mm`, span: `${c.span} mm`,
      pitch: `${c.pitch} mm`, lead: `${c.lead} mm`,
      sides: ["QFN", "QFP", "PLCC"].includes(c.type) ? 4 : 2,
      ep: c.type === "QFN" ? "inherent"
        : ["SOIC", "QFP"].includes(c.type) || !c.type ? "varies" : undefined };
  }
  return pkgById(state.pkg);
}
// Header pin columns live in data.js (headerColumns) as part of the
// unified side model (chartSides) shared by renderer and editor.
// Editor grouping: the same sides the chart draws, for EVERY
// package — 2-sided, header, Image and perimeter (quad) parts
// alike; a quad part's pins group into the chart's left/right
// bands (quadSides in data.js), never a top/bottom section.
export function editorSides(state) {
  const pkg = pkgOf(state);
  const numbered = activePins(state).filter(p => p.n !== 0);
  return twoBandSides(pkg, numbered, state);
}
// Four-side grouping for the Pins editor: the same effective bands
// the chart draws (chartBands in data.js), or null when the part
// is on the two-band path — the editor then groups Left/Right via
// editorSides exactly as before.
export function editorBands(state) {
  const pkg = pkgOf(state);
  const numbered = activePins(state).filter(p => p.n !== 0);
  return chartBands(pkg, numbered, state);
}
// Display label for a pin's circle/stub: the pin's true number n.
// (Pin-number customization was removed 2026-12-24 — every pin
// prints its true number, even one a package leaves unnumbered;
// custom text rides in a badge block instead.)
const pinLabel = pin => String(pin.n);
const labelFs = (s, base) => s.length <= 1 ? base
  : s.length === 2 ? Math.round(base * .78) : Math.round(base * .55);
// Natural pixel size of an image (for aspect math): the stored
// iw/ih when present (set at upload, backfilled by the editor for
// older files); for SVG bytes the viewBox is the natural frame.
function imageDims(im) {
  if (im.iw > 0 && im.ih > 0) return [im.iw, im.ih];
  if (typeof im.data === "string" && im.data.startsWith("data:image/svg+xml")) {
    try {
      const svg = decodeURIComponent(im.data.slice(im.data.indexOf(",") + 1));
      const size = svgViewBoxSize(svg);
      if (size) return size;
    } catch {}
  }
  return null;
}
// Draw the state's image into the area (x, y, w, h). No bytes = no
// image at all (there is no missing placeholder/error state).
// Fit modes: "fit" = ratio kept, scale/offsets ignored; "stretch" =
// fill the area on both axes; "custom" = the area scaled by
// im.scale (X) / im.scaleY (Y) around its centre and moved by the
// offsets, image filling that box exactly (par "none": the two
// scales are independent, so Custom can reproduce a Stretch or a
// Fit geometry exactly — see the Custom-entry note in app.js).
// FILL BOX (2026-12-23, LQFP Stretch bug): the optional `fill`
// argument is the BODY box the fill modes (Stretch/Custom) fill —
// for a 4-sided (QFN/QFP) package the body is the diamond whose
// bounding square is pkgW x pkgW centred on the body centre, NOT
// the pin-band box (x, y, w, h): the band box is taller than the
// body whenever the side row count makes it so (LQFP-32: band
// 760 x 1328 vs body square 760 x 760), so Stretch filled the band
// box and at Rotate 45 its corners landed ~738 units past the body
// corners, the artwork spilling over the pin bands. Fit keeps the
// band box as its reference (settled by the 45-degree Fit fix,
// unchanged); the fill modes and Fit share the same centre, so
// entering Custom from Stretch (scale = scaleY = 1, Move 0) is
// still an exact no-jump. Without `fill`, the fill modes use the
// passed box, which IS the body box for every other call site
// (2-sided bodies, headers, the Image area).
// ROTATION (2026-12-23, 45° bug): the transform rotates the drawn
// box about its own centre, in the image's LOCAL frame — scaling
// first, rotation second. That is exactly right for Stretch and
// Custom (their box IS the filled area, so a rotated Stretch fills
// the area in its local frame just like 0°). It was wrong for Fit:
// the fitted content was sized from the UNROTATED box, so at a
// diagonal angle its rotated bounding box (cw·|cosθ| + ch·|sinθ|)
// overflowed the area on both axes (the Arduino photo at 45°
// spilled past the board area and its edges no longer corresponded
// to the area the leader lines land on). Fit now shrinks the
// content by the exact factor that makes its ROTATED bounding box
// fit the target box (k = min(w/bw, h/bh), capped at 1 so nothing
// ever grows), about the box centre. Cardinal angles (0/90/180/270)
// keep the legacy geometry byte-for-byte: no factor is applied.
// "fit" differs by target: on an IC body (area = false) it is
// contain into the box. In the IMAGE package area (area = true) it
// is HEIGHT-DRIVEN: the displayed height is the area height
// exactly, width follows the image aspect, centred horizontally.
// Rows measure vertical pitch, so this is the only fit that makes
// the displayed image pitch equal the row pitch by construction —
// the area height is Length x k with k = row pitch / pitch mm, so
// an image whose frame is the board outline (height = Length)
// lands its sockets on the rows. Contain would let the WIDTH set
// the vertical scale whenever the image aspect differs from the
// area aspect, silently compressing the pitch (the Arduino photo
// needed fake 77.5 x 55.2 mm dims under contain, 2026-12-23).
// Without known dims the area fit falls back to contain.
// Offsets are MATH coordinates: +X right, +Y UP — SVG y is down,
// so Y terms subtract here.
// The ONE placement every image paint reads: the element box
// (ex, ey, ew, eh) and preserveAspectRatio an imageEl call paints
// for a target box. Split out of imageEl so the layout can ask
// where a photo will land without painting it (the turned-photo
// footer extent in renderSVG) — one source, never re-derived.
function imagePlacement(im, x, y, w, h, area = false, fill = null) {
  const [fx, fy, fw, fh] = fill || [x, y, w, h]; // body box (above)
  let ex = x, ey = y, ew = w, eh = h, par = "xMidYMid meet";
  if (im.fit === "stretch") { ex = fx; ey = fy; ew = fw; eh = fh; par = "none"; }
  else if (im.fit === "custom") {
    const cx = fx + fw / 2 + (im.offsetX || 0) * fw + (im.ptX || 0),
          cy = fy + fh / 2 - (im.offsetY || 0) * fh - (im.ptY || 0);
    ew = fw * (im.scale || 1); eh = fh * (im.scaleY ?? im.scale ?? 1);
    ex = cx - ew / 2; ey = cy - eh / 2; par = "none";
  }
  else if (area && im.fit !== "stretch") {
    const dims = imageDims(im);
    if (dims) { // height-driven: box ratio == image ratio, so
      // "none" stretches nothing; height is the area height exactly
      eh = h; ew = h * dims[0] / dims[1];
      ex = x + (w - ew) / 2; ey = y; par = "none";
    }
  }
  const rot = ((im.rotate || 0) % 360 + 360) % 360;
  if (rot === 90 || rot === 270) {
    // Cardinal Fit/Stretch/Custom (verification fix, 2026-12-24):
    // a quarter-turned image is fitted as the TURNED content, never
    // as the unrotated box merely turned — the legacy path sized
    // the content from the unrotated box and rotated the element,
    // so at 90/270 the content's bounding box transposed and it
    // overflowed (or underfilled) its area. The element box below
    // is the transpose, about the same centre, of the box the
    // turned content must DISPLAY in, so the existing rotate
    // transform lands it exactly there:
    // - area Fit with known dims: the displayed box is the contain
    //   of the turned image (dims swapped) in the target; the
    //   element is its transpose, ratio-exact, so "none" is right.
    // - every other mode: the displayed box is the unrotated
    //   placement itself (contain target / fill box / the Custom
    //   placement the user solved), so the element is that box
    //   transposed about its own centre and the photo turns
    //   inside the same region it occupied unrotated.
    const fitMode = im.fit === "stretch" ? "stretch"
      : im.fit === "custom" ? "custom" : "fit";
    const dims = fitMode === "fit" && area ? imageDims(im) : null;
    if (dims) {
      const s = Math.min(w / dims[1], h / dims[0]);
      const dw = dims[1] * s, dh = dims[0] * s;
      ex = x + (w - dh) / 2; ey = y + (h - dw) / 2; ew = dh; eh = dw;
      par = "none";
    } else {
      const ccx = ex + ew / 2, ccy = ey + eh / 2;
      ex = ccx - eh / 2; ey = ccy - ew / 2;
      const t = ew; ew = eh; eh = t;
    }
  }
  if (im.fit === "fit") {
    // Diagonal Fit: shrink about the box centre by the exact
    // rotated-bounding-box factor (see the note above). Content
    // size first: the element box for Stretch/Custom IS the
    // content; for Fit it is the contain / height-driven result.
    if (rot % 90 !== 0) {
      const dims = imageDims(im);
      let cw = ew, ch = eh;
      if (dims && !area) { // IC contain inside the element box
        const s = Math.min(ew / dims[0], eh / dims[1]);
        cw = dims[0] * s; ch = dims[1] * s;
      } // area Fit: the box ratio IS the image ratio (or, without
      // dims, the contain fallback — content inside the box, and
      // the box bound is the safe one)
      const r = rot * Math.PI / 180,
            c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r)),
            bw = cw * c + ch * s, bh = cw * s + ch * c,
            k = Math.min(1, w / bw, h / bh);
      if (k < 1) {
        const ccx = ex + ew / 2, ccy = ey + eh / 2;
        ew *= k; eh *= k; ex = ccx - ew / 2; ey = ccy - eh / 2;
      }
    }
  }
  return { ex, ey, ew, eh, par };
}
function imageEl(im, x, y, w, h, area = false, fill = null) {
  const source = im.data || im.src || "";
  if (!source) return "";
  const { ex, ey, ew, eh, par } = imagePlacement(im, x, y, w, h, area, fill);
  const cx = ex + ew / 2, cy = ey + eh / 2;
  const flip = (im.flipX || im.flip ? ` translate(${(2 * cx).toFixed(1)} 0) scale(-1 1)` : "") +
               (im.flipY ? ` translate(0 ${(2 * cy).toFixed(1)}) scale(1 -1)` : "");
  return `<image data-ic-image="${im.mode}" href="${esc(source)}" x="${ex.toFixed(1)}" y="${ey.toFixed(1)}" width="${ew.toFixed(1)}" height="${eh.toFixed(1)}" preserveAspectRatio="${par}" opacity="${im.opacity ?? 1}" transform="rotate(${im.rotate || 0} ${cx.toFixed(1)} ${cy.toFixed(1)})${flip}"/>`;
}
// The part's photo inside a footprint box (panel preview + chart
// footer) — ONE SHARED IMAGE TRANSFORM (2026-12-23, Mingjie's
// Arduino report). The footprint frame is the chart area turned on
// its side: Length runs HORIZONTALLY in the footprint (the box is
// bodyL x S wide, bodyW x S tall) while the chart area is bodyW
// wide x bodyL tall. Feeding the footprint box straight into
// imageEl's area semantics — as the panel preview originally did —
// fitted the photo by its native aspect into the transposed frame,
// so the preview showed the board rotated 90° from the chart.
// The fix ROTATES THE IMAGE, never re-measures: Length/Width stay
// the board's physical truth (every pin position derives from
// them); the photo is presentation. The photo is placed by the
// very same imageEl area call the chart makes, into the transposed
// box (bh wide x bw tall about the same centre), and the group is
// rotated -90° about the body centre — the footprint's own
// convention (DIP notch: chart top -> footprint left; pin-1 dot:
// chart top-left -> footprint bottom-left). Fit/Stretch/Custom,
// offsets, flips and overlay rotation all ride inside imageEl, so
// the three surfaces (chart, panel preview, chart footer) can
// never disagree again. Clipped to the body rectangle so the
// dimension lines outside it stay visible.
function footprintPhoto(state, box, clipId) {
  if (!state.image?.data && !state.image?.src) return "";
  const cx = box.left + box.bw / 2, cy = box.top + box.bh / 2;
  return `<clipPath id="${clipId}"><rect x="${box.left.toFixed(1)}" y="${box.top.toFixed(1)}" width="${box.bw.toFixed(1)}" height="${box.bh.toFixed(1)}"/></clipPath>` +
    `<g clip-path="url(#${clipId})"><g transform="rotate(-90 ${cx.toFixed(1)} ${cy.toFixed(1)})">` +
    imageEl(state.image, cx - box.bh / 2, cy - box.bw / 2, box.bh, box.bw, true) +
    `</g></g>`;
}
// Quarter turns the FOOTPRINT drawing transposes by (rotation
// fix D4): the orientation's k for the square/flat families; a
// diamond step takes the transposition of its preceding square
// step, (k + 3) % 4 — the footprint is the axis-aligned physical
// view, so it follows the square pose 45° behind the diamond.
// Quad parts only; every other package's footprint never
// transposes.
const footTurnsOf = (pkg, state) => {
  if (pkg?.sides !== 4) return 0;
  const o = orientOf(pkg, state);
  return o.family === "diamond" ? (o.k + 3) % 4 : o.k;
};
export function renderPackagePreview(state) {
  const pkg = pkgOf(state);
  const per = Math.max(1, Math.ceil((pkg.pins || state.pins.length) / 2));
  const footTurns = footTurnsOf(pkg, state);
  const box = footprintBox(pkg, pkg.id || state.pkg, footTurns);
  // Image type: the preview shows the part's photo inside the
  // footprint box via footprintPhoto (the shared transform above).
  const photo = pkg.img ? footprintPhoto(state, box, "pkgPrevClip") : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box.width.toFixed(1)} ${box.height.toFixed(1)}" width="100%">` + GRAD +
    footprintGroup(pkg, pkg.id || state.pkg, per, box.left, box.top, box.S,
      { lead:leadFill(state), pkg:pkg.img ? imgFill(state) : pkgFill(state), silk:silkFill(state) }, footTurns) + photo + "</svg>";
}

// The result always lands inside a double-quoted SVG attribute, so
// it is esc()d as a whole (audit #1, 2026-12-24): a crafted family
// name carrying a double quote or angle bracket can no longer break
// out of font-family="…" into the SVG that is set via innerHTML and
// exported. canonicalizeState's FONT_NAME_RE whitelist is the first
// line of defence; this escape covers names that reach the renderer
// without canonicalizing. The single quotes fontFamily adds itself
// are encoded too — attribute entity decoding restores them before
// the CSS font parser sees the value, so legitimate names render
// exactly as before.
const fontFamily = name => esc(({ mono:"ui-monospace,Menlo,Consolas,monospace",
  condensed:FONT, sans:"system-ui,sans-serif", serif:"Georgia,serif" }
  [String(name||"").toLowerCase()] || `'${String(name).replace(/'/g,"")}',sans-serif`));
const fontOf = (st, key, def="Sans") => fontFamily(st?.style?.fonts?.[key] || def);
// Bold is the default for every text row; explicit false = regular 400.
// (Block text used to default to 600, so Bold 700 looked almost identical.)
const boldOf = (st, key) => (st?.style?.bold?.[key] ??
  (key === "title" || key === "block" || key === "spec")) ? "700" : "400";
// B/I per font row (Fonts segmented control): subtitle + marking
// normal by default, Title/Block/Spec bold; italic off (legacy
// Underline data is stripped on canonicalize).
const textAttrs = (st, key) =>
  `font-weight="${boldOf(st, key)}"` +
  (st?.style?.italic?.[key] ? ` font-style="italic"` : "");
let STATE = null;
let TS = 1, BFS = 36, BFONT = "ui-monospace,Menlo,Consolas,monospace"; // text scale, one control for every text size

const THEME_DEFS = `<defs>` +
  [0,1,2,3].map(i => `<pattern id="hcPat${i}" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(${i*45})"><rect width="12" height="12" fill="#fff"/><rect width="6" height="12" fill="#000"/></pattern>` +
    `<pattern id="bwPat${i}" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(${i*45})"><rect width="4" height="10" fill="#000"/></pattern>`).join("") +
  `<pattern id="thGrid" width="56" height="56" patternUnits="userSpaceOnUse"><path d="M56 0H0V56" fill="none" stroke="#ffffff" stroke-opacity=".16" stroke-width="1.5"/></pattern>` +
  `<pattern id="thHoles" width="42" height="42" patternUnits="userSpaceOnUse"><circle cx="21" cy="21" r="5" fill="#bdbdbd"/></pattern>` +
  `<pattern id="thScan" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="3" fill="#000" opacity=".35"/></pattern>` +
  `<radialGradient id="thVig" cx=".5" cy=".42" r=".85"><stop offset=".55" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient></defs>`;
function themeDecor(x, w, h, titleY, rowLines = [], rules = {}) {
  // Datasheet/Swiss header rules sit at the midpoint of the gap they
  // divide (header baseline -> first band top; content bottom ->
  // chart bottom), so they can never cross pinout or footer however
  // the user sets spacing. Reserve below guarantees a real gap.
  const t = THEME, R = (rx, ry, rw, rh, fill, extra="") =>
    `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="${fill}"${extra}/>`;
  const frame = (c, inset, sw=3, dash="") =>
    `<rect x="${x+inset}" y="${inset}" width="${w-inset*2}" height="${h-inset*2}" fill="none" stroke="${c}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
  switch (t.decor) {
    case "blueprint": return R(x,0,w,h,"url(#thGrid)") + frame("#ffffff",18,4) + frame("#ffffff",34,1.5);
    case "poster": return R(x,0,w,titleY+70,"#0a1226") + frame("#ffd54f",16,4);
    case "pcb": return frame("#ffffff",20,3) +
      `<text x="${x+44}" y="52" font-family="${MONO}" font-size="30" fill="#c8e6c9">U1</text>`;
    case "scanlines": case "neon": return R(x,0,w,h,"url(#thScan)");
    case "vignette": return R(x,0,w,h,"url(#thVig)");
    case "datasheet": return R(x,0,w,14,"#263238") +
      `<line data-rule="datasheet-top" x1="${x+40}" y1="${((titleY + rules.bandTop) / 2).toFixed(1)}" x2="${x+w-40}" y2="${((titleY + rules.bandTop) / 2).toFixed(1)}" stroke="#263238" stroke-width="3"/>` +
      `<line data-rule="datasheet-bottom" x1="${x+40}" y1="${((rules.contentBottom + h) / 2).toFixed(1)}" x2="${x+w-40}" y2="${((rules.contentBottom + h) / 2).toFixed(1)}" stroke="#90a4ae" stroke-width="2"/>`;
    case "schematic": return frame("#b71c1c",18,2.5) +
      `<text x="${x+w-44}" y="${h-40}" text-anchor="end" font-family="${MONO}" font-size="28" fill="#b71c1c">Rev A</text>`;
    case "swiss": return R(x+40,18,120,14,"#d32f2f") +
      `<line data-rule="swiss-top" x1="${x+40}" y1="${((titleY + rules.bandTop) / 2).toFixed(1)}" x2="${x+w-40}" y2="${((titleY + rules.bandTop) / 2).toFixed(1)}" stroke="#111" stroke-width="2"/>`;
    case "github": return frame(t.muted,14,2);
    case "scope": case "night": return R(x,0,w,h,"url(#thGrid)") + frame(t.muted,22,2.5);
    case "notebook": { let holes = "";
      for (const f of [0.12, 0.5, 0.88]) // exactly 3 holes
        holes += `<circle cx="${x+64}" cy="${Math.round(h*f)}" r="17" fill="#e0e0e0" stroke="#bdbdbd" stroke-width="2"/>`;
      // Ruled lines sit exactly on pin-band row bottoms (passed in),
      // so every band is one notebook row; a header rule at the first
      // band top, then lines continue below the pinout every 68.
      const ys = rowLines.length ? [...rowLines] : [150];
      for (let y = ys[ys.length - 1] + 68; y < h - 40; y += 68) ys.push(y);
      let lines = "";
      for (const y of ys)
        lines += `<line x1="${x+142}" y1="${y}" x2="${x+w-24}" y2="${y}" stroke="#90caf9" stroke-width="2"/>`;
      return lines + `<line x1="${x+124}" y1="0" x2="${x+124}" y2="${h}" stroke="#ef9a9a" stroke-width="3"/>` +
        `<line x1="${x+134}" y1="0" x2="${x+134}" y2="${h}" stroke="#ef9a9a" stroke-width="3"/>` + holes; }
    case "retro": return frame("#8d6e63",22,3,"14 8") +
      `<g transform="rotate(-8 ${x+w-260} 120)"><rect x="${x+w-430}" y="76" width="340" height="88" fill="none" stroke="#b71c1c" stroke-width="5"/><text x="${x+w-260}" y="136" text-anchor="middle" font-family="${MONO}" font-weight="700" font-size="44" fill="#b71c1c">ARCHIVE</text></g>`;
    case "brick": return R(x,0,w,26,t.dim);
    case "postit": return R(x,0,w,titleY+64,"#ffe082") +
      `<path d="M${x+w-190} ${h} L${x+w} ${h-190} L${x+w} ${h} Z" fill="#f9a825"/>` +
      `<path d="M${x+w-190} ${h} Q${x+w-60} ${h-60} ${x+w} ${h-190} L${x+w} ${h} Z" fill="#fffde7" opacity=".75"/>`;
    case "cork": return frame("#6d4c41",0,34);
    case "bread": return frame("#b26a2b",10,26) +
      [0.18,0.42,0.66,0.86].map(f => `<ellipse cx="${x+w*f}" cy="30" rx="17" ry="8" fill="#ffe0b2" transform="rotate(24 ${x+w*f} 30)"/>`).join("");
    case "breadboard": return R(x,0,w,h,"url(#thHoles)") +
      R(x+30,26,w*.32,10,"#c62828") + R(x+w*.68,26,w*.32-30,10,"#c62828") +
      R(x+30,48,w*.32,10,"#1565c0") + R(x+w*.68,48,w*.32-30,10,"#1565c0") +
      R(x+30,h-58,w-60,10,"#1565c0") + R(x+30,h-36,w-60,10,"#c62828") +
      `<text x="${x+44}" y="20" font-family="${MONO}" font-size="24" fill="#c62828">+</text><text x="${x+w-60}" y="20" font-family="${MONO}" font-size="24" fill="#1565c0">−</text>`;
    case "redacted": return frame("#616161",20,2.5); // seals overlay on top (below)
    default: return "";
  }
}

export function renderSVG(state, opts = {}) {
  TS = 1; STATE = state;
  THEME = themeByIndex(state.style?.chartTheme ?? 0);
  redactKeep = new Set();
  if (REDACT()) { // ~50% readable: alternate functions stay, the rest
    // are stripped (never covered) so nothing leaks into exported SVG.
    // GND always readable; legend set names stay readable.
    let i = 0;
    for (const pin of state.pins || []) for (const row of pin.rows || [])
      for (const b of row) if (b.label && !b.spacer) {
        if (b.label === "GND" || i % 2 === 0) redactKeep.add(b);
        i++;
      }
  }
  BFS = (state.style?.blockFs || 36) * TS;
  BFONT = fontFamily(state.style?.fonts?.block || "Mono");
  const view = opts.view || state.view || "full";
  const query = (opts.query || "").trim().toLowerCase();
  const pkg = pkgOf(state);
  const hdr = pkg.header || null;
  const img = state.image || null;
  // Orientation (design v3, orientOf in data.js): one step index
  // per part. Quad parts split by parity into the DIAMOND family
  // (odd steps: 45° drawing, sides forced { left, right }) and the
  // SQUARE family (even steps: axis-aligned body, side selection
  // live). ORIENT.k is the within-family quarter-turn count that
  // already rotated the pin assignment in data.js; the drawing
  // below rotates with it (pads, notch, pin-1 dot, marking,
  // footprint) so the part turns as a rigid body.
  const ORIENT = orientOf(pkg, state);
  // The package TAB as drawing, not a pin (Mingjie 2026-12-25:
  // "show it as a drawing instead of a lead — no PIN number is
  // fine"). A package declares its tab's physical edge in
  // pkg.tabSide (a part-frame side key, the frame sidePins names)
  // next to the tab geometry (tabW / tabL / tabHole / tabHoleQ).
  // The tab carries NO pin number and NO function — on a TO-220
  // the tab is wired to the centre pin, whose own row already
  // says so. tabEdge is that physical edge turned by the
  // orientation (rotateSideKeys — the same cycle rotateSides
  // applies to the pin bands), so the plate turns with the part.
  // Two constructions, told apart by the data, exactly as the
  // footprint tells them apart: a through-hole tab (tabL +
  // tabHole: the body gives up a tabL strip and the plate fills
  // it, hole a true cutout) and an SMD tab (tabW only: a plate
  // one stub long on the tab edge — the footprint's wide stub).
  // SOT-223 declares tabW but no tabSide: its numbered wide-stub
  // pin is a different, industry-numbered model and is untouched.
  const tabEdge = pkg.tabSide && pkg.sides !== 4
    ? [...rotateSideKeys(new Set([pkg.tabSide]), ORIENT.k)][0] : null;
  // A tabL plate draws with or without a hole: TO-251 / TO-262
  // carry a short hole-less lug (tabW + tabL, no tabHole) — the
  // plate and the body shrink are the tabL construction; only
  // the cutout is the hole's. (The footprint already splits it
  // this way: tabHoleCut || plain plate rect.)
  const tabPlateDraw = !!(tabEdge && pkg.tabW && pkg.tabL);
  const tabHoleDraw = !!(tabPlateDraw && pkg.tabHole);
  const tabSmdDraw = !!(tabEdge && pkg.tabW && !pkg.tabL);
  const quadDiamond = pkg.sides === 4 && ORIENT.family === "diamond";
  const quadSquare = pkg.sides === 4 && ORIENT.family === "square";
  // Image package type (pkgCustom.type "IMG"): the image mode is
  // implicit — an IMG part's image renders in its defined area
  // (board Width x Length in mm, scaled by the one mm factor k —
  // see imgK below; no leads anywhere, pin numbers layered over
  // the photo); any other package's image is an overlay clipped
  // inside the IC body.
  const isImg = state.pkg === "Custom" && state.pkgCustom?.type === "IMG";
  const isQFN = pkg.sides === 4 || ["QFN","QFP"].includes(pkg.id);
  // Pin numbers (Layout toggle): ONE switch for every package
  // type — shown or hidden, never a style choice. Shown: the
  // number's construction follows the EDGE's lead, via the same
  // branch signal drawPin already uses to draw stubs vs pads —
  // an edge with leads (the chart draws lead stubs there) gets
  // the number ON the lead; an edge without leads (QFN/DFN
  // perimeter fanout, headers, Image parts) gets the circle +
  // leader in the standard 76 slot (circle centre 38 from the
  // body edge, visible leader 14 — the slot the retired Plain
  // style used). Hidden: no glyphs anywhere, and the slot is
  // reclaimed for the function blocks (layout below is computed
  // from this switch, on the L/R path and the T/B path alike).
  const pinShown = state.pinNums !== "hidden";
  const active = activePins(state);
  let numbered = active.filter(p => p.n !== 0);
  // Package-seated pins (2026-12-25): a pin the PACKAGE seats via
  // its sidePins / sidePins4 lists but the part's own pin list does
  // not define still renders — numbered, with NO function (the
  // function is part data; nothing is invented for it).
  // Render-time only: the synthetic entries live in this local
  // list — canonical state, share links and JSON never see them,
  // and the editor's own side resolution is unaffected. When a
  // part file gains a real row for a seated pin, the same charts
  // pick up its function with no further change here. (The
  // TO-220 tab is NOT such a pin: it is package drawing, declared
  // via tabSide — see the tab plate step below.)
  {
    const seated = pkg.sidePins ? [...pkg.sidePins[0], ...pkg.sidePins[1]]
      : pkg.sidePins4 ? Object.values(pkg.sidePins4).flat() : [];
    const have = new Set(numbered.map(p => p.n));
    const missing = [...new Set(seated)].filter(n => n !== 0 && !have.has(n));
    if (missing.length)
      numbered = [...numbered, ...missing.map(n => ({ n, rows: [[]] }))];
  }
  // Keep Ratio (Layout toggle, Mingjie 2026-12-24): ON (the
  // default) draws the body at the package's TRUE L x W — the
  // one mm scale k = row pitch / pitch mm (gapK below) that the
  // footprint and the Image areas already use — for every part
  // the construction can be imposed on. OFF is the historic
  // stack-built body, byte-identical. The gate is the ONE
  // capability helper (ratioCapable in model.js): a part with a
  // pin stacking over multiple rows (the remapping class) or an
  // Image package (body = its photo area) always renders
  // stack-built, whatever the stored flag says — the same
  // verdict canonicalizeState coerces on load and the editor
  // shows as the toggle's disabled state. For a capable part
  // the pin anchors need no separate system: a pin's physical
  // slot advance (pitch x k per pin, gaps at rows x pitch + mm
  // x k) IS its stack advance (effGap converts at the same k),
  // and each side's field is centred on its body side exactly
  // as the stack is centred on the stack box — so anchors and
  // stack leads coincide, and the construction below changes
  // only the body extents and the perimeter pads' positions
  // along their edges (padMap's physical t).
  const useRatio = state.keepRatio !== false && ratioCapable(pkg, numbered);
  const half = Math.ceil(numbered.length / 2);
  // Unified side model: chartSides() resolves every package
  // (default split, sidePins SOT, header columns, quad perimeter)
  // to pins in chart order per side; the QFN diamond below only
  // inserts the Pin 0 centre row into those sequences.
  const _sides = twoBandSides(pkg, numbered, state);
  let left = _sides.left, right = _sides.right;
  // Physical pad assignment for perimeter packages: pin -> the
  // edge it sits on (of the ROTATED physical assignment) and its
  // position t along that edge's drawing walk (left: top->bottom,
  // bottom: left->right, right: bottom->top, top: right->left —
  // the walk the diamond vertices and the square corners share).
  // At the default orientation this reproduces the historic
  // number-derived pad formula exactly (verified in the tests);
  // at 135°/225°/315° and in the square family it is what turns
  // the pads with the part instead of leaving them behind.
  let padMap = null;
  if (pkg.sides === 4) {
    const P = ORIENT.k
      ? turnBands(pkg, physicalBands(pkg, numbered), ORIENT.k, state,
                  { zeroTrail: true })
      : physicalBands(pkg, numbered);
    padMap = new Map();
    // Keep Ratio: a pad's position along its edge is its
    // PHYSICAL slot — cumulative pitch advances (gaps at their
    // true size) over the edge's true length, the whole pin
    // field CENTRED on the body side (the evaluation's
    // construction) — instead of the proportional
    // (i + .5) / count. A field smaller than its edge floats
    // mid-edge; a larger one (the DIP cases, fill > 1) spills
    // symmetrically, its centres still on the body. The scale
    // is this render's own k, recomputed here from the style
    // because the geometry section below has not run yet:
    // pairPitchPt(chipH) / pitchMm, the renderer's gapK. The
    // edge length is the rotated rectangle's: the chart edge e
    // carries the physical edge (e + k) in the
    // [left, bottom, right, top] cycle, whose length is the
    // body's L (even physical edges) or W (odd) at the same k.
    const padDims = useRatio ? bodyDimsOf(pkg) : null;
    const padK = padDims
      ? gapKFor(Math.max(36, Math.min(80, state.style?.chipH || 50)),
          pitchMmOf(pkg)) : 0;
    const padPitch = padK ? lineHeightPt(
      Math.max(36, Math.min(80, state.style?.chipH || 50))) + 16 : 0;
    for (const edge of ["left", "bottom", "right", "top"]) {
      const list = P[edge];
      if (padDims) {
        const ei = { left: 0, bottom: 1, right: 2, top: 3 }[edge];
        const edgeLen = ((ei + ORIENT.k) % 2 === 0
          ? padDims[1] : padDims[0]) * padK;
        let total = 0;
        for (const p of list) {
          const g = effGap(pkg, p, padK);
          total += g.rows * padPitch + g.pt + padPitch;
        }
        let cum = (edgeLen - total) / 2;
        list.forEach(p => {
          const g = effGap(pkg, p, padK);
          cum += g.rows * padPitch + g.pt;
          const frac = edgeLen > 0
            ? (cum + padPitch / 2) / edgeLen : .5;
          padMap.set(p.n, { edge, t: edge === "left" || edge === "bottom"
            ? frac : 1 - frac });
          cum += padPitch;
        });
      } else
        list.forEach((p, i) => padMap.set(p.n, {
          edge, t: edge === "left" || edge === "bottom"
            ? (i + .5) / list.length : 1 - (i + .5) / list.length }));
    }
  }
  const padPoint = (pin, V) => {
    const e = padMap.get(pin.n);
    if (!e) return null;
    const ei = { left: 0, bottom: 1, right: 2, top: 3 }[e.edge];
    const a = V[ei], b = V[(ei + 1) % 4];
    return [a[0] + (b[0] - a[0]) * e.t, a[1] + (b[1] - a[1]) * e.t];
  };
  // Four-side path (2026-12-23 design v2): a side selection other
  // than { left, right } replaces the two-band assignment with the
  // effective bands (physical sides + fanout, chartBands in
  // data.js). bands4 === null is the two-band world every existing
  // part lives in — everything below then runs exactly as before,
  // byte-identically.
  const bands4 = chartBands(pkg, numbered, state);
  if (bands4) { left = bands4.left; right = bands4.right; }
  // Pin 0 (exposed pad): the single merged EP option (state.ep) decides.
  // On with no Pin 0 data synthesizes GND (editor also creates the row);
  // off hides Pin 0 but keeps its data. Name is 0 / GND, never *.
  const gndPin = active.find(p => p.n === 0) ||
    (state.ep && pkg.ep ? { n: 0, rows: [[{ label: "GND", cat: "Ground" }]] } : null);
  const showGndPad = !!state.ep && !!gndPin;
  // 4-sided QFN keeps its existing centre row. Every other package:
  // Pin 0 is a bottom centre row below the last pin pair (drawn below),
  // narrow band, solid connector (no lead; dashed is remapping only),
  // circled 0 on the line. In four-side mode the QFN centre row
  // gives way to that same bottom centre row (anchored below the
  // bottom band — see the bands4 geometry block below).
  // Bottom-band rule (Mingjie 2026-12-24): when the bottom band
  // carries pins, chartBands has already seated Pin 0 in it as
  // the band's first entry, and the band draws it like every
  // other bottom pin — the fallback group below is suppressed.
  // The fallback (centre row / centred band) runs only when the
  // bottom band is empty.
  // Phase 0 prototype: Pin 0 turns with its physical side, so
  // the in-band test looks at every band, not only the chart's
  // bottom (at the classic pose the two are the same band).
  const epInBand = !!(bands4 && showGndPad && bands4.ep &&
    bands4.bottom.length);
  // TWO EP behaviours only (Mingjie 2026-12-24 12:28, prototype):
  // (1) no bottom pins -> the fallback centred band on the
  // bottom (gndBottom below) — INCLUDING a 4-side part at a
  // diamond step, which has no bottom band; (2) bottom pins ->
  // the EP overlay at the head of the bottom band (layoutBand).
  // The diamond centre row is retired: a diamond's Pin 0 no
  // longer slots into the left sequence (it sat on the left and
  // shifted every left pin below it by one pitch).
  const gndBottom = showGndPad && !epInBand ? gndPin : null;
  // Image Replace mode no longer reorders pins: sides and order come
  // from the package alone; the photo is aligned to the rows with
  // gaps + Scale/Offset only (no anchors, no leader lines).
  const rows = Math.max(left.length, right.length);
  const linesOf = p => pinLines(p, view);
  // ---- single geometry source ----
  // Spacing semantics (Layout fields = visual gaps between named edges):
  // top border->title cap, bottom footer/band bottom->border, side
  // margin border->pin band (mirrored), titleGap title baseline->first
  // chip top, footerGap band bottom->footer top, legendSpecGap legend
  // chip bottom->spec cap top.
  const SP = { ...DEFAULT_SPACING, ...(state.style?.spacing || {}) };
  // Midpoint-rule reserve: Datasheet/Swiss rules need a real gap to
  // sit in. Effective titleGap (and Datasheet bottom) floor at the
  // 50 default in those themes only; the stored/Layout value is
  // untouched, other themes honour 0 exactly.
  if (THEME.decor === "datasheet" || THEME.decor === "swiss")
    SP.titleGap = Math.max(50, SP.titleGap);
  if (THEME.decor === "datasheet")
    SP.bottom = Math.max(50, SP.bottom);
  const sideMargin = SP.side;
  SETS = state.sets?.length ? state.sets : DEFAULT_SETS;
  CHIP_W = Math.max(60, Math.min(260, state.style?.chipW || 150));
  CHIP_H = Math.max(36, Math.min(80, state.style?.chipH || 50));
  LINE_H = lineHeightPt(CHIP_H);               // rows never overlap tall blocks
  BADGE_R = Math.min(27, CHIP_H / 2);          // badges never exceed block height
  const titleFs = Math.round(Math.min(state.style?.titleFs || 100, 1500 / Math.max(1, String(state.part).length) / .52) * TS);
  // Chart subtitle (e.g. CH552 / Advanced 8051 MCU): Sans 42 regular
  // muted by default, subtitle->pinout is titleGap (50). Empty (or
  // Redacted: withheld like spec, stripped from export) takes exactly
  // zero extra height. subtitleGap is title INK BOTTOM -> subtitle
  // cap (0 = touching the lowest ink): when the title has descender
  // glyphs, a 0.22em allowance is added before the gap. Georgia
  // (Datasheet/Retro theme font, Serif preset) uses old-style
  // figures, so digits 3 4 5 7 9 descend ~18 units at 100pt and
  // overlapped the subtitle at gap 12 (user screenshot 2026-12-22,
  // prototype subtitle-descender-gap B). No descender -> unchanged.
  const subtitle = REDACT() ? "" : String(state.subtitle || "").trim();
  const subtitleFs = subtitle ? Math.round(Math.min(state.style?.subtitleFs || 42,
    1500 / Math.max(1, subtitle.length) / .52) * TS) : 0;
  const serifTitle = THEME.title.font
    ? THEME.title.font === "serif"
    : /serif|georgia|times|palatino/i.test(state.style?.fonts?.title || "");
  const titleDescends = /[gjpqy\/()[\]{}]/.test(String(state.part || "")) ||
    (serifTitle && /[QJ34579]/.test(String(state.part || "")));
  const subtitleExtra = subtitle
    ? (titleDescends ? titleFs * 0.22 : 0) + SP.subtitleGap + subtitleFs * 0.72
    : 0;
  const specLines = state.style?.showSpec === false ? [] : REDACT() ? ["SPECIFICATION WITHHELD PENDING CLEARANCE"] : String(state.spec || "").split("\n").filter(s => s.trim());
  const specFs = Math.round(Math.min(state.style?.specFs || 36, 1500 / Math.max(1, ...specLines.map(s=>s.length), 1) / .30) * TS);
  const specLineH = Math.max(52, Math.ceil(specFs * 1.35));
  // Spec width factor 0.60 (verification fix, 2026-12-24): 0.52
  // underestimated the Sans spec font — worst measured string is
  // 0.525 in Chromium's system-ui and macOS SF Pro runs wider — so
  // a spec-sized canvas clipped the line at both edges (Mingjie's
  // STM32 chart). 0.60 matches the codebase's other Sans estimates
  // (dimTextW, comment text) and covers the measured range.
  const specTotalW = Math.max(0, ...specLines.map(s => s.length)) * specFs * 0.60;
  const leadIdxOf = p => Math.max(0, linesOf(p).findIndex(l => l.badges.length));
  const chipInset = 8 + (LINE_H - CHIP_H) / 2; // pin top -> first chip top
  // ONE side geometry for EVERY package family (2026-12-23, Item C
  // gap unification): each side is an independent vertical stack.
  // A pin's top on its side = the stack start + the heights of the
  // pins above it ON THAT SIDE ONLY + the cumulative gap offset
  // before it (rows x pair pitch + mm x gapK, where gapK = pair
  // pitch / pitch in mm — the gap fine offset is a physical
  // millimetre value, converted at the part's own scale). A pin's
  // height is its OWN line count: (LINE_H + 16) + (lines - 1) x
  // LINE_H. The effective gap before a pin is the package built-in
  // gap (pkgGap, e.g. SOT-23-3's middle pin) plus the user's
  // pin.gap — same mechanism, no per-package behaviour. Header
  // columns and the QFN/QFP diamond's left/right sequences are
  // sides of this same model (chartSides/headerColumns in data.js,
  // the quad sequences above): header pins, bands, leaders, body
  // cells and quad fanout all take the per-side geometry below, so
  // a gap renders exactly the same on any package type.
  //
  // This replaces the old shared pair grid, which was wrong in
  // both directions. (1) The quad path opted out of gaps entirely
  // (the old gap-mode flag excluded it): a gap after pin 3 on a
  // TQFP-32 changed
  // nothing on the chart. (2) The pair grid sized each row by the
  // MAX line count of the two pins sharing the row index, so a
  // 1-line pin inherited the opposite side's wrapped second line
  // as an empty phantom band below it (TSSOP-20 CH32V003F4P6:
  // phantom bands under pins 7 and 9, whose opposite pins 14 and
  // 12 have 2 lines, with no gaps defined anywhere). Per-side
  // stacks remove both: heights and gaps are strictly per side.
  // A null slot (the quad EP placeholder, a 1-row header's empty
  // column) advances its side by one plain pitch and takes no gap.
  // pt per mm for gap fine offsets: the pair pitch spans exactly
  // one pitch (mm) of the part, for every package type (2-sided,
  // perimeter and header parts alike).
  const gapK = gapKFor(CHIP_H, pitchMmOf(pkg));
  // How far the tab DRAWING reaches past the body edge on its
  // side: a through-hole plate fills the strip the body gave up
  // (tabL at the chart's mm scale — the silhouette edge is the
  // unshrunk body edge); an SMD plate stands one stub (76, the
  // shown stubW) proud of the body. The crop and the ink
  // estimate below measure the silhouette, plate included.
  const tabReach = tabPlateDraw ? pkg.tabL * gapK : tabSmdDraw ? 76 : 0;
  const sideTop = { L: [], R: [] }, sideLead = { L: [], R: [] };
  let gridTop = SP.top + titleFs * 0.72 + subtitleExtra + SP.titleGap - chipInset;
  let bodyBottom = gridTop;
  for (const [side, arr] of [["L", left], ["R", right]]) {
    let y = gridTop, pinBot = gridTop;
    const epIdx = [];
    for (let i = 0; i < rows; i++) {
      const p = arr[i];
      // Phase 0 prototype: a turned Pin 0 (flagged __ep by
      // chartBands) is an OVERLAY in this stack too — it consumes
      // no slot (no gap advance, no height, no pinBot), exactly
      // as in layoutBand's T/B overlay; its position is filled in
      // after the loop from its numbered neighbours.
      if (p?.__ep) { epIdx.push(i); sideTop[side].push(y); sideLead[side].push(y); continue; }
      if (p) { const g = effGap(pkg, p, gapK);
        y += g.rows * (LINE_H + 16) + g.pt; }
      sideTop[side].push(y);
      sideLead[side].push(y + 8 + (p ? leadIdxOf(p) : 0) * LINE_H + LINE_H / 2);
      y += (LINE_H + 16) + (p ? linesOf(p).length - 1 : 0) * LINE_H;
      if (p) pinBot = y;
    }
    for (const i of epIdx) {
      const p = arr[i], epH = (LINE_H + 16) + (linesOf(p).length - 1) * LINE_H;
      let top = null;
      for (let j = i + 1; j < rows && top === null; j++)
        if (arr[j] && !arr[j].__ep) top = sideTop[side][j] - epH;
      for (let j = i - 1; j >= 0 && top === null; j--)
        if (arr[j] && !arr[j].__ep)
          top = sideTop[side][j] + (LINE_H + 16) + (linesOf(arr[j]).length - 1) * LINE_H;
      if (top === null) top = gridTop;
      sideTop[side][i] = top;
      sideLead[side][i] = top + 8 + leadIdxOf(p) * LINE_H + LINE_H / 2;
    }
    // Trailing gap (state.gapEnd, per side): a gap BELOW the
    // side's last pin extends that side's bottom by its own
    // rows x pitch + mm x gapK — it belongs to the side, not to
    // a pin. The side's bottom is its OWN last pin's bottom (not
    // the stack cursor): a side shorter than the grid must not
    // overshoot into phantom rows. A turned band carries its own
    // transformed trailing term (turnBands' .trail — the physical
    // side's leading gap, moved to the end by the reversal);
    // unturned bands fall back to the physical gapEnd read.
    const t = arr.trail !== undefined ? arr.trail
      : state.gapEnd?.[side === "L" ? 0 : 1];
    const trail = t ? (t.rows || 0) * (LINE_H + 16) + (t.mm || 0) * gapK : 0;
    bodyBottom = Math.max(bodyBottom, pinBot + trail);
  }
  const qfnSd = isQFN ? Math.max(1, Math.round(pkg.pins / 4)) : 0;
  let W = isQFN ? Math.max(3600, 2400 + qfnSd * 280) : 2800; // widened below if content needs it
  let bandBottom = bodyBottom - 8, bandTop = gridTop + 8;
  // Pin 0 bottom row: a connector row (circled 0 centred in it,
  // solid line body bottom -> band top, never into the band),
  // then the GND band row. The connector row's height is NOT
  // this stack-derived value for long: the glyph unification
  // below (after all geometry) re-seats the band top at
  // bodyBot + 76 — one standard number slot — for every
  // non-diamond part. In Notebook these are ruled rows.
  let gndBandTop = gndBottom ? bandBottom + LINE_H : 0;
  let gndCy = gndBottom ? gndBandTop + LINE_H / 2 : 0;
  // The fallback GND band is always one plain band row now: the
  // vertical hanging strip that used to sit at the bottom band's
  // end is retired — with the bottom-band rule, a populated
  // bottom band carries Pin 0 itself (epInBand above), so the
  // fallback only ever draws below an EMPTY bottom band, where
  // it is the centred row it always was there.
  const gndBandH = LINE_H;
  // Image type: the pinout region extends to the AREA bottom
  // (bandTop + Length x k, same k as imgK below) — Length beyond
  // the pin span is empty board, and the footer sits below the
  // board like below any other package body.
  let pinoutBottom = Math.max(
    gndBottom ? gndBandTop + gndBandH : bandBottom,
    isImg ? bandTop + (ORIENT.k % 2 === 1 ? state.pkgCustom.bodyW : state.pkgCustom.bodyL) *
      (LINE_H + 16) / Math.max(state.pkgCustom.pitch || 2.54, 0.01) : 0);
  const gndChips = gndBottom
    ? (linesOf(gndBottom).flatMap(ln => ln.fns).filter(f => !f.spacer).length
        ? linesOf(gndBottom).flatMap(ln => ln.fns).filter(f => !f.spacer)
        : [{ label: "GND", cat: "Ground" }]) : [];
  const showFoot = state.showFootprint !== false;
  let footY = pinoutBottom + SP.footerGap;
  const _n = s => parseFloat(String(s).match(/[\d.]+/)?.[0] || 0);
  const _bw = _n(pkg.body), _bl = parseFloat(String(pkg.body).match(/[\d.]+/g)?.[1] || _bw);
  // The chart footprint is the part's top view in its CLASSIC
  // pose, always (Mingjie 2026-12-24: "the package preview on the
  // pinout chart is rotating with the IC body, always keep it
  // upright") — it no longer follows the orientation. The panel
  // preview (renderPackagePreview) keeps its own footTurnsOf.
  const footTurns = 0;
  const box = footprintBox(pkg, pkg.id || state.pkg, footTurns);
  // package body aligns with the pin-band edges, width even for exact centre
  let pkgTop = bandTop, pkgBot = bandBottom;
  // Image type: ONE mm scale for rows and area. The pitch (mm)
  // defines the pin row height: k (pt per mm) = the chart's pair
  // pitch (LINE_H + 16 — 84 pt at the default block height 50) /
  // pitch. The body IS the image area — Width x k pt wide by
  // Length x k pt tall, the SAME k as the rows, so a photo whose
  // sockets sit at the real pitch lands on the rows by
  // construction. Pins anchor at the area TOP (pkgTop = first band
  // top); Length beyond the pin span is empty board below.
  const imgK = isImg ? (LINE_H + 16) / Math.max(state.pkgCustom.pitch || 2.54, 0.01) : 0;
  // Image area under orientation (Mingjie 2026-12-24, the fit
  // invariant): the area IS the part's body, so it turns WITH
  // the part — at an odd quarter turn (k odd) the chart area
  // transposes, Width and Length swapping at the same imgK, and
  // the photo is fitted in the part's own frame and rotated
  // into the transposed area as a pure transform (see the isImg
  // body branch below). Before this, the area stayed in the
  // stored orientation at every step ("Image parts are NOT
  // transposed in this prototype"), so a user who rotated the
  // part and the photo together got a fit computed off the
  // screen-frame box — a different scale and placement, not the
  // 0° fit turned. imgAreaH is the area's height in the CHART
  // frame (the stored Length at even k, the stored Width at
  // odd k); every area-bottom anchor below uses it.
  const imgOdd = isImg && ORIENT.k % 2 === 1;
  const imgAreaH = isImg
    ? (imgOdd ? state.pkgCustom.bodyW : state.pkgCustom.bodyL) * imgK : 0;
  // The body bottom the horizontal bands hang from, for EVERY
  // package: the stack-driven body bottom (pkgBot), extended for
  // Image parts to the area bottom when the board runs past the
  // stacks — ONE anchor, read live (pkgTop/pkgBot shift with the
  // band geometry below). Before this, the image path anchored
  // its bottom band at the area bottom alone, so a turned pose
  // whose rotated side stack runs past the transposed area
  // (ESP32 at 270°: the 14-pin stack ends 406 below the area)
  // drew the bottom band ACROSS the stack's last rows — pin 38's
  // row stuck out under the band and its number landed inside
  // the EP's column, reading as a stray band and a second EP.
  // Other packages never cross: their body bottom IS the stack
  // bottom. bodyBot gives image parts the same construction.
  const bodyBot = () => isImg ? Math.max(pkgBot, pkgTop + imgAreaH) : pkgBot;
  // Disabled side (2026-12-24): the fallback Pin 0
  // band hangs from the same bodyBot() anchor the populated
  // bottom band uses — for an image part that is the IMAGE
  // bottom when the board runs past the L/R stacks. Before this,
  // gndBandTop derived from bandBottom (the L/R stack bottom
  // only), so with the bottom side deselected the ESP32's EP
  // band sat 90.1 units too high and cut across the photo's
  // bottom edge (band top 1877.7 vs photo bottom 1899.8).
  if (isImg && gndBottom) {
    const want = bodyBot() - 8 + LINE_H;
    if (want > gndBandTop) {
      const d = want - gndBandTop;
      gndBandTop += d; gndCy += d;
      pinoutBottom = Math.max(pinoutBottom, gndBandTop + gndBandH);
      footY = pinoutBottom + SP.footerGap;
    }
  }
  // Flat rotation at an ODD quarter turn (design v3): the body
  // box transposes — the package's length runs along the chart's
  // x axis and its width across it, at the same mm scale the gap
  // offsets use (pair pitch per pitch-mm). The L/R stacks are
  // empty in this pose (every pin rotated to the top/bottom
  // bands), so the box cannot come from the stack height the way
  // the unrotated ratio formula derives it. Image parts
  // transpose through their own construction instead (imgOdd /
  // imgAreaH above: the area swaps Width/Length at imgK and the
  // photo rotates as a pure transform). Headers transpose here
  // too (unification completion, 2026-12-24): their columns are
  // the part's two part-frame sides, so at an odd step their
  // pins sit in the T/B bands the flatLen construction below
  // measures, like every two-side part's.
  const flatOdd = ORIENT.family === "flat" && ORIENT.k % 2 === 1 && !isImg;
  // Rotated two-side body (verification fix, 2026-12-24): the body
  // in the turned pose is the CLASSIC body turned, on both axes —
  // its long axis is the classic stack length, computed with the
  // exact per-side stack arithmetic the unrotated pose's
  // bodyBottom uses (per-pin gaps, multi-line heights, the side's
  // gapEnd trail), and its cross axis is the classic width formula
  // on that length. The old mm formula (_bl at pitch scale) was a
  // second, unrelated construction: it overshot the DIP-14 stack
  // by 56 (628 vs 572), undershot DIP-16 by 28, and put the cross
  // axis at 210 where the classic pose draws 192 (Mingjie: "the
  // body is longer than expected").
  const flatStackLen = band => { let y = 0, pinBot = 0;
    for (const p of band || []) {
      if (p?.n === 0) continue; // Pin 0 rides the bottom band; it
      // is not part of the physical stack the body derives from.
      if (p) { const g = effGap(pkg, p, gapK); y += g.rows * (LINE_H + 16) + g.pt; }
      y += (LINE_H + 16) + (p ? linesOf(p).length - 1 : 0) * LINE_H;
      if (p) pinBot = y;
    } return pinBot; };
  const flatTrailOf = band => { // the trailing term of this band:
    // a turned band carries its transformed trail (turnBands'
    // .trail); an unturned band falls back to the gapEnd trail of
    // the physical side it came from (gapEnd is indexed by
    // physical side, found by its first pin's identity)
    if (!band?.length) return 0;
    let t = band.trail;
    if (t === undefined) {
      const phys = physicalBands(pkg, numbered);
      const side = phys.left.includes(band[0]) ? 0
        : phys.right.includes(band[0]) ? 1 : -1;
      t = side >= 0 ? state.gapEnd?.[side] : null;
    }
    return t ? (t.rows || 0) * (LINE_H + 16) + (t.mm || 0) * gapK : 0;
  };
  const flatLen = flatOdd ? Math.max(
    flatStackLen(bands4?.top) + flatTrailOf(bands4?.top),
    flatStackLen(bands4?.bottom) + flatTrailOf(bands4?.bottom)) : 0;
  // The classic width formula, shared by the unrotated pose
  // (on the stack length) and the turned pose (on flatLen):
  // each package class's own clamp — a header's [120, 260],
  // every other flat part's [150, 300] — so a turned part's
  // cross axis is its classic width, headers included
  // (unification completion, 2026-12-24: the turned-pose
  // formula as landed carried only the generic clamp, which
  // put a 1-row header's cross axis at 150 where its classic
  // pose draws 120).
  const widthFor = len => hdr
    ? Math.max(120, Math.min(260, len * (_bw / Math.max(_bl, .1))))
    : Math.max(150, Math.min(300, len * (_bw / Math.max(_bl, .1))));
  let pkgW = isImg ? (imgOdd ? state.pkgCustom.bodyL : state.pkgCustom.bodyW) * imgK
    : 2 * Math.round((isQFN ? Math.max(420, qfnSd * 95)
    : hdr ? widthFor(pkgBot - pkgTop)
    : flatOdd ? _bl * ((LINE_H + 16) / pitchMmOf(pkg))
    : widthFor(pkgBot - pkgTop)) / 2);
  // NOT through the even-rounding above: the classic body length is
  // an unrounded stack sum (fractional gap offsets included), and
  // the turned pose must reproduce it exactly.
  // Keep Ratio: the turned pose is the classic TRUE body turned —
  // long axis L x k along the chart's x, cross axis W x k — not
  // the stack length; the band field centres on it in drawBandTB.
  if (flatOdd && useRatio) pkgW = _bl * gapK;
  else if (flatOdd && flatLen > 0) pkgW = flatLen - 16;
  let pkgX = W/2 - pkgW/2;
  if (flatOdd) {
    pkgBot = pkgTop + (useRatio ? _bw * gapK
      : flatLen > 0
      ? 2 * Math.round(widthFor(flatLen - 16) / 2)
      : _bw * ((LINE_H + 16) / pitchMmOf(pkg)));
    pinoutBottom = Math.max(pinoutBottom, pkgBot);
  }
  // Diamond body geometry (rotation fix D4): the diamond is the
  // part's TRUE L x W rectangle turned 45°. The scale anchors the
  // longer stored edge to pkgW/sqrt(2); for a square body the
  // corners are exactly the historic axis points (half-extent
  // pkgW/2), so square-bodied renders are unchanged. Corners come
  // in the pad-walk order padPoint interpolates (left edge start,
  // bottom, right, top). diaHalfH is the diamond's bounding
  // half-extent — the containment in the four-band block grows
  // the band box to IT, not to pkgW/2, so a rectangular part
  // (whose turned rectangle is shorter than pkgW) keeps its
  // stack height.
  const diaHalfH = _bw === _bl ? pkgW / 2
    : pkgW * (_bw + _bl) / (4 * Math.max(_bw, _bl));
  const diaCorners = (cx, cy) => {
    if (_bw === _bl)
      return [[cx - pkgW / 2, cy], [cx, cy + pkgW / 2],
              [cx + pkgW / 2, cy], [cx, cy - pkgW / 2]];
    const mx = Math.max(_bw, _bl);
    const hw = pkgW * _bw / (2 * Math.SQRT2 * mx);
    const hl = pkgW * _bl / (2 * Math.SQRT2 * mx);
    const a = (hw + hl) / Math.SQRT2, b = (hw - hl) / Math.SQRT2;
    return [[cx - a, cy + b], [cx - b, cy + a],
            [cx + a, cy - b], [cx + b, cy - a]];
  };
  // The diamond polygon's point list (top, right, bottom, left)
  // for the body shape and the image clip — for a square body
  // these are exactly the historic axis-point values.
  const diaPoly = (cx, cy) => {
    const V = diaCorners(cx, cy);
    return `${V[3][0]},${V[3][1]} ${V[2][0]},${V[2][1]} ${V[1][0]},${V[1][1]} ${V[0][0]},${V[0][1]}`;
  };
  // The Rule-1 EP line's top anchor: the body bottom the line
  // must TOUCH (Mingjie 2026-12-24 12:56, panel 6: "Link the
  // line to the IC body, there is a gap now"). Non-diamond:
  // bodyBot(). Diamond: the drawn polygon's lower boundary at
  // the EP's x (W/2) — the bottom vertex for a square body.
  // The stack-built pkgBot sits BELOW the inscribed diamond
  // (STM32 at a diamond step: pkgBot 2163 vs vertex 1994.6),
  // so a line starting at pkgBot floated 168.4 short of the
  // visible body. Read live (final W / pkgTop / pkgBot), so
  // the paint sites below call it directly.
  const epAnchorY = () => {
    if (!quadDiamond) return bodyBot();
    const cx = W / 2, V = diaCorners(cx, (pkgTop + pkgBot) / 2);
    let y = -Infinity;
    for (const [a, b] of [[V[0], V[1]], [V[1], V[2]]]) {
      if (cx < Math.min(a[0], b[0]) - 1e-9 ||
          cx > Math.max(a[0], b[0]) + 1e-9) continue;
      const t = b[0] === a[0] ? 0 : (cx - a[0]) / (b[0] - a[0]);
      y = Math.max(y, a[1] + (b[1] - a[1]) * t);
    }
    return y;
  };
  // Keep Ratio, two-band poses (the classic flat pose and the
  // quad diamond): the body takes its TRUE extents, centred on
  // the pin-stack box. A body taller than the stack grows the
  // chart symmetrically around the stack — the whole pinout
  // shifts down by half the growth and the body extends the
  // other half below it, so the field stays centred on the
  // body; a shorter body simply shrinks inside the stack box.
  // The diamond's pkgW is the scale diaCorners anchors on:
  // sqrt(2) x k x the longer edge makes its corners the true
  // rectangle's (bounding box (W + L) x k / sqrt(2)) — and the
  // stack box grows to contain that bounding box when the
  // two perimeter sequences are shorter than it.
  let bodyCxShift = 0; // black-body centre offset
  // from the chart centre, set by the tab-body correction below
  // (the silk text recentres on the BLACK body, not the silhouette).
  // A tab package's catalogue body length INCLUDES the tab
  // (TO-220-3 body "15.0 x 10.2" = 9.0 plastic + 6.0 tab — the
  // footprint splits it exactly that way: black rect bh - tabPx).
  // Sizing the chart's black body from the full 15.0 and then
  // bolting the tab plate on counts the tab twice (black 15.0 +
  // plate 6.0 = 21.0 mm of silhouette for a 15.0 mm part —
  // Mingjie: "looks like body + tab x 2"). THE BODY RULE, one
  // construction for every pose: the black body is the catalogue
  // length MINUS the tab length on the package's declared tab
  // edge (tabEdge above), and the plate drawing fills exactly
  // the strip the body gave up, so black + plate = the
  // catalogue length at 0/90/180/270 alike. The shrink runs at
  // the two points where a pose's body extents are final: in
  // the two-band block below for the classic path, and inside
  // the bands4 block (after the half-turn width is set, before
  // the T/B shifts anchor on pkgTop/pkgBot) for the banded
  // paths. The band anchors (bandEndL / badge0 / fn0) are NEVER
  // re-derived from the shrunk body: the populated side's bands
  // are placed by mirroring those anchors about the canvas
  // centre while its stubs anchor on the body edge itself, so
  // re-basing the anchors on the decentred (shrunk) body pulled
  // the mirrored chips under the body on the opposite side —
  // the 270° overlap Mingjie photographed on TIP41C (measured:
  // every right-side chip 44.4 units under the black body). The
  // tab side carries no pins, so nothing there reads the
  // anchors the shrink would have moved.
  const applyTabBody = () => {
    if (!useRatio || isImg || quadDiamond) return;
    if (!tabPlateDraw) return;
    const tabLenU = pkg.tabL * gapK;
    if (!flatOdd) {
      const side = tabEdge === "right" ? "R"
        : tabEdge === "left" ? "L" : null;
      if (!side) return;
      if (side === "L") pkgX += tabLenU;
      pkgW -= tabLenU;
      bodyCxShift = (side === "R" ? -tabLenU : tabLenU) / 2;
    } else {
      const side = tabEdge === "top" ? "T"
        : tabEdge === "bottom" ? "B" : null;
      if (!side) return;
      if (side === "T") pkgTop += tabLenU; else pkgBot -= tabLenU;
    }
  };
  if (useRatio && !bands4 && !isImg) {
    const shiftPinout = d => {
      gridTop += d; bodyBottom += d;
      for (const s of ["L", "R"]) {
        sideTop[s] = sideTop[s].map(y => y + d);
        sideLead[s] = sideLead[s].map(y => y + d);
      }
      bandTop += d; bandBottom += d;
      if (gndBottom) { gndBandTop += d; gndCy += d; }
      pkgTop += d; pkgBot += d;
    };
    if (isQFN) {
      pkgW = Math.SQRT2 * gapK * Math.max(_bw, _bl);
      pkgX = W / 2 - pkgW / 2;
      const grow = Math.max(0,
        gapK * (_bw + _bl) / (2 * Math.SQRT2) - (pkgBot - pkgTop) / 2);
      if (grow > 0) {
        shiftPinout(grow);
        pkgTop -= grow; pkgBot += grow;
        pinoutBottom = Math.max(pinoutBottom + grow, pkgBot);
        footY = pinoutBottom + SP.footerGap;
      }
    } else {
      pkgW = _bw * gapK;
      pkgX = W / 2 - pkgW / 2;
      // The tab-body shrink (applyTabBody above): on this
      // classic path the pin-side edge does not move, so pins
      // 1-3 are untouched; the plate re-attaches at the body's
      // new edge and body + plate total the catalogue length.
      applyTabBody();
      const dy = (_bl * gapK - (pkgBot - pkgTop)) / 2;
      if (dy > 0) {
        shiftPinout(dy);
        pkgTop -= dy; pkgBot += dy;
        pinoutBottom = Math.max(pinoutBottom + dy, pkgBot);
        footY = pinoutBottom + SP.footerGap;
      } else if (dy < 0) { pkgTop -= dy; pkgBot += dy; }
    }
  }
  const silk = REDACT() ? [state.part] : [...(state.marking || []), ...(state.logo ? [state.logo] : [])].filter(Boolean);
  const silkRot = state.style?.silkRot ?? 90; // default 90° CW
  const vertical = silkRot % 180 !== 0;
  const silkFs = Math.max(16, Math.min(state.style?.silkFs || 54,
    ((vertical ? pkgBot - pkgTop : pkgW) - 24) / Math.max(1, ...silk.map(s => s.length)) / 0.58,
    ((vertical ? pkgW : pkgBot - pkgTop) - 40) / Math.max(1, silk.length) / 1.25));
  // The badge column reserve: the longest badge run anywhere.
  // Show Badges off collapses it to 0 at this one definition —
  // the same reclaim discipline as hidden pin numbers collapsing
  // stubW below — so the bands narrow by the reserve and every
  // consumer of badgeReserve (fn0 on L/R and the rotated steps,
  // the T/B extent, the side ink estimate) reflows through the
  // one value (Mingjie 2026-12-24 13:37: "Reclaim space like pin
  // numbers"). Chart only: pinLines above drops the badge discs
  // themselves; the editor's pin rows keep theirs.
  const badgeReserve = state.showBadges === false ? 0
    : Math.max(0, ...active.filter(p => p.n !== 0).flatMap(p =>
    p.rows.map(row => row.filter(b => b.badge || b.badgeSpacer).length)));
  const GAP = PITCH() - CHIP_W, BP = BADGE_R * 2 + GAP;
  // The stub / number slot: ONE standard width (76) for every
  // family — the lead stub's length on leaded edges, and the
  // circle + leader slot on leadless edges (circle centre at
  // stubW − 38 = 38 from the body edge, visible leader 14 — the
  // slot the retired Plain style used; Mingjie 2026-12-24: "as
  // close as the plain mode now"). The circled fanout used to
  // GROW this slot with a clearance solver (discs landed 142–226
  // from the body edge on dense parts — the long leader lines he
  // objected to); the solver is gone, the slot is 76 everywhere.
  // Hidden numbers reclaim the slot on EVERY family: it
  // collapses to one gap (14) and bands/body close up — and
  // the lead itself is not drawn (Mingjie 2026-12-24: "no pin
  // number no lead, reclaim the space for band and func
  // block"). Before this ruling the leadless families reclaimed
  // through this slot while on-lead packages kept their 76
  // stub with the number gone, so a DIP reclaimed at 0° (T/B
  // path) but not at 90° (L/R path); now the rule is one.
  let stubW = 76;
  if (!pinShown) stubW = 14;
  let bandEndL = pkgX - stubW;
  let badge0 = bandEndL - BADGE_R - GAP; // badge-to-stub gap = every other gap
  let fn0 = badgeReserve
    ? badge0 - (badgeReserve - 1) * BP - BADGE_R - GAP - CHIP_W
    : bandEndL - GAP - CHIP_W;
  // ---- four-side band geometry (design v2) ----
  // Each horizontal band's pins stack along its axis with the SAME
  // arithmetic as a vertical side stack (gap before the pin, then
  // (LINE_H + 16) + (lines - 1) * LINE_H per pin), and its
  // perpendicular extent reuses the one L/R geometry source
  // (pkgX - fn0, built from stubW / badgeReserve / PITCH above), so
  // a rotated band is congruent with the vertical bands. A top
  // band shifts the whole pinout down by its extent (+8, so its
  // outer edge lands exactly on the old band top); a bottom band
  // extends pinoutBottom, and the Pin 0 rows re-anchor below it —
  // the two fixes the rejected v1 design proved out (the Pin 0
  // band was anchored to the L/R stack bottom, and the footer
  // squeeze below mistook the GND band for a legend row: the
  // squeeze is skipped for bands4 parts further down).
  let tbLayout = null;
  let epSlotB = 0; // EP OVERLAY (prototype, Mingjie 2026-12-24):
  // Pin 0 is NOT an additional pin of the bottom side — it
  // consumes no slot at all (no gap advance, no rows, no band
  // length, no body width), so this stays 0 and every numbered
  // bottom pin renders exactly where it renders with EP off.
  // layoutBand instead parks Pin 0's entry as an overlay whose
  // span ends where the first numbered pin's span begins (see
  // there). The variable and its read sites are kept so the
  // overlay diff stays separable: every former slot correction
  // below now reads 0.
  let diaGrow = 0; // set by the diamond containment in the block below
  // The T/B bands' number-slot geometry IS the L/R geometry —
  // one slot source for both paths. tbLeaded is drawPin's branch
  // signal (no header, no QFN-style fanout, no Image area): a
  // leaded part's T/B slot holds its lead (drawBandTB draws the
  // stub + on-lead number there). Since the no-number-no-lead
  // ruling (above), hidden reclaims the slot identically on
  // both paths through stubW itself, so the T/B aliases are
  // exact — the delta construction the DIP fix introduced is
  // gone, and a rotated band is congruent with the vertical
  // bands in the hidden state too, not just when shown.
  const tbLeaded = !isQFN && !isImg && !hdr;
  const tbStubW = stubW;
  const tbFn0 = fn0;
  const tbBadge0 = badge0;
  // The T/B bands anchor by DISTANCE from the body edge, never
  // by absolute anchor: fn0 / badge0 / pkgX are all re-based
  // further down (the A2 quad margin rule recomputes them, the
  // canvas-widening branch shifts them), and drawBandTB runs
  // after those moves. The DIP fix's tbFn0 / tbBadge0 snapshot
  // froze the anchors at this line while pkgX kept moving, so
  // on any part whose canvas widened (or whose quad body was
  // re-margined) the T/B badges and function blocks sat one
  // shift too far out — the band background, positioned by the
  // distances lay.ext / tbStubW, stayed correct (Mingjie
  // 2026-12-24: "the band is at the right position, but badges
  // and blocks pushed away"; ESP32 bottom band: +776). The two
  // differences below are taken at the same moment layoutBand
  // takes (pkgX - tbFn0) for lay.ext, so chips, badges and the
  // band strip all read one invariant geometry.
  const tbFnDist = pkgX - tbFn0;
  const tbBadgeDist = pkgX - tbBadge0;
  if (bands4) {
    const layoutBand = (band, isBottom = false, epPin = null) => {
      const entries = [];
      let a = 0, epEntry = null;
      for (const p of band) {
        // EP overlay: the bottom band's Pin 0 entry (chartBands
        // still prepends it) takes NO axis advance — it is not
        // an additional pin of this side. It is parked here and
        // positioned after the loop, overlaying the space
        // before the first numbered pin (its leading gap when
        // it has one, the band's head when it does not).
        // Phase 0 prototype: the overlay rule follows the EP pin
        // wherever its physical side turned it (chartBands seats
        // it, flagged __ep, on its physical bottom band BEFORE
        // the turn) — not only on the chart's bottom band.
        if (p.n === 0 && (p.__ep || isBottom)) {
          epEntry = { pin: p, top: 0, lines: linesOf(p), lead: 0, overlay: true };
          entries.push(epEntry);
          continue;
        }
        const g = effGap(pkg, p, gapK);
        a += g.rows * (LINE_H + 16) + g.pt;
        const lines = linesOf(p);
        entries.push({ pin: p, top: a, lines,
          lead: a + 8 + leadIdxOf(p) * LINE_H + LINE_H / 2 });
        a += (LINE_H + 16) + (lines.length - 1) * LINE_H;
      }
      if (epPin && !epEntry) {
        // The solved EP element (chartBands' bands.ep): Pin 0 is
        // not a band member, so the overlay entry is built here
        // from the element and parked at the band's head — it
        // takes NO axis advance (no slot, no gap, no length).
        epEntry = { pin: epPin, top: 0, lines: linesOf(epPin), lead: 0, overlay: true };
        entries.unshift(epEntry);
      }
      if (epEntry) {
        // The overlay's span ENDS where the first numbered
        // pin's span begins, so it sits immediately left of
        // the leftmost bottom pin: inside that pin's leading
        // gap when the gap is at least one pitch tall, else
        // overhanging the band's head by the shortfall (its
        // top goes negative — measured in the prototype).
        // Phase 0 prototype: an EP that arrived via a reversal
        // sits at the band's END instead (it was the head of
        // its physical side; the turn mirrored it) — its span
        // then STARTS where the last numbered pin's span ends,
        // inside the band's trailing space.
        const epH = (LINE_H + 16) + (epEntry.lines.length - 1) * LINE_H;
        const numbered = entries.filter(e => e !== epEntry);
        const first = numbered[0];
        if (entries[entries.length - 1] === epEntry && numbered.length) {
          const last = numbered[numbered.length - 1];
          epEntry.top = last.top + (LINE_H + 16) + (last.lines.length - 1) * LINE_H;
        } else {
          epEntry.top = (first ? first.top : epH) - epH;
        }
        epEntry.lead = epEntry.top + 8 + leadIdxOf(epEntry.pin) * LINE_H + LINE_H / 2;
      }
      let m = 1;
      for (const e of entries) {
        if (e === epEntry) continue; // the overlay adds no depth either
        for (const ln of e.lines) {
          const cols = ln.fns.reduce((mm, f) => Math.max(mm, f.col + 1), 0);
          const cc = ln.comment ? Math.max(1, Math.ceil((CHIP_W + GAP) / PITCH())) : 0;
          m = Math.max(m, cols + cc);
        }
      }
      // Phase 0 prototype (turning/placement fix): a turned band's
      // length is its SOLVED total (turnBands' .total — the full
      // sequence span in its frame, trailing space included), not
      // the accumulation above, which excludes the trailing term
      // and so centred a turned band's run by (field - trail),
      // shifting its pins by trail/2 against the edge-anchored
      // truth (SOT-23 pin 3: +42 at the T/B poses). Unturned bands
      // carry no .total and keep the accumulated len exactly.
      return { entries, len: band.total !== undefined ? band.total : a,
               ext: (pkgX - tbFn0) + (m - 1) * PITCH() + 7 };
    };
    tbLayout = { top: bands4.top.length ? layoutBand(bands4.top) : null,
                 bottom: bands4.bottom.length ? layoutBand(bands4.bottom, true, epInBand ? bands4.ep : null) : null };
    // Symmetry (A2, every band path — verification fix
    // 2026-12-24): opposite bands share ONE extent — the pair
    // max — so the two horizontal bands' strips are mirror-deep.
    // The rule was built for quad bands and gated on isQFN, so a
    // rotated two-side part kept independent extents and its top
    // and bottom bands came out asymmetric (74HC00 at 0°: 475 vs
    // 311 — one PITCH deeper on the commented side). (The vertical
    // bands already share a single extent by construction: both
    // derive from pkgX - fn0.) Band contents anchor at the body
    // edge and do not move; only the shallower strip's outer
    // edge, and the layout space the extent reserves below, follow.
    if (tbLayout.top && tbLayout.bottom) {
      const ex = Math.max(tbLayout.top.ext, tbLayout.bottom.ext);
      tbLayout.top.ext = ex; tbLayout.bottom.ext = ex;
    }
    // Keep Ratio (quad square pose): the body height is the
    // true L x k, centred on the L/R stack box — grow/shrink
    // exactly as the two-band poses do — and the A2 width rule
    // below takes need = W x k instead of the band-derived
    // margin. The diamond containment does not run: there is no
    // diamond at a square step, and the true height replaces
    // the square-body growth it used to perform.
    if (isQFN && useRatio) {
      const dy = (_bl * gapK - (pkgBot - pkgTop)) / 2;
      if (dy > 0) {
        gridTop += dy; bodyBottom += dy;
        for (const s of ["L", "R"]) {
          sideTop[s] = sideTop[s].map(y => y + dy);
          sideLead[s] = sideLead[s].map(y => y + dy);
        }
        bandTop += dy; bandBottom += dy;
        if (gndBottom) { gndBandTop += dy; gndCy += dy; }
        pinoutBottom = Math.max(pinoutBottom + dy, pkgBot + 2 * dy);
        pkgTop += dy; pkgBot += dy;
        pkgTop -= dy; pkgBot += dy;
      } else if (dy < 0) { pkgTop -= dy; pkgBot += dy; }
    }
    // A flat part at the half-turn (its bands back on L/R, no
    // T/B layout): the same true extents as its classic pose —
    // height centred on the stack box, width W x k with the
    // band anchors re-based by the shared formulas below.
    if (useRatio && !isQFN && !isImg && !flatOdd) {
      const dy = (_bl * gapK - (pkgBot - pkgTop)) / 2;
      if (dy > 0) {
        gridTop += dy; bodyBottom += dy;
        for (const s of ["L", "R"]) {
          sideTop[s] = sideTop[s].map(y => y + dy);
          sideLead[s] = sideLead[s].map(y => y + dy);
        }
        bandTop += dy; bandBottom += dy;
        if (gndBottom) { gndBandTop += dy; gndCy += dy; }
        pinoutBottom = Math.max(pinoutBottom + dy, pkgBot + 2 * dy);
        pkgTop += dy; pkgBot += dy;
        pkgTop -= dy; pkgBot += dy;
      } else if (dy < 0) { pkgTop -= dy; pkgBot += dy; }
      const need = _bw * gapK;
      if (need !== pkgW) {
        const dx = (need - pkgW) / 2;
        pkgW = need;
        pkgX -= dx;
        bandEndL = pkgX - stubW;
        badge0 = bandEndL - BADGE_R - GAP;
        fn0 = badgeReserve
          ? badge0 - (badgeReserve - 1) * BP - BADGE_R - GAP - CHIP_W
          : bandEndL - GAP - CHIP_W;
      }
    }
    // The tab-body shrink (applyTabBody above): the banded
    // poses finalise their body extents in this block — the
    // half-turn width just above for the L/R poses (270°), the
    // transposed pkgTop/pkgBot for the T/B poses (0°/180°) — so
    // the shrink runs here too, before the T/B band shifts
    // below anchor on pkgTop/pkgBot.
    applyTabBody();
    // Diamond containment FIRST (quad parts): when the L/R stacks
    // hold one edge each, the band box can come out shorter than
    // the diamond. Shift the whole pinout down by the growth, then
    // grow the box symmetrically about its (shifted) centre — the
    // diamond's top vertex lands exactly on the old band top, its
    // bottom vertex the growth below the stack bottom, and the
    // centre (the fanout pads' midY) moves with the shift.
    if (isQFN && !useRatio) {
      // The grow the diamond containment needs (rotation fix:
      // measured to the diamond's TRUE bounding half-extent
      // diaHalfH, not pkgW/2 — identical for square bodies). The
      // A2 margin rule below reuses it as the body's end margin.
      diaGrow = Math.max(0, diaHalfH - (pkgBot - pkgTop) / 2);
      const grow = diaGrow;
      if (grow > 0) {
        gridTop += grow; bodyBottom += grow;
        for (const s of ["L", "R"]) {
          sideTop[s] = sideTop[s].map(y => y + grow);
          sideLead[s] = sideLead[s].map(y => y + grow);
        }
        bandTop += grow; bandBottom += grow;
        if (gndBottom) { gndBandTop += grow; gndCy += grow; }
        pinoutBottom = Math.max(pinoutBottom + grow, pkgBot + 2 * grow);
        pkgTop += grow; pkgBot += grow;
        pkgTop -= grow; pkgBot += grow;
      }
    }
    if (tbLayout.top) {
      const sh = tbLayout.top.ext + 8;
      gridTop += sh; bodyBottom += sh;
      for (const s of ["L", "R"]) {
        sideTop[s] = sideTop[s].map(y => y + sh);
        sideLead[s] = sideLead[s].map(y => y + sh);
      }
      bandTop += sh; bandBottom += sh; pkgTop += sh; pkgBot += sh;
      if (gndBottom) { gndBandTop += sh; gndCy += sh; }
      pinoutBottom += sh;
    }
    if (tbLayout.bottom) {
      // The band hangs off the BODY's bottom edge (bodyBot —
      // the one anchor every package shares; for Image parts it
      // extends to the area bottom when the board runs past the
      // stacks, and to the stack bottom when a turned pose's
      // rotated stacks run past the board).
      const base = bodyBot() + tbLayout.bottom.ext;
      if (gndBottom) {
        gndBandTop = Math.max(bandBottom, base) + LINE_H;
        gndCy = gndBandTop + gndBandH / 2;
      }
      pinoutBottom = Math.max(pinoutBottom, base,
        gndBottom ? gndBandTop + gndBandH : 0);
    }
    // footY re-derives from the LIVE pinoutBottom, unconditionally:
    // the growth blocks inside this bands4 block (the true-ratio
    // recentring, the diamond containment, the flat half-turn
    // block) raise pinoutBottom on poses whose bands sit back on
    // L/R — no T/B band exists there to carry a gated recompute,
    // so a footY gated on the T/B bands kept the pre-growth
    // (stack) bottom while the body painted at the grown one:
    // the legend sat on the pinout (74HC00 at 270°: gap -6.3
    // against the classic 50; CH552/4E at 270°: -50). The footer
    // reads the same live bottom every other turned construction
    // uses — pinoutBottom itself, one source.
    footY = pinoutBottom + SP.footerGap;
    // Rotation fix (A2, one margin rule, quad parts): the body
    // WIDTH follows the wider horizontal band stack with ONE end
    // margin — the same LINE_H/2 + diaGrow the L/R construction
    // carries (its two 8px insets cancel: lead inset 8 +
    // LINE_H/2 - 8) — so a part whose four sides hold the same
    // pin count at the same pitch gets a SQUARE body (STM32:
    // 1008 - 16 + 2 x 74 = 1140 = its height), and the body stays
    // centred: pkgX shifts by half the change and the band
    // anchors (stub zone, badge column, function origin) follow,
    // since their offsets from the body edges are invariant.
    if (isQFN) {
      const need = useRatio ? _bw * gapK
        : Math.max(tbLayout.top?.len || 0,
          (tbLayout.bottom?.len || 0) - epSlotB)
        - 16 + 2 * diaGrow;
      if (need !== pkgW) {
        const dx = (need - pkgW) / 2;
        pkgW = need;
        pkgX -= dx;
        bandEndL = pkgX - stubW;
        badge0 = bandEndL - BADGE_R - GAP;
        fn0 = badgeReserve
          ? badge0 - (badgeReserve - 1) * BP - BADGE_R - GAP - CHIP_W
          : bandEndL - GAP - CHIP_W;
      }
    }
  }
  // EP RULE 1, HORIZONTAL (prototype revision, Mingjie
  // 2026-12-24 12:47: "If there is no pins on the bottom, Show
  // EP horizontally to save vertical space, always use circled
  // pin number and line since EP pad is usually hidden without
  // a obvious lead"): when the bottom band is empty, the EP is
  // the flat horizontal row — one connector row (circled 0 on a
  // solid line from bodyBot()) plus one band row of horizontal
  // blocks, centred on the body. That IS the geometry every
  // consumer above already maintains for gndBottom (gndBandTop
  // / gndCy / gndBandH = LINE_H, the image re-anchor to
  // bodyBot(), the bands4 bottom re-anchor, pinoutBottom /
  // footY), so no override is needed here — the full-depth
  // vertical one-slot band of the first prototype draft is
  // retired. The row consumes LINE_H + LINE_H below bodyBot
  // instead of the vertical band's full depth. The circled 0
  // and the line are drawn for this row when pin numbers are
  // shown (see the glyph block below); with numbers hidden
  // the slot reclaims to 14 and no circle is drawn (Mingjie
  // 2026-12-24 13:07, superseding the 12:47 always rule for
  // the numbers-off state). (Rule 2's overlay EP in
  // a populated bottom band follows the numbers toggle like
  // any other pin — unchanged.)
  if (isImg && img?.data) {
    // The area photo's own bottom (footer gap, 2026-12-24):
    // pinoutBottom above knows the AREA bottom, but imageEl fits
    // the photo in the PART frame and the orientation turns that
    // exact placement (see imgElChart), so a placement whose box
    // pokes past the area — the Pico's pad-aligned Custom photo
    // sits 10.7 above its area top — lands the same distance
    // BELOW the area at the half-turn, inside the footer gap
    // (Pico at 270°: gap 39.4 against the classic 50). The
    // pinout's bottom is the photo's turned bottom when that is
    // lower. The placement comes from imagePlacement itself —
    // the one source imageEl paints from — and is turned about
    // the area centre exactly as the chart wrapper turns it:
    // the element's own cardinal rotate transposes its box
    // about its centre (a diagonal rotate takes the rotated
    // box's bounds; flips mirror in place and cannot move it).
    const pfW = state.pkgCustom.bodyW * imgK,
          pfH = state.pkgCustom.bodyL * imgK;
    const pl = imagePlacement(img, pkgX, pkgTop, pfW, pfH, true);
    const rot = ((img.rotate || 0) % 360 + 360) % 360;
    let x0 = pl.ex, y0 = pl.ey, x1 = pl.ex + pl.ew, y1 = pl.ey + pl.eh;
    const bcx = pl.ex + pl.ew / 2, bcy = pl.ey + pl.eh / 2;
    if (rot % 180 === 90) {
      x0 = bcx - pl.eh / 2; x1 = bcx + pl.eh / 2;
      y0 = bcy - pl.ew / 2; y1 = bcy + pl.ew / 2;
    } else if (rot % 90 !== 0) {
      const r = rot * Math.PI / 180,
            c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r)),
            bw = pl.ew * c + pl.eh * s, bh = pl.ew * s + pl.eh * c;
      x0 = bcx - bw / 2; x1 = bcx + bw / 2;
      y0 = bcy - bh / 2; y1 = bcy + bh / 2;
    }
    const pcx = pkgX + pfW / 2, pcy = pkgTop + pfH / 2,
          ccy = pkgTop + imgAreaH / 2;
    const turned = [y1, ccy + (x1 - pcx),
      ccy + (pcy - y0), ccy + (pcx - x0)][ORIENT.k % 4];
    if (turned > pinoutBottom) {
      pinoutBottom = turned;
      footY = pinoutBottom + SP.footerGap;
    }
  }
  // EP RULE 1 glyph unification (prototype revision, Mingjie
  // 2026-12-24 12:56, panels 8 + 10): the horizontal EP row's
  // connector row is ONE standard number slot (76) — the slot a
  // leadless L/R pin's circle + leader occupies (stubW above:
  // circle centre 38 from the body edge, visible leader 14).
  // The line starts at the body bottom (bodyBot — for image
  // parts the photo bottom), the circled 0 centres exactly 38
  // below it (the glyph block centres the circle in the row,
  // so setting the row's height sets the distance), and the
  // band row starts exactly 76 below it, so the circle's bbox
  // touches neither the body above nor the block below. Before
  // this, gndBandTop was anchored to the L/R STACK bottom
  // (bandBottom + LINE_H) while the body bottom diverged from
  // the stack per family (the ratio growth, the flat body
  // adjustment, the image -8 re-anchor), so the slot measured
  // 18 (CH552/4E — the circle overlapped the body and the EP
  // block by 720 bbox units each) to 81.6 (74HC595) instead of
  // 76, and the circle sat 9-41 below the body instead of 38,
  // while the L/R circles on the same render sat at exactly
  // 38. Enforced HERE — after every gndBandTop assignment and
  // shift above, before the R2 estimate and the footer squeeze
  // read it — so no site can diverge again. Diamond is the
  // exception (Mingjie: "the position has to be below"): its
  // band keeps the stack anchor; only its LINE is re-anchored
  // to the drawn body (epAnchorY at the paint sites).
  if (gndBottom && !quadDiamond) {
    // Numbers hidden: the slot reclaims to 14 like every other
    // pin's (stubW above), and the band moves up into it
    // (Mingjie 2026-12-24 13:07 — supersedes the 12:47
    // always-circle rule for the numbers-off state).
    const want = bodyBot() + (pinShown ? 76 : 14);
    if (Math.abs(want - gndBandTop) > 1e-9) {
      const oldBot = gndBandTop + gndBandH;
      gndBandTop = want;
      gndCy = gndBandTop + gndBandH / 2;
      pinoutBottom = gndBandTop + gndBandH >= oldBot
        ? Math.max(pinoutBottom, gndBandTop + gndBandH)
        : Math.max(gndBandTop + gndBandH, bandBottom,
            tbLayout?.bottom ? bodyBot() + tbLayout.bottom.ext : 0,
            isImg ? bandTop + (ORIENT.k % 2 === 1
              ? state.pkgCustom.bodyW : state.pkgCustom.bodyL) *
              (LINE_H + 16) / Math.max(state.pkgCustom.pitch || 2.54, 0.01) : 0);
      footY = pinoutBottom + SP.footerGap;
    }
  }
  let maxExtent = 1;
  for (const pin of bands4 ? [...left, ...right] : active) { if (pin.n === 0) continue; for (const ln of linesOf(pin)) {
    const cols = ln.fns.reduce((m,f)=>Math.max(m,f.col+1),0);
    const commentCols = ln.comment ? Math.max(1, Math.ceil((CHIP_W + GAP) / PITCH())) : 0;
    maxExtent = Math.max(maxExtent, cols + commentCols);
  } }
  // Band centring R1 (Mingjie 2026-12-24 10:41: "Extend bands only
  // for symmetry. If the canvas is wider, always place the pinout
  // chart horizontally center."; one-sided reading ruled 11:17 —
  // no band on the empty side): a band strip's NATURAL length is
  // its own side's content (the fn0 anchor span + that side's
  // widest line + the standard 7 end padding — the same terms
  // pinoutHalf is built from). The strip length both sides draw
  // is the pair max of the two naturals when both sides are
  // populated (extension for symmetry only), or the populated
  // side's own natural when only one side is populated.
  // (bandEndL - fn0) is invariant under every re-basing below
  // (anchors always shift together), so this is computed once,
  // here. The T/B bands already follow this rule (lay.ext is the
  // A2 pair max); the L/R strips are the ones that stretched to
  // the content edge.
  const sideMaxExt = arr => { let m = 1;
    for (const pin of arr) { if (!pin || pin.n === 0) continue;
      for (const ln of linesOf(pin)) {
        const cols = ln.fns.reduce((mm, f) => Math.max(mm, f.col + 1), 0);
        const cc = ln.comment ? Math.max(1, Math.ceil((CHIP_W + GAP) / PITCH())) : 0;
        m = Math.max(m, cols + cc);
      } } return m; };
  const natStrip = arr => (bandEndL - fn0) + (sideMaxExt(arr) - 1) * PITCH() + 7;
  const stripLen = left.length && right.length
    ? Math.max(natStrip(left), natStrip(right))
    : left.length ? natStrip(left) : right.length ? natStrip(right) : 0;
  // content edge = pin-band edge; title/spec wider than the pinout widen
  // the content (bands/footer stretch), never just the crop
  const titleHalf = Math.max(String(state.part).length * titleFs * 0.30,
    subtitle.length * subtitleFs * 0.30);
  const specContentNeed = specLines.length
    ? (showFoot ? (state.style?.footW ? specTotalW + state.style.footW + 40
                                       : (specTotalW + 40) * 6 / 5)
                : specTotalW) / 2 : 0;
  const pinoutHalf = W/2 - (fn0 - (maxExtent - 1) * PITCH() - 7);
  // Edge-anchored T/B bands (image/module boards, turned two-side
  // parts) start at the body's left edge and run right for
  // lay.len: their reach from the chart centre is len - pkgW/2
  // (the bottom band shifted left by Pin 0's slot, epSlotB). That
  // reach is a content width like any other. The symmetric
  // canvas-widening branch further down cannot supply it: it
  // shifts the band's origin by the same amount it grows the
  // content edge, so the overage never closed and a long fanned
  // band ran past the crop (ESP32 with only Top selected: band
  // end 2,673 past the content edge; 28,213 out-of-canvas
  // elements across the three image parts in the combination
  // sweep). Centred (QFN) bands keep the widening branch —
  // symmetry works there.
  let tbReachHalf = 0;
  if (tbLayout && !isQFN) {
    if (tbLayout.top)
      tbReachHalf = Math.max(tbReachHalf, tbLayout.top.len - pkgW / 2);
    if (tbLayout.bottom)
      tbReachHalf = Math.max(tbReachHalf,
        tbLayout.bottom.len - epSlotB - pkgW / 2, pkgW / 2 + epSlotB);
  }
  // The brand's floor size is a content width too: the wordmark
  // shrinks to the width beside the title but never below fs 12,
  // so the content must always hold title + the 48 gap + the
  // floor-size brand — a long part name on a narrow pinout
  // otherwise leaves the brand nowhere to go and it paints over
  // the title (CH32V003F4P6 No Remapping: 42 units over).
  const titleWF = String(state.part).length * titleFs * 0.60;
  const brandHalf = THEME.title.align === "left"
    ? (titleWF + 48 + brandWidth(12)) / 2
    : titleWF / 2 + 48 + brandWidth(12);
  // Flush (one-sided) layouts seat the brand's bound on the CROP
  // edge, not the content edge, and centre the title on the crop
  // (crop width = contentHalf + pkgW/2 + 2*sideMargin), so the
  // brand term takes the flush form there — solving
  // brandAvail >= brandWidth(12) for contentHalf per bound:
  // centred title, empty side left (bound = crop edge + 24) or
  // right (bound = content edge); left-aligned title with the
  // empty side right (bound = crop right edge - 24). A
  // left-aligned title with the empty side left keeps the
  // content-edge bound, so brandHalf already covers it. The
  // body still packs flush — the growth lands in the content,
  // on the populated side's edge.
  let brandHalfFlush = 0;
  if ((left.length === 0) !== (right.length === 0) &&
      THEME.id !== "notebook") {
    const bw12 = brandWidth(12);
    if (THEME.title.align === "left") {
      if (left.length !== 0) // empty side is right
        brandHalfFlush = titleWF + pkgW / 2 - sideMargin + 72 + bw12;
    } else if (left.length === 0) // empty side is left
      brandHalfFlush = titleWF + 144 + 2 * bw12 - pkgW / 2 - 2 * sideMargin;
    else // empty side is right
      brandHalfFlush = titleWF + 96 + 2 * bw12 - pkgW / 2;
  }
  // Rotated pose (bands on top/bottom only): pinoutHalf is the
  // left/right-band formula — it charges the band depth
  // horizontally even though that depth is spent vertically in
  // this pose, over-widening the canvas by exactly the band
  // depth (311 units/side on DIPs). With both side arrays empty
  // the pinout's horizontal reach is the T/B bands' own reach.
  // baseContentW below keeps reading pinoutHalf directly, so
  // the Package Size slider range is unchanged.
  const pinoutHalfH = (tbLayout && left.length === 0 && right.length === 0)
    ? tbReachHalf : pinoutHalf;
  let contentHalf = Math.max(pinoutHalfH, titleHalf, specContentNeed,
    tbReachHalf, brandHalf, brandHalfFlush);
  // One-sided collapse (design v3): a part whose bands sit on ONE
  // side only (a 1-row header on its fixed side, a connector on
  // { right }) reserves the FULL band width on the empty side for
  // symmetry — dead space. Collapse it: shift the whole package +
  // band assembly toward the empty side by half the difference
  // between the full half-extent and the empty side's real extent.
  // The content half-extent is NOT shrunk to match: the crop
  // below is what cuts the empty side. Shrinking it pulled the
  // populated band's blocks past the content edge by
  // (extentFull - extentEmpty)/2 - 7 (1x8 header state: blocks
  // 110 past the content edge, 60 past the crop). Two-sided and
  // four-side layouts never enter this branch.
  const tbEmpty = !bands4 || (!bands4.top.length && !bands4.bottom.length);
  if (tbEmpty && !isQFN && (left.length === 0) !== (right.length === 0)) {
    const emptyLeft = left.length === 0;
    const extentFull = pinoutHalf;
    // The empty side's real extent: a tab drawing there reaches
    // tabReach past the body edge, not a stub's width.
    const emptyReach = (emptyLeft && tabEdge === "left") ||
      (!emptyLeft && tabEdge === "right") ? tabReach : stubW;
    const extentEmpty = emptyLeft
      ? W / 2 - pkgX + emptyReach : pkgX + pkgW + emptyReach - W / 2;
    const shX = (extentFull - extentEmpty) / 2 * (emptyLeft ? -1 : 1);
    // Translate the assembly rigidly: the right band's anchors
    // are MIRRORS of the left anchors about W/2, so W itself
    // shifts by 2 x shX (the same idiom as the canvas-widening
    // branch below) — every mirror then lands shX along too,
    // and the populated side's stub zone keeps its exact width.
    W += 2 * shX;
    pkgX += shX; bandEndL += shX; badge0 += shX; fn0 += shX;
  }
  // Width independent of footW (pinout/title/spec only): the Package
  // Size slider max derives from this, so it cannot recede as the
  // package grows (thumb reaches both ends).
  const baseContentW = Math.round(2 * Math.max(pinoutHalf, titleHalf,
    specLines.length ? specTotalW / 2 : 0));
  let contentX = Math.round(W/2 - contentHalf);
  if (contentX < sideMargin + 8) { // many columns: widen canvas, keep margins
    const shift = sideMargin + 8 - contentX;
    W += shift * 2; pkgX += shift; bandEndL += shift; badge0 += shift;
    fn0 += shift; contentX += shift;
  }
  // Four-side bands run horizontally: a band longer than the
  // content (centred quad bands: half-length vs content half;
  // edge-anchored module bands: right end vs content right edge)
  // widens the canvas symmetrically, exactly like the block above.
  if (tbLayout) for (const [lay, isBottom] of
      [[tbLayout.top, false], [tbLayout.bottom, true]]) {
    if (!lay) continue;
    // The bottom band's length includes Pin 0's slot when the
    // bottom-band rule seats it there; an edge-anchored band's
    // origin shifts left by that slot (drawBandTB), so its reach
    // is origin + length either way.
    const over = isImg || !isQFN
      ? (useRatio ? pkgX + (pkgW + lay.len) / 2
                   : pkgX - (isBottom ? epSlotB : 0) + lay.len) - (W - contentX)
      : lay.len / 2 - (W / 2 - contentX);
    if (over > 0) {
      const shift = Math.ceil(over);
      W += shift * 2; pkgX += shift; bandEndL += shift; badge0 += shift;
      fn0 += shift; contentX += shift;
    }
  }
  const contentW = W - contentX * 2;
  // Paper Notebook: 3 holes + double red margin live in a dedicated
  // 250-wide left page margin (hole centre 64, red lines 124/134),
  // outside the content.
  // The page extends left by the shortfall; content, brand and bands
  // never overlap holes/lines. Other themes keep symmetric crop.
  const pageLeftExtra = THEME.id === "notebook" ? Math.max(0, 250 - sideMargin) : 0;
  let cropLeft = contentX - sideMargin - pageLeftExtra;
  let cropRight = W - (contentX - sideMargin);
  // One-sided body alignment (Mingjie's rollout ruling): when the
  // bands sit on ONE side only, the space on the empty side is not
  // kept at all — the crop edge on that side is the BODY's edge,
  // so the body packs against the populated side ({ right }-only
  // -> body aligned left, not centred in a mirrored canvas). The
  // title re-centres on the crop; the footer span below follows
  // the crop too. Symmetric layouts never enter; the Notebook
  // theme keeps its page-margin crop.
  const oneSide = (left.length === 0) !== (right.length === 0)
    ? { emptyLeft: left.length === 0 } : null;
  let cropFlush = false, titleCx = W / 2;
  if (oneSide && THEME.id !== "notebook") {
    cropFlush = true;
    // The anchor edge is the drawn silhouette: a tab drawing on
    // the empty side extends it by tabReach (the plate is body
    // furniture — cropping at the black body's edge would cut
    // the plate off).
    if (oneSide.emptyLeft) cropLeft = pkgX -
      (tabEdge === "left" ? tabReach : 0) - sideMargin;
    else cropRight = pkgX + pkgW +
      (tabEdge === "right" ? tabReach : 0) + sideMargin;
    if (tbLayout) for (const lay of [tbLayout.top, tbLayout.bottom]) {
      if (!lay) continue; // a horizontal band can reach past the body
      const oxB = isQFN ? Math.round(W / 2 - lay.len / 2)
        : useRatio ? pkgX + (pkgW - lay.len) / 2
        : pkgX - (lay === tbLayout.bottom ? epSlotB : 0);
      if (oneSide.emptyLeft) cropLeft = Math.min(cropLeft, oxB - sideMargin);
      else cropRight = Math.max(cropRight, oxB + lay.len + sideMargin);
    }
    titleCx = (cropLeft + cropRight) / 2;
  }
  // Composed-row fit (flush layouts): the crop above packs the
  // body against the populated side, but the header row (brand +
  // 48 gap + title) and the footer row (footprint + 40 gap + the
  // legend/spec block beside it) are composed rows of their own.
  // When either is wider than the packed crop, the crop grows on
  // the EMPTY side until the row fits — canvas = widest composed
  // row, the populated side keeps its exact margin (Mingjie
  // 2026-12-24: "Canvas width still has problem in some
  // combinations, check each one and fix" — the 1x8-header
  // 74HC00 states: spec painted over the footprint, brand over
  // the title). Footer first: growing the crop can only widen
  // the header's room, never narrow it.
  if (cropFlush) {
    let legendItemsPresent = false;
    if (state.showLegend !== false) {
      const cats = new Set();
      for (const pin of active) for (const ln of linesOf(pin))
        for (const fn of ln.fns) if (!fn.spacer) cats.add(fn.cat);
      legendItemsPresent = SETS.some(s => cats.has(s.name) &&
          s.name !== "Ground" && s.name !== "Reset") ||
        (view === "full" && active.some(p =>
          p.rows.flat().some(f => f.kind === "r")));
    }
    const besideNeed = Math.max(specLines.length ? specTotalW : 0,
      legendItemsPresent ? CHIP_W : 0);
    if (showFoot || besideNeed) {
      // fw is the value the flush footer block below derives
      // from the crop width; iterate because the auto width
      // (cropW/6) grows with the crop.
      for (let i = 0; i < 6; i++) {
        const cropW2 = cropRight - cropLeft;
        const fw = Math.min(
          Math.max(80, cropW2 - (state.showLegend !== false || specLines.length ? 40 + CHIP_W : 0)),
          Math.max(80, state.style?.footW || Math.round(cropW2 / 6)));
        const need = 2 * sideMargin + (showFoot ? fw : 0) +
          (showFoot && besideNeed ? 40 : 0) + besideNeed;
        if (need <= cropW2) break;
        if (oneSide.emptyLeft) cropLeft -= need - cropW2;
        else cropRight += need - cropW2;
      }
    }
    // The header row needs no growth here: the contentHalf
    // brand terms (brandHalf / brandHalfFlush above) already
    // guarantee the floor-size brand beside the title at the
    // packed crop, and the footer growth above only widens the
    // crop further. Just re-centre the title on the final crop.
    titleCx = (cropLeft + cropRight) / 2;
    // Integer canvas: the flush crop anchors one edge to the
    // body (pkgX / pkgX + pkgW), which lives in mm x gapK space
    // and is generically fractional, so the emitted viewBox
    // width came out fractional (731.4685... for a TO-92).
    // Snap both crop edges to integers HERE, once the crop is
    // final and before anything downstream (footer span, area
    // bounds, title, emission) reads it, so every consumer
    // derives from the same integer crop: the canvas is whole,
    // the margins stay exactly spacing.side in the emitted
    // accounting, and the painted body sits within half a unit
    // of its flush margin. Symmetric layouts never enter this
    // block; their crop is already integral.
    cropLeft = Math.round(cropLeft); cropRight = Math.round(cropRight);
    titleCx = (cropLeft + cropRight) / 2;
  }
  // package width: one value for scale, position, height and the field.
  // Auto = actual chart content width / 6; user value overrides.
  const footWAuto = Math.round(contentW / 6);
  const maxFootW = Math.max(80, contentW - (state.showLegend !== false || specLines.length ? 40 + CHIP_W : 0));
  let footW = Math.min(maxFootW, Math.max(80, state.style?.footW || footWAuto));
  let footK = footW / box.width;
  let footH = showFoot ? box.height * footK : 0;
  let footX = state.style?.footPos === "right" ? W - contentX - footW : contentX;
  if (cropFlush) { // the footer spans the (asymmetric) crop
    const cropW2 = cropRight - cropLeft;
    footW = Math.min(
      Math.max(80, cropW2 - (state.showLegend !== false || specLines.length ? 40 + CHIP_W : 0)),
      Math.max(80, state.style?.footW || Math.round(cropW2 / 6)));
    footK = footW / box.width;
    footH = showFoot ? box.height * footK : 0;
    footX = state.style?.footPos === "right"
      ? cropRight - sideMargin - footW : cropLeft + sideMargin;
  }
  // (The footprint group below is emitted unrotated at every
  // orientation — the classic-pose rule at footTurns above; the
  // design-v3 block that turned it with the part is gone, so
  // footK / footH here are already the classic values.)
  // legend/spec live beside the package, vertically centred in the footer
  const usedCats = new Set();
  for (const pin of active) for (const ln of linesOf(pin))
    for (const fn of ln.fns) if (!fn.spacer) usedCats.add(fn.cat);
  const legendCats = state.showLegend === false ? [] :
    SETS.map(s => s.name).filter(c => usedCats.has(c) && c !== "Ground" && c !== "Reset");
  const hasRemap = state.showLegend !== false && view === "full" && active.some(p => p.rows.flat().some(f => f.kind === "r"));
  const items = [...legendCats.map(c => ({label:c, cat:c})),
                 ...(hasRemap ? [{label:"Remap", remap:true}] : [])];
  let areaL = showFoot && state.style?.footPos !== "right" ? contentX + footW + 40 : contentX;
  let areaR = showFoot && state.style?.footPos === "right" ? W - contentX - footW - 40 : W - contentX;
  if (cropFlush) {
    areaL = showFoot && state.style?.footPos !== "right"
      ? footX + footW + 40 : cropLeft + sideMargin;
    areaR = showFoot && state.style?.footPos === "right"
      ? footX - 40 : cropRight - sideMargin;
  }
  const areaW = Math.max(CHIP_W, areaR - areaL);
  const perRow = Math.max(1, Math.floor((areaW + GAP) / PITCH()));
  const legendRows = items.length ? Math.ceil(items.length / perRow) : 0;
  const legendH = legendRows ? legendRows * CHIP_H + (legendRows - 1) * GAP : 0;
  const specBlockH = specLines.length ? specFs + (specLines.length - 1) * specLineH : 0;
  const legendSpecH = legendH + (legendH && specBlockH ? SP.legendSpecGap : 0) + specBlockH;
  let footerH = Math.max(footH, legendSpecH);
  // Chart brand B (2026-12-22): always on (our IP, no option), B2
  // wordmark in the title row, 0.42x
  // title size, cap-top aligned with title. Flexible side: centred
  // title -> brand left; left title (Datasheet/Swiss) -> brand right.
  // Shrinks to available width; bounds keep it inside crop/banner frame
  // (Poster banner right crop fix) and follow content edge/margin.
  const brandLeftTitle = THEME.title.align === "left";
  const cropX0b = cropLeft, cropW0b = cropRight - cropLeft;
  const brandBoundL = Math.max(contentX, cropX0b + 24);
  const brandBoundR = Math.min(contentX + contentW, cropX0b + cropW0b - 24);
  const titleW = String(state.part).length * titleFs * 0.60;
  const brandAvail = brandLeftTitle
    ? brandBoundR - (contentX + titleW + 48)
    : (titleCx - titleW / 2 - 48) - brandBoundL;
  const brandFs = Math.max(12, Math.min(titleFs * 0.42, brandAvail / brandWidth(1)));
  const brandX = brandLeftTitle ? brandBoundR - brandWidth(brandFs) : brandBoundL;
  // legend+spec block vertically centred in the footer area beside the
  // package (footer height = max(package, legend+spec), so this is 0
  // whenever legend+spec is the taller column)
  const lpos = state.style?.legendPos || "centre";
  let legendSpecY = footY + (footerH - legendSpecH) / 2;
  // Band centring R2 (Mingjie 2026-12-24 10:41): when the final
  // canvas (the crop) is wider than the pinout group, translate
  // the pinout group horizontally so its ink is CENTRED in the
  // canvas. The title/brand row and the footer row keep their
  // current composition — every quantity they read (contentX,
  // contentW, cropLeft/cropRight, footX, areaL/areaR, brandX,
  // titleCx) is already snapshotted above and is NOT touched.
  // The pinout assembly is mirror-built about W/2, so shifting
  // W by 2s and the anchors by s translates the whole group
  // rigidly by s (the one-sided-collapse idiom). The ink extent
  // is estimated from the same anchors the painters use: body,
  // the R1 strip (always — bands hidden is paint only),
  // the T/B bands' axis extents, the Pin 0 band, and an image
  // part's turned photo box. Notebook is skipped: its crop
  // carries a dedicated page margin on the left by design (the
  // centring question for that theme is OPEN — no behaviour is
  // invented for it here). This block sits BEFORE the EP squeeze
  // below on purpose: the squeeze's overlap test compares the
  // footer against the GND band's x-extent, and the band paints
  // at the SHIFTED position — the test must read the shifted
  // geometry, not the unshifted anchors.
  if (THEME.id !== "notebook") {
    let inkL = pkgX, inkR = pkgX + pkgW;
    // Bands-hidden symmetry (Mingjie 2026-12-24): hiding the pin
    // bands is PAINT ONLY — the ink estimate always reads the
    // strip extent the bands-on layout uses, so the group centres
    // identically whether or not the strips are drawn.
    // Tab-side ink: the tab plate is drawing on the package's
    // tab edge — on an L/R edge it extends the silhouette past
    // the (shrunk) body edge by tabReach, and the group centres
    // on the silhouette, plate included. (This replaces the
    // fork-(i) tabShort term: that modelled the tab PIN's strip
    // falling short of the strip extreme; with no tab pin there
    // is no strip on the tab side at all.)
    if (tabEdge === "left") inkL = Math.min(inkL, pkgX - tabReach);
    if (tabEdge === "right") inkR = Math.max(inkR, pkgX + pkgW + tabReach);
    if (left.length) inkL = Math.min(inkL, bandEndL - stripLen);
    if (right.length) inkR = Math.max(inkR, W - bandEndL + stripLen);
    if (tbLayout) for (const [lay, isB] of
        [[tbLayout.top, false], [tbLayout.bottom, true]]) {
      if (!lay) continue;
      const oxB = isQFN ? W / 2 - lay.len / 2
        : useRatio ? pkgX + (pkgW - lay.len) / 2
        : pkgX - (isB ? epSlotB : 0);
      inkL = Math.min(inkL, oxB); inkR = Math.max(inkR, oxB + lay.len);
      // The bottom band's Pin 0 OVERLAY paints before the band's
      // first numbered pin: parked in that pin's leading gap when
      // it fits, overhanging the band origin when it does not
      // (layoutBand sets its top negative). The overhang is real
      // ink — a band whose first pin carries no leading gap (the
      // rotated A 3.0 / USB-C bottom bands at k3/k7) centres 38
      // off without it. Its painted start is top + 8, the band
      // rect's own inset.
      const epOv = lay.entries.find(e => e.overlay);
      if (epOv && epOv.top < 0)
        inkL = Math.min(inkL, oxB + epOv.top + 8);
    }
    if (gndBottom) {
      const tw = gndChips.length * PITCH() - GAP + 28;
      inkL = Math.min(inkL, W / 2 - tw / 2);
      inkR = Math.max(inkR, W / 2 + tw / 2);
    }
    if (isImg && img?.data) {
      // The photo's turned x-extent: imagePlacement's box (the
      // one source imageEl paints from), first transposed by the
      // image's own rotate about its centre (as the footer's
      // bottom computation does), then carried by the chart
      // wrapper's transform — the same mixed-centre form the
      // turned-bottom table in the layout uses.
      const pfW = state.pkgCustom.bodyW * imgK,
            pfH = state.pkgCustom.bodyL * imgK;
      const pl = imagePlacement(img, pkgX, pkgTop, pfW, pfH, true);
      const rot = ((img.rotate || 0) % 360 + 360) % 360;
      let x0 = pl.ex, y0 = pl.ey, x1 = pl.ex + pl.ew, y1 = pl.ey + pl.eh;
      const bcx = pl.ex + pl.ew / 2, bcy = pl.ey + pl.eh / 2;
      if (rot % 180 === 90) {
        x0 = bcx - pl.eh / 2; x1 = bcx + pl.eh / 2;
        y0 = bcy - pl.ew / 2; y1 = bcy + pl.ew / 2;
      } else if (rot % 90 !== 0) {
        const r = rot * Math.PI / 180,
              c = Math.abs(Math.cos(r)), s2 = Math.abs(Math.sin(r)),
              bw = pl.ew * c + pl.eh * s2, bh = pl.ew * s2 + pl.eh * c;
        x0 = bcx - bw / 2; x1 = bcx + bw / 2;
        y0 = bcy - bh / 2; y1 = bcy + bh / 2;
      }
      // The chart wrapper's exact transform (imgElChart):
      // offsets are taken from the PART-frame centre pc, the
      // result is anchored at the chart area centre cc —
      // p' = cc + R(p - pc). (The layout's turned-bottom table
      // uses the same mixed form: ccy + (x1 - pcx).)
      const pcx = pkgX + pfW / 2, pcy = pkgTop + pfH / 2;
      const ccx = pkgX + pkgW / 2, ccy = pkgTop + imgAreaH / 2, k = ORIENT.k % 4;
      const turn = (x, y) => { const dx = x - pcx, dy = y - pcy;
        return k === 1 ? [ccx - dy, ccy + dx] : k === 2 ? [ccx - dx, ccy - dy]
             : k === 3 ? [ccx + dy, ccy - dx] : [x, y]; };
      const xs = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => turn(x, y)[0]);
      inkL = Math.min(inkL, ...xs); inkR = Math.max(inkR, ...xs);
    }
    const s = ((cropLeft + cropRight) - (inkL + inkR)) / 2;
    if (Math.abs(s) >= 0.5) {
      W += 2 * s; pkgX += s; bandEndL += s; badge0 += s; fn0 += s;
    }
  }
  // EP squeeze (footer-share): the GND band row shares the footer top
  // row when nothing overlaps it. Footprint starts at the GND band
  // top (left or right); legend/spec stays centred beside it and is
  // pushed below the GND band only if its actual extent would hit
  // the band. The connector row doubles as the footer gap: enlarging
  // footerGap past LINE_H pushes the footer down 1:1 (gap measured
  // from the last pin band), so the user can always add space.
  // Footprint overlapping the band (wide multi-chip EP, huge footW)
  // falls back to the dedicated rows above.
  // Clearance ruling (Mingjie 2026-12-24): when the block's extent
  // reaches the GND band, the minimum space kept between the ground
  // pin and the top of the legend is the layout margin SP.footerGap
  // (NOT the old hard-coded 25), and the footprint + legend/spec
  // stay vertically centred in the footer: instead of pushing the
  // block off-centre inside a fixed footer, the footer GROWS by
  // twice the deficit so the centred block top lands exactly on
  // the clearance line — the squeeze stays as close as possible.
  // footOffY centres the footprint in the grown footer (0 whenever
  // no growth happened).
  let footOffY = 0;
  if (gndBottom && footerH) {
    // (EP squeeze, UNIFIED 2026-12-24, Mingjie: ONE gate for
    // every package family. The old gate's !bands4 &&
    // !quadDiamond exclusions made the same Rule-1 EP state
    // squeeze at a two-band part's classic pose but take
    // dedicated rows at its 180° pose, on every quad diamond
    // and on image parts, purely because a different code path
    // produced the bands. The overlap tests below are the only
    // arbiters now: a footer that genuinely overlaps the EP
    // band still falls back to the dedicated rows.)
    const gndTotalW = gndChips.length * PITCH() - GAP;
    const bandPad = 14; // bands-hidden is paint only (see R2 note above)
    const gL = W / 2 - gndTotalW / 2 - bandPad, gR = W / 2 + gndTotalW / 2 + bandPad;
    const candY = gndBandTop + Math.max(0, SP.footerGap - LINE_H);
    const footHits = showFoot && footX < gR && footX + footW > gL &&
      candY < pinoutBottom && candY + footH > gndBandTop;
    if (!footHits) {
      footY = candY;
      legendSpecY = footY + (footerH - legendSpecH) / 2;
      if (legendSpecH) {
        // actual legend/spec x-extent (not the whole beside area)
        const rowW = Math.min(perRow, items.length) * PITCH() - GAP;
        const legL = lpos === "left" ? areaL : lpos === "right" ? areaR - rowW
                                     : areaL + Math.max(0, (areaW - rowW) / 2);
        const specL = lpos === "left" ? areaL : lpos === "right" ? areaR - specTotalW
                                      : (areaL + areaR) / 2 - specTotalW / 2;
        const extL = Math.min(items.length ? legL : Infinity, specLines.length ? specL : Infinity);
        const extR = Math.max(items.length ? legL + rowW : -Infinity,
                              specLines.length ? specL + specTotalW : -Infinity);
        if (extL < gR && extR > gL && legendSpecY < pinoutBottom + SP.footerGap) {
          const deficit = pinoutBottom + SP.footerGap - legendSpecY;
          footerH += 2 * deficit;
          legendSpecY = footY + (footerH - legendSpecH) / 2;
          footOffY = (footerH - footH) / 2;
        }
      }
    }
  }
  // Footprint placement (Mingjie, 2026-12-25, REVISED later the
  // same day): the footprint DRAWING BOX is centred vertically in
  // the footer area — the whole footprint as drawn (body, leads,
  // tab plate, dimension lines and labels) sits on the area's
  // centre mark, and the black body falls where its geometry puts
  // it inside the box. This replaces the body-centred rule shipped
  // with the TO completion earlier the same day: measured on the
  // TO-220 pair, body-centring left the drawing box 50.71 units
  // below the mark (the tab plate extends the drawing on one
  // side — the leads protrude 13.8 mm against the tab's 6.0, and
  // half that difference is the offset; no placement centres
  // both), and Mingjie ruled for the box: "switch the footer to
  // drawing-box-centred". The vertical rule below is that plain
  // box centring for every part WITHOUT a Pin 0 bottom band —
  // data-driven from the footprint's own geometry, no
  // package-type check. Parts WITH a Pin 0 band (gndBottom) keep
  // the body-centred dy: their footer position is governed by
  // the EP clearance machinery above (footOffY), not this rule.
  // The horizontal shift (footBodyDx) is unchanged: it centres
  // the body rect within the box's own width, which is where the
  // box's horizontal placement in the area already puts it for
  // the symmetric footprints (measured 0.00 across the library's
  // tab parts; the vertical axis was the one that disagreed).
  let footBodyDx = 0, footBodyDy = 0;
  if (showFoot && box.bd) {
    footBodyDx = (box.width / 2 - (box.bd.x + box.bd.w / 2)) * footK;
    footBodyDy = gndBottom
      ? footerH / 2 - footOffY - (box.bd.y + box.bd.h / 2) * footK
      : (footerH - footH) / 2 - footOffY;
  }
  const contentBottom = Math.max(pinoutBottom,
    showFoot ? footY + footOffY + footBodyDy + footH : 0,
    footerH ? footY + footerH : 0,
    legendSpecH ? legendSpecY + legendSpecH : 0);
  const H = Math.ceil(contentBottom + SP.bottom);
  const cropX0 = cropLeft, cropW0 = cropRight - cropLeft;
  const titleY = SP.top + titleFs * 0.72;
  // Notebook ruled lines: first band top (header rule) + every band
  // row bottom, Pin 0 bottom row included. Exact, not a fixed period:
  // pair pitch is LINE_H+16, multi-line rows step LINE_H. Rows are
  // per side now (Item C): the union of both sides' line bottoms.
  const notebookLines = THEME.id === "notebook" ? (() => {
    const ys = [bandTop];
    for (const [side, arr] of [["L", left], ["R", right]])
      for (let i = 0; i < rows; i++) { const p = arr[i];
        if (!p) continue;
        for (let li = 0; li < linesOf(p).length; li++)
          ys.push(sideTop[side][i] + 8 + (li + 1) * LINE_H);
      }
    if (gndBottom) ys.push(gndBandTop, gndBandTop + gndBandH); // connector row + GND row
    return [...new Set(ys.map(y => Math.round(y)))].sort((a, b) => a - b);
  })() : [];
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`,
    `<title>${esc(state.part)}${subtitle ? " — " + esc(subtitle) : ""} pinout (${esc(state.pkg)})</title>`, GRAD, THEME_DEFS,
    `<rect x="${cropX0}" y="0" width="${cropW0}" height="${H}" fill="${THEME.bg}"/>`,
    themeDecor(cropX0, cropW0, H, titleY + subtitleExtra, notebookLines, { bandTop, contentBottom })];
  { const left = THEME.title.align === "left";
    const fam = THEME.title.font === "serif" ? "Georgia,serif"
      : THEME.title.font === "mono" ? MONO : fontOf(state, 'title');
    out.push(`<text x="${left ? (cropFlush ? cropLeft + sideMargin : contentX) : titleCx}" y="${titleY}" text-anchor="${left ? "start" : "middle"}" font-family="${fam}" ${textAttrs(state,'title')} font-size="${titleFs}" fill="${THEME.ink}" letter-spacing="-3">${esc(state.part)}</text>`);
    if (subtitle) {
      const subFam = THEME.title.font ? fam : fontOf(state, 'subtitle');
      out.push(`<text data-subtitle="1" x="${left ? (cropFlush ? cropLeft + sideMargin : contentX) : titleCx}" y="${(titleY + subtitleExtra).toFixed(1)}" text-anchor="${left ? "start" : "middle"}" font-family="${subFam}" ${textAttrs(state,'subtitle')} font-size="${subtitleFs}" fill="${THEME.muted}">${esc(subtitle)}</text>`);
    } }
  const leadMap = []; // [pin n, lead Y] for the editor alignment readout
  let tabDx = 0; // extra band width a tab plate needs
  // Header post geometry (unification completion, 2026-12-24):
  // a pin's post sits in its PHYSICAL column — headerColumns'
  // left list is column 0, its right list column 1 (sequential
  // numbering: pins 1..positions in column 0, the rest in column
  // 1; a 1-row header's single column is column 0, centred) —
  // drawn at that column's cell of the body across-axis, mirrored
  // at k >= 2 (the half-turn steps), where the part's own
  // left-right axis points back across the chart body. ONE helper
  // serves drawPin's leader anchor, the L/R body cells and the
  // T/B body cells, so a post and its pin's leader can never
  // disagree about where the post is, at any orientation.
  const hdrColOf = pin => !hdr || hdr.rows === 1 ? 0
    : hdr.numbering === "sequential" ? (pin.n <= hdr.positions ? 0 : 1)
    : (pin.n % 2 === 1 ? 0 : 1);
  const hdrDrawColOf = pin => ORIENT.k >= 2
    ? (hdr.rows - 1 - hdrColOf(pin)) : hdrColOf(pin);
  const drawPin = (pin, i, side) => {
    const lines = linesOf(pin);
    const leadIdx = Math.max(0, lines.findIndex(l => l.badges.length));
    // (The package tab is NOT drawn here: it is drawing, not a
    // pin — see the tab plate step after the band groups below.)
    const pinDx = 0;
    let top = sideTop[side][i] + 8;
    const bx0 = side === "L" ? contentX : W - bandEndL, bx1 = side === "L" ? bandEndL : W - contentX;
    // badge reserve = longest badge run anywhere; no badges, no reserve:
    // function columns move right up beside the lead
    // one gap everywhere: badge-badge, badge-function, function-function,
    // function-comment all = PITCH-CHIP_W (14)
    const fnX = col => (side === "L"
      ? fn0 - col * PITCH()
      : W - (fn0 - col * PITCH()) - CHIP_W) + pinDx;
    lines.forEach((ln, li) => {
      const fill = lines.length > 1 && li % 2 === 0 ? THEME.bandAlt : THEME.band;
      const cols = Math.max(1, ln.fns.reduce((m,f)=>Math.max(m,f.col+1),0));
      const cw = ln.comment ? CHIP_W + 14 : 0;
      const ext = Math.max((bandEndL - fn0 - CHIP_W) + CHIP_W + (cols - 1) * PITCH() + cw + 14, badgeReserve * BP + 60);
      // Band centring R1: the strip spans the symmetrised
      // natural length (stripLen), NOT the full content width —
      // a wider title/spec/brand row no longer stretches the
      // bands.
      const ex0 = (side === "L" ? bandEndL - stripLen : W - bandEndL) + pinDx,
            ex1 = (side === "L" ? bandEndL : W - bandEndL + stripLen) + pinDx;
      if (state.showPinBands !== false) out.push(`<rect x="${ex0.toFixed(0)}" y="${(top+li*LINE_H).toFixed(0)}" width="${(ex1-ex0).toFixed(0)}" height="${LINE_H}" fill="${fill}"${THEME.bandStroke ? ` stroke="${THEME.bandStroke}" stroke-width="2"` : ""}/>`);
      const cy = top + li * LINE_H + LINE_H / 2;
      ln.badges.forEach((b, j) => { if (b.badgeSpacer) return; out.push(badge(
        (side === "L" ? badge0 - j * BP
                     : W - badge0 + j * BP) + pinDx, cy, b)); }); // definition order from pin outward
      let lastCol = -1;
      for (const fn of ln.fns) {
        lastCol = Math.max(lastCol, fn.col);
        if (fn.spacer) continue;
        usedCats.add(fn.cat);
        out.push(chip(fnX(fn.col), cy, fn, query && !(fn.label.toLowerCase().includes(query) || (fn.cat||"").toLowerCase().includes(query))));
      }
      if (ln.comment) {
        // x: the comment column is the next function column out;
        // the old copy's + CHIP_W - w term was 0 (w = CHIP_W).
        out.push(commentChip(fnX(lastCol + 1), cy, pin, ln.comment));
      }
    });
    const ly = sideLead[side][i];
    leadMap.push([pin.n, Math.round(ly)]);
    const stubH = 40;
    // Stub pin number is always #111: it sits on the lead (every
    // theme/user lead colour is light), not on the page background.
    // Theme ink there was white-on-white in Neon (1.00:1).
    if (hdr) {
      // Header/socket cells: no lead stubs, circled number in the gap
      // with a short leader to the cell. (Image Replace mode is NOT
      // here any more: it draws the normal stub + number below, and
      // no anchor dots or leader lines anywhere.)
      // The leader lands on the pin's own post: its drawn
      // column's fraction of the body — at k = 0 the historic
      // 0.25 / 0.75 column centres, at the half-turn step the
      // mirrored fractions the turned posts occupy.
      const ax = pkgX + pkgW * (hdrDrawColOf(pin) + 0.5) / hdr.rows, ay = ly;
      if (!pinShown) return { top, lines }; // slot already reclaimed above
      const nx = side === "L" ? bandEndL + 38 : W - bandEndL - 38;
      const bendX = side === "L" ? Math.min(ax, nx + Math.abs(ly - ay))
                                 : Math.max(ax, nx - Math.abs(ly - ay));
      leaderLines.push(`<polyline points="${nx},${ly} ${bendX.toFixed(0)},${ly} ${ax.toFixed(0)},${ay.toFixed(0)}" fill="none" stroke="${THEME.muted}" stroke-width="2.5"/>`);
      { const lbl = REDACT() && pin.n % 2 === 0 ? "█" : pinLabel(pin);
        numGlyphs.push(`<circle cx="${nx}" cy="${ly}" r="24" fill="${THEME.bg}" stroke="${THEME.muted}" stroke-width="2"/>` +
          `<text x="${nx}" y="${(ly + labelFs(lbl, 28) * .36).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="${labelFs(lbl, 28)}" fill="${THEME.ink}">${esc(lbl)}</text>`); }
      return { top, lines };
    }
    if (isQFN) {
      const midY0 = (gridTop + bodyBottom) / 2, R = pkgW / 2;
      let ex, ey;
      if (pin.n === 0) {
        // The centre-row fanout starts at the diamond's left
        // vertex — rotated by k with the part (design v3): at
        // 135° it starts at the top vertex, and so on. The
        // vertices are the true-rectangle corners (diaCorners);
        // for a square body they are the axis points below.
        const V = diaCorners(W / 2, midY0);
        const c = [V[0], V[3], V[2], V[1]][ORIENT.k % 4];
        ex = c[0]; ey = c[1];
      } else {
        // Diamond: the four true-rectangle corners. Square
        // family: the four body corners in the same walk order
        // (top-left -> bottom-left -> bottom-right -> top-right).
        const V = quadSquare
          ? [[pkgX, pkgTop], [pkgX, pkgBot], [pkgX + pkgW, pkgBot], [pkgX + pkgW, pkgTop]]
          : diaCorners(W / 2, midY0);
        [ex, ey] = padPoint(pin, V);
        // Rotation fix D3: in the square family, a pin drawn in
        // the band its pad belongs to takes the pad ON the band's
        // lead axis — the L/R pads share the band row's y — so
        // the leader below is one straight segment (bend offset
        // 0). Fanned pins (pad on another edge) keep the
        // corner-walk point above.
        if (bands4 && quadSquare) {
          const pe = padMap?.get(pin.n);
          if (pe && pe.edge === (side === "L" ? "left" : "right")) {
            ex = side === "L" ? pkgX : pkgX + pkgW;
            ey = ly;
          }
        }
      }
      // 45° out of the pad, then horizontal: pin numbers in one vertical column
      const nx = side === "L" ? bandEndL + 38 : W - bandEndL - 38;
      const bendX = side === "L" ? ex - Math.abs(ly - ey) : ex + Math.abs(ly - ey);
      const pts = `${nx},${ly} ${bendX.toFixed(0)},${ly} ${ex.toFixed(0)},${ey.toFixed(0)}`;
      const pLabel = REDACT() && pin.n % 2 === 0 ? "█" : pinLabel(pin);
      if (!pinShown) return { top, lines }; // fanout zone already reclaimed
      leaderLines.push(`<polyline points="${pts}" fill="none" stroke="${THEME.muted}" stroke-width="2.5"/>`);
      numGlyphs.push(`<circle cx="${nx}" cy="${ly}" r="24" fill="${REDACT() && pin.n % 2 === 0 ? "#111" : THEME.bg}" stroke="${THEME.muted}" stroke-width="2"/>` +
        `<text x="${nx}" y="${(ly+labelFs(pLabel, 28)*.36).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="${labelFs(pLabel, 28)}" fill="${REDACT() && pin.n % 2 === 0 ? "#fff" : THEME.ink}">${esc(pLabel)}</text>`);
      return { top, lines };
    }
    { const lbl = REDACT() && pin.n % 2 === 0 ? "█" : pinLabel(pin), lfs = labelFs(lbl, 30);
    if (isImg) {
      // Image type: NO leads — no stub rect anywhere. Pin numbers
      // use the QFP fanout style (same geometry as the isQFN
      // branch above): the number in a CIRCLE at the band edge
      // (circle centre in the stub slot, r 24), with a leader line
      // to the pin's row position on the area edge. The area-edge
      // point is (pkgX, ly) / (pkgX + pkgW, ly), so the QFP 45°
      // bend degenerates to a straight horizontal line. Drawn via
      // the leader/glyph collectors so circles + lines layer OVER
      // the photo, circles above their lines.
      const nx = side === "L" ? bandEndL + 38 : pkgX + pkgW + 38;
      const ex = side === "L" ? pkgX : pkgX + pkgW, ey = ly;
      const bendX = side === "L" ? ex - Math.abs(ly - ey) : ex + Math.abs(ly - ey);
      const pts = `${nx},${ly} ${bendX.toFixed(0)},${ly} ${ex.toFixed(0)},${ey.toFixed(0)}`;
      if (!pinShown) return { top, lines }; // number column already reclaimed
      leaderLines.push(`<polyline points="${pts}" fill="none" stroke="${THEME.muted}" stroke-width="2.5"/>`);
      numGlyphs.push(`<circle cx="${nx}" cy="${ly}" r="24" fill="${REDACT() && pin.n % 2 === 0 ? "#111" : THEME.bg}" stroke="${THEME.muted}" stroke-width="2"/>` +
        `<text x="${nx}" y="${(ly+labelFs(lbl, 28)*.36).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="${labelFs(lbl, 28)}" fill="${REDACT() && pin.n % 2 === 0 ? "#fff" : THEME.ink}">${esc(lbl)}</text>`);
      return { top, lines };
    }
    // Normal packages: stub + number drawn with the pin (the
    // Image-type branch above already returned). The number sits
    // ON the lead (a lead has no circle). Hidden: NO lead at
    // all — the stub is not drawn and the slot above has
    // already collapsed to one gap, so the band and function
    // blocks close up to the body (Mingjie 2026-12-24: "no pin
    // number no lead"). The stub rect itself collects in
    // pinStubs (flushed before the body — the shared paint
    // order), its number glyph rides with it.
    const stubGlyph = `<text x="${(side === "L" ? bandEndL + stubW / 2 : pkgX + pkgW + stubW / 2).toFixed(0)}" y="${(ly+lfs*.36).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="${lfs}" fill="#111">${esc(lbl)}</text>`;
    if (pinShown) {
      if (side === "L")
        pinStubs.push(`<rect x="${bandEndL.toFixed(0)}" y="${ly-stubH/2}" width="${stubW}" height="${stubH}" fill="${THEME.lead || leadFill(state)}"/>` + stubGlyph);
      else
        pinStubs.push(`<rect x="${(pkgX+pkgW).toFixed(0)}" y="${ly-stubH/2}" width="${stubW}" height="${stubH}" fill="${THEME.lead || leadFill(state)}"/>` + stubGlyph);
    } }
    return { top, lines };
  };
  // Paint order for the circle + leader construction (Mingjie
  // 2026-12-24, the layering fix): leader LINES collect in
  // leaderLines, number CIRCLES + their texts in numGlyphs, and
  // the two flush in that order near the end of the chart — so a
  // circle always paints ABOVE its leader and the line visually
  // terminates exactly at the circle's edge. (Before this, T/B
  // leaders flushed after the band groups and painted through
  // their circles, which read as inconsistent line lengths.)
  // One shared rule for every call site: drawPin's header / QFN /
  // Image branches, drawBandTB, and the Pin 0 glyph.
  // The same discipline one layer down (Mingjie 2026-12-24,
  // body-layer fix): pin STUBS collect in pinStubs — drawPin's
  // L/R stubs and drawBandTB's T/B stubs alike — and flush
  // immediately BEFORE the body, so the body paints ABOVE the
  // pins on every side at every step. Before this, the L/R
  // stubs happened to precede the body (drawPin runs first)
  // while the T/B stubs rode inside the band groups emitted
  // after it, so at 0°/180° the body lay UNDER the pins and at
  // 90°/270° above them; now the order is one construction,
  // not an accident of call order. (drawBandTB is therefore
  // invoked before the body below, and its band groups are
  // emitted at their usual place after it.)
  const leaderLines = [], numGlyphs = [], pinStubs = [];
  const drawn = {};
  left.forEach((p,i) => { if (p) drawn[p.n] = drawPin(p,i,"L"); });
  right.forEach((p,i) => { if (p) drawn[p.n] = drawPin(p,i,"R"); });
  if (gndBottom && !bands4) { // rule-1 EP, horizontal: narrow
    // band row, solid line, circled 0 on the line (drawn below)
    const chips = gndChips;
    const totalW = chips.length * PITCH() - GAP;
    if (state.showPinBands !== false)
      out.push(`<rect data-pin0-band="1" x="${(W/2 - totalW/2 - 14).toFixed(0)}" y="${gndBandTop.toFixed(0)}" width="${totalW + 28}" height="${LINE_H}" fill="${THEME.band}"/>`);
    chips.forEach((fn, i) =>
      out.push(chip(W/2 - totalW/2 + i * PITCH(), gndCy, fn,
        query && !(fn.label.toLowerCase().includes(query) || (fn.cat||"").toLowerCase().includes(query)))));
    // No lead: solid connector body bottom -> circle centre
    // (below) and circled 0 in the connector row when numbers
    // are shown — hidden numbers reclaim the slot and draw
    // neither circle nor line, like the L/R pins.
  }
  // ---- rotated top/bottom bands (design v2) ----
  // Each horizontal band is drawn in the canonical local frame
  // of the vertical band it rotates from — the bottom band in
  // LEFT-band form (body edge at local x = 0, outward = -x, axis
  // = +y from the band start), the top band in RIGHT-band form
  // (outward = +x) — using the T/B slot geometry (tbFnDist /
  // tbBadgeDist / tbStubW: the body-edge DISTANCES of the fn0 /
  // badge0 / stubW geometry of the vertical bands, so later
  // re-basing of the absolute anchors cannot move the band's
  // contents), then the whole group is rotated -90 (90° CCW)
  // into place: local (x, y) -> (ox + y, edgeY - x).
  // Blocks come out vertical, text reads bottom-to-top, exactly
  // the rigid rotation of the L/R assembly. Leaders are the one
  // exception: their far endpoint is the pin's physical point in
  // chart coordinates (a diamond pad for quad parts; the edge
  // point at the pin's own axis position for module parts, where
  // the pair pitch IS the physical pitch), so they are drawn in
  // chart space with the rotated leader construction — a
  // perpendicular run out of the number circle, then a 45°
  // diagonal onto the point.
  const drawBandTB = (lay, side, oxOverride = null, bandOverride = null) => {
    const band = bandOverride ?? (side === "B" ? bands4.bottom : bands4.top);
    const edgeY = side === "B"
      ? bodyBot() : pkgTop;
    // Edge-anchored bands anchor at the body edge (the EP
    // overlay consumes no slot, so no shift remains); centred
    // (QFN) bands centre on the canvas. Keep Ratio: the band's
    // whole field centres on the true body instead of anchoring
    // at its left edge. The rule-1 EP band passes an explicit
    // ox that centres its one slot on the body centre.
    const ox = oxOverride ?? (isQFN ? Math.round(W / 2 - lay.len / 2)
      : useRatio ? pkgX + (pkgW - lay.len) / 2
      : pkgX - (side === "B" ? epSlotB : 0));
    const sgn = side === "B" ? -1 : 1; // local outward sign
    const chipX = col => sgn < 0
      ? -tbFnDist - col * PITCH()
      : tbFnDist - CHIP_W + col * PITCH();
    const badgeCx = j => sgn < 0
      ? -tbBadgeDist - j * BP : tbBadgeDist + j * BP;
    const circCx = sgn < 0 ? 38 - tbStubW : tbStubW - 38;
    const parts = [], glyphs = [];
    for (const e of lay.entries) {
      const pin = e.pin, lines = e.lines;
      // (The package tab is NOT drawn here: it is drawing, not a
      // pin — see the tab plate step after the band groups below.
      // A tab package's tab band simply has no entries.)
      const stripX = sgn < 0 ? -lay.ext : tbStubW;
      const stripW = Math.max(0, lay.ext - tbStubW);
      lines.forEach((ln, li) => {
        const fill = lines.length > 1 && li % 2 === 0 ? THEME.bandAlt : THEME.band;
        if (state.showPinBands !== false)
          parts.push(`<rect x="${stripX.toFixed(0)}" y="${(e.top + 8 + li * LINE_H).toFixed(0)}" width="${stripW.toFixed(0)}" height="${LINE_H}" fill="${fill}"${THEME.bandStroke ? ` stroke="${THEME.bandStroke}" stroke-width="2"` : ""}/>`);
        const cy = e.top + 8 + li * LINE_H + LINE_H / 2;
        ln.badges.forEach((b, j) => { if (b.badgeSpacer) return;
          // Badges always upright: the band group below rotates
          // -90, so the badge glyph counter-rotates +90 about its
          // own centre (the pin numbers in this band do the same).
          parts.push(badge(badgeCx(j), cy, b, 90)); });
        let lastCol = -1;
        for (const fn of ln.fns) {
          lastCol = Math.max(lastCol, fn.col);
          if (fn.spacer) continue;
          usedCats.add(fn.cat);
          parts.push(chip(chipX(fn.col), cy, fn,
            query && !(fn.label.toLowerCase().includes(query) || (fn.cat || "").toLowerCase().includes(query))));
        }
        if (ln.comment) {
          parts.push(commentChip(chipX(lastCol + 1), cy, pin, ln.comment));
        }
      });
      // number (+ leader, leadless only) for the pin's lead line
      const lbl = REDACT() && pin.n % 2 === 0 ? "█" : pinLabel(pin);
      const ccx = ox + e.lead;
      const ccy = side === "B" ? edgeY + tbStubW - 38 : pkgTop - tbStubW + 38;
      let px, py;
      if (isQFN) {
        // Square family (design v3): the pad sits on the
        // straight body edge, from the rotated physical
        // assignment — the corner walk (top-left -> bottom-left
        // -> bottom-right -> top-right) is the diamond vertex
        // walk mapped onto the axis-aligned body.
        const C = [[pkgX, pkgTop], [pkgX, pkgBot],
                   [pkgX + pkgW, pkgBot], [pkgX + pkgW, pkgTop]];
        // Pin 0 has no pad in the map (its pad is the centre
        // pad): its leader takes the body-edge point on its own
        // axis, like a pin whose pad sits on this band's edge.
        const pp = padPoint(pin, C);
        if (pp) [px, py] = pp; else { px = ccx; py = edgeY; }
        // Rotation fix D3: a pin whose pad sits on this band's
        // own edge takes the pad exactly on the band's lead
        // axis (px = ccx, py = edgeY), so the leader below is
        // one straight segment. Fanned pins (pad on another
        // edge) keep the corner-walk point and its 45° jog.
        const pe = padMap?.get(pin.n);
        if (pe && pe.edge === (side === "B" ? "bottom" : "top")) { px = ccx; py = edgeY; }
      } else { px = ccx; py = edgeY; }
      // Rotation fix: pin numbers read UPRIGHT on every side —
      // the band group's -90° rotation would otherwise turn the
      // number text sideways, so the text counter-rotates +90°
      // about its own centre (the glyph centre lands exactly on
      // the number centre, verified geometrically).
      if (tbLeaded) {
        // The DIP fix: this edge HAS leads, so the T/B band
        // draws the same construction as the L/R bands — the
        // lead stub in the slot (local x from the body edge to
        // tbStubW, 40 tall on the pin's lead axis, the L/R
        // stub's exact dimensions) with the number ON it, in
        // #111 like every on-lead number. No circle, no leader.
        // The stub itself collects in pinStubs, wrapped in this
        // band's own group transform, and flushes BEFORE the
        // body (the shared paint order); its glyph stays in
        // parts, above the body like every pin number. Hidden:
        // no lead at all (the no-number-no-lead ruling) — no
        // stub, no glyph, the slot already collapsed to 14.
        if (pinShown) {
          const lx = sgn < 0 ? -tbStubW : 0;
          pinStubs.push(`<g transform="translate(${ox} ${edgeY}) rotate(-90)"><rect x="${lx}" y="${(e.lead - 20).toFixed(1)}" width="${tbStubW}" height="40" fill="${THEME.lead || leadFill(state)}"/></g>`);
          if (lbl) {
            const ncx = sgn < 0 ? -tbStubW / 2 : tbStubW / 2;
            parts.push(`<text x="${ncx}" y="${(e.lead + labelFs(lbl, 30) * .36).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="${labelFs(lbl, 30)}" fill="#111" transform="rotate(90 ${ncx} ${e.lead})">${esc(lbl)}</text>`);
          }
        }
      } else if (pinShown) {
        // Leadless edge: circle + leader, the circle in the
        // standard slot (centre 38 from the body edge). Circle +
        // text go to the glyph collector (paint above every
        // leader line); the leader goes to the line collector.
        const numRot = ` transform="rotate(90 ${circCx} ${e.lead})"`;
        glyphs.push(`<circle cx="${circCx}" cy="${e.lead}" r="24" fill="${REDACT() && pin.n % 2 === 0 ? "#111" : THEME.bg}" stroke="${THEME.muted}" stroke-width="2"/>` +
          `<text x="${circCx}" y="${(e.lead + labelFs(lbl, 28) * .36).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="${labelFs(lbl, 28)}" fill="${REDACT() && pin.n % 2 === 0 ? "#fff" : THEME.ink}"${numRot}>${esc(lbl)}</text>`);
        const bendY = side === "B"
          ? Math.min(ccy, py + Math.abs(px - ccx))
          : Math.max(ccy, py - Math.abs(px - ccx));
        leaderLines.push(`<polyline points="${ccx.toFixed(0)},${ccy.toFixed(0)} ${ccx.toFixed(0)},${bendY.toFixed(0)} ${px.toFixed(0)},${py.toFixed(0)}" fill="none" stroke="${THEME.muted}" stroke-width="2.5"/>`);
      }
    }
    if (glyphs.length)
      numGlyphs.push(`<g data-band4="${side}" transform="translate(${ox} ${edgeY}) rotate(-90)">${glyphs.join("")}</g>`);
    return `<g data-band4="${side}" transform="translate(${ox} ${edgeY}) rotate(-90)">${parts.join("")}</g>`;
  };
  let bandGroupB = "", bandGroupT = "";
  if (bands4) {
    if (tbLayout.bottom) bandGroupB = drawBandTB(tbLayout.bottom, "B");
    if (tbLayout.top) bandGroupT = drawBandTB(tbLayout.top, "T");
  }
  // The package TAB plate — drawing, not a pin (tabEdge above):
  // centred on the body on its declared edge, collected in
  // pinStubs (it abuts the body like a stub; the body paints
  // above the shared edge). No number, no band strip, no
  // function blocks, and it does NOT follow the pin-number
  // switch — it is package furniture, like the body itself
  // (under the old tab-pin model, hiding pin numbers hid the
  // plate too; that coupling is gone). Through-hole: the plate
  // fills the strip applyTabBody took off the body, its hole a
  // true cutout (evenodd path, as in the footprint), q measured
  // from the plate's outer edge. SMD: a plain plate one stub
  // long (76, the shown stubW), tabW along the edge.
  if (tabPlateDraw) {
    const w = pkg.tabL * gapK, h = pkg.tabW * gapK,
          r = pkg.tabHole ? pkg.tabHole * gapK / 2 : 0,
          q = (pkg.tabHoleQ != null ? pkg.tabHoleQ : pkg.tabL / 2) * gapK,
          // tabPlastic (TO-220F): the plate is moulded over — it
          // takes the BODY fill, exactly the body's own expression,
          // so body + plate read as one plastic silhouette and the
          // hole stays a true cutout in it.
          fill = pkg.tabPlastic ? (THEME.body || pkgFill(state)) : (THEME.lead || leadFill(state));
    if (tabEdge === "left" || tabEdge === "right") {
      const plateX = tabEdge === "left" ? pkgX - w : pkgX + pkgW;
      const holeCx = tabEdge === "left" ? plateX + q : plateX + w - q;
      const ly = (pkgTop + pkgBot) / 2;
      pinStubs.push(`<path d="M ${plateX.toFixed(1)} ${(ly - h / 2).toFixed(1)} h ${w.toFixed(1)} v ${h.toFixed(1)} h ${(-w).toFixed(1)} Z` +
        (r ? ` M ${(holeCx - r).toFixed(1)} ${ly.toFixed(1)} a ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0 a ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0` : "") +
        `" fill-rule="evenodd" fill="${fill}"/>`);
    } else {
      // The transposed poses: the plate in the band frame (the
      // old tabTB emission form — a rotate(-90) group on the
      // body edge, local x outward, local y along the edge),
      // centred on the body's along-edge centre (pkgW / 2: the
      // lone tab pin's lead sat exactly there).
      const edgeY = tabEdge === "top" ? pkgTop : pkgBot;
      const x0 = tabEdge === "top" ? 0 : -w,
            holeX = (tabEdge === "top" ? 1 : -1) * (w - q),
            y0 = pkgW / 2 - h / 2;
      pinStubs.push(`<g transform="translate(${pkgX.toFixed(1)} ${edgeY.toFixed(1)}) rotate(-90)"><path d="M ${x0.toFixed(1)} ${y0.toFixed(1)} h ${w.toFixed(1)} v ${h.toFixed(1)} h ${(-w).toFixed(1)} Z` +
        (r ? ` M ${(holeX - r).toFixed(1)} ${(pkgW / 2).toFixed(1)} a ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0 a ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0` : "") +
        `" fill-rule="evenodd" fill="${fill}"/></g>`);
    }
  } else if (tabSmdDraw) {
    const t = pkg.tabW * gapK, L = 76,
          fill = pkg.tabPlastic ? (THEME.body || pkgFill(state)) : (THEME.lead || leadFill(state));
    if (tabEdge === "left" || tabEdge === "right") {
      const x = tabEdge === "left" ? pkgX - L : pkgX + pkgW;
      const ly = (pkgTop + pkgBot) / 2;
      pinStubs.push(`<rect x="${x.toFixed(1)}" y="${(ly - t / 2).toFixed(1)}" width="${L}" height="${t.toFixed(1)}" fill="${fill}"/>`);
    } else {
      const cx = pkgX + pkgW / 2;
      const y = tabEdge === "top" ? pkgTop - L : pkgBot;
      pinStubs.push(`<rect x="${(cx - t / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${t.toFixed(1)}" height="${L}" fill="${fill}"/>`);
    }
  }
  // Pin stubs flush HERE — pins first, the body paints above
  // them (the shared paint order; see pinStubs above).
  out.push(...pinStubs);
  // package body (+ IC image overlay/replace, header/socket cells)
  const midY = (pkgTop + pkgBot) / 2;
  const bodyShape = quadDiamond
    ? `<polygon points="${diaPoly(W / 2, midY)}" fill="${pkgFill(state)}"/>`
    : /^DIP/i.test(state.pkg) || pkg.id === "DIP"
      ? (() => { const nr = dipNotchRMm(_bw) * (flatOdd ? (pkgBot - pkgTop) / _bw : pkgW / _bw);
          // The notch is part of the rigid body (design v3): at
          // k = 0 it sits on the top edge (historic path); the
          // other quarter turns are the same notch rotated onto
          // the right (k = 1), bottom (k = 2) and left (k = 3)
          // edges, all arcs drawn with sweep 0 like the original.
          const cxm = pkgX + pkgW / 2, cym = midY;
          const d = ORIENT.k === 1
            ? `M ${pkgX} ${pkgTop} H ${pkgX+pkgW} V ${cym-nr} A ${nr} ${nr} 0 0 0 ${pkgX+pkgW} ${cym+nr} V ${pkgBot} H ${pkgX} Z`
            : ORIENT.k === 2
            ? `M ${pkgX+pkgW} ${pkgBot} H ${cxm+nr} A ${nr} ${nr} 0 0 0 ${cxm-nr} ${pkgBot} H ${pkgX} V ${pkgTop} H ${pkgX+pkgW} Z`
            : ORIENT.k === 3
            ? `M ${pkgX+pkgW} ${pkgBot} H ${pkgX} V ${cym+nr} A ${nr} ${nr} 0 0 0 ${pkgX} ${cym-nr} V ${pkgTop} H ${pkgX+pkgW} Z`
            : `M ${pkgX} ${pkgTop} H ${W/2-nr} A ${nr} ${nr} 0 0 0 ${W/2+nr} ${pkgTop} H ${pkgX+pkgW} V ${pkgBot} H ${pkgX} Z`;
          return `<path d="${d}" fill="${THEME.body || pkgFill(state)}"${state.style?.pkgColor === "#f5f5f5" && !THEME.body ? ` stroke="${THEME.muted}" stroke-width="2.5"` : ""}/>`; })()
      : `<rect x="${pkgX}" y="${pkgTop}" width="${pkgW}" height="${pkgBot-pkgTop}" fill="${THEME.body || pkgFill(state)}"${state.style?.pkgColor === "#f5f5f5" && !THEME.body ? ` stroke="${THEME.muted}" stroke-width="2.5"` : ""}/>`;
  const pin1Dot = (() => {
    // One dot rule for every package (pin1DotDiaMm above): the
    // historic fixed r14 at a fixed 34 px inset is gone; DIPs gain
    // the same dot beside the notch, headers keep their triangle
    // marker instead. Drawn as the shaded dimple.
    const diaMm = pin1DotDiaMm(Math.min(_bw, _bl));
    if (quadDiamond) {
      // Pin 1's corner is a diamond VERTEX (the vertex cycle walks
      // L -> T -> R -> B with k, in diaCorners order [L, B, R, T]).
      // The centre sits on the bisector toward the body centre,
      // far enough in that its perpendicular distance to BOTH
      // edges at the vertex is PIN1_DOT_INSET radii — the same
      // construction as the axis-aligned corners below. A
      // rectangle's corner angle is 90°, so the centre lies
      // INSET * r / sin(45°) = INSET * r * sqrt(2) from the vertex
      // along the bisector. (The old position used fixed pixel
      // insets — 26 px and pkgW/28 — which put the centre ~0.5
      // radii from one edge, so the dot spilled off the body.)
      const r = diaMm / 2 * (pkgW / (Math.SQRT2 * Math.max(_bw, _bl)));
      const V = diaCorners(W / 2, midY);
      const v = [V[0], V[3], V[2], V[1]][ORIENT.k % 4];
      const ux = W / 2 - v[0], uy = midY - v[1], ul = Math.hypot(ux, uy);
      const d = PIN1_DOT_INSET * r * Math.SQRT2;
      return dimpleDot(v[0] + ux / ul * d, v[1] + uy / ul * d, r);
    }
    if (hdr) return "";
    // The radius scale comes from the axis that carries _bl,
    // read on the axis itself: at a flat odd quarter turn the
    // body transposes, so that axis is pkgW; under Keep Ratio the
    // body is true-mm and the axis is the body height (pkgW there
    // is post-adjusted — clamped by widthFor, shrunk by the TO
    // tab correction — so pkgW / _bw misreads it: a DIP-14's dot
    // inflated 3x at 0°/180°, a TO-220's shrunk to 9/15 at 90°).
    // With Keep Ratio off the body is stack-built and the historic
    // pkgW / _bw convention stands at the untransposed steps.
    const r = diaMm / 2 * (flatOdd ? pkgW / _bl
      : useRatio ? (pkgBot - pkgTop) / _bl
      : pkgW / _bw), off = PIN1_DOT_INSET * r;
    const c = [[pkgX+off, pkgTop+off], [pkgX+pkgW-off, pkgTop+off],
      [pkgX+pkgW-off, pkgBot-off], [pkgX+off, pkgBot-off]][ORIENT.k % 4];
    return dimpleDot(c[0], c[1], r);
  })();
  const silkAng = ((silkRot + 90 * ORIENT.k - (quadDiamond ? 45 : 0)) % 360 + 360) % 360;
  const silkText = `<g transform="rotate(${silkAng} ${W/2 + bodyCxShift} ${midY})">` +
    silk.map((m,i) => `<text x="${W/2 + bodyCxShift}" y="${(midY + (i-(silk.length-1)/2)*silkFs*1.25 + silkFs*.36).toFixed(0)}" text-anchor="middle" font-family="${fontOf(state,'silk','Mono')}" ${textAttrs(state,'silk')} font-size="${silkFs.toFixed(0)}" fill="${THEME.body ? "#ffffff" : silkFill(state)}">${esc(m)}</text>`).join("") +
    `</g>`;
  if (hdr) {
    // Strip = union of pitch cells, symmetric end margins; square
    // gold post (header) or dark slot opening (socket) centred in
    // each cell. Female = Pin Socket; slot = the opening only.
    let cells = "";
    const cellW = pkgW / hdr.rows, cellH = (pkgBot - pkgTop) / hdr.rows,
      post = Math.min(flatOdd ? cellH : cellW, LINE_H) * 0.42;
    // Cells are per pin, not a rigid grid: each post/slot sits at
    // its pin's own position from the unified geometry — beside
    // its band row on the L/R bands (sideLead = that side's own
    // stack + its cumulative gap offset, the same Y the pin's
    // leader line lands on) and at its band axis position on the
    // T/B bands (the tbLayout lead, the same X the band's number
    // circle sits on) — across the body in the pin's drawn column
    // (hdrDrawColOf). A gap in either header column moves its
    // cells with its pins, at every orientation.
    const cellAt = (cx, cy) => hdr.kind === "socket"
      ? `<rect x="${cx-post/2}" y="${cy-post/2}" width="${post}" height="${post}" fill="#111" stroke="${THEME.lead || leadFill(state)}" stroke-width="4"/>`
      : `<rect x="${cx-post/2}" y="${cy-post/2}" width="${post}" height="${post}" fill="${THEME.lead || leadFill(state)}" stroke="#8a6d1f" stroke-width="2"/>`;
    for (let r = 0; r < Math.max(left.length, right.length); r++)
      for (const side of ["L", "R"]) {
        const p = (side === "L" ? left : right)[r];
        if (p) cells += cellAt(pkgX + cellW * (hdrDrawColOf(p) + 0.5),
          sideLead[side][r]);
      }
    if (bands4) for (const lay of [tbLayout?.top, tbLayout?.bottom])
      if (lay) for (const e of lay.entries) cells += cellAt(
        pkgX + e.lead, pkgTop + cellH * (hdrDrawColOf(e.pin) + 0.5));
    // The pin-1 marker turns with the part (unification
    // completion): the same corner triangle, in the corner pin
    // 1's cell occupies at this step — top-left at k = 0, then
    // clockwise (top-right, bottom-right, bottom-left), the
    // pin1Dot corner cycle every other package follows.
    const mc = [[pkgX + 6, pkgTop + 6, "h26 l-26 26"],
                [pkgX + pkgW - 6, pkgTop + 6, "h-26 l26 26"],
                [pkgX + pkgW - 6, pkgBot - 6, "h-26 l26 -26"],
                [pkgX + 6, pkgBot - 6, "h26 l-26 -26"]][ORIENT.k % 4];
    const marker = hdr.pin1
      ? `<path d="M${mc[0]} ${mc[1]} ${mc[2]} Z" fill="${silkFill(state)}"/>` : "";
    out.push(bodyShape + cells + marker +
      (img ? imageEl(img, pkgX, pkgTop, pkgW, pkgBot - pkgTop) : "") +
      (img?.marking === "hidden" ? "" : silkText));
  } else if (isImg) {
    // Image area: Width x k pt wide by Length x k pt tall (the one
    // mm scale — see imgK), top at the first band top. The area
    // rect IS the body for this type (drawn with or without a
    // photo); it is TRANSPARENT by default (no fill — the photo is
    // the body) unless a package colour is picked or the theme
    // forces a body colour. The image renders inside it per its
    // fit mode (Fit = height-driven here, see imageEl); marking
    // centres on the area.
    const areaH = imgAreaH, areaCy = pkgTop + areaH / 2;
    const areaRect = `<rect x="${pkgX}" y="${pkgTop}" width="${pkgW}" height="${areaH}" fill="${THEME.body || imgFill(state)}"${state.style?.pkgColor === "#f5f5f5" && !THEME.body ? ` stroke="${THEME.muted}" stroke-width="2.5"` : ""}/>`;
    const silkArea = img?.marking === "hidden" ? "" :
      `<g transform="rotate(${silkRot} ${W/2} ${areaCy})">` +
      silk.map((m,i) => `<text x="${W/2}" y="${(areaCy + (i-(silk.length-1)/2)*silkFs*1.25 + silkFs*.36).toFixed(0)}" text-anchor="middle" font-family="${fontOf(state,'silk','Mono')}" ${textAttrs(state,'silk')} font-size="${silkFs.toFixed(0)}" fill="${THEME.body ? "#ffffff" : silkFill(state)}">${esc(m)}</text>`).join("") +
      `</g>`;
    // The photo (fit invariant, see imgOdd above): imageEl
    // fits it in the PART's own frame — the unrotated area,
    // Width x Length at imgK — which is exactly the call the
    // classic pose (k = 0) makes, byte-identical there. At
    // k != 0 the part-frame element is then turned by the
    // orientation as a PURE TRANSFORM: rotated 90 x k about the
    // part-frame area centre and translated onto the chart
    // area's centre, so the displayed box is the exact
    // transpose (odd k) or half-turn (k = 2) of the classic
    // pose's box — same scale factor, same displayed pitch,
    // never re-measured off the screen-frame box. (The
    // footprint photo, footprintPhoto, uses the same
    // rotate-never-re-measure construction for its frame
    // change.)
    const imgElChart = !img ? ""
      : ORIENT.k === 0 ? imageEl(img, pkgX, pkgTop, pkgW, areaH, true)
      : (() => {
          const fw = state.pkgCustom.bodyW * imgK,
                fh = state.pkgCustom.bodyL * imgK;
          const el = imageEl(img, pkgX, pkgTop, fw, fh, true);
          if (!el) return "";
          const pcx = pkgX + fw / 2, pcy = pkgTop + fh / 2;
          const ccx = pkgX + pkgW / 2, ccy = pkgTop + areaH / 2;
          return `<g transform="translate(${(ccx - pcx).toFixed(1)} ${(ccy - pcy).toFixed(1)}) rotate(${90 * ORIENT.k} ${pcx.toFixed(1)} ${pcy.toFixed(1)})">${el}</g>`;
        })();
    out.push(areaRect + imgElChart + silkArea);
  } else if (img) {
    // Transparent artwork ON the drawn body (own marking /
    // internal structure); body colour shows through, clipped to
    // the body shape, marking over/under/hidden.
    const clip = quadDiamond
      ? `<polygon points="${diaPoly(W / 2, midY)}"/>`
      : `<rect x="${pkgX}" y="${pkgTop}" width="${pkgW}" height="${pkgBot-pkgTop}"/>`;
    // Fill modes fill the BODY box: on a 4-sided package that is
    // the diamond's bounding square (pkgW x pkgW at the body
    // centre), not the taller pin-band box — see imageEl.
    const fillBox = isQFN ? [pkgX, midY - pkgW / 2, pkgW, pkgW]
      : [pkgX, pkgTop, pkgW, pkgBot - pkgTop];
    const art = `<defs><clipPath id="icClip">${clip}</clipPath></defs>` +
      `<g clip-path="url(#icClip)">${imageEl(img, pkgX, pkgTop, pkgW, pkgBot - pkgTop, false, fillBox)}</g>`;
    out.push(bodyShape + pin1Dot +
      (img.marking === "under" ? silkText + art
       : img.marking === "hidden" ? art : art + silkText));
  } else {
    out.push(bodyShape + pin1Dot + silkText);
  }
  // The T/B band groups (a populated bottom band carries
  // Pin 0 itself, drawn by drawBandTB as its overlay entry).
  // Rule-1 EP (empty bottom): the horizontal row — connector
  // line first (under the bottom band), then the GND band row.
  const epX = W / 2;
  if (bands4) {
    if (gndBottom && pinShown) {
      const y0 = epAnchorY(); // the line TOUCHES the body (diamond: its vertex)
      // Numbers shown: the line ENDS at the circle's centre
      // (Mingjie 2026-12-24 13:07). Hidden: NO line at all —
      // the L/R pins draw no leader when numbers are off, so
      // the EP matches them; the reclaimed 14 slot stays
      // empty space (Mingjie 2026-12-24 13:12).
      const y1 = (bodyBot() + gndBandTop) / 2;
      out.push(`<line data-pin0-line="1" x1="${epX}" y1="${y0.toFixed(0)}" x2="${epX}" y2="${y1.toFixed(1)}" stroke="${THEME.muted}" stroke-width="2.5"/>`);
    }
    if (tbLayout.bottom) out.push(bandGroupB);
    if (tbLayout.top) out.push(bandGroupT);
    if (gndBottom) { // GND band chips, below the bottom band
      const chips = gndChips;
      const totalW = chips.length * PITCH() - GAP;
      if (state.showPinBands !== false)
        out.push(`<rect data-pin0-band="1" x="${(W/2 - totalW/2 - 14).toFixed(0)}" y="${gndBandTop.toFixed(0)}" width="${totalW + 28}" height="${LINE_H}" fill="${THEME.band}"/>`);
      chips.forEach((fn, i) =>
        out.push(chip(W/2 - totalW/2 + i * PITCH(), gndCy, fn,
          query && !(fn.label.toLowerCase().includes(query) || (fn.cat||"").toLowerCase().includes(query)))));
    }
  }
  // Leader lines flush BEFORE the number glyphs (the shared
  // paint-order rule): every leader line in the chart is now in
  // the document, and every circle + number text follows it.
  out.push(...leaderLines);
  if (gndBottom) {
    // Rule-1 EP glyph: circled 0 centred in the connector row
    // (the line's own midpoint, so it always sits ON the line).
    // Non-diamond the row is the unified 76 slot, so the centre
    // is exactly 38 below the body bottom — the L/R distance.
    // Diamond keeps its stack-anchored row (the exception), so
    // its centre is the midpoint of the stack row, still on the
    // line, which now runs from the diamond's bottom vertex.
    // Numbers shown: the circled 0 is drawn, centred in the
    // connector row, and the line ENDS at its centre (Mingjie
    // 2026-12-24 13:07). Numbers hidden: NO circle and NO
    // line — the slot has already reclaimed to 14 above and
    // stays empty, exactly like the L/R pins, whose leaders
    // are not drawn when numbers are off (13:12; this
    // supersedes the 12:47 always-circle rule and the 13:07
    // body -> band line for the numbers-off state). Rule 2's
    // overlay EP follows the toggle the same way.
    const midY0 = (bodyBot() + gndBandTop) / 2; // centre of the connector row
    if (pinShown) {
      const lbl0 = pinLabel(gndBottom), lfs0 = labelFs(lbl0, 30);
      numGlyphs.push(`<circle data-pin0-circle="1" cx="${epX}" cy="${midY0.toFixed(1)}" r="24" fill="${THEME.bg}" stroke="${THEME.muted}" stroke-width="2"/>` +
        `<text x="${epX}" y="${(midY0 + lfs0*.36).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="${lfs0}" fill="${THEME.ink}">${esc(lbl0)}</text>`);
      if (!bands4) // four-side: the line was pushed under the bottom band
        out.push(`<line data-pin0-line="1" x1="${W/2}" y1="${epAnchorY().toFixed(1)}" x2="${W/2}" y2="${midY0.toFixed(1)}" stroke="${THEME.muted}" stroke-width="2.5"/>`);
    }
  }
  out.push(...numGlyphs);
  if (showFoot)
    out.push(`<g transform="translate(${(footX + footBodyDx).toFixed(1)} ${(footY + footBodyDy).toFixed(1)}) scale(${footK})">` +
      // Grown-footer centring (ruling above): the footprint shifts
      // down inside its own group, so the group's translate stays
      // at footY (the footer top) exactly as in ungrown renders.
      (footOffY ? `<g transform="translate(0 ${(footOffY / footK).toFixed(3)})">` : "") +
      footprintGroup(pkg, pkg.id || state.pkg, Math.max(1, Math.ceil((pkg.pins || half * 2) / 2)),
        box.left, box.top, box.S,
        { lead:THEME.lead || leadFill(state), pkg:THEME.body || (pkg.img ? imgFill(state) : pkgFill(state)), silk:THEME.body ? "#ffffff" : silkFill(state), dim:THEME.dim || undefined }, footTurns) +
      // Image type: the chart's own footprint gains the photo
      // inside its dimensioned outline, via the same shared
      // footprintPhoto transform as the panel preview (toggleable
      // with the footprint, as the dimensions are).
      (pkg.img ? footprintPhoto(state, box, "footImgClip") : "") +
      (footOffY ? "</g>" : "") + "</g>");
  // Legend/spec: beside the package, vertically centred in the footer;
  // left origin and right edge are the exact content edges, centre is the
  // beside-area centre.
  items.forEach((it, i) => {
    const row = Math.floor(i / perRow), col = i % perRow;
    const rowCount = Math.min(perRow, items.length - row * perRow);
    const rowW = rowCount * PITCH() - GAP;
    const x = (lpos === "left" ? areaL : lpos === "right" ? areaR - rowW
                               : areaL + Math.max(0, (areaW - rowW) / 2)) + col * PITCH();
    const y = legendSpecY + row * (CHIP_H + GAP), cy = y + CHIP_H / 2;
    out.push(it.remap
      ? `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${CHIP_W}" height="${CHIP_H}" rx="${THEME.rx === "pill" ? CHIP_H/2 : THEME.rx}" fill="${THEME.bg}" stroke="${THEME.ink}" stroke-width="2.5" stroke-dasharray="7 5"/>` +
        `<text x="${(x+CHIP_W/2).toFixed(0)}" y="${(cy+BFS*.36).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="${BFS}" fill="${THEME.ink}">Remap</text>`
      : chip(x, cy, it, false, true));
  });
  const specTop = legendSpecY + (legendH ? legendH + SP.legendSpecGap : 0);
  const specX = lpos === "left" ? areaL : lpos === "right" ? areaR : (areaL + areaR) / 2;
  const specAnchor = lpos === "left" ? "start" : lpos === "right" ? "end" : "middle";
  specLines.forEach((line, i) =>
    out.push(`<text x="${specX.toFixed(0)}" y="${(specTop + specFs * 0.72 + i * specLineH).toFixed(1)}" text-anchor="${specAnchor}" font-family="${fontOf(state,'spec')}" ${textAttrs(state,'spec')} font-size="${specFs}" fill="${THEME.ink}">${esc(line)}</text>`));
  if (REDACT()) { // obvious red seals on top of the chart
    const stamp = (cx, cy, txt, rot) =>
      `<g transform="rotate(${rot} ${cx} ${cy})" opacity=".92"><rect x="${cx-300}" y="${cy-60}" width="600" height="120" fill="#c62828" fill-opacity=".08" stroke="#c62828" stroke-width="9"/><text x="${cx}" y="${cy+23}" text-anchor="middle" font-family="${MONO}" font-weight="700" font-size="66" letter-spacing="4" fill="#c62828">${txt}</text></g>`;
    const seal = (cx, cy, r, txt) =>
      `<g opacity=".92"><circle cx="${cx}" cy="${cy}" r="${r}" fill="#c62828" fill-opacity=".10" stroke="#c62828" stroke-width="8"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${r-22}" fill="none" stroke="#c62828" stroke-width="3.5"/>` +
      `<text x="${cx}" y="${cy-r*.28}" text-anchor="middle" font-size="${r*.62}" fill="#c62828">★</text>` +
      `<text x="${cx}" y="${cy+r*.42}" text-anchor="middle" font-family="${MONO}" font-weight="700" font-size="${Math.round(r*.30)}" letter-spacing="2" fill="#c62828">${txt}</text></g>`;
    out.push(`<g data-red-seals="1">` +
      stamp(cropX0 + cropW0 - 380, 150, "TOP SECRET", -7) +
      stamp(cropX0 + 360, H - 96, "EYES ONLY", 5) +
      seal(cropX0 + cropW0 - 190, H - 210, 118, "SEALED") +
      seal(cropX0 + 180, Math.round(H * .52), 96, "No. 50%") + `</g>`);
  }
  { // brand always: title row, cap-top aligned; side flexible (above)
    const base = titleY - (titleFs - brandFs) * 0.716;
    const hole = THEME.decor === "poster" ? "#0a1226" : THEME.decor === "postit" ? "#ffe082" : THEME.bg;
    out.push(`<g data-brand="1" data-brand-side="${brandLeftTitle ? "right" : "left"}" font-family="${FONT}">` +
      brandGroup(brandX, base, brandFs, { ink: THEME.ink, hole }) + `</g>`);
  }
  out.push("</svg>");
  // Crop: symmetric, side margin exactly spacing.side on both sides
  // (Notebook extends left for its dedicated binding margin, above).
  const cropX = cropLeft, cropW = cropRight - cropLeft;
  // The emitted content box describes the FINAL canvas. In a
  // one-sided (cropFlush) layout the crop above cuts the symmetric
  // canvas down to the body + margins, so the pre-crop
  // contentX/contentW describe a canvas that no longer exists:
  // data-content-w (3657 on the one-sided Micro-B shape) then
  // disagrees with the crop width the flush footer derives
  // data-foot-w from (cropW/6), and the box's right edge lands
  // past the crop. Emit the post-crop box instead — left edge
  // one side margin inside the crop, width the crop less both
  // margins — so the attributes mean the same thing in every
  // layout (the title-centre identity cx + cw/2 = titleCx holds
  // for flush parts too). Symmetric layouts never enter
  // cropFlush, and there the formulas reduce to exactly
  // contentX/contentW (cropLeft = contentX - sideMargin);
  // the Notebook theme never enters cropFlush either.
  // Accounting only: no painted geometry reads these values.
  const emitContentX = cropFlush ? cropLeft + sideMargin : contentX;
  const emitContentW = cropFlush ? cropW - 2 * sideMargin : contentW;
  out[0] = `<svg xmlns="http://www.w3.org/2000/svg" width="${cropW}" height="${H}" viewBox="${cropX} 0 ${cropW} ${H}"` +
    ` data-content-x="${emitContentX}" data-content-w="${emitContentW}" data-foot-w="${footW}"` +
    ` data-foot-x="${footX}" data-foot-y="${footY.toFixed(1)}" data-foot-box-w="${box.width.toFixed(1)}"` +
    ` data-area-l="${areaL}" data-area-r="${areaR}" data-silk-fs="${Math.round(silkFs)}"` +
    (gndBottom ? ` data-pin0-cy="${gndCy.toFixed(1)}" data-pin0-band-top="${gndBandTop.toFixed(1)}"` : "") +
    ` data-footer-h="${footerH.toFixed(1)}" data-legend-spec-y="${legendSpecY.toFixed(1)}"` +
    ` data-brand-fs="${brandFs.toFixed(1)}" data-brand-x="${brandX.toFixed(1)}" data-base-content-w="${baseContentW}"` +
    (leadMap.length ? ` data-lead-y="${leadMap.map(([n, y]) => n + ":" + y).join(",")}"` : "") +
    ` data-legend-spec-h="${legendSpecH.toFixed(1)}" data-chart-theme="${THEME.id}"` +
    ` data-subtitle-extra="${subtitleExtra.toFixed(1)}"${tabDx ? ` data-tab-dx="${tabDx.toFixed(1)}"` : ""}>`;
  return out.join("\n");
}
