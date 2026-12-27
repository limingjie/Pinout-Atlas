// Static SEO/library build: curated library/**/*.json only (never user
// share links). Reuses the editor renderer/format/codec; editor itself
// stays no-build vanilla JS. Output: dist/ for GitHub Pages artifact.
import fs from "node:fs"; import path from "node:path";
import { parseJsonV1 } from "../js/format.js";
import { collectEntries } from "./library-index.mjs";
import { renderSVG, esc } from "../js/render.js";
import { markupToHtml } from "../js/markup.js";
import { encodeState } from "../js/codec.js";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const dist = path.join(root, "dist"), SITE = "https://limingjie.github.io/Pinout-Atlas";
fs.rmSync(dist, { recursive: true, force: true }); fs.mkdirSync(dist, { recursive: true });
for (const p of ["index.html","css","js","library","images","LICENSE","README.md"])
  fs.cpSync(path.join(root,p), path.join(dist,p), { recursive: true });
// Entries come from the shared shaping module — the same entries the
// committed library/index.json carries. Category is the first folder
// under library/; part pages keep their part-name slugs, gaining the
// package only on a name collision.
const entries = collectEntries(root);
for (const e of entries) {
  const rel = e.url;
  const state = parseJsonV1(fs.readFileSync(path.join(root, rel),"utf8")); // validates
  /* image.src sibling fix (2026-12-25, SPEC-FINAL §5): an
     app-relative library/... href would resolve against this
     page's depth (/part/<slug>/) and 404 in the inlined chart and
     og.svg. The static build therefore embeds the in-repo sibling
     bytes as a data URI for RENDERING here — the choice recorded
     in docs/decisions.md (embed, not site-absolute rewrite). The
     state's src itself stays set, so the "Open in Editor" link
     below still carries the reference, not the bytes: renderSVG
     prefers data, the codec prefers src. External src values are
     never fetched by this build. */
  if (state.image?.src?.startsWith("library/")) {
    const mime = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
      webp: "image/webp", gif: "image/gif" }[
        state.image.src.split(".").pop().toLowerCase()];
    const bytes = fs.readFileSync(path.join(root, state.image.src));
    state.image = { ...state.image,
      data: `data:${mime};base64,${bytes.toString("base64")}` };
  }
  const page = e.page;
  const layer = e.layer;
  const frag = await encodeState(state);
  // Pin-table text goes through markupToHtml (B42 §4.3): labels and
  // comments render their markup (subscripts, overlines), badges keep
  // the bracket convention — markupToHtml escapes as it serializes.
  const pins = [...state.pins].sort((a,b)=>a.n-b.n).map(pin =>
    `<tr><td>${pin.n}</td><td>${pin.rows.flat().map(b =>
      b.badge ? `[${markupToHtml(b.badge)}]` : markupToHtml(b.label || b.comment || "")).filter(Boolean).join(" / ")}</td></tr>`).join("");
  const title = `${state.part} ${state.pkg} Pinout — Pinout Atlas`;
  const desc = `${state.part} (${state.pkg}) pinout chart and pin table. ${state.spec || ""}`.slice(0,300);
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}/${page}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website"><meta property="og:url" content="${SITE}/${page}">
<meta property="og:image" content="${SITE}/${page}og.svg">
<link rel="icon" href="../../images/favicon.svg">
<style>body{font-family:system-ui,sans-serif;max-width:1100px;margin:auto;padding:24px}svg{max-width:100%;height:auto}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:6px 10px;text-align:left}</style>
</head><body><p><a href="../../">Pinout Atlas</a> · <a href="../../catalogue/">Library</a> · ${esc(layer)}</p>
<h1>${esc(state.part)} ${esc(state.pkg)} Pinout</h1>
${state.subtitle ? `<p>${esc(state.subtitle)}</p>` : ""}${state.spec ? `<p>${esc(state.spec)}</p>` : ""}
${renderSVG(state)}
<p><a href="../../#${frag}">Open in Editor</a> · <a href="../../${rel}">Download JSON</a></p>
<h2>Pin Table</h2><table><thead><tr><th>Pin</th><th>Functions</th></tr></thead><tbody>${pins}</tbody></table>
<p>Library data: ${esc(state.meta?.license || "CC0-1.0")}. Verify against the datasheet before use.</p></body><script>document.addEventListener("click",e=>{const a=e.target.closest("a[href]");if(a&&/^https?:/.test(a.href)&&new URL(a.href).origin!==location.origin){a.target="_blank";a.rel="noopener noreferrer"}},true)</script></html>`;
  fs.mkdirSync(path.join(dist,page),{recursive:true});
  fs.writeFileSync(path.join(dist,page,"index.html"),html);
  fs.writeFileSync(path.join(dist,page,"og.svg"),renderSVG(state));
}
fs.writeFileSync(path.join(dist,"catalogue.json"),JSON.stringify(entries,null,2)+"\n");
fs.mkdirSync(path.join(dist,"catalogue"),{recursive:true});
fs.writeFileSync(path.join(dist,"catalogue","index.html"),
`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Pinout Library — Pinout Atlas</title>
<meta name="description" content="Curated IC and MCU pinout charts: Verified and Community layers.">
<link rel="canonical" href="${SITE}/catalogue/"><link rel="icon" href="../images/favicon.svg">
<style>body{font-family:system-ui,sans-serif;max-width:900px;margin:auto;padding:24px}li{margin:8px 0}input{width:100%;padding:10px}</style></head>
<body><p><a href="../">Pinout Atlas</a></p><h1>Pinout Library</h1>
<p>Layers: Verified (checked against datasheet) · Community (PR reviewed). Your own share links are never published.</p>
<input id="q" type="search" placeholder="Search part, package, function…" aria-label="Search library">
<ul id="list">${entries.map(e=>`<li data-s="${esc((e.part+" "+e.pkg+" "+e.layer+" "+e.category+" "+(Array.isArray(e.spec) ? e.spec.join(" ") : e.spec || "")).toLowerCase())}"><a href="../${e.page}">${esc(e.part)} · ${esc(e.pkg)}</a> — ${esc(e.layer)}</li>`).join("")}</ul>
<script>q.oninput=()=>document.querySelectorAll("#list li").forEach(li=>li.hidden=!li.dataset.s.includes(q.value.toLowerCase()))</script>
</body><script>document.addEventListener("click",e=>{const a=e.target.closest("a[href]");if(a&&/^https?:/.test(a.href)&&new URL(a.href).origin!==location.origin){a.target="_blank";a.rel="noopener noreferrer"}},true)</script></html>`);
const urls=["", "catalogue/", ...entries.map(e=>e.page)];
fs.writeFileSync(path.join(dist,"sitemap.xml"),
`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`+
urls.map(u=>`  <url><loc>${SITE}/${u}</loc></url>`).join("\n")+"\n</urlset>\n");
fs.writeFileSync(path.join(dist,"robots.txt"),`User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`built ${entries.length} library pages -> dist/`);
