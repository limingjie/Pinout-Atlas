// Image section: overlay controls, upload + SVG sanitize
// (repo-structure Phase 2, split from app.js).
import { FONT_NAME_RE, stepNumText, svgViewBoxSize } from "../format.js";
import { SVG_TAGS, SVG_ATTRS, SVG_GRAD_ATTRS, svgNum, svgLen, svgColor, svgOpacity, svgPaint, svgDanger, checkSvgSafety } from "../svgsafe.js";
import { $, bindNumField, render, showError, state, syncCtl } from "../app.js";

let imgSourceChoice = "upload"; // UI-only until Upload/Apply commits a source
let imgChoiceKey = null; // the committed source the choice was last derived from

export function syncImgFields(isImg) {
  for (const id of ["cpLead", "cpSpan"]) {
    const inp = $(id);
    syncCtl(inp, { disabled: isImg });
    const wrap = inp.closest(".numCtl");
    if (wrap) {
      syncCtl(wrap, { on: isImg, cls: "dimOff" });
      wrap.querySelectorAll("button")
        .forEach(b => syncCtl(b, { disabled: isImg }));
    }
  }
}


export function syncImageCfg() {
  const im = state.image;
  syncCtl($("imgControls"), { hidden: !im });
  /* Field and note must agree (audit C3): an image whose bytes
     are loaded but which carries no file name (library parts,
     link copies — the name never travels in a link) reads
     "Embedded image", never the empty field whose placeholder
     says "No image" while the note below says "Image loaded". */
  syncCtl($("imgName"), { value: !im ? "" : im.name || "Embedded image" });
  syncCtl($("imgRemoveBtn"), { disabled: !im });
  // Header chip: the loaded image's own name (state.image.name —
  // the same name the section's Image File Name field shows); the
  // mode words stay only as the fallback for a nameless image.
  syncCtl($("hdrImgChip"), { text: !im ? "No Image"
    : im.name || (state.pkgCustom?.type === "IMG" ? "Image Area" : "Overlay") });
  /* The Source choice follows the COMMITTED source, but only
     when that source changes: deriving it on every sync would
     snap the control back to Upload whenever an embedded image
     is loaded, and the user could never switch to Link to
     replace one. The key changes exactly when a source commits
     (load, upload, Apply, remove). */
  const choiceKey = !im ? "null"
    : im.src ? "link:" + im.src
    : im.data ? "upload:" + im.data.length + ":" + im.data.slice(0, 32) : "none";
  if (choiceKey !== imgChoiceKey) {
    imgChoiceKey = choiceKey;
    imgSourceChoice = im?.src ? "link" : "upload";
  }
  document.querySelectorAll("[data-img-source]").forEach(b =>
    syncCtl(b, { on: b.dataset.imgSource === imgSourceChoice }));
  syncCtl($("imgUploadRow"), { hidden: imgSourceChoice !== "upload" });
  syncCtl($("imgLinkRow"), { hidden: imgSourceChoice !== "link" });
  syncCtl($("imgUrl"), { value: im?.src || "", guardFocus: true });
  if (!im) { // title-bar image buttons have nothing to act on
    for (const id of ["imgFlipXBtn", "imgFlipYBtn", "imgCentreBtn"])
      syncCtl($(id), { disabled: true, on: false, aria: "pressed" });
    return;
  }
  document.querySelectorAll("[data-img-fit]").forEach(b =>
    syncCtl(b, { on: b.dataset.imgFit === im.fit }));
  // Scale + Move only take effect in Custom fit (the renderer
  // ignores them in Fit/Stretch), so their rows show only there.
  // Values stay in state, untouched, while the rows are hidden.
  const custom = im.fit === "custom";
  syncCtl($("imgScaleRow"), { hidden: !custom });
  syncCtl($("imgStretchRow"), { hidden: !custom });
  syncCtl($("imgMoveRow"), { hidden: !custom });
  syncCtl($("imgMarking"), { value: im.marking });
  syncCtl($("imgRotate"), { value: String(im.rotate || 0) });
  syncCtl($("imgOpacity"),
    { value: Math.round((im.opacity ?? 1) * 1000) / 10, guardFocus: true });
  syncCtl($("imgOpacityRange"), { value: Math.round((im.opacity ?? 1) * 100) });
  syncCtl($("imgScalePct"),
    { value: Math.round((im.scale || 1) * 1000) / 10, guardFocus: true });
  syncCtl($("imgScaleRange"), { value: Math.round((im.scale || 1) * 100) });
  syncCtl($("imgScaleYPct"), { value: Math.round((im.scaleY ?? im.scale ?? 1) * 1000) / 10,
    guardFocus: true });
  syncCtl($("imgScaleYRange"),
    { value: Math.round((im.scaleY ?? im.scale ?? 1) * 100) });
  syncCtl($("imgPtX"), { value: Math.round(im.ptX || 0), guardFocus: true });
  syncCtl($("imgPtY"), { value: Math.round(im.ptY || 0), guardFocus: true });
  // Title-bar toggles (Flip X / Flip Y live in the section title
  // bar, the established expanded-only hdrOpts pattern): stateful
  // .on + aria-pressed, disabled without an image. Centre is part
  // of the Move control row (Item E) and is disabled the same way.
  for (const [id, on] of [["imgFlipXBtn", im.flipX], ["imgFlipYBtn", im.flipY]])
    syncCtl($(id), { on: !!on, aria: "pressed", disabled: false });
  syncCtl($("imgCentreBtn"), { disabled: false });
  syncCtl($("imgNote"), { text: im?.src
    ? `Linked image — ${im.src}${im.iw > 0 && im.ih > 0 ? ` (${im.iw} × ${im.ih})` : ""}. Not embedded in JSON.`
    : !im?.data ? ""
    : [svgUploadWarn, `Image loaded (${Math.round(im.data.length / 1024)} KB in JSON).`]
        .filter(Boolean).join(" ") });
}
function updateImage(patch) {
  if (!state.image) return;
  Object.assign(state.image, patch);
  syncImageCfg(); render();
}
/* Entering Custom (2026-12-23): Custom starts from the CURRENT
   mode's effective geometry — no jump, no re-fit. Move defaults
   to 0 (X = 0, Y = 0, offsets 0). From Stretch the image fills the
   box, so scale = scaleY = 1 reproduces it (Custom fills its box
   exactly). From Fit the displayed content is the contain result
   (IC body) or the height-driven result (Image area): with image
   aspect a and target-box aspect b, the content occupies the
   fractions fx = min(1, a/b), fy = min(1, b/a) of the box (area:
   fx = a/b, fy = 1) — those fractions become scale / scaleY. At a
   diagonal rotation the renderer's Fit additionally applies its
   rotated-bounding-box factor k (render.js imageEl), so the entry
   scales are multiplied by the same k: entering Custom at 45°
   keeps the exact displayed size. Without known image dims the
   entry falls back to scale = scaleY = 1. Scales clamp to the
   canonical 0.1..4 range, as everywhere. */
