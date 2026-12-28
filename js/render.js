// SVG renderer simulating the WCH-MCU-Pinouts PNG design language:
// category columns, overflow wrap lines, shared-pad sub-rows with the lead
// anchored on one sub-row, rich-text chips, badges, dimension inset, legend.
import { pkgById, DEFAULT_SETS, fallbackSet, activePins, pin0DefOf, pin0DefinedFor, pinHasContent, epPinOf } from "./data.js";
import { chartSides, chartBands, twoBandSides, physicalBands, attachSolvedBands, solveSideSequences, rotateSides, turnBands, rotateSideKeys, orientOf, bodyDimsOf, pitchMmOf, lineHeightPt, unitKFor, ratioCapable, solveBlockMetrics, solvePinLines, solveBadgeReserve, solveBadgeAnchors, solveNumberSlot, solveNumberFs, fitBlockFont, fitCommentFont, pin1DotDiaMm, dipNotchRMm, PIN1_DOT_INSET, DIM_FS, DIM_PAD, DIM_ARROW, DIM_TEXT, dimTextW, DIM_INK_H, DIM_LABEL_GAP, footprintBox, solvePadMap, padPointIn, solveTabElement, tabReachOf, solveTabPlate, solveChartFrame, solveFooter, solveInkExtent, solveBandLayout, solveTextMetrics, solveSilkMetrics, solveSilkPlacement, solveBrandReserve, solveBrandPlacement, fontClassOf, solveBodyBase, solveDiamondHalfH, diaCornersAt, diaPolyAt, solveTabBodyRect, solveBodyResize, footprintScaleOf, footprintLeadGrid, footprintTabSides, footprintTabSplit, pkgIsDip, sideLabelSlide, solveBottomRow, footprintHeaderCells, footprintHeaderDimsOf, footprintDipShoulder, footprintTabHole, footprintLeadRects, footprintPads, footprintBodyOf, footprintPin1Dot, footprintMarking, footprintDimsOf, SIDE_KEYS, pinDefOf, solvePinShape } from "./model.js";

import { DEFAULT_SPACING, svgViewBoxSize } from "./format.js";
import { parseLabelRuns, stripMarkup, labelMatches, labelWidth, runWidth } from "./markup.js";
import { themeByIndex, themeSetColor, mix } from "./themes.js";
import { brandGroup, brandExtent } from "./brand.js";
import { measureText, textStack } from "./measure.js";

const FONT = "'Noto Sans','Helvetica Neue',Arial,sans-serif";
const MONO = "'DejaVu Sans Mono',monospace";
export { footprintBox };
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
// Markup-aware text for the three SVG surfaces (chip, badge,
// commentChip): ONE builder, no per-surface markup code (B42 §3.2).
// A label with no over/sub run returns exactly the pre-markup output
// (a single <text>, no lines) — that fast path is what keeps every
// existing render byte-identical. Otherwise subscript runs become
// <tspan>s (70% size, 0.24em drop, baseline restored after each)
// and every maximal overline span gets an explicit SVG <line> —
// never CSS overline, whose placement differs across renderers.
// Line geometry (§3.3): the shared ADV metric, lineY = cy − 0.46·fs
// (0.10·fs clear of the 0.72·fs cap height over the baseline at
// cy + 0.36·fs), stroke-width 0.065·fs. openAttrs is the <text>
// element's full attribute string; centreX must be the same centre
// value the <text> itself carries, so the lines land on the glyphs
// the browser centred. spinTransform (badge counter-rotation) rides
// on the <text> for plain text, and on a wrapping <g> when markup
// is present, so glyphs and lines turn together.
const n2 = v => Math.round(v * 100) / 100;
function markupText(openAttrs, rawText, centreX, cy, fs, fill, spinTransform = "") {
  const runs = parseLabelRuns(rawText);
  const spinAttr = spinTransform ? ` transform="${spinTransform}"` : "";
  if (!runs.some(r => r.over || r.sub))
    return { text: `<text ${openAttrs}${spinAttr}>${esc(rawText)}</text>`, lines: "", marked: false };
  let inner = "", reset = false;
  for (const r of runs) {
    let seg = r.sub ? `<tspan dy="0.24em" font-size="70%">${esc(r.t)}</tspan>` : esc(r.t);
    if (reset) { seg = `<tspan dy="-0.24em">${seg}</tspan>`; reset = false; }
    if (r.sub) reset = true;
    inner += seg;
  }
  if (reset) inner += `<tspan dy="-0.24em"></tspan>`;
  const lineY = cy - 0.46 * fs, sw = n2(fs * 0.065);
  let x = centreX - labelWidth(runs, fs) / 2, lines = "";
  for (let k = 0; k < runs.length;) {
    if (!runs[k].over) { x += runWidth(runs[k], fs); k++; continue; }
    const x1 = x;
    while (k < runs.length && runs[k].over) { x += runWidth(runs[k], fs); k++; }
    lines += `<line x1="${n2(x1)}" y1="${n2(lineY)}" x2="${n2(x)}" y2="${n2(lineY)}" stroke="${fill}" stroke-width="${sw}" stroke-linecap="square"/>`;
  }
  const text = `<text ${openAttrs}>${inner}</text>`;
  if (spinTransform) return { text: `<g transform="${spinTransform}">${lines}${text}</g>`, lines: "", marked: true };
  return { text, lines, marked: true };
}
// Search dimming (B42 §4.1): ONE helper for all four band paths —
// a label matches on its stripped or raw form; the category keeps
// its plain comparison (categories are not markup text).
const fnDim = (fn, query) => query &&
  !(labelMatches(fn.label, query) || (fn.cat || "").toLowerCase().includes(query));
