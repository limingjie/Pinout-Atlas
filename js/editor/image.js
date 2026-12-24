// Image section: overlay controls, upload + SVG sanitize
// (repo-structure Phase 2, split from app.js).
import { stepNumText, svgViewBoxSize } from "../format.js";
import { $, bindNumField, render, state, syncCtl } from "../app.js";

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
    const autoParent = document.querySelector(
      `[data-auto-key="${id === "cpLead" ? "lead" : "span"}"]`)?.parentElement;
    if (autoParent) syncCtl(autoParent, { on: isImg, cls: "dimOff" });
  }
}


export function syncImageCfg() {
  const im = state.image;
  syncCtl($("imgControls"), { hidden: !im });
  syncCtl($("imgName"), { value: im?.name || "" });
  syncCtl($("imgRemoveBtn"), { disabled: !im });
  syncCtl($("hdrImgChip"), { text: !im ? "No Image"
    : state.pkgCustom?.type === "IMG" ? "Image Area" : "Overlay" });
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
  syncCtl($("imgNote"), { text: im.data
    ? `Image loaded (${Math.round(im.data.length / 1024)} KB in JSON).` : "" });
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
  state.image = null; syncImageCfg(); render(); });
$("imgBrowseBtn").addEventListener("click", () => $("imgFile").click());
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
function sanitizeSvg(text) {
  const doc = new DOMParser().parseFromString(text, "image/svg+xml");
  const root = doc.documentElement;
  if (root.tagName !== "svg") throw new Error("Not an SVG file.");
  const okTags = new Set(["svg","g","path","circle","rect","line","polyline","polygon","ellipse","text","tspan"]);
  const okAttrs = /^(d|x|y|x1|y1|x2|y2|cx|cy|r|rx|ry|width|height|viewBox|fill|stroke|stroke-width|stroke-linecap|stroke-linejoin|stroke-dasharray|opacity|transform|font-family|font-size|font-weight|text-anchor|points)$/;
  const walk = el => {
    for (const child of [...el.children]) {
      if (!okTags.has(child.tagName)) { child.remove(); continue; }
      for (const a of [...child.attributes])
        if (!okAttrs.test(a.name) || /url\s*\(|javascript:/i.test(a.value))
          child.removeAttribute(a.name);
      walk(child);
    }
  };
  for (const a of [...root.attributes])
    if (!["viewBox","xmlns"].includes(a.name)) root.removeAttribute(a.name);
  root.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  walk(root);
  return new XMLSerializer().serializeToString(root);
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
      const clean = sanitizeSvg(await file.text());
      data = "data:image/svg+xml," + encodeURIComponent(clean);
      dims = svgNaturalDims(clean);
    } else {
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
    Object.assign(state.image, { data, name: file.name, fit: "fit",
      scale: 1, scaleY: 1, offsetX: 0, offsetY: 0, ptX: 0, ptY: 0, ...dims });
    syncImageCfg(); render();
  } catch (err) { $("status").textContent = "Image upload failed: " + err.message; }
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
   step 1 (the field's step), Shift+arrow steps 10. Drag on the
   photo and wheel-over-photo write back here. */
$("imgScaleRange").addEventListener("input", e =>
  updateImage({ scale: Math.min(4, Math.max(0.1, (+e.target.value || 100) / 100)) }));
/* Stretch Y: the independent Y scale (Custom only). Scale % is the
   X scale; Stretch Y % is the Y scale — together they set the
   Custom box the image fills exactly, so the aspect can be
   changed deliberately. Wired like Scale % (helper + slider). */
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
  () => state.image?.scale, v => updateImage({ scale: v / 100 }));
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
// Drag the photo itself = coarse move in pt; wheel over it = scale.
// Both write back into the precise Scale/Move fields (updateImage
// syncs them), so precision is never lost. Dragging implies the
// user is placing the image by hand, so it switches Fit to Custom
// (in Fit/Stretch the transform is ignored by the renderer).
// Move uses math coordinates: dragging up increases Y.
$("chart").addEventListener("pointerdown", e => {
  if (!e.target.closest?.("[data-ic-image]") || !state.image?.data) return;
  e.preventDefault();
  if (state.image.fit !== "custom") updateImage(customEntryPatch());
  const svg = $("chart").querySelector("svg");
  const toSvg = ev => new DOMPoint(ev.clientX, ev.clientY)
    .matrixTransform(svg.getScreenCTM().inverse());
  const start = toSvg(e), ptX0 = state.image.ptX || 0, ptY0 = state.image.ptY || 0;
  const move = ev => {
    const p = toSvg(ev);
    updateImage({ ptX: Math.round(ptX0 + p.x - start.x),
                  ptY: Math.round(ptY0 - (p.y - start.y)) });
  };
  const up = () => { removeEventListener("pointermove", move);
                     removeEventListener("pointerup", up); };
  addEventListener("pointermove", move); addEventListener("pointerup", up);
});
$("chart").addEventListener("wheel", e => {
  if (!e.target.closest?.("[data-ic-image]") || !state.image?.data) return;
  e.preventDefault();
  if (state.image.fit !== "custom") updateImage(customEntryPatch());
  // Wheel zoom is uniform: scaleY follows scale by the same ratio,
  // so a deliberate stretch ratio survives a zoom.
  const s0 = state.image.scale || 1,
        y0 = state.image.scaleY ?? s0,
        s = Math.min(4, Math.max(0.1, Math.round((s0 + (e.deltaY < 0 ? 0.01 : -0.01)) * 1000) / 1000));
  updateImage({ scale: s,
    scaleY: Math.min(4, Math.max(0.1, Math.round(y0 * s / s0 * 1000) / 1000)) });
}, { passive: false });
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
    updateImage({ scale: Math.min(4, Math.max(0.1, v / 100)) }); },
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
