// Share + files: share links, JSON open/download, SVG/PNG
// exports (repo-structure Phase 2, split from app.js).
import { jsonV1Text, parseJsonV1 } from "../format.js";
import { encodeState } from "../codec.js";
import { esc, renderSVG } from "../render.js";
import { $, confirmReplace, history, load, render, saveDraft, setSkipStatusOnce, showError, skipStatusOnce, state, view } from "../app.js";
import { storeGet, storeSet } from "../storage.js";
import { closePopup, popupEl, showConfirm, showPopup } from "./popups.js";
import { syncLayoutChart } from "./layout.js";

const SHOW_TOGGLES = {
  bands: [() => state.showPinBands !== false, v => state.showPinBands = v],
  badges: [() => state.showBadges !== false, v => state.showBadges = v],
  pkg:   [() => state.showFootprint !== false, v => state.showFootprint = v],
  legend:[() => state.showLegend !== false, v => state.showLegend = v],
  spec:  [() => state.style?.showSpec !== false,
          v => (state.style = state.style || {}).showSpec = v],
  pinNums: [() => state.pinNums !== "hidden",
          v => state.pinNums = v ? "shown" : "hidden"],
  keepRatio: [() => state.keepRatio !== false,
          v => state.keepRatio = v],
};
document.querySelectorAll(".tog[data-show]").forEach(b =>
  b.addEventListener("click", () => {
    const [get, set] = SHOW_TOGGLES[b.dataset.show];
    set(!get()); syncLayoutChart(); render();
  }));

export const download = (name, blob) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
const svgText = () => renderSVG(state, { view });
const blobToDataUrl = blob => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(blob);
});
const isExternalSrc = src => /^https:\/\//i.test(src);
/* Exporting a linked image (image.src, 2026-12-25): a serialized
   SVG is an image document — it cannot fetch an external <image>
   subresource when rasterized or embedded elsewhere, so exports
   fetch-embed first where that is allowed. Per-source-class rules
   (Mingjie's external-image export ruling, 2026-12-25 17:37):
   - Library sibling (licence-audited, same origin): fetch-embed
     for both PNG and SVG, exactly as embedded images behave.
   - External HTTPS URL: its copyright status is unknown, so its
     bytes are NEVER baked into a download, regardless of CORS.
     PNG export is blocked with a message saying why; SVG and JSON
     stay allowed because they carry the LINK, not a copy. */
const exportSvgInfo = async () => {
  const original = svgText(), src = state.image?.src || "";
  if (!src) return { svg: original, embedded: true, external: false, reason: "" };
  if (isExternalSrc(src))
    return { svg: original, embedded: false, external: true, reason: "" };
  try {
    const r = await fetch(src, { mode: "cors" });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const blob = await r.blob();
    if (!/^image\/(png|jpeg|webp|gif)$/i.test(blob.type))
      throw new Error(`not a linked raster (${blob.type || "unknown type"})`);
    const data = await blobToDataUrl(blob);
    return { svg: original.split(`href="${esc(src)}"`).join(`href="${data}"`),
      embedded: true, external: false, reason: "" };
  } catch (e) {
    return { svg: original, embedded: false, external: false,
      reason: e.message || String(e) };
  }
};
const downloadSvg = async () => {
  const info = await exportSvgInfo();
  if (info.external)
    showError("SVG export: the chart's image is an external link, so the downloaded SVG " +
      "carries the link, not a copy of the image, and is not self-contained. External " +
      "image bytes are never baked into a download — their copyright status is unknown.");
  else if (state.image?.src && !info.embedded)
    showError(`SVG export: the linked image could not be fetched for embedding (${info.reason}). ` +
      "The downloaded SVG keeps its library reference and is not self-contained.");
  download(`${state.part}_pinout.svg`, new Blob([info.svg], {type:"image/svg+xml"}));
};
$("dlSvg").addEventListener("click", downloadSvg);
$("dlJson").addEventListener("click", () => {
  try {
    download(`${state.part || "pinout"}.pinout.json`,
      new Blob([jsonV1Text({ ...state, view })], { type: "application/json" }));
    $("status").textContent = "JSON downloaded.";
  } catch (e) { showError(e.message); }
});
/* Library Submission is a plain link in the Share grid (to
   docs/library-submission.md on GitHub) — no JS behaviour. */