function chip(x, cy, fn, dim, legend = false) {
  const set = setOf(fn.cat);
  const { bg:fill, fg, edge } = themeSetColor(THEME, set);
  const redacted = REDACT() && !legend && stripMarkup(fn.label) !== "GND" && !redactKeep.has(fn._src || fn);
  const label = redacted ? "REDACTED" : fn.label;
  const dash = fn.kind === "r" ? ` stroke="${THEME.ink}" stroke-width="2.5" stroke-dasharray="7 5"` : "";
  const rx = THEME.rx === "pill" ? CHIP_H / 2 : THEME.rx;
  const fs = fitBlockFont(label, BFS, CHIP_W);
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
  // (markup lines anchor to the same rounded centre the <text> carries)
  const built = markupText(
    `x="${(x+CHIP_W/2).toFixed(0)}" y="${(cy+fs*.36).toFixed(0)}" text-anchor="middle" font-family="${BFONT}" ${textAttrs(STATE,'block')} font-size="${fs}" fill="${textFill}"`,
    label, Number((x + CHIP_W / 2).toFixed(0)), cy, fs, textFill);
  return `<g opacity="${dim ? .18 : 1}"${tilt}>${THEME.form === "glow" ? extra + shape : shape + extra}` +
    `${built.lines}${built.text}</g>`;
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
    ? `rotate(${counterRot} ${cx} ${cy})` : "";
  // With markup, markupText wraps text + overline lines in one
  // counter-rotated <g>; plain badges keep the transform on the
  // <text> itself, byte-identically (B42 §3.2 badge rule).
  const built = markupText(
    `x="${cx}" y="${(cy+bfs*.36).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="${bfs.toFixed(1)}" font-weight="700" fill="${redacted ? "#fff" : fg}"`,
    text, cx, cy, bfs, redacted ? "#fff" : fg, spin);
  const label = built.lines + built.text;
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
  const cFs = fitCommentFont(cLabel, BFS, w);
  const built = markupText(
    `x="${x + w / 2}" y="${(cy + cFs * .36).toFixed(1)}" text-anchor="middle" font-family="${BFONT}" ${textAttrs(STATE, 'block')} font-size="${cFs}" fill="${cRedact ? "#fff" : THEME.muted}"`,
    cLabel, x + w / 2, cy, cFs, cRedact ? "#fff" : THEME.muted);
  return `<rect x="${x}" y="${cy - CHIP_H / 2}" width="${w}" height="${CHIP_H}" rx="${THEME.rx === "pill" ? CHIP_H / 2 : Math.min(THEME.rx, 10)}" fill="${cRedact ? "#111" : THEME.bg}" stroke="${THEME.muted}" stroke-width="2"/>` +
    `${built.lines}${built.text}`;
}
// Lines for a pin = its rows. Badges sit at the beginning of a row,
// a comment (longer text) only at the end, functions/spacers between.
// The lead row is empty of functions: the physical lead aligns with it.
// Pin lines are solved in model.js (solvePinLines); this wrapper
// only binds the chart's badge-visibility state.
function pinLines(pin, view) {
  return solvePinLines(pin, view, STATE?.showBadges);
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
const dimpleDot = (cx, cy, r) =>
  `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="url(#dimpleG)" stroke="#595959" stroke-width="${(r * 0.07).toFixed(2)}"/>`;

function footprintGroup(pkg, label, per, bx, by, S, colors = {}, turns = 0) {
  const parts = [];
  // Package drawing, bottom-left corner, true proportions:
  // body, lead length/width and pitch all drawn at one real
  // scale (px per mm). Dimension labels are values only, no
  // descriptions. Scale and lead grid are the shared solvers
  // (footprintScaleOf / footprintLeadGrid in model.js) —
  // footprintBox reserves from the same objects.
  const fp = footprintScaleOf(pkg, turns, S);
  const { bodyW, bodyL, span, pitch, leadW, bw, bh, stub, sameSpan } = fp;
  if (pkg.sides === 4) per = Math.max(1, Math.round((pkg.pins || per * 2) / 4));
  const topN = pkg.lr ? pkg.lr[1] : per, botN = pkg.lr ? pkg.lr[0] : per;
  const grid = footprintLeadGrid(fp, topN, botN,
    pkg.leadPos?.[1], pkg.leadPos?.[0], per, bx);
  const leadXt = grid.leadXt, leadXb = grid.leadXb, leadX = grid.leadXp;
    const dim = colors.dim || "#1e88c7", fs = DIM_FS, aw = 11, ah = 5, k = 1;
    const inkHalf = DIM_INK_H / 2;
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
      const hc = footprintHeaderCells(fp, bx, by);
      const cellX = hc.cellX, sz = hc.sz;
      let g = `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="${colors.pkg || "#111"}"/>`;
      for (const cell of hc.cells)
        g += cell.kind === "socket"
          ? `<rect x="${cell.cx-sz/2}" y="${cell.cy-sz/2}" width="${sz}" height="${sz}" fill="#000" stroke="${colors.lead || 'url(#leadGrad)'}" stroke-width="3"/>`
          : `<rect x="${cell.cx-sz/2}" y="${cell.cy-sz/2}" width="${sz}" height="${sz}" fill="${colors.lead || 'url(#leadGrad)'}"/>`;
      if (h.pin1) g += `<path d="M${bx+4} ${by+4} h26 l-26 26 Z" fill="${colors.silk || "#fff"}"/>`;
      const hd = footprintHeaderDimsOf(fp, bx, by, stub, hc);
      const { dimY, p0, lastCx, pitchLblH, headLblH, pitchC0H, headC0H, solvedH } = hd;
      const wSlideH = { dy: hd.wSlideDy };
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
          : hDim(p0, p0 + cellX, dimY, pitchLblH, true, "middle", pitchC0H) +
            hDim(lastCx - sz/2, lastCx + sz/2, dimY, headLblH, true, "middle", headC0H));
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
    const isDIP = pkgIsDip(pkg), isQFN = pkg.sides === 4;
    const { shoulderW, shoulderLen } = footprintDipShoulder(fp, isDIP);
    // Tab classification + stub split: the shared solvers
    // (footprintTabSides / footprintTabSplit in model.js),
    // mirroring footprintBox — one geometry source.
    const { tabSide, tabPx, tabSmdSide } = footprintTabSides(fp, topN, botN, isDIP);
    const { stubT, stubB } = footprintTabSplit(fp, topN, botN, tabSide);
    // The mounting hole as a TRUE CUTOUT (Mingjie, 2026-12-25:
    // "Yes, perfect"): tab outline and hole circle as ONE path
    // with fill-rule="evenodd", so nothing at all is painted
    // inside the hole and whatever is behind the drawing shows
    // through. (The fallback below paints a body-colour disc.)
    const tabHole = footprintTabHole(fp, bx, by, tabSide, tabPx);
    const tabHoleCut = tabHole ? (() => {
      const { tx, ty, tw, r, cx, cy } = tabHole;
      return `<path d="M ${tx.toFixed(1)} ${ty.toFixed(1)} h ${tw.toFixed(1)} v ${tabPx.toFixed(1)} h ${(-tw).toFixed(1)} Z ` +
        `M ${(cx - r).toFixed(1)} ${cy.toFixed(1)} a ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0 a ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0" ` +
        `fill-rule="evenodd" fill="${pkg.tabPlastic ? (colors.pkg || "#111") : (colors.lead || 'url(#leadGrad)')}"/>`;
    })() : null;
    const rectStr = r => `<rect x="${r.x.toFixed(1)}" y="${r.y.toFixed(1)}" width="${r.w.toFixed(1)}" height="${r.h.toFixed(1)}" fill="${colors.lead || 'url(#leadGrad)'}"/>`;
    // The pin-tab's solved seat, read through pinDefOf — the
    // ONE definition placement every pin is read through: the
    // tab pin's side, its index on that side, and its centre
    // in mm of sequence travel (the offsets and pins prior to
    // it in its side's sequence, accumulated exactly as for
    // any pin — the same travel the chart's band solve seats
    // the pin from, so an offset edit moves both surfaces
    // together). Only the solved centre is passed on; the
    // lead loop turns it into the tab's rect with its own
    // centre expression — nothing here converts or mirrors a
    // coordinate. Side A is the footprint's bottom row and
    // side C its top row, the rows every pin on those sides
    // takes; a B/D pin-tab has no row and keeps the grid
    // placement. Odd footprint turns transpose the rows onto
    // the other side pair; the tab lead then also keeps the
    // grid placement (no catalogue pin-tab turns —
    // footTurnsOf is quad-only).
    const tabDef = turns % 2 === 0 && pkg.tabPin != null
      ? pinDefOf(pkg, pkg.tabPin) : null;
    const tabLead = tabDef && (tabDef.side === "A" || tabDef.side === "C")
      ? { row: tabDef.side === "C" ? "top" : "bottom",
          k: tabDef.index, centreMm: tabDef.centreMm } : null;
    for (const group of footprintLeadRects(fp, grid, bx, by,
        { topN, botN, tabSide, tabSmdSide, stubT, stubB,
          shoulderW, shoulderLen, isDIP, tabLead }))
      parts.push(group.map(rectStr).join(""));
    if (isQFN) // pads on all four sides, no rotation
      for (const r of footprintPads(fp, bx, by, per)) parts.push(rectStr(r));
    const bodyGeo = footprintBodyOf(fp, bx, by, tabSide, tabPx, isDIP);
    const dotGeo = footprintPin1Dot(fp, bx, by);
    const markGeo = footprintMarking(fp, label, bx, by, tabSide, tabPx);
    parts.push((bodyGeo.kind === "dip"
        ? `<path d="M ${bx} ${by} H ${bx+bw} V ${by+bh} H ${bx} V ${bodyGeo.cy+bodyGeo.nr} A ${bodyGeo.nr} ${bodyGeo.nr} 0 0 0 ${bx} ${bodyGeo.cy-bodyGeo.nr} Z" fill="${colors.pkg || "#111"}"/>`
        : tabSide
          ? `<rect x="${bodyGeo.rect.x}" y="${bodyGeo.rect.y.toFixed(1)}" width="${bodyGeo.rect.w.toFixed(1)}" height="${bodyGeo.rect.h.toFixed(1)}" fill="${colors.pkg || "#111"}"/>` +
            (tabHoleCut || `<rect x="${(bx + (bw - pkg.tabW * S) / 2).toFixed(1)}" y="${(tabSide === "top" ? by : by + bh - tabPx).toFixed(1)}" width="${(pkg.tabW * S).toFixed(1)}" height="${tabPx.toFixed(1)}" fill="${pkg.tabPlastic ? (colors.pkg || "#111") : (colors.lead || 'url(#leadGrad)')}"/>`)
          : `<rect x="${bodyGeo.rect.x}" y="${bodyGeo.rect.y}" width="${bodyGeo.rect.w.toFixed(1)}" height="${bodyGeo.rect.h.toFixed(1)}" fill="${colors.pkg || "#111"}"/>`) +
      // Pin-1 dot: the shared rule (footprintPin1Dot) — every
      // package incl. DIP, at pin 1's corner (footprint
      // bottom-left), drawn as the shaded dimple. Same physical
      // dot as the chart's.
      dimpleDot(dotGeo.cx, dotGeo.cy, dotGeo.r) +
      // Package name marking: footprintMarking centres it on
      // the DRAWN body rect (net of a tab strip), fitted by
      // the one silk fit and turned by the package's silkRot
      // (ang 0 for every catalogue package — no transform is
      // emitted then, keeping the historic emission form).
      `<text x="${markGeo.x}" y="${markGeo.y.toFixed(0)}" text-anchor="middle" font-family="${FONT}" font-size="${markGeo.fs.toFixed(0)}" fill="${colors.silk || "#fff"}"${markGeo.ang ? ` transform="rotate(${markGeo.ang} ${markGeo.x.toFixed(1)} ${markGeo.cy.toFixed(1)})"` : ""}>${esc(label)}</text>`);
    if (tabHole && !tabHoleCut) // fallback: a body-colour
      // disc, kept for any tab side the cutout path above does
      // not cover. (Unreachable while tabHoleCut is built from
      // the same descriptor; kept as the historic guard.)
      parts.push(`<circle cx="${tabHole.cx.toFixed(1)}" cy="${tabHole.cy.toFixed(1)}" r="${tabHole.r.toFixed(1)}" fill="${colors.pkg || "#111"}"/>`);
    // extension lines (shared ext/extGroup above): exactly where
    // each dimension starts and ends
    // Pitch / lead-width dimensions anchor on the actual bottom leads,
    // so asymmetric packages (SOT-23-3: leads 2 pitches apart) measure
    // the real same-side spacing, not the underlying grid pitch.
    // Dimension placements are solved in model.js
    // (footprintDimsOf): pitch / lead candidate centres, the
    // side-label slides and the solved bottom row.
    const dims = footprintDimsOf(fp, grid, bx, by, { botN, stubT, stubB });
    const { pitchX0, pitchX1, lastX, dimY, sideLead, dimLineY, pitchCx,
            collide, pitchLabel, leadLabel, labelLo, labelHi,
            wSlide, sSlide, solved } = dims;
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
    const last = lastX;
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
// The footprint frame for a pin-tab custom (F6):
// sidePins / lr derived from the custom's own ABCD sequences
// — the same derivation adaptPackage's deriveFrame performs
// for a catalogue package — so the footprint's lead rows
// carry the assignment the chart solves. Without it the
// footprint fell back to the per-side half split (topN =
// botN = ceil(pins/2)), which for a 3+1 part draws a 2+2
// grid that knows nothing of the tab. Only a pin-tab custom
// takes this frame in the prototype; an explicit sidePins
// the part already carries wins.
function tabFrameOf(c) {
  if (!c.tabW || !c.tabPin || !c.sides || c.sidePins) return null;
  const pins = seq => (seq || [])
    .filter(e => typeof e === "number" || (e && typeof e === "object" && "pin" in e))
    .map(e => typeof e === "number" ? e : e.pin);
  const a = pins(c.sides.A), cc = pins(c.sides.C);
  if (!a.length && !cc.length) return null;
  return { sidePins: [a, cc], lr: [a.length, cc.length] };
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
        ...(c.orient != null ? { orient: c.orient } : {}),
        pins: c.pins, header: null, sidePins: c.sidePins || undefined,
        sidePins4: c.sidePins4 || undefined,
        sidesABCD: c.sides || undefined,
        body: `${c.bodyW} × ${c.bodyL} mm`, span: `${c.bodyW} mm`,
        pitch: `${c.pitch} mm`, lead: `${c.lead} mm`,
        sides: 2, ep: undefined };
    const tf = tabFrameOf(c);
    return { id: h ? `HDR-${h.rows}x${h.positions}` : c.type || "SOIC",
      // The custom's type rides along (phase (a2)): the footprint
      // and preview key the PLCC J-lead stub off pkg.type, as they
      // do for the catalogue PLCC entry. No other branch reads it.
      type: c.type || "SOIC",
      ...(c.orient != null ? { orient: c.orient } : {}),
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
      // Pin-tab pass-through (F6): a custom whose
      // tab is a numbered pin (tabW + tabPin, no tabL — the
      // SOT-223 shape) reaches the renderer with the fields a
      // catalogue pin-tab carries, so pinDefOf seats it
      // like the catalogue's.
      ...(c.tabW && c.tabPin ? { tabW: c.tabW, tabPin: c.tabPin } : {}),
      // The custom's own marking direction (its package
      // attribute for the footprint's name — see
      // footprintMarking).
      ...(c.silkRot != null ? { silkRot: c.silkRot } : {}),
      ...(tf || {}),
      // 1-row header fixed side (design v3): state.sides holds the
      // single choice; ["left"] flips the column to the left band.
      header: h ? { ...h, flip1: h.rows === 1 &&
        state.sides?.length === 1 && state.sides[0] === "left" } : null,
      sidePins: c.sidePins || tf?.sidePins || undefined,
      sidePins4: c.sidePins4 || undefined,
      sidesABCD: c.sides || undefined,
      body: `${c.bodyW} × ${c.bodyL} mm`, span: `${c.span} mm`,
      pitch: `${c.pitch} mm`, lead: `${c.lead} mm`,
      sides: ["QFN", "QFP", "PLCC"].includes(c.type) ? 4 : 2,
      // EP build (2026-12-26): a bare Custom TYPE never
      // synthesises an EP — the pkgCustom's own ep flag (if
      // the part carries one) is the only package-level EP data.
      ep: c.ep };
  }
  return pkgById(state.pkg);
}
// Header pin columns live in data.js (headerColumns) as part of the
// unified side model (chartSides) shared by renderer and editor.
// Editor grouping: the same sides the chart draws, for EVERY
// package — 2-sided, header, Image and perimeter (quad) parts
// alike; a quad part's pins group into the chart's left/right
// bands (quadSides in model.js), never a top/bottom section.
export function editorSides(state) {
  const pkg = pkgOf(state);
  const numbered = activePins(state).filter(p => p.n !== 0);
  const sides = twoBandSides(pkg, numbered, state);
  // B39: the two-band classic pose carries no solved attachment
  // of its own (chartSides is a bare assignment) — attach the
  // solver's bands (entries + ITEMS, offsets included) so the
  // Pins editor's one construction has the same item list here
  // as on the four-band path. Already-solved bands (the turned
  // diamond path) keep theirs.
  if (sides && !sides.left.solvedItems && !sides.right.solvedItems) {
    const wrap = { top: [], left: sides.left, right: sides.right, bottom: [] };
    attachSolvedBands(pkg, wrap, state);
  }
  return sides;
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
const labelFs = (s, base) => solveNumberFs(s, base);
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
// F6 step 7 — ONE package renderer for both surfaces. The
// package drawing (footprintGroup: body, leads, tab, dims and
// the package-name marking; plus the Image-type photo inside
// its outline) is assembled in exactly this one place. The two
// entry points — the panel preview (renderPackagePreview) and
// the chart's footer footprint (inside renderSVG) — differ
// only by their condition set (F6 plan §3), passed in whole:
//   turns  — quarter turns the drawing transposes by: the
//            preview follows the orientation (footTurnsOf);
//            the chart footer is always the classic pose (0).
//   colors — the surface's paint set: the preview reads the
//            state's colours; the chart footer reads the
//            theme's, falling back to the state's.
//   clipId — the photo clip id, unique per surface.
//   per    — pins per side for the lead rows, derived by each
//            caller from its own pin list (the preview from
//            state.pins, the chart from its numbered half).
// box is the caller's footprintBox for the same turns — the
// chart also lays its footer out from that box, so it is
// computed once, there, and handed in.
function packageDrawing(state, pkg, box, { per, turns, colors, clipId }) {
  return footprintGroup(pkg, pkg.id || state.pkg, per, box.left, box.top, box.S, colors, turns) +
    // Image type: the part's photo inside the footprint's
    // dimensioned outline, via the shared footprintPhoto
    // transform (on the chart it toggles with the footprint).
    (pkg.img ? footprintPhoto(state, box, clipId) : "");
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
  // Preview framing (skew fix, 2026-12-27): footprintBox's
  // horizontal reserves are NOT mirror-symmetric — the right
  // reserve always carries sideNeed (the width dimension's line
  // and rotated label), while the left reserve carries the same
  // sideNeed only when a span dimension is drawn on the left
  // (span > bodyW). For same-span packages (span <= bodyW: QFN /
  // DFN quads, headers, image boards — most Custom types) the
  // left reserve collapses to the pad or the pad stub, so the
  // body sat (right - left) / 2 left of the box centre (45.1875
  // units for a QFN quad, 48.1875 for a header / image board).
  // The chart footer never showed this: it centres the body in
  // its area from box.bd (footBodyDx). The preview framed the
  // raw box, so it alone skewed. The preview now expands its
  // viewBox on the short side by the reserve difference, which
  // puts the body centre — and the lead ink's centre, which is
  // symmetric about the body centre — at the exact centre of
  // the frame. The drawing itself does not move, every
  // dimension stays inside the frame, and footprintBox (and
  // with it the chart footer, whose scale derives from
  // box.width) is untouched.
  // Skew round 2 (same day): footprintBox's reserves are now
  // balanced (left == right by construction in model.js), so
  // the body is centred in the box itself and the pads below
  // compute 0 for every package; they are kept as the framing
  // guard for any future reserve asymmetry. The footer needed
  // the box-level fix — its group placement translates the
  // whole drawing, so no footer framing could correct a
  // within-box offset the way this expansion did here.
  const padL = Math.max(0, box.right - box.left),
        padR = Math.max(0, box.left - box.right);
  const vbX = padL ? (-padL).toFixed(1) : "0",
        vbW = (box.width + padL + padR).toFixed(1);
  // The drawing itself is the ONE package renderer
  // (packageDrawing above); the preview's condition set is:
  // orientation turns, the state's colours, its own clip id.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vbX} 0 ${vbW} ${box.height.toFixed(1)}" width="100%">` + GRAD +
    packageDrawing(state, pkg, box, { per, turns: footTurns, clipId: "pkgPrevClip",
      colors: { lead:leadFill(state), pkg:pkg.img ? imgFill(state) : pkgFill(state), silk:silkFill(state) } }) + "</svg>";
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
// Bold is the default for Title and Block only; explicit false =
// regular 400. (Block text used to default to 600, so Bold 700
// looked almost identical. Spec joined the bold defaults until
// 2026-12-27, when Mingjie set its default to normal text.)
const boldOf = (st, key) => (st?.style?.bold?.[key] ??
  (key === "title" || key === "block")) ? "700" : "400";
// B/I per font row (Fonts segmented control): subtitle, spec and
// marking normal by default, Title/Block bold; italic off (legacy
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
        if (stripMarkup(b.label) === "GND" || i % 2 === 0) redactKeep.add(b);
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
  const _tab = solveTabElement(pkg, ORIENT.k);
  const tabEdge = _tab.edge;
  const tabPlateDraw = _tab.plate;
  const tabHoleDraw = _tab.hole;
  const tabSmdDraw = _tab.smd;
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
  // one mm scale k = row pitch / pitch mm (unitK below) that the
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
  const padMap = solvePadMap(pkg, numbered, state, ORIENT);
  const padPoint = (pin, V) => padMap ? padPointIn(padMap, pin, V) : null;
  // Four-side path (2026-12-23 design v2): a side selection other
  // than { left, right } replaces the two-band assignment with the
  // effective bands (physical sides + fanout, chartBands in
  // data.js). bands4 === null is the two-band world every existing
  // part lives in — everything below then runs exactly as before,
  // byte-identically.
  const bands4 = chartBands(pkg, numbered, state);
  if (bands4) { left = bands4.left; right = bands4.right; }
  // Function 7 P3(a): the classic stacks below consume the SOLVER's
  // solved sequences — see classicSolved at the stack loop.
  // Pin 0 (exposed pad): the single merged EP option (state.ep) decides.
  // On with no Pin 0 data synthesizes GND (editor also creates the row);
  // off hides Pin 0 but keeps its data. Name is 0 / GND, never *.
  // (EP consistency build, 2026-12-26: for catalogue parts the
  // synthesis is unreachable — a defined unplaced pin 0 is the
  // callout below, which never synthesises. gndPin's live
  // consumers are the Custom placed paths: the bottom-band
  // seating check and the centred fallback.)
  const gndPin = active.find(p => p.n === 0) ||
    (state.ep && pkg.ep ? { n: 0, rows: [[{ label: "GND", cat: "Ground" }]] } : null);
  const showGndPad = !!state.ep && !!gndPin;
  // EP CALLOUT (EP build, 2026-12-26 — Mingjie's redesign,
  // revisions 1-7; EP consistency build, same day — the unified
  // EP model): pin 0's rendering follows its DATA. PLACED (a
  // sequence carries it — a Custom part's own placement; no
  // catalogue sequence places pin 0 any more) it is a normal
  // pin — the paths below. UNPLACED but DEFINED (the package
  // carries ep, or a Custom part's own pin-0 row with content)
  // it draws as the corner callout instead: flat poses get the
  // bottom-left corner callout, diamond poses the vertex row.
  // A part's own pin-0 row WITH content also qualifies on its
  // own (imported Pin 0 data on a no-EP package — the merged
  // option's documented remit since 2026-12-22): unplaced data
  // draws the callout, never the retired centred band. The
  // callout pin is the part's OWN pin-0 row, or an EMPTY pin
  // when the part defines none — never a synthesised GND
  // (the four library parts that relied on the synthesis,
  // CH32V208GBU6 / CH573F / CH582F / CH641D, now draw an empty
  // pin 0 until the part defines its row). The definition is
  // the ONE rule (data.js pin0DefinedFor).
  const ownPin0 = active.find(p => p.n === 0);
  const epCalloutPin = (!pin0DefOf(pkg) &&
      (pin0DefinedFor(pkg, state) ||
       (ownPin0 && pinHasContent(ownPin0))))
    ? (ownPin0 || { n: 0, rows: [[]] }) : null;
  // Band rule (Mingjie 2026-12-24; P3d form; B28, 2026-12-26):
  // when a placed Pin 0's side lands on a chart band, the
  // seating (chartBands / turnSolvedBands / seatChartEP, or
  // the classic-path seating below) has already put Pin 0 in
  // that band at its sequence position, and the band draws it
  // like every other pin — the fallback group below is
  // suppressed. The fallback (centre row / centred band) runs
  // only when no band carries Pin 0.
  const epInBand = !!(bands4 && showGndPad &&
    SIDE_KEYS.some(k => (bands4[k] || []).some(p => p && p.n === 0)));
  // THE CENTRED FALLBACK, narrowed (EP consistency build,
  // 2026-12-26 — the unified EP model): for CATALOGUE parts it
  // can never fire. No catalogue sequence places pin 0 (the 23
  // two-side placements were stripped, offsets merged), a
  // defined pin 0 is the callout above, and stray imported data
  // takes the callout too — B20's bottom-centre drawing for
  // two-side catalogue parts is retired. What survives is the
  // Custom placed path only, and since B28 (2026-12-26) the
  // seating lands a placed pin 0 in whichever band its side
  // reaches (all four chartBands landings + the classic-path
  // seating below), so this fallback is now only the safety
  // net for a placed pin 0 no seating reached (a fanout band
  // the sequence no longer governs, a diamond pose) — it
  // still draws here rather than vanish, against the model's
  // Custom clause (placed = normal pin).
  let gndBottom = showGndPad && !epInBand && !epCalloutPin &&
    state.pkg === "Custom" && !!pin0DefOf(pkg) ? gndPin : null;
  // Image Replace mode no longer reorders pins: sides and order come
  // from the package alone; the photo is aligned to the rows with
  // gaps + Scale/Offset only (no anchors, no leader lines).
  let rows = Math.max(left.length, right.length);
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
  // Block metrics are solved in model.js (solveBlockMetrics);
  // the module aliases below are paint-time names for its values.
  const _metrics = solveBlockMetrics(state.style);
  CHIP_W = _metrics.chipW;
  CHIP_H = _metrics.chipH;
  LINE_H = _metrics.lineH;                     // rows never overlap tall blocks
  BADGE_R = _metrics.badgeR;                   // badges never exceed block height
  // B-1 hybrid (round 3): the stacks the painter will emit for
  // title / subtitle / spec, so the browser's canvas measurement
  // (measure.js) is taken in the same face, weight and size.
  // In node there is no canvas and solveTextMetrics falls back
  // to the per-weight tables — same solver, table inputs.
  const _titleStack = THEME.title.font === "serif" ? "Georgia,serif"
    : THEME.title.font === "mono" ? MONO
    : textStack(state.style?.fonts?.title || "Sans");
  const _tm = solveTextMetrics(state, { ts: TS,
    subtitleGap: SP.subtitleGap, redact: REDACT(),
    titleClass: THEME.title.font || fontClassOf(state.style?.fonts?.title),
    subClass: THEME.title.font || fontClassOf(state.style?.fonts?.subtitle),
    weights: { title: boldOf(state, "title") === "700",
               subtitle: boldOf(state, "subtitle") === "700",
               spec: boldOf(state, "spec") === "700" },
    families: { title: _titleStack,
                subtitle: THEME.title.font ? _titleStack
                  : textStack(state.style?.fonts?.subtitle || "Sans"),
                spec: textStack(state.style?.fonts?.spec || "Sans") },
    measure: (text, o) => measureText(text, o) });
  const { titleFs, subtitle, subtitleFs, subtitleExtra,
          titleCapH, titleDesc, subCapH, subDesc, headerH, titleAdv, subAdv,
          titleW: titleSolvedW, subtitleW,
          specLines, specFs, specLineH, specTotalW } = _tm;
  const leadIdxOf = p => Math.max(0, linesOf(p).findIndex(l => l.badges.length));
  const chipInset = 8 + (LINE_H - CHIP_H) / 2; // pin top -> first chip top
  // ONE side geometry for EVERY package family (2026-12-23, Item C
  // gap unification): each side is an independent vertical stack.
  // A pin's top on its side = the stack start + the heights of the
  // pins above it ON THAT SIDE ONLY + the cumulative gap offset
  // before it (rows x pair pitch + mm x unitK, where unitK = pair
  // pitch / pitch in mm — the gap fine offset is a physical
  // millimetre value, converted at the part's own scale). A pin's
  // height is its OWN line count: (LINE_H + 16) + (lines - 1) x
  // LINE_H. The effective gap before a pin is the package built-in
  // gap (pkgOffsets, e.g. SOT-23-3's middle pin) plus the user's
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
  const unitK = unitKFor(CHIP_H, pitchMmOf(pkg));
  // How far the tab DRAWING reaches past the body edge on its
  // side: a through-hole plate fills the strip the body gave up
  // (tabL at the chart's mm scale — the silhouette edge is the
  // unshrunk body edge); an SMD plate stands one stub (76, the
  // shown stubW) proud of the body. The crop and the ink
  // estimate below measure the silhouette, plate included.
  const tabReach = tabReachOf(_tab, pkg, unitK);
  const sideTop = { L: [], R: [] }, sideLead = { L: [], R: [] };
  // Below-header margin (round 3, point 2 / B-2): the margin's
  // lower boundary is the MAX of (A) the pinout top including
  // the top band and (B) the body top — the margin must clear
  // whichever extends higher, i.e. the boundary coordinate is
  // min(A, B) in chart y. Classic path: the pinout top IS
  // bandTop = gridTop + 8 (band and body tops coincide), so
  // gridTop := SP.top + headerH + SP.titleGap - 8 puts the
  // boundary at exactly headerBottom + titleGap by
  // substitution. (The historic - chipInset anchored the first
  // CHIP top there instead, letting the band/body top sit
  // titleGap - (LINE_H - CHIP_H)/2 = titleGap - 9 higher, inside
  // the margin; the first chip top is now the derived quantity
  // titleGap + chipInset - 8.) The four-band path applies the
  // same rule as a correction at its top-band shift site below,
  // where the top band's extent first exists.
  let gridTop = SP.top + headerH + SP.titleGap - 8;
  let bodyBottom = gridTop;
  // P3(b): ONE physical solve for the whole render — the stacks
  // and the body both consume it. A side's solved entries are in
  // the side's own edge frame (start = distance from the body's
  // starting edge); the stack places them at bodyTopAbs + start.
  // Bands built by chartBands / turnBands carry their own solved
  // entries (band.solvedEntries); the two-band path falls back
  // to the physical solve when the stack's band IS the physical
  // band (pin-object identity verified before use).
  const solvedPhys = solveSideSequences(pkg,
    physicalBands(pkg, numbered), state);
  const classicSolved = !bands4 ? solvedPhys : null;
  // B28 (2026-12-26): the classic two-band path seats a PLACED
  // pin 0 itself. chartBands is bypassed on this path, so the
  // seatings in model.js never run — without this, a Custom
  // part's pin 0 placed in its left or right side still drew
  // by the centred fallback at the bottom while its side's
  // band started at pin 1 (Mingjie's 74HC161 report: EP moved
  // to the left side, still showing in the bottom). The splice
  // is admitted only when the classic band IS the physical
  // side's band — the same pin-identity precondition
  // solvedEntriesFor verifies below — so header columns,
  // sidePins splits and the diamond fans (which rebuild these
  // arrays further down) are untouched; any state this does
  // not reach keeps the fallback.
  if (classicSolved && !quadDiamond && epPinOf(pkg, state)) {
    let seated = false;
    for (const [arr, key] of [[left, "left"], [right, "right"]]) {
      const rec = classicSolved[key];
      const epE = rec?.epEntry;
      if (!epE) continue;
      if (rec.entries.length !== arr.length ||
          !rec.entries.every((e, i) => e.pin === arr[i])) continue;
      const at = Math.min(epE.index, arr.length);
      arr.splice(at, 0, epE.entry.pin);
      rec.entries.splice(at, 0, epE.entry);
      seated = true;
    }
    if (seated) {
      rows = Math.max(left.length, right.length);
      gndBottom = null;
    }
  }
  const bodyTopAbs = gridTop + 8;
  const solvedEntriesFor = (arr, sideKey) => {
    if (arr.solvedEntries && arr.solvedEntries.length === arr.length &&
        arr.every((p, i) => p && arr.solvedEntries[i].pin === p))
      return { entries: arr.solvedEntries,
               trailUnits: arr.trailUnits || 0 };
    const seq = classicSolved?.[sideKey];
    if (!seq || seq.entries.length !== arr.length) return null;
    return arr.every((p, i) => p && seq.entries[i].pin === p) ? seq : null;
  };
  for (const [side, arr] of [["L", left], ["R", right]]) {
    let y = gridTop, pinBot = gridTop;
    const solvedSeq = solvedEntriesFor(arr, side === "L" ? "left" : "right");
    for (let i = 0; i < rows; i++) {
      const p = arr[i];
      const ent = solvedSeq && i < solvedSeq.entries.length
        ? solvedSeq.entries[i] : null;
      if (ent) y = bodyTopAbs + ent.start;
      else if (p) y += (pkg?.pkgOffsets?.[p.n] || 0) * (LINE_H + 16);
      sideTop[side].push(y);
      sideLead[side].push(y + 8 + (p ? leadIdxOf(p) : 0) * LINE_H + LINE_H / 2);
      if (ent) y = bodyTopAbs + ent.end;
      else y += (LINE_H + 16) + (p ? linesOf(p).length - 1 : 0) * LINE_H;
      if (p) pinBot = y;
    }
    // Trailing term: a turned band carries its own transformed
    // trailing term (turnBands' .trail — the physical side's
    // leading gap datum, moved to the end by the reversal); an
    // unturned band has none (P7: state.gapEnd is deleted — a
    // side's trailing space is its sequence's end offset,
    // already inside the solved entries).
    const t = arr.trail;
    const trail = solvedSeq ? solvedSeq.trailUnits
      : t ? (t.rows || 0) * (LINE_H + 16) + (t.mm || 0) * unitK : 0;
    // A trailing term only ever EXTENDS its side's bottom: a
    // turned band's trailing term can be negative (the mirror
    // of a source leading start past the body edge — a first
    // pin whose centre sits closer than half its height to the
    // side's end), and the side's bottom is then its last
    // pin's bottom, never less.
    bodyBottom = Math.max(bodyBottom, pinBot, pinBot + trail);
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
  // ONE emission for the GND band chip row (P8/A16): the flat
  // path and the four-band path both call this — the band rect
  // plus the chip row, identical terms.
  const emitGndBandChips = () => {
    const chips = gndChips;
    const totalW = chips.length * PITCH() - GAP;
    if (state.showPinBands !== false)
      out.push(`<rect data-pin0-band="1" x="${(W/2 - totalW/2 - 14).toFixed(0)}" y="${gndBandTop.toFixed(0)}" width="${totalW + 28}" height="${LINE_H}" fill="${THEME.band}"/>`);
    chips.forEach((fn, i) =>
      out.push(chip(W/2 - totalW/2 + i * PITCH(), gndCy, fn,
        fnDim(fn, query))));
  };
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
  // Body from MEASURES only (P3c): solveBodyBase takes the
  // solved pair body axes — no stack-built length enters the
  // body any more (flatStackLen / flatTrailOf / widthFor are
  // deleted with the constructions they served).
  const _base = solveBodyBase({ W, isImg, imgOdd,    imgBodyW: state.pkgCustom?.bodyW, imgBodyL: state.pkgCustom?.bodyL,
    imgK, quadDiamond, flatOdd,
    bodyAxisLR: solvedPhys.bodyAxisLR,
    bodyAxisTB: solvedPhys.bodyAxisTB, bw: _bw, bl: _bl,
    pkgTop, unitK });
  let pkgW = _base.pkgW;
  let pkgX = _base.pkgX;
  if (flatOdd) {
    pkgBot = _base.pkgBot;
    pinoutBottom = Math.max(pinoutBottom, pkgBot);
  } else if (quadDiamond) {
    // The diamond's SIZE is the measures diamond (pkgW from
    // solveBodyBase, bbox pkgW x pkgW), but its PLACEMENT
    // anchor is the layout frame: pkgBot stays the band-box
    // bottom the two band segments were laid out in, so the
    // diamond centres on the band box (midY = (pkgTop +
    // pkgBot)/2) and its vertices land on the segment corners
    // — forcing pkgBot = pkgTop + pkgW here shifted the whole
    // diamond up by (bandBox - pkgW)/2 against its own bands
    // (LQFP-64 diamond: vertex 149 above the pin-64/pin-1
    // corner, pads following it, pin 64's leader going back).
    pkgBot = bandBottom;
    pinoutBottom = Math.max(pinoutBottom, pkgBot);
  } else if (!isImg) {
    // The body's vertical extent in this pose: the pair axis
    // across the body's vertical sides. The k parity rule is
    // frame-dependent: a two-side part at k odd has its
    // physical L/R sides on the chart's T/B bands (vertical
    // extent = bodyAxisTB), while a true quad at k odd is
    // untransposed (its left edge is the chart's left edge;
    // vertical extent = bodyAxisLR) — the two frames' k
    // origins sit a quarter-turn apart. bandBottom follows
    // the body exactly (historically pkgBot === bandBottom
    // on this path).
    pkgBot = pkgTop + ((ORIENT.k % 2 === 1) !== (pkg.sides === 4)
      ? solvedPhys.bodyAxisTB : solvedPhys.bodyAxisLR);
    bandBottom = pkgBot;
    // The pinout bottom follows the BODY when the measures
    // body runs past the stack extent (historically pkgBot WAS
    // the stack bottom, so this was automatic): the footer gap
    // is measured from the lower of body and pins.
    pinoutBottom = Math.max(pinoutBottom, pkgBot);
  }
  // footY was first derived from the stack pinout bottom above
  // (before the body existed); on the two-band path nothing
  // re-derives it afterwards, so re-derive it from the final
  // pinout bottom here. (The bands4 block re-derives it from
  // the same live value at its own end.)
  if (!bands4) footY = pinoutBottom + SP.footerGap;
  // EP CALLOUT placement (EP build): the number slot's centre
  // offset, derived from the solver's own slot quantities (the
  // iteration-5 probe measured stubW - circOff = 38.000 on BOTH
  // axes of the QFN-32 — the T/B slot IS the L/R slot, one
  // source). The anchor uses the SHOWN slot: the alignment is a
  // property of the standard slot, so the band hangs at the
  // same point when numbers are hidden (line + circle then hide
  // together).
  const epSlot = solveNumberSlot(true);
  const epOff = epSlot.stubW - epSlot.circOff;
  let epLeadY = null;
  // DIAMOND recentring (REVISIONS 6+7): with EP on, BOTH fan
  // stacks share ONE grid centred on the vertex height — the
  // left vertex slot holds pin 0, the right vertex slot stays
  // empty, and each segment's nearest row sits exactly one
  // pitch from the vertex. Each segment shifts RIGIDLY (its
  // internal spacing untouched; pads never move — leaders land
  // on their physical pad points, only their band ends follow
  // the rows). With EP off the fan keeps its natural solved
  // positions (the sanctioned toggle-dependence). A downward
  // lower-segment shift extends the pinout bottom by the same
  // amount; the body (and with it the vertex) does not move.
  if (epCalloutPin && quadDiamond) {
    epLeadY = (pkgTop + pkgBot) / 2;
    if (state.ep) {
      const pitchU = LINE_H + 16;
      let dDown = 0;
      for (const s of ["L", "R"]) {
        const arr = s === "L" ? left : right;
        let lastUp = -1, firstDn = -1;
        for (let i = 0; i < arr.length; i++) {
          if (!arr[i]) continue;
          if (sideLead[s][i] < epLeadY) lastUp = i;
          else if (sideLead[s][i] > epLeadY && firstDn < 0) firstDn = i;
        }
        if (lastUp >= 0) {
          const d = (epLeadY - pitchU) - sideLead[s][lastUp];
          if (d) for (let i = 0; i <= lastUp; i++) {
            sideTop[s][i] += d; sideLead[s][i] += d;
          }
        }
        if (firstDn >= 0) {
          const d = (epLeadY + pitchU) - sideLead[s][firstDn];
          if (d) {
            for (let i = firstDn; i < arr.length; i++) {
              sideTop[s][i] += d; sideLead[s][i] += d;
            }
            if (d > dDown) dDown = d;
          }
        }
      }
      if (dDown > 0) {
        pinoutBottom += dDown;
        footY = pinoutBottom + SP.footerGap;
      }
    }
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
  const diaHalfH = solveDiamondHalfH(_bw, _bl, pkgW);
  const diaCorners = (cx, cy) => diaCornersAt(pkgW, _bw, _bl, cx, cy);
  // The diamond polygon's point list (top, right, bottom, left)
  // for the body shape and the image clip — for a square body
  // these are exactly the historic axis-point values.
  const diaPoly = (cx, cy) => diaPolyAt(pkgW, _bw, _bl, cx, cy);
  // The Rule-1 EP line's top anchor: the body bottom the line
  // must TOUCH (Mingjie 2026-12-24 12:56, panel 6: "Link the
  // line to the IC body, there is a gap now"). With the body
  // from measures (P3c), bodyBot() IS that bottom in every
  // pose — for a diamond, pkgBot is the bottom vertex by
  // construction (pkgTop + 2 x halfH). Read live, so the paint
  // sites below call it directly. (solveEPAnchorY is deleted,
  // P3d.)
  // The EP fallback line anchors on the body's bottom OUTLINE:
  // the rect's bottom edge, or — at a diamond pose — the
  // diamond's lower vertex (midY + halfH; pkgBot there is the
  // band box the diamond centres in, not the vertex).
  const epAnchorY = () => quadDiamond
    ? (pkgTop + pkgBot) / 2 + diaHalfH : bodyBot();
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
    const r = solveTabBodyRect({ pkgX, pkgW, pkgTop, pkgBot, bodyCxShift },
      { plate: tabPlateDraw, edge: tabEdge, flatOdd,
        tabL: pkg.tabL, unitK });
    pkgX = r.pkgX; pkgW = r.pkgW; pkgTop = r.pkgTop;
    pkgBot = r.pkgBot; bodyCxShift = r.bodyCxShift;
  };
  // Centre growth, one shape at every site, in two halves so
  // each site can interleave its pinoutBottom read exactly
  // where the historic code did: the layout shift (accumulators
  // += d) and the rect step. The rect step keeps the historic
  // op order (shiftPinout's pkgTop/pkgBot += d, then the site's
  // pkgTop -= d / pkgBot += d) — float addition order is
  // load-bearing at the last bit, so the net-zero top op is NOT
  // elided, and the bands4 sites read pkgBot + 2 * d BETWEEN
  // the halves, as the inline code did. (Only the diamond
  // containment still grows: with the measures body its grow
  // is identically 0 — diaGrow measures the diamond's own
  // half-extent against itself.)
  const centreGrowLayout = d => {
    gridTop += d; bodyBottom += d;
    for (const s of ["L", "R"]) {
      sideTop[s] = sideTop[s].map(y => y + d);
      sideLead[s] = sideLead[s].map(y => y + d);
    }
    bandTop += d; bandBottom += d;
    if (gndBottom) { gndBandTop += d; gndCy += d; }
  };
  const centreGrowRect = d => {
    pkgTop += d; pkgBot += d;
    pkgTop -= d; pkgBot += d;
  };
  // Keep-Ratio whole-stack recentring is DELETED (P3c): the
  // body is the measures body in every pose and mode (D2), and
  // no dy shift re-centres the stack on it. The tab-body shrink
  // runs on the classic path in EVERY mode (A26 — the gate that
  // used to select it is gone with the stack-built body): the
  // pin-side edge does not move, so pins 1-3 are untouched; the
  // plate re-attaches at the body's new edge and body + plate
  // total the catalogue length. The diamond's pkgW already
  // comes from solveBodyBase (the same sqrt(2) x k x max-edge
  // formula the deleted Keep-Ratio override restated).
  if (!bands4 && !isImg) applyTabBody();
  const _silk = solveSilkMetrics(state,
    { pkgW, bodyH: pkgBot - pkgTop, redact: REDACT() });
  const silk = _silk.lines, silkRot = _silk.rot, silkFs = _silk.fs;
  // The badge column reserve: the longest badge run anywhere.
  // Show Badges off collapses it to 0 at this one definition —
  // the same reclaim discipline as hidden pin numbers collapsing
  // stubW below — so the bands narrow by the reserve and every
  // consumer of badgeReserve (fn0 on L/R and the rotated steps,
  // the T/B extent, the side ink estimate) reflows through the
  // one value (Mingjie 2026-12-24 13:37: "Reclaim space like pin
  // numbers"). Chart only: pinLines above drops the badge discs
  // themselves; the editor's pin rows keep theirs.
  const badgeReserve = solveBadgeReserve(active, state.showBadges);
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
  let stubW = solveNumberSlot(pinShown).stubW;
  let { bandEndL, badge0, fn0 } = solveBadgeAnchors(
    { pkgX, stubW, badgeReserve, badgeR: BADGE_R, gap: GAP, bp: BP, chipW: CHIP_W });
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
  // (epSlotB is retired, P3d: Pin 0 is an ordinary entry of
  // side A's sequence — when seated in the bottom band it takes
  // its solved place like any pin, and no slot correction
  // exists anywhere.)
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
    const layoutBand = (band, isBottom = false) =>
      solveBandLayout(band, { pkg, unitK, lineH: LINE_H, isBottom,
        linesOf, chipW: CHIP_W, gap: GAP, pitch: PITCH(),
        fnDist: tbFnDist });
    tbLayout = { top: bands4.top.length ? layoutBand(bands4.top) : null,
                 bottom: bands4.bottom.length ? layoutBand(bands4.bottom, true) : null };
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
    // (The quad square pose's Keep-Ratio dy is deleted with the
    // rest of the whole-stack recentring, P3c: the body height
    // is the solved pair axis, set at solveBodyBase above, and
    // the A2 width rule below takes the same axis as its need.)
    // A flat part at the half-turn (its bands back on L/R, no
    // T/B layout): the same measures body as its classic pose —
    // width = the solved horizontal axis (bodyAxisTB at an even
    // step), with the band anchors re-based by the shared
    // formulas below.
    if (!isQFN && !isImg && !flatOdd) {
      const need = solvedPhys.bodyAxisTB;
      const _rz = solveBodyResize(pkgW, need);
      if (_rz) {
        pkgW = _rz.pkgW;
        pkgX -= _rz.dx;
        ({ bandEndL, badge0, fn0 } = solveBadgeAnchors(
          { pkgX, stubW, badgeReserve, badgeR: BADGE_R, gap: GAP, bp: BP, chipW: CHIP_W }));
      }
    }
    // The tab-body shrink (applyTabBody above): the banded
    // poses finalise their body extents in this block — the
    // half-turn width just above for the L/R poses (270°), the
    // transposed pkgTop/pkgBot for the T/B poses (0°/180°) — so
    // the shrink runs here too, before the T/B band shifts
    // below anchor on pkgTop/pkgBot.
    applyTabBody();
    // (The stack-era diamond containment growth is DELETED,
    // P3c/D2: it grew the stack-built band box until the
    // diamond fit inside it. The body is the measures body in
    // every mode now — OFF adds only the multi-row delta,
    // which the solver's pair axes already carry — and the
    // diamond pose itself is drawn from solveBodyBase's
    // diamond extents, so there is no box left to contain it.
    // diaGrow stays 0.)
    // B-2 correction (round 3, point 2): the top-band shift
    // below seats the top band's outer edge at pkgTop + 8
    // (pkgTop + (ext + 8) - ext, the ext cancels — the band
    // top after the shift is independent of the extent), and
    // the body top after it at pkgTop + ext + 8, so the
    // MAX-of-A-and-B boundary after the shift is pkgTop + 8.
    // With no top band the boundary is min(bandTop, pkgTop)
    // as the anchors stand here. Translate the whole pinout
    // anchor set by the exact difference so the boundary
    // lands at SP.top + headerH + SP.titleGap — the same
    // substitution the classic path makes at gridTop.
    {
      const boundaryAfter = tbLayout.top ? pkgTop + 8
        : Math.min(bandTop, pkgTop);
      const dy = (SP.top + headerH + SP.titleGap) - boundaryAfter;
      if (dy !== 0) {
        gridTop += dy; bodyBottom += dy;
        for (const s of ["L", "R"]) {
          sideTop[s] = sideTop[s].map(y => y + dy);
          sideLead[s] = sideLead[s].map(y => y + dy);
        }
        bandTop += dy; bandBottom += dy; pkgTop += dy; pkgBot += dy;
        if (gndBottom) { gndBandTop += dy; gndCy += dy; }
        pinoutBottom += dy;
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
      // Quad frame (see the body-extent rule above): at k odd
      // the quad is untransposed, so the horizontal axis is
      // bodyAxisTB; at k even it is bodyAxisLR.
      const need = ORIENT.k % 2 === 1
        ? solvedPhys.bodyAxisTB : solvedPhys.bodyAxisLR;
      const _rz2 = solveBodyResize(pkgW, need);
      if (_rz2) {
        pkgW = _rz2.pkgW;
        pkgX -= _rz2.dx;
        ({ bandEndL, badge0, fn0 } = solveBadgeAnchors(
          { pkgX, stubW, badgeReserve, badgeR: BADGE_R, gap: GAP, bp: BP, chipW: CHIP_W }));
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
  if (isImg && (img?.data || img?.src)) {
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
  // ONE line-extent walk in the painter (P8/A22): sideMaxExt is
  // the single implementation; maxExtent and the strip naturals
  // both read it. (solveBandLayout's walk in the solver consumes
  // solved entries — a different layer's input, not a copy.)
  const sideMaxExt = arr => { let m = 1;
    for (const pin of arr) { if (!pin || pin.n === 0) continue;
      for (const ln of linesOf(pin)) {
        const cols = ln.fns.reduce((mm, f) => Math.max(mm, f.col + 1), 0);
        const cc = ln.comment ? Math.max(1, Math.ceil((CHIP_W + GAP) / PITCH())) : 0;
        m = Math.max(m, cols + cc);
      } } return m; };
  const maxExtent = sideMaxExt(bands4 ? [...left, ...right] : active);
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
  // End padding is 14 on BOTH sides of the fullest row (B23,
  // 2026-12-26): the body side already sat at 14; the far side
  // was the +7 remainder (QFN-32's fullest row: band 1119 =
  // content 1098 + 14 + 7). Now the natural carries +14, so
  // the fullest row's far margin is exactly 14 too (QFN-32:
  // 1119 -> 1126); shorter rows keep their larger natural
  // remainder — the width stays shared, never per-row.
  const natStrip = arr => (bandEndL - fn0) + (sideMaxExt(arr) - 1) * PITCH() + 14;
  const stripLen = left.length && right.length
    ? Math.max(natStrip(left), natStrip(right))
    : left.length ? natStrip(left) : right.length ? natStrip(right) : 0;
  // content edge = pin-band edge; title/spec wider than the pinout widen
  // the content (bands/footer stretch), never just the crop
  // Painted title width: the SOLVED width from solveTextMetrics
  // (round 3) — browser-measured in the app, per-weight table
  // in node — the one width the reserve, the frame and the
  // painter all read, so they cannot disagree by construction.
  const titleWF = titleSolvedW;
  const { brandHalf, brandHalfFlush } = solveBrandReserve({
    align: THEME.title.align, titleWF, pkgW, sideMargin,
    // Brand interval rule (Mingjie 2026-12-27, revising
    // Point 3): the NEED is the interval FLOOR, titleFs / 2 —
    // the frame reserves and widens for the floor only; the
    // placement then paints the largest size in
    // [titleFs / 2, titleFs] that the floor-solved frame's
    // avail admits.
    brandTargetFs: titleFs / 2, brandGap: 50,
    oneSide: (left.length === 0) !== (right.length === 0) &&
        THEME.id !== "notebook"
      ? { emptyLeft: left.length === 0 } : null });
  // Legend presence for the flush composed-row fit (data
  // only, read by the frame solver's growth loop).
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
  // EP CALLOUT, flat case (REVISIONS 4-6): the circle centre
  // sits at the ALIGNMENT POINT — epOff in from the body's left
  // edge, epOff below its bottom edge — so the EP number aligns
  // with BOTH sides (same column as the left numbers, same row
  // as the bottom numbers; the measured factor is sqrt(2) at
  // exactly 45 degrees). The pinout bottom reserves the
  // callout's row ONLY when the callout paints ink in this
  // render (B40, Mingjie 2026-12-27: the frame is calculated
  // dynamically from what the current state paints — no fixed
  // reservation). The callout paints when EP is on AND it
  // carries visible ink: the circled number (numbers shown) or
  // drawn row content (badges / function blocks / a comment —
  // those paint even with numbers hidden). When nothing paints
  // (EP off, or an empty callout with numbers hidden) the block
  // below never runs: pinoutBottom keeps its natural value and
  // epCalloutRelL stays null, so the frame and the ink extent
  // tighten to the painted pieces alone — one uniform rule,
  // derived from the solved callout piece, never from package
  // identity. The leftward reach (epCalloutRelL, pkgX-relative)
  // feeds the frame solver and the ink estimate so the chart
  // frames WITH the callout — its chain counts DRAWN badges
  // only (packed: a badge spacer leaves no empty slot), exactly
  // the painter's arithmetic below, so the two cannot diverge.
  const calloutChainLeft = pin => {
    const lines = linesOf(pin);
    const badgeCount = lines.reduce((m, l) =>
      Math.max(m, l.badges.filter(b => !b.badgeSpacer).length), 0);
    const badgeCx = j => -BADGE_R - GAP - j * BP;
    const fnRight = badgeCount
      ? badgeCx(badgeCount - 1) - BADGE_R - GAP : -GAP;
    const chipX = c => fnRight - CHIP_W - c * PITCH();
    let left = 0;
    if (badgeCount)
      left = Math.min(left, badgeCx(badgeCount - 1) - BADGE_R);
    for (const ln of lines) {
      let lastCol = -1;
      for (const fn of ln.fns) lastCol = Math.max(lastCol, fn.col);
      if (lastCol >= 0) left = Math.min(left, chipX(lastCol));
      if (ln.comment) left = Math.min(left, chipX(lastCol + 1));
    }
    return left;
  };
  let epCalloutRelL = null;
  // B40: the painter's own paint predicate for the flat
  // callout (the paint site below gates on epCalloutPin &&
  // state.ep; inside it, the leader + circle paint only when
  // pinShown, the row content whenever the pin carries drawn
  // badges / blocks / a comment). The reservation follows the
  // paint exactly.
  const epCalloutPaints = !!epCalloutPin && !!state.ep &&
    (pinShown || linesOf(epCalloutPin).some(ln =>
      ln.badges.some(b => !b.badgeSpacer) ||
      ln.fns.some(f => !f.spacer) || !!ln.comment));
  if (epCalloutPin && !quadDiamond && epCalloutPaints) {
    const epLines = linesOf(epCalloutPin);
    const epLeadIdx = leadIdxOf(epCalloutPin);
    const need = bodyBot() + epOff +
      (epLines.length - 1 - epLeadIdx) * LINE_H + LINE_H / 2;
    if (pinoutBottom < need) {
      pinoutBottom = need;
      footY = pinoutBottom + SP.footerGap;
    }
    const epChainL = calloutChainLeft(epCalloutPin);
    epCalloutRelL = (- epOff - epSlot.circOff) + epChainL +
      (epChainL < 0 ? -14 : 0);
  }
  // The frame cascade (content half, collapse, widen, crop,
  // flush fit, integer snap) is solved once in model.js; the
  // solver returns the ordered shift list and the renderer
  // applies each shift to its live anchors at the historic
  // sites, in the historic order.
  const _frame = solveChartFrame({ W, pkgX, bandEndL, badge0, fn0,
    sideMargin, themeId: THEME.id, titleAlign: THEME.title.align, titleFs, subtitleFs,
    partLen: String(state.part).length, subtitleLen: subtitle.length,
    specCount: specLines.length, specTotalW, showFoot,
    styleFootW: state.style?.footW, pitch: PITCH(), maxExtent,
    tbTopLen: tbLayout?.top ? tbLayout.top.len : null,
    tbBottomLen: tbLayout?.bottom ? tbLayout.bottom.len : null,
    isQFN, isImg, useRatio,
    leftLen: left.length, rightLen: right.length, pkgW,
    brandHalf, brandHalfFlush,
    tbEmpty: !bands4 || (!bands4.top.length && !bands4.bottom.length),
    tabEdge, tabReach, stubW, besideNeed,
    legendOrSpec: state.showLegend !== false || specLines.length > 0,
    epCalloutRelL,
    titleHalfW: Math.max(titleWF, subtitleW) / 2,
    // B-4 (round 3), re-ruled by Point 3 (Mingjie
    // 2026-12-27) and revised by the brand interval rule
    // (same day): the flush crop width at which the brand
    // placement's avail reaches brandExtent(titleFs / 2)
    // — the interval FLOOR — exactly; derived from the
    // placement formulas: centred title, avail = cropW/2 -
    // titleW/2 - 50 - sideMargin, solved for avail =
    // brandExtent(titleFs / 2); left-aligned title, brand
    // on the right, avail = cropW - titleW - 50 -
    // 2*sideMargin, solved the same way. The frame widens
    // a flush crop symmetrically to at least this width —
    // for the floor only; any size above the floor comes
    // from slack the floor-solved frame already has.
    brandFlushNeed: THEME.title.align === "left"
      ? titleWF + 50 + brandExtent(titleFs / 2) + 2 * sideMargin
      : titleWF + 100 + 2 * brandExtent(titleFs / 2) + 2 * sideMargin,
    besideGap: SP.footerBesideGap,
    chipW: CHIP_W });
  const baseContentW = _frame.baseContentW;
  // Shift 1 — one-sided collapse.
  if (_frame.shifts.collapse != null) {
    const shX = _frame.shifts.collapse;
    W += 2 * shX; pkgX += shX; bandEndL += shX; badge0 += shX; fn0 += shX;
  }
  let contentX = _frame.contentX0;
  // Shift 2 — widen-to-margin.
  if (_frame.shifts.widen) {
    const shift = _frame.shifts.widen;
    W += shift * 2; pkgX += shift; bandEndL += shift; badge0 += shift;
    fn0 += shift; contentX += shift;
  }
  // Shift 3 — T/B band widening, top band first, then bottom.
  for (const sh of _frame.shifts.tb) {
    if (sh == null) continue;
    W += sh * 2; pkgX += sh; bandEndL += sh; badge0 += sh;
    fn0 += sh; contentX += sh;
  }
  // Shift 4 — brand translation (Point 3, centred flush
  // emptyRight only): the pinout translates by the flush
  // brand deficit; W and contentX are unmoved (a pure
  // translation inside the canvas — the solver's crop
  // edges already carry it).
  if (_frame.shifts.brand) {
    const shift = _frame.shifts.brand;
    pkgX += shift; bandEndL += shift; badge0 += shift;
    fn0 += shift;
  }
  const contentW = W - contentX * 2;
  const cropFlush = _frame.cropFlush, titleCx = _frame.titleCx;
  let cropLeft = _frame.cropLeft, cropRight = _frame.cropRight;
  // Legend/spec items (data only) — built before the footer
  // solve; the solver takes the count.
  const usedCats = new Set();
  for (const pin of active) for (const ln of linesOf(pin))
    for (const fn of ln.fns) if (!fn.spacer) usedCats.add(fn.cat);
  const legendCats = state.showLegend === false ? [] :
    SETS.map(s => s.name).filter(c => usedCats.has(c) && c !== "Ground" && c !== "Reset");
  const hasRemap = state.showLegend !== false && view === "full" && active.some(p => p.rows.flat().some(f => f.kind === "r"));
  const items = [...legendCats.map(c => ({label:c, cat:c})),
                 ...(hasRemap ? [{label:"Remap", remap:true}] : [])];
  // Footer geometry (footprint width/scale/position, beside
  // area, legend/spec metrics) is solved in model.js.
  const _foot = solveFooter({ contentW, contentX, W,
    cropFlush, cropLeft, cropRight, sideMargin,
    boxW: box.width, boxH: box.height, showFoot,
    footPos: state.style?.footPos, styleFootW: state.style?.footW,
    legendOrSpec: state.showLegend !== false || specLines.length > 0,
    itemsCount: items.length, specCount: specLines.length,
    specFs, specLineH, legendSpecGap: SP.legendSpecGap,
    chipW: CHIP_W, chipH: CHIP_H, gap: GAP, pitch: PITCH(),
    specTotalW, legendPos: state.style?.legendPos,
    besideGap: SP.footerBesideGap,
    // Point 4 height cap: alpha = 0.30 of total chart height
    // H. H >= footY + footH + SP.bottom always (contentBottom
    // includes footY + footerH and footerH >= footH), so
    // footH <= a/(1-a) x (footY + SP.bottom) implies
    // footH <= a x H — sufficient in all branches, exact
    // when the footer drives the chart's bottom.
    footHCap: 0.30 / (1 - 0.30) * (footY + SP.bottom) });
  const { footW, footK, footH, footX, areaL, areaR, areaW, perRow,
    legendRows, legendH, specBlockH, legendSpecH, blockW } = _foot;
  let footerH = _foot.footerH;
  // Chart brand B (2026-12-22): always on (our IP, no option), B2
  // wordmark in the title row at the largest size in the
  // interval [titleFs / 2, titleFs] that fits WITHOUT
  // brand-driven widening (brand interval rule, Mingjie
  // 2026-12-27, revising Point 3's title-size identity;
  // before Point 3, 0.42x), cap-top aligned with title, at
  // least 50 units clear of the title. Flexible side:
  // centred title -> brand left; left title (Datasheet/Swiss) ->
  // brand right. The frame widens only for the interval
  // floor (reserve + brand widen shift + flush need, all
  // sized at titleFs / 2); bounds keep it inside crop/banner
  // frame (Poster banner right crop fix) and follow content
  // edge/margin.
  const brandLeftTitle = THEME.title.align === "left";
  const titleW = titleWF;
  // Point 3 honesty (left title + flush): the placement's
  // left form measures the title from contentX, but a
  // flush left title PAINTS at cropLeft + sideMargin (the
  // title push below) — under the old 0.42 cap the
  // overstatement never bound; at title size it let the
  // brand paint over the title's right end (measured:
  // Datasheet TO-92 at diamond steps, painted gap -253).
  // Pass the painted edge instead, with contentW adjusted
  // so the right content edge (contentX + contentW, the
  // boundR term) is unchanged; boundL is unused by the
  // left form. With avail honest, the placement's own
  // arithmetic keeps the painted separation >= brandGap
  // everywhere (gap == avail - brandExtent(fs) + brandGap
  // by construction); the frame-side widening for this
  // branch is the recorded follow-up in LAYOUT-POINTS-BUILD.
  const brandTitleX = brandLeftTitle && cropFlush
    ? cropLeft + sideMargin : contentX;
  const _brand = solveBrandPlacement({ leftTitle: brandLeftTitle,
    contentX: brandTitleX, contentW: contentW - (brandTitleX - contentX),
    cropLeft, cropRight, titleW, titleCx, titleFs,
    sideMargin, brandGap: 50 });
  const brandFs = _brand.fs, brandX = _brand.x;
  // legend+spec block vertically centred in the footer area beside the
  // package (footer height = max(package, legend+spec), so this is 0
  // whenever legend+spec is the taller column)
  const lpos = state.style?.legendPos || "centre";
  let legendSpecY = footY + (footerH - legendSpecH) / 2;
  // Band centring R2 (Mingjie 2026-12-24 10:41): when the
  // final canvas (the crop) is wider than the pinout group,
  // translate the pinout group horizontally so its ink is
  // CENTRED in the canvas. The title/brand row and the footer
  // row keep their composition — every quantity they read is
  // already snapshotted above and is NOT touched. The ink
  // extent is solved in model.js (solveInkExtent, the image
  // placement helper injected); only the shift applies here.
  // Notebook is skipped: its crop carries a dedicated page
  // margin on the left by design. This sits BEFORE the EP
  // squeeze on purpose: the squeeze's overlap test compares
  // the footer against the GND band's x-extent, and the band
  // paints at the SHIFTED position.
  // Point 5 (Mingjie 2026-12-27): the centred ink extents
  // the Measurements overlay's pinout margins read — solved
  // for every theme (the solver is pure; Notebook merely
  // never APPLIES the shift, its crop carrying a dedicated
  // page margin by design), in final chart coordinates
  // (solver extent + the shift actually applied).
  let inkC = null;
  {
    const _ink = solveInkExtent({ W, pkgX, pkgW, pkgTop, imgAreaH,
      tabEdge, tabReach,
      leftLen: left.length, rightLen: right.length,
      bandEndL, stripLen,
      tbTop: tbLayout?.top ? { len: tbLayout.top.len,
        epOvTop: tbLayout.top.entries.find(e => e.overlay)?.top ?? null } : null,
      tbBottom: tbLayout?.bottom ? { len: tbLayout.bottom.len,
        epOvTop: tbLayout.bottom.entries.find(e => e.overlay)?.top ?? null } : null,
      isQFN, useRatio, gndBottom, epCalloutRelL,
      gndCount: gndChips.length, pitch: PITCH(), gap: GAP,
      isImg, img: (img?.data || img?.src) ? img : null,
      imgBodyW: state.pkgCustom?.bodyW,
      imgBodyL: state.pkgCustom?.bodyL,
      imgK, orientK: ORIENT.k, cropLeft, cropRight }, imagePlacement);
    const s = _ink.s;
    let sApplied = 0;
    if (THEME.id !== "notebook" && Math.abs(s) >= 0.5) {
      W += 2 * s; pkgX += s; bandEndL += s; badge0 += s; fn0 += s;
      sApplied = s;
    }
    inkC = { l: _ink.cL + sApplied, r: _ink.cR + sApplied };
  }
  // The EP footer squeeze is DELETED (P3d, with solveEPSqueeze
  // in model.js): the footer never shares the GND band's row —
  // footOffY stays 0 and the footer keeps its dedicated rows
  // below the band.
  let footOffY = 0;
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
    // EP callout parts keep the body-centred dy too (the
    // prototype's rule): their pin-0 row is the callout, and the
    // footer's vertical reference stays the body, as for a
    // placed pin-0 band.
    footBodyDy = (gndBottom || (state.ep && epCalloutPin))
      ? footerH / 2 - footOffY - (box.bd.y + box.bd.h / 2) * footK
      : (footerH - footH) / 2 - footOffY;
  }
  const contentBottom = Math.max(pinoutBottom,
    showFoot ? footY + footOffY + footBodyDy + footH : 0,
    footerH ? footY + footerH : 0,
    legendSpecH ? legendSpecY + legendSpecH : 0);
  // Bottom margin exact (round 3, point 3): H is DEFINED as
  // contentBottom + SP.bottom — the historic Math.ceil put the
  // painted bottom margin in [SP.bottom, SP.bottom + 1). The
  // margin H - contentBottom is now the spacing value by
  // substitution; emission rounds only the attribute text.
  const H = contentBottom + SP.bottom;
  const cropX0 = cropLeft, cropW0 = cropRight - cropLeft;
  const titleY = SP.top + titleCapH;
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
        out.push(chip(fnX(fn.col), cy, fn, fnDim(fn, query)));
      }
      if (ln.comment) {
        // x: the comment column is the next function column out;
        // the old copy's + CHIP_W - w term was 0 (w = CHIP_W).
        out.push(commentChip(fnX(lastCol + 1), cy, pin, ln.comment));
      }
    });
    const ly = sideLead[side][i];
    leadMap.push([pin.n, Math.round(ly)]);
    // The stub's thickness is the pin's OWN width at the
    // chart scale (solvePinShape, the ONE pin shape — F6
    // revision): a tab-pin draws tabW thick, an ordinary lead
    // leadW thick, exactly the proportions the footprint
    // draws. The stub's LENGTH stays the number slot (stubW).
    // A package with no lead width declared keeps the
    // historic 40 (the footprint draws 0-width leads there
    // too; the chart keeps a visible stub for the number).
    const _shape = solvePinShape(pkg, pin.n);
    const stubH = _shape && _shape.wMm > 0
      ? Math.round(_shape.wMm * unitK * 10) / 10 : 40;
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
      const midY0 = (pkgTop + pkgBot) / 2, R = pkgW / 2;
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
    emitGndBandChips();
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
      : pkgX);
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
            fnDim(fn, query)));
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
        // tbStubW, the pin's own width on the pin's lead axis,
        // the L/R stub's exact dimensions) with the number ON
        // it, in #111 like every on-lead number. No circle,
        // no leader.
        // The stub itself collects in pinStubs, wrapped in this
        // band's own group transform, and flushes BEFORE the
        // body (the shared paint order); its glyph stays in
        // parts, above the body like every pin number. Hidden:
        // no lead at all (the no-number-no-lead ruling) — no
        // stub, no glyph, the slot already collapsed to 14.
        if (pinShown) {
          const lx = sgn < 0 ? -tbStubW : 0;
          // Same ONE pin shape as the L/R stubs (F6
          // revision): thickness = the pin's own width at
          // the chart scale, centred on the lead axis.
          const _shTB = solvePinShape(pkg, pin.n);
          const thTB = _shTB && _shTB.wMm > 0
            ? Math.round(_shTB.wMm * unitK * 10) / 10 : 40;
          pinStubs.push(`<g transform="translate(${ox} ${edgeY}) rotate(-90)"><rect x="${lx}" y="${(e.lead - thTB / 2).toFixed(1)}" width="${tbStubW}" height="${thTB}" fill="${THEME.lead || leadFill(state)}"/></g>`);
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
  const tabPlate = solveTabPlate(pkg, _tab, { x: pkgX, w: pkgW, top: pkgTop, bot: pkgBot }, unitK);
  if (tabPlateDraw) {
    const { w, h, r } = tabPlate,
          // tabPlastic (TO-220F): the plate is moulded over — it
          // takes the BODY fill, exactly the body's own expression,
          // so body + plate read as one plastic silhouette and the
          // hole stays a true cutout in it.
          fill = pkg.tabPlastic ? (THEME.body || pkgFill(state)) : (THEME.lead || leadFill(state));
    if (tabPlate.kind === "lr") {
      const { plateX, holeCx } = tabPlate, ly = tabPlate.cy;
      pinStubs.push(`<path d="M ${plateX.toFixed(1)} ${(ly - h / 2).toFixed(1)} h ${w.toFixed(1)} v ${h.toFixed(1)} h ${(-w).toFixed(1)} Z` +
        (r ? ` M ${(holeCx - r).toFixed(1)} ${ly.toFixed(1)} a ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0 a ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0` : "") +
        `" fill-rule="evenodd" fill="${fill}"/>`);
    } else {
      // The transposed poses: the plate in the band frame (the
      // old tabTB emission form — a rotate(-90) group on the
      // body edge, local x outward, local y along the edge),
      // centred on the body's along-edge centre (pkgW / 2: the
      // lone tab pin's lead sat exactly there).
      const { edgeY, x0, holeX, y0 } = tabPlate;
      pinStubs.push(`<g transform="translate(${pkgX.toFixed(1)} ${edgeY.toFixed(1)}) rotate(-90)"><path d="M ${x0.toFixed(1)} ${y0.toFixed(1)} h ${w.toFixed(1)} v ${h.toFixed(1)} h ${(-w).toFixed(1)} Z` +
        (r ? ` M ${(holeX - r).toFixed(1)} ${(pkgW / 2).toFixed(1)} a ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0 a ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0` : "") +
        `" fill-rule="evenodd" fill="${fill}"/></g>`);
    }
  } else if (tabSmdDraw) {
    const { t, L } = tabPlate,
          fill = pkg.tabPlastic ? (THEME.body || pkgFill(state)) : (THEME.lead || leadFill(state));
    if (tabPlate.kind === "smd-lr") {
      const x = tabPlate.x, ly = tabPlate.cy;
      pinStubs.push(`<rect x="${x.toFixed(1)}" y="${(ly - t / 2).toFixed(1)}" width="${L}" height="${t.toFixed(1)}" fill="${fill}"/>`);
    } else {
      const { cx, y } = tabPlate;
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
    : pkgIsDip(pkg)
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
          return `<path d="${d}" fill="${THEME.body || pkgFill(state)}"/>`; })()
      : `<rect x="${pkgX}" y="${pkgTop}" width="${pkgW}" height="${pkgBot-pkgTop}" fill="${THEME.body || pkgFill(state)}"/>`;
  const pin1Dot = (() => {
    // One dot rule for every package (pin1DotDiaMm above): the
    // historic fixed r14 at a fixed 34 px inset is gone; DIPs gain
    // the same dot beside the notch, headers keep their triangle
    // marker instead. Drawn as the shaded dimple.
    const diaMm = pin1DotDiaMm(Math.min(_bw, _bl));
    // Interior pin 1 (PLCC-52 prototype, 2026-12-27): when pin 1
    // is INTERIOR to its definition side (pinDefOf — neither the
    // first nor the last pin of its side), there is no pin-1
    // corner: the dot sits beside pin 1 itself. Its position is
    // pin 1's SOLVED point on the body edge (padPoint over the
    // pad map — the same solved centres the leaders use), moved
    // inward along the edge's inward NORMAL by PIN1_DOT_INSET
    // radii, then shifted along the edge as needed so its
    // perpendicular distance to BOTH adjacent edges is also at
    // least PIN1_DOT_INSET radii (the clearance the corner rule
    // guarantees). One construction for flat and diamond poses:
    // at a diamond step the side is a SLANTED edge and pin 1's
    // centre is that edge's midpoint — the normal is the edge's
    // own perpendicular, never a vertex bisector. End pins fall
    // through to the corner placements below, unchanged.
    const pin1Def = pinDefOf(pkg, 1);
    if (!hdr && padMap && pin1Def &&
        pin1Def.index > 0 && pin1Def.index < pin1Def.count - 1) {
      const pin1Obj = numbered.find(p => p.n === 1);
      const V = quadDiamond ? diaCorners(W / 2, midY)
        : [[pkgX, pkgTop], [pkgX, pkgBot],
           [pkgX + pkgW, pkgBot], [pkgX + pkgW, pkgTop]];
      const pt = pin1Obj ? padPoint(pin1Obj, V) : null;
      const pe = padMap.get(1);
      if (pt && pe) {
        const r = quadDiamond
          ? diaMm / 2 * (pkgW / (Math.SQRT2 * Math.max(_bw, _bl)))
          : diaMm / 2 * (flatOdd ? pkgW / _bl
            : useRatio ? (pkgBot - pkgTop) / _bl
            : pkgW / _bw);
        const ei = { left: 0, bottom: 1, right: 2, top: 3 }[pe.edge];
        const A = V[ei], B = V[(ei + 1) % 4];
        const C0 = [(V[0][0] + V[2][0]) / 2, (V[0][1] + V[2][1]) / 2];
        let dx = B[0] - A[0], dy = B[1] - A[1];
        const dl = Math.hypot(dx, dy); dx /= dl; dy /= dl;
        // inward normal: the component of (centre - pt) across d
        let nx = (C0[0] - pt[0]) - dx * ((C0[0] - pt[0]) * dx + (C0[1] - pt[1]) * dy),
            ny = (C0[1] - pt[1]) - dy * ((C0[0] - pt[0]) * dx + (C0[1] - pt[1]) * dy);
        const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
        const need = PIN1_DOT_INSET * r;
        let px = pt[0] + nx * need, py = pt[1] + ny * need;
        // Along-edge clamp: perpendicular distance to each
        // adjacent edge (the edges meeting this edge at A and B)
        // must reach `need` too; shifting along d by deficit /
        // sin(angle between the edges) achieves exactly that.
        const adj = [[A, V[(ei + 3) % 4], 1], [B, V[(ei + 2) % 4], -1]];
        for (const [E, F, dir] of adj) {
          let ex = E[0] - F[0], ey = E[1] - F[1];
          const el = Math.hypot(ex, ey); ex /= el; ey /= el;
          const dist = Math.abs((px - E[0]) * ey - (py - E[1]) * ex);
          const sin = Math.abs(dx * ey - dy * ex);
          if (dist < need && sin > 1e-9) {
            const shift = (need - dist) / sin;
            px += dir * dx * shift; py += dir * dy * shift;
          }
        }
        return dimpleDot(px, py, r);
      }
    }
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
  const _silkPl = solveSilkPlacement(_silk, "body",
    { cx: W / 2 + bodyCxShift, cy: midY, k: ORIENT.k, quadDiamond });
  const silkAng = _silkPl.ang;
  const silkText = `<g transform="rotate(${silkAng} ${_silkPl.cx} ${_silkPl.cy})">` +
    silk.map((m,i) => `<text x="${_silkPl.cx}" y="${_silkPl.ys[i].toFixed(0)}" text-anchor="middle" font-family="${fontOf(state,'silk','Mono')}" ${textAttrs(state,'silk')} font-size="${silkFs.toFixed(0)}" fill="${THEME.body ? "#ffffff" : silkFill(state)}">${esc(m)}</text>`).join("") +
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
    const areaRect = `<rect x="${pkgX}" y="${pkgTop}" width="${pkgW}" height="${areaH}" fill="${THEME.body || imgFill(state)}"/>`;
    const _silkAreaPl = solveSilkPlacement(_silk, "area",
      { cx: W / 2, cy: areaCy });
    const silkArea = img?.marking === "hidden" ? "" :
      `<g transform="rotate(${_silkAreaPl.ang} ${_silkAreaPl.cx} ${_silkAreaPl.cy})">` +
      silk.map((m,i) => `<text x="${_silkAreaPl.cx}" y="${_silkAreaPl.ys[i].toFixed(0)}" text-anchor="middle" font-family="${fontOf(state,'silk','Mono')}" ${textAttrs(state,'silk')} font-size="${silkFs.toFixed(0)}" fill="${THEME.body ? "#ffffff" : silkFill(state)}">${esc(m)}</text>`).join("") +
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
      emitGndBandChips();
    }
  }
  // EP CALLOUT drawing (EP build, 2026-12-26; prototype
  // iterations 1-6, revisions 1-7). One row builder for both
  // cases; only the anchors differ. The group flushes with the
  // number furniture (after every leader, before the number
  // glyphs), so the paint-order rule — leaders precede circles
  // — holds for the callout's own line + circle too. Line and
  // circle are one piece of number furniture: with pin numbers
  // hidden, neither draws (the band still does).
  // A. DIAMOND: pin 0 as a full NORMAL row at the vertex
  // height (epLeadY, set by the recentring block above): same
  // band (stripLen), same badge space (spacer-inclusive, as on
  // normal rows), same line, circled number in its slot; the
  // leader runs straight to the body edge at the row's height.
  // B. FLAT: ONE 45-degree line from the body's bottom-left
  // corner to the CENTRE of the circled 0 at the alignment
  // point, and a SHORT band holding the pin's own badge (only
  // if it has one — no badge, the space is RECLAIMED) and its
  // function blocks, packed from drawn content only. A pin 0
  // with no content at all draws no band in case B — line +
  // circle only (case A keeps the full row: it is a band row).
  let epCalloutGroup = null;
  if (epCalloutPin && state.ep) {
    const pin = epCalloutPin;
    const lines = linesOf(pin);
    const leadIdx = leadIdxOf(pin);
    const grp = [];
    const leader = (x1, y1, x2, y2) =>
      `<polyline points="${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" fill="none" stroke="${THEME.muted}" stroke-width="2.5"/>`;
    const circleAt = (cx, cy) => {
      const lbl = REDACT() ? "█" : pinLabel(pin);
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="24" fill="${REDACT() ? "#111" : THEME.bg}" stroke="${THEME.muted}" stroke-width="2"/>` +
        `<text x="${cx.toFixed(1)}" y="${(cy + labelFs(lbl, 28) * .36).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="${labelFs(lbl, 28)}" fill="${REDACT() ? "#fff" : THEME.ink}">${esc(lbl)}</text>`;
    };
    const buildRows = (axisY, badgeCx, chipX, rowLines = lines, leadRow = leadIdx) => {
      const blockTop = axisY - leadRow * LINE_H - LINE_H / 2;
      const rows = [];
      rowLines.forEach((ln, li) => {
        const cy = blockTop + li * LINE_H + LINE_H / 2;
        const fill = rowLines.length > 1 && li % 2 === 0 ? THEME.bandAlt : THEME.band;
        let row = "";
        ln.badges.forEach((b, j) => { if (b.badgeSpacer) return;
          row += badge(badgeCx(j), cy, b); });
        let lastCol = -1;
        for (const fn of ln.fns) {
          lastCol = Math.max(lastCol, fn.col);
          if (fn.spacer) continue;
          row += chip(chipX(fn.col), cy, fn,
            fnDim(fn, query));
        }
        if (ln.comment)
          row += commentChip(chipX(lastCol + 1), cy, pin, ln.comment);
        rows.push({ li, fill, row });
      });
      return { blockTop, rows };
    };
    const stripRect = (x0, x1, blockTop, li, fill) =>
      `<rect x="${x0.toFixed(1)}" y="${(blockTop + li * LINE_H).toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="${LINE_H}" fill="${fill}"${THEME.bandStroke ? ` stroke="${THEME.bandStroke}" stroke-width="2"` : ""}/>`;
    if (quadDiamond) {
      const circCx = bandEndL + epSlot.circOff;
      const { blockTop, rows } = buildRows(epLeadY,
        j => badge0 - j * BP,
        c => fn0 - c * PITCH(), lines, leadIdx);
      const diaV = diaCorners(W / 2, (pkgTop + pkgBot) / 2);
      const diaCyc = [diaV[3], diaV[2], diaV[1], diaV[0]];
      let edgeX = Infinity;
      for (let i = 0; i < 4; i++) {
        const [x1, y1] = diaCyc[i], [x2, y2] = diaCyc[(i + 1) % 4];
        if (y1 === y2) continue;
        const t = (epLeadY - y1) / (y2 - y1);
        if (t >= 0 && t <= 1)
          edgeX = Math.min(edgeX, x1 + t * (x2 - x1));
      }
      if (!isFinite(edgeX)) edgeX = pkgX;
      if (pinShown) grp.push(leader(circCx, epLeadY, edgeX, epLeadY));
      for (const r of rows) {
        if (state.showPinBands !== false)
          grp.push(stripRect(bandEndL - stripLen, bandEndL, blockTop, r.li, r.fill));
        grp.push(r.row);
      }
      if (pinShown) grp.push(circleAt(circCx, epLeadY));
    } else {
      const circCx = pkgX - epOff,
            circCy = bodyBot() + epOff;
      const stripRight = circCx - epSlot.circOff;
      const packed = lines.map(ln => ({ ...ln,
        badges: ln.badges.filter(b => !b.badgeSpacer) }));
      const badgeCount = packed.reduce((m, l) =>
        Math.max(m, l.badges.length), 0);
      const badgeCx = j => stripRight - GAP - BADGE_R - j * BP;
      const fnRight = badgeCount
        ? badgeCx(badgeCount - 1) - BADGE_R - GAP
        : stripRight - GAP;
      const chipX = c => fnRight - CHIP_W - c * PITCH();
      let contentLeft = stripRight;
      if (badgeCount)
        contentLeft = Math.min(contentLeft, badgeCx(badgeCount - 1) - BADGE_R);
      packed.forEach(ln => {
        let lastCol = -1;
        for (const fn of ln.fns) lastCol = Math.max(lastCol, fn.col);
        if (lastCol >= 0)
          contentLeft = Math.min(contentLeft, chipX(lastCol));
        if (ln.comment)
          contentLeft = Math.min(contentLeft, chipX(lastCol + 1));
      });
      const packedLead = Math.max(0,
        packed.findIndex(l => l.badges.length));
      const { blockTop, rows } = buildRows(circCy, badgeCx, chipX,
        packed, packedLead);
      const hasContent = contentLeft < stripRight;
      if (pinShown) grp.push(leader(circCx, circCy, pkgX, bodyBot()));
      for (const r of rows) {
        if (hasContent && state.showPinBands !== false)
          grp.push(stripRect(contentLeft - 14, stripRight, blockTop, r.li, r.fill));
        grp.push(r.row);
      }
      if (pinShown) grp.push(circleAt(circCx, circCy));
    }
    epCalloutGroup = `<g data-ep-callout="1">${grp.join("")}</g>`;
  }
  // Leader lines flush BEFORE the number glyphs (the shared
  // paint-order rule): every leader line in the chart is now in
  // the document, and every circle + number text follows it.
  out.push(...leaderLines);
  if (epCalloutGroup) out.push(epCalloutGroup);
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
      // The drawing itself is the ONE package renderer
      // (packageDrawing above); the chart footer's condition
      // set is: classic-pose turns (footTurns is 0 here), the
      // theme's colours falling back to the state's, its own
      // clip id.
      packageDrawing(state, pkg, box, {
        per: Math.max(1, Math.ceil((pkg.pins || half * 2) / 2)),
        turns: footTurns, clipId: "footImgClip",
        colors: { lead:THEME.lead || leadFill(state), pkg:THEME.body || (pkg.img ? imgFill(state) : pkgFill(state)), silk:THEME.body ? "#ffffff" : silkFill(state), dim:THEME.dim || undefined } }) +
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
  if (opts.measure) {
    // Measurements overlay (Layout toggle, Mingjie 2026-12-27;
    // drawing rules round 3 / B-5 option B): SCREEN-ONLY —
    // app.js passes opts.measure for the live render only;
    // exports and share-link renders never set it, and the flag
    // lives outside chart state, so no file or link can carry
    // the overlay. TWO vocabularies, no third style:
    //   MARGIN LINES — SOLID BLUE (#1565c0), a pair of rails at
    //   BOTH edges of each margin band, drawn from solver
    //   coordinates across the margin's whole region end to
    //   end (frame margins span the full crop; a section's
    //   margin stays inside its section). A rail pair's
    //   separation IS the spacing value by the point-3 proofs,
    //   so its label reports the proof, not a measurement.
    //   OBJECT REGIONS — DASHED RED (#c62828, dash 10 6)
    //   rectangles at the object's TRUE extent: solver-defined
    //   extents, with text objects (title / subtitle / brand /
    //   spec block) at their solved widths (browser-measured
    //   in the app, per-weight table in node; brand at its
    //   exact placement extent, brandExtent).
    // Plus the gaps between the items' union and the frame
    // edges, and each band's extent against the body axis
    // where they differ. Chart units, one decimal, MONO face.
    const ACC = "#c62828", BLUE = "#1565c0";
    const items = [], notes = [], rails = [];
    const rail = (x1, y1, x2, y2) => rails.push({ x1, y1, x2, y2 });
    const bandRailsH = (y, h, x0, x1, v) => { // horizontal band: rails at both edges
      if (h < 0) return;
      rail(x0, y, x1, y); rail(x0, y + h, x1, y + h);
      if (v != null) notes.push({ x: (x0 + x1) / 2, y: y + h / 2 + 10, t: v.toFixed(1) });
    };
    const bandRailsV = (x, w, y0, y1, v) => { // vertical band: rails at both edges
      if (w < 0) return;
      rail(x, y0, x, y1); rail(x + w, y0, x + w, y1);
      if (v != null) notes.push({ x: x + w / 2, y: (y0 + y1) / 2,
        t: v.toFixed(1), rot: -90 });
    };
    const add = (x, y, w, h) => { if (w > 0 && h > 0) items.push({ x, y, w, h }); };
    if (quadDiamond) {
      const cs = diaCorners(W / 2, (pkgTop + pkgBot) / 2);
      const xs = cs.map(c => c[0]), ys = cs.map(c => c[1]);
      add(Math.min(...xs), Math.min(...ys),
        Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    } else add(pkgX, pkgTop, pkgW, bodyBot() - pkgTop);
    if (left.length) add(bandEndL - stripLen, bandTop, stripLen + stubW, bandBottom - bandTop);
    if (right.length) add(W - bandEndL - stubW, bandTop, stripLen + stubW, bandBottom - bandTop);
    if (!quadDiamond && Math.abs((bandBottom - bandTop) - (pkgBot - pkgTop)) >= 0.5)
      notes.push({ x: cropLeft + 70, y: (bandTop + bandBottom) / 2,
        t: `band ${(bandBottom - bandTop).toFixed(1)} vs body ${(pkgBot - pkgTop).toFixed(1)}`, rot: -90 });
    if (bands4) for (const [lay, isTop] of [[tbLayout?.top, true], [tbLayout?.bottom, false]]) {
      if (!lay) continue;
      const ox = isQFN ? Math.round(W / 2 - lay.len / 2)
        : useRatio ? pkgX + (pkgW - lay.len) / 2 : pkgX;
      add(ox, isTop ? pkgTop - lay.ext : bodyBot(), lay.len, lay.ext);
      if (Math.abs(lay.len - pkgW) >= 0.5)
        notes.push({ x: ox + lay.len / 2, y: (isTop ? pkgTop - lay.ext : bodyBot() + lay.ext) + (isTop ? -14 : 40),
          t: `len ${lay.len.toFixed(1)} vs body ${pkgW.toFixed(1)}` });
    }
    if (gndBottom) {
      const tw = gndChips.length * PITCH() - GAP + 28;
      add(W / 2 - tw / 2, bodyBot(), tw, gndBandTop + gndBandH - bodyBot());
    }
    // Point 5: the pinout items end here (body, bands, T/B
    // bands, pin-0 band); the EP callout items are captured
    // separately below — together they span the pinout
    // margins' rails.
    const pinItemCount = items.length;
    if (showFoot) add(footX + footBodyDx, footY + footBodyDy + footOffY,
      box.width * footK, box.height * footK);
    let blockX = null, blockItem = null;
    if (blockW > 0) {
      blockX = lpos === "left" ? areaL : lpos === "right" ? areaR - blockW
        : areaL + (areaW - blockW) / 2;
      add(blockX, legendSpecY, blockW, legendSpecH);
      blockItem = items[items.length - 1];
    }
    const titleItemX = brandLeftTitle ? (cropFlush ? cropLeft + sideMargin : contentX)
      : titleCx - titleWF / 2;
    add(titleItemX, titleY - titleCapH, titleWF, titleCapH + titleDesc);
    if (subtitle) {
      const subW = subtitleW;
      add(brandLeftTitle ? (cropFlush ? cropLeft + sideMargin : contentX)
          : titleCx - subW / 2,
        titleY + subtitleExtra - subCapH, subW, subCapH + subDesc);
    }
    // Margin rails (round 3): every margin as a blue rail pair
    // at both band edges, spanning its region end to end.
    // Frame margins span the full crop; the header margins
    // span the header section — since Point 6 (Mingjie
    // 2026-12-27, Q2 = A) the subtitleGap pair spans the
    // full crop like the full-width top and below-header
    // bands (it formerly spanned the title's extent only);
    // footer margins span the footer section. Rail
    // separations are the spacing values by construction
    // (point-3 proofs in the build record).
    bandRailsH(0, SP.top, cropLeft, cropRight, SP.top);
    bandRailsH(H - SP.bottom, SP.bottom, cropLeft, cropRight, SP.bottom);
    bandRailsV(cropLeft, SP.side, 0, H, SP.side);
    bandRailsV(cropRight - SP.side, SP.side, 0, H, SP.side);
    if (subtitle)
      bandRailsH(titleY + titleDesc, SP.subtitleGap,
        cropLeft, cropRight, SP.subtitleGap);
    bandRailsH(SP.top + headerH, SP.titleGap, cropLeft, cropRight, SP.titleGap);
    bandRailsH(pinoutBottom, SP.footerGap, cropLeft, cropRight, SP.footerGap);
    if (showFoot && blockX != null) {
      // Beside-gap rails from the SOLVED coordinates, not the
      // spacing field — and, since Point 2 variant G2 (Mingjie
      // 2026-12-27, Q1 = A), spanning the TRUE free interval
      // between the package and the legend+spec GROUP: the pair
      // spans [footX + footW, blockX] (footPos left) or
      // [blockX + blockW, footX] (right), and the label is that
      // interval's true width. The earlier form railed the
      // package↔AREA interval [footX + footW, areaL], whose
      // separation is the beside gap field by the point-4
      // substitution in solveFooter; when legendPos centres or
      // rights the block inside its area, the block's own edge
      // sits farther out by the centring slack, so the true
      // package↔group interval is the field value plus that
      // slack (at legendPos left blockX == areaL and the two
      // readings coincide). The geometry-derived form keeps
      // the overlay correct for any spacing state and keeps
      // point 7 independent of point 4's format change.
      if (state.style?.footPos === "right")
        bandRailsV(blockX + blockW, footX - (blockX + blockW),
          footY, footY + footerH, footX - (blockX + blockW));
      else
        bandRailsV(footX + footW, blockX - (footX + footW),
          footY, footY + footerH, blockX - (footX + footW));
      if (legendH && specBlockH)
        bandRailsH(legendSpecY + legendH, SP.legendSpecGap,
          blockX, blockX + blockW, SP.legendSpecGap);
    }
    // The brand (wordmark) as its own object region, at its
    // TRUE extent: width brandExtent(brandFs) (the placement
    // sum the painter advances by), height cap + desc at
    // brandFs against the title's height.
    {
      const bBase = titleY - (titleFs - brandFs) * 0.716;
      const bW2 = brandExtent(brandFs), bH2 = (0.716 + 0.212) * brandFs;
      add(brandX, bBase - 0.716 * brandFs, bW2, bH2);
      notes.push({ x: brandX + bW2 / 2, y: bBase + 0.212 * brandFs + 34,
        t: `${bW2.toFixed(0)}x${bH2.toFixed(0)}` });
    }
    const epItemStart = items.length;
    if (epCalloutGroup) {
      if (quadDiamond) {
        const n = linesOf(epCalloutPin).length, li = leadIdxOf(epCalloutPin);
        add(bandEndL - stripLen, epLeadY - li * LINE_H - LINE_H / 2,
          stripLen + stubW, n * LINE_H);
      } else {
        const circCx = pkgX - epOff, circCy = bodyBot() + epOff;
        const n = linesOf(epCalloutPin).length, li = leadIdxOf(epCalloutPin);
        const leftEdge = Math.min(circCx - 24, pkgX + (epCalloutRelL ?? -epOff - 24));
        add(leftEdge, circCy - li * LINE_H - LINE_H / 2,
          pkgX - leftEdge, n * LINE_H);
      }
    }
    // Block margins (Point 5, Mingjie 2026-12-27): blue rail
    // pairs with exact labels, each shown ONLY when its
    // margin is non-zero, so a centred pair reads as two
    // equal values. Definitions (solver edges):
    //   pinout L/R — crop edge to the CENTRED ink extent
    //     (solveInkExtent's cL/cR plus the shift the R2 site
    //     applied — the same extent the solver centres, so
    //     image parts read their true centred margins, not
    //     the item union's); the rails span the pinout
    //     items' vertical union.
    //   preview T/B — footer area edge (footY / footY +
    //     footerH) to the footprint drawing box's painted
    //     edge (footY + footBodyDy + footOffY, height footH).
    //   legend+spec T/B — footer area edge to the block's
    //     edge (legendSpecY, height legendSpecH).
    {
      const pinItems = [...items.slice(0, pinItemCount),
        ...items.slice(epItemStart)];
      if (pinItems.length && inkC) {
        const pT = Math.min(...pinItems.map(i => i.y)),
          pB = Math.max(...pinItems.map(i => i.y + i.h));
        const mL = inkC.l - cropLeft, mR = cropRight - inkC.r;
        if (mL > 0) bandRailsV(cropLeft, mL, pT, pB, mL);
        if (mR > 0) bandRailsV(inkC.r, mR, pT, pB, mR);
      }
      if (showFoot) {
        const pvT = footBodyDy + footOffY;
        const pvB = footerH - pvT - footH;
        if (pvT > 0) bandRailsH(footY, pvT, footX, footX + footW, pvT);
        if (pvB > 0) bandRailsH(footY + footerH - pvB, pvB,
          footX, footX + footW, pvB);
      }
      if (blockX != null) {
        const lT = legendSpecY - footY;
        const lB = footerH - lT - legendSpecH;
        if (lT > 0) bandRailsH(footY, lT, blockX, blockX + blockW, lT);
        if (lB > 0) bandRailsH(footY + footerH - lB, lB,
          blockX, blockX + blockW, lB);
      }
    }
    const uL = Math.min(...items.map(i => i.x)), uR = Math.max(...items.map(i => i.x + i.w));
    const uT = Math.min(...items.map(i => i.y)), uB = Math.max(...items.map(i => i.y + i.h));
    const gapL = uL - cropLeft, gapR = cropRight - uR, gapT = uT, gapB = H - uB;
    const txt = (x, y, t, rot, anchor) =>
      `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor || "middle"}" font-family="${MONO}" font-size="30" fill="${ACC}"${rot ? ` transform="rotate(${rot} ${x.toFixed(1)} ${y.toFixed(1)})"` : ""}>${t}</text>`;
    const rect = (x, y, w, h) =>
      `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="none" stroke="${ACC}" stroke-width="2" stroke-dasharray="10 6"/>`;
    const line = r =>
      `<line x1="${r.x1.toFixed(1)}" y1="${r.y1.toFixed(1)}" x2="${r.x2.toFixed(1)}" y2="${r.y2.toFixed(1)}" stroke="${BLUE}" stroke-width="2"/>`;
    out.push(`<g data-measurements="1">` +
      rails.map(line).join("") +
      items.filter(i => i !== blockItem).map(i => rect(i.x, i.y, i.w, i.h)).join("") +
      (blockItem ? `<rect data-group="legend-spec" x="${blockItem.x.toFixed(1)}" y="${blockItem.y.toFixed(1)}" width="${blockItem.w.toFixed(1)}" height="${blockItem.h.toFixed(1)}" fill="none" stroke="${BLUE}" stroke-width="2.5"/>` : "") +
      txt(cropLeft + gapL / 2, H / 2, gapL.toFixed(1), -90) +
      txt(cropRight - gapR / 2, H / 2, gapR.toFixed(1), -90) +
      txt(W / 2, Math.max(28, gapT / 2 + 10), gapT.toFixed(1)) +
      txt(W / 2, H - Math.max(16, gapB / 2) + 10, gapB.toFixed(1)) +
      notes.map(n => txt(n.x, n.y, n.t, n.rot, n.anchor)).join("") + `</g>`);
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
    ` data-area-l="${areaL}" data-area-r="${areaR}" data-block-w="${blockW.toFixed(1)}" data-silk-fs="${Math.round(silkFs)}"` +
    (gndBottom ? ` data-pin0-cy="${gndCy.toFixed(1)}" data-pin0-band-top="${gndBandTop.toFixed(1)}"` : "") +
    ` data-footer-h="${footerH.toFixed(1)}" data-legend-spec-y="${legendSpecY.toFixed(1)}"` +
    ` data-brand-fs="${brandFs.toFixed(1)}" data-brand-x="${brandX.toFixed(1)}" data-base-content-w="${baseContentW}"` +
    (leadMap.length ? ` data-lead-y="${leadMap.map(([n, y]) => n + ":" + y).join(",")}"` : "") +
    ` data-legend-spec-h="${legendSpecH.toFixed(1)}" data-chart-theme="${THEME.id}"` +
    ` data-subtitle-extra="${subtitleExtra.toFixed(1)}"${tabDx ? ` data-tab-dx="${tabDx.toFixed(1)}"` : ""}>`;
  return out.join("\n");
}
