// SVG safety — ONE shared rule for both SVG doors (editor upload
// and JSON import), per Mingjie's 2026-12-25 ruling:
//
//   Tier 1 (dangerous) — REJECT outright at both doors: <script>,
//     event handlers (on*), <foreignObject>, <iframe>/<object>/
//     <embed>, javascript: or external references (http:, //,
//     file:), <style> carrying url()/@import/expression(), SMIL
//     elements pointing at scripts, DOCTYPE/ENTITY declarations —
//     anything that can execute or load external content. The
//     rejection message names the construct found.
//   Tier 2 (benign) — CLEAN + WARN at upload, as before: clips,
//     masks, filters, patterns, <use>/<image>, plain SMIL, CSS
//     that converts declaration-by-declaration, gradients rebuilt
//     from validated pieces. Dropped parts are named in the
//     upload warning.
//
// The stored-bytes property both doors enforce is positive:
// "stored SVG bytes must already be in the sanitizer's output
// language" (checkSvgSafety). This module is environment-pure —
// no DOM — so js/format.js (Node-tested) and the browser editor
// share the exact same vocabulary and checkers. The upload
// sanitizer's DOM rebuild lives in js/editor/image.js and is
// built from the constants below, so producer and checker
// cannot drift.
//
// The vocabulary (allow-listed tags/attributes and the value
// validators) moved here verbatim from js/editor/image.js.

export const FONT_NAME_RE = /^(?=.{1,100}$)[\p{L}\p{N}][\p{L}\p{N} .+&()'’_-]*$/u;

export const SVG_TAGS = new Set(["svg","g","path","circle","rect","line","polyline","polygon","ellipse","text","tspan"]);
export const SVG_ATTRS = /^(d|x|y|x1|y1|x2|y2|cx|cy|r|rx|ry|width|height|viewBox|fill|stroke|stroke-width|stroke-linecap|stroke-linejoin|stroke-dasharray|stroke-dashoffset|stroke-miterlimit|fill-opacity|stroke-opacity|fill-rule|clip-rule|opacity|transform|font-family|font-size|font-weight|font-style|text-anchor|letter-spacing|color|display|visibility|points)$/;
export const SVG_GRADIENT_TAGS = new Set(["linearGradient", "radialGradient"]);

export const svgNum = v => /^-?(?:\d+\.?\d*|\.\d+)$/.test(v);
export const svgLen = v => svgNum(v)
  || /^-?(?:\d+\.?\d*|\.\d+)(?:px|pt|pc|mm|cm|in|em|ex|%)$/.test(v);
export const svgColor = v => /^(?:none|currentColor)$/i.test(v)
  || /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v)
  || /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*(?:0|1|0?\.\d+)\s*)?\)$/i.test(v)
  || /^[a-z]+$/i.test(v);
export const svgOpacity = v => svgNum(v) && +v >= 0 && +v <= 1 ? v
  : /^\d+\.?\d*%$/.test(v) ? String(+v.slice(0, -1) / 100) : null;