async function openJsonFile(file) {
  if (!file) return;
  /* Parse first, so a bad file reports its error without asking;
     then the shared replace guard (audit #5) — this one function
     serves both the Import button and drag-and-drop, so both ask.
     Cancelling leaves the chart, the draft and the Undo history
     untouched: the parsed state is simply dropped, never loaded. */
  let next;
  try {
    if (file.size > 5 * 1024 * 1024) throw new Error("That JSON file is larger than 5 MB.");
    next = parseJsonV1(await file.text());
  } catch (e) {
    showError(`Could not open ${file.name}: ${e.message}`);
    return;
  }
  confirmReplace({
    title: "Replace current pinout?",
    body: `Your current draft will be replaced by ${file.name}. ` +
      "It can't be brought back with Undo — copy the share link or download " +
      "the JSON first if you want to keep it.",
    confirmLabel: "Replace",
    returnFocus: $("openJson"),
    onConfirm: close => {
      close();
      load(next);
      $("shareStep").open = true; setSkipStatusOnce(true);
      $("status").textContent = `Opened ${file.name} — ${state.part} (${state.pkg}).`;
    }
  });
}
$("openJson").addEventListener("click", () => $("openJsonFile").click());
$("openJsonFile").addEventListener("change", e => {
  openJsonFile(e.target.files[0]); e.target.value = "";
});
for (const ev of ["dragover", "drop"]) document.addEventListener(ev, e => {
  if (![...(e.dataTransfer?.types || [])].includes("Files")) return;
  e.preventDefault();
  if (ev === "drop") openJsonFile(e.dataTransfer.files[0]);
});
const downloadPng = async () => {
  const src = state.image?.src || "";
  if (src && isExternalSrc(src)) {
    // Copyright block (Mingjie, 2026-12-25 17:37): an external
    // image's bytes are never baked into a download, whatever the
    // host's CORS policy. SVG/JSON stay available — they carry
    // the link, not a copy.
    showError("PNG export stopped: the chart's image is an external link, and its " +
      "copyright status is unknown, so its bytes are never baked into a download. " +
      "Download the SVG or JSON instead — they carry the link, not a copy.");
    return;
  }
  const info = await exportSvgInfo();
  if (src && !info.embedded) {
    showError(`PNG export stopped: the linked image could not be fetched for embedding (${info.reason}). ` +
      "Use a library image, or download the SVG with its reference.");
    return;
  }
  const img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = img.width * 2; c.height = img.height * 2;
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    c.toBlob(b => download(`${state.part}_pinout.png`, b), "image/png");
  };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(info.svg);
};
$("dlPng").addEventListener("click", downloadPng);
/* Share links: editor link opens editable; read-only link adds
   ?view=readonly (same p3 fragment) and opens distraction-free.
   Share grid rows: Links / Images / JSON. Read-Only nav copy icon
   copies the read-only
   link (you are already viewing it that way). */
const linkFor = readOnly => {
  const url = new URL(location.href);
  if (readOnly) url.searchParams.set("view", "readonly");
  else url.searchParams.delete("view");
  return url.href;
};
/* Share-link image copy: a downscaled copy of the IC image rides in
   the link only while the whole link stays <= 16,000 characters
   (long links break in chat apps, email and QR codes). The choice
   lives in state.image.link (null = no copy); full-resolution bytes
   stay in JSON/draft. Whenever the link will go out without the
   image, Share shows a clear warning — never a silent loss.
   Exception: the explicit "Original — full resolution" choice
   bypasses the budget for that copy only, when the original fits
   the format's own cap for an image in a link (LINK_IMAGE_CAP,
   enforced in format.js). Auto never takes that path. */
