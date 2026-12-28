// Canonical state, JSON v1, and validation — the one format layer.
//
// Latest format everywhere (2026-12-22, pre-publication cleanup):
// share links are p3 only (codec.js), files are JSON v1 only, and the
// editor state is the canonical shape produced here. There is no
// compatibility shim: the one-time legacy draft rescue
// (migrateLegacyState) was removed on 2026-12-25 (see decisions.md).
import { allPackages, knownPackageIds, DEFAULT_SETS, DEFAULT_SET_COLORS, fallbackSet, LEAD_COLORS, PKG_COLORS, MARKING_COLORS, pkgById, epOf, pin0DefinedFor, pkgPinCount, pinHasContent } from "./data.js";
import { SIDE_KEYS, defaultRightOrder, degradeQuadStep, ratioCapable } from "./model.js";
import { THEMES } from "./themes.js";
import { checkSvgSafety, FONT_NAME_RE } from "./svgsafe.js";
export { FONT_NAME_RE };

// subtitleGap appended (wire order in codec spacing6 is the first six;
// subtitleGap rides in the style extension slot). titleGap is the gap
// below the title block: subtitle baseline -> pinout when a subtitle
// is present, title baseline -> pinout when it is empty (zero height).
// footerBesideGap appended LAST (layout round 3, point 4): the
// horizontal gap between the footprint package and the legend/spec
// block when they sit side by side in the footer. It rides the
// share-link style tuple as its 23rd element, appended only when
// non-default (codec.js), so default links stay byte-identical.
// DEFAULT 50, like the other margins — Mingjie's ruling
// 2026-12-27 16:00 supersedes the round-3 prototype's 40, which
// merely preserved the old hard-coded literal.
export const SPACING_KEYS = ["top", "bottom", "side", "titleGap", "footerGap", "legendSpecGap", "subtitleGap", "footerBesideGap"];
export const DEFAULT_SPACING = { top: 50, bottom: 50, side: 50, titleGap: 50, footerGap: 50, footerBesideGap: 50, legendSpecGap: 25, subtitleGap: 20 };
// Style defaults live in exactly ONE place (duplication audit #2):
// canonicalizeState fills missing style fields from STYLE_DEFAULTS,
// and codec.js pack/unpack elide and restore against the same values,
// so a default can never drift between the state, the JSON and links.
export const STYLE_DEFAULTS = {
  chipW: 150, chipH: 50,
  leadColor: "#c0c0c0", pkgColor: "#111111", markingColor: null,
  titleFs: 100, subtitleFs: 42, blockFs: 36, specFs: 36,
  fonts: { title: "Sans", subtitle: "Sans", block: "Mono", spec: "Sans", silk: "Mono" },
};
// Only the first six spacing keys ride in the share-link tuple
// (subtitleGap, the seventh, rides in the style extension slot) —
// named once here; codec pack and unpack both use it.
export const LINK_SPACING_KEYS = SPACING_KEYS.slice(0, 6);
export const CUSTOM_PKG_TYPES = ["SOIC", "DIP", "QFN", "SOT", "QFP", "HDR", "IMG", "QSOP", "TO", "PLCC"];
// Pin header/socket presets by pitch: square post (head), socket slot
// opening, strip width per row, heights. Since the 2026-12-23
// simplification these are DERIVED dimensions (shown as a read-only
// line, re-derived when Pitch changes); only Lead Size (head for a
// header, slot for a socket) stays directly editable on top.
export const HEADER_PRESETS = {
  "2.54": { head: 0.64, slot: 0.70, stripW: 2.54, stripH: 2.5, post: 6.0, socketH: 8.5 },
  "2":    { head: 0.50, slot: 0.55, stripW: 2.00, stripH: 2.5, post: 5.0, socketH: 7.0 },
  "1.27": { head: 0.40, slot: 0.45, stripW: 1.27, stripH: 1.27, post: 3.5, socketH: 5.0 },
};
export const headerPreset = pitch => HEADER_PRESETS[String(pitch)] ||
  { head: +(pitch*.25).toFixed(2), slot: +(pitch*.28).toFixed(2), stripW: pitch,
    stripH: 2.5, post: 6.0, socketH: 8.5 };
export const CUSTOM_AUTO_KEYS = ["bodyW", "bodyL", "span", "pitch", "lead"];
// Four-side package test on raw (pkg id, pkgCustom) pairs — the
// same predicate orientOf applies to the resolved package (pkgOf
// in render.js reports sides: 4 for QFN/QFP Customs). Used by the
// sides/orient canonical rules below and by codec.js for the
// slot-24 filler mask.
export const isQuadPkg = (pkg, pkgCustom) => pkg === "Custom"
  ? ["QFN", "QFP", "PLCC"].includes(pkgCustom?.type)
  : pkgById(pkg)?.sides === 4;
// Stored body dimensions [W, L] in mm for a four-side package:
// the Custom's own bodyW/bodyL fields, else the catalogue body
// string. Null when unknown. The L=W direction rule (rotation
// fix) reads it: the 45° steps exist only for a square body.
export const quadBodyLW = (pkg, pkgCustom) => {
  if (pkg === "Custom") {
    const c = pkgCustom;
    return c && c.bodyW != null && c.bodyL != null
      ? [c.bodyW, c.bodyL] : null;
  }
  const b = pkgById(pkg)?.body;
  const m = typeof b === "string" && b.match(/([\d.]+)\s*×\s*([\d.]+)/);
  return m ? [+m[1], +m[2]] : null;
};
// Side capability correction (2026-12-24, Mingjie: "disable the
// sides where package does not have pins"): a stored selection
// may only name sides the package's NATURE offers — the same
// capability the editor's sides control applies (sideCapability
// in model.js). Image packages define their own sides and quad
// packages offer all four: untouched. A 1-row header's selection
// is the single-side PICK: only an exact ["left"] names the left
// pick, and anything else corrects to the default (right) pick —
// which is exactly what the pre-correction code rendered for
// such a list anyway (pkgOf's flip1 honours only the exact
// ["left"] form). A stored selection names the PART's edges
// (the frame note at selSidesOf in model.js), so a two-side
// package offers its part-frame pair { left, right } at EVERY
// step — rotation maps the pair onto the chart's { top, bottom }
// at 0°/180° inside selSidesOf — and a stored list is
// intersected with that pair; an empty intersection corrects to
// the class default (absence). Lists written before the frame
// unification named chart sides at turned steps: for a two-side
// part they intersect away to the same absence the locked-on
// pair renders, and selSidesOf's clamp, pair fallback and
// locked-on union render every remaining state exactly as the
// corrected one renders, so the correction changes the stored
// field, never the chart. (The step argument is retained for
// the callers' storage convention in sidesToStore; the pair no
// longer depends on it.)
export function correctSidesSelection(pkg, pkgCustom, step, keep) {
  if (pkg === "Custom" && pkgCustom?.type === "IMG") return keep;
  if (isQuadPkg(pkg, pkgCustom)) return keep;
  if (pkg === "Custom" && pkgCustom?.header?.rows === 1)
    return keep.length === 1 && keep[0] === "left" ? ["left"] : [];
  return keep.filter(k => k === "left" || k === "right");
}
// The canonical storage convention for a (corrected) selection:
// the class default is stored as ABSENCE — all four sides for a
// square-family quad (even step), { left, right } otherwise.
const sidesToStore = (keep, quad, step) => {
  const defSel = quad && step % 2 === 0
    ? SIDE_KEYS : ["left", "right"];
  return keep.length && keep.join() !== defSel.join() ? keep : undefined;
};
// Re-derive a live editor state's stored selection for the
// package it NOW names (the editor calls this on a package
// switch, after the new package's shape is settled): the same
// correction canonicalizeState applies on load, so no side the
// new package does not offer survives the switch.
export function rederiveSides(state) {
  if (!Array.isArray(state?.sides)) return;
  const quad = isQuadPkg(state.pkg, state.pkgCustom);
  const step = Number.isInteger(state.orient) ? state.orient
    : (quad ? 0 : 1);
  const keep = correctSidesSelection(state.pkg, state.pkgCustom, step,
    SIDE_KEYS.filter(k => state.sides.includes(k)));
  const stored = sidesToStore(keep, quad, step);
  if (stored) state.sides = stored; else delete state.sides;
}
// Pin numbers (Layout diagram toggle, one option for every package
// type): shown or hidden — the user never picks a style. Shown: the
// number sits on the lead where the package draws leads, in a circle
// + leader where it does not (the renderer's edge rule). Hidden: no
// numbers, and the number slot is reclaimed for the function blocks.
// Legacy values from the retired four-style control migrate on load:
// "circled" / "dots" / "plain" -> "shown", "none" -> "hidden" (the
// codec's slot-21 index table below keeps the same mapping for
// share links: old indices 0/2/3 -> shown, 1 -> hidden).
export const PIN_NUM_STYLES = ["shown", "hidden"];
export const PIN_NUMS_FROM_SLOT = ["shown", "hidden", "shown", "shown"];
export const pinNumsOf = v =>
  (v === "hidden" || v === "none" || v === false) ? "hidden" : "shown";
// Per-side editor direction (state.sideDir, 2026-12-24
// side-order bundle): { top|left|right|bottom: "desc" } — only
// flipped sides are stored; absence = every side's Pins list
// reads ascending. Editor/readout display only: it never reaches
// the chart renderer. The retired rightOrder pick (the RIGHT
// group's Natural/Reverse preference, 2026-12-23) is still
// accepted on read and migrated in canonicalizeState — "reverse"
// named the old descending RIGHT display, which is exactly
// sideDir.right under the shared trend rule — but it is never
// written any more. RIGHT_ORDERS stays as that migration's
// vocabulary.
export const RIGHT_ORDERS = ["natural", "reverse"];
// SIDE_DIR_KEYS is the canonical SIDE_KEYS list itself, under
// this vocabulary's name (audit Batch D #2): the sideDir keys
// are the four sides in canonical order, and codec.js's slot
// bit weights read that same order.
export const SIDE_DIR_KEYS = SIDE_KEYS;
// The retired rightOrder model's PACKAGE default for a state —
// migration vocabulary for codec.js (legacy-link bake + the
// slot-26 new-semantics marker). Mirrors defaultRightOrder in
// data.js on the signals a canonical state carries: an Image
// package (pkgCustom type IMG, or a catalogue image package) and
// odd/even headers defaulted Reverse; everything else Natural.
export function legacyDefaultOrder(state) {
  const c = state?.pkgCustom;
  if (c) {
    if (c.type === "IMG") return "reverse";
    if (c.header) return c.header.numbering === "sequential" ? "natural" : "reverse";
    return "natural";
  }
  return defaultRightOrder(pkgById(state?.pkg));
}
// Number-field text handling (2026-12-23): ONE tolerant parser for
// every decimal input in the editor. The old handlers parsed with
// +value || 0 on every keystroke and the sync functions rewrote the
// field from the model, so typing "2.54" ate the dot at "2." and the
// value landed as 254 (pitch), 775 (75.7 mm), 640 (0.64 mm) — and a
// cleared field forced 0 into the model. Now: parseNumText returns
// the value only for a COMPLETE number ("2.54", "-40", ".5"); the
// intermediate text a user passes through while typing ("", "-",
// "2.", ".") returns null, and callers HOLD the model (and never
// rewrite the focused field) until the text completes or commits.
export function parseNumText(t) {
  t = String(t ?? "").trim();
  if (!/^[+-]?(\d+(\.\d+)?|\.\d+)([eE][+-]?\d+)?$/.test(t)) return null;
  const v = Number(t);
  return Number.isFinite(v) ? v : null;
}
// Model value -> field text: shortest round-trip with FP tails
// (0.30000000000000004) rounded away at 1e-10.
export function fmtNum(v) {
  if (!Number.isFinite(v)) return "";
  return String(Math.round(v * 1e10) / 1e10);
}
// Step a field's TEXT by its step with decimal-exact arithmetic, so
// the +/- steppers never produce 2.5900000000000003 and work from
// intermediate text too (unparseable text starts from the fallback,
// normally the current model value).
export function stepNumText(text, step, dir, fallback = 0) {
  const cur = parseNumText(text);
  const base = cur !== null ? cur : (Number.isFinite(fallback) ? fallback : 0);
  const dec = s => { const p = String(s).split(".")[1]; return p ? p.length : 0; };
  const f = 10 ** Math.max(dec(base), dec(step));
  return fmtNum(Math.round((base + dir * step) * f) / f);
}
// Natural size of an SVG from its viewBox: [w, h] exactly as
// written (unrounded), or null when the text carries no usable
// viewBox. ONE parser (audit #10) for both the renderer —
// imageDims' fallback for SVG bytes without stored iw/ih — and
// the editor's svgNaturalDims, which rounds the result into the
// stored iw/ih and adds its own width/height-attr fallback.
export function svgViewBoxSize(text) {
  const m = String(text).match(/viewBox\s*=\s*"([\d.\s-]+)"/);
  if (!m) return null;
  const p = m[1].trim().split(/\s+/).map(Number);
  return p.length === 4 && p[2] > 0 && p[3] > 0 ? [p[2], p[3]] : null;
}
export const FONT_KEYS = ["title", "subtitle", "block", "spec", "silk"];
// Font-name whitelist (audit #1, 2026-12-24): a stored font name is
// a single family name, never markup or a CSS list. It may start with
// a letter or digit and then use the characters real family names use
// (letters/digits incl. non-Latin scripts, space, dot, hyphen,
// underscore, +, &, parentheses, apostrophes) — but never a double
// quote, angle bracket, semicolon, slash or other character that
// could break out of the SVG font-family attribute the name lands in.
// canonicalizeState rejects anything else; render.js additionally
// esc()s the family it emits (defence in depth for names that reach
// the renderer without canonicalizing, e.g. a live editor edit).
export const VIEW_VALUES = ["full", "no-remap"];
export const META_KEYS = ["author", "source", "license", "notes"];
const BADGE_CAT = { IO: "GPIO", A: "ADC", "5V": "Power", P: "Power", G: "Ground" };