export const svgPaint = v => (svgColor(v) || /^url\(#[-\w.]+\)$/i.test(v)) ? v : null;
export const SVG_GRAD_ATTRS = {
  x1: v => svgLen(v) ? v : null, y1: v => svgLen(v) ? v : null,
  x2: v => svgLen(v) ? v : null, y2: v => svgLen(v) ? v : null,
  cx: v => svgLen(v) ? v : null, cy: v => svgLen(v) ? v : null,
  r: v => svgLen(v) ? v : null, fx: v => svgLen(v) ? v : null,
  fy: v => svgLen(v) ? v : null,
  gradientUnits: v => /^(userSpaceOnUse|objectBoundingBox)$/.test(v) ? v : null,
  spreadMethod: v => /^(pad|reflect|repeat)$/.test(v) ? v : null,
  gradientTransform: v => !/url\s*\(|javascript:/i.test(v) ? v : null,
};

/* A reference is dangerous when it can execute or load anything:
   a javascript: scheme (even with whitespace/control characters
   folded into it, which the old literal regex missed), any
   url(...) that is not a same-document url(#id) paint reference,
   or a bare external scheme / protocol-relative / file: value. */
const schemeFold = v => String(v).replace(/[\s\u0000-\u0020]+/g, "");
export function svgBadRef(v) {
  const raw = String(v);
  if (/javascript:/i.test(schemeFold(raw))) return "a javascript: reference";
  const urls = raw.match(/url\s*\([^)]*\)/gi) || [];
  for (const u of urls)
    if (!/^url\(\s*#[- \w.]+\s*\)$/i.test(u.trim()))
      return "an external url() reference";
  return null;
}
const badRefIn = v => svgBadRef(v);

/* ---- a small fail-closed XML tokenizer ------------------------
   Recognizes exactly the constructs an SVG document can carry:
   elements, quoted attributes, character data, comments. Anything
   else (DOCTYPE, processing instructions, CDATA, unquoted values,
   stray markup) is reported, never guessed at. Character data is
   data: the words "href=" or "javascript:" inside a <text> are
   visible text, not markup, and are not screened. */
function tokenizeSvg(text) {
  const tokens = [];
  let i = 0;
  const n = text.length;
  while (i < n) {
    if (text[i] !== "<") {
      let j = text.indexOf("<", i);
      if (j < 0) j = n;
      tokens.push({ kind: "text", value: text.slice(i, j) });
      i = j; continue;
    }
    if (text.startsWith("<!--", i)) {
      const j = text.indexOf("-->", i + 4);
      if (j < 0) return { error: "an unterminated comment" };
      tokens.push({ kind: "comment", value: text.slice(i + 4, j) });
      i = j + 3; continue;
    }
    if (/^<!doctype/i.test(text.slice(i, i + 9)))
      return { error: "a DOCTYPE declaration" };
    if (text.startsWith("<![CDATA[", i)) return { error: "a CDATA section" };
    if (text.startsWith("<!", i)) return { error: "a markup declaration (<!…>)" };
    if (text.startsWith("<?", i)) return { error: "a processing instruction" };
    // Tag: scan to the closing '>' respecting quoted values.
    let j = i + 1, q = null;
    while (j < n) {
      const c = text[j];
      if (q) { if (c === q) q = null; }
      else if (c === '"' || c === "'") q = c;
      else if (c === ">") break;
      else if (c === "<") return { error: "a stray '<' in markup" };
      j++;
    }
    if (j >= n) return { error: "an unterminated tag" };
    const raw = text.slice(i + 1, j);
    i = j + 1;
    if (raw.startsWith("/")) {
      const name = raw.slice(1).trim();
      if (!/^[A-Za-z][-\w.:]*$/.test(name)) return { error: "a malformed closing tag" };
      tokens.push({ kind: "close", name });
      continue;
    }
    const selfClose = /\/\s*$/.test(raw);
    const body = selfClose ? raw.replace(/\/\s*$/, "") : raw;
    const m = /^([A-Za-z][-\w.:]*)([\s\S]*)$/.exec(body);
    if (!m) return { error: "a malformed tag" };
    const name = m[1];
    let rest = m[2];
    const attrs = [];
    while (rest.trim()) {
      const am = /^\s+([A-Za-z_:][-\w.:]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/.exec(rest);
      if (!am) return { error: `a malformed attribute on <${name}>` };
      attrs.push({ name: am[1], value: am[2] !== undefined ? am[2] : am[3] });
      rest = rest.slice(am[0].length);
    }
    tokens.push({ kind: selfClose ? "selfclose" : "open", name, attrs });
  }
  return { tokens };
}

/* Entity references must be ones an XML serializer can emit;
   a bare & or an unknown named entity fails closed. */
function badEntity(s) {
  let i = 0;
  while ((i = s.indexOf("&", i)) >= 0) {
    const m = /^&(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);/.exec(s.slice(i));
    if (!m) return true;
    i += m[0].length;
  }
  return false;
}

/* ---- Tier 1: danger scan over an arbitrary input SVG ----------
   Returns human-readable reasons ("a <script> element", …),
   empty when the input carries nothing dangerous. Used by the
   upload door BEFORE cleaning: dangerous input is rejected,
   never silently cleaned. Benign-but-unsupported constructs
   (metadata, plain SMIL, <use>, styles that convert, …) are
   NOT dangers — the sanitizer cleans them with a warning. */
const DANGER_TAGS = {
  script: "a <script> element",
  foreignObject: "a <foreignObject> element",
  iframe: "an <iframe> element",
  object: "an <object> element",
  embed: "an <embed> element",
};
export function svgDanger(text) {
  const reasons = [];
  const add = r => { if (r && !reasons.includes(r)) reasons.push(r); };
  if (/<!doctype/i.test(text)) add("a DOCTYPE declaration");
  const { tokens, error } = tokenizeSvg(String(text));
  if (error) {
    // A document the tokenizer cannot account for: fall back to
    // naming the classic active constructs in the raw bytes, so
    // the rejection still says why; the sanitizer would refuse
    // the file as malformed anyway.
    if (/<script[\s>]/i.test(text)) add("a <script> element");
    if (/<foreignObject[\s>]/i.test(text)) add("a <foreignObject> element");
    if (/\son\w+\s*=/i.test(text)) add("an event-handler attribute");
    if (/javascript:/i.test(schemeFold(text))) add("a javascript: reference");
    return reasons;
  }
  for (let t = 0; t < tokens.length; t++) {
    const tok = tokens[t];
    if (tok.kind !== "open" && tok.kind !== "selfclose") continue;
    if (DANGER_TAGS[tok.name]) add(DANGER_TAGS[tok.name]);
    if (tok.name === "style") {
      // Raw CSS is dangerous only when it can load or execute;
      // convertible class rules are Tier 2.
      let css = "";
      if (tok.kind === "open")
        for (let u = t + 1; u < tokens.length && tokens[u].kind === "text"; u++)
          css += tokens[u].value;
      if (/@import/i.test(css)) add("a <style> element with @import");
      else if (/expression\s*\(/i.test(css)) add("a <style> element with expression()");
      else if (/url\(\s*(?!#)/i.test(css))
        add("a <style> element with an external url() reference");
      else if (/javascript:/i.test(schemeFold(css)))
        add("a <style> element with a javascript: reference");
    }
    for (const a of tok.attrs || []) {
      if (/^on/i.test(a.name)) { add(`an event-handler attribute (${a.name})`); continue; }
      if (a.name === "href" || a.name === "xlink:href") {
        const v = a.value.trim();
        if (/^#/.test(v)) continue; // same-document reference: Tier 2 resolves/drops it
        if (/javascript:/i.test(schemeFold(v))) add("a javascript: reference");
        else add("an external href");
        continue;
      }
      const bad = badRefIn(a.value);
      if (bad) add(bad);
    }
  }
  return reasons;
}

/* ---- The stored-bytes rule ------------------------------------
   checkSvgSafety(svgText) -> { ok, reasons[] }: the decoded SVG
   is in the sanitizer's output language iff every element and
   attribute is allow-listed with a validated value, paint
   references point only at gradients present in the same
   document, and the document is one well-formed <svg> root with
   no DOCTYPE / PI / CDATA. Fail-closed on anything the
   tokenizer cannot account for. */
export function checkSvgSafety(text) {
  const reasons = [];
  const add = r => { if (r && !reasons.includes(r)) reasons.push(r); };
  const { tokens, error } = tokenizeSvg(String(text));
  if (error) return { ok: false, reasons: [error] };
  // First pass: gradient ids present (paint references resolve
  // against this set, exactly as the sanitizer guarantees).
  const gradIds = new Set();
  for (const tok of tokens) {
    if ((tok.kind === "open" || tok.kind === "selfclose") && SVG_GRADIENT_TAGS.has(tok.name)) {
      const id = tok.attrs.find(a => a.name === "id")?.value;
      if (id) {
        if (gradIds.has(id)) add(`a duplicate gradient id ("${id}")`);
        gradIds.add(id);
      }
    }
  }
  const stack = [];
  let rootSeen = false, rootClosed = false;
  for (const tok of tokens) {
    if (tok.kind === "comment") continue;
    if (tok.kind === "text") {
      if (!stack.length && tok.value.trim()) add("character data outside the <svg> root");
      if (badEntity(tok.value)) add("an unescaped & or unknown entity in text");
      continue;
    }
    if (tok.kind === "close") {
      if (stack.pop() !== tok.name) add(`a mismatched closing tag (</${tok.name}>)`);
      if (!stack.length) rootClosed = true;
      continue;
    }
    // open / selfclose
    const { name, attrs } = tok;
    const parent = stack[stack.length - 1];
    if (!stack.length) {
      if (rootSeen) add("more than one root element");
      rootSeen = true;
      if (name !== "svg") add(`a root element that is not <svg> (<${name}>)`);
    }
    const isGrad = SVG_GRADIENT_TAGS.has(name);
    if (name === "stop") {
      if (!SVG_GRADIENT_TAGS.has(parent)) add("a <stop> outside a gradient");
    } else if (isGrad) {
      // gradients may sit anywhere the sanitizer's walk leaves them
    } else if (!SVG_TAGS.has(name) && name !== "defs") {
      add(`an element that is not in the sanitized set (<${name}>)`);
    }
    if (parent && SVG_GRADIENT_TAGS.has(parent) && name !== "stop")
      add(`an element inside a gradient (<${name}>)`);
    const seenAttrs = new Set();
    for (const a of attrs) {
      if (seenAttrs.has(a.name)) add(`a duplicate attribute (${a.name})`);
      seenAttrs.add(a.name);
      if (badEntity(a.value)) add("an unescaped & or unknown entity in an attribute value");
      if (/^on/i.test(a.name)) { add(`an event-handler attribute (${a.name})`); continue; }
      if (a.name === "href" || a.name === "xlink:href") { add(`an href attribute (${a.name})`); continue; }
      if (isGrad) {
        if (a.name === "id") {
          if (!/^[A-Za-z][-\w.]*$/.test(a.value)) add("a gradient id that is not a plain identifier");
          continue;
        }
        const val = SVG_GRAD_ATTRS[a.name];
        if (!val) { add(`an attribute that is not in the sanitized set (${a.name} on a gradient)`); continue; }
        if (val(a.value) === null) add(`an invalid gradient attribute value (${a.name})`);
        continue;
      }
      if (name === "stop") {
        if (a.name === "offset") {
          if (!(svgNum(a.value) || /^\d+\.?\d*%$/.test(a.value))) add("an invalid stop offset");
        } else if (a.name === "stop-color") {
          if (!svgColor(a.value)) add("an invalid stop-color");
        } else if (a.name === "stop-opacity") {
          if (svgOpacity(a.value) === null) add("an invalid stop-opacity");
        } else add(`an attribute that is not in the sanitized set (${a.name} on <stop>)`);
        continue;
      }
      if (name === "defs" && a.name === "id") continue;
      if (name === "svg" && a.name === "xmlns") {
        if (a.value !== "http://www.w3.org/2000/svg") add("an <svg> root with a foreign namespace");
        continue;
      }
      if (!SVG_ATTRS.test(a.name)) { add(`an attribute that is not in the sanitized set (${a.name})`); continue; }
      // Value rules the sanitizer guarantees on output: no
      // reference that loads or executes, opacity values valid,
      // paint values are colours or same-document gradient refs.
      const bad = badRefIn(a.value);
      if (bad && !(a.name === "fill" || a.name === "stroke")) { add(bad); continue; }
      if (a.name === "fill" || a.name === "stroke") {
        const v = a.value.trim();
        const ref = /^url\(\s*#([- \w.]+)\s*\)$/i.exec(v);
        if (ref) {
          if (!gradIds.has(ref[1])) add(`a paint reference to a missing gradient (url(#${ref[1]}))`);
        } else if (/url\s*\(/i.test(v) || /javascript:/i.test(schemeFold(v)))
          add("an external paint reference");
        continue;
      }
      if ((a.name === "opacity" || a.name === "fill-opacity" || a.name === "stroke-opacity")
          && svgOpacity(a.value) === null)
        add(`an invalid opacity value (${a.name})`);
    }
    if (tok.kind === "open") stack.push(name);
    else if (!stack.length) rootClosed = true;
  }
  if (!rootSeen) add("no <svg> root element");
  if (stack.length) add("unclosed elements");
  if (!rootClosed && rootSeen && !stack.length) rootClosed = true;
  return { ok: reasons.length === 0, reasons };
}