const LINK_LIMIT = 16000;
const LINK_IMAGE_CAP = 60000;
let linkImgChoice = "auto", linkSeq = 0, linkImgSeq = 0;
linkImgChoice = storeGet("linkImgChoice") || "auto";
let linkCopyCache = { key: "", copies: {} };
async function makeLinkCopy(data, targetW) {
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = data; });
  const nw = img.naturalWidth || targetW;
  const w = Math.min(targetW, nw);
  const h = Math.max(1, Math.round((img.naturalHeight || w) * w / nw));
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const ctx = cv.getContext("2d"); ctx.drawImage(img, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;
  let alpha = false;
  for (let i = 3; i < px.length; i += 16) if (px[i] < 250) { alpha = true; break; }
  return alpha ? cv.toDataURL("image/png") : cv.toDataURL("image/webp", 0.8);
}
async function refreshLinkImage() {
  /* Sequenced like updateShareLink (linkSeq): refreshes interleave
     at their awaits, and without a token a slow run for the previous
     part can finish after the current part's run and write its
     readout / message / option state over it (seen when switching
     from the LM358's 741-char image to a photo part). Only the
     newest run writes. */
  const mySeq = ++linkImgSeq;
  const wrap = $("shareImg"), im = state.image;
  /* A linked source (image.src) carries its reference in the link
     itself — refreshLinkImage writes NO share copy for it, so the
     live state stays byte-equal to the part's JSON (which also
     dissolves the A5 "Replace?" quirk for linked parts). */
  if (im?.src) { wrap.hidden = true; im.link = null; return; }
  if (!im?.data) { wrap.hidden = true; return; }
  wrap.hidden = false;
  if (document.activeElement !== $("imgLinkSize"))
    $("imgLinkSize").value = linkImgChoice;
  /* Full-link lengths (audit C3): every total below counts the
     link exactly as copied — base URL + "#" + fragment. The old
     base omitted the "#", so this readout ran one short of the
     real link while #status counted the fragment alone; the two
     disagreed by the whole base URL. */
  const urlBase = linkFor(false).split("#")[0].length + 1;
  const fragLen = async link => {
    try { return (await encodeState({ ...state, view, image: { ...im, link } })).length; }
    catch { return Infinity; } // e.g. copy over the format cap: unusable
  };
  const baseLen = urlBase + await fragLen(null);
  const key = im.data.length + ":" + im.data.slice(0, 48);
  if (linkCopyCache.key !== key) linkCopyCache = { key, copies: {} };
  const candidates = []; // largest first
  if (im.data.length <= 50000) candidates.push(["Original", im.data]);
  for (const w of [480, 320, 240, 160]) {
    if (!(w in linkCopyCache.copies)) {
      try { linkCopyCache.copies[w] = await makeLinkCopy(im.data, w); }
      catch { linkCopyCache.copies[w] = null; }
    }
    if (linkCopyCache.copies[w]) candidates.push([`${w} px`, linkCopyCache.copies[w]]);
  }
  const totals = [];
  for (const [label, data] of candidates)
    totals.push({ label, data, total: urlBase + await fragLen(data) });
  /* The Original at full resolution: encodeState is the ground
     truth for the format cap (fragLen is Infinity when it throws),
     so the choice is offered exactly when a link carrying the
     untouched original encodes. origEst is the would-be length
     when it cannot (deflate is ~neutral on image data URIs —
     measured x1.014 on the ESP32 — so base + data x 1.014). */
  const origTotal = urlBase + await fragLen(im.data);
  const origFits = isFinite(origTotal);
  const origEst = baseLen + Math.round(im.data.length * 1.014);
  /* Why the Original may be unoffered: over the format cap — or
     not a raster a link can carry at all (image.link must be
     PNG/JPEG/WebP, so an SVG original like the LM358's diagram
     can only ride as a downscaled raster copy, which is what
     Auto already picks). The UI states the true reason. */
  const origWhy = origFits ? "" :
    im.data.length > LINK_IMAGE_CAP ? "cap" :
    !/^data:image\/(png|jpeg|webp)[;,]/.test(im.data) ? "svg" : "other";
  if (mySeq !== linkImgSeq) return; // superseded: the newest run writes
  const origOpt = $("imgLinkSize").querySelector('option[value="orig"]');
  if (origOpt) {
    origOpt.disabled = !origFits;
    origOpt.textContent = origFits ? "Original — full resolution"
      : origWhy === "cap" ? "Original — full resolution (too large for a link)"
      : origWhy === "svg" ? "Original — full resolution (SVG — can't ride in a link)"
      : "Original — full resolution (not available for this part)";
  }
  let chosen = null, warn = null, warnT = null;
  if (linkImgChoice === "none") warn = "none";
  else if (linkImgChoice === "auto") {
    chosen = totals.find(t => t.total <= LINK_LIMIT) || null;
    if (!chosen) { warn = "toobig"; warnT = totals[totals.length - 1]; }
  } else if (linkImgChoice === "orig") {
    if (origFits) chosen = { label: "Original", data: im.data, total: origTotal, fullRes: true };
    else warn = "orig" + origWhy;
  } else {
    const want = `${linkImgChoice} px`;
    const t = totals.find(t => t.label === want);
    if (t && t.total <= LINK_LIMIT) chosen = t;
    else { warn = "toobig"; warnT = t || { label: want, total: Infinity }; }
  }
  state.image.link = chosen ? chosen.data : null;
  const total = chosen ? chosen.total : baseLen;
  const origNote = origFits ? "" : origWhy === "cap" ?
    `<br>The original image (<b>${im.data.length.toLocaleString()}</b> chars) is over the format's ${LINK_IMAGE_CAP.toLocaleString()}-character limit for an image in a link — a full-resolution link would run ≈<b>${origEst.toLocaleString()}</b> characters, so the Original choice is not offered for this part.` :
    origWhy === "svg" ?
    `<br>The original image is an <b>SVG</b> — an image in a link must be a PNG/JPEG/WebP copy, so the Original choice is not offered for this part. The raster copies above still ride in the link.` :
    `<br>The original image cannot be carried in a link, so the Original choice is not offered for this part.`;
  $("linkLen").innerHTML = (chosen
    ? chosen.fullRes
      ? `Link length <b>${total.toLocaleString()}</b> chars — over the ${LINK_LIMIT.toLocaleString()} budget by your choice (original image copy: <b>${chosen.data.length.toLocaleString()}</b> chars).`
      : `Link length <b>${total.toLocaleString()}</b> / ${LINK_LIMIT.toLocaleString()} chars — image copy: <b>${chosen.data.length.toLocaleString()}</b> chars${linkImgChoice === "auto" ? ` (Auto picked ${chosen.label})` : ""}`
    : `Link length <b>${total.toLocaleString()}</b> / ${LINK_LIMIT.toLocaleString()} chars — no image copy in this link`) + origNote;
  const bar = $("linkMeterBar");
  bar.style.width = Math.min(100, total / LINK_LIMIT * 100) + "%";
  bar.classList.toggle("over", total > LINK_LIMIT);
  const msg = $("shareImgMsg");
  if (chosen && chosen.fullRes) {
    msg.hidden = false; msg.className = "okBox";
    msg.innerHTML = `<b>✓ Image included in this link</b> — original full-resolution copy (${chosen.data.length.toLocaleString()} chars); the link is <b>${total.toLocaleString()}</b> chars, over the ${LINK_LIMIT.toLocaleString()} budget — long links can break in chat apps, email and QR codes.`;
  } else if (chosen) {
    msg.hidden = false; msg.className = "okBox";
    msg.innerHTML = `<b>✓ Image included in this link</b> — ${chosen.label} copy (${chosen.data.length.toLocaleString()} chars), under the ${LINK_LIMIT.toLocaleString()}-char budget.`;
  } else if (warn === "origcap") {
    msg.hidden = false; msg.className = "warnBox";
    msg.innerHTML = `<div class="wt">▲ Original image too large for a share link</div>` +
      `The original image is <b>${im.data.length.toLocaleString()}</b> characters — over the format's ${LINK_IMAGE_CAP.toLocaleString()}-character limit for an image in a link (a full-resolution link would run ≈<b>${origEst.toLocaleString()}</b> characters), so the Original choice is not offered for this part.<br>` +
      `If you copy this link anyway, it will be sent <b>without</b> the image and the chart will render with <b>no image</b> in its place.<br>` +
      `Fix: pick <b>Auto</b> or a smaller copy above — or <b>Download JSON</b>, which always keeps the full-resolution image.`;
  } else if (warn === "origsvg" || warn === "origother") {
    msg.hidden = false; msg.className = "warnBox";
    msg.innerHTML = `<div class="wt">▲ This link contains NO image</div>` +
      (warn === "origsvg"
        ? `The original image is an <b>SVG</b> — an image in a link must be a PNG/JPEG/WebP copy, so the Original choice can't be used for this part.<br>`
        : `The original image cannot be carried in a link, so the Original choice can't be used for this part.<br>`) +
      `If you copy this link anyway, it will be sent <b>without</b> the image and the chart will render with <b>no image</b> in its place.<br>` +
      `Fix: pick <b>Auto</b> or a size above — a raster copy rides in the link — or <b>Download JSON</b>, which always keeps the original image.`;
  } else if (warn === "none") {
    msg.hidden = false; msg.className = "warnBox";
    msg.innerHTML = `<div class="wt">▲ This link contains NO image</div>` +
      `The chart will render <b>without the image</b> — the pinout itself is complete and recipients can still edit all pins. To keep the image with the chart, include a copy above or <b>Download JSON</b> (full-resolution image included).`;
  } else {
    msg.hidden = false; msg.className = "warnBox";
    const t = warnT;
    msg.innerHTML = `<div class="wt">▲ Image too large for a share link</div>` +
      (t && isFinite(t.total)
        ? `The ${t.label} copy would make the link <b>${t.total.toLocaleString()}</b> characters, over the ${LINK_LIMIT.toLocaleString()} limit (long links break in chat apps, email and QR codes).<br>`
        : t ? `The ${t.label} copy cannot fit a ${LINK_LIMIT.toLocaleString()}-character link at all (long links break in chat apps, email and QR codes).<br>` : "") +
      `If you copy this link anyway, it will be sent <b>without</b> the image and the chart will render with <b>no image</b> in its place.<br>` +
      `Fix: pick <b>Auto</b> or a smaller copy above — or <b>Download JSON</b>, which always keeps the full-resolution image.`;
  }
}
export async function updateShareLink() {
  const seq = ++linkSeq;
  try { await refreshLinkImage(); }
  catch { if (state.image) state.image.link = null; } // never block the link itself
  let frag;
  try { frag = await encodeState({ ...state, view }); }
  catch (e) { showError(e.message); return; }
  if (seq !== linkSeq) return; // a newer update superseded this one
  window.history.replaceState(null, "", "#" + frag);
  saveDraft(frag); // audit #3: the link refresh is not an edit — app.js's one draft write, gated there
  /* Bug Bundle 1, B4: mirror the state now named by the URL
     into sessionStorage. The draft above is edit-gated by
     design (audit #3), so a part that is merely OPEN — loaded
     from the Library, never edited — is recorded nowhere but
     the URL hash; a refresh that loses the hash (an in-app
     browser reloading the original URL, a restored tab)
     then reset to the landing part. The session mirror is
     that open part's safety net: per-tab, written on every
     link refresh (loads and edits alike), read at startup
     only when the URL carries no hash of its own — a share
     link always wins over it. */
  storeSet("sessionStateV1", JSON.stringify({ version: 1, frag, state, view }), true);
  if (skipStatusOnce) setSkipStatusOnce(false); // keep the link warning visible
  /* One length everywhere (audit C3): the full link as copied —
     the same number #linkLen reports — not the fragment alone. */
  else $("status").textContent = `Share link ready (${linkFor(false).length} chars).`;
}
$("imgLinkSize").addEventListener("change", e => {
  linkImgChoice = e.target.value;
  storeSet("linkImgChoice", linkImgChoice);
  updateShareLink();
});
/* Copy Link (audit #6): the clipboard write must START inside
   the click. The old code awaited the slow link build first
   (image copy + deflate in updateShareLink) and only then wrote,
   with no catch — Safari drops the tap's user activation across
   those awaits and refuses the write, and the refusal surfaced
   as an unhandled rejection: no copy, no message, nothing. The
   rule now: the handler builds the link promise and hands THAT
   promise to ClipboardItem synchronously, so the write is
   registered within the tap and resolves when the link is ready;
   where ClipboardItem is unavailable, writeText runs on the
   awaited text instead. Either way a refusal lands in
   showCopyFallback — the link selected in a field in the one
   confirm dialog, ready to copy by hand. Never silent. This one
   helper serves Copy Editor Link, Copy Read-Only Link and the
   Read-Only nav copy icon. */
