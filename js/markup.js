// Label markup (B42): KiCad-style braced constructs in pin-block
// text — ~{...} is an overline (active-low), _{...} a subscript.
// Parsed ONLY for the three pin-block text fields (function label,
// badge, comment); no other string in the app is ever parsed.
// Malformed constructs render as literal text, character for
// character: the parser never throws and never eats a character.
// There is no escape mechanism — a backslash is an ordinary literal
// character, and the strings "~{" / "_{" are reserved.
// (Design: B42-DESIGN §1–§3. This module is dependency-free so
// model.js, render.js, the editor and scripts/build-library.mjs can
// all consume it with no import cycle.)

export const ADV = 0.62;   // advance per plain glyph, in em — the
                           // codebase's own fitting constant, so fit
                           // and overline endpoints can never disagree
export const SUB_W = 0.70; // subscript glyph weight (matches the 70%
                           // subscript size in the SVG/HTML builders)

// Try a subscript at s[i] === "_" with s[i + 1] === "{": content is
// plain characters only (no "{"), non-empty, closed by the first "}".
// Returns { text, end } (end = index just past the "}") or null.
function scanSubscript(s, i) {
  let j = i + 2, text = "";
  while (j < s.length) {
    const c = s[j];
    if (c === "}") return text ? { text, end: j + 1 } : null;
    if (c === "{") return null;
    text += c; j++;
  }
  return null;
}

// Try an overline at s[i] === "~" with s[i + 1] === "{": content is
// plain characters plus well-formed nested subscripts (the only
// nesting direction), non-empty overall, closed by the first "}"
// that is not part of a nested subscript. Returns { runs, end } or
// null when malformed (empty, stray "{", bad nested construct, or
// unterminated).
function scanOverline(s, i) {
  let j = i + 2, chars = 0, plain = "";
  const runs = [];
  const flush = () => {
    if (plain) { runs.push({ t: plain, over: true, sub: false }); plain = ""; }
  };
  while (j < s.length) {
    const c = s[j];
    if (c === "}") {
      if (!chars) return null;
      flush();
      return { runs, end: j + 1 };
    }
    if (c === "{") return null;
    if (c === "_" && s[j + 1] === "{") {
      const sub = scanSubscript(s, j);
      if (!sub) return null;
      flush();
      runs.push({ t: sub.text, over: true, sub: true });
      chars += sub.text.length;
      j = sub.end;
      continue;
    }
    plain += c; chars++; j++;
  }
  return null;
}

// Parse a label into runs: { t, over, sub } — over and sub are both
// true only for a subscript nested inside an overline. A failed
// construct emits its opener's first character as plain text and
// scanning resumes one character later, so malformed input parses
// to itself. Adjacent runs with identical flags are merged; the
// empty string parses to [].
export function parseLabelRuns(text) {
  const s = String(text);
  const runs = [];
  const push = (t, over, sub) => {
    if (!t) return;
    const last = runs[runs.length - 1];
    if (last && last.over === over && last.sub === sub) last.t += t;
    else runs.push({ t, over, sub });
  };
  let i = 0;
  while (i < s.length) {
    if (s[i] === "~" && s[i + 1] === "{") {
      const ov = scanOverline(s, i);
      if (ov) { for (const r of ov.runs) push(r.t, r.over, r.sub); i = ov.end; continue; }
      push("~", false, false); i++; continue;
    }
    if (s[i] === "_" && s[i + 1] === "{") {
      const sub = scanSubscript(s, i);
      if (sub) { push(sub.text, false, true); i = sub.end; continue; }
      push("_", false, false); i++; continue;
    }
    push(s[i], false, false); i++;
  }
  return runs;
}

// The visible text with all well-formed markup removed. Malformed
// input is its own stripped form (identity), and stripping is
// idempotent.
export function stripMarkup(text) {
  return parseLabelRuns(text).map(r => r.t).join("");
}

// Weighted visible length (§3.3): subscript glyphs count SUB_W,
// every other glyph 1. Markup characters count 0 — they are not
// visible. Accepts a raw string (parsed here) or a run array, so
// the render path never parses twice.
export function visibleUnits(textOrRuns) {
  const runs = Array.isArray(textOrRuns) ? textOrRuns : parseLabelRuns(textOrRuns);
  let n = 0;
  for (const r of runs) n += r.t.length * (r.sub ? SUB_W : 1);
  return n;
}

export const runWidth = (run, fs) => visibleUnits([run]) * fs * ADV;
export const labelWidth = (runs, fs) => visibleUnits(runs) * fs * ADV;

// Search matching (§4.1): a label matches when the stripped label
// contains the stripped query, or the raw label contains the raw
// query (both case-insensitive). A markup-free query on a plain
// label reduces to the plain includes() it replaces.
export function labelMatches(label, query) {
  const q = String(query).toLowerCase();
  return stripMarkup(label).toLowerCase().includes(stripMarkup(q))
    || String(label).toLowerCase().includes(q);
}

const escHtml = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

// HTML serializer for the two HTML surfaces (the static library pin
// tables and the editor previews): subscripts become <sub>,
// overlines a CSS-overline <span>. CSS overline is acceptable here
// only — exported SVG uses explicit <line> geometry (render.js).
export function markupToHtml(text) {
  return parseLabelRuns(text).map(r => {
    const t = escHtml(r.t);
    if (r.over && r.sub) return `<span style="text-decoration:overline"><sub>${t}</sub></span>`;
    if (r.over) return `<span style="text-decoration:overline">${t}</span>`;
    if (r.sub) return `<sub>${t}</sub>`;
    return t;
  }).join("");
}