const isObj = v => v !== null && typeof v === "object" && !Array.isArray(v);
export function normalizeColor(c) {
  if (typeof c !== "string") return null;
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c.trim());
  if (!m) return null;
  const h = m[1].toLowerCase();
  return "#" + (h.length === 3 ? [...h].map(x => x + x).join("") : h);
}
const fail = msgs => { throw new Error(msgs.join(" ")); };

// Merged EP option (2026-12-22): state.ep alone means "Show Exposed
// Pad (EP / Pin 0)" — optional and inherent packages alike, plus
// imported Pin 0 data on a no-EP package. A stale ep flag with neither
// EP nor Pin 0 data is cleared here. Pin 0 row rule (2026-12-22,
// user "Do it"): the row exists only if EP is checked OR it has a
// function/block; empty + unchecked is pruned (nothing to keep).
export function epAvailable(state) {
  // THE pin-0 definition (EP build, 2026-12-26): one rule with
  // data.js pin0DefinedFor and app.js pin0Defined — defined iff
  // the package carries `ep` (EP present, a boolean since the
  // EP consistency build) OR a sequence places pin 0; a bare
  // Custom TYPE never synthesises one. For a
  // Custom part the package is the part's own pkgCustom, whose
  // sequences are its sides; a pin-0 row with content also
  // defines it (pin0DefinedFor's Custom clause).
  if (state.pkg === "Custom")
    return pin0DefinedFor(
      { ep: state.pkgCustom?.ep, sidesABCD: state.pkgCustom?.sides }, state);
  return pin0DefinedFor(pkgById(state.pkg), state);
}

function canonBlock(b, where, errs) {
  // Positional file form (format rollout 2026-12-25): a block may be
  // a tagged array — ["f", text, cat] function, ["fr", text, cat]
  // remap, ["b", text, cat] badge, ["c", text] comment, ["fs"]
  // spacer, ["bs"] badge spacer. The tag is validated, never guessed;
  // the object form below stays accepted permanently (D7).
  if (Array.isArray(b)) {
    const [tag, text, cat] = b;
    const arity = { f: 3, fr: 3, b: 3, c: 2, fs: 1, bs: 1 }[tag];
    if (arity == null) {
      errs.push(`${where}: unknown block tag "${tag}" (use "f", "fr", "b", "c", "fs" or "bs").`);
      return null;
    }
    if (b.length !== arity) {
      errs.push(`${where}: block "${tag}" takes ${arity} element${arity > 1 ? "s" : ""}.`);
      return null;
    }
    if (tag === "fs") return { spacer: true };
    if (tag === "bs") return { badgeSpacer: true };
    if (typeof text !== "string" || !text.trim()) {
      errs.push(`${where}: block "${tag}" text is empty.`); return null;
    }
    if (tag === "c") return { comment: text };
    if (typeof cat !== "string" || !cat) {
      if (tag === "b") return { badge: text, cat: BADGE_CAT[text] || "Default" };
      errs.push(`${where}: function "${text}" has no function set (cat).`); return null;
    }
    if (tag === "b") return { badge: text, cat };
    return tag === "fr" ? { label: text, cat, kind: "r" } : { label: text, cat };
  }
  if (!isObj(b)) { errs.push(`${where}: block must be an object.`); return null; }
  const types = [b.spacer === true, b.badgeSpacer === true,
    typeof b.badge === "string", typeof b.comment === "string",
    typeof b.label === "string"].filter(Boolean).length;
  if (types !== 1) {
    errs.push(`${where}: block must be exactly one of function (label), badge, comment, spacer, badgeSpacer.`);
    return null;
  }
  if (b.spacer) return { spacer: true };
  if (b.badgeSpacer) return { badgeSpacer: true };
  if (typeof b.badge === "string") {
    if (!b.badge.trim()) errs.push(`${where}: badge text is empty.`);
    const cat = typeof b.cat === "string" && b.cat ? b.cat : BADGE_CAT[b.badge] || "Default";
    return { badge: b.badge, cat };
  }
  if (typeof b.comment === "string") {
    if (!b.comment.trim()) errs.push(`${where}: comment text is empty.`);
    return { comment: b.comment };
  }
  if (!b.label.trim()) errs.push(`${where}: function label is empty.`);
  if (typeof b.cat !== "string" || !b.cat) errs.push(`${where}: function "${b.label}" has no function set (cat).`);
  if (b.kind != null && b.kind !== "r") errs.push(`${where}: kind must be "r" (remapping) or omitted.`);
  return b.kind === "r" ? { label: b.label, cat: b.cat, kind: "r" }
                        : { label: b.label, cat: b.cat };
}

// Validate + normalize any editor-shaped state into the canonical
// shape. Returns a fresh object; never mutates the input. Unknown
// categories are auto-added as sets (library colours when the name is
// a predefined set, grey otherwise) instead of silently collapsing to
// set 0. Duplicate set names, unknown packages, bad colours and other
// unrecoverable problems throw one human-readable Error.
// The ONE derivation of a governed Custom's chart-side
// assignment (sidePins4) from its sequences (sides): A = left,
// B = bottom, C = right, D = top (the SEQ_OF_SIDE mapping);
// pin 0 belongs to no assignment list (it seats from its solved
// entry) and offset elements contribute nothing. A quad type
// (QFN/QFP/PLCC) whose derived assignment is two-side-only gets
// NO sidePins4 at all — its placement derives from the
// perimeter, and a left/right-only assignment would collapse
// the chart to two bands (the rule canonicalizeState applies
// below). Returns undefined in that case, else the assignment.
// Every writer of pkgCustom.sides must store this derivation
// alongside (canonicalizeState does; the Pins editor's sequence
// commits do — B18: a commit that wrote the sequences alone
// left the two stores disagreeing, the dragged side silently
// de-governed, and its offset cards vanished from the listing).
export function deriveSidePins4(sides, type) {
  if (!sides) return undefined;
  const pinsOf = seq => (seq || []).flatMap(e =>
    typeof e === "number" ? (e === 0 ? [] : [e])
    : (e && "pin" in e && e.pin !== 0) ? [e.pin] : []);
  const sp4 = { top: pinsOf(sides.D), left: pinsOf(sides.A),
    right: pinsOf(sides.C), bottom: pinsOf(sides.B) };
  if (["QFN", "QFP", "PLCC"].includes(type) &&
      !sp4.top.length && !sp4.bottom.length)
    return undefined;
  return sp4;
}