const showCopyFallback = (link, returnFocus) => {
  const input = document.createElement("input");
  input.type = "text"; input.readOnly = true; input.value = link;
  input.className = "copyFallbackInput";
  input.setAttribute("aria-label", "Share link — copy it manually");
  input.addEventListener("click", () => input.select());
  showConfirm({
    title: "Copy the link manually",
    body: ["Your browser refused the automatic copy, so nothing was copied. " +
      "The link below is selected — copy it (Ctrl+C / ⌘C), then choose Done.", input],
    confirmLabel: "Done",
    returnFocus,
    onConfirm: close => close(),
  });
  requestAnimationFrame(() => { input.focus(); input.select(); });
};
const copyShareLink = (readOnly, okMessage, anchor) => {
  const linkText = (async () => { await updateShareLink(); return linkFor(readOnly); })();
  /* The clipboard (or the fallback below) consumes linkText; this
     branch only keeps a rejection from going unhandled if a
     browser drops the promise without settling the write. */
  linkText.catch(() => {});
  return (async () => {
    let copied = false;
    try {
      if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined")
        await navigator.clipboard.write([new ClipboardItem({ "text/plain": linkText })]);
      else if (navigator.clipboard?.writeText)
        await navigator.clipboard.writeText(await linkText);
      else throw new Error("No clipboard API available.");
      copied = true;
    } catch { copied = false; }
    if (copied) { $("status").textContent = okMessage; return true; }
    let link = "";
    try { link = await linkText; } catch {}
    if (link) showCopyFallback(link, anchor);
    $("status").textContent = link
      ? "The browser refused the automatic copy — the link is shown selected in a dialog, ready to copy by hand."
      : "The browser refused the automatic copy, and the link could not be built.";
    return false;
  })();
};
const copyEditorLink = () => copyShareLink(false,
  "Editor link copied.", $("copyLink"));
