// Chart themes (2026-12-22, prototypes themes2-7 approved "ship all").
// A theme is a complete look/feel, not a colour swap: background
// decoration, block form, badge form, title treatment and a palette
// remap for library function sets. User-edited set colours always win
// (only sets still identical to DEFAULT_SETS are remapped), except
// High-Contrast / Print B/W / Redacted where the theme's guarantee
// (AAA contrast, grayscale, redaction) must hold for every block.
// Index is wire format (p3 style slot chartTheme + JSON chartTheme):
// append only, never reorder. 0 = Signature (the house default).
import { DEFAULT_SETS } from "./data.js";

/* ---------- colour helpers ---------- */
const rgb = h => { const n = parseInt(h.slice(1), 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const hex = ([r, g, b]) => "#" + [r, g, b]
  .map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
export const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
const lum = h => rgb(h).map(v => { v /= 255;
  return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; })
  .reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
export const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + .05) / (y + .05);
};
// Nudge bg toward black/white until fg on bg reaches the target ratio.
function ensure(bg, fg, target = 4.5) {
  if (contrast(bg, fg) >= target) return bg;
  const toward = lum(fg) > .18 ? "#000000" : "#ffffff";
  for (let t = .05; t <= 1; t += .05) {
    const c = mix(bg, toward, t);
    if (contrast(c, fg) >= target) return c;
  }
  return toward;
}
const grey = h => { const [r, g, b] = rgb(h);
  const v = Math.round(.299 * r + .587 * g + .114 * b);
  return hex([v, v, v]); };

/* High-Contrast palette: Okabe-Ito hues darkened so white text is
   >= 7:1 (WCAG AAA) on every one; verified in tests. */
const AAA = ["#004c73", "#8f0000", "#000000", "#8a2c00", "#003a70",
  "#5c4300", "#5e0070", "#001a4d", "#7a0045", "#003d36", "#3d4d00",
  "#8f0000", "#004d5c", "#003d33", "#37474f", "#263238", "#102027",
  "#333300", "#263238", "#3d4d00"];

/* Palette modes: how a library set colour is remapped.
   tint = pale fill, black text, set colour as edge (edge:true)
   shade = deep fill, white text    sat = saturated, best-contrast text
   neon = near-black fill, bright set-colour text
   mono = one-hue phosphor           grey = grayscale (Print B/W)
   aaa = explicit AAA palette        none = Signature, untouched      */
function palette(mode, set, idx) {
  const { bg, fg } = set;
  switch (mode) {
    case "none": return { bg, fg };
    case "tint": return { bg: mix(bg, "#ffffff", .84), fg: "#111111", edge: ensure(bg, "#ffffff", 3) };
    case "tintWarm": return { bg: mix(bg, "#fff8e1", .78), fg: "#212121", edge: ensure(bg, "#ffffff", 3) };
    case "shade": return { bg: ensure(mix(bg, "#000000", .45), "#ffffff"), fg: "#ffffff" };
    case "deep": return { bg: ensure(mix(bg, "#0d1b2a", .62), "#ffffff"), fg: "#ffffff" };
    case "sat": { const b = ensure(bg, fg === "#ffffff" ? "#ffffff" : "#111111");
      return { bg: b, fg: contrast(b, "#ffffff") >= contrast(b, "#111111") ? "#ffffff" : "#111111" }; }
    case "pastel": return { bg: ensure(mix(bg, "#ffffff", .55), "#111111"), fg: "#111111" };
    case "neon": { let fg = bg;
      for (let t = 0; contrast("#0a0a12", fg) < 4.5 && t < 1; t += .05)
        fg = mix(bg, "#ffffff", t + .05);
      return { bg: "#0a0a12", fg, edge: bg }; }
    case "monoGreen": return { bg: "#021207", fg: "#7dff9a", edge: "#2e7d32" };
    case "scope": return { bg: "#03140a", fg: "#a7f3c0", edge: "#43a047" };
    case "grey": { const g = grey(bg);
      return contrast(g, "#ffffff") >= 4.5
        ? { bg: ensure(g, "#ffffff"), fg: "#ffffff" }
        : { bg: ensure(g, "#111111"), fg: "#111111" }; }
    case "aaa": return { bg: AAA[idx % AAA.length], fg: "#ffffff" };
    case "sepia": return { bg: ensure(mix(grey(bg), "#8d6e63", .45), "#ffffff"), fg: "#ffffff" };
    case "jam": return { bg: ensure(mix(bg, "#fff3e0", .45), "#3e2723"), fg: "#3e2723" };
    case "sticky": return { bg: mix(bg, "#fff9c4", .62), fg: "#212121", edge: ensure(bg, "#ffffff", 3) };
    default: return { bg, fg };
  }
}