function customEntryPatch() {
  const im = state.image;
  const patch = { fit: "custom", scale: 1, scaleY: 1,
    offsetX: 0, offsetY: 0, ptX: 0, ptY: 0 };
  if (!im || im.fit !== "fit") return patch;
  const iw = im.iw, ih = im.ih;
  if (!(iw > 0 && ih > 0)) return patch;
  const a = iw / ih;
  let b, fx, fy;
  if (state.pkgCustom?.type === "IMG") {
    b = (state.pkgCustom.bodyW || 1) / (state.pkgCustom.bodyL || 1);
    fx = a / b; fy = 1;
  } else {
    const el = document.querySelector("#chart [data-ic-image]");
    if (!el) return patch;
    b = (+el.getAttribute("width") || 1) / (+el.getAttribute("height") || 1);
    fx = Math.min(1, a / b); fy = Math.min(1, b / a);
  }
  let k = 1;
  const rot = ((im.rotate || 0) % 360 + 360) % 360;
  if (rot % 90 !== 0) { // the renderer's diagonal-Fit factor
    const r = rot * Math.PI / 180,
          c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r)),
          cw = fx * b, ch = fy; // content size, box height = 1
    k = Math.min(1, b / (cw * c + ch * s), 1 / (cw * s + ch * c));
  }
  const clampS = v => Math.min(4, Math.max(0.1, Math.round(v * 10000) / 10000));
  patch.scale = clampS(fx * k); patch.scaleY = clampS(fy * k);
  return patch;
}
document.querySelectorAll("[data-img-fit]").forEach(b =>
  b.addEventListener("click", () => {
    const target = b.dataset.imgFit;
    if (target === "custom" && state.image && state.image.fit !== "custom")
      updateImage(customEntryPatch());
    else updateImage({ fit: target });
  }));
$("imgRemoveBtn").addEventListener("click", () => {
  svgUploadWarn = ""; state.image = null; syncImageCfg(); render(); });
$("imgBrowseBtn").addEventListener("click", () => $("imgFile").click());
document.querySelectorAll("[data-img-source]").forEach(b =>
  b.addEventListener("click", () => {
    imgSourceChoice = b.dataset.imgSource;
    syncImageCfg();
    if (imgSourceChoice === "link") $("imgUrl").focus();
  }));