const copyReadOnlyLink = anchor => copyShareLink(true,
  "Read-only link copied.",
  anchor || $("copyReadOnly"));
$("copyLink").addEventListener("click", copyEditorLink);
$("copyReadOnly").addEventListener("click", () => copyReadOnlyLink());
/* Read-Only nav: copy read-only link (icon only, check feedback) +
   download select SVG/PNG. */
{
  const btn = $("copyNavBtn"), orig = btn.innerHTML; let timer = null;
  btn.addEventListener("click", async () => {
    /* A refused copy shows the fallback dialog instead — the
       Copied check must never claim a copy that did not happen. */
    if (!await copyReadOnlyLink(btn)) return;
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 12.5 5 5L20 6.5"/></svg>';
    btn.dataset.tip = "Copied";
    clearTimeout(timer);
    timer = setTimeout(() => { btn.innerHTML = orig; btn.dataset.tip = "Copy Read-Only Link"; }, 1600);
  });
  const dlBtn = $("downloadBtn");
  const openDownloadMenu = () => {
    // Same overlay case as Library: opened from the narrow nav
    // menu, the button sits inside that popup and is restored into
    // the hidden header row before positioning — anchor on the
    // menu button instead. Never triggers on wide.
    const anchor = popupEl?.contains(dlBtn) ? $("navMenuBtn") : dlBtn;
    showPopup(anchor, pop => {
      pop.classList.add("downloadPopup");
      pop.setAttribute("role", "menu");
      const mk = (id, label, fn) => {
        const b = document.createElement("button");
        b.type = "button"; b.id = id;
        b.setAttribute("role", "menuitem"); b.textContent = label;
        b.addEventListener("click", () => { closePopup(); fn(); });
        pop.appendChild(b);
      };
      mk("dlSvgNav", "Download SVG", downloadSvg);
      mk("dlPngNav", "Download PNG", downloadPng);
    }, {
      menuKey: "download", align: "right", liveAnchor: true,
      scroll: "move", globalEsc: true,
      isAnchorTarget: t => dlBtn.contains(t),
      onClose: () => dlBtn.setAttribute("aria-expanded", "false"),
    });
    dlBtn.setAttribute("aria-expanded", "true");
  };
  dlBtn.addEventListener("click", e => {
    e.stopPropagation();
    if (popupEl?._menuKey === "download") closePopup();
    else openDownloadMenu();
  });
}