export function canonicalizeState(input) {
  const errs = [];
  if (!isObj(input)) fail(["Pinout data must be an object."]);
  if (typeof input.part !== "string") errs.push('Missing "part" (part name).');
  const pkgIds = [...knownPackageIds()];
  // With no catalogue source at all (module-load placeholder
  // states before the index/registry exist) the check is skipped
  // rather than guessed; every real load path registers or
  // fetches the index first (P7 loader fix).
  if (typeof input.pkg !== "string" || (input.pkg !== "Custom" && pkgIds.length && !pkgIds.includes(input.pkg)))
    errs.push(`Unknown package "${input.pkg}". Use a catalogue package (${pkgIds.slice(0, 4).join(", ")}, …) or "Custom" with pkgCustom dimensions.`);
  const strArr = (v, name) => {
    if (v == null) return [];
    if (!Array.isArray(v) || v.some(x => typeof x !== "string")) {
      errs.push(`"${name}" must be an array of strings.`); return [];
    }
    return [...v];
  };
  const str = (v, name) => {
    if (v == null) return "";
    if (typeof v !== "string") { errs.push(`"${name}" must be a string.`); return ""; }
    return v;
  };
  const bool = (v, name, def) => {
    if (v == null) return def;
    if (typeof v !== "boolean") { errs.push(`"${name}" must be true or false.`); return def; }
    return v;
  };
  if (input.rightOrder != null && !RIGHT_ORDERS.includes(input.rightOrder))
    errs.push('"rightOrder" must be "natural" or "reverse".');
  if (input.sideDir != null &&
      (!isObj(input.sideDir) ||
       Object.entries(input.sideDir).some(([k, v]) =>
         !SIDE_DIR_KEYS.includes(k) || v !== "desc")))
    errs.push('"sideDir" must be an object mapping a side ("top", "left", "right", "bottom") to "desc" (flipped sides only).');
  if (input.view != null && !VIEW_VALUES.includes(input.view))
    errs.push('"view" must be "full" or "no-remap".');

  // meta: preserved verbatim (JSON only; share links do not carry it)
  const meta = {};
  if (input.meta != null) {
    if (!isObj(input.meta)) errs.push('"meta" must be an object.');
    else for (const k of [...META_KEYS, ...Object.keys(input.meta).filter(k => !META_KEYS.includes(k)).sort()])
      if (input.meta[k] !== undefined) meta[k] = input.meta[k];
  }
  for (const k of META_KEYS) if (typeof meta[k] !== "string") meta[k] = meta[k] == null ? "" : String(meta[k]);

  // style
  const st = isObj(input.style) ? input.style : {};
  if (input.style != null && !isObj(input.style)) errs.push('"style" must be an object.');
  const num = (v, name, def, { min = 0, exclusive = false } = {}) => {
    if (v == null) return def;
    if (typeof v !== "number" || !Number.isFinite(v) || (exclusive ? v <= min : v < min)) {
      errs.push(`"${name}" must be a number ${exclusive ? ">" : ">="} ${min}.`); return def;
    }
    return v;
  };
  const fontsIn = isObj(st.fonts) ? st.fonts : {};
  const fonts = { ...STYLE_DEFAULTS.fonts };
  // Combined file form (format rollout 2026-12-25): a role may be
  // [family, size, attrs] — attrs "B"/"I"/"BI", omitted when neither.
  // The split feeds the same four state structures; an explicit
  // state field (flat size, bold/italic map entry) wins over the
  // combined value when both are present.
  const combSize = {}, combBold = {}, combItalic = {};
  for (const k of FONT_KEYS) {
    const v = fontsIn[k];
    if (Array.isArray(v)) {
      if (typeof v[0] !== "string" || !v[0]) errs.push(`Font "${k}" must be a font name.`);
      else if (!FONT_NAME_RE.test(v[0]))
        errs.push(`Font "${k}" contains characters that are not allowed in a font name.`);
      else fonts[k] = v[0];
      if (v[1] !== undefined) combSize[k] = v[1];
      if (v[2] !== undefined && !["B", "I", "BI"].includes(v[2]))
        errs.push(`Font "${k}" attributes must be "B", "I" or "BI".`);
      else {
        // In the combined form an omitted attrs element is
        // EXPLICIT: neither bold nor italic (not "unspecified").
        combBold[k] = typeof v[2] === "string" ? v[2].includes("B") : false;
        combItalic[k] = typeof v[2] === "string" ? v[2].includes("I") : false;
      }
      continue;
    }
    if (v == null) continue;
    if (typeof v !== "string" || !v) errs.push(`Font "${k}" must be a font name.`);
    else if (!FONT_NAME_RE.test(v))
      errs.push(`Font "${k}" contains characters that are not allowed in a font name.`);
    else fonts[k] = v;
  }
  const fsIn = { title: st.titleFs, subtitle: st.subtitleFs, block: st.blockFs,
    spec: st.specFs, silk: st.silkFs };
  for (const k of FONT_KEYS) if (fsIn[k] == null && combSize[k] !== undefined) fsIn[k] = combSize[k];
  const boldIn = isObj(st.bold) ? st.bold : {};
  const bold = {};
  for (const k of FONT_KEYS) bold[k] = bool(boldIn[k] ?? combBold[k], `bold.${k}`,
    k === "title" || k === "block" || k === "spec");
  const italicIn = isObj(st.italic) ? st.italic : {};
  const italic = {};
  for (const k of FONT_KEYS) italic[k] = bool(italicIn[k] ?? combItalic[k], `italic.${k}`, false);
  // legacy underline (removed 2026-12-22) is accepted and stripped
  const spacingIn = isObj(st.spacing) ? st.spacing : {};
  if (st.spacing != null && !isObj(st.spacing))
    errs.push('"style.spacing" must be an object with top/bottom/side/titleGap/footerGap/legendSpecGap/subtitleGap/footerBesideGap.');
  const spacing = {};
  for (const k of SPACING_KEYS) spacing[k] = num(spacingIn[k], `spacing.${k}`, DEFAULT_SPACING[k]);
  // Position letters are the file form (format rollout 2026-12-25):
  // "L"/"C"/"R" normalise to the state's words here, so every entry
  // path accepts both spellings.
  const legendPos = { L: "left", C: "centre", R: "right", center: "centre" }[st.legendPos]
    ?? st.legendPos ?? "centre";
  if (!["left", "centre", "right"].includes(legendPos))
    errs.push('"legendPos" must be "left", "centre" or "right".');
  const footPosIn = { L: "left", R: "right" }[st.footPos] ?? st.footPos;
  if (st.footPos != null && !["left", "right"].includes(footPosIn))
    errs.push('"footPos" must be "left" or "right".');
  // Colours (format rollout Phase 3, 2026-12-25): state carries the
  // paint itself — a #rrggbb hex (normalised like set colours), or
  // the field's one special value (leadColor "url(#leadGrad)",
  // pkgColor "none", markingColor null = Auto). The pre-rollout
  // palette NAMES are mapped here, in the one funnel every entry
  // path passes through (file load, editor, storage, link decode),
  // so old files, downloads, saved states and links stay readable
  // permanently; the data.js tables survive as this map's source
  // and the editor's preset list. Returns undefined when unset,
  // null only for the mapped marking "Auto".
  const colorOf = (v, table, special, what) => {
    if (v == null) return undefined;
    if (typeof v === "string" && Object.hasOwn(table, v)) v = table[v];
    if (v == null) return null; // legacy marking "Auto" -> null
    if (v === special) return v;
    const hex = normalizeColor(v);
    if (hex) return hex;
    errs.push(`Unknown ${what} "${v}". Use a #rrggbb colour` +
      (special !== undefined ? ` or "${special}"` : "") +
      `, or a legacy name (${Object.keys(table).join(", ")}).`);
    return undefined;
  };
  const leadColor = colorOf(st.leadColor, LEAD_COLORS, "url(#leadGrad)", "lead color");
  const pkgColor = colorOf(st.pkgColor, PKG_COLORS, "none", "package color");
  const markingColor = colorOf(st.markingColor, MARKING_COLORS, undefined, "marking color");
  if (st.chartTheme != null && (!Number.isInteger(st.chartTheme) ||
      st.chartTheme < 0 || st.chartTheme >= THEMES.length))
    errs.push(`Unsupported chart theme ${st.chartTheme}. Use 0-${THEMES.length - 1} (${THEMES.map(t => t.name).join(", ")}).`);
  const style = {
    chipW: num(st.chipW, "chipW", STYLE_DEFAULTS.chipW, { exclusive: true }),
    chipH: num(st.chipH, "chipH", STYLE_DEFAULTS.chipH, { exclusive: true }),
    leadColor: leadColor ?? STYLE_DEFAULTS.leadColor,
    pkgColor: pkgColor ?? STYLE_DEFAULTS.pkgColor,
    markingColor: markingColor ?? STYLE_DEFAULTS.markingColor,
    // Marking direction (silkRot amendment, 2026-12-26): the
    // part's own style.silkRot wins; absent, the default is the
    // PACKAGE's declared direction — the catalogue package's
    // "silkRot" field, or pkgCustom.silkRot for a Custom part —
    // and 0 when the package declares none. There is NO
    // per-family fallback: the catalogue generator writes the
    // effective direction into every non-DIP package file (90)
    // and DIP files omit the field (= 0), so an exception is a
    // data edit in a package file, never code.
    silkRot: ((num(st.silkRot, "silkRot",
      input.pkg === "Custom" ? (input.pkgCustom?.silkRot ?? 0)
        : (pkgById(input.pkg)?.silkRot ?? 0),
      { min: -Infinity }) % 360) + 360) % 360,
    titleFs: num(fsIn.title, "titleFs", STYLE_DEFAULTS.titleFs, { exclusive: true }),
    subtitleFs: num(fsIn.subtitle, "subtitleFs", STYLE_DEFAULTS.subtitleFs, { exclusive: true }),
    blockFs: num(fsIn.block, "blockFs", STYLE_DEFAULTS.blockFs, { exclusive: true }),
    specFs: num(fsIn.spec, "specFs", STYLE_DEFAULTS.specFs, { exclusive: true }),
    silkFs: fsIn.silk == null ? undefined : num(fsIn.silk, "silkFs", undefined, { exclusive: true }),
    fonts, bold, italic,
    footPos: footPosIn || "left",
    legendPos,
    showSpec: bool(st.showSpec, "showSpec", true),
    spacing,
    footW: st.footW == null ? undefined : num(st.footW, "footW", undefined, { exclusive: true }),
    chartTheme: st.chartTheme ?? 0,
  };

  // custom package: only meaningful (and only kept) for pkg "Custom"
  let pkgCustom;
  if (input.pkg === "Custom") {
    const c = input.pkgCustom;
    if (!isObj(c)) errs.push('Package "Custom" needs "pkgCustom" dimensions.');
    else {
      if (!Number.isInteger(c.pins) || c.pins < 2) errs.push('"pkgCustom.pins" must be an integer >= 2.');
      const type = c.type ?? "SOIC";
      // F3 (2026-12-27): the file shape groups the body into one
      // object — "body": {"w", "l"} — the pkgCustom mirror of
      // F2's package body. The flat bodyW/bodyL pair is still
      // accepted (files saved before F3) and migrates on the
      // next write; the object wins when both are present. The
      // runtime keeps the flat pair — this block is the one
      // translation point.
      const bodyIn = isObj(c.body) ? c.body : null;
      if (bodyIn)
        for (const k of ["w", "l"])
          if (typeof bodyIn[k] !== "number" || !Number.isFinite(bodyIn[k]) || bodyIn[k] <= 0)
            errs.push(`"pkgCustom.body.${k}" must be a number > 0 (mm).`);
      for (const k of ["bodyW", "bodyL", "span", "pitch", "lead"])
        // IMG lead may be exactly 0 (2026-12-24): an image area
        // has no leads, and 0 is its default; every other field
        // and type still needs a positive dimension.
        if (bodyIn && (k === "bodyW" || k === "bodyL")) continue;
        else if (typeof c[k] !== "number" || !Number.isFinite(c[k]) ||
            (k === "lead" && type === "IMG" ? c[k] < 0 : c[k] <= 0))
          errs.push(`"pkgCustom.${k}" must be a number > 0 (mm).`);
      if (!CUSTOM_PKG_TYPES.includes(type))
        errs.push(`Unknown custom package type "${c.type}". Use one of: ${CUSTOM_PKG_TYPES.join(", ")}.`);
      const auto = c.auto ?? [];
      if (!Array.isArray(auto) || auto.some(k => !CUSTOM_AUTO_KEYS.includes(k)))
        errs.push(`"pkgCustom.auto" may only contain: ${CUSTOM_AUTO_KEYS.join(", ")}.`);
      // "auto" is a retired field (2026-12-24, Auto/Manual
      // removed): validated above, then DROPPED — canonical
      // states and new files never carry it, like pin "num".
      pkgCustom = { pins: c.pins, bodyW: bodyIn ? bodyIn.w : c.bodyW,
        bodyL: bodyIn ? bodyIn.l : c.bodyL, span: c.span,
        pitch: c.pitch, lead: c.lead, type };
      // Package marking direction (silkRot amendment,
      // 2026-12-26): the same key as the package files and the
      // part style; canonicalize resolves the part's default
      // from it (see the style block above). Absent = 0.
      if (c.silkRot != null) {
        if (![0, 90, 180, 270].includes(c.silkRot))
          errs.push('"pkgCustom.silkRot" must be 0, 90, 180 or 270.');
        else pkgCustom.silkRot = c.silkRot;
      }
      // EP presence (EP consistency build, 2026-12-26): the same
      // form as the package files — a BOOLEAN, true = the Custom
      // has an exposed pad; no size is stored (unified EP model).
      // The EP build's object form ({} / { w, l }) is accepted on
      // read and migrates to true; false drops. A Custom part's
      // EP is its own data; no type ever synthesises one.
      if (c.ep != null) {
        if (c.ep === true || isObj(c.ep)) pkgCustom.ep = true;
        else if (c.ep !== false)
          errs.push('"pkgCustom.ep" must be true (EP presence only; no size is stored).');
      }
      // Package default orientation (package `orient` amendment,
      // 2026-12-26): a STEP INDEX with the part-orient meaning —
      // 0-3 two-sided, 0-7 four-sided (Q7 range vs side structure).
      // Four-sided here = a quad type, or a stored assignment /
      // sequence populating the B/D (top/bottom) sides.
      if (c.orient != null) {
        const quadC = ["QFN", "QFP", "PLCC"].includes(type)
          || !!(c.sidePins4 && (c.sidePins4.top?.length || c.sidePins4.bottom?.length))
          || !!(c.sides && (c.sides.B?.length || c.sides.D?.length));
        if (!Number.isInteger(c.orient) || c.orient < 0
            || c.orient > (quadC ? 7 : 3))
          errs.push(`"pkgCustom.orient" must be an integer step index (${quadC ? "0-7, 45° steps" : "0-3, 90° steps"}).`);
        else pkgCustom.orient = c.orient;
      }
      // Tab fields (phase (a2)): a TO custom may declare its tab
      // as drawing geometry, with the catalogue's own field names
      // (tabW / tabL / tabHole / tabHoleQ / tabSide / tabPlastic)
      // so pkgOf passes them through untouched and the renderer
      // draws the plate exactly as it does for a catalogue TO.
      // tabSide defaults to "right" (the catalogue TO form: pins
      // on the left, tab on the right) when geometry is present
      // but no side is named. Tab fields on any other type are
      // rejected — no other custom shape draws a tab.
      // F3 (2026-12-27): the file shape groups the tab into one
      // object — "tab": {"w", "l", "hole", "holeQ", "side",
      // "pin", "plastic"} with the ABCD side — the pkgCustom
      // mirror of F1's package tab object. The flat tab* fields
      // are still accepted (files saved before F3) and migrate
      // on the next write; the object wins when both are
      // present. The runtime keeps the flat fields, the word
      // side, and carries the pin as tabPin (data-only, as in
      // F1 — no code reads it yet).
      const tabIn = isObj(c.tab) ? c.tab : null;
      const TAB_ABCD_TO_SIDE = { A: "left", B: "bottom", C: "right", D: "top" };
      if (tabIn && tabIn.side != null && !(tabIn.side in TAB_ABCD_TO_SIDE))
        errs.push('"pkgCustom.tab.side" must be "A", "B", "C" or "D".');
      if (tabIn && tabIn.pin != null && (!Number.isInteger(tabIn.pin) || tabIn.pin < 1))
        errs.push('"pkgCustom.tab.pin" must be an integer >= 1.');
      const tc = tabIn ? {
        tabW: typeof tabIn.w === "number" ? tabIn.w : c.tabW,
        tabL: typeof tabIn.l === "number" ? tabIn.l : c.tabL,
        tabHole: typeof tabIn.hole === "number" ? tabIn.hole : c.tabHole,
        tabHoleQ: typeof tabIn.holeQ === "number" ? tabIn.holeQ : c.tabHoleQ,
        tabSide: tabIn.side != null ? TAB_ABCD_TO_SIDE[tabIn.side] : c.tabSide,
        tabPlastic: tabIn.plastic === true ? true : c.tabPlastic,
      } : c;
      const tabKeys = ["tabW", "tabL", "tabHole", "tabHoleQ", "tabSide", "tabPlastic"];
      // F6: the PIN-TAB shape — w + pin, no plate
      // geometry (no l / hole / holeQ / side / plastic) — is
      // valid on ANY custom type, mirroring the catalogue's
      // one pin-tab package (SOT-223): the tab is a numbered
      // pin, seated by its side sequence, and pinDefOf
      // (model.js) seats it on both surfaces. The fields
      // carry as the flat runtime pair tabW / tabPin, exactly
      // as the TO branch below carries the pin alongside its
      // plate geometry.
      const pinOf = tabIn && Number.isInteger(tabIn.pin) && tabIn.pin >= 1
        ? tabIn.pin
        : (Number.isInteger(c.tabPin) && c.tabPin >= 1 ? c.tabPin : undefined);
      const pinTabShape = tc.tabW != null && pinOf !== undefined &&
        tc.tabL == null && tc.tabHole == null && tc.tabHoleQ == null &&
        tc.tabSide == null && tc.tabPlastic == null;
      if (pinTabShape) {
        if (typeof tc.tabW !== "number" || !Number.isFinite(tc.tabW) || tc.tabW <= 0)
          errs.push('"pkgCustom.tabW" must be a number > 0 (mm).');
        else { pkgCustom.tabW = tc.tabW; pkgCustom.tabPin = pinOf; }
      } else if (tabKeys.some(k => tc[k] != null)) {
        if (type !== "TO")
          errs.push('"pkgCustom.tab*" fields are only valid for type "TO".');
        else {
          for (const k of ["tabW", "tabL"])
            if (typeof tc[k] !== "number" || !Number.isFinite(tc[k]) || tc[k] <= 0)
              errs.push(`"pkgCustom.${k}" must be a number > 0 (mm).`);
          for (const k of ["tabHole", "tabHoleQ"])
            if (tc[k] != null && (typeof tc[k] !== "number" || !Number.isFinite(tc[k]) || tc[k] <= 0))
              errs.push(`"pkgCustom.${k}" must be a number > 0 (mm).`);
          const ts = tc.tabSide ?? "right";
          if (!["left", "right", "top", "bottom"].includes(ts))
            errs.push('"pkgCustom.tabSide" must be "left", "right", "top" or "bottom".');
          if (typeof tc.tabW === "number" && tc.tabW > 0 &&
              typeof tc.tabL === "number" && tc.tabL > 0) {
            pkgCustom.tabW = tc.tabW; pkgCustom.tabL = tc.tabL;
            if (tc.tabHole != null) pkgCustom.tabHole = tc.tabHole;
            if (tc.tabHoleQ != null) pkgCustom.tabHoleQ = tc.tabHoleQ;
            pkgCustom.tabSide = ts;
            if (tc.tabPlastic === true) pkgCustom.tabPlastic = true;
            // The pin rides from the tab object on read; a
            // runtime state already carrying tabPin (canonicalize
            // is applied to canonical states too) keeps it.
            const inPin = tabIn && Number.isInteger(tabIn.pin) && tabIn.pin >= 1
              ? tabIn.pin
              : (Number.isInteger(c.tabPin) && c.tabPin >= 1 ? c.tabPin : undefined);
            if (inPin !== undefined) pkgCustom.tabPin = inPin;
          }
        }
      }
      // The ONE side assignment for custom parts (2026-12-24
      // unification): pkgCustom.sidePins4 below. The legacy
      // two-side form sidePins = [[left pins in chart order],
      // [right pins in chart order]] is still accepted on read
      // (old JSON files and share links) and canonicalizes into
      // sidePins4 with top/bottom empty — the identical
      // assignment, never a different model.
      if (c.sidePins != null) {
        if (!Array.isArray(c.sidePins) || c.sidePins.length !== 2 ||
            c.sidePins.some(s => !Array.isArray(s) ||
              s.some(n => !Number.isInteger(n) || n < 1 || n > c.pins)))
          errs.push('"pkgCustom.sidePins" must be [[left pin numbers], [right pin numbers]] within the pin count.');
        else pkgCustom.sidePins4 = { top: [], left: [...c.sidePins[0]],
          right: [...c.sidePins[1]], bottom: [] };
      }
      // Four-side physical assignment (2026-12-23 design v2):
      // sidePins4 = { top, left, right, bottom } pin numbers in
      // band reading order (left/right top->bottom, top/bottom
      // left->right) for parts whose pins sit on any side
      // (modules, boards, two-side parts included — their top and
      // bottom lists are simply empty). Mutually exclusive with
      // the legacy sidePins; each pin at most once across the
      // four sides; unlisted pins stay unplaced (they surface in
      // the editor's ungrouped trailing group).
      if (c.sidePins4 != null) {
        const b = c.sidePins4, keys = SIDE_KEYS;
        if (c.sidePins != null)
          errs.push('"pkgCustom.sidePins4" replaces "sidePins" — a package defines one or the other, not both.');
        else if (!isObj(b) || Object.keys(b).some(k => !keys.includes(k)) ||
            keys.some(k => b[k] != null && (!Array.isArray(b[k]) ||
              b[k].some(n => !Number.isInteger(n) || n < 1 || n > c.pins))))
          errs.push('"pkgCustom.sidePins4" must be { top, left, right, bottom } arrays of pin numbers within the pin count.');
        else if (new Set(keys.flatMap(k => b[k] || [])).size !==
                 keys.reduce((a, k) => a + (b[k] || []).length, 0))
          errs.push('"pkgCustom.sidePins4" lists a pin more than once; each pin belongs to exactly one side.');
        else pkgCustom.sidePins4 = Object.fromEntries(
          keys.map(k => [k, [...(b[k] || [])]]));
      }
      // Filled ABCD sequences (Function 7 P6): pkgCustom.sides is
      // the Custom package's own definition, in exactly the
      // package-file grammar (§1.4): a bare number is a pin,
      // {"offset": mm} is a standalone centre-offset element,
      // {"pin": n, "rows": r} is a multi-row pin. When present it
      // IS the side assignment: the assignment is DERIVED from
      // the sequences (A = left, B = bottom, C = right, D = top —
      // the SEQ_OF_SIDE mapping), superseding any stored
      // sidePins4 / sidePins form, so every consumer that reads
      // sidePins4 reads the sequences' own assignment and the
      // file writes the definition only (sparsePkgCustom drops
      // the derived assignment). Pin 0 is an ordinary sequence
      // element (Q5): it belongs to no assignment list — it seats
      // from its solved entry — and may appear at most once.
      // A negative offset is legal only as a side's LAST element
      // (the editor-appended end offset, the signed fill
      // remainder of §5.2); anywhere else it is a data error.
      if (c.sides != null) {
        const SKEYS = ["A", "B", "C", "D"];
        if (!isObj(c.sides) || Object.keys(c.sides).some(k => !SKEYS.includes(k)) ||
            SKEYS.some(k => c.sides[k] != null && !Array.isArray(c.sides[k])))
          errs.push('"pkgCustom.sides" must be { A, B, C, D } arrays of sequence elements (pin numbers, {"offset": mm}, {"pin", "rows"}).');
        else {
          const seen = new Set();
          let badEl = false, dup = false, badNeg = false;
          const sides = {};
          for (const k of SKEYS) {
            const arr = c.sides[k] || [];
            sides[k] = arr.map((el, i) => {
              if (Number.isInteger(el)) {
                if (el < 0 || el > c.pins) badEl = true;
                else { if (seen.has(el)) dup = true; seen.add(el); }
                return el;
              }
              if (isObj(el) && Object.keys(el).length === 1 && "offset" in el) {
                const v = el.offset;
                if (typeof v !== "number" || !Number.isFinite(v)) badEl = true;
                else if (v < 0 && i !== arr.length - 1) badNeg = true;
                return { offset: v };
              }
              if (isObj(el) && "pin" in el && "rows" in el &&
                  Object.keys(el).length === 2) {
                const n = el.pin, r = el.rows;
                if (!Number.isInteger(n) || n < 0 || n > c.pins ||
                    !Number.isInteger(r) || r < 1) badEl = true;
                else { if (seen.has(n)) dup = true; seen.add(n); }
                return { pin: n, rows: r };
              }
              badEl = true; return el;
            });
          }
          if (badEl)
            errs.push('"pkgCustom.sides" elements must be pin numbers within the pin count, {"offset": mm} or {"pin": n, "rows": r}.');
          else if (dup)
            errs.push('"pkgCustom.sides" lists a pin more than once; each pin belongs to exactly one side.');
          else if (badNeg)
            errs.push('"pkgCustom.sides": a negative offset is only legal as a side\'s last element (the appended end offset).');
          else {
            pkgCustom.sides = sides;
            // The assignment is derived through the ONE shared
            // helper (deriveSidePins4 above); the quad drop
            // below then applies to a sidePins4 that arrived by
            // any other route (a stored form with no sides).
            const sp4 = deriveSidePins4(sides, type);
            if (sp4) pkgCustom.sidePins4 = sp4;
            else delete pkgCustom.sidePins4;
          }
        }
      }
      // Quad customs (QFN/QFP/PLCC) derive their pin placement
      // from the perimeter (physicalBands), never from a stored
      // assignment: a two-side-only sidePins4 (top/bottom empty —
      // the pattern an IMG board's left/right columns leave
      // behind, and the shape the legacy sidePins conversion
      // above produces) cannot place a pin on the top or bottom
      // edge, so as a quad package's assignment it collapses the
      // chart to two bands and strands any pin it does not list.
      // Drop it for quad types; the perimeter derivation takes
      // over. Two-side and IMG customs keep theirs — for them a
      // left/right assignment IS the package definition.
      if (["QFN", "QFP", "PLCC"].includes(type) && pkgCustom.sidePins4 &&
          !pkgCustom.sidePins4.top.length && !pkgCustom.sidePins4.bottom.length)
        delete pkgCustom.sidePins4;
    }
  }

  // pin header/socket config (pkgCustom.type "HDR"): generated
  // HDR-1xN / HDR-2xN, pitch cells symmetric, head/slot dimensions.
  if (pkgCustom?.type === "HDR") {
    const h = isObj(input.pkgCustom.header) ? input.pkgCustom.header : {};
    const pitch = typeof h.pitch === "number" && h.pitch > 0 ? h.pitch : 2.54;
    const pre = headerPreset(pitch);
    const rows = h.rows === 1 ? 1 : 2;
    const positions = Number.isInteger(h.positions) && h.positions >= 2
      ? Math.min(40, h.positions) : Math.max(2, Math.round(pkgCustom.pins / rows));
    const hn = (v, def) => typeof v === "number" && Number.isFinite(v) && v > 0 ? v : def;
    pkgCustom.header = {
      rows, positions, pitch,
      kind: h.kind === "socket" ? "socket" : "header",
      numbering: h.numbering === "sequential" ? "sequential" : "odd-even",
      head: hn(h.head, pre.head), slot: hn(h.slot, pre.slot),
      stripW: hn(h.stripW, pre.stripW), stripH: hn(h.stripH, pre.stripH),
      post: hn(h.post, pre.post), socketH: hn(h.socketH, pre.socketH),
      rowSpacing: hn(h.rowSpacing, pitch),
      // Pin 1 marker is ALWAYS shown (2026-12-23 simplification):
      // the option was removed from the editor; a stored false in
      // an old file is accepted and upgraded to true here.
      pin1: true,
    };
    pkgCustom.pins = rows * positions;
    pkgCustom.bodyW = +(rows * pkgCustom.header.stripW).toFixed(3);
    pkgCustom.bodyL = +(positions * pitch).toFixed(3);
    pkgCustom.span = pkgCustom.bodyW;
    pkgCustom.pitch = pitch;
    pkgCustom.lead = pkgCustom.header.kind === "socket"
      ? pkgCustom.header.slot : pkgCustom.header.head;
  }

  // IC image. The mode is IMPLICIT (2026-12-23 rework): an image on
  // an Image package (pkgCustom.type "IMG") renders in the defined
  // image area; on any other package it renders as an overlay
  // clipped inside the IC body. A stored "mode" is accepted for old
  // files but ignored — the canonical mode is derived from the
  // package. Bytes live in JSON/draft only, never in the share link
  // (codec carries the config; a downscaled copy may ride in
  // image.link). An image whose bytes are absent simply renders as
  // no image — there is no "missing" placeholder or error state.
  // The retired follow-anchors keys (anchors, showNumbers, leaders)
  // are likewise accepted on input — they remain in JSON_IMAGE_KEYS
  // so old files and links are not flagged — and dropped here:
  // never stored, never emitted (duplication audit #12).
  let image = null;
  if (input.image != null) {
    if (!isObj(input.image)) errs.push('"image" must be an object or null.');
    else {
      const im = input.image;
      const mode = pkgCustom?.type === "IMG" ? "replace" : "overlay";
      // External image source (image.src, 2026-12-25, Mingjie's
      // "Ship it" on SPEC-FINAL): an HTTPS raster URL, or an
      // app-relative library/... raster path. A present, valid src
      // is the image's ONE source: embedded bytes are cleared and
      // the share-link copy is forced null, while iw/ih still travel
      // so layout is final before the remote bitmap arrives.
      // Refusals (spec §1): http:// is refused (mixed content) and a
      // linked SVG is refused (upload stays the only SVG door, so
      // the one strict no-script rule holds at every door); any
      // other unusable form is dropped, not stored.
      const srcRaw = typeof im.src === "string" ? im.src.trim() : "";
      let src = "";
      if (srcRaw) {
        if (/^http:\/\//i.test(srcRaw))
          errs.push("Image link refused: use HTTPS, not HTTP (mixed content).");
        else if (/\.svg(?:[?#]|$)/i.test(srcRaw))
          errs.push("Linked SVG is not accepted. Upload the SVG instead, so it can be sanitized.");
        else if (/^https:\/\//i.test(srcRaw)) {
          try {
            const u = new URL(srcRaw);
            if (u.protocol === "https:" &&
                /\.(?:png|jpe?g|webp|gif)$/i.test(u.pathname)) src = srcRaw;
          } catch {}
        } else if (/^library\/[^\s"'<>]+\.(?:png|jpe?g|webp)$/i.test(srcRaw))
          src = srcRaw;
      }
      const data = src ? "" : typeof im.data === "string" ? im.data : "";
      if (data && !/^data:image\/(png|jpeg|webp|svg\+xml)[;,]/.test(data))
        errs.push('"image.data" must be a PNG/JPEG/WebP/SVG data URI.');
      if (data.length > 3000000) errs.push('"image.data" is too large (max ~3 MB data URI); downscale the image.');
      if (data.startsWith("data:image/svg+xml")) {
        // ONE shared SVG rule for both doors (js/svgsafe.js,
        // Mingjie 2026-12-25: reject dangerous, clean+warn benign
        // at upload): stored bytes must already be in the upload
        // sanitizer's output language, in the one canonical
        // encoding the sanitizer produces. The old byte-regex
        // deny-list is retired — it let a base64-wrapped scripted
        // SVG, raw <style>, <foreignObject> and DOCTYPE/ENTITY
        // through untouched, and rejected visible <text> that
        // merely contained the words "href=" (the checker treats
        // character data as data). Internal paint references
        // url(#id) to a gradient present in the same document
        // stay allowed (audit B4).
        if (!data.startsWith("data:image/svg+xml,"))
          errs.push('"image.data" SVG must be sanitized (stored in the plain URI-encoded form, not base64/charset).');
        else {
          let svg = "";
          try { svg = decodeURIComponent(data.slice(data.indexOf(",") + 1)); } catch { errs.push('"image.data" SVG is not valid URI encoding.'); }
          if (svg) {
            const chk = checkSvgSafety(svg);
            if (!chk.ok)
              errs.push(`"image.data" SVG must be sanitized (it contains ${chk.reasons[0]}).`);
          }
        }
      }
      const inum = (v, def, lo, hi) => typeof v === "number" && Number.isFinite(v)
        ? Math.min(hi, Math.max(lo, v)) : def;
      // Link copy: a downscaled image that rides inside a share link
      // when the whole link fits the budget (app.js decides sizes).
      // null = no copy; the full image stays in JSON/draft only.
      let link = null;
      if (!src && typeof im.link === "string" && im.link) {
        if (!/^data:image\/(png|jpeg|webp)[;,]/.test(im.link))
          errs.push('"image.link" must be a PNG/JPEG/WebP data URI.');
        else if (im.link.length > 60000)
          errs.push('"image.link" is too large for a share-link copy (max ~60 KB data URI).');
        else link = im.link;
      } else if (!src && im.link != null && im.link !== "")
        errs.push('"image.link" must be a data URI string or null.');
      // Fit modes (2026-12-23): "fit" = ratio kept, scale/offsets
      // ignored — contain into an IC body, HEIGHT-DRIVEN in the
      // Image package area (displayed height = area height, so
      // the displayed pitch equals the row pitch by construction);
      // "stretch" = fill the
      // area on both axes; "custom" = the user's scale/offsets
      // apply (contain inside the scaled box). Legacy migration:
      // "contain" becomes "fit" when the transform is identity and
      // "custom" when scale/offsets actually move the image (the
      // old contain+transform rendering); "cover" becomes "custom";
      // a transformed legacy "stretch" also becomes "custom" (its
      // offsets now meet-fit instead of stretching — the one
      // accepted rendering change for legacy files).
      const transformed = (im.scale ?? 1) !== 1 || (im.offsetX ?? 0) !== 0 ||
        (im.offsetY ?? 0) !== 0 || (im.ptX ?? 0) !== 0 || (im.ptY ?? 0) !== 0;
      const fit = ["fit", "stretch", "custom"].includes(im.fit) ? im.fit
        : im.fit === "contain" ? (transformed ? "custom" : "fit")
        : im.fit === "cover" ? "custom"
        : im.fit === "stretch" ? (transformed ? "custom" : "stretch")
        : "fit";
      const imgScale = inum(im.scale, 1, 0.1, 4);
      image = {
        mode, data,
        ...(src ? { src } : {}),
        name: typeof im.name === "string" ? im.name.slice(0, 200) : "",
        fit,
        opacity: inum(im.opacity, 1, 0, 1),
        scale: imgScale,
        // Independent Y scale for Custom fit (the Stretch Y
        // control). Absent in older files: defaults to scale, so
        // every pre-existing Custom rendering is unchanged. Only
        // emitted when it actually differs from scale, so a file
        // with no stretch (or an even stretch) stays byte-identical.
        ...(inum(im.scaleY, imgScale, 0.1, 4) !== imgScale
          ? { scaleY: inum(im.scaleY, imgScale, 0.1, 4) } : {}),
        offsetX: inum(im.offsetX, 0, -1, 1), offsetY: inum(im.offsetY, 0, -1, 1),
        // Precise move in chart units (pt), MATH coordinates:
        // +X = right, +Y = UP (render converts to SVG's y-down).
        // The fine control beside the coarse fraction offsets;
        // render adds both. (Pre-2026-12-23 files stored ptY/offsetY
        // y-down; the in-repo examples were migrated in the same
        // change — see docs/decisions.md.)
        ptX: inum(im.ptX, 0, -4000, 4000), ptY: inum(im.ptY, 0, -4000, 4000),
        // Natural pixel size of the stored bytes (set at upload;
        // the editor backfills older files on load). Only the
        // aspect is used: the Image-area Fit is height-driven and
        // needs it to size the displayed width. Omitted when
        // unknown (the area fit then falls back to contain).
        ...(typeof im.iw === "number" && im.iw > 0 &&
            typeof im.ih === "number" && im.ih > 0
          ? { iw: Math.round(im.iw), ih: Math.round(im.ih) } : {}),
        link,
        rotate: ((im.rotate || 0) % 360 + 360) % 360 % 45 === 0
          ? ((im.rotate || 0) % 360 + 360) % 360 : 0,
        flipX: im.flipX === true || im.flip === true,
        flipY: im.flipY === true,
        marking: ["over", "under", "hidden"].includes(im.marking) ? im.marking : "over",
      };
    }
  }

  // sets
  const sets = [];
  if (input.sets != null) {
    if (!Array.isArray(input.sets)) errs.push('"sets" must be an array.');
    else input.sets.forEach((s, i) => {
      // Positional file form (format rollout 2026-12-25):
      // [name, fg, bg] — Mingjie's order. Object form stays accepted.
      if (Array.isArray(s)) {
        if (s.length !== 3 || typeof s[0] !== "string" || !s[0].trim()) {
          errs.push(`Set ${i + 1}: a positional set is [name, fg, bg] with a non-empty name.`); return;
        }
        s = { name: s[0], fg: s[1], bg: s[2] };
      }
      if (!isObj(s) || typeof s.name !== "string" || !s.name.trim()) {
        errs.push(`Set ${i + 1}: "name" must be a non-empty string.`); return;
      }
      const bg = normalizeColor(s.bg), fg = normalizeColor(s.fg);
      if (!bg || !fg) errs.push(`Set "${s.name}": bg/fg must be hex colors like "#1e9bf0".`);
      sets.push({ name: s.name, bg: bg || DEFAULT_SET_COLORS.bg, fg: fg || DEFAULT_SET_COLORS.fg });
    });
  }
  const seenSets = new Set();
  for (const s of sets) {
    if (seenSets.has(s.name)) errs.push(`Duplicate function set name "${s.name}". Set names must be unique.`);
    seenSets.add(s.name);
  }

  // (Function 7 P7: the per-pin gap carriers {gap, gapSet,
  // gapList} and their {rows, pt|mm} values are DELETED with the
  // V1 reset — pin spacing lives only in the definition
  // sequences (packages' "sides", pkgCustom.sides). A gap key in
  // an input is ignored, unread, exactly like the legacy "num".)

  // pins
  const pins = [];
  if (!Array.isArray(input.pins) || !input.pins.length)
    errs.push('"pins" must be a non-empty array.');
  else {
    const seenPins = new Set();
    input.pins.forEach((pin, pi) => {
      // Positional file form (format rollout 2026-12-25, Px): a pin
      // is [n, row, row, …] with an optional trailing object carrying
      // the gap fields ({gap, gapSet, gapList} — the rest of the pin
      // object). Rows are arrays, so the trailer is unambiguous.
      // Object form stays accepted permanently (D7).
      if (Array.isArray(pin)) {
        const rest = pin.slice(1);
        const trailer = rest.length && isObj(rest[rest.length - 1]) ? rest.pop() : {};
        pin = { n: pin[0], rows: rest, ...trailer };
      }
      if (!isObj(pin) || !Number.isInteger(pin.n) || pin.n < 0) {
        errs.push(`Pin ${pi + 1}: "n" must be an integer >= 0 (0 = exposed pad).`); return;
      }
      if (seenPins.has(pin.n)) errs.push(`Duplicate pin number ${pin.n}. Pin numbers must be unique.`);
      seenPins.add(pin.n);
      if (!Array.isArray(pin.rows)) { errs.push(`Pin ${pin.n}: "rows" must be an array of rows.`); return; }
      const rows = pin.rows.map((row, ri) => {
        if (!Array.isArray(row)) { errs.push(`Pin ${pin.n} row ${ri + 1}: row must be an array of blocks.`); return []; }
        const blocks = row.map((b, bi) => canonBlock(b, `Pin ${pin.n} row ${ri + 1} block ${bi + 1}`, errs))
          .filter(Boolean);
        if (blocks.filter(b => b.comment).length > 1)
          errs.push(`Pin ${pin.n} row ${ri + 1}: at most one comment per row.`);
        // invariant: badges first, comment last (stable within each group)
        return [...blocks.filter(b => b.badge || b.badgeSpacer),
                ...blocks.filter(b => !b.badge && !b.badgeSpacer && !b.comment),
                ...blocks.filter(b => b.comment)];
      });
      const out = { n: pin.n, rows: rows.length ? rows : [[]] };
      // The pin's display number is always its true n (pin-number
      // customization removed 2026-12-24). A legacy "num" key in the
      // input is accepted (it stays in JSON_PIN_KEYS and the schema)
      // and dropped here, unread — every pin prints its true number,
      // even one a package leaves unnumbered.
      pins.push(out);
    });
  }

  // auto-add sets for categories the pins use (encounter order)
  for (const pin of pins) for (const row of pin.rows) for (const b of row)
    if (b.cat && !seenSets.has(b.cat)) {
      seenSets.add(b.cat);
      const lib = DEFAULT_SETS.find(s => s.name === b.cat);
      sets.push(lib ? structuredClone(lib) : fallbackSet(b.cat));
    }
  if (!sets.length)
    sets.push(...structuredClone(DEFAULT_SETS.filter(s =>
      ["GPIO", "Power", "Ground", "Default"].includes(s.name))));

  // Side capability belongs to the package STYLE, not to the
  // data (2026-12-24): DIP means dual-inline — exactly two
  // sides — for a Custom part as much as for a catalogue one.
  // A style with no top/bottom assignment in its own frame
  // (non-quad, non-IMG; headers are columnar) cannot carry
  // one: top/bottom lists in a stored sidePins4 empty out
  // (their pins stay unplaced, visible in the editor's
  // ungrouped group), so no file or link can put a pin on a
  // side the style does not have. IMG parts are the
  // exception — an image board's sides are the user's to
  // define — and quad styles keep all four.
  const styleHasFourSides = isQuadPkg(input.pkg, pkgCustom) ||
    (pkgCustom != null && pkgCustom.type === "IMG");
  if (!styleHasFourSides && pkgCustom && pkgCustom.sidePins4) {
    pkgCustom.sidePins4.top = [];
    pkgCustom.sidePins4.bottom = [];
  }
  // The effective orientation step, after the L=W migration
  // (rotation fix): the diamond steps exist only for a square
  // body, so a stored diamond step on a rectangular quad migrates
  // DOWN to the preceding square step (45° -> 0°, 135° -> 90°,
  // 225° -> 180°, 315° -> 270°) before the sides default and the
  // orient field below are computed — both must see the migrated
  // step, not the stored one. The rule itself is the shared
  // degradeQuadStep (model.js); orientOf calls it for in-memory
  // states.
  const quadPkg = isQuadPkg(input.pkg, pkgCustom);
  // Package `orient` resolution (amendment, 2026-12-26): part
  // orient > package orient > class default. The package value is
  // the catalogue package file's "orient" field, or
  // pkgCustom.orient for a Custom part; orientDefault (model.js)
  // remains only the class fallback.
  const pkgOrientRaw = input.pkg === "Custom" ? pkgCustom?.orient
    : pkgById(input.pkg)?.orient;
  const pkgOrient = Number.isInteger(pkgOrientRaw)
    && pkgOrientRaw >= 0 && pkgOrientRaw <= (quadPkg ? 7 : 3)
    ? pkgOrientRaw : null;
  const resolvedOrientDefault = pkgOrient ?? (quadPkg ? 0 : 1);
  let effStep = Number.isInteger(input.orient) ? input.orient
    : resolvedOrientDefault;
  if (quadPkg) effStep = degradeQuadStep(effStep,
    quadBodyLW(input.pkg, pkgCustom));

  // Side selection (2026-12-23 design v2; default amended by
  // Mingjie's 2026-12-23 ruling on the rollout screenshot): any
  // non-empty subset of { top, left, right, bottom } the chart
  // draws bands for. The CLASS DEFAULT is stored as ABSENT; a
  // stored selection is kept in canonical SIDE_KEYS order with
  // duplicates removed. The default is { left, right } for every
  // package EXCEPT a four-side package in the SQUARE orientation
  // family, whose default is ALL FOUR sides — the true 4-side
  // pinout (a quad shown on two sides fans its remaining pins out
  // through 45° diagonals, which is not a 4-side presentation).
  // So an explicit ["left", "right"] on a square-family quad is a
  // real stored selection, honoured as stored; everywhere else it
  // still decodes to the absence, exactly as before. The family
  // comes from the raw orient step (absent = the class default:
  // step 0 for quads — square; odd quad steps are the diamond).
  // On top of the storage convention, the capability correction
  // (correctSidesSelection above) intersects the list with the
  // sides the package's nature offers, so an impossible side in
  // a stored state loads corrected, never honoured.
  let sides;
  if (input.sides != null) {
    if (!Array.isArray(input.sides) || !input.sides.length ||
        input.sides.some(k => !SIDE_KEYS.includes(k)))
      errs.push('"sides" must be a non-empty array drawn from "top", "left", "right", "bottom".');
    else {
      // Capability correction (2026-12-24): the validated list
      // is intersected with the sides the package's nature
      // offers before the storage convention applies — a stored
      // selection naming an impossible side loads corrected.
      const keep = correctSidesSelection(input.pkg, pkgCustom, effStep,
        SIDE_KEYS.filter(k => input.sides.includes(k)));
      sides = sidesToStore(keep, quadPkg, effStep);
    }
  }

  // Orientation (2026-12-23 design v3, rollout zero point): ONE
  // step index per part. 4-sided ICs step 45° (0..7; default 0° =
  // step 0, the square with pin 1 on the bottom), every other
  // package steps 90° (0..3; default 90° = step 1, the classic
  // 2-side pose). The class default is stored as ABSENT, exactly
  // like the side selection, so existing files/links are
  // untouched. See orientOf in data.js for the family/parity
  // rules. The stored value is the MIGRATED step (effStep above):
  // a diamond step on a rectangular quad loads as its preceding
  // square step, and landing on the class default drops the
  // field, as usual.
  let orient;
  if (input.orient != null) {
    const quad = quadPkg;
    if (!Number.isInteger(input.orient) || input.orient < 0 ||
        input.orient > (quad ? 7 : 3))
      errs.push(`"orient" must be an integer step index (${quad ? "0-7, 45° steps" : "0-3, 90° steps"}).`);
    else if (effStep !== resolvedOrientDefault) orient = effStep;
  }

  // Per-side editor direction (see SIDE_DIR_KEYS above): keep
  // only well-formed "desc" entries, in canonical side order. An
  // explicit sideDir wins; otherwise a legacy rightOrder pick
  // migrates — "reverse" is sideDir.right, "natural" is the
  // absence — because the editor's trend rule (flip a side's list
  // iff its band trend disagrees with the desired reading) is the
  // same formula the retired control used, so the migrated state
  // shows the identical list. The package DEFAULT is deliberately
  // not baked here: a JSON file with no pick follows the current
  // default (ascending everywhere). Legacy share links get their
  // default baked in codec.js instead, where "legacy" is knowable.
  let sideDir;
  if (isObj(input.sideDir)) {
    const sd = {};
    for (const k of SIDE_DIR_KEYS)
      if (input.sideDir[k] === "desc") sd[k] = "desc";
    if (Object.keys(sd).length) sideDir = sd;
  }
  if (!sideDir && input.rightOrder === "reverse")
    sideDir = { right: "desc" };

  const state = {
    part: typeof input.part === "string" ? input.part : "",
    subtitle: str(input.subtitle, "subtitle"),
    pkg: input.pkg, marking: strArr(input.marking, "marking"),
    logo: str(input.logo, "logo"),
    // spec is an array of lines in files (like marking); the state
    // keeps the \n-joined string. A plain string is the identity.
    spec: Array.isArray(input.spec) ? strArr(input.spec, "spec").join("\n")
                                     : str(input.spec, "spec"),
    view: input.view || "full",
    // Legacy two-flag states (ep + showGndPad) merge into ep, chart
    // appearance preserved: hidden pad stays hidden, shown Pin 0 stays.
    ep: input.showGndPad === false ? false
      : bool(input.ep, "ep", pins.some(p => p.n === 0 && p.rows.flat().length))
        || (input.showGndPad === true
          && pins.some(p => p.n === 0 && p.rows.flat().length)),
    showFootprint: bool(input.showFootprint, "showFootprint", true),
    showLegend: bool(input.showLegend, "showLegend", true),
    showPinBands: bool(input.showPinBands, "showPinBands", true),
    showBadges: bool(input.showBadges, "showBadges", true),
    pinNums: pinNumsOf(input.pinNums),
    keepRatio: bool(input.keepRatio, "keepRatio", true),
    ...(sideDir ? { sideDir } : {}),
    ...(sides ? { sides } : {}),
    style, sets, pins, meta, image,
  };
  if (pkgCustom) state.pkgCustom = pkgCustom;
  // Image type: the body is TRANSPARENT by default (the photo IS
  // the body) — when the input never picked a package colour, the
  // canonical default for an IMG part is the "none" paint
  // (Transparent), not "#111111" (Black). An explicit colour
  // (incl. "#111111") is respected.
  if (pkgCustom?.type === "IMG" && input.style?.pkgColor == null)
    state.style.pkgColor = "none";
  if (orient != null) state.orient = orient;
  if (state.ep && !epAvailable(state) && !pins.some(p => p.n === 0))
    state.ep = false; // stale EP flag: no EP, no Pin 0 data
  // Empty Pin 0 + EP unchecked: prune the row entirely (editor hides
  // it too). With a function/block it stays, greyed, data kept.
  if (!state.ep)
    state.pins = pins.filter(p => p.n !== 0 || p.rows.flat().length);
  // Empty-pin cleanup (2026-12-23, Mingjie's principle): a pin
  // beyond the package count with NO user content is dropped —
  // stray empty entries (a file carrying empty pins to 43, or to
  // 144) must not ghost the editor as greyed rows. A beyond-count
  // pin WITH content is kept and renders greyed: it is the user's
  // work, parked in case the package grows back after an accidental
  // switch to a smaller package. Pin 0 and within-count pins are
  // never dropped, empty or not.
  const pinCount = pkgPinCount(state);
  if (pinCount != null)
    state.pins = state.pins.filter(p =>
      p.n === 0 || p.n <= pinCount || pinHasContent(p));
  // Keep Ratio coercion (2026-12-24): the option is stored like
  // any display flag, but a part it cannot apply to (ratioCapable
  // in model.js — a pin stacking over multiple rows, or an Image
  // package, whose body is its photo area) loads with it OFF,
  // the way other impossible states are normalized on load, so a
  // file or link never carries a value the renderer would have
  // to override. The renderer gates on the same helper, so the
  // two agree even for a state built in memory.
  if (state.keepRatio && !ratioCapable(
      input.pkg === "Custom" ? { img: pkgCustom?.type === "IMG" }
                             : pkgById(input.pkg),
      state.pins))
    state.keepRatio = false;
  if (errs.length) fail(errs);
  return state;
}

/* ---------- JSON v1 ---------- */
// Envelope: {format:"pinout-atlas", version:1, meta, part, pkg,
// pkgCustom, marking, logo, spec, view, ep, display, style, sets,
// pins}. The written form (format rollout 2026-12-25, docs/
// data-format.md is the full spec): spec is an array of lines (like
// marking); sets are [name, fg, bg]; pins are [n, row, …] with
// tagged blocks (["f",…]/["fr",…]/["b",…]/["c",…]/["fs"]/["bs"])
// (a legacy trailing gap object is ignored on read, P7); style.fonts
// combines family/size/attrs per role ([family, size, "B"|"I"|"BI"]);
// positions are "L"/"C"/"R". The writer is SPARSE: jsonV1Text omits
// every field equal to the v1 default for the part's package
// context, so what a file contains is what the part changes.
// download -> open -> download is byte-identical. The reader accepts
// the pre-rollout object forms permanently (D7). Array order IS
// the sequence at every layer (2026-12-22, user accepted format B,
// no explicit order fields): sets[] first = legend first, pins[]
// n is identity (array order irrelevant), rows[] first = top row,
// blocks in a row first = nearest the IC body (badges are blocks,
// same outward rule). The writer/canonicalizer must never sort
// sets, pins, rows or blocks; hand-editing priority = moving the
// element. Round-trip order is regression-tested.
const blockToFile = b => b.spacer ? ["fs"] : b.badgeSpacer ? ["bs"]
  : typeof b.badge === "string" ? ["b", b.badge, b.cat]
  : typeof b.comment === "string" ? ["c", b.comment]
  : b.kind === "r" ? ["fr", b.label, b.cat] : ["f", b.label, b.cat];
const pinToFile = pin => [pin.n, ...pin.rows.map(row => row.map(blockToFile))];
const FONT_SIZE_FIELD = { title: "titleFs", subtitle: "subtitleFs",
  block: "blockFs", spec: "specFs", silk: "silkFs" };
const fontsToFile = st => Object.fromEntries(FONT_KEYS.map(k => {
  const attrs = (st.bold[k] ? "B" : "") + (st.italic[k] ? "I" : "");
  const size = k === "silk" ? (st.silkFs ?? null) : st[FONT_SIZE_FIELD[k]];
  return [k, attrs ? [st.fonts[k], size, attrs] : [st.fonts[k], size]];
}));
const POS_TO_FILE = { left: "L", centre: "C", right: "R" };
export function toJsonV1(input) {
  const s = canonicalizeState(input);
  const meta = { ...s.meta };
  delete meta.author; // dead field (empty in every file): not emitted
  return {
    format: "pinout-atlas", version: 1, meta,
    part: s.part, subtitle: s.subtitle, pkg: s.pkg,
    // pkgCustom leaves through the sparse writer (F3: it also
    // performs the body/tab object translation), so toJsonV1's
    // output is the file shape at this level too — the audit #8
    // coverage walk holds for every key this function can emit.
    pkgCustom: s.pkgCustom ? sparsePkgCustom(s.pkgCustom) : null,
    marking: s.marking, logo: s.logo, spec: s.spec ? s.spec.split("\n") : [],
    view: s.view, ep: s.ep,
    display: { footprint: s.showFootprint, legend: s.showLegend,
      spec: s.style.showSpec, pinBands: s.showPinBands, showBadges: s.showBadges, pinNums: s.pinNums,
      keepRatio: s.keepRatio },
    style: {
      chipW: s.style.chipW, chipH: s.style.chipH,
      leadColor: s.style.leadColor, pkgColor: s.style.pkgColor,
      markingColor: s.style.markingColor,
      silkRot: s.style.silkRot, fonts: fontsToFile(s.style),
      footPos: POS_TO_FILE[s.style.footPos], legendPos: POS_TO_FILE[s.style.legendPos],
      footW: s.style.footW ?? null, spacing: s.style.spacing,
      chartTheme: s.style.chartTheme,
    },
    sets: s.sets.map(x => [x.name, x.fg, x.bg]),
    pins: s.pins.map(pinToFile),
    ...(s.sides ? { sides: s.sides } : {}),
    ...(s.orient != null ? { orient: s.orient } : {}),
    ...(s.sideDir ? { sideDir: s.sideDir } : {}),
    ...(s.image ? { image: s.image } : {}),
  };
}

/* ---------- sparse writer ---------- */
// A field is present iff it differs from the default (the sparse
// rule, docs/data-format.md). The defaults are not a second table:
// they are what the production pipeline itself produces for a
// minimal part in the same package context (the method proven over
// the whole library in the sparse bench). Stripping recurses plain
// objects; arrays are compared whole (sets/pins/spec are content,
// never sparsified inside). Three defaults are functions of the
// part itself and get their own derivations: ep (ablated through
// the loader), pkgCustom (type/tabSide defaults + HDR header leaf
// regeneration) and image (a minimal image carrying only the part's
// own data/src).
const _defJsonCache = new Map();
function defaultJsonFor(state) {
  const type = state.pkg === "Custom" ? (state.pkgCustom?.type ?? "SOIC") : "";
  // The cached default depends on the state's pkgCustom.silkRot
  // (it is copied into the minimal state below), so the key must
  // carry it: keyed on pkg|type alone, the first Custom of a type
  // written with a silkRot primed the default for every later
  // Custom of that type, and a part whose style merely restated
  // that direction lost it from its JSON (sparse strip against
  // the poisoned default, then re-resolve to 0 on load). Found
  // by the F6 suite (a silkRot-90 SOT pin-tab custom primed it).
  const key = state.pkg + "|" + type + "|" +
    (state.pkgCustom?.silkRot ?? "");
  if (_defJsonCache.has(key)) return _defJsonCache.get(key);
  const minimal = { format: "pinout-atlas", version: 1, part: "", pkg: state.pkg,
    pins: [{ n: 1, rows: [] }], sets: [] };
  if (state.pkg === "Custom") {
    minimal.pkgCustom = { pins: 2, bodyW: 10, bodyL: 10, span: 10, pitch: 2.54, lead: 0.5, type };
    // The package's declared marking direction is package
    // context (silkRot amendment): the minimal state carries
    // it, so a part style that merely restates it strips.
    if (state.pkgCustom?.silkRot != null)
      minimal.pkgCustom.silkRot = state.pkgCustom.silkRot;
  }
  const d = toJsonV1(parseJsonV1(JSON.stringify(minimal)));
  _defJsonCache.set(key, d);
  return d;
}
function defaultImageFor(state) {
  const im = state.image;
  const minimal = { format: "pinout-atlas", version: 1, part: "", pkg: state.pkg,
    pins: [{ n: 1, rows: [] }], sets: [],
    image: im.src ? { src: im.src } : { data: im.data ?? "" } };
  if (state.pkg === "Custom")
    minimal.pkgCustom = { pins: 2, bodyW: 10, bodyL: 10, span: 10, pitch: 2.54, lead: 0.5,
      type: state.pkgCustom?.type ?? "SOIC" };
  return toJsonV1(parseJsonV1(JSON.stringify(minimal))).image;
}
const _deepEq = (a, b) => JSON.stringify(a, (k, v) =>
  v && typeof v === "object" && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).sort(([x], [y]) => x < y ? -1 : 1)) : v)
  === JSON.stringify(b, (k, v) =>
  v && typeof v === "object" && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).sort(([x], [y]) => x < y ? -1 : 1)) : v);
const REMOVE = Symbol("remove");
function sparsifyValue(val, def) {
  if (_deepEq(val, def)) return REMOVE;
  if (isObj(val) && isObj(def)) {
    const out = {};
    for (const k of Object.keys(val)) {
      if (k in def) { const r = sparsifyValue(val[k], def[k]); if (r !== REMOVE) out[k] = r; }
      else out[k] = val[k]; // no production default for this key: content, keep
    }
    return Object.keys(out).length === 0 ? REMOVE : out;
  }
  return val;
}
const TAB_SIDE_TO_ABCD = { left: "A", bottom: "B", right: "C", top: "D" };
function sparsePkgCustom(c) {
  const out = {};
  let tabDone = false;
  for (const k of Object.keys(c)) {
    const v = c[k];
    // The derived assignment is not file data: when the filled
    // sequences (sides) define the package, the file writes the
    // definition only and canonicalize re-derives sidePins4.
    if (k === "sidePins4" && c.sides) continue;
    if (k === "type") { if (v !== "SOIC") out[k] = v; continue; }
    // F3 (2026-12-27): the file writes the body as one object,
    // "body": {"w", "l"}, at bodyW's position — the pkgCustom
    // mirror of F2's package body.
    if (k === "bodyW" || k === "bodyL") {
      if (!("body" in out)) {
        const body = {};
        if (c.bodyW != null) body.w = c.bodyW;
        if (c.bodyL != null) body.l = c.bodyL;
        if (Object.keys(body).length) out.body = body;
      }
      continue;
    }
    // F3: the file writes the tab as one object at tabW's
    // position, its side in ABCD. The default side (right =
    // "C", with w and l present) is dropped inside the object,
    // exactly where the flat tabSide default was dropped before.
    if (k === "tabW" || k === "tabL" || k === "tabHole" || k === "tabHoleQ" ||
        k === "tabSide" || k === "tabPin" || k === "tabPlastic") {
      if (!tabDone) {
        tabDone = true;
        const tab = {};
        if (c.tabW != null) tab.w = c.tabW;
        if (c.tabL != null) tab.l = c.tabL;
        if (c.tabHole != null) tab.hole = c.tabHole;
        if (c.tabHoleQ != null) tab.holeQ = c.tabHoleQ;
        if (c.tabSide != null && !(c.tabSide === "right" && c.tabW != null && c.tabL != null))
          tab.side = TAB_SIDE_TO_ABCD[c.tabSide];
        if (c.tabPin != null) tab.pin = c.tabPin;
        if (c.tabPlastic != null) tab.plastic = c.tabPlastic;
        if (Object.keys(tab).length) out.tab = tab;
      }
      continue;
    }
    if (k === "header" && isObj(v)) { out[k] = sparseHeader(v); continue; }
    out[k] = v; // dimensions, sidePins4: content
  }
  return out;
}
function sparseHeader(h) {
  // canonicalizeState regenerates an HDR header leaf-by-leaf from
  // the pitch preset; leaves equal to the regenerated value are
  // defaults. rows/positions/pitch select the derivation: kept.
  const pre = headerPreset(h.pitch ?? 2.54);
  const defs = { kind: "header", numbering: "odd-even", head: pre.head, slot: pre.slot,
    stripW: pre.stripW, stripH: pre.stripH, post: pre.post, socketH: pre.socketH,
    rowSpacing: h.pitch ?? 2.54, pin1: true };
  const out = {};
  for (const k of Object.keys(h)) {
    if (k in defs) { if (!_deepEq(h[k], defs[k])) out[k] = h[k]; }
    else out[k] = h[k];
  }
  return out;
}
function stripDefaults(obj, state) {
  const D = defaultJsonFor(state);
  const out = {};
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    if (["format", "version", "part", "pkg"].includes(k)) { out[k] = v; continue; }
    // ep's default is a function of the part's own pins: ablate the
    // field through the production loader and keep it only when the
    // loaded value actually changes.
    if (k === "ep") {
      const ablated = structuredClone(obj); delete ablated.ep;
      if (fromJsonV1(ablated).ep !== v) out[k] = v;
      continue;
    }
    if (k === "pkgCustom") {
      if (v === null) { if (!_deepEq(v, D.pkgCustom)) out[k] = v; continue; }
      out[k] = sparsePkgCustom(v); continue;
    }
    if (k === "image" && isObj(v)) {
      // data/src are the image's CONTENT (never filled from a
      // default) — never removed; every other leaf is compared
      // against the canonical image of a minimal input carrying
      // only that same content, in the same package context.
      const dimg = defaultImageFor(state);
      const io = {};
      for (const ik of Object.keys(v)) {
        if (ik === "data" || ik === "src") { io[ik] = v[ik]; continue; }
        if (ik in dimg) { if (!_deepEq(v[ik], dimg[ik])) io[ik] = v[ik]; }
        else io[ik] = v[ik];
      }
      out[k] = io;
      continue;
    }
    if (k in D) { const r = sparsifyValue(v, D[k]); if (r !== REMOVE) out[k] = r; }
    else out[k] = v; // sides/orient/...: no default entry — content, keep
  }
  return out;
}
export function jsonV1Text(state) {
  const s = canonicalizeState(state);
  return JSON.stringify(stripDefaults(toJsonV1(s), s), null, 2) + "\n";
}

const unknownKeys = (obj, allowed, where, errs) => {
  if (!isObj(obj)) return;
  for (const k of Object.keys(obj))
    if (!allowed.includes(k)) errs.push(`${where}: unknown field "${k}" (typo?).`);
};
// The JSON v1 key tables (duplication audit #8): the ONE statement
// of the fields each object in a JSON v1 file may carry, enforced
// by fromJsonV1 below. docs/pinout-atlas-v1.schema.json states the
// same lists for external builders; tests/run.mjs walks these
// tables and asserts the schema's properties match them, so the
// published schema can no longer drift from the loader silently.
export const JSON_TOP_KEYS = ["format", "version", "meta", "part", "subtitle", "pkg", "pkgCustom",
  "marking", "logo", "spec", "view", "ep", "display", "style", "sets", "pins", "sides", "orient", "sideDir", "rightOrder", "image"];
export const JSON_DISPLAY_KEYS = ["footprint", "legend", "spec", "pinBands", "showBadges", "pinNums", "keepRatio", "gndPad", "brand"];
export const JSON_STYLE_KEYS = ["chipW", "chipH", "leadColor", "pkgColor", "markingColor", "silkRot",
  "fonts", "underline", "footPos", "legendPos", "footW", "spacing", "chartTheme"];
export const JSON_PKG_CUSTOM_KEYS = ["pins", "body", "span", "pitch", "lead", "type", "auto", "header", "sidePins", "sidePins4", "tab", "silkRot", "orient", "sides", "ep"];
// F3 (2026-12-27): the pre-F3 flat pkgCustom fields stay
// ACCEPTED on read (part files users saved before F3) and
// migrate to the body/tab objects on the next write; they are
// never written, so the schema does not state them — the same
// treatment as the legacy style font keys above.
export const LEGACY_PKG_CUSTOM_KEYS = ["bodyW", "bodyL", "tabW", "tabL", "tabHole", "tabHoleQ", "tabSide", "tabPlastic"];
export const JSON_HEADER_KEYS = ["rows", "positions", "pitch", "kind", "numbering", "head", "slot", "stripW", "stripH", "post", "socketH", "rowSpacing", "pin1"];
export const JSON_IMAGE_KEYS = ["mode", "data", "src", "missing", "name", "fit", "opacity", "scale", "scaleY", "offsetX", "offsetY", "ptX", "ptY", "iw", "ih", "link", "rotate", "flip", "flipX", "flipY", "marking", "showNumbers", "leaders", "anchors"];
export const JSON_SET_KEYS = ["name", "bg", "fg"];
export const JSON_PIN_KEYS = ["n", "rows", "num"];
export const JSON_BLOCK_KEYS = ["label", "cat", "kind", "badge", "comment", "spacer", "badgeSpacer"];
export function fromJsonV1(obj) {
  const errs = [];
  if (!isObj(obj)) fail(["This file is not a Pinout Atlas JSON object."]);
  if (obj.format !== "pinout-atlas" || obj.version == null)
    fail(['This JSON has no Pinout Atlas "format"/"version" header. ' +
      "Unversioned JSON from before the format cleanup cannot be opened; " +
      "re-download it from a current share link, or add the v1 header (see docs/data-format.md)."]);
  if (obj.version !== 1)
    fail([`Unsupported Pinout Atlas JSON version ${obj.version}. This version of the site opens version 1.`]);
  // Legacy font keys (pre-rollout files): fontSizes / bold / italic
  // were separate style objects before the combined fonts grammar.
  // They are lifted out of the style object here, before key
  // validation — the written grammar (JSON_STYLE_KEYS, the schema)
  // no longer states them — and passed to canonicalizeState in the
  // tail below, so old files stay readable permanently with their
  // exact partial-map semantics (an unmentioned role keeps its
  // default), the same treatment as the other legacy forms (D7).
  let legacyFs = {}, legacyBold, legacyItalic;
  if (isObj(obj.style) &&
      (obj.style.fontSizes != null || obj.style.bold != null || obj.style.italic != null)) {
    legacyFs = isObj(obj.style.fontSizes) ? obj.style.fontSizes : {};
    legacyBold = obj.style.bold; legacyItalic = obj.style.italic;
    obj = { ...obj, style: { ...obj.style } };
    delete obj.style.fontSizes; delete obj.style.bold; delete obj.style.italic;
  }
  unknownKeys(obj, JSON_TOP_KEYS, "JSON", errs);
  unknownKeys(obj.display, JSON_DISPLAY_KEYS, "display", errs);
  unknownKeys(obj.style, JSON_STYLE_KEYS, "style", errs);
  unknownKeys(obj.style?.fonts, FONT_KEYS, "style.fonts", errs);
  unknownKeys(obj.style?.underline, FONT_KEYS, "style.underline", errs);
  unknownKeys(obj.style?.spacing, SPACING_KEYS, "style.spacing", errs);
  unknownKeys(obj.pkgCustom, [...JSON_PKG_CUSTOM_KEYS, ...LEGACY_PKG_CUSTOM_KEYS], "pkgCustom", errs);
  unknownKeys(obj.pkgCustom?.header, JSON_HEADER_KEYS, "pkgCustom.header", errs);
  unknownKeys(obj.image, JSON_IMAGE_KEYS, "image", errs);
  if (Array.isArray(obj.sets)) obj.sets.forEach((s, i) => {
    // Positional form [name, fg, bg]: validated explicitly —
    // unknownKeys only inspects objects, so arrays get their own
    // branch (validation is written, not relaxed).
    if (Array.isArray(s)) {
      if (s.length !== 3 || s.some(x => typeof x !== "string"))
        errs.push(`sets[${i}]: a positional set is [name, fg, bg] (three strings).`);
      return;
    }
    unknownKeys(s, JSON_SET_KEYS, `sets[${i}]`, errs);
  });
  // Positional block validation (tagged arrays): tag + arity +
  // element types; canonBlock produces the semantic errors.
  const checkBlock = (b, where) => {
    if (Array.isArray(b)) {
      const arity = { f: 3, fr: 3, b: 3, c: 2, fs: 1, bs: 1 }[b[0]];
      if (arity == null) errs.push(`${where}: unknown block tag "${b[0]}" (use "f", "fr", "b", "c", "fs" or "bs").`);
      else if (b.length !== arity) errs.push(`${where}: block "${b[0]}" takes ${arity} element${arity > 1 ? "s" : ""}.`);
      else if (b.slice(1).some(x => typeof x !== "string"))
        errs.push(`${where}: block "${b[0]}" elements after the tag must be strings.`);
      return;
    }
    unknownKeys(b, JSON_BLOCK_KEYS, where, errs);
    if (isObj(b) && (b.label || b.badge) && typeof b.cat !== "string")
      errs.push(`${where}: "${b.label || b.badge}" needs a function set ("cat").`);
  };
  if (Array.isArray(obj.pins)) obj.pins.forEach((pin, pi) => {
    if (Array.isArray(pin)) {
      // Positional pin [n, row, …]: rows are arrays; a trailing
      // plain object is the legacy trailer (its keys are checked
      // against JSON_PIN_KEYS and otherwise ignored, P7).
      if (!Number.isInteger(pin[0]) || pin[0] < 0)
        errs.push(`pins[${pi}]: a positional pin starts with its number (integer >= 0).`);
      const rest = pin.slice(1);
      const trailer = rest.length && isObj(rest[rest.length - 1]) ? rest[rest.length - 1] : null;
      const rows = trailer ? rest.slice(0, -1) : rest;
      if (trailer) {
        // P7: the legacy gap keys are accepted in a trailer and
        // ignored (never read, never re-emitted) — the same
        // treatment as "num". Their inner keys are not checked.
        unknownKeys(trailer, [...JSON_PIN_KEYS, "gap", "gapSet", "gapList"],
          `pins[${pi}] trailer`, errs);
      }
      rows.forEach((row, ri) => {
        if (!Array.isArray(row)) { errs.push(`pins[${pi}] row ${ri + 1}: row must be an array of blocks.`); return; }
        row.forEach((b, bi) => checkBlock(b, `pin ${pin[0]} row ${ri + 1} block ${bi + 1}`));
      });
      return;
    }
    // P7: the legacy gap keys on an object-form pin are accepted
    // and ignored, like "num" — they are not unknown keys.
    unknownKeys(pin, [...JSON_PIN_KEYS, "gap", "gapSet", "gapList"], `pins[${pi}]`, errs);
    if (Array.isArray(pin?.rows)) pin.rows.forEach((row, ri) => {
      if (Array.isArray(row)) row.forEach((b, bi) =>
        checkBlock(b, `pin ${pin.n} row ${ri + 1} block ${bi + 1}`));
    });
  });
  if (obj.pkgCustom != null && obj.pkg !== "Custom")
    errs.push('"pkgCustom" is only used when "pkg" is "Custom"; remove it or set the package to Custom.');
  if (errs.length) fail(errs);
  const d = isObj(obj.display) ? obj.display : {};
  const st = isObj(obj.style) ? obj.style : {};
  return canonicalizeState({
    part: obj.part, subtitle: obj.subtitle, pkg: obj.pkg, pkgCustom: obj.pkgCustom ?? undefined,
    marking: obj.marking, logo: obj.logo, spec: obj.spec, view: obj.view,
    ep: obj.ep, meta: obj.meta,
    showFootprint: d.footprint, showLegend: d.legend, showPinBands: d.pinBands,
    showBadges: d.showBadges,
    pinNums: d.pinNums, keepRatio: d.keepRatio,
    showGndPad: d.gndPad, // legacy gndPad merges into ep; legacy brand ignored (always on)
    style: {
      chipW: st.chipW, chipH: st.chipH, leadColor: st.leadColor,
      pkgColor: st.pkgColor, markingColor: st.markingColor,
      silkRot: st.silkRot, fonts: st.fonts, // combined [family, size, attrs]
      // roles split inside canonicalizeState; sizes/bold/italic have
      // no separate file keys any more (they live inside fonts) —
      // except in legacy files, whose lifted keys ride here instead.
      titleFs: legacyFs.title, subtitleFs: legacyFs.subtitle,
      blockFs: legacyFs.block, specFs: legacyFs.spec,
      silkFs: legacyFs.silk ?? undefined,
      bold: legacyBold, italic: legacyItalic,
      footPos: st.footPos,
      legendPos: st.legendPos, showSpec: d.spec,
      footW: st.footW ?? undefined, spacing: st.spacing, chartTheme: st.chartTheme,
    },
    sets: obj.sets, pins: obj.pins,
    sides: obj.sides ?? undefined,
    orient: obj.orient ?? undefined,
    sideDir: obj.sideDir ?? undefined,
    rightOrder: obj.rightOrder ?? undefined,
    image: obj.image ?? null,
  });
}
export function parseJsonV1(text) {
  let obj;
  try { obj = JSON.parse(text); }
  catch (e) { throw new Error(`This file is not valid JSON (${e.message}).`); }
  return fromJsonV1(obj);
}

