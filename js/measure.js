// Real text measurement (Layout round 3, B-1 hybrid — Mingjie
// 2026-12-27): in the browser, title / spec / brand widths fed
// to the solver are MEASURED with a canvas 2d context, using the
// exact font stack, weight, style and size the painter will
// emit. Outside a browser (node gates, sweeps) there is no
// canvas: measureText returns null and the solver falls back to
// the per-weight measured tables in model.js (FONT_METRICS) —
// the hybrid's other half. A test/app may install a deterministic
// measurer with setTextMeasurer (the B43-style gate route: a
// headless-Chromium measurer is exact for that browser's fonts).
//
// What "exact" means under the hybrid: the measured width is a
// SOLVER INPUT, on the same footing as a package measure — the
// layout (margins, frame, reserves) is computed from it by the
// same exact arithmetic as every other solver quantity, so a
// margin formed from solver coordinates comes out at exactly
// its spacing value by construction, whatever the measured
// width was. Measurement itself is not rounded: widths are
// carried at full float precision into the solver.
let ctx = null;
let installed = null;
const cache = new Map();
export function setTextMeasurer(fn) {
  installed = fn || null;
  cache.clear();
}
// Font stacks, mirroring render.js's fontFamily() mapping (the
// painter's stacks for the named faces) so a measurement is
// taken in the face the chart will actually paint.
export function textStack(name) {
  const n = String(name || "").toLowerCase();
  if (n === "mono") return "ui-monospace,Menlo,Consolas,monospace";
  if (n === "sans") return "system-ui,sans-serif";
  if (n === "serif") return "Georgia,serif";
  if (n === "condensed")
    return "'Noto Sans','Helvetica Neue',Arial,sans-serif";
  return `'${String(name).replace(/'/g, "")}',sans-serif`;
}
// Width of `text` at `size` in the given stack/weight/style, or
// null when no measurement is available (node, no canvas).
export function measureText(text, { family, weight = 400,
    italic = false, size = 100 } = {}) {
  const key = `${family}|${weight}|${italic ? 1 : 0}|${size}|${text}`;
  if (cache.has(key)) return cache.get(key);
  let w = null;
  if (installed) {
    w = installed(text, { family, weight, italic, size });
  } else if (typeof document !== "undefined") {
    ctx = ctx || document.createElement("canvas").getContext("2d");
    if (ctx) {
      ctx.font = `${italic ? "italic " : ""}${weight} ${size}px ${family}`;
      w = ctx.measureText(text).width;
    }
  }
  if (w != null) cache.set(key, w);
  return w;
}