/* Theme tokens consumed by render.js:
   bg/ink/muted  page + title/spec/pin-number text
   band/bandAlt  pin band fills (null = no fill change, still toggleable)
   rx            block corner radius ("pill" = half height)
   chipStroke    outline colour/width for blocks (null = none)
   form          block decoration: studs|roundStuds|sticky|stripe|strip|hatch|glow
   badgeForm     circle|tile|jam|ring|square
   title         {align, font, spacing} treatment
   decor         background decoration key (render.js themeDecor)
   body/lead/dim footprint + package body overrides (null = user choice)
   palette       remap mode above; forcePalette = remap even user sets */
const T = (id, name, group, o) => ({ id, name, group, palette: "none",
  bg: "#ffffff", ink: "#111111", muted: "#607d8b", band: "#e6e6e6",
  bandAlt: "#d9d9d9", rx: 9, form: null, badgeForm: "circle",
  title: {}, decor: null, body: null, lead: null, dim: null, ...o });

export const THEMES = [
  T("signature", "Signature", "Professional", {}),
  T("datasheet", "Datasheet", "Professional", { palette: "tint", rx: 0,
    band: "#f5f5f5", bandAlt: "#eeeeee", decor: "datasheet",
    title: { align: "left", font: "serif" }, dim: "#455a64" }),
  T("blueprint", "Blueprint", "Professional", { palette: "deep", rx: 0,
    bg: "#14507f", ink: "#ffffff", muted: "#bbdefb", band: "#175a8c",
    bandAlt: "#134a75", decor: "blueprint", chipStroke: "#ffffff",
    body: "#0d3a5c", lead: "#bbdefb", dim: "#bbdefb" }),
  T("poster", "Poster", "Fun", { palette: "sat", rx: "pill", form: "glow",
    bg: "#101c3a", ink: "#ffffff", muted: "#ffd54f", band: "#16264d",
    bandAlt: "#12203f", decor: "poster", body: "#0a1226", lead: "#ffd54f",
    dim: "#ffd54f" }),
  T("pcb", "PCB", "Professional", { palette: "deep", rx: 4,
    bg: "#14532d", ink: "#ffffff", muted: "#c8e6c9", band: "#175c33",
    bandAlt: "#124a27", decor: "pcb", chipStroke: "#ffffff",
    body: "#0b3520", lead: "#d4af37", dim: "#c8e6c9" }),
  T("terminal", "Terminal", "Screen", { palette: "monoGreen", rx: 2,
    bg: "#050805", ink: "#7dff9a", muted: "#43a047", band: "#081208",
    bandAlt: "#050d05", decor: "scanlines",
    title: { font: "mono" }, body: "#021207", lead: "#43a047", dim: "#43a047" }),
  T("dark-studio", "Dark Studio", "Screen", { palette: "deep", rx: 12,
    bg: "#1c1f26", ink: "#eceff1", muted: "#90a4ae", band: "#232833",
    bandAlt: "#1f242e", decor: "vignette", body: "#11141a", lead: "#90a4ae",
    dim: "#90a4ae" }),
  T("schematic", "Schematic", "Professional", { palette: "tint", rx: 0,
    bg: "#ffffe0", band: "#fffde7", bandAlt: "#fff9c4", decor: "schematic",
    dim: "#b71c1c" }),
  T("neon", "Neon", "Screen", { palette: "neon", rx: "pill", form: "glow",
    bg: "#07070f", ink: "#ffffff", muted: "#b388ff", band: "#0d0d1a",
    bandAlt: "#0a0a14", decor: "neon", body: "#0a0a12", lead: "#ffffff",
    dim: "#b388ff" }),
  T("swiss", "Swiss", "Professional", { palette: "tint", rx: 0,
    band: "#fafafa", bandAlt: "#f5f5f5", decor: "swiss",
    title: { align: "left" }, dim: "#d32f2f" }),
  T("github-light", "GitHub Light", "Screen", { palette: "tint", rx: 6,
    bg: "#ffffff", ink: "#1f2328", muted: "#59636e", band: "#f6f8fa",
    bandAlt: "#eff1f3", decor: "github", dim: "#0969da" }),
  T("github-dark", "GitHub Dark", "Screen", { palette: "deep", rx: 6,
    bg: "#2d333b", ink: "#e6edf3", muted: "#9da7b3", band: "#343b45",
    bandAlt: "#2f353f", decor: "github", body: "#22272e", lead: "#9da7b3",
    dim: "#79b8ff" }),
  T("oscilloscope", "Oscilloscope", "Screen", { palette: "scope", rx: 4,
    bg: "#03140a", ink: "#a7f3c0", muted: "#66bb6a", band: "#06200f",
    bandAlt: "#041a0c", decor: "scope", title: { font: "mono" },
    body: "#021207", lead: "#66bb6a", dim: "#66bb6a" }),
  T("night-vision", "Night Vision", "Screen", { palette: "monoGreen", rx: 4,
    bg: "#021207", ink: "#7dff9a", muted: "#43a047", band: "#041a0c",
    bandAlt: "#03140a", decor: "night", title: { font: "mono" },
    body: "#010a04", lead: "#43a047", dim: "#43a047" }),
  T("notebook", "Paper Notebook", "Fun", { palette: "tintWarm", rx: 3,
    bg: "#fffef5", band: "#fffdf0", bandAlt: "#fdf6d8", decor: "notebook",
    dim: "#5d4037" }),
  T("high-contrast", "High-Contrast", "Accessibility", { palette: "aaa",
    forcePalette: true, rx: 0, form: "strip", badgeForm: "square",
    bg: "#ffffff", ink: "#000000", muted: "#000000", band: "#ffffff",
    bandAlt: "#f5f5f5", chipStroke: "#000000", chipStrokeW: 4,
    bandStroke: "#000000", dim: "#000000" }),
  T("retro", "Retro", "Fun", { palette: "sepia", rx: 2,
    bg: "#f3e9d2", ink: "#3e2723", muted: "#6d4c41", band: "#eee0c3",
    bandAlt: "#e8d7b4", decor: "retro", title: { font: "serif" },
    dim: "#6d4c41" }),
  T("brick", "Brick", "Fun", { palette: "sat", rx: 0, form: "studs",
    badgeForm: "tile", bg: "#e3f2fd", band: "#d6eaf8", bandAlt: "#c9e2f5",
    decor: "brick", dim: "#1565c0" }),
  T("round-brick", "Round Brick", "Fun", { palette: "sat", rx: 14,
    form: "roundStuds", badgeForm: "tile", bg: "#fce4ec",
    band: "#f8d7e0", bandAlt: "#f4c6d4", decor: "brick", dim: "#ad1457" }),
  T("print-bw", "Print B/W", "Print", { palette: "grey", forcePalette: true,
    rx: 0, form: "hatch", bg: "#ffffff", ink: "#000000", muted: "#424242",
    band: "#f5f5f5", bandAlt: "#eeeeee", chipStroke: "#000000", dim: "#000000" }),
  T("post-it", "Post-it", "Fun", { palette: "sticky", rx: 0,
    bg: "#fff59d", ink: "#3e2723", muted: "#6d4c41", band: "#fff9c4",
    bandAlt: "#fff59d", decor: "postit", dim: "#6d4c41" }),
  T("post-it-board", "Post-it Board", "Fun", { palette: "sticky", rx: 0,
    form: "sticky", bg: "#7a5a3e", ink: "#ffffff", muted: "#ffe0b2",
    band: "#6f5138", bandAlt: "#654a32", decor: "cork",
    body: "#5d4037", lead: "#ffe0b2", dim: "#ffe0b2" }),
  T("bread", "Bread", "Fun", { palette: "jam", rx: "pill", badgeForm: "jam",
    bg: "#fff3e0", ink: "#3e2723", muted: "#8d6e63", band: "#ffecb3",
    bandAlt: "#ffe082", decor: "bread", dim: "#8d6e63" }),
  T("breadboard", "Breadboard", "Fun", { palette: "tint", rx: 4,
    form: "stripe", badgeForm: "ring", bg: "#fafafa",
    band: "#f5f5f5", bandAlt: "#eeeeee", decor: "breadboard", dim: "#c62828" }),
  T("redacted", "Redacted", "Fun", { palette: "none", forcePalette: true,
    rx: 0, bg: "#f5f0e1", ink: "#212121", muted: "#616161",
    band: "#efe8d5", bandAlt: "#e9e0c8", decor: "redacted",
    title: { font: "mono" }, dim: "#616161" }),
];
export const themeByIndex = i =>
  THEMES[Number.isInteger(i) && i >= 0 && i < THEMES.length ? i : 0];

// Colour for a function set under a theme. Library sets (still at
// their DEFAULT_SETS colours) are remapped; user-edited colours win
// unless the theme forces its palette (contrast/grayscale/redaction).
export function themeSetColor(theme, set) {
  const idx = DEFAULT_SETS.findIndex(d => d.name === set.name);
  const isLibrary = idx >= 0 && DEFAULT_SETS[idx].bg === set.bg &&
    DEFAULT_SETS[idx].fg === set.fg;
  if (!isLibrary && !theme.forcePalette) return { bg: set.bg, fg: set.fg };
  return palette(theme.palette, set, idx >= 0 ? idx : set.name.length);
}