/* Apply a linked image source (image.src, spec §1): the link is
   preloaded first — its natural size is recorded into iw/ih at
   Apply, so layout is final before (and whether or not) the
   bitmap later loads — and a link that fails to load is refused
   with the previous source kept untouched. Applying a link
   clears the embedded bytes; uploading a file (below) clears
   the link the same way: one source, never both. */
$("imgApplyLink").addEventListener("click", async () => {
  const src = $("imgUrl").value.trim();
  const isHttps = /^https:\/\//i.test(src) &&
    /\.(?:png|jpe?g|webp|gif)(?:[?#]|$)/i.test(src);
  const isLibrary = /^library\/[^\s"'<>]+\.(?:png|jpe?g|webp)$/i.test(src);
  if (/^http:\/\//i.test(src)) {
    showError("Image link refused: use HTTPS, not HTTP (mixed content)."); return;
  }
  if (/\.svg(?:[?#]|$)/i.test(src)) {
    showError("Linked SVG is not accepted. Upload the SVG instead, so it can be sanitized."); return;
  }
  if (!isHttps && !isLibrary) {
    showError("Image link must be an HTTPS image URL (.png/.jpg/.jpeg/.webp/.gif) or a library/... PNG/JPEG/WebP path."); return;
  }
  const probe = new Image();
  try {
    await new Promise((resolve, reject) => {
      probe.onload = resolve; probe.onerror = reject; probe.src = src;
    });
  } catch {
    showError(`Image link could not be loaded: ${src}`); return;
  }
  if (!state.image)
    state.image = { data: "", name: "", fit: "fit", opacity: 1, scale: 1, scaleY: 1,
      offsetX: 0, offsetY: 0, ptX: 0, ptY: 0, rotate: 0,
      flipX: false, flipY: false, marking: "over" };
  const name = src.split(/[?#]/)[0].split("/").pop() || "Linked image";
  Object.assign(state.image, { data: "", src, link: null, name,
    iw: probe.naturalWidth, ih: probe.naturalHeight });
  svgUploadWarn = "";
  imgSourceChoice = "link";
  syncImageCfg(); render();
});
// Natural size of an SVG from its viewBox (or width/height attrs):
// the aspect is all the renderer needs (Image-area height-driven
// Fit); raster uploads take the canvas size instead. The viewBox
// parse itself is format.js' svgViewBoxSize (audit #10); what is
// editor-only here is ROUNDING the size into the stored iw/ih and
// the width/height-attr fallback for viewBox-less files — the
// renderer's own fallback deliberately has neither.
export function svgNaturalDims(text) {
  const size = svgViewBoxSize(text);
  if (size) return { iw: Math.round(size[0]), ih: Math.round(size[1]) };
  const w = String(text).match(/<svg[^>]*\swidth\s*=\s*"([\d.]+)"/),
        h = String(text).match(/<svg[^>]*\sheight\s*=\s*"([\d.]+)"/);
  if (w && h) return { iw: Math.round(+w[1]), ih: Math.round(+h[1]) };
  return {};
}
// SVG whitelist sanitize: strip metadata/scripts/handlers/href/url()
/* Audit B4 (2026-12-24): the whitelist stays absolute — nothing
   raw ever passes: no <style> element, no style attribute, no
   external url()/href and no script is copied into the output.
   What changed is that constructs which can be REBUILT from
   validated pieces are now preserved instead of silently
   dropped, and anything still dropped is reported to the user
   (svgUploadWarn, shown in this section's note line):
   - linear/radial gradients whose stops are plain colours,
     referenced by internal fill="url(#id)" paints; gradient
     href inheritance is resolved at sanitize time, so the
     output itself carries no href at all;
   - <style> rules with simple class selectors, and style
     attributes, when every declaration converts to a
     whitelisted presentation attribute with a validated value
     (the CSS text is parsed, never copied).
   Still dropped, and warned about: clips, masks, filters,
   patterns, markers, <use>/<image>/foreignObject, animations,
   and any declaration or reference that does not validate.
   SVG safety unification (2026-12-25): ONE rule for both doors,
   in js/svgsafe.js — input carrying active content (a script,
   an event handler, an external reference, …) is REJECTED by
   the upload handler before this sanitizer runs, with the
   construct named; only the benign class above is cleaned.
   Stored bytes must satisfy checkSvgSafety, the same checker
   the JSON import gate applies. */
let svgUploadWarn = "";
const SVG_DROP_LABELS = { styles: "CSS styles", gradients: "some gradients",
  effects: "clips, masks, filters, patterns or reused artwork" };
const svgWarnText = cats => {
  const list = ["styles", "gradients", "effects"]
    .filter(c => cats.includes(c)).map(c => SVG_DROP_LABELS[c]);
  const joined = list.length > 1
    ? list.slice(0, -1).join(", ") + " and " + list[list.length - 1] : list[0];
  return `Some parts of this SVG could not be kept (${joined}) and were removed, so it may look different from the original file.`;
};
// The allow-list vocabulary (SVG_TAGS / SVG_ATTRS / the value
// validators / SVG_GRAD_ATTRS) lives in js/svgsafe.js, shared
// with the JSON import gate, so the sanitizer that produces
// stored SVGs and the checker that admits them cannot drift.
const SVG_DROPPED_TAGS = new Set(["clipPath","mask","pattern","filter","image","use","marker","symbol","foreignObject","textPath","tref","animate","animateTransform","animateColor","set","switch","a"]);
/* One declaration block -> validated [attribute, value] pairs,
   or null when any declaration cannot be converted (the caller
   then keeps the element's plain attributes and marks CSS
   styles dropped). Boilerplate properties with no visual
   effect in this renderer are ignored silently. */
const SVG_DECLS = {
  "fill": ["fill", svgPaint], "stroke": ["stroke", svgPaint],
  "fill-opacity": ["fill-opacity", svgOpacity],
  "stroke-opacity": ["stroke-opacity", svgOpacity],
  "opacity": ["opacity", svgOpacity],
  "stroke-width": ["stroke-width", v => svgLen(v) ? v : null],
  "stroke-dasharray": ["stroke-dasharray",
    v => v === "none" || /^[\d\s.,]+$/.test(v) ? v : null],
  "stroke-dashoffset": ["stroke-dashoffset", v => svgLen(v) ? v : null],
  "stroke-linecap": ["stroke-linecap",
    v => /^(butt|round|square)$/.test(v) ? v : null],
  "stroke-linejoin": ["stroke-linejoin",
    v => /^(miter|round|bevel)$/.test(v) ? v : null],
  "stroke-miterlimit": ["stroke-miterlimit", v => svgNum(v) ? v : null],
  "font-size": ["font-size", v => svgLen(v) ? v : null],
  "font-weight": ["font-weight",
    v => /^(normal|bold|bolder|lighter|[1-9]00)$/.test(v) ? v : null],
  "font-style": ["font-style",
    v => /^(normal|italic|oblique)$/.test(v) ? v : null],
  "font-family": ["font-family", v => {
    const fs = v.split(",").map(s => s.trim().replace(/^["']|["']$/g, ""));
    return fs.length && fs.every(f => FONT_NAME_RE.test(f))
      ? fs.join(", ") : null; }],
  "text-anchor": ["text-anchor",
    v => /^(start|middle|end)$/.test(v) ? v : null],
  "letter-spacing": ["letter-spacing",
    v => svgLen(v) || v === "normal" ? v : null],
  "fill-rule": ["fill-rule", v => /^(nonzero|evenodd)$/.test(v) ? v : null],
  "clip-rule": ["clip-rule", v => /^(nonzero|evenodd)$/.test(v) ? v : null],
  "stop-color": ["stop-color", v => svgColor(v) ? v : null],
  "stop-opacity": ["stop-opacity", svgOpacity],
  "color": ["color", v => svgColor(v) ? v : null],
  "display": ["display",
    v => /^(none|inline|block|inline-block)$/.test(v) ? v : null],
  "visibility": ["visibility",
    v => /^(visible|hidden|collapse)$/.test(v) ? v : null],
};
const SVG_DECLS_IGNORE = new Set(["font-variant","font-stretch","font-kerning","line-height","text-align","text-indent","white-space","-inkscape-font-specification","font-variation-settings","font-feature-settings","color-rendering","shape-rendering","text-rendering","image-rendering","enable-background","overflow","writing-mode","direction","unicode-bidi"]);
function svgDecls(text) {
  const out = [];
  for (const part of String(text).split(";")) {
    const i = part.indexOf(":");
    if (i < 0) { if (part.trim()) return null; continue; }
    const prop = part.slice(0, i).trim().toLowerCase(),
          val = part.slice(i + 1).trim().replace(/\s*!important$/, "");
    if (!prop) continue;
    const conv = SVG_DECLS[prop];
    if (conv) {
      const v = conv[1](val);
      if (v === null) return null;
      out.push([conv[0], v]);
    } else if (!SVG_DECLS_IGNORE.has(prop)) return null;
  }
  return out;
}
/* <style> contents -> Map of class name -> validated pairs.
   Only simple class selectors convert; anything else (element,
   id or descendant selectors, at-rules, a bad declaration)
   marks styles dropped. The CSS text itself is never copied. */
function svgClassRules(css, dropped) {
  const rules = new Map();
  const rest = String(css).replace(/\/\*[\s\S]*?\*\//g, "");
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(rest))) {
    const names = m[1].split(",")
      .map(s => /^\.([-\w]+)$/.exec(s.trim())?.[1]);
    const decls = names.every(Boolean) ? svgDecls(m[2]) : null;
    if (!decls) { dropped.add("styles"); continue; }
    for (const n of names) rules.set(n, decls);
  }
  if (rest.replace(/([^{}]+)\{([^{}]*)\}/g, "").trim())
    dropped.add("styles");
  return rules;
}
/* One gradient's own stops, cleaned in place and read back as
   plain records (offset / stop-color / stop-opacity, the last
   two also read from validated style declarations). */
function svgGradientStops(el, dropped) {
  const stops = [];
  for (const child of [...el.children]) {
    if (child.tagName !== "stop") {
      child.remove(); dropped.add("gradients"); continue; }
    const rec = { offset: "0", color: null, op: null };
    for (const a of [...child.attributes]) {
      if (a.name === "offset") {
        if (svgNum(a.value) || /^\d+\.?\d*%$/.test(a.value))
          rec.offset = a.value;
        else dropped.add("gradients");
      } else if (a.name === "stop-color") {
        if (svgColor(a.value)) rec.color = a.value;
        else dropped.add("gradients");
      } else if (a.name === "stop-opacity") {
        const v = svgOpacity(a.value);
        if (v !== null) rec.op = v; else dropped.add("gradients");
      } else if (a.name === "style") {
        const decls = svgDecls(a.value);
        if (!decls) dropped.add("gradients");
        else for (const [k, v] of decls) {
          if (k === "stop-color") rec.color = v;
          else if (k === "stop-opacity") rec.op = v;
          else dropped.add("gradients");
        }
      } else if (a.name !== "id" && a.name !== "class")
        dropped.add("gradients");
    }
    stops.push(rec);
  }
  return stops;
}
/* Clean every gradient in the document and return the ids that
   survive. href inheritance (stops and attributes) is resolved
   here, so no href reaches the output. A gradient that ends
   with no stops is removed and its references fall with it. */
function svgGradients(doc, dropped) {
  const byId = new Map();
  for (const tag of ["linearGradient", "radialGradient"])
    for (const el of [...doc.getElementsByTagName(tag)]) {
      const id = el.getAttribute("id");
      if (!id || !/^[A-Za-z][-\w.]*$/.test(id) || byId.has(id)) {
        el.remove(); dropped.add("gradients"); continue; }
      byId.set(id, el);
    }
  const resolve = (el, seen) => {
    const stops = svgGradientStops(el, dropped), attrs = {};
    for (const a of [...el.attributes])
      if (Object.hasOwn(SVG_GRAD_ATTRS, a.name)) attrs[a.name] = a.value;
    const href = el.getAttribute("href") || el.getAttribute("xlink:href"),
          target = href && /^#([-\w.]+)$/.exec(href.trim())?.[1];
    if (!target) {
      if (href) dropped.add("gradients");
      return stops.length ? { stops, attrs } : null;
    }
    if (!byId.has(target) || seen.has(target)) {
      dropped.add("gradients");
      return stops.length ? { stops, attrs } : null;
    }
    seen.add(target);
    const base = resolve(byId.get(target), seen);
    if (!base) {
      dropped.add("gradients");
      return stops.length ? { stops, attrs } : null;
    }
    return { stops: stops.length ? stops : base.stops,
      attrs: { ...base.attrs, ...attrs } };
  };
  const kept = new Set();
  for (const [id, el] of byId) {
    const eff = resolve(el, new Set([id]));
    if (!eff) { el.remove(); continue; }
    for (const a of [...el.attributes]) el.removeAttribute(a.name);
    el.setAttribute("id", id);
    for (const [k, v] of Object.entries(eff.attrs)) {
      const ok = SVG_GRAD_ATTRS[k](v);
      if (ok !== null) el.setAttribute(k, ok);
      else dropped.add("gradients");
    }
    for (const child of [...el.children]) child.remove();
    for (const s of eff.stops) {
      const st = doc.createElementNS("http://www.w3.org/2000/svg", "stop");
      st.setAttribute("offset", s.offset);
      if (s.color) st.setAttribute("stop-color", s.color);
      if (s.op !== null) st.setAttribute("stop-opacity", s.op);
      el.appendChild(st);
    }
    kept.add(id);
  }
  return kept;
}
function sanitizeSvg(text) {
  const doc = new DOMParser().parseFromString(text, "image/svg+xml");
  const root = doc.documentElement;
  if (root.tagName !== "svg") throw new Error("Not an SVG file.");
  const dropped = new Set();
  // <style> elements: parse the class rules, remove the element.
  const classRules = new Map();
  for (const st of [...doc.getElementsByTagName("style")]) {
    for (const [k, v] of svgClassRules(st.textContent, dropped))
      classRules.set(k, v);
    st.remove();
  }
  const keptGradients = svgGradients(doc, dropped);
  const paintRef = (el, name, value) => {
    // fill/stroke: keep a url(#id) paint only when the id is a
    // gradient that survived; any other url() goes, with a mark.
    const ref = /^url\(\s*#([-\w.]+)\s*\)$/i.exec(String(value).trim());
    if (ref) {
      if (keptGradients.has(ref[1])) return true;
      el.removeAttribute(name); dropped.add("gradients"); return false;
    }
    if (/url\s*\(|javascript:/i.test(value)) {
      el.removeAttribute(name); dropped.add("gradients"); return false;
    }
    return true;
  };
  const cleanAttrs = el => {
    // Cascade: class rules first (stylesheet order), the
    // element's own style attribute wins over them.
    const classes = new Set(
      (el.getAttribute("class") || "").split(/\s+/).filter(Boolean));
    let styleDecls = null;
    if (el.hasAttribute("style")) {
      styleDecls = svgDecls(el.getAttribute("style"));
      if (!styleDecls) dropped.add("styles");
    }
    for (const a of [...el.attributes]) {
      if (a.name === "class" || a.name === "id" || a.name === "style") {
        el.removeAttribute(a.name); continue; }
      if (a.name === "fill" || a.name === "stroke") {
        paintRef(el, a.name, a.value); continue; }
      if (!SVG_ATTRS.test(a.name) || /url\s*\(|javascript:/i.test(a.value)) {
        el.removeAttribute(a.name);
        if (a.name === "clip-path" || a.name === "mask" ||
            a.name === "filter" || a.name.startsWith("marker"))
          dropped.add("effects");
        continue;
      }
      if ((a.name === "opacity" || a.name === "fill-opacity" ||
           a.name === "stroke-opacity") && svgOpacity(a.value) === null)
        el.removeAttribute(a.name);
    }
    const apply = decls => {
      if (!decls) return;
      for (const [k, v] of decls) {
        if ((k === "fill" || k === "stroke") && /^url\(/i.test(v)) {
          const ref = /^url\(\s*#([-\w.]+)\s*\)$/i.exec(v);
          if (!ref || !keptGradients.has(ref[1])) {
            dropped.add("gradients"); continue; }
        }
        el.setAttribute(k, v);
      }
    };
    for (const [name, decls] of classRules)
      if (classes.has(name)) apply(decls);
    apply(styleDecls);
  };
  const walk = el => {
    for (const child of [...el.children]) {
      const tag = child.tagName;
      if (tag === "linearGradient" || tag === "radialGradient")
        continue; // already cleaned by svgGradients
      if (tag === "defs") {
        cleanAttrs(child); // a <defs> carrying handlers/attrs of
        // its own must not slip them past the walk (svgsafe)
        walk(child);
        if (!child.children.length) child.remove();
        continue;
      }
      if (!SVG_TAGS.has(tag)) {
        if (SVG_DROPPED_TAGS.has(tag)) {
          dropped.add("effects");
          for (const g of child.querySelectorAll(
              "linearGradient, radialGradient"))
            keptGradients.delete(g.id);
        }
        child.remove(); continue;
      }
      cleanAttrs(child);
      walk(child);
    }
  };
  for (const a of [...root.attributes])
    if (!["viewBox","xmlns"].includes(a.name)) root.removeAttribute(a.name);
  root.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  walk(root);
  return { clean: new XMLSerializer().serializeToString(root),
    dropped: [...dropped] };
}
$("imgFile").addEventListener("change", async e => {
  const file = e.target.files[0]; e.target.value = "";
  if (!file) return;
  if (!state.image) // Browse creates the image; mode stays implicit
    state.image = { data: "", name: "", fit: "fit", opacity: 1, scale: 1, scaleY: 1,
      offsetX: 0, offsetY: 0, ptX: 0, ptY: 0, rotate: 0,
      flipX: false, flipY: false, marking: "over" };
  try {
    let data, dims = {};
    if (/svg/.test(file.type) || /\.svg$/i.test(file.name)) {
      const text = await file.text();
      // Tier 1 (Mingjie 2026-12-25): active content is REJECTED,
      // never silently cleaned — the message names what was
      // found. Tier 2 (benign unsupported artwork) is still
      // cleaned by sanitizeSvg with the warning below.
      const dangers = svgDanger(text);
      if (dangers.length)
        throw new Error(`This SVG contains ${dangers[0]} and can't be used. Remove the active content and try again.`);
      const { clean, dropped } = sanitizeSvg(text);
      // Fail closed if the rebuild ever emits bytes the shared
      // checker would refuse at the import door.
      const chk = checkSvgSafety(clean);
      if (!chk.ok)
        throw new Error(`This SVG could not be cleaned into a safe form (it contains ${chk.reasons[0]}).`);
      svgUploadWarn = dropped.length ? svgWarnText(dropped) : "";
      data = "data:image/svg+xml," + encodeURIComponent(clean);
      // The import door caps image.data at ~3 MB; the same cap
      // here keeps an upload from loading fine and then failing
      // on its next save/import round-trip.
      if (data.length > 3000000)
        throw new Error("This SVG is too large (max ~3 MB data URI); downscale the image.");
      dims = svgNaturalDims(clean);
    } else {
      svgUploadWarn = "";
      // downscale to <=1000px, WebP (PNG when transparency matters)
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
      const cv = document.createElement("canvas");
      cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
      const ctx = cv.getContext("2d"); ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
      const px = ctx.getImageData(0, 0, cv.width, cv.height).data;
      let alpha = false;
      for (let i = 3; i < px.length; i += 16) if (px[i] < 250) { alpha = true; break; }
      data = alpha ? cv.toDataURL("image/png") : cv.toDataURL("image/webp", 0.85);
      dims = { iw: cv.width, ih: cv.height };
      if (state.pkgCustom?.type !== "IMG" && !alpha)
        $("status").textContent = "Opaque image on an IC package — transparent background works best for marking/internal artwork.";
    }
    // A fresh upload starts centred + fitted (Fit mode, transform
    // identity); the user adjusts from there (the Move row's Centre
    // button re-centres it). Fit mode always renders against the
    // current area/body box, so Length/Width edits re-fit it.
    Object.assign(state.image, { data, src: "", link: null, name: file.name, fit: "fit",
      scale: 1, scaleY: 1, offsetX: 0, offsetY: 0, ptX: 0, ptY: 0, ...dims });
    imgSourceChoice = "upload";
    syncImageCfg(); render();
  } catch (err) { showError("Image upload failed: " + err.message); }
});
for (const [id, key, num] of [["imgMarking","marking"],
    ["imgRotate","rotate",1]])
  $(id).addEventListener("input", e =>
    updateImage({ [key]: num ? +e.target.value : e.target.value }));
/* Opacity is a PERCENT control (Mingjie 2026-12-23): the same
   control set as Scale / Stretch Y — slider, % field and the
   steppers further below — while the model stays 0..1. The field
   shows percent (one decimal max, like the Scale field) and
   keeps the typed-float discipline: complete numbers only (the
   helper holds intermediate text — the old write-on-every-
   keystroke handler silently set opacity 0 when the field was
   cleared). Commit resyncs the field from the model. */
$("imgOpacityRange").addEventListener("input", e =>
  updateImage({ opacity: Math.min(1, Math.max(0, (+e.target.value || 0) / 100)) }));
/* Precise image controls: Scale % (slider + field) and Move X/Y in
   pt (chart units, math coordinates: +X right, +Y up). Steppers
   step 1 (the field's step), Shift+arrow steps 10. These are the
   ONLY controls that scale or move the image (B21, 2026-12-26):
   the chart image is neither draggable nor wheel-zoomable. */
/* Scale is UNIFORM (B22 — Mingjie's ruling, Function 6 chat
   2026-12-26 01:28: "The behavior of Image Overlay -> Scale is
   working like a Stretch X, it should scale image while
   keeping the ratio, the ratio could be the image's original
   ratio, or stretched."). Every Scale control (slider, %
   field, steppers) writes BOTH axis factors through this one
   patch: scaleY follows scale by the same ratio, so the
   image's CURRENT ratio — natural, or a deliberate stretch —
   survives scaling. Only the Stretch Y control changes the
   ratio. (The removed wheel zoom, B21, scaled this way too.) */
function scaleUniformPatch(v) {
  const im = state.image;
  const s = Math.min(4, Math.max(0.1, v));
  if (!im) return { scale: s };
  const s0 = im.scale || 1, y0 = im.scaleY ?? s0;
  return { scale: s,
    scaleY: Math.min(4, Math.max(0.1,
      Math.round(y0 * s / s0 * 1000) / 1000)) };
}
$("imgScaleRange").addEventListener("input", e =>
  updateImage(scaleUniformPatch((+e.target.value || 100) / 100)));
/* Stretch Y: the independent Y scale (Custom only) — the ONE
   control that changes the image's ratio. Scale % scales both
   axes uniformly (B22 above); Stretch Y % sets the Y factor
   alone, and a later Scale preserves the ratio it creates.
   Wired like Scale % (helper + slider). */
$("imgScaleYRange").addEventListener("input", e =>
  updateImage({ scaleY: Math.min(4, Math.max(0.1, (+e.target.value || 100) / 100)) }));
/* Fine steppers (Item E): ONE reusable pattern for the slider rows
   — the − / + buttons at the ends of the percent sliders step the
   value by exactly 1 percentage point (the fine step; the sliders
   and number fields stay in sync through updateImage ->
   syncImageCfg). Scale / Stretch Y clamp to the canonical
   10..400% range, like their sliders and fields; Opacity (same
   control set, Mingjie 2026-12-23) clamps to its own 0..100%. */
function bindPctSteppers(minusId, plusId, get, set, min = 10, max = 400) {
  const stepBy = dir => { if (!state.image) return;
    const cur = Math.round((get() ?? 1) * 1000) / 10;
    set(Math.min(max, Math.max(min, Math.round((cur + dir) * 10) / 10))); };
  $(minusId).addEventListener("click", () => stepBy(-1));
  $(plusId).addEventListener("click", () => stepBy(1));
}
bindPctSteppers("imgScaleMinus", "imgScalePlus",
  () => state.image?.scale, v => updateImage(scaleUniformPatch(v / 100)));
bindPctSteppers("imgScaleYMinus", "imgScaleYPlus",
  () => state.image?.scaleY ?? state.image?.scale, v => updateImage({ scaleY: v / 100 }));
bindPctSteppers("imgOpacityMinus", "imgOpacityPlus",
  () => state.image?.opacity, v => updateImage({ opacity: v / 100 }), 0, 100);
for (const id of ["imgPtX", "imgPtY", "imgScalePct", "imgScaleYPct", "imgOpacity"])
  $(id).addEventListener("keydown", e => {
    if (!e.shiftKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    e.preventDefault(); e.stopPropagation();
    const dir = e.key === "ArrowUp" ? 1 : -1;
    e.target.value = stepNumText(e.target.value,
      10 * (parseFloat(e.target.step) || 1), dir);
    e.target.dispatchEvent(new Event("input", { bubbles: true }));
  });
/* Image buttons (2026-12-23): Flip X / Flip Y are stateful
   toggles in the section title bar; Centre is part of the Move
   control (Item E, in the Move row beside the X/Y fields) — it
   resets Move to 0 and centres the image, keeping the current
   scale / stretch ratio and fit mode (it is NOT the old
   Centre & Fit reset). */
$("imgFlipXBtn").addEventListener("click", () => {
  if (state.image) updateImage({ flipX: !state.image.flipX }); });
$("imgFlipYBtn").addEventListener("click", () => {
  if (state.image) updateImage({ flipY: !state.image.flipY }); });
$("imgCentreBtn").addEventListener("click", () => {
  if (state.image) updateImage({ offsetX: 0, offsetY: 0, ptX: 0, ptY: 0 }); });
// (Wheel zoom over the chart image removed 2026-12-26, B21,
// Mingjie: the image is scaled and positioned ONLY through
// this section's controls — Scale / Stretch Y / Move fields,
// sliders and steppers. Direct drag on the chart image was
// already removed 2026-12-24 on the same principle: the chart
// never moves or scales the image.)
// (Anchor-dot dragging removed with the unified gap model: image
// alignment is gaps + Scale/Offset only, no dots on the chart.)

export function initImageFields() {
bindNumField($("imgOpacity"), { unit: "%",
  get: () => state.image ? Math.round((state.image.opacity ?? 1) * 1000) / 10 : undefined,
  set: v => updateImage({ opacity: Math.min(1, Math.max(0, v / 100)) }),
  commit: () => syncImageCfg() });
bindNumField($("imgScalePct"), { unit: "%",
  get: () => state.image ? Math.round((state.image.scale || 1) * 1000) / 10 : undefined,
  set: v => { if (v > 0)
    updateImage(scaleUniformPatch(v / 100)); },
  commit: () => syncImageCfg() });
bindNumField($("imgScaleYPct"), { unit: "%",
  get: () => state.image ? Math.round((state.image.scaleY ?? state.image.scale ?? 1) * 1000) / 10 : undefined,
  set: v => { if (v > 0)
    updateImage({ scaleY: Math.min(4, Math.max(0.1, v / 100)) }); },
  commit: () => syncImageCfg() });
for (const [id, key] of [["imgPtX", "ptX"], ["imgPtY", "ptY"]])
  bindNumField($(id), { unit: "pt",
    get: () => state.image?.[key],
    // Complete numbers only: a lone "-" used to write 0 to the
    // model (the image jumped) before the digits arrived.
    set: v => updateImage({ [key]: Math.max(-4000, Math.min(4000, Math.round(v))) }),
    commit: () => syncImageCfg() });
}
