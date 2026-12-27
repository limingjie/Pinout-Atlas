// Editor suite — the editor sources (js/app.js + js/editor/*.js), index.html and css/style.css.
// One of the per-area suites imported by tests/run.mjs
// (repo-structure Phase 3: tests moved verbatim from the
// single-file suite, in their original relative order).
import { assert, fs, PACKAGES, DEFAULT_SETS, blankPart, pkgById, pin0DefOf, CP_FAMILY, activePins, chartSides, physicalBands, canonicalizeState, jsonV1Text, parseJsonV1, parseNumText, fmtNum, stepNumText, CUSTOM_PKG_TYPES, epAvailable, renderSVG, renderPackagePreview, pkgOf, editorSides, editorBands, chartBands, orientOf, rotateSides, pack, unpack, encodeState, decodeState, brandGroup, brandStackedGroup, brandStackW, brandStackH, BRAND_PINOUT_EM, BRAND_ATLAS_EM, GENERIC_EXAMPLE, byPart, deriveSidePins4, EDITOR_FILES, editorSource, sideCapability, SIDE_KEYS, SIDE_DIR_KEYS, solveSideSequences, test, blocks } from "./harness.mjs";
import { fileURLToPath } from "node:url";
import { computeStamp, moduleFiles, verifyIndex } from "../scripts/stamp.mjs";
import { LEAD_COLORS, PKG_COLORS, MARKING_COLORS } from "../js/data.js";

await test("first load lands on LM358; the retired EXAMPLE fixture still renders", () => {
  // User 2026-12-22 wanted the EXAMPLE as the website default; the
  // library plan (2026-12-23) replaced it with the real LM358 part.
  const def = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  assert.equal(def.part, "EXAMPLE"); assert.equal(def.pkg, "SOP-8");
  assert.deepEqual(def.marking, ["EXAMPLE", "SOP-8"]);
  assert.deepEqual(blocks(def).filter(b => b.label).map(b => b.label),
    ["PA0", "ADC0", "TX", "PA1", "OSCI", "PA2", "OSCO", "VDD", "GND",
     "PB0", "SDA", "PWM0", "PB1", "SCL", "RX_", "PB2", "SWIO"]);
  // The retired EXAMPLE lives only as this fixture now: the editor
  // itself no longer ships an embedded example state.
  const app = editorSource();
  assert(app.includes('const lm358 = (await libraryReady).find(c => c.part === "LM358")'),
    "fresh load looks up the LM358 library entry");
  assert(app.includes("load(await fetchLibraryPart(lm358))"), "fresh load loads the LM358 part file");
  assert(app.includes('if (!landed) load(blankPart("SOP-16"))'), "fetch failure falls back to the blank");
  assert(!app.includes("GENERIC_EXAMPLE") && !app.includes("blankExample"), "embedded EXAMPLE state gone from app");
  const data = fs.readFileSync(new URL("../js/data.js", import.meta.url), "utf8");
  assert(!data.includes("GENERIC_EXAMPLE") && !data.includes("blankExample"), "embedded EXAMPLE state gone from data");
});

await test("nav, favicon, unified controls statics", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  for (const id of ["navTitle","navSpec","editBtn","panelBtn","themeBtn","query","examplesBtn"])
    assert(html.includes(`id="${id}"`), "nav control " + id);
  assert(html.includes('aria-label="Read-Only"') && html.includes('aria-label="Edit"'), "pen-slash Read-Only / pen Edit");
  assert(!html.includes("👁"), "no scary eye");
  const order = ["examplesBtn","queryBtn","themeBtn","panelBtn","editBtn"]
    .map(id => html.indexOf(`id="${id}"`));
  assert(order.every((v,i) => v >= 0 && (i === 0 || v > order[i-1])), "nav order Examples Highlight Theme ReadOnly");
  assert(html.includes('id="brandMark"'), "B2 brand mark in nav");
  assert(html.includes('rel="icon" href="images/favicon.svg"'), "favicon svg link");
  assert(html.includes('rel="apple-touch-icon" href="images/touch-icon.png"'), "apple touch icon");
  const fav = fs.readFileSync(new URL("../images/favicon.svg", import.meta.url), "utf8");
  assert(fav.includes("<circle") && !fav.includes('width="64" height="64" rx'), "favicon round O chip, no square bg");
  assert(!html.includes('data-show="brand"') && !html.includes("Chart Brand"),
    "no Chart Brand option: brand is IP, always on");
  assert(html.includes("Block Dimension") && html.includes("Package Width") &&
    !html.includes("Package Size") && !html.includes("<h3>Block Size</h3>"),
    "Package Width / Block Dimension names");
  assert(html.includes('id="openJson"') && html.includes('id="openJsonFile"') &&
    html.indexOf('id="newBtn"') < html.indexOf('id="openJson"') &&
    html.indexOf('id="openJson"') < html.indexOf('id="examplesBtn"') &&
    html.includes(">Import</button>"),
    "Import (Open JSON) in nav, between + New and Library");
  const sp = [...html.matchAll(/<input class="sp[^"]*"[^>]*>/g)].map(m => m[0]);
  assert(sp.length >= 7 && sp.every(t => t.includes('type="number"')) &&
    sp.filter(t => t.includes('step="5"')).length >= 6 &&
    sp.some(t => t.includes('data-sp="subtitleGap"') && t.includes('step="5"')),
    "Layout spacing inputs number fields (all gaps step 5)");
  // unified controls v9: stacked +/- hover, 24px line zones, 32px height
  const js = editorSource();
  assert(css.includes("--ctlH:32px") && css.includes("--ctlZone:24px") &&
    css.includes(".numCtl:hover .arrows,.numCtl:focus-within .arrows{display:flex}") &&
    css.includes(".numCtl .arrows{position:absolute;right:0;top:0;display:none"),
    "+/- overlays the unit on hover/focus, value width never changes");
  assert(css.includes(".numCtl .unit{display:grid;place-items:center;width:22px") &&
    css.includes("background-position:right 5px center,right var(--ctlZone) center"),
    "dropdown chevron + unit: same 24px line-divider zone, no background");
  assert(js.includes("makeNumCtl") && js.includes("wrapLayoutNums") &&
    css.includes(".layCtl:hover .layStack,.layCtl:focus-within .layStack{width:16px"),
    "Layout numbers: stacked +/- inside field on hover, idle 42x22");
  assert(css.includes(".footSeg{grid-template-columns:58px 88px") &&
    css.includes(".fontSeg{grid-template-columns:minmax(0,1fr) 58px 56px") &&
    css.includes("border:none;cursor:pointer}") &&
    css.includes(".tog .sw{width:28px;height:16px") &&
    js.includes("const layoutPct = 30"),
    "Package Width C + Fonts size 58, borderless slider, mini switch, Layout Package fixed 30%");
  assert(css.includes("calc(100% - 18px) 4px") && js.includes("d.baseContentW"),
    "slider track inset by thumb; max from base width, thumb reaches both ends");
  assert(!css.includes(".setChip.sel"), "no selected border on set blocks");
  assert(js.includes('storeGet("openSection")') &&
    js.includes('storeSet("openSection"'),
    "refresh keeps the opened section");
  assert(!html.includes("densityBtn") && !css.includes("comfortable"),
    "Compact only, no Comfortable mode or density button");
  assert(!html.includes("navGlyph"), "theme icon is fixed-size SVG, not a text glyph");
  for (const f of ["images/favicon.svg","images/favicon-32.png","images/touch-icon.png"])
    assert(fs.existsSync(new URL("../" + f, import.meta.url)), f + " exists");
});

await test("unified section headers statics: collapsed summary, expanded controls, info popup", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const js = editorSource();
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const summaries = [...html.matchAll(/<summary>(.*?)<\/summary>/g)].map(m => m[1]);
  assert.equal(summaries.length, 7, "seven section headers");
  for (const sum of summaries) {
    assert(sum.includes('class="stepNum"') &&
      (sum.includes("hdrOpts") || sum.includes("hdrSummary")) &&
      sum.includes('class="btn btn--sm infoBtn"') && sum.includes('class="chev"'),
      "header = number + title + summary/controls + info + chevron: " + sum);
  }
  // real controls moved into the Pins / Share title bars, not copied
  for (const id of ["pinSortBtn","noRemapView","epToggle","undoBtn","redoBtn","copyLink","addSetBtn",
                    "hdrPartChip","hdrPkgChip","hdrSetsChip","hdrPinsChip","hdrThemeChip","infoPop"])
    assert.equal(html.split(`id="${id}"`).length - 1, 1, id + " exactly once");
  assert(summaries[4].includes('id="pinSortBtn"') && summaries[4].includes('id="noRemapView"') &&
    summaries[4].includes('id="epToggle"') &&
    summaries[4].indexOf('id="pinSortBtn"') < summaries[4].indexOf('id="noRemapView"'),
    "Pins options in title bar, sort toggle first in the cluster");
  assert(!summaries[4].includes('id="undoBtn"') && !summaries[4].includes('id="redoBtn"') &&
    html.indexOf('id="undoBtn"') > html.indexOf('id="query"') &&
    html.indexOf('id="undoBtn"') < html.indexOf('id="themeBtn"') &&
    html.indexOf('id="undoBtn"') < html.indexOf('id="redoBtn"'),
    "undo/redo moved out of the Pins header into the top bar (audit C3)");
  assert(!summaries[6].includes('id="copyLink"') &&
    summaries[6].includes("Link · SVG · PNG · JSON"),
    "Copy Editor Link inside Share, collapsed summary chip");
  assert(html.indexOf('id="copyLink"') < html.indexOf('id="dlSvg"') &&
    html.indexOf('id="dlSvg"') < html.indexOf('id="copyReadOnly"') &&
    html.indexOf('id="copyReadOnly"') < html.indexOf('id="dlPng"') &&
    html.indexOf('id="dlPng"') < html.indexOf('id="prepareSubmission"') &&
    html.indexOf('id="prepareSubmission"') < html.indexOf('id="dlJson"') &&
    html.indexOf('id="openJson"') < html.indexOf('id="copyLink"') &&
    !html.includes('id="copyMd"') && !html.includes("Copy Markdown"),
    "Share grid: left column links + submission, right column downloads; Open JSON left for nav Import");
  assert(summaries[3].includes('id="addSetBtn"') &&
    summaries[3].includes('aria-label="Add Set"><svg') &&
    summaries[3].includes('d="M12 5v14M5 12h14"'),
    "Add Set plain circle, SVG plus geometrically centred");
  assert(css.includes("details.step summary .stepNum{width:24px;height:24px") &&
    css.includes(".infoBtn{width:24px;height:24px") &&
    css.includes("height:24px;display:inline-flex") &&
    css.includes(".hdrCircle{width:24px;height:24px"),
    "section row one height: number/chip/buttons/info all 24px");
  assert(html.includes('id="copyNavBtn"') && html.includes('id="downloadBtn"') &&
    js.includes('mk("dlSvgNav", "Download SVG", downloadSvg)') &&
    js.includes('mk("dlPngNav", "Download PNG", downloadPng)') &&
    css.includes("body.readOnly .navRight>#copyNavBtn"),
    "read-only copy-link icon + download SVG/PNG select");
  assert(!html.includes("pinToolbar") && !html.includes("Click a set to edit it") &&
    !html.includes("Coming later: upload a package image") &&
    !html.includes("The link encodes the whole pinout"),
    "inline help lines removed, refined behind info popup");
  assert(css.includes("details.step[open] .hdrOpts,details.step:not([open]) .hdrSummary") &&
    css.includes(".hdrOpts,.hdrSummary{margin-left:auto;display:none") &&
    !css.includes("hdrAlways"),
    "collapsed = summary, expanded = controls (Share included)");
  assert(css.includes("details.step summary .stepTitle{flex:none;margin-right:auto") &&
    !css.includes("summary:not(:has(.hdrOpts))"),
    "info icon anchored right by the title's auto margin in every state (Package's hidden Auto wrap included), no :has fallback");
  assert(summaries[0].includes("hdrSummary") && !summaries[0].includes("hdrOpts") &&
    summaries[3].includes("hdrSummary") && summaries[3].includes("hdrOpts") &&
    summaries[5].includes("hdrSummary") && !summaries[5].includes("hdrOpts"),
    "Part/Share summary-only, Pins summary+controls");
  assert(!js.includes('className = "setChip addSet"'),
    "inner dashed + set dropped (header + Add Set only)");
  assert(css.includes("#infoPop{position:fixed"), "info help is a floating popup, not inline");
  assert(css.includes(".libBrowse button{text-align:left;background:transparent;color:var(--ink)") &&
    css.includes(".rowTools button{width:28px;height:28px;min-width:28px;padding:0;border:none;background:transparent;color:var(--ink)"),
    "transparent-background buttons use ink, not white btnInk (invisible text)");
  assert(html.includes('id="tip"') && css.includes("#tip{position:fixed") &&
    js.includes("data-tip") && js.includes("innerWidth - w - 8"),
    "custom tooltip clamped inside viewport, native title does not clip");
  assert(!html.includes(' title="') &&
    js.split(".title =").length - 1 === 2 && js.includes("document.title =") &&
    js.includes("b.title = label;"),
    "native title killed everywhere except document.title and the Library mode switch (plan requires title on each)");
  assert(js.includes("setTimeout(() => show(el,") && js.includes("), 400)") &&
    js.includes("truncatedText") && js.includes("label.scrollWidth > label.clientWidth"),
    "custom tips: 400ms delay, truncated labels show full text only when clipped");
  assert(js.includes("HELP = {") && js.includes("closeInfo") &&
    js.includes('opts.addEventListener("click", e => e.stopPropagation())'),
    "info popup logic + header click isolation");
});

await test("header chips: Package = Type · Kind · Package from the selects; Image = the image name", () => {
  const js = editorSource();
  // Package chip: ONE composition in render() reading the three
  // selects' displayed text — no state.pkg / pin-count derivation.
  assert(js.includes('[selText("pkgType"), selText("hdrKindSel"), pkgText]') &&
    js.includes('.filter(Boolean).join(" · ")') &&
    js.includes('replace(/\\s*\\(\\d+ pins?\\)$/, "")'),
    "pkg chip composed from pkgType/hdrKindSel/pkg select texts, empty segments dropped");
  assert(!js.includes("hdrPkgChip\").textContent = `${state.pkg}"),
    "old pkg chip derivation (state.pkg + pin count) is gone");
  // Image Overlay chip: the loaded image's stored name, "No Image"
  // when there is none — same name source as the #imgName field.
  assert(js.includes(': im.name || (state.pkgCustom?.type === "IMG" ? "Image Area" : "Overlay")'),
    "img chip shows state.image.name when an image is loaded");
});

await test("unified block interaction statics: strips, Mickey ears, drag threshold", () => {
  const js = editorSource();
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  assert(js.includes("attachBlockInteraction"), "one interaction helper for pin + set blocks");
  assert(js.includes("Math.hypot(e.clientX - press.x, e.clientY - press.y) < 4"),
    "drag threshold 4px: press anywhere + move = move, release in place = click zone");
  assert(!js.includes("dupBtn") && !js.includes("chip.draggable"),
    "old corner buttons / native HTML5 drag removed");
  assert(css.includes(".stripBlock .blkZone{top:0;width:18px;height:100%"),
    "80x22 blocks: 18px overlay strips");
  assert(css.includes(".badgeEars .blkZone{top:-8px;width:16px;height:16px;border-radius:50%"),
    "badge: 16px Mickey ears straddling top corners");
  assert(!/\.blkZone\{[^}]*transition/.test(css), "overlay instant, no animation");
  assert(js.includes("makeDropPlaceholder") && js.includes("movePlaceholder") &&
    js.includes("state.sets = newOrder.map"),
    "one live placeholder sortable for sets, pin blocks and badges");
  assert(css.includes(".dropPlaceholder{width:80px") &&
    css.includes(".dropPlaceholder.badgePh{width:26px"),
    "drop placeholder is exactly the dragged slot (80x22 / badge 26x26)");
  assert(js.includes('chip.classList.add("dragHidden")') &&
    js.includes('b.classList.add("dragHidden")') &&
    !js.includes("document.elementFromPoint"),
    "source hides during drag (ghost only, no duplicate); insertion never from elementFromPoint");
  assert(css.includes(".dropPlaceholder.covered{border-color:transparent") &&
    js.includes('ph.classList.toggle("covered"'),
    "placeholder outline hides when ghost covers its slot (no dashed peek behind chip)");
  assert(js.includes("lostpointercapture") && js.includes('addEventListener("blur", press.onBlur)') &&
    js.includes("if (!ph) { buildSets(); return; }"),
    "drag cleanup on blur/capture-loss/missing placeholder: no stranded ghost or hidden chip");
  assert(!js.includes("center click edit") && !js.includes("left ear duplicate") &&
    !js.includes("rowEl.title") && !js.includes("chip.title") &&
    !js.includes("card.title") && !js.includes("Empty badge slot — click"),
    "no block/set/badge/row/cursor tooltips (overlapping, distracting)");
  assert(js.includes("press.gx = e.clientX - press.dx + press.w / 2") &&
    js.includes("dragOver?.(press.gx, press.gy"),
    "insertion follows ghost centre, not pointer (grab-edge drags land)");
  assert(js.includes("ph._dragSource") && js.includes("ph._grid") &&
    js.includes("const half = q.w / 2 + 2") &&
    js.includes("panel.scrollTop -= 14") && js.includes("- 96"),
    "drag native math: pre-drag slot grid, half-pitch threshold, auto-scroll, wider bounds");
  assert(js.includes("Click empty row for cursor") &&
    js.includes("drag to reorder legend"),
    "block guidance lives in the section info-icon help only");
});

await test("Caret ArrowUp/Down walks display order (Pin 0 first)", () => {
  const app = editorSource();
  assert(app.includes("function displayPins()"), "displayPins helper exists");
  assert(app.includes("orderedItems.push({ pin, key: \"0\" })") &&
    app.includes("pinGroups()"),
    "buildPins renders Pin 0 first, then side groups");
  assert(app.includes("const flat = displayPins().flatMap"),
    "caret ArrowUp/Down flat list is display order, not state order");
  assert(!app.includes("const flat = state.pins.flatMap"),
    "caret must not walk state.pins (Pin 0 last: Down stuck, Up jumps to last pin)");
  assert(app.includes("if (caret) return;"),
    "pinBuilder focus-jump yields ArrowUp/Down to the caret handler");
});

await test("Pin 0 row carries a greyed-out grip for column alignment", () => {
  const app = editorSource();
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  assert(app.includes('grip0.className = "pinGrip pinGripOff"'),
    "Pin 0 row renders the same grip element, disabled variant");
  assert(css.includes(".pinGripOff{cursor:default;opacity:.35}"),
    "Pin 0 grip is greyed out in CSS");
});

await test("bundle: always all sets, popup chips, multi-select, sticky, outside commit", () => {
  const js = editorSource();
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  assert(js.includes("always show all function sets") &&
    !js.includes("if (!used.has(set.name) && i !== selectedSet) return;"), "all sets shown");
  assert(js.includes('item.className = "popSetItem"') &&
    js.includes('chip.className = "setChip"') &&
    css.includes(".blockPopup .popSetMenu{width:118px"),
    "dropdown items are real setChip blocks (plain list since the final popup bundle)");
  assert(js.includes("Add ${chosen.size} Set") && js.includes("libAdded") &&
    !js.includes("if (have.has(s.name)) continue;"), "multi-select, added dimmed not filtered");
  assert(js.includes("lastUsedSet = cat") && js.includes('"ArrowDown"') &&
    !js.includes('e.key === "Tab" && type !== "comment"'), "sticky last-used, up/down switch, Tab freed");
  assert(js.includes("_outsideCommit") && js.includes("Keep typed text"), "outside click commits text");
});

await test("bundle: sorted colors, hex in row labels top, Enter closes popup", () => {
  const js = editorSource();
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  assert(js.includes("neutrals first (white -> grey -> black), then hue") &&
    js.includes('"#78909c"'), "palette sorted, Default bg included");
  assert(js.includes("parseHex") && js.includes("colorTopLabel") &&
    js.includes("hexInput") && css.includes(".colorTopLabel"),
    "hex field in row, label on top");
  assert(js.includes('if (e.key === "Enter") { e.preventDefault(); commit(false); }'),
    "Enter commits and closes, no next popup");
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert(!html.includes('id="browseLibrary"') && html.includes('>Library <svg') && !html.includes('href="catalogue/"'),
    "Library opens from the nav only; no Share-step Browse Library button, no catalogue/ 404 link");
  assert(js.includes("LIB_CAT_LABELS") && js.includes("libOpen") &&
    js.includes('storeGet("libGroupBy")') && js.includes("Multi-vendor"),
    "Library panel: collapsible two-view tree, persisted grouping, Multi-vendor rule");
  assert(js.includes("External URLs always open in a new tab") &&
    js.includes('a.target = "_blank"'), "external URLs new tab");
});

await test("bundle: pin gaps, legacy pin numbers dropped, precise image, link copy, popup fixes", async () => {
  const js = editorSource();
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const base = canonicalizeState({
    part: "GAPTEST", pkg: "SOP-8",
    sets: structuredClone(DEFAULT_SETS.filter(s =>
      ["GPIO", "Power", "Ground", "Default"].includes(s.name))),
    pins: [
      { n: 1, rows: [[{ label: "PA0", cat: "GPIO" }]] },
      { n: 2, rows: [[{ label: "PA1", cat: "GPIO" }]], gap: { rows: 1, pt: 10 }, num: "A5" },
      { n: 3, rows: [[{ label: "VDD", cat: "Power" }]] },
      { n: 4, rows: [[{ label: "GND", cat: "Ground" }]], num: "" },
      { n: 5, rows: [[]] }, { n: 6, rows: [[]] },
      { n: 7, rows: [[]] }, { n: 8, rows: [[]] },
    ],
    image: { data: "data:image/webp;base64,AAAA", fit: "custom",
      anchors: { 1: [0.04, 0.1, "L"], 2: [0.04, 0.3, "L"] }, ptX: 5, ptY: -12 },
  });
  // canonical: the fixture's legacy "num" values ("A5" on pin 2,
  // "" on pin 4) are DROPPED — pin-number customization was
  // removed (2026-12-24), every pin prints its true number.
  // RE-PINNED (Function 7 P7): the pin's legacy gap is dropped
  // too — the carriers are deleted with the V1 reset; spacing
  // lives in definition sequences only.
  assert.equal(base.pins[1].gap, undefined, "legacy pin gap dropped (P7)");
  assert(!("num" in base.pins[1]) && !("num" in base.pins[3]),
    "legacy num dropped by canonicalize, custom text and blank alike");
  assert.equal(base.image.ptX, 5); assert.equal(base.image.ptY, -12);
  assert.equal(base.image.link, null);
  assert(!("anchors" in base.image) && !("showNumbers" in base.image) && !("leaders" in base.image),
    "vestigial image fields in the input are dropped by canonicalize (audit #12)");
  // A malformed legacy num is ignored, not an error (accept-and-drop).
  assert(!("num" in canonicalizeState({ ...base, pins: base.pins.map((p, i) =>
    i === 0 ? { ...p, num: "TOOLONG" } : p) }).pins[0]),
    "oversized legacy num dropped, no error");
  // A malformed legacy gap is ignored like the num (P7).
  assert.equal(canonicalizeState({ ...base, pins: base.pins.map((p, i) =>
    i === 0 ? { ...p, gap: { rows: -1 } } : p) }).pins[0].gap, undefined,
    "malformed legacy gap dropped, no error");
  // JSON round-trip keeps the link; the writer never emits num
  // (nor the dropped gap, P7).
  const withLink = { ...base, image: { ...base.image, link: "data:image/webp;base64,BBBB" } };
  assert(!jsonV1Text(withLink).includes('"num"'), "writer output carries no num");
  const back = parseJsonV1(jsonV1Text(withLink));
  assert.equal(back.pins[1].gap, undefined, "JSON round-trip: no gap (P7)");
  assert(!("num" in back.pins[1]), "JSON round-trip: no num");
  assert.equal(back.image.link, "data:image/webp;base64,BBBB");
  assert.equal(back.image.data, base.image.data, "link copy never replaces full image in JSON");
  // codec round-trip: slot 15 carries the image pt offsets +
  // link copy as data; the gap has no slot any more (P7).
  const dec = await decodeState(await encodeState(withLink));
  assert.equal(dec.pins[1].gap, undefined, "codec round-trip: no gap (P7)");
  assert(!("num" in dec.pins[1]), "codec round-trip: no num");
  assert.equal(dec.image.ptX, 5); assert.equal(dec.image.ptY, -12);
  assert.equal(dec.image.data, "data:image/webp;base64,BBBB", "link copy restores the image");
  const decNoLink = await decodeState(await encodeState(base));
  assert.equal(decNoLink.image.data, "", "no copy in link -> no image data");
  assert.equal(decNoLink.image.ptY, -12, "pt offsets travel without a copy");
  // render: a stored gap moves NOTHING (P7) — the render with
  // the legacy gap input is the gapless render, lead for lead.
  const leadOf = svg => Object.fromEntries(
    (svg.match(/data-lead-y="([^"]*)"/)?.[1] || "").split(",")
      .filter(Boolean).map(s => s.split(":").map(Number)).map(([n, y]) => [n, y]));
  const noGap = canonicalizeState({ ...base, image: null, keepRatio: false,
    pins: base.pins.map(p => ({ n: p.n, rows: p.rows })) });
  const y0 = leadOf(renderSVG(noGap)), y1 = leadOf(renderSVG({ ...noGap, image: null,
    pins: noGap.pins.map(p => p.n === 2 ? { ...p, gap: { rows: 1, mm: 10 / (84 / 1.27) } } : p) }));
  assert.deepEqual(y1, y0, "a stored pin gap shifts no lead (P7)");
  // render: true numbers in stubs — the pin whose legacy num was
  // "A5" prints 2, the one whose legacy num was "" prints 4
  const svgNum = renderSVG(base);
  assert(!svgNum.includes("A5"), "legacy custom num not rendered");
  assert(svgNum.includes(">2</text>"), "pin 2 prints its true number");
  assert(svgNum.includes(">4</text>"), "formerly unnumbered pin 4 prints its true number");
  // render: pt offsets move the drawn image exactly
  const imgXY = svg => { const m = svg.match(/<image[^>]*? x="([\d.-]+)" y="([\d.-]+)"/); return [+m[1], +m[2]]; };
  const [ax, ay] = imgXY(renderSVG(base));
  const [bx, by] = imgXY(renderSVG({ ...base, image: { ...base.image, ptX: 0, ptY: 0 } }));
  assert.equal(ax - bx, 5);
  // Move uses MATH coordinates (2026-12-23): ptY -12 = 12 pt DOWN
  // on paper, so the SVG y grows by 12 (render converts y-up).
  assert.equal(ay - by, 12, "ptY is math (+Y up): -12 moves the image down 12");
  // statics: editor + popup fixes
  assert(js.includes("pinNumVal") && !js.includes("pinNumInput") &&
    !js.includes("Duplicate pin number(s)") && !js.includes("dispOf"),
    "number cell is a static true-number value; custom input + duplicate flag removed");
  assert(js.includes("offsetCard") && !js.includes("gapHover") && js.includes("pinSideHdr")
    && js.includes("pinGroups()") && js.includes("commitRowDrag"), "offset rows + grouped pins editor; hover Offset action removed (popup type instead)");
  assert(css.includes("height:24px;line-height:1;padding:0 12px 0 8px;display:flex;align-items:center"),
    "side group headers: one fixed 24px flex box — Left/Right exactly the same height (B29: right padding 12px puts the header add buttons on the pin rows' action columns)");
  assert(js.includes("imgScalePct") && !js.includes("alignImageToRows") &&
    !js.includes("syncAlignReadout") && !js.includes("data-anchor"),
    "precise image controls; anchors/readout removed");
  assert(html.includes('id="imgLinkSize"') && js.includes("LINK_LIMIT = 16000") &&
    js.includes("Image too large for a share link") && js.includes("This link contains NO image"),
    "share-link image rule + clear warnings");
  assert(!js.includes("popDelNote") && js.includes("popDelRight"),
    "set popup: no verbose in-use text, Delete beside Done");
  assert(css.includes(".blockPopup .popSetWrap{flex:none;width:118px"),
    "set dropdown fixed width (flex:none — a basis in the column field set its height)");
  assert(js.includes("popSample") && css.includes(".popSample.tNewline{width:22px;height:22px") &&
    css.includes(".popType.on .popHl{background:var(--card)") &&
    css.includes("box-shadow:0 1px 4px rgba(20,30,45,.25)"),
    "type row even highlight via popHl, newline sample square 22x22 (single rule)");
  assert(js.includes("colorFamily") && js.includes("groupedColors") &&
    js.includes('"Yellow-Greens"') && js.includes('"#f48fb1"') &&
    js.includes("The whole control opens the palette"),
    "palette grouped by hue families + expansion, whole control opens it");
  assert(!js.includes("colorGroupLbl") &&
    css.includes("grid-template-columns:repeat(7,24px)") &&
    js.includes("just colors"),
    "palette: flat 7-wide grid, first row the 7 neutrals, no label rows");
  assert(css.includes(".blockPopup.setPopup{width:288px") &&
    css.includes(".popSetBtn .ddHandle{border-left-color:var(--line)}") &&
    !css.includes(".colorCaret{width:22px"),
    "set popup 288px, unified handle, dead rule gone");
});

await test("bundle: final func popup — plain dropdown, live demo, even highlight", () => {
  const js = editorSource();
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  assert(js.includes('item.className = "popSetItem"') &&
    js.includes("Plain dropdown shell") &&
    !js.includes("setBtn.style.background"),
    "set dropdown is a plain shell; menu items are the real set blocks");
  assert(js.includes('samples.function.innerHTML = markupToHtml(txt || "FUNC")') &&
    js.includes('samples.badge.textContent = bTxt.slice(0, 2).toUpperCase()') &&
    js.includes('samples.comment.innerHTML = markupToHtml(txt || "Comment")') &&
    js.includes("2px dashed ${s.bg}"),
    "samples are a live demo of text + set (+ remap outline); B42: formatted markup previews, badge keeps its plain shaping");
  assert(!js.includes("input.style.background = s.bg") &&
    js.includes('input.className = "plainInput"'),
    "text input stays plain, never painted with set colours");
  assert(js.includes('e.key === "Tab"') && js.includes("Hidden-gem keyboard"),
    "Tab/Shift+Tab cycles type, no hint text");
  assert(css.includes(".popHl{display:flex") && css.includes("padding:4px") &&
    css.includes(".popType.on .popHl{background:var(--card)") &&
    css.includes("0 0 0 1px rgba(20,30,45,.06)"),
    "even highlight: uniform 4px box, card-white + soft shadow");
  assert(css.includes(".popSample.tNewline{width:22px;height:22px") &&
    css.includes(".popSample.tSpacer{width:80px;height:22px") &&
    css.includes(".blockPopup .popSetWrap{flex:none;width:118px"),
    "newline square at function height, function spacer 80 wide (function size), dropdown fixed 118px");
  assert(css.includes(".blockPopup.setPopup{width:288px") &&
    css.includes(".popDone{background:var(--btn)"),
    "set popup shares the language: plain input class + primary Done");
});

await test("bundle: B31 — the block popup has NO Offset type (pins only; row 2 inserts on click)", () => {
  const js = editorSource();
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // two type rows (prototype block-popup-2row v3): row 1 content
  // types, row 2 no-content types; the hidden-gem Tab cycle
  // follows the rows and only ever selects. B31 (Mingjie
  // 2026-12-26): the Offset type is REMOVED from the popup —
  // it duplicated the header-button / in-place model.
  assert(js.includes('const ROW1 = ["badge", "function", "comment", "newline"]') &&
    js.includes('const ROW2 = ["badgeSpacer", "spacer"]'),
    "type rows: row 1 badge/function/comment/newline, row 2 badgeSpacer/spacer — no offset");
  assert(js.includes('"badge", "function", "comment", "newline", "badgeSpacer", "spacer"') &&
    !js.includes('order.push("offset")'),
    "Tab cycle follows the rows and never lands on an offset type");
  assert(css.includes(".popTypeRow{display:grid") &&
    css.includes("grid-template-columns:34px 88px 88px 30px"),
    "both rows share one column grid (sample + 4px highlight each side)");
  // row 2 click inserts at once and closes; row 1 selects for Done
  assert(js.includes("if (ROW2.includes(t)) { commit(false); return; }"),
    "row 2 click commits immediately (insert + close)");
  // the popup's whole offset path is gone: no type sample, no
  // settings row, no following-pin target, no sequence write,
  // no outside-commit special case — and the helpers that only
  // served it (leadingSeqEl / writeSeqSpace) are deleted too
  assert(!js.includes("popOffsetRow") && !js.includes('"tOffset"') &&
    !js.includes("popTypeOff") && !js.includes('type === "offset"') &&
    !js.includes("nextPin") && !js.includes("const writeSeqSpace") &&
    !js.includes("const leadingSeqEl") && !js.includes("gapMini"),
    "popup offset type, settings row, target and write path all deleted");
  assert(!css.includes(".popSample.tOffset") && !css.includes(".popOffsetRow") &&
    !css.includes(".popTypeOff") && css.includes(".offsetPairSeg{flex:1 1 auto;min-width:0"),
    "popup offset CSS deleted; the in-place card's pair control (B27) is the offset control");
  // offsets still enter and edit where B9/B10 put them: the
  // side header's Offset button, Shift+Enter, the in-place card
  assert(js.includes("addOffsetToSide(item.key)") &&
    js.includes("addOffsetBelow(pin.n)") &&
    js.includes("const insertSeqOffset = (grp, atPin = null) => {"),
    "offset insertion lives in the header button + Shift+Enter; editing in place");
  // one entry point: the hover Offset action is gone from source + CSS
  assert(!js.includes("gapHover") && !css.includes(".gapHover"),
    "hover Offset action removed from app.js and style.css");
  // popup width lives in ONE rule (the base shell)
  assert(css.includes("z-index:50;width:330px") &&
    !css.includes(".blockPopup{width:430px") && !css.includes(".blockPopup{width:320px"),
    "block popup width, single width rule in the base shell");
});

await test("bundle: unified popups — one shell, labels everywhere, one selection", () => {
  const js = editorSource();
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // one shell: padding 12 / radius 12 in the base rule only
  assert(css.includes("border-radius:12px;box-shadow:0 12px 40px var(--shadow);padding:12px"),
    "one popup shell (padding 12, radius 12)");
  // a label on EVERY field, in all three popups
  assert(js.includes('mkField("Preview", preview)') && js.includes('mkField("Set Name", input)') &&
    js.includes('mkField("Predefined Sets", grid)') &&
    js.includes('mkField("Define a Custom Set", customRow)') &&
    js.includes('typeLbl.textContent = "Type"') &&
    js.includes('setLbl.textContent = "Function Set"') && js.includes('textLbl.textContent = "Text"'),
    "labels on every field (Set / Library / Block popups)");
  // library: chips in even-highlight boxes on the grey track; the
  // chosen state is the raised white box — no ink ring anywhere
  assert(js.includes('b.className = "libCell"') && js.includes("pop.classList.add(\"libPopup\")") &&
    css.includes(".libCell.libChosen .popHl{background:var(--card)") &&
    !css.includes(".libGrid .setChip.libChosen"),
    "library selection = even highlight box, ink ring gone");
  assert(css.includes(".libCell.libAdded .setChip{opacity:.45") &&
    css.includes(".libCell.libAdded .setChip::after"),
    "already-added = chip at 45% + corner check (already yours)");
  // custom set name is a plain input with a preview chip, never painted
  assert(js.includes('input.className = "plainInput"') && !js.includes("customSetInput") &&
    js.includes("popCustomRow") && !js.includes("…or define a custom set") &&
    !js.includes("Add predefined sets, or create a custom one:"),
    "custom set: plain input + preview chip, no painted field, no '…or' line");
  // the preview chip must actually be VISIBLE: the row's input rule
  // outranks .blockPopup .plainInput (flex:none;width:100%), else the
  // chip is pushed outside the popup (the lost-preview bug)
  assert(css.includes(".blockPopup .popCustomRow .plainInput{flex:1 1 auto") &&
    js.includes('chipPrev.querySelector(".chipLabel")'),
    "custom set preview chip visible in the popup, label text paints live");
  // dropdown items carry the same highlight box; selected = track + white box
  assert(css.includes(".popSetItem.on .popHl{background:var(--card)") &&
    !css.includes(".popSetItem.on{background:#e3ecfa"),
    "set dropdown selected item uses the even highlight, not the blue fill");
  // single newline size rule (the 26px twin is gone)
  assert(css.split(".popSample.tNewline{").length - 1 === 1 &&
    css.includes(".popSample.tNewline{width:22px;height:22px"),
    "exactly one .popSample.tNewline rule, 22x22");
});

await test("bundle: unified dropdown handle — one spec in all popups", () => {
  const js = editorSource();
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // one chevron source (audit #15): the shape is defined exactly
  // once, as #ddChevPath in index.html; DD_SVG and all nine static
  // .ddSvg instances draw it via <use>. DD_SVG keeps stroke
  // currentColor (the handle paints it var(--muted)); the path data
  // itself appears nowhere in js and only at the definition in html
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert(js.includes('stroke="currentColor"') && js.includes('<use href="#ddChevPath"/>') &&
    !js.includes('d="M5 9l7 7 7-7"') && !js.includes('stroke="#7a8a99"') &&
    html.includes('<path id="ddChevPath" d="M5 9l7 7 7-7"/>') &&
    html.split('d="M5 9l7 7 7-7"').length - 1 === 1 &&
    html.split('<use href="#ddChevPath"/>').length - 1 === 9 &&
    js.split('<use href="#ddChevPath"/>').length - 1 === 1,
    "DD_SVG: 14x14 chevron via the one #ddChevPath definition, stroke currentColor");
  // one handle: 24px zone (--ctlZone), full height (stretch),
  // 1px var(--line) divider, muted chevron
  assert(css.includes("--ctlZone:24px") &&
    css.includes(".ddHandle{width:var(--ctlZone);flex:none;align-self:stretch") &&
    css.includes("border-left:1px solid var(--line);box-sizing:border-box;color:var(--muted)"),
    "handle: 24px zone, stretch height, 1px line divider, var(--muted)");
  // open state rotates the chevron 180, driven by .menuOpen on the
  // wrap — wired for BOTH the set dropdown and the colour controls
  assert(css.includes(".popSetWrap.menuOpen .ddHandle .ddSvg") &&
    css.includes(".colorWrap.menuOpen .ddHandle .ddSvg") &&
    css.includes("transform:rotate(180deg)") &&
    js.includes('setWrap.classList.toggle("menuOpen", !setMenu.hidden)') &&
    js.includes('wrap.classList.toggle("menuOpen", !menu.hidden)'),
    "chevron rotates 180 when open (set dropdown + colour controls)");
  // the handle is a zone of the control, never a chip: the global
  // button rule hands every <button> border-radius:5px, which rounded
  // the colour caret's divider ends into a floating mini-button —
  // .ddHandle resets radius + background outright.
  assert(css.includes("color:var(--muted);\n  border-radius:0;background:transparent}"),
    "handle: no own radius/background (never a floating chip)");
  // the set dropdown's label flexes (prototype .ddName{flex:1}) so
  // the handle zone sits flush at the control's right edge instead
  // of floating after the label text with dead space behind it.
  assert(css.includes(".popSetBtn .ddLabel{flex:1;min-width:0"),
    "set dropdown: label flexes, handle flush at the right edge");
});

await test("bundle: Image package type + built-in gaps surface in the editor", () => {
  const js = editorSource();
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const rend = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  const model = fs.readFileSync(new URL("../js/model.js", import.meta.url), "utf8");
  const data = fs.readFileSync(new URL("../js/data.js", import.meta.url), "utf8");
  // (A) Image is a package branch whose only variant is Custom
  // (taxonomy layer 2026-12-23: engineType() reports "Image" for
  // the branch; the shape/seed maps translate it to the IMG shape;
  // the IMG family entry itself lives in data.js since audit #11)
  assert(js.includes('["Image", "image"]') && js.includes('pkgBranch === "image"') &&
    js.includes('engineType()') && js.includes('Image:"IMG"') &&
    data.includes("IMG:{bodyW:12.7,bodyL:20.32,span:12.7"), "Image type plumbing (branch, variants, maps, IMG defaults)");
  assert(rend.includes('const isImg = state.pkg === "Custom" && state.pkgCustom?.type === "IMG"') &&
    rend.includes("const imgK = isImg ? (LINE_H + 16) / Math.max(state.pkgCustom.pitch") &&
    model.includes("let pkgW = isImg ? (imgOdd ? imgBodyL : imgBodyW) * imgK") &&
    rend.includes("solveBodyBase({ W, isImg, imgOdd,") &&
    rend.includes("const imgAreaH = isImg") &&
    rend.includes("imageEl(img, pkgX, pkgTop, pkgW, areaH, true)") &&
    rend.includes("rotate(${90 * ORIENT.k}") &&
    rend.includes("pkg.img") && !rend.includes("data-image-missing"),
    "IMG render: one mm scale (k = pair pitch / pitch), area = Width x k by Length x k, image inside it, leads hidden (pkg.img), no missing placeholder");
  assert(html.includes('id="imgCentreBtn"') &&
    js.includes('fit: "fit",') && js.includes("scale: 1, scaleY: 1, offsetX: 0, offsetY: 0, ptX: 0, ptY: 0"),
    "a fresh upload starts centred + fitted (Fit, identity transform); the title-bar Centre button re-centres");
  // IMG survives JSON + codec round-trips
  const imgState = canonicalizeState({ part: "Board", pkg: "Custom",
    pkgCustom: { pins: 4, bodyW: 53.4, bodyL: 68.6, span: 53.4, pitch: 2.54,
      lead: 0.64, type: "IMG" },
    pins: [1,2,3,4].map(n => ({ n, rows: [[]] })), sets: [] });
  assert.equal(imgState.pkgCustom.type, "IMG", "IMG is a valid custom type");
  assert.deepEqual(unpack(pack(imgState)).pkgCustom, imgState.pkgCustom,
    "IMG pkgCustom codec round-trip");
  // one mm scale, measured on the small IMG state: k = pair pitch
  // (84 pt at the default block height) / 2.54 mm; the area rect is
  // Width x k by Length x k and TRANSPARENT by default (no explicit
  // package colour — the photo is the body); an explicit colour wins.
  { const k = 84 / 2.54;
    const svg = renderSVG(imgState);
    const area = [...svg.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)" fill="([^"]*)"/g)]
      .map(r => r.slice(1).map((v, i) => i < 4 ? +v : v))
      .find(r => Math.abs(r[2] - 53.4 * k) < 0.01);
    assert(area, "IMG area rect present at Width x k");
    assert(Math.abs(area[3] - 68.6 * k) < 0.01, "IMG area height = Length x k (same k as the rows)");
    assert.equal(area[4], "none", "IMG body transparent by default");
    const vbH = +svg.match(/viewBox="[\d.-]+ [\d.-]+ [\d.-]+ ([\d.-]+)"/)[1];
    assert(area[1] + area[3] < vbH, "chart height includes the whole area (footer below the board)");
    const black = canonicalizeState({ ...imgState, style: { pkgColor: "Black" } });
    assert(renderSVG(black).includes('fill="#111111"'), "explicit package colour fills the IMG body");
    const tp = canonicalizeState({ ...imgState, style: { pkgColor: "Transparent" } });
    assert(renderSVG(tp).includes('fill="none"'), "Transparent is a pickable package colour");
  }
  // Arduino example on the mm image area: Mingjie's instruction
  // (2026-12-23) — do NOT crop the photo; keep the USB port. The
  // photo is his UNCROPPED frame (530 x 757, USB/power overhang at
  // the top included), so the package dims are the FRAME at socket
  // scale, measured in the accuracy audit: 52.2 x 74.6 mm (not the
  // board's 68 x 53, not his hand-entered 53 x 75.7). Fit
  // (height-driven) with an identity transform — no Custom solve.
  // Gaps least-squares fitted over all 32 socket centres measured
  // in the uncropped photo (dark-core centroids, 2026-12-23):
  // RMS 1.8 / max 3.8 units, no systematic drift.
  const ard = byPart("Arduino Uno");
  assert.equal(ard.pkgCustom.type, "IMG");
  assert.deepEqual([ard.pkgCustom.bodyW, ard.pkgCustom.bodyL], [52.2, 74.6],
    "arduino frame size at socket scale = 52.2 x 74.6 mm (USB kept, uncropped)");
  assert.equal(ard.image.fit, "fit");
  assert.deepEqual([ard.image.scale, ard.image.ptX, ard.image.ptY], [1, 0, 0],
    "arduino needs no transform under height-driven Fit");
  assert.deepEqual([ard.image.iw, ard.image.ih], [530, 757],
    "arduino photo uncropped (530 x 757, USB port in frame)");
  assert.equal(ard.style.pkgColor, "none", "arduino body transparent (photo is the body)");
  { // EVERY socket lands on its lead Y: fractions are the socket
    // centres measured on the uncropped photo (dark-core centroids,
    // 2026-12-23); the displayed image height is the area height
    // exactly (height-driven), so socket Y = imageY + f x imageH.
    // Residuals after the least-squares gap fit: RMS 1.8, worst
    // 3.8 units (plus lead-Y rounding), inside the socket radius.
    const svg = renderSVG(ard);
    const leadYs = Object.fromEntries(svg.match(/data-lead-y="([^"]+)"/)[1]
      .split(",").map(e => e.split(":").map(Number)).map(([n, y]) => [n, y]));
    const m = svg.match(/<image data-ic-image="replace"[^>]* x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)"/);
    const [ex, ey, ew, eh] = m.slice(1).map(Number);
    assert(Math.abs(eh - 74.6 * 84 / 2.54) < 0.06, "displayed image height = Length x k exactly");
    assert(Math.abs(ew - eh * 530 / 757) < 0.6, "displayed image width follows the photo aspect");
    const fy = { 1: 0.46650, 2: 0.49905, 3: 0.53413, 4: 0.56885,
      5: 0.60232, 6: 0.63600, 7: 0.67063, 8: 0.70450,
      9: 0.77291, 10: 0.80576, 11: 0.84062, 12: 0.87618, 13: 0.91063, 14: 0.94416,
      15: 0.34305, 16: 0.37820, 17: 0.41161, 18: 0.44394, 19: 0.47864,
      20: 0.51382, 21: 0.54708, 22: 0.58197, 23: 0.61547, 24: 0.64925,
      25: 0.70350, 26: 0.73910, 27: 0.77229, 28: 0.80727, 29: 0.84202,
      30: 0.87448, 31: 0.90901, 32: 0.94446 };
    // RE-PIN (P3f, Function 7 Run 3): the residuals are
    // centred on -8, not 0. P3f removed the historic -8-unit
    // LR frame inset from the solver, so every IMG lead Y
    // rose exactly 8 units; the photo placement (C2) is
    // unchanged, so each socket residual shifts by exactly
    // -8. The fit quality around the shifted centre is the
    // audited one (RMS 1.8 / max 3.8 + lead rounding <= 5).
    for (const [n, f] of Object.entries(fy))
      assert(Math.abs(ey + f * eh - leadYs[n] + 8) <= 5,
        `arduino pin ${n} socket Y within 5 units of its lead Y (P3f -8 centre)`);
  }
  // image iw/ih survive JSON + codec (imageExt elements 5/6)
  { const st = canonicalizeState({ part: "Board2", pkg: "Custom",
      pkgCustom: { pins: 4, bodyW: 53, bodyL: 68, span: 53, pitch: 2.54,
        lead: 0.64, type: "IMG" },
      pins: [1,2,3,4].map(n => ({ n, rows: [[]] })), sets: [],
      image: { data: "data:image/webp;base64,AAAA", fit: "fit", iw: 555, ih: 717 } });
    assert.deepEqual([st.image.iw, st.image.ih], [555, 717], "iw/ih canonical");
    const back = unpack(pack({ ...st, image: { ...st.image, link: "data:image/webp;base64,BBBB" } }));
    assert.deepEqual([back.image.iw, back.image.ih], [555, 717],
      "iw/ih codec round-trip (imageExt 5/6)");
    // height-driven geometry on the synthetic state: displayed
    // height = area height; width = areaH x iw/ih, centred
    const svg = renderSVG({ ...st, image: { ...st.image, data: "data:image/webp;base64,AAAA" } });
    const m = svg.match(/<image[^>]* x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)"/);
    const [, , ew, eh] = m.slice(1).map(Number);
    assert(Math.abs(eh - 68 * 84 / 2.54) < 0.06, "synthetic IMG Fit is height-driven");
    assert(Math.abs(ew - eh * 555 / 717) < 0.6, "synthetic IMG Fit width from aspect");
  }
  // (B) REWRITTEN (Function 7 P7): the gap-totals model
  // (gapMM/effGap, gapSet overrides, per-pin suppression) is
  // DELETED. What surfaces in the editor now is the definition
  // itself: the package's built-in offset rows are pkgOffsets (derived
  // from the sequence in data.js), and spacing edits are
  // sequence offset elements (P5's seqOffCard rows).
  const sot = pkgById("SOT-23-3");
  assert.deepEqual(sot.pkgOffsets, { 2: 1, 3: 1 }, "built-in gap rows derived from the definition");
  const gs = canonicalizeState({ part: "Q", pkg: "SOT-23-3",
    pins: [{ n: 1, rows: [[]] }, { n: 2, rows: [[]] },
           { n: 3, rows: [[]], gapSet: { rows: 0, pt: 0 } }], sets: [] });
  assert.equal(gs.pins[2].gapSet, undefined, "gapSet dropped by canonicalize (P7)");
  assert.equal(unpack(pack(gs)).pins[2].gapSet, undefined,
    "gapSet has no codec slot (P7)");
  // a stored gapSet can no longer suppress the built-in: pin 3
  // keeps its solved place.
  const sotState = blankPart("SOT-23-3");
  const leadY = s => Object.fromEntries(renderSVG(s).match(/data-lead-y="([^"]+)"/)[1]
    .split(",").map(e => e.split(":").map(Number)).map(([n, y]) => [n, y]));
  const before = leadY(sotState);
  sotState.pins.find(p => p.n === 3).gapSet = { rows: 0, mm: 0 };
  const after = leadY(canonicalizeState(sotState));
  assert.deepEqual(after, before,
    "pin 3 unmoved: the built-in gap is definition data, not overridable (P7)");
  // editor: sequence offset cards are the spacing UI; the
  // totals helpers are gone.
  assert(js.includes("seqOffCard") && js.includes("seqOffsetRowEl") &&
    !js.includes("const gapTotalOf") && !js.includes("const gapSeqOf"),
    "Pins editor lists sequence offset cards; totals helpers deleted (P7)");
  // greyed beyond-count rows carry the inert grip too (Pin 0 rule)
  assert(js.includes("is beyond the package pin count"),
    "beyond-count rows render the greyed inert grip");
});

await test("bundle: Image Overlay is its own section (out of Package)", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const js = editorSource();
  const titles = [...html.matchAll(/stepNum">(\d)<\/span><span class="stepTitle">([^<]+)/g)]
    .map(m => [m[1], m[2]]);
  assert.deepEqual(titles, [["1", "Part"], ["2", "Package"], ["3", "Image Overlay"],
    ["4", "Function Sets"], ["5", "Pins"], ["6", "Display"], ["7", "Share"]],
    "numbered sections in order, Image Overlay third");
  const pkgSec = html.slice(html.indexOf('stepTitle">Package'),
    html.indexOf('stepTitle">Image Overlay'));
  assert(!pkgSec.includes("imgModeSeg") && pkgSec.includes("customPkg"),
    "Package keeps package fields only — no IC Image mode choice");
  const imgSec = html.slice(html.indexOf('stepTitle">Image Overlay'),
    html.indexOf('stepTitle">Function Sets'));
  assert(imgSec.includes('id="imageCfg"') && imgSec.includes('id="imgName"') &&
    imgSec.includes('id="imgBrowseBtn"') && imgSec.includes('id="imgRemoveBtn"') &&
    imgSec.includes('id="imgFitSeg"') && imgSec.includes('id="imgFlipXBtn"') &&
    imgSec.includes('id="imgFlipYBtn"') && imgSec.includes('id="imgCentreBtn"') &&
    imgSec.includes('id="hdrImgChip"'),
    "Overlay section: filename + Browse + x, Fit seg, title-bar Flip X/Y, summary chip");
  assert(!html.includes("imgModeSeg") && !js.includes("data-img-mode"),
    "Mode control removed — image mode is implicit (IC = overlay, Image type = area)");
  assert(js.includes('"Image Overlay": "<b>Image Overlay</b>') &&
    js.includes('syncCtl($("hdrImgChip"), { text:'),
    "help text + chip sync for the new section");
});

await test("bundle: overlay Scale/Move rows only in Custom fit; move hint removed", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const js = editorSource();
  const imgSec = html.slice(html.indexOf('stepTitle">Image Overlay'),
    html.indexOf('stepTitle">Function Sets'));
  assert(imgSec.includes('id="imgScaleRow"') && imgSec.includes('id="imgStretchRow"') &&
    imgSec.includes('id="imgMoveRow"'),
    "Scale row, Stretch Y row and Move row carry ids for mode toggling");
  assert(js.includes('syncCtl($("imgScaleRow"), { hidden: !custom })') &&
    js.includes('syncCtl($("imgStretchRow"), { hidden: !custom })') &&
    js.includes('syncCtl($("imgMoveRow"), { hidden: !custom })') &&
    js.includes('const custom = im.fit === "custom"'),
    "syncImageCfg shows Scale/Move only when fit is Custom (values stay in state)");
  assert(!imgSec.includes("No mode to pick"),
    "the long explanatory paragraph is gone from the section (help popup keeps it)");
  assert(!imgSec.includes("imgMoveHint") && !js.includes("imgMoveHint") &&
    !imgSec.includes("+X right, +Y up"),
    "the move hint is deleted outright (Mingjie: remove the comment, let user find out)");
});

await test("bundle: header fields show ONLY for Header packages", () => {
  const js = editorSource();
  // Exact repro (Mingjie): Custom Header -> DIP left the header options
  // on screen. The pkg change handler must re-sync the header section on
  // EVERY branch, not just the header one.
  assert(js.includes('rederiveSides(state);\n    syncHeaderCfg(); syncEpControls(); buildPins(); render();'),
    "pkg change handler syncs headerCfg on the non-header branch too");
  // syncCustomPkg must convert a stale pkgCustom shape before computing
  // isHdr: a leftover type "HDR" hid the standard grouped fields forever
  const sync = js.slice(js.indexOf("function syncCustomPkg()"),
    js.indexOf("function syncCustomPkg()") + 3400); // window widened 2600 -> 3400 by the a2-fix bundle: the conversion block gained the Transparent-restore lines; the ORDER asserted here is unchanged
  assert(sync.indexOf("state.pkgCustom.type !== shape") > -1 &&
    sync.indexOf("state.pkgCustom.type !== shape") < sync.indexOf("const isHdr"),
    "shape conversion runs before the isHdr decision in syncCustomPkg");
  // headerCfg visibility itself stays gated on Custom + HDR + header
  // data (the USB placeholder override went away with the branch:
  // removed 2026-12-24, USB connectors live in the Library instead)
  assert(js.includes('syncCtl($("headerCfg"), { hidden:') &&
    js.includes('!(state.pkg === "Custom" && state.pkgCustom?.type === "HDR" && h) });') &&
    !js.includes("usbActive"),
    "headerCfg gated on Custom/HDR only");
  // Image custom uses the standard grouped fields (not header fields):
  // syncCustomPkg hides customPkg only for HDR, and IMG has a CP_FAMILY
  // entry (the literal lives in data.js since audit #11 derived the
  // rest of CP_FAMILY there from the catalogue).
  const data = fs.readFileSync(new URL("../js/data.js", import.meta.url), "utf8");
  assert(data.includes("IMG:{bodyW:12.7,bodyL:20.32,span:12.7,margin:2.5,pitch:2.54,lead:0}"),
    "IMG has standard custom-package fields (Length/Width in mm, Lead/Span greyed)");
});

await test("bundle: package switch cleans up the old kind's sub-state (header belongs to HDR only)", () => {
  const js = editorSource();
  // Mingjie 2026-12-24: "Select connector, select 1-row header. Go
  // to SOIC, select custom, it's still in header mode. Always clean
  // up and reload data when changing packages." The conversion in
  // syncCustomPkg flipped pkgCustom.type HDR -> SOIC and reseeded
  // the numbers via cpDefaults, but left pkgCustom.header behind —
  // and pkgOf, the spec table and the sides correction all read a
  // surviving header as "this IS a header" (Head/Strip/Post rows,
  // header footprint, single-sided "Right only"). The cleanup sits
  // in syncCustomPkg — the one sync every package-change path
  // passes through — after the conversion, before the isHdr call.
  const sync = js.slice(js.indexOf("function syncCustomPkg()"),
    js.indexOf("function syncCustomPkg()") + 3400);
  const cleanup = 'if (state.pkgCustom.type !== "HDR") delete state.pkgCustom.header;';
  assert(sync.includes(cleanup) &&
    sync.indexOf(cleanup) > sync.indexOf("Object.assign(state.pkgCustom, cpDefaults(shape, state.pkgCustom.pins))") &&
    sync.indexOf(cleanup) < sync.indexOf("const isHdr"),
    "syncCustomPkg drops pkgCustom.header whenever the settled type is not HDR, after converting");
  // The load/save half of the same discipline: canonicalizeState
  // rebuilds pkgCustom and attaches a header ONLY for type HDR —
  // a stale header on a SOIC custom drops, a real one survives.
  const stale = blankPart("SOP-8");
  stale.pkg = "Custom";
  stale.pkgCustom = { pins: 8, bodyW: 3.9, bodyL: 4.9, span: 6, pitch: 1.27,
    lead: 0.45, type: "SOIC", header: { rows: 1, positions: 8, pitch: 2.54 } };
  const cleaned = canonicalizeState(structuredClone(stale));
  assert(!("header" in cleaned.pkgCustom) && cleaned.pkgCustom.type === "SOIC" &&
    pkgOf(cleaned).header === null && pkgOf(cleaned).id === "SOIC",
    "canonicalize drops a stale header from a non-HDR custom; pkgOf resolves the SOIC");
  const hdr = blankPart("SOP-8");
  hdr.pkg = "Custom";
  hdr.pkgCustom = { pins: 8, bodyW: 2.54, bodyL: 20.32, span: 2.54, pitch: 2.54,
    lead: 0.64, type: "HDR", header: { rows: 1, positions: 8, pitch: 2.54 } };
  const kept = canonicalizeState(structuredClone(hdr));
  assert(kept.pkgCustom.header?.rows === 1 && pkgOf(kept).header?.rows === 1,
    "an HDR custom keeps its header through canonicalize");
});

await test("bundle: simplified header config (squeezed row, one Pins group, derived dims)", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const js = editorSource();
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // Unified Package row (2026-12-23 taxonomy bundle): the row is a
  // .customRow in the panel's one labelled-row grammar — the middle
  // label span is #pkgKindLabel, the old #hdrTopLabels strip and
  // the hdrMode rules are gone, and the Connector template is
  // 106 / 110 / rest so "Connector" / "Pin Header" never truncate.
  assert(html.includes('id="hdrKindSel"') && html.includes('id="pkgKindLabel"') &&
    !html.includes('id="hdrTopLabels"') &&
    html.includes('class="segRow customRow" id="pkgRow"') &&
    css.includes("#pkgRow.connMode .pkgSeg{grid-template-columns:106px 110px minmax(0,1fr)}") &&
    !css.includes(".hdrTopLabels") && !css.includes("#pkgRow.hdrMode"),
    "unified Type/Family/Package row with labels on top");
  // One Pins group: [1|2] x [N] count cell, Pitch, Lead Size,
  // Numbering segmented under Pins, derived read-only line.
  assert(html.includes('id="hdrCountCell"') && html.includes('id="hdrPerRow"') &&
    html.includes('id="hdrLead"') && html.includes('data-hdr-numbering="odd-even"') &&
    html.includes('id="hdrDerived"') &&
    js.includes('"Derived from pitch — "'),
    "Pins group = count / pitch / lead size + numbering + derived line");
  // Removed fields: Positions, pitch preset dropdown, numbering
  // select, Head/Slot/Strip/Post inputs, Pin 1 Marker toggle.
  for (const id of ["hdrPositions", "hdrPin1", "hdrHead", "hdrSlot",
                    "hdrStripW", "hdrStripH", "hdrPost"])
    assert(!html.includes(`id="${id}"`), `removed header field ${id}`);
  assert(!html.includes('id="hdrPitch"') && !html.includes('id="hdrNumbering"'),
    "pitch preset dropdown + numbering select removed");
  // Fixed vs Custom is editor state driven by the dropdown choice,
  // derived on load from the named-variant list.
  assert(js.includes("hdrCustomMode = !hdrMatch") &&
    js.includes("HDR_VARIANT_KEYS.includes("),
    "fixed/custom header mode tracking");
  // Headers have no body: marking colour greyed, silkscreen disabled.
  assert(js.includes('syncCtl($("marking"), { disabled: hdrFamily })') &&
    js.includes('colorZoneCtls.markingColor?.setOff(hdrFamily)') &&
    css.includes(".colorWrap.off{"),
    "marking greyed (shared colour control off gate) + silkscreen disabled for headers");
  // Pin 1 marker always on: a stored pin1:false upgrades in canon.
  const pi = canonicalizeState(structuredClone(byPart("Raspberry Pi GPIO")));
  pi.pkgCustom.header.pin1 = false;
  assert.equal(canonicalizeState(pi).pkgCustom.header.pin1, true,
    "pin1 forced true (marker always shown)");
  // Old header keys still canonicalize (preset dims fill, pins derive).
  const h = canonicalizeState(structuredClone(byPart("Raspberry Pi GPIO")));
  assert.equal(h.pkgCustom.pins, 40);
  assert.equal(h.pkgCustom.header.rows, 2);
  assert.equal(h.pkgCustom.header.positions, 20);
  // Pre-existing crash fixed with this bundle: pinGroups passed the
  // 1-row header's null left-column slots through as pins and
  // buildPins died on pin.n — the [1|2] switch needs the null guard.
  assert(js.includes("const sp = statePinOf(p);") &&
    js.includes("if (seen.has(sp.n)) continue;"),
    "pinGroups filters null side slots (1-row header left column) and dedupes by pin number, resolving clones to state pins");
});

await test("bundle: package taxonomy — unified row, type/family layers, DFN family", () => {
  const js = editorSource();
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // DFN split (2026-12-23): DFN/WSON presets form their own family;
  // the family list is exactly the preset types. PLCC joined as the
  // eleventh family 2026-12-24 (Mingjie: "PLCC requires a separate
  // family") — a catalogue family only, like DFN: CUSTOM_PKG_TYPES
  // has no PLCC either. TO joined as the twelfth family 2026-12-24
  // (Mingjie: TO is not part of the SOT family; the part shape is
  // very different) — catalogue only, same precedent. QSOP joined
  // as the thirteenth family 2026-12-25 (Mingjie: "Yes, if QSOP is
  // very different" — MO-137 vs SSOP's MO-150, verified from the
  // catalogue dimensions) — but unlike PLCC/TO it is a real custom
  // type too (see the QSOP assertions below).
  for (const id of ["DFN-6", "DFN-8", "DFN-10", "WSON-8"])
    assert.equal(pkgById(id).type, "DFN", id + " reclassified DFN");
  assert.deepEqual([...new Set(PACKAGES.map(p => p.type))].sort(),
    ["DFN", "DIP", "LQFP", "MSOP", "PLCC", "QFN", "QSOP", "SOIC", "SOT", "SSOP", "TO", "TQFP", "TSSOP"],
    "thirteen package families");
  assert.deepEqual(PACKAGES.filter(p => p.type === "PLCC").map(p => p.id),
    ["PLCC-52"], "PLCC family membership");
  assert.deepEqual(PACKAGES.filter(p => p.type === "TO").map(p => p.id),
    ["TO-220-3", "TO-220-2", "TO-220-5", "TO-220F-3", "TO-220F-2",
     "TO-252-3", "TO-252-3C", "TO-252-5", "TO-263-3", "TO-263-3C",
     "TO-263-5", "TO-126", "TO-218-3", "TO-247-3", "TO-251-3",
     "TO-262-3", "TO-92-3"],
    "TO family membership (17 after the phase (a1) expansion 2026-12-25)");
  assert.deepEqual(PACKAGES.filter(p => p.type === "QSOP").map(p => p.id),
    ["QSOP-24", "QSOP-28"], "QSOP family membership");
  assert.deepEqual(PACKAGES.filter(p => p.type === "DFN").map(p => p.id),
    ["DFN-6", "DFN-8", "DFN-10", "WSON-8"], "DFN family membership");
  // The split is a family label only: DFN/WSON geometry (2-sided,
  // inherent EP) is untouched, and a custom seeded from a DFN keeps
  // the QFN shape it always took (CUSTOM_PKG_TYPES has no DFN).
  assert.equal(pkgById("DFN-8").sides, 2, "DFN stays 2-sided");
  assert.equal(pkgById("DFN-8").ep, true, "DFN EP is boolean true (presence only — was the string 'inherent', then a bare object)");
  assert.equal((js.match(/DFN:"QFN"/g) || []).length, 2,
    "shape + seed maps preserve DFN -> QFN custom shape");
  // QSOP customs take the QSOP shape (not the SOIC the SSOP family
  // default used to give them): both maps carry the key, the codec
  // vocabulary gains QSOP appended LAST (index 7 — indices 0-6
  // unmoved, so existing share links decode identically), and the
  // Custom defaults derive from the QSOP-24 catalogue entry via
  // CP_REFERENCE/CP_FAMILY, the house pattern for a real type.
  assert.equal((js.match(/QSOP:"QSOP"/g) || []).length, 2,
    "shape + seed maps give a QSOP-family Custom the QSOP shape");
  assert.deepEqual(CP_FAMILY.QSOP,
    { bodyW: 3.9, span: 6, margin: 0.7, pitch: 0.635, lead: 0.3 },
    "QSOP Custom defaults derive from QSOP-24 (MO-137)");
  assert.equal(CUSTOM_PKG_TYPES[CUSTOM_PKG_TYPES.length - 1], "PLCC",
    "PLCC appended last to CUSTOM_PKG_TYPES (phase (a2): TO at 8, PLCC at 9, QSOP stays at 7)");
  // Phase (a2): TO and PLCC customs take their own shapes — both
  // maps carry the keys, and the defaults derive from the family
  // catalogue entries (TO-220-3 / PLCC-52) via CP_REFERENCE.
  assert.equal((js.match(/TO:"TO"/g) || []).length, 2,
    "shape + seed maps give a TO-family Custom the TO shape");
  assert.equal((js.match(/PLCC:"PLCC"/g) || []).length, 2,
    "shape + seed maps give a PLCC-family Custom the PLCC shape");
  assert.deepEqual(CP_FAMILY.TO,
    { bodyW: 15, span: 28.8, margin: 0.5, pitch: 2.54, lead: 0.8 },
    "TO Custom family geometry derives from TO-220-3");
  assert.deepEqual(CP_FAMILY.PLCC,
    { bodyW: 19.1, span: 20.07, margin: 1.7, pitch: 1.27, lead: 0.43 },
    "PLCC Custom family geometry derives from PLCC-52");
  // Taxonomy layer: three branches over the untouched engine, all
  // engine reads through engineType(); classification on load.
  assert(js.includes("const engineType = ()") &&
    js.includes('pkgBranch === "image" ? "Image"') &&
    js.includes('pkgBranch === "connector" ? "Header" : pkgFamily') &&
    js.includes('if (state.pkg === "Custom" && state.pkgCustom?.type === "IMG") pkgBranch = "image"') &&
    js.includes('connKind = state.pkgCustom.header?.kind === "socket" ? "socket" : "header"'),
    "branch classification on load + engineType translator");
  // Middle select: Families for ICs (filtered Package list), Kinds
  // for Connector (Pin Header / Pin Socket only — the USB placeholder
  // branch was removed 2026-12-24; USB connectors are Library parts).
  assert(js.includes("function fillMidSel()") &&
    js.includes('new Option("Pin Header", "header")') &&
    js.includes('new Option("Pin Socket", "socket")') &&
    !js.includes('new Option("USB", "usb")') &&
    js.includes('lab.textContent = "Family"') && js.includes('lab.textContent = "Kind"'),
    "middle select carries Family (ICs) / Kind (Connector)");
  assert(js.includes("allPackages().filter(p => p.type === pkgFamily)"),
    "Package list filtered to the chosen family");
  assert(!js.includes('new Option("Not designed yet", "")') &&
    !js.includes('connKind === "usb"'),
    "no USB placeholder branch remains in the Connector taxonomy");
  // One labelled-row grammar: labels above each select, 48px row in
  // every branch (Playwright-verified), hdrTopLabels gone.
  assert(html.includes('class="customLabels pkgLabels" id="pkgLabels"') &&
    html.includes('id="pkgKindLabel"') && !html.includes("hdrTopLabels") &&
    css.includes(".pkgLabels{grid-template-columns:1fr 1fr 2fr}") &&
    css.includes("#pkgRow.midOff .pkgSeg{grid-template-columns:1fr 2fr}"),
    "unified labelled row, per-branch grid templates");
});

await test("bundle: family switch lands on the same pin count (2026-12-24)", () => {
  const js = editorSource();
  // The rule lives at the one selection point: fillPkgVariants'
  // no-keep fallback, gated on a catalogue (non-Custom) current
  // selection, reading the count through pkgPinCount — the same
  // PACKAGES pins the option labels are built from (package.js
  // imports it from data.js; no parallel count logic anywhere).
  const pkg = fs.readFileSync(new URL("../js/editor/package.js", import.meta.url), "utf8");
  assert(pkg.includes("pkgById, pkgPinCount } from \"../data.js\""),
    "package.js imports pkgPinCount from data.js (one count source)");
  assert(pkg.includes("else if (state.pkg !== \"Custom\" || NO_CUSTOM_FAMILIES.has(pkgFamily))") &&
    pkg.includes("famPkgs.find(p => p.pins === pkgPinCount(state))"),
    "same-count fallback in fillPkgVariants, catalogue selections only (plus a stored Custom in a no-Custom family — TO, dropped 2026-12-25)");
  assert(pkg.includes("fillPkgVariants(state.pkg === \"Custom\" ? \"Custom\" : undefined)"),
    "family switch passes a Custom selection as the keep (never hijacked)");
  const data = fs.readFileSync(new URL("../js/data.js", import.meta.url), "utf8");
  assert(data.includes("pkgPinCount = state => state.pkg === \"Custom\"") &&
    data.includes("? state.pkgCustom?.pins : pkgById(state.pkg)?.pins"),
    "pkgPinCount is the data.js count source the rule reads");
  // The picks the rule computes, in the select's own list order
  // (family filtered from PACKAGES, ids sorted as the options are):
  const pick = (family, count) => PACKAGES.filter(p => p.type === family)
    .sort((x, y) => x.id.localeCompare(y.id, undefined, { numeric: true }))
    .find(p => p.pins === count)?.id;
  assert.equal(pkgById("DIP-14").pins, 14, "74HC00's DIP-14 carries 14 pins");
  assert.equal(pick("SOIC", pkgById("DIP-14").pins), "SOP-14",
    "DIP-14 -> SOIC lands the 14-pin SOIC (SOP-14)");
  assert.equal(pick("SOIC", pkgById("DIP-8").pins), "SOP-8",
    "DIP-8 -> SOIC lands the 8-pin SOIC (SOP-8)");
  assert.equal(pick("QFN", pkgById("DIP-18").pins), undefined,
    "no 18-pin QFN: no match, the first-preset fallback stands");
  assert.equal(pick("DIP", pkgById("SOP-24W").pins), "DIP-24",
    "several share the count (DIP-24 / DIP-24N): first in list order wins");
});

await test("phase (a2): TO and PLCC are real custom types; TO Custom… dropped again by ruling", async () => {
  // Phase (a2) (2026-12-25) completes Mingjie's "(c) guard first,
  // then (a)" sequence: TO and PLCC are admitted as real custom
  // types and the guard that dropped Custom… from their pickers
  // is removed. Later the same day Mingjie ruled TO Custom…
  // dropped for good ("let's drop this customization as we
  // already covered a lot of package") after the TO Custom count
  // edit misbehaved: the guard is back for TO ONLY, as data —
  // the codec type stays (index 8, append-only), so stored TO
  // customs still decode and render, and PLCC Custom… stays.
  const pkg = fs.readFileSync(new URL("../js/editor/package.js", import.meta.url), "utf8");
  assert(pkg.includes('NO_CUSTOM_FAMILIES = new Set(["TO"])'),
    "NO_CUSTOM_FAMILIES is back, holding TO only (Mingjie's drop ruling)");
  assert.equal((pkg.match(/sel\.add\(new Option\("Custom…", "Custom"\)\);/g) || []).length, 3,
    "three Custom… adds: Image, Connector, IC (the IC one is family-guarded)");
  // The codec vocabulary gains TO and PLCC APPENDED (indices 8
  // and 9); indices 0-7 are exactly the pre-(a2) list, so existing
  // share links decode identically.
  assert.deepEqual(CUSTOM_PKG_TYPES, ["SOIC", "DIP", "QFN", "SOT", "QFP", "HDR", "IMG", "QSOP", "TO", "PLCC"],
    "CUSTOM_PKG_TYPES: TO/PLCC appended last, indices unmoved");
  // TO custom: canonical tab fields round-trip through JSON and
  // the share link, and pkgOf passes them through so the chart
  // draws the tab plate (the catalogue TO-220-3 construction).
  const toState = canonicalizeState({
    part: "TO Custom", pkg: "Custom",
    pkgCustom: { pins: 3, bodyW: 15, bodyL: 10.2, span: 28.8, pitch: 2.54, lead: 0.8,
      type: "TO", tabW: 7.9, tabL: 6, tabHole: 3.7, tabHoleQ: 2.79, tabSide: "right",
      sidePins4: { top: [], left: [1, 2, 3], right: [], bottom: [] } },
    pins: [1, 2, 3].map(n => ({ n, rows: [[{ label: "P" + n, cat: "Power" }]] })),
    sets: [{ name: "Power", bg: "#111111", fg: "#ffffff" }],
  });
  assert.equal(toState.pkgCustom.tabSide, "right", "TO tab side canonical");
  const toPkg = pkgOf(toState);
  assert.equal(toPkg.tabW, 7.9, "pkgOf passes tabW through");
  assert.equal(toPkg.tabSide, "right", "pkgOf passes tabSide through");
  const toSvg = renderSVG(toState);
  const catSvg = renderSVG(canonicalizeState({
    part: "TO Custom", pkg: "TO-220-3",
    pins: [1, 2, 3].map(n => ({ n, rows: [[{ label: "P" + n, cat: "Power" }]] })),
    sets: [{ name: "Power", bg: "#111111", fg: "#ffffff" }],
  }));
  assert(toSvg.includes("viewBox"), "TO custom renders");
  // JSON + link round-trips keep the tab fields exactly.
  const viaJson = parseJsonV1(jsonV1Text(toState));
  assert.deepEqual(viaJson.pkgCustom, toState.pkgCustom, "TO tab fields survive JSON round-trip");
  const viaLink = await decodeState(await encodeState(toState));
  assert.deepEqual(viaLink.pkgCustom, toState.pkgCustom, "TO tab fields survive share-link round-trip (slot 11)");
  // Tab fields on a non-TO type are rejected.
  assert.throws(() => canonicalizeState({
    part: "X", pkg: "Custom",
    pkgCustom: { pins: 8, bodyW: 3.9, bodyL: 4.9, span: 6, pitch: 1.27, lead: 0.45,
      type: "SOIC", tabW: 7.9, tabL: 6 },
    pins: [{ n: 1, rows: [[]] }],
  }), /only valid for type "TO"/, "tab fields rejected on SOIC custom");
  // PLCC custom: a four-side package (quad), round-trips too.
  const plccState = canonicalizeState({
    part: "PLCC Custom", pkg: "Custom",
    pkgCustom: { pins: 52, bodyW: 19.1, bodyL: 19.1, span: 20.07, pitch: 1.27, lead: 0.43, type: "PLCC" },
    pins: [{ n: 1, rows: [[{ label: "VCC", cat: "Power" }]] }],
    sets: [{ name: "Power", bg: "#111111", fg: "#ffffff" }],
  });
  assert.equal(pkgOf(plccState).sides, 4, "PLCC custom is four-sided");
  assert.equal(pkgOf(plccState).type, "PLCC", "pkgOf passes the PLCC type through (J-lead stub)");
  const plccLink = await decodeState(await encodeState(plccState));
  assert.deepEqual(plccLink.pkgCustom, plccState.pkgCustom, "PLCC custom survives share-link round-trip");
  // EP REDESIGN (2026-12-26, supersedes the D2 rider): a bare
  // package type NEVER synthesises a pin 0 — a Custom part
  // defines pin 0 only through pkgCustom.ep, a sequence
  // placement, or its own pin-0 row with content.
  assert.equal(epAvailable({ pkg: "Custom", pkgCustom: { pins: 8 } }), false,
    "epAvailable: missing type synthesises nothing");
  assert.equal(epAvailable({ pkg: "Custom", pkgCustom: { pins: 8, ep: {} } }), true,
    "epAvailable: pkgCustom.ep object defines pin 0");
});

await test("a2-fix: quad customs drop a two-side-only sidePins4; SMD footprint tab centred", async () => {
  // Mingjie's PLCC screenshot (2026-12-25): an Arduino Nano
  // (IMG custom, sidePins4 = left 1-15 / right 16-30, top/bottom
  // empty, pkgColor Transparent) switched to PLCC Custom kept the
  // board's two-side assignment as the PLCC's physical bands —
  // two bands only, pins 31/32 (added by the quad snap) placed
  // nowhere, body invisible. canonicalizeState now drops a
  // two-side-only sidePins4 for quad custom types (the perimeter
  // derivation governs them); two-side/IMG customs keep theirs,
  // and a genuine four-side assignment is kept.
  const nanoLike = canonicalizeState({
    part: "NanoLike", pkg: "Custom",
    pkgCustom: { pins: 32, bodyW: 19.1, bodyL: 19.1, span: 20.07, pitch: 1.27, lead: 0.43,
      type: "PLCC",
      sidePins4: { top: [], left: Array.from({ length: 15 }, (_, i) => i + 1),
        right: Array.from({ length: 15 }, (_, i) => i + 16), bottom: [] } },
    pins: [{ n: 1, rows: [[]] }],
  });
  assert.equal(nanoLike.pkgCustom.sidePins4, undefined,
    "PLCC custom: two-side-only sidePins4 dropped at canonicalize");
  const bands = physicalBands(pkgOf(nanoLike),
    Array.from({ length: 32 }, (_, i) => ({ n: i + 1, rows: [[]] })));
  assert(bands.top.length && bands.left.length && bands.right.length && bands.bottom.length,
    "PLCC custom: perimeter derivation places pins on all four sides");
  const quadKept = canonicalizeState({
    part: "QuadKept", pkg: "Custom",
    pkgCustom: { pins: 8, bodyW: 5, bodyL: 5, span: 5, pitch: 0.5, lead: 0.25,
      type: "QFN",
      sidePins4: { top: [8, 7], left: [1, 2], right: [4, 3], bottom: [5, 6] } },
    pins: [{ n: 1, rows: [[]] }],
  });
  assert(quadKept.pkgCustom.sidePins4?.top.length === 2,
    "QFN custom: a genuine four-side assignment is kept");
  const soicKept = canonicalizeState({
    part: "SoicKept", pkg: "Custom",
    pkgCustom: { pins: 8, bodyW: 3.9, bodyL: 4.9, span: 6, pitch: 1.27, lead: 0.45,
      type: "SOIC",
      sidePins4: { top: [], left: [1, 2, 3, 4], right: [8, 7, 6, 5], bottom: [] } },
    pins: [{ n: 1, rows: [[]] }],
  });
  assert(soicKept.pkgCustom.sidePins4?.left.length === 4,
    "SOIC custom: the two-side assignment is the definition, kept");
  // SMD footprint tab (TO-252-5 / TO-263-5): the plate is drawn
  // centred on the body edge, like the chart's tabSmdDraw — the
  // wide-stub path seated it on leadPos's top slot (one pitch
  // off centre on the 5-lead entries, measured). TO-252-3's
  // plate was centred by luck (slot 1 of 0..2) and stays centred.
  const rectsOf = svg => [...svg.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)"[^>]*fill="([^"]*)"/g)]
    .map(m => ({ x: +m[1], y: +m[2], w: +m[3], h: +m[4], fill: m[5] }));
  for (const id of ["TO-252-3", "TO-252-5", "TO-263-5"]) {
    const st = canonicalizeState({ part: "TabCheck", pkg: id,
      pins: [1, 2, 3, 4, 5].map(n => ({ n, rows: [[]] })) });
    const rects = rectsOf(renderPackagePreview(st));
    const body = rects.reduce((a, b) => (a.w * a.h > b.w * b.h ? a : b));
    const plate = rects.filter(r => r.y < body.y - 1 && r.w > 100)
      .sort((a, b) => b.w - a.w)[0];
    assert(plate, id + ": footprint tab plate present above the body");
    assert(Math.abs((plate.x + plate.w / 2) - (body.x + body.w / 2)) < 0.6,
      `${id}: footprint tab plate centred on the body (offset ${((plate.x + plate.w / 2) - (body.x + body.w / 2)).toFixed(2)})`);
  }
});

await test("bundle: header preset list — 24 sizes sorted by rows then pins (2026-12-24)", () => {
  // Mingjie 2026-12-24 (approved from the usb-headers proposal):
  // the Pin Header / Pin Socket Package select carries the full
  // 24-entry list, sorted by ROWS then PINS (positions), Custom…
  // last. List-only: HDR_VARIANTS is the one source both the
  // select options and HDR_VARIANT_KEYS derive from, and every
  // size fits the header model (rows <= 2, positions <= 40).
  const pkg = fs.readFileSync(new URL("../js/editor/package.js", import.meta.url), "utf8");
  const m = pkg.match(/const HDR_VARIANTS = (\[[\s\S]*?\]);/);
  assert(m, "HDR_VARIANTS literal present in package.js");
  const variants = JSON.parse(m[1]);
  assert.deepEqual(variants, [[1,2],[1,3],[1,4],[1,5],[1,6],[1,8],[1,10],
    [1,12],[1,16],[1,20],[1,40],[2,2],[2,3],[2,4],[2,5],[2,6],[2,7],
    [2,8],[2,10],[2,13],[2,17],[2,20],[2,25],[2,40]],
    "the approved 24 sizes, in the approved order");
  assert(variants.every(([r, n], i) => (r === 1 || r === 2) && n >= 2 && n <= 40 &&
    (i === 0 || variants[i-1][0] < r || (variants[i-1][0] === r && variants[i-1][1] < n))),
    "sorted by rows then positions; every size inside the header model");
  assert(pkg.includes("export const HDR_VARIANT_KEYS = HDR_VARIANTS.map(([r, n]) => `${r}x${n}`);") &&
    pkg.includes("for (const [r, n] of HDR_VARIANTS)") &&
    pkg.includes("sel.add(new Option(`HDR-${r}x${n} (${r*n} pins)`, `HDR-${r}x${n}`));"),
    "select options + variant keys both derive from the one list, in list order");
});

await test("bundle: sequence offset row UI (pair field, right-edge remove, Shift+Enter append, cross-side drag)", () => {
  // REWRITTEN (Function 7 P5/P7): the per-pin gap cards, their
  // duplicate action and the trailing-gap card are DELETED.
  // Their successor is the sequence offset card (P5): one card
  // per {offset} element of the side's definition sequence.
  // RE-PINNED (B27, 2026-12-26): the card's control is the
  // pair field (rows box + static plus + mm box), in a plain left
  // flow after the grip — B8's single-mm cluster and B25's
  // number-column label span are both superseded.
  const js = editorSource();
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // (1) ONE pair control — built once by the shared pair
  // builder; the row is grip, Spacing icon, "Offset", control.
  assert(js.includes("function buildOffsetPairField(") &&
    js.includes('seg.className = "offsetPairSeg"') &&
    js.includes("row.append(icon, lbl, segNode);") &&
    !js.includes("offsetNumCol"),
    "offset displays as the B27 pair control in a plain left flow (no number column)");
  // (2) actions at the right edge: [x] only, in .rowTools
  // language — an offset is a definition element, not a
  // duplicable card.
  assert(js.includes('tools.className = "rowTools offsetTools"') &&
    js.includes("tools.append(rm)") &&
    !js.includes("Duplicate gap before pin") &&
    css.includes(".offsetCard .offsetTools{margin-left:auto") &&
    css.includes(".offsetCard .offsetTools button{width:28px;height:28px"),
    "offset actions [x] at right edge, pin-row action style; no duplicate");
  // (3) catalogue offset cards are READONLY (Q9): disabled
  // fields, no remove, inert grip.
  assert(js.includes("row.classList.add(\"seqReadonly\")") &&
    js.includes("Package offset — part of the package definition (read-only, shown in mm)"),
    "catalogue offset cards render readonly");
  // (4) Shift+Enter appends an offset at the END of the pin's
  // side sequence (Custom parts) + info text.
  assert(js.includes("function addOffsetBelow(pinN)") &&
    js.includes('e.key === "Enter" && e.shiftKey') &&
    js.includes("appends an offset at the end of the pin's side"),
    "Shift+Enter appends a sequence offset at the side's end, documented in Pins info");
  // (5) cross-side drag: pin cards adopt the drop group on
  // Custom parts; offset cards stay in their side (simplest-
  // drag rule, Mingjie 2026-12-24 12:36).
  assert(js.includes('if (drag.classList.contains("seqOffCard") && dragGrp !== cardGrp) return;') &&
    js.includes("function moveDragCard(drag, destGrp, refEl)") &&
    !js.includes("dragBundleFor") && !js.includes("moveDragBundle"),
    "pin rows drag across sides on Custom parts; offset cards stay in-side");
  // gapEnd is gone: a stored trailing gap is dropped and the
  // chart is the definition render.
  const sot = canonicalizeState({ part: "X", pkg: "SOT-23-3", marking: ["X"], keepRatio: false,
    pins: [1, 2, 3].map(n => ({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] })) });
  const withTrail = canonicalizeState({ ...structuredClone(sot),
    gapEnd: [null, { rows: 2, pt: -10 }] });
  assert.equal(withTrail.gapEnd, undefined, "gapEnd dropped by canonicalize (P7)");
  assert.equal(parseJsonV1(jsonV1Text(withTrail)).gapEnd, undefined, "gapEnd JSON round-trip carries nothing");
  assert.equal(unpack(pack(withTrail)).gapEnd, undefined, "gapEnd codec round-trip carries nothing");
  assert.equal(renderSVG(withTrail), renderSVG(sot), "chart unchanged by a stored gapEnd");
});

await test("bundle: float number inputs — tolerant parse, no mid-type rewrite", () => {
  // The parser: complete numbers parse, intermediate typing states hold.
  for (const [t, v] of [["2.54", 2.54], ["75.7", 75.7], ["0.64", 0.64],
      ["-40", -40], [".5", 0.5], ["+3", 3], ["0", 0], [" 2.54 ", 2.54],
      ["1e3", 1000]])
    assert.equal(parseNumText(t), v, "parses " + JSON.stringify(t));
  for (const t of ["", "-", "+", ".", "2.", "-.", "abc", "1.2.3", "NaN", "Infinity"])
    assert.equal(parseNumText(t), null, "holds " + JSON.stringify(t));
  // The exact keystroke trails that used to mangle: every prefix of a
  // decimal either parses to itself or holds (null) — never to a
  // different number (2.54 -> 254, 75.7 -> 775, 0.64 -> 640).
  const trail = s => [...s].map((_, i) => parseNumText(s.slice(0, i + 1)));
  assert.deepEqual(trail("2.54"), [2, null, 2.5, 2.54], "pitch trail");
  assert.deepEqual(trail("75.7"), [7, 75, null, 75.7], "body length trail");
  assert.deepEqual(trail("0.64"), [0, null, 0.6, 0.64], "lead trail");
  assert.deepEqual(trail("-40"), [null, -4, -40], "negative trail holds on '-'");
  // Formatting: no FP tails in field text.
  assert.equal(fmtNum(2.54), "2.54");
  assert.equal(fmtNum(0.1 + 0.2), "0.3", "FP tail rounded away");
  assert.equal(fmtNum(-40), "-40");
  assert.equal(fmtNum(75.7), "75.7");
  // Steppers: decimal-exact, and they start from the fallback when
  // the text is intermediate instead of mangling it.
  assert.equal(stepNumText("2.54", 0.05, 1), "2.59");
  assert.equal(stepNumText("2.59", 0.05, 1), "2.64");
  assert.equal(stepNumText("0.64", 0.01, 1), "0.65");
  assert.equal(stepNumText("0.1", 0.1, 1), "0.2");
  assert.equal(stepNumText("0.2", 0.1, 1), "0.3", "no 0.30000000000000004");
  assert.equal(stepNumText("2.", 0.05, -1, 2.54), "2.49", "intermediate text steps from the model value");
  assert.equal(stepNumText("", 5, 1, 0), "5");
  assert.equal(stepNumText("150", 1, 1), "151");
  // Wiring (source asserts): the shared pattern is what the fields use.
  const app = editorSource();
  assert(!app.includes("input.stepUp()") && !app.includes("input.stepDown()"),
    "steppers no longer use native stepUp/stepDown");
  assert(app.includes("stepNumText(input.value"), "numCtl steppers step the text decimal-exactly");
  assert(app.includes("!(spec.guardFocus && document.activeElement === el)") &&
    app.includes("{ value: v, format: fmtNum, guardFocus: true }"),
    "the shared sync (syncCtl guardFocus) never rewrites the focused field");
  assert(app.includes("if (v === null) return; // intermediate text: hold"),
    "the one number-field helper holds on intermediate text");
  assert(app.includes('bindNumField($("imgOpacity")'), "opacity is wired through the one helper");
  assert(!app.includes('["imgOpacity","opacity",1]]'),
    "opacity left the write-on-every-keystroke loop");
});

await test("bundle: one number-field helper for every numeric input", () => {
  const app = editorSource();
  // The helper exists once and owns the only parse-on-keystroke site.
  assert(app.includes("function bindNumField(input, { get, set, step, unit, tag,"),
    "bindNumField is defined");
  assert.equal(app.split("parseNumText(input.value)").length - 1, 2,
    "parseNumText on a field lives only in readNumField + the helper's input listener");
  assert.equal(app.split("parseNumText(e.target.value)").length - 1, 0,
    "no per-field parseNumText handlers remain");
  // Every numeric field family is bound through it.
  for (const id of ["cpPins", "cpBodyW", "cpBodyL", "cpSpan", "cpPitch", "cpLead",
      "footW", "chipW", "chipH", "hdrPerRow", "hdrPitchMm", "hdrLead",
      "imgOpacity", "imgScalePct", "imgScaleYPct", "imgPtX", "imgPtY"])
    assert(app.includes(`"${id}"`), id + " present");
  for (const frag of ['bindNumField($("cpPins")', 'bindNumField($("footW")',
      'bindNumField($("hdrPerRow")', 'bindNumField($("hdrPitchMm")',
      'bindNumField($("hdrLead")', 'bindNumField($("imgOpacity")',
      'bindNumField($("imgScalePct")', 'bindNumField($("imgScaleYPct")', "bindNumField(inp, {",
      "const sizeCtl = bindNumField(size, { unit: \"pt\","])
    assert(app.includes(frag), "bound via helper: " + frag);
  // The old per-field listener pairs are gone: numeric ids no longer
  // carry their own addEventListener("input"/"change").
  for (const id of ["cpPins", "cpBodyW", "cpPitch", "footW", "chipW",
      "hdrPitchMm", "hdrLead", "imgOpacity", "imgScalePct", "imgPtX"])
    assert(!app.includes(`$("${id}").addEventListener("input"`) &&
           !app.includes(`$("${id}").addEventListener("change"`),
      id + " has no hand-rolled numeric listener");
  // Steppers step from the model value (the helper's get) when the
  // text is intermediate, never from 0.
  assert(app.includes("NUM_GET.get(input)?.()"),
    "stepFieldBy uses the bound get() as its fallback");
  assert(app.includes("stepNumText(input.value, parseFloat(input.step) || 1, dir,"),
    "stepFieldBy passes the fallback through");
  // Offset reads go through the helper's read path too: the
  // B27 pair builder reads both its inputs via readNumField.
  // (B8's clamped single-mm read is deleted with that field —
  // the pair composes its total exactly as entered, no clamp.)
  // RE-PINNED (B38): the mm read is DIRECT and signed — the
  // B27 read split the typed text into a sign flag and a
  // magnitude because the toggle owned the sign; with the
  // static "+" the mm value carries its own sign, so the
  // split (and its Math.abs) is deleted with the toggle.
  assert(app.includes("cur.rows = readNumField(rowsInp, cur.rows)") &&
    app.includes("cur.mm = readNumField(mmInp, cur.mm)") &&
    !app.includes("cur.sign"),
    "offset pair field parses through the helper's readNumField (B38: mm read signed, no sign state)");
  assert(!app.includes("const clampOffsetMM"), "B27: the offset clamp is deleted with the B8 field");
});

await test("bundle: offset field built once — the pair builder, one site since B31 (B27)", () => {
  const app = editorSource();
  // One builder, defined once (B27: buildOffsetPairField
  // replaces B8's buildOffsetField); the per-site factories
  // are gone, and so is B8's clamp.
  assert.equal(app.split("function buildOffsetPairField(").length - 1, 1,
    "buildOffsetPairField is defined exactly once");
  assert(!app.includes("function buildOffsetField(") && !app.includes("decomposeOffset") &&
    !app.includes("clampOffsetRows") && !app.includes("readRows"),
    "B27: the B8 single-mm builder and the old decomposition are deleted");
  assert(!app.includes("mkGapNum") && !app.includes("const mkNum"),
    "the per-site gap field factories (mkGapNum / mkNum) are gone");
  // ONE site calls the builder since B31 — the sequence offset
  // card (seqOffsetRowEl). The block popup's Offset row, the
  // builder's second site in the B8 era, is removed with the
  // popup's Offset type.
  assert.equal(app.split("const offsetF = buildOffsetPairField({").length - 1, 1,
    "one site calls the builder (the sequence offset card)");
  assert(!app.includes("const writeSeqSpace") && !app.includes("const leadingSeqEl"),
    "the popup's sequence write/read helpers stay deleted (B31)");
  assert.equal(app.split("row.append(icon, lbl, segNode);").length - 1, 1,
    "the sequence offset card appends grip-flow: icon, label, control");
  assert(!app.includes("offsetNumCol"),
    "B27: B25's number-column label span is superseded (no column wrapper)");
  // No clamp, no warning, no roll-up: the pair composes the
  // element total exactly as entered and is preserved on the
  // element in EDITOR STATE ONLY — the stored format stays
  // {"offset": mm}.
  assert(!app.includes("offsetWarn") && !app.includes("const clampOffsetMM"),
    "B27: no half-pitch warning and no clamp on the pair path");
  // RE-PINNED (B38): the stored pair is {r, signed mm} — the
  // B27 pair carried a separate sign (s) beside the magnitude
  // (m) because the toggle owned the sign; the static "+"
  // leaves the sign in the mm value itself.
  assert(app.includes("el.pair = { r: p.rows, m: p.mm }") &&
    app.includes("el.offset = p.total;"),
    "the entered pair is preserved on the element; the stored value is the composed total");
  assert(app.includes("cur.rows * pitch + cur.mm"),
    "the total composes as rows x pitch + signed mm, exactly as entered");
});

await test("bundle: offset control — two one-box groups + static plus, plain left flow (B27, B38)", () => {
  const app = editorSource();
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // TWO one-box groups in the numCtl pattern — [dec | field |
  // inc | row] and [dec | field | inc | mm]. RE-PINNED (B38):
  // between them sits a STATIC "+" — a plain-text span, NOT a
  // button. The B27 sign was a clickable SVG toggle that owned
  // the mm sign (the mm field showed the magnitude); Mingjie
  // ruled it cannot step the mm through zero, so the toggle
  // and its sign state are deleted and the mm field is signed.
  assert(app.includes('mkBox(mkStep("rows", -1), rowsInp, mkStep("rows", 1), mkUnit("row"))') &&
    app.includes('mkBox(mkStep("mm", -1), mmInp, mkStep("mm", 1), mkUnit("mm"))') &&
    app.includes('plusEl.className = "offPlus"') &&
    app.includes('document.createElement("span")') &&
    !app.includes("signBtn") && !app.includes("offSign"),
    "buildOffsetPairField assembles rows box + static plus + mm box (B38: no sign toggle)");
  // Steppers step 0.5 in each field's own unit; typing is
  // free and exact; the rows field accepts typed negatives.
  // B38: the mm stepper steps the SIGNED value — the B27
  // magnitude clamp (Math.max(0, ...)) is deleted with the
  // toggle, so mm steps continuously through zero both ways.
  assert(app.includes('rowsInp.step = "0.5"') && app.includes('mmInp.step = "0.5"') &&
    app.includes("cur.rows = round3(cur.rows + dir * 0.5)") &&
    app.includes("cur.mm = round3(cur.mm + dir * 0.5)") &&
    !app.includes("Math.max(0, round3(cur.mm"),
    "steppers step 0.5 per click in their own unit; mm crosses zero (B38)");
  // Zones are FLAT and split by straight 1px var(--line)
  // left borders at full inner height; the focus ring sits
  // on the whole box.
  assert(css.includes(".offBox{display:flex;align-items:stretch;flex:none;height:26px") &&
    css.includes("border-left:1px solid var(--line)") &&
    css.includes(".offBox:has(.offInp:focus-visible){box-shadow:inset 0 0 0 2px var(--accent)}"),
    "one bordered box per group, straight 1px dividers, whole-box focus ring");
  assert(css.includes(".offStep{flex:none;width:22px") &&
    css.includes("border:none;border-radius:0;background:transparent;box-shadow:none"),
    "step zones are flat (radius 0, no shadow)");
  // B25's label span and B8's cluster are both gone.
  assert(!css.includes(".offsetNumCol{") && !css.includes(".offsetSeg{") &&
    !app.includes('className = "offsetNumCol"'),
    "no number-column span and no single-mm cluster remain");
  // The row icon is the Spacing glyph (Mingjie's pick): two
  // bars with a double-headed arrow in the gap, inline SVG.
  assert(app.includes('viewBox="0 0 24 24"') &&
    app.includes("M4 5h16M4 19h16M12 7.5v9"),
    "the offset row icon is the Spacing glyph, inline SVG");
  // Catalogue (read-only) cards show a plain mm figure only.
  assert(app.includes('t.className = "offMmOnly"') &&
    app.includes("`${fmtOffsetVal(mm)} mm`"),
    "catalogue offset cards show plain mm text only, no inputs");
});

await test("bundle: one confirm-dialog builder for both modals", () => {
  const app = editorSource();
  // The modal DOM is constructed in exactly one place: showConfirm.
  assert.equal(app.split("function showConfirm(").length - 1, 1,
    "showConfirm defined once");
  for (const frag of ['className = "modalBack"', 'className = "modalCard"',
    'className = "modalNote"', 'className = "modalBtns"',
    'setAttribute("aria-modal", "true")', "cancel.focus(); // safe default"]) {
    assert.equal(app.split(frag).length - 1, 1,
      frag + " constructed in exactly one place (showConfirm)");
  }
  // Backdrop click and Esc live only in the builder.
  assert.equal(app.split('e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }').length - 1, 1,
    "Esc-to-close implemented once");
  assert.equal(app.split('back.addEventListener("pointerdown"').length - 1, 1,
    "backdrop-click-to-close implemented once");
  assert(app.includes("btns.append(cancel, ok);") &&
    app.includes('ok.className = "primary"; ok.textContent = confirmLabel;'),
    "button order is Cancel then the primary confirm, built once");
  // Both dialogs are thin callers with their own labels and actions.
  assert(app.includes("function openCleanupConfirm()") &&
    app.includes('confirmLabel: "Clean Up"') &&
    app.includes('returnFocus: $("cleanupSetsBtn")') &&
    app.includes("close(); buildSets(); render();"),
    "cleanup confirm goes through showConfirm, keeps its action");
  assert(app.includes('title: "Start a new pinout?"') &&
    app.includes('confirmLabel: "Start New"') &&
    app.includes('returnFocus: $("newBtn")') &&
    app.includes("onConfirm: close => { close(); startNew(); }") &&
    !app.includes("function openNewConfirm()"),
    "new confirm goes through the shared confirmReplace (audit #5), keeps its wording and action");
  assert.equal(app.split("\n  showConfirm({").length - 1, 3,
    "exactly three showConfirm call sites (cleanup + confirmReplace + the audit #6 copy fallback)");
});

await test("bundle: menus on the shared popup shell (Download, theme); colour zones on the shared colour control", () => {
  const app = editorSource();
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // All three menus open through showPopup with a menuKey.
  for (const frag of ['menuKey: "theme"', 'menuKey: "download"',
    'pop.classList.add("themePopup")',
    'pop.classList.add("downloadPopup")']) {
    assert(app.includes(frag), frag + " — menu built on showPopup");
  }
  // Colour zones left the shell: they are the shared inline
  // colour control (colorctl.js), not a popup menu.
  assert(!app.includes('menuKey: "color:') && !app.includes("openColorMenu") &&
    app.includes("makeColorControl"),
    "colour zones use the shared colour control, not a shell menu");
  // The hand-rolled implementations are gone.
  for (const frag of ["positionThemeMenu", "closeThemeMenu", "colorAnchor",
    "let colorMenu", "closeColorMenu", "closeDl", "dlMenu",
    '$("themeMenu")', "openThemeMenu(focusCur = true) {\n  const menu"]) {
    assert(!app.includes(frag), frag + " — hand-rolled menu code removed");
  }
  assert(!html.includes('id="themeMenu"') && !html.includes('id="downloadMenu"'),
    "no static menu elements left in index.html");
  assert(!css.includes("#themeMenu") && !css.includes("#downloadMenu"),
    "no static menu CSS left");
  assert(css.includes(".blockPopup.themePopup{") &&
    css.includes(".blockPopup.downloadPopup{") &&
    !css.includes(".blockPopup.colorPopup{"),
    "menu styling hangs off the popup shell classes");
  // The shell gained the menu support exactly once.
  for (const frag of ["opts.isAnchorTarget", "opts.globalEsc", "opts.liveAnchor",
    "popupEl._prep = opts.prep", "popupEl._onClose = opts.onClose"]) {
    assert.equal(app.split(frag).length - 1, 1,
      frag + " implemented once in the shell");
  }
  assert.equal(app.split("function showPopup(").length - 1, 1,
    "showPopup defined once");
  // popupEl._menuKey is assigned once in showPopup and read in
  // positionPopup only (the menu viewport cap added by the
  // Examples phone fix, plus the phone nav-menu anchor branch,
  // Mingjie 2026-12-24) — still shell-only, never per-menu.
  assert.equal(app.split("popupEl._menuKey").length - 1, 3,
    "popupEl._menuKey assigned in showPopup, read in positionPopup");
  // Menu behaviours are wired through the shell options.
  assert(app.includes("colorMenu") && !app.includes("openColorMenu"),
    "colour picking is the shared control's inline menu, not a shell menu");
  assert(app.includes('scroll: "move"'), "theme + Download menus reposition on scroll");
  assert(app.includes("globalEsc: true"), "Download menu keeps its global Esc close");
  assert(app.includes('mk("dlSvgNav", "Download SVG", downloadSvg)') &&
    app.includes('mk("dlPngNav", "Download PNG", downloadPng)'),
    "Download items keep their ids, labels and actions");
});

await test("bundle: one dropdown species — native selects, one focus treatment", () => {
  const app = editorSource();
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // The rule: every plain-text choice dropdown in the panel is a
  // native <select> — Package row, Image row and Share field in
  // index.html, the font family select built in buildFontRows.
  // orientSel (four-side rollout) is the same native species: the
  // degree list that replaced the Rotate button.
  for (const id of ["pkgType", "hdrKindSel", "pkg", "imgMarking",
    "imgRotate", "imgLinkSize", "orientSel", "cpTabSide", "cpTabPlastic"]) {
    assert(html.includes(`<select id="${id}"`), id + " is a native select");
  }
  assert(app.includes('document.createElement("select"); font.className = "fontSel"'),
    "fontSel is a native select");
  assert.equal(html.split("<select").length - 1, 9,
    "index.html carries exactly the nine native selects (the (a2) tab Side/Material selects added two), no hidden extras");
  assert.equal(app.split('createElement("select")').length - 1, 1,
    "app.js builds exactly one select element (fontSel)");
  // The documented rich-content exceptions: theme stays
  // button+menu (swatch + name); colour zones mount the shared
  // colour control (swatch + value field, like the set fields);
  // popup set picker (real set blocks in its menu).
  assert(html.includes('id="themeSelectBtn"') && html.includes('class="colorMount"'),
    "theme keeps its rich button; colour zones mount the shared control");
  assert(app.includes('setBtn.className = "popSetBtn btn btn--md"') &&
    app.includes("setBtn.innerHTML = `<span class=\"ddLabel\"></span><span class=\"ddHandle\""),
    "popup set picker keeps the unified ddHandle button");
  // One focus treatment on the element itself for every dropdown
  // control, so no container/engine fallback can reopen the seam.
  assert(css.includes("select:focus-visible,#themeSelectBtn:focus-visible,.popSetBtn:focus-visible{outline:none;box-shadow:inset 0 0 0 2px var(--accent)}"),
    "one inset focus rule covers selects + rich dropdown buttons");
  assert(css.includes(".colorCtl .caret:focus-visible{outline:none}"),
    "colour caret drops the outline; its control paints the accent (:focus-within)");
  assert(css.includes(".segCtl>select:focus-visible,.segCtl>button:focus-visible,.segCtl>input:focus-visible{outline:none;box-shadow:inset 0 0 0 2px var(--accent)}"),
    "segmented children keep the same inset treatment (header seam rule intact)");
});

await test("bundle: one on/off control — the .tog switch everywhere", () => {
  const app = editorSource();
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // No native checkbox remains as an on/off control anywhere.
  assert(!html.includes('type="checkbox"') && !app.includes('type="checkbox"') &&
    !app.includes('type=\"checkbox\"'), "no checkbox inputs in html or app.js");
  assert(!css.includes("label.check") && !css.includes(".autoPill") &&
    !html.includes("autoPill"), "the .check and .autoPill patterns are gone");
  // The one pattern: button.tog, role="switch", state in aria-checked,
  // track+knob from the single .tog .sw rule keyed off aria-checked.
  assert(css.includes("button.tog{border:none;background:transparent;cursor:pointer;padding:0;display:inline-flex;align-items:center;gap:5px"),
    "one switch base style");
  assert(css.includes('.tog[aria-checked="false"] .sw{background:#b9c2ca}'),
    "off state presentation lives in the one .sw rule");
  // Pins header: Remap + EP are the ONE deliberate exception to the
  // .tog species — .hdrCircle icon buttons whose state is
  // aria-pressed + .on (pins-header-icons bundle; see decisions.md).
  // Every other on/off control remains a .tog switch (below).
  for (const id of ["noRemapView", "epToggle"])
    assert(html.includes(`class="hdrCircle" id="${id}"`), id + " is an icon button");
  assert(!html.includes('id="remapCheck"') && !html.includes('id="epCheck"'),
    "old .togWrap header wraps gone");
  assert(app.includes('$(\"noRemapView\").setAttribute("aria-pressed", String(view === "full"))') &&
    app.includes('{ hidden: !pin0Defined(), on: !!state.ep, aria: "pressed" }'),
    "header icons sync via aria-pressed, never .checked");
  assert(!app.includes('noRemapView").checked') && !app.includes('epToggle").checked') &&
    !app.includes('addEventListener("change", e => {\n  state.ep'),
    "no .checked sync or change listener remains for the header icons");
  // Custom-package Auto/Manual is REMOVED (2026-12-24): no
  // per-field switches anywhere in the markup or the editor.
  assert(!html.includes("autoSw") && !html.includes("data-auto-key"),
    "no per-field Auto/Manual switches in the markup");
  assert(!app.includes('"Auto" : "Manual"') && !app.includes("data-auto-key"),
    "no Auto/Manual switch sync left in the editor");
  // Package Width Auto: a switch in the footSeg zone, bidirectional —
  // off freezes the effective width, on returns to Auto.
  assert(html.includes('id="footAuto" type="button" class="tog" role="switch" aria-checked="true"'),
    "footAuto is a switch");
  assert(app.includes('$(\"footAuto\").setAttribute("aria-checked", String(auto))') &&
    !css.includes("#footAuto.on{"), "footAuto state is aria-checked only");
  assert(app.includes("const fw = +document.querySelector(\"#chart svg\")?.dataset.footW"),
    "footAuto off freezes the effective width as Manual");
  // Block popup dashed: built as a switch, no checkbox.
  assert(app.includes('styleSw.className = "tog"') &&
    app.includes('styleSw.setAttribute("aria-checked", String(dashed))'),
    "popup Remapping (dashed) is a switch");
  // The Layout show/hide switches are untouched canonical uses —
  // five since Pin Numbers joined them (2026-12-24); eight since
  // the Measurements toggle joined them (2026-12-27).
  assert.equal(html.split('class="tog" data-show=').length - 1, 8, "eight layout switches kept");
  // Documented exception: the Package header Auto is a one-shot reset
  // ACTION (no on/off state), so it stays a plain button.
  assert(!html.includes('id="cpResetAuto"') && !html.includes('id="pkgAutoWrap"'),
    "no Reset-All-to-Auto button remains in the Package header (Auto removed 2026-12-24)");
});

await test("bundle: one button base — the .btn base + two size variants", () => {
  const app = editorSource();
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // The one base + exactly two size variants, defined once.
  assert(css.includes(".btn,.fileBtn{cursor:pointer;border:1px solid var(--line);border-radius:5px;"),
    "one .btn base (shared with the .fileBtn label) carries the shared chrome");
  assert(css.includes(".btn--sm{padding:2px 8px;font-size:12px}") &&
    css.includes(".btn--md{height:32px;padding:0 10px;font-size:12.5px}"),
    "two size variants: .btn--sm and .btn--md");
  assert.equal(css.split(".btn,.fileBtn{").length - 1, 1, ".btn base defined once");
  // Every listed small-button style rides the base.
  assert.equal(html.split("btn btn--md navBtn").length - 1, 12,
    "twelve nav buttons on the base (Undo/Redo joined the top bar, audit C3)");
  assert.equal(html.split("btn btn--sm infoBtn").length - 1, 7, "seven info buttons on the base");
  assert.equal(html.split("btn btn--sm miniBtn").length - 1, 2, "two mini buttons on the base");
  assert.equal(html.split('class="btn btn--sm" type="button" data-hdr-rows').length - 1, 2,
    "both rowPick buttons on the base");
  assert(html.includes('class="btn btn--sm" data-lpos="left"') &&
    html.includes('class="btn btn--sm" data-lpos="right"'), "legend/spec arrow buttons on the base");
  assert(html.includes('class="btn btn--md" id="imgBrowseBtn"') &&
    html.includes('class="btn btn--md" id="imgRemoveBtn"'), "image file-row buttons on the base");
  assert(app.includes('setBtn.className = "popSetBtn btn btn--md"'), "popup set button on the base");
  // The restated chrome is gone from the class rules; only the unique
  // geometry / shape / colour of each button remains there.
  assert(!css.includes(".infoBtn{width:24px;height:24px;min-width:24px;border-radius:50%;border:1px solid var(--line);background:var(--card);"),
    "infoBtn no longer restates border/background");
  assert(!css.includes(".boldBtn{background:var(--card);color:var(--ink);border:1px solid var(--line);margin-left:2px}"),
    "boldBtn no longer restates the surface");
  assert(!css.includes(".rowPick>button{border:none;background:var(--card);color:var(--muted);cursor:pointer;"),
    "rowPick buttons no longer restate background/cursor");
  assert(!css.includes(".blockPopup .popSetBtn{background:var(--card);color:var(--ink);height:30px;"),
    "popup set button no longer restates the surface");
  assert(!css.includes(".imgFileRow button{height:32px;"), "file-row height comes from .btn--md");
  assert(css.includes(".miniBtn{background:var(--btn);color:var(--btnInk);border-color:var(--btn);"),
    "miniBtn keeps ONLY its primary fill as a class-level override");
  // Hover shields: removing a class surface must not let the global
  // button:hover (dark) leak onto card buttons.
  assert(css.includes(".rowPick>button:not(.on):hover{background:var(--card)}") &&
    css.includes(".blockPopup .popSetBtn:hover{background:var(--card)}"),
    "card buttons keep their card hover");
  // Documented exception: the .tog switch is the one on/off control
  // (bundle 6), not a .btn — its base is untouched.
  assert(css.includes("button.tog{border:none;background:transparent;cursor:pointer;padding:0;") &&
    !html.includes("btn tog") && !html.includes("tog btn"), ".tog switches stay off the .btn base");
});

await test("bundle: mobile header wrap + popup viewport cap (phone overflow fix)", () => {
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // Root cause: the compact header is nowrap with flex:none brand +
  // flex:none .navRight (283px), a 491px minimum row. Below 600px
  // the header wraps and the nav takes its own row — the document
  // must never be wider than the phone viewport.
  assert(css.includes("@media(max-width:600px){\n  header{flex-wrap:wrap;row-gap:2px}\n  .navRight{flex:1 1 100%;flex-wrap:wrap}\n}"),
    "phone media query wraps the header and gives the nav its own full-width wrapping row");
  // No global overflow clip was used as a substitute fix.
  assert(!/body\{[^}]*overflow-x/.test(css) && !/html\{[^}]*overflow-x/.test(css),
    "no overflow-x clip on html/body");
  // The fixed-width block popup is capped to the viewport (positionPopup
  // clamps its left edge to 8px, so width must leave that margin).
  assert(css.includes(".blockPopup{position:fixed;z-index:50;width:330px;max-width:calc(100vw - 16px);"),
    "block popup capped at 100vw - 16px");
  // Desktop rules untouched: the compact header stays nowrap and the
  // popup keeps its 330px width above the phone breakpoint.
  assert(css.includes("header{padding:4px 12px;gap:10px;flex-wrap:nowrap}"),
    "compact desktop header unchanged");
});

await test("item 9: block popup shrunk to its content minimum (330px)", () => {
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // Mingjie 2026-12-23: "Shrink the width of the dialog." The base
  // shell width IS the block popup's width (the one shell rule).
  // Minimum from the widest row, measured in Playwright on the real
  // page at 438px: the function-edit footer (Remapping 168.2 +
  // Delete 60 + Done 54.2 + 2x8 gaps = 298.4 content) + shell
  // padding 24 + border 2 = 324.4 -> 330 with breathing slack.
  assert(css.includes(".blockPopup{position:fixed;z-index:50;width:330px;max-width:calc(100vw - 16px);"),
    "block popup base width 330px, phone viewport cap kept");
  assert(!css.includes("width:438px"), "old 438px popup width gone");
  // Type samples keep their real sizes and the 2-row shared column
  // grid (34 / 88 / 88 / 30 = 254 content, fits the 304 content box).
  assert(css.includes("grid-template-columns:34px 88px 88px 30px"),
    "type row column grid unchanged");
  assert(css.includes(".popSample.tFunction{width:80px;height:22px"),
    "function sample keeps its real 80x22 block size");
  // Function Set dropdown keeps its fixed 118px; the Text field
  // flexes into what remains (178px at 330).
  assert(css.includes(".blockPopup .popSetWrap{flex:none;width:118px"),
    "function set dropdown width unchanged");
  // Sibling popups keep their OWN widths (per-popup, not the shell
  // width): Set 288, Library/Add-Set 408, Download auto.
  assert(css.includes(".blockPopup.setPopup{width:288px"),
    "set popup keeps its own 288px width");
  assert(css.includes(".blockPopup.libPopup{width:408px"),
    "library popup keeps its own 408px width");
  assert(css.includes(".blockPopup.downloadPopup{width:auto"),
    "download menu keeps its auto width");
});

await test("side-group folding: viewer-preference state, chevron header, codec/chart exclusion", () => {
  const js = editorSource();
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const codec = fs.readFileSync(new URL("../js/codec.js", import.meta.url), "utf8");
  const format = fs.readFileSync(new URL("../js/format.js", import.meta.url), "utf8");
  // The folded set follows the pinSort viewer-preference pattern:
  // localStorage, keyed by side key, default all expanded.
  assert(js.includes('storeGet("pinFoldedSides")') &&
    js.includes('storeSet("pinFoldedSides", JSON.stringify([...foldedSides]))') &&
    js.includes("const sideFolded = key => foldedSides.has(key);") &&
    js.includes("function setSideFolded(key, folded)"),
    "folded sides persist as a localStorage viewer preference keyed by side");
  // Exclusion: the fold vocabulary appears in NO serialized
  // format — not the codec, not the JSON writer, never as part
  // state — so a link/JSON built with groups folded is
  // byte-identical to one built expanded, and folding never
  // reaches the renderer (render.js untouched by the concept).
  const render = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  assert(!codec.includes("Folded") && !format.includes("Folded") &&
    !render.includes("Folded") && !js.includes("state.foldedSides") &&
    !js.includes("state.pinFolded"),
    "fold state never enters the codec, the JSON, the part state or the renderer");
  // Header wiring: a chevron on every named header ahead of the
  // fixed name cell; folded rows hidden by class but kept in the
  // DOM (the drag commits read the DOM); a dragged card's fold
  // class follows its destination group (re-pinned 2026-12-24:
  // the drag bundle became the single-card moveDragCard under
  // the simplest-drag rule); adding to a folded group unfolds
  // it; the folded header itself is a drop target.
  assert(js.includes('foldBtn.className = "pinSideFold"') &&
    js.includes('h.className = "pinSideHdr" + (item.folded ? " folded" : "")') &&
    js.includes('drag.classList.toggle("pinFoldedRow", sideFolded(destGrp))') &&
    js.includes("setSideFolded(item.key, false);") &&
    js.includes('card.classList.add("pinFoldedRow")') &&
    css.includes(".pinFoldedRow{display:none}") &&
    css.includes(".pinSideHdr .pinSideFold{") &&
    css.includes(".pinSideHdr.folded .pinSideFold svg{transform:rotate(-90deg)}"),
    "chevron header, DOM-kept hidden rows, add unfolds, dragged card follows the destination fold");
});

await test("item B: cross-side pin drag (unequal split via pkgCustom.sidePins; only the dragged pin moves)", () => {
  const js = editorSource();
  // REWRITTEN (Function 7 P7): the state.sideOrder override is
  // DELETED. A cross-side drag's unequal split now lives where
  // the user's own assignment lives — pkgCustom.sidePins on a
  // Custom part (chartSides reads it through pkgOf) — and a
  // catalogue part's order is its definition's, drag or not.
  const cust = canonicalizeState({ part: "CUST", pkg: "Custom",
    pkgCustom: { pins: 14, bodyW: 7.62, bodyL: 17.78, span: 7.62, pitch: 2.54,
      lead: 0.46, type: "DIP",
      sidePins: [[1, 2, 14, 3], [4, 5, 6, 7, 8, 9, 10, 11, 12, 13]] },
    pins: Array.from({ length: 14 }, (_, i) =>
      ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })) });
  const custSides = chartSides(pkgOf(cust), activePins(cust).filter(p => p.n !== 0));
  assert.deepEqual(custSides.left.map(p => p.n), [1, 2, 14, 3],
    "Custom part: the stored sidePins partition (unequal split) is the chart's");
  assert.deepEqual(custSides.right.map(p => p.n), [4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  // The partition round-trips through canonicalize / JSON /
  // codec — canonicalize stores it in the unified sidePins4
  // form (the legacy sidePins input migrates, as always).
  assert.deepEqual(cust.pkgCustom.sidePins4,
    { top: [], left: [1, 2, 14, 3], right: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13], bottom: [] },
    "canonical keeps the Custom partition (sidePins4 form)");
  assert.deepEqual(parseJsonV1(jsonV1Text(cust)).pkgCustom.sidePins4,
    cust.pkgCustom.sidePins4, "JSON round-trip");
  assert.deepEqual(unpack(pack(cust)).pkgCustom.sidePins4,
    cust.pkgCustom.sidePins4, "codec round-trip");
  assert.notEqual(renderSVG(cust), renderSVG(canonicalizeState(blankPart("DIP-14"))),
    "chart actually follows the cross-side partition");
  // A catalogue part drops a stored override unread.
  const dip = canonicalizeState(blankPart("DIP-14"));
  const withOrder = canonicalizeState({ ...structuredClone(dip),
    sideOrder: [[1, 2, 14, 3], [4, 5, 6, 7, 8, 9, 10, 11, 12, 13]] });
  assert.equal(withOrder.sideOrder, undefined, "sideOrder dropped (P7)");
  assert.deepEqual(chartSides(pkgById("DIP-14"), dip.pins.filter(p => p.n !== 0))
    .left.map(p => p.n), [1, 2, 3, 4, 5, 6, 7], "catalogue split is the definition's");
  // 4-sided catalogue packages: the sides are the perimeter
  // derivation (quadSides) — left 22..28,1..7 · right
  // 21..15,14..8 on a 28-pin part; no override exists.
  const qfn = canonicalizeState(blankPart("QFN-28"));
  const qfnNum = qfn.pins.filter(p => p.n !== 0);
  const qfnDflt = chartSides(pkgById("QFN-28"), qfnNum);
  assert.deepEqual(qfnDflt.left.map(p => p.n),
    [22, 23, 24, 25, 26, 27, 28, 1, 2, 3, 4, 5, 6, 7],
    "QFN-28 default sides are the perimeter derivation (left)");
  assert.deepEqual(qfnDflt.right.map(p => p.n),
    [21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8],
    "QFN-28 default sides are the perimeter derivation (right)");
  // Commit wiring (source guards; behaviour Playwright-verified):
  // the flat-model branch writes the partition exactly when the
  // split is unequal and clears it when a drag rebalances.
  assert(js.includes("pc.sidePins = [leftNs, rightNs];") &&
    js.includes("delete pc.sidePins;"),
    "commitRowDrag keeps an unequal split as pkgCustom.sidePins, clears it when balanced");
  // The simplest-drag rule (Mingjie 2026-12-24 12:35/12:36):
  // only the dragged card moves and adopts the drop group.
  assert(js.includes("function moveDragCard(drag, destGrp, refEl)") &&
    js.includes("moveDragCard(drag, cardGrp, after ? card.nextSibling : card);") &&
    !js.includes("dragBundleFor") && !js.includes("moveDragBundle"),
    "dragover moves only the dragged pin card, adopting the drop group");
});

await test("bundle: Library panel on the shared popup shell, viewport-clamped (Phase 2)", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const js = editorSource();
  // Root cause (carried from the old Examples menu): a static element
  // positioned at right:0 of the #examples span landed off-screen on
  // a phone. The Library panel is built through the shell instead.
  assert(!html.includes('id="examplesMenu"') && !js.includes('$(\"examplesMenu\")') &&
    !css.includes("#examplesMenu{"), "static #examplesMenu element and rules gone");
  // Built through the one shell, like Download/theme/colour.
  assert(js.includes("function openLibraryPanel()") &&
    js.includes('menuKey: "library", align: "right", liveAnchor: true, gap: 6') &&
    js.includes("popupEl._gap = opts.gap ?? null") &&
    js.includes('pop.classList.add("libraryPopup")') &&
    js.includes('if (popupEl?._menuKey === "library") closePopup();'),
    "Library opens via showPopup with menuKey library, toggles on its anchor");
  assert(js.includes('b.textContent = `${c.part} \\u00b7 ${c.pkg}`') &&
    js.includes('c.layer === "Verified" ? " \\u00b7 Verified" : ""'),
    "part rows read part \u00b7 pkg, Verified tag iff layer is Verified");
  assert(js.includes('board: "Dev Boards"') && js.includes('"Multi-vendor"') &&
    js.includes('"Generic"') && js.includes("sortLast: (c.vendor"),
    "plan labels: Dev Boards; generic reads Generic in category view, Multi-vendor (last) in vendor view");
  assert(js.includes('"74xx": "7400 Series"') && js.includes('cd4000: "CD4000 Series"') &&
    js.includes('"usb-uart": "USB UART"') && js.includes('adc: "ADC"') &&
    js.includes('rtc: "RTC"') && js.includes('eeprom: "EEPROM"') &&
    js.includes('rs232: "RS-232"') && js.includes('rs485: "RS-485"') &&
    js.includes('i2c: "I²C"') && js.includes('atmega: "ATmega"') &&
    js.includes('attiny: "ATtiny"') && js.includes('pic16: "PIC16"') &&
    js.includes('regulator: "Voltage Regulator"') &&
    js.includes('reference: "Voltage Reference"') &&
    js.includes('sense: "Power Monitor"') && js.includes('usb: "USB"') &&
    js.includes('silabs: "Silicon Labs"') && js.includes('microchip: "Microchip"') &&
    js.includes('connector: "Connector"') && js.includes('memory: "Memory"'),
    "naming labels: family/vendor maps pin the corrected technical terms (7400 Series, CD4000 Series, USB UART, ADC, Silicon Labs)");
  assert(js.includes('storeGet("libGroupBy")') &&
    js.includes('storeSet("libGroupBy", mode)') &&
    js.includes("const libOpen = new Set()"),
    "grouping persists in localStorage; tree collapsed by default");
  assert(!html.includes('id="browseLibrary"') && !js.includes('$("browseLibrary")'),
    "Share-step Browse Library button and popup gone — one library surface");
  // Shell clamp, once, for every menu popup: width/height capped to
  // the viewport minus the 8px margins, internal scroll when capped,
  // and positionPopup's final top clamp.
  assert(js.includes('if (popupEl._menuKey) {') &&
    js.includes('popupEl.style.maxWidth = (innerWidth - 16) + "px";') &&
    js.includes('popupEl.style.overflowY = "auto";') &&
    js.includes("Math.min(\n    chosenTop, innerHeight - h - 8)"),
    "positionPopup caps every menu to the viewport and clamps its top");
  assert(css.includes(".blockPopup.libraryPopup{font-size:12px;width:320px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);overflow-y:auto;"),
    "library popup viewport-capped with internal scroll");
  assert(css.includes(".libModeBtn{width:28px;height:28px;"), "two-icon grouping switch is 28x28");
  assert(css.includes(".libBrowse button{text-align:left;background:transparent;color:var(--ink)"),
    "tree buttons ink-coloured");
});

await test("bundle: unified nav — U3 centred stacked brand + U4 overlay menu on phone", () => {
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const app = editorSource();
  // Approved prototypes (Mingjie 2026-12-23): ONE element order at
  // every width and mode (brand -> titleSpec -> actions, the DOM
  // order); narrow shows the U3 stacked brand (PINOUT over Atlas,
  // centred) and hides the actions behind the U4 menu button,
  // which opens them as a popup-shell overlay (the in-flow row
  // shipped first was replaced the same day: it shifted the chart).
  const block = `@media(max-width:600px){
  header{padding:4px 8px;gap:6px;row-gap:4px;position:relative}
  .brand{order:1}
  #brandMark{display:none}
  #brandMarkStacked{display:flex}
  .navDiv{display:none}
  .titleSpec{order:2;flex:1 1 0;min-width:0}
  #navMenuBtn{order:3;display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;min-width:38px;padding:0}
  header .navRight{display:none}
  button.navBtn{min-width:30px;padding:0 5px}
  button.navLabel{padding:0 7px}
  .navSep{display:none}
  .navSpec{display:block}
  #query{position:absolute;top:calc(100% + 6px);left:8px;right:8px;width:auto;`;
  assert(css.includes(block), "unified phone header block present verbatim after the existing 600px header block");
  assert(css.indexOf(block) > css.indexOf(".navRight{flex:1 1 100%;flex-wrap:wrap}"),
    "unified phone block comes after (and so overrides) the earlier wrap block");
  // Wide: the stacked mark and the menu button never appear; the
  // one-line brand is the only mark.
  assert(css.includes("#brandMarkStacked{display:none}") && css.includes("#navMenuBtn{display:none}"),
    "stacked brand + menu button hidden outside the <=600px query");
  // Spec line on phone: the <=820px hide stays for tablets, the
  // later <=600px display:block wins on phones.
  assert(css.includes("@media(max-width:820px){\n  .navSpec{display:none}") &&
    css.indexOf(".navSpec{display:block}") > css.indexOf(".navSpec{display:none}"),
    "navSpec hidden <=820px but restored on phone by the later rule");
  // Search opened drops below the header as a full-width overlay.
  assert(css.includes("border-radius:8px;box-shadow:0 10px 30px var(--shadow)}"),
    "search overlay styling present");
  // Desktop header untouched: base rules byte-identical.
  assert(css.includes("header{padding:4px 12px;gap:10px;flex-wrap:nowrap}") &&
    css.includes("button.navBtn{height:34px;min-width:34px;padding:0 7px;") &&
    css.includes("button.navLabel{font-weight:600;padding:0 9px}"),
    "desktop header rules unchanged (all narrow rules are inside the <=600px query)");
  // HTML: stacked-mark span beside the one-line mark, menu button
  // between titleSpec and the nav it controls, collapsed by default.
  assert(html.includes('<span id="brandMark" aria-hidden="true"></span><span id="brandMarkStacked" aria-hidden="true"></span>'),
    "stacked brand span sits inside .brand next to the one-line mark");
  assert(html.includes('id="navMenuBtn"') && html.includes('aria-expanded="false"') &&
    html.includes('aria-controls="navRight"') && html.includes('<nav class="navRight" id="navRight"'),
    "menu button present, collapsed, wired to #navRight");
  assert(html.indexOf('id="navMenuBtn"') > html.indexOf('class="titleSpec"') &&
    html.indexOf('id="navMenuBtn"') < html.indexOf('id="navRight"'),
    "DOM order is brand -> titleSpec -> menu -> actions at every width");
  // JS: both marks rendered from brand.js; the menu is a view-only
  // popup-shell overlay — the real #navRight moves into the popup
  // and returns to the header on close.
  assert(app.includes('brandStackedGroup(1, 0, fs, { ink: "currentColor", hole: "var(--card)" })') &&
    app.includes('$("brandMarkStacked").innerHTML'), "stacked lockup rendered into the narrow span");
  assert(app.includes('menuKey: "navMenu", align: "right", liveAnchor: true, gap: 6,') &&
    app.includes('pop.classList.add("navMenuPopup")') &&
    app.includes("pop.appendChild(navRight)") &&
    app.includes("header.appendChild(navRight)"),
    "menu button opens #navRight in the popup shell and restores it on close");
  assert(app.includes('popupEl?._menuKey === "navMenu" ? closePopup() : openNavMenu()'),
    "menu button toggles the overlay through the shell");
  assert(app.includes("e.composedPath().find(n => n instanceof HTMLButtonElement)"),
    "delegated close finds the clicked button via composedPath (innerHTML-replacing buttons)");
  assert(app.includes("header.appendChild(q); searchParked = true;") &&
    app.includes("highlightWrap.appendChild(q)") && app.includes("const unparkSearch"),
    "Highlight parks the search field as a header child and re-fires (in-popup open cannot survive the close)");
  assert(app.includes('popupEl?.contains($("examples")) ? $("navMenuBtn") : $("examples")') &&
    app.includes('popupEl?.contains(dlBtn) ? $("navMenuBtn") : dlBtn'),
    "Examples / Download fall back to the menu-button anchor from inside the overlay");
  assert(app.includes('matchMedia("(max-width:600px)")') &&
    !app.includes("navOpen") && !css.includes("navOpen"),
    "breakpoint cross closes the menu; the in-flow navOpen mechanism is gone");
  // Popup chrome: the download menu's species, plus the row rule
  // that keeps the moved nav a single flex row inside the panel.
  assert(css.includes(".blockPopup.navMenuPopup{width:auto;border-radius:10px;") &&
    css.includes(".navMenuPopup .navRight{display:flex;align-items:center;gap:2px;flex:none;flex-wrap:nowrap}"),
    "nav menu popup chrome + in-panel row rule present");
  // The menu is view behaviour only: no codec/format/data trace.
  for (const f of ["../js/codec.js", "../js/format.js", "../js/data.js"]) {
    const src = fs.readFileSync(new URL(f, import.meta.url), "utf8");
    assert(!src.includes("navMenu") && !src.includes("navMenuBtn"), f + " carries no menu state");
  }
  // Stacked geometry: Atlas centred under PINOUT — the Atlas run's
  // first letter x = (PINOUT em - Atlas em) / 2 * fs from the PINOUT
  // run's start, and the stack is 2fs + 1.6 tall.
  const g = brandStackedGroup(0, 0, 10, {});
  const xs = [...g.matchAll(/<text x="([\d.-]+)"/g)].map(m => +m[1]);
  assert.equal(xs.length, 9, "stacked mark has 4 PINOUT + 5 Atlas letters");
  assert.equal(xs[0], 0, "PINOUT starts at the block's left edge");
  assert(Math.abs(xs[4] - (BRAND_PINOUT_EM - BRAND_ATLAS_EM) * 10 / 2) < 0.06,
    "Atlas centred: first Atlas letter at half the width difference");
  assert(Math.abs(brandStackW(13.7) - 59.4) < 0.1 && Math.abs(brandStackH(13.7) - 29) < 0.001,
    "at the shipped fs the block is the prototype's 59.4 x 29");
  // The one-line brandGroup output is unchanged by the refactor.
  assert(brandGroup(0, 0, 10, {}).includes('data-brand-mark="1"'), "one-line group keeps its marker");
});

await test("item E: overlay control refinements — shared row spacing, Centre in Move row, slider steppers", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const app = editorSource();
  const imgSec = html.slice(html.indexOf('stepTitle">Image Overlay'),
    html.indexOf('stepTitle">Function Sets'));
  const summary = imgSec.slice(0, imgSec.indexOf("</summary>"));
  // 1. ONE shared spacing value: --rowGap 10px drives the section
  // direct-child margin AND the nested row stacks (overlay, header
  // config, custom package) — no overlay-only spacing rule.
  assert(css.includes(":root{--ctlMax:448px;--rowGap:10px}") &&
    css.includes("details.step>*:not(summary){margin:0 0 var(--rowGap)!important}") &&
    css.includes("#imageCfg,#imgControls,#headerCfg{display:flex;flex-direction:column;gap:var(--rowGap)}") &&
    css.includes("#customPkg{display:flex;flex-direction:column;gap:var(--rowGap)}"),
    "shared --rowGap:10px for section children + every nested control-row stack");
  // 2. Centre is part of the Move control: inside the Move row,
  // gone from the title bar; Flip X / Flip Y stay in the title bar.
  assert(!summary.includes("imgCentreBtn") &&
    summary.includes('id="imgFlipXBtn"') && summary.includes('id="imgFlipYBtn"'),
    "title bar keeps Flip X / Flip Y only — Centre is gone from it");
  const moveRow = imgSec.slice(imgSec.indexOf('id="imgMoveRow"'),
    imgSec.indexOf('id="imgScaleRow"'));
  assert(moveRow.includes('id="imgCentreBtn"') && moveRow.includes('id="imgPtX"') &&
    moveRow.includes('id="imgPtY"') && moveRow.includes("imgMoveWrap"),
    "Centre button sits in the Move row beside the X/Y fields");
  assert(app.includes('$("imgCentreBtn").addEventListener("click"') &&
    app.includes("offsetX: 0, offsetY: 0, ptX: 0, ptY: 0 }); });"),
    "Centre still resets Move to 0 (scale / stretch kept)");
  // 3. Fine steppers: one reusable pattern, − / + at both ends of
  // the Scale AND Stretch Y sliders, stepping exactly 1 percent.
  for (const id of ["imgScaleMinus", "imgScalePlus", "imgScaleYMinus", "imgScaleYPlus"])
    assert(imgSec.includes(`id="${id}"`) && imgSec.includes('class="sliderStep"'),
      `stepper ${id} present with the shared .sliderStep pattern`);
  const scaleRow = imgSec.slice(imgSec.indexOf('id="imgScaleRow"'), imgSec.indexOf('id="imgStretchRow"'));
  assert(scaleRow.indexOf("imgScaleMinus") < scaleRow.indexOf("imgScaleRange") &&
    scaleRow.indexOf("imgScaleRange") < scaleRow.indexOf("imgScalePlus"),
    "Scale steppers flank the slider (left −, right +)");
  assert.equal(app.split("function bindPctSteppers(").length - 1, 1,
    "bindPctSteppers is defined exactly once (one reusable pattern)");
  assert(app.includes('bindPctSteppers("imgScaleMinus", "imgScalePlus"') &&
    app.includes('bindPctSteppers("imgScaleYMinus", "imgScaleYPlus"') &&
    app.includes("function bindPctSteppers(minusId, plusId, get, set, min = 10, max = 400)") &&
    app.includes("Math.min(max, Math.max(min, Math.round((cur + dir) * 10) / 10))"),
    "both sliders use the shared stepper helper, 1-percent step, 10..400 default clamp");
});

await test("bundle: overlay opacity control set + Move-row cleanup (Mingjie 2026-12-23)", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const app = editorSource();
  const imgSec = html.slice(html.indexOf('stepTitle">Image Overlay'),
    html.indexOf('stepTitle">Function Sets'));
  // 1. Opacity has the SAME control set as Scale / Stretch Y:
  // − / slider / + / % field, in that order, in an .imgScaleWrap.
  const opRow = imgSec.slice(imgSec.indexOf('id="imgOpacityRow"'));
  assert(opRow.includes("imgScaleWrap") &&
    opRow.indexOf("imgOpacityMinus") < opRow.indexOf("imgOpacityRange") &&
    opRow.indexOf("imgOpacityRange") < opRow.indexOf("imgOpacityPlus") &&
    opRow.indexOf("imgOpacityPlus") < opRow.indexOf('id="imgOpacity"'),
    "Opacity row: steppers flank the slider, % field last (the Scale pattern)");
  assert(opRow.includes('id="imgOpacityRange" type="range" min="0" max="100" step="1"') &&
    opRow.includes('id="imgOpacity" type="number" min="0" max="100" step="1"'),
    "Opacity slider and field are integer percent, 0..100");
  assert(app.includes('bindNumField($("imgOpacity"), { unit: "%"') &&
    app.includes('$("imgOpacityRange").addEventListener("input"') &&
    app.includes('bindPctSteppers("imgOpacityMinus", "imgOpacityPlus"') &&
    app.includes('updateImage({ opacity: v / 100 }), 0, 100);') &&
    app.includes('syncCtl($("imgOpacityRange"), { value: Math.round((im.opacity ?? 1) * 100) }'),
    "opacity field / slider / steppers all wired on the shared patterns, model stays 0..1, steppers clamp 0..100");
  // 2. Move unit appears exactly once: in the fields (the helper's
  // pt suffix); the column headers are plain X / Y.
  assert(imgSec.includes("<span>X</span><span>Y</span>") &&
    !imgSec.includes("<span>X (pt)</span>") && !imgSec.includes("<span>Y (pt)</span>") &&
    app.includes('bindNumField($(id), { unit: "pt"'),
    "Move headers read X / Y; the pt unit lives in the fields only");
  // 3. The hint under Move is gone from markup, script and style.
  assert(!html.includes("imgMoveHint") && !app.includes("imgMoveHint") &&
    !css.includes("imgMoveHint") && !html.includes("+X right, +Y up"),
    "no move hint anywhere (Mingjie: let user find out)");
  // 4. Cluster order: Marking, Move, Scale, Stretch Y, Opacity.
  const order = ['id="imgMarking"', 'id="imgMoveRow"', 'id="imgScaleRow"',
    'id="imgStretchRow"', 'id="imgOpacityRow"'].map(s => imgSec.indexOf(s));
  assert(order.every(i => i > -1) &&
    order.every((v, i) => i === 0 || v > order[i - 1]),
    "section order: Marking < Move < Scale < Stretch Y < Opacity");
});

await test("bundle: unify-move — one Pins-editor row-move model for every package", () => {
  const data = fs.readFileSync(new URL("../js/model.js", import.meta.url), "utf8");
  const render = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  const app = editorSource();
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // One side model: quadSides is the single perimeter derivation,
  // chartSides routes quad packages to it and honours a complete
  // sideOrder on them (no sides!==4 carve-out remains anywhere).
  // Stage 2 re-pin (2026-12-25): the no-carve-out assertion is scoped
  // to chartSides itself — footprintBox now also lives in model.js
  // and legitimately tests pkg.sides !== 4 for tab geometry (a data
  // test in the footprint solver, not a side-model carve-out).
  const chartSidesSrc = data.slice(data.indexOf("export function chartSides"),
    data.indexOf("\n}\n", data.indexOf("export function chartSides")));
  // RE-PINNED (Function 7 P7): chartSides takes no override at
  // all — the derivation is the only order a catalogue package
  // has.
  assert(data.includes("export function quadSides(pkg, numbered)") &&
    data.includes("if (pkg.sides === 4) return quadSides(pkg, numbered);") &&
    !chartSidesSrc.includes("pkg.sides !== 4") &&
    !chartSidesSrc.includes("if (sideOrder)") &&
    !chartSidesSrc.includes(", sideOrder)"),
    "chartSides: quad derivation, no override, no quad carve-out");
  // Editor grouping: editorSides never returns null — every
  // package groups into the chart's Left/Right sides.
  assert(render.includes("export function editorSides(state)") &&
    !render.includes("return null;\n  const numbered = activePins(state)"),
    "editorSides groups every package (no ungrouped fallback)");
  assert(!render.includes('["QFN", "QFP"].includes(pkg.id)) return null'),
    "editorSides quad exclusion gone");
  // The chart's quad branch consumes chartSides' sequences and
  // only inserts the Pin 0 centre row (no private re-derivation).
  assert(!render.includes("const seq = (a, b)"),
    "renderSVG no longer re-derives the quad sequences inline");
  // Commit (RE-PINNED, Function 7 P7): band-view drags route to
  // commitBandDrag, which writes the Custom part's own
  // assignment (pkgCustom.sidePins4) and does nothing for
  // catalogue parts; the two-band row commit keeps the flat
  // model for the families that already used it.
  assert(app.includes("if (editorBands(state)) return commitBandDrag(wrap);") &&
    app.includes("pc.sidePins4 = rotateSides(seqs, -k);"),
    "commitRowDrag routes band drags to the assignment commit (P7; B15: stored un-turned)");
  // A stored quad override is dropped unread (P7): the chart is
  // the derivation's, byte-identical with or without it.
  const qfn = canonicalizeState(blankPart("QFN-28"));
  qfn.orient = 1;
  const swapped = [[23, 22, 24, 25, 26, 27, 28, 1, 2, 3, 4, 5, 6, 7],
                   [21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8]];
  const withOrder = canonicalizeState({ ...structuredClone(qfn), sideOrder: swapped });
  withOrder.orient = 1;
  assert.equal(withOrder.sideOrder, undefined, "quad override dropped (P7)");
  assert.equal(renderSVG(withOrder), renderSVG(qfn),
    "chart is the derivation's, override or not (P7)");
  // Row geometry: one construction for every family — 8px left
  // inset on pin rows, uniform 22px function chips, no top
  // padding on the number column. Vertical alignment: the
  // unify-move top anchor (flex-start rows/wrap) was replaced
  // 2026-12-23 by the centring construction — the 28px row unit
  // top-anchored the 22px pill/blocks 3.5px high (Mingjie:
  // "the func block and pin field are not vertically
  // centered"); the fnRow and the wrap now centre their
  // children and the number column centres its pill.
  assert(css.includes(".pinCard{padding-left:8px}") &&
    css.includes(".pinNum{padding-top:0;justify-content:center}") &&
    css.includes(".fnRow{align-items:center}") &&
    css.includes(".funcWrap{align-items:center}") &&
    css.includes(".pinRows .fnRow .funcWrap .fnChip{height:22px;min-height:22px}"),
    "pin row geometry: left inset + pill alignment construction");
});

await test("bundle: Pins rows vertical centring + gap cluster width (Mingjie 2026-12-23)", async () => {
  // Mingjie (screenshot of the Pins editor): "the func block
  // and pin field are not vertically centered, fix it" and the
  // Gap control "should not stretch as wide as the column, make
  // it shorter, and add some space on left". Measured root
  // cause (real page, ESP32): the row unit is 28px (fnRow
  // minimum / row tools) while the pill and function chips are
  // 22px and the badge column 26px — the top-anchor
  // construction (flex-start rows and wrap, number column
  // stacking from its top, grip glyph on a 6px top padding)
  // parked them high by half the slack: pill/blocks/comments
  // −3.5px, badges −1.5px, grip glyph ≈−2px vs the row centre.
  // The fix centres by construction (asserted in the
  // unify-move test above); here: the grip joins the same
  // construction and the gap cluster sizes to its content.
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  assert(css.includes("display:flex;align-items:center") &&
    !css.includes(".pinGrip{cursor:grab;color:var(--muted);font-size:13px;line-height:1;padding:6px"),
    "grip glyph centred by flex alignment, no top-padding anchor");
  // Offset control in an offset card (B27): the pair segment
  // sizes to its content instead of flex:1 stretch, flowing
  // left after the Spacing icon and the "Offset" word — no
  // label span, no 70px start (B25's construction and B8's
  // single-mm cluster are both superseded).
  assert(css.includes(".offsetCard .offsetPairSeg{flex:0 1 auto}") &&
    css.includes(".offsetPairSeg{flex:1 1 auto;min-width:0"),
    "offset control: content width in cards, plain left flow (B27)");
});

await test("bundle: pins header icons — sort toggle (123 / Sides) + Remap/EP icon toggles", () => {
  const app = editorSource();
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // --- the sort toggle: one pill, glyph + the current order's mark.
  assert(html.includes('id="pinSortBtn" class="pinSortBtn"'),
    "sort toggle sits in the Pins header");
  assert(app.includes("const PIN_SORT_GLYPH = {") &&
    app.includes('`<span>${num ? "123" : "Sides"}</span>`'),
    "face = glyph + the order's mark (123 / Sides), never icon-only");
  assert(app.includes('btn.setAttribute("aria-pressed", String(num))') &&
    app.includes('num ? "by pin number" : "grouped by side, top to down"'),
    "aria-pressed marks Number; tooltip names the current order + the tap");
  assert(css.includes(".hdrOpts .pinSortBtn{"), "pill styling in the header species");
  // Viewer preference only: localStorage pinSort via the
  // safe-storage helper (audit #7; the openSection / panelW
  // pattern); the word pinSort exists nowhere
  // in the state pipeline or the renderer, so it can never leak
  // into state, the JSON or a share link.
  assert(app.includes('storeGet("pinSort")') &&
    app.includes('storeSet("pinSort", pinSort)'),
    "pinSort persists as a viewer preference");
  for (const f of ["data", "format", "codec", "render"]) {
    const src = fs.readFileSync(new URL(`../js/${f}.js`, import.meta.url), "utf8");
    assert(!src.includes("pinSort"), `pinSort never enters js/${f}.js (state/codec/render)`);
  }
  // --- the two orders, on the real side model the editor consumes
  // (editorSides -> pinGroups). L/R IS this grouped band view.
  const seq = st => { const s = editorSides(st);
    return { L: s.left.map(p => p.n), R: s.right.map(p => p.n) }; };
  const ch592 = canonicalizeState(structuredClone(byPart("CH592F")));
  assert.deepEqual(seq(ch592), { L: [22,23,24,25,26,27,28,1,2,3,4,5,6,7],
    R: [21,20,19,18,17,16,15,14,13,12,11,10,9,8] },
    "Sides (CH592F): band order — Left 22-28 then 1-7, Right mirrored");
  const lm358 = canonicalizeState(structuredClone(byPart("LM358")));
  assert.deepEqual(seq(lm358), { L: [1,2,3,4], R: [8,7,6,5] },
    "Sides (LM358): Left 1-4, Right mirrored 8-5");
  const pi = canonicalizeState(structuredClone(byPart("Raspberry Pi GPIO")));
  const piSeq = seq(pi);
  assert.deepEqual(piSeq.L, Array.from({ length: 20 }, (_, i) => 2 * i + 1),
    "Sides (Pi): odd column ascending");
  assert.deepEqual(piSeq.R, Array.from({ length: 20 }, (_, i) => 2 * i + 2),
    "Sides (Pi): even column ascending");
  // Number order = the app's transform over the same groups: merge
  // copies (flatMap) and sort ascending by n. Pin 0 is rendered
  // ahead of the list by buildPins and never joins the sequence.
  assert(app.includes("pinGroups().flatMap(g => g.pins)") &&
    app.includes(".sort((a, b) => a.n - b.n)"),
    "Number view merges copies of the groups and sorts by n");
  for (const [st, n] of [[ch592, 28], [lm358, 8], [pi, 40]]) {
    const before = seq(st);
    const merged = [...before.L, ...before.R].sort((a, b) => a - b);
    assert.deepEqual(merged, Array.from({ length: n }, (_, i) => i + 1),
      `Number view: one ungrouped list 1-${n}`);
    assert.deepEqual(seq(st), before,
      "non-mutation: the band order survives the merge+sort");
  }
  // Fixed directions (2026-12-25): displayGroups never flips a
  // group; the Number branch merges the unflipped groups.
  assert(app.includes("function displayGroups()") &&
    app.includes("return pinGroups();"),
    "displayGroups returns the groups unflipped (fixed directions, 2026-12-25)");
  // Grips: pin rows arm only for grouped rows outside Number
  // mode (and never on catalogue parts, P7/Q9); sequence offset
  // cards arm only for governed Custom parts.
  assert(app.includes('(item.key === "L" || item.key === "R") && !pinSortSorted()'),
    "pin-row grips inert in Number mode");
  assert(app.includes("if (!ro && seqCustom()) armCardDrag(wrap, row, grip);"),
    "offset-card grips arm only for governed Custom parts (P7)");
  assert(app.includes("isCataloguePart()"),
    "catalogue pin rows render the inert grip (Q9)");
  // Number mode hides the grips outright (Mingjie 2026-12-23):
  // one mode class on the wrap, one CSS rule — no per-card
  // conditionals, and L/R grip geometry untouched.
  assert(app.includes('wrap.classList.toggle("pinsNumber", pinSortSorted())'),
    "Number mode: one mode class on the pinBuilder wrap");
  assert(css.includes("#pinBuilder.pinsNumber .pinGrip{display:none}"),
    "Number mode: grips hidden by one CSS rule");
  // --- Remap / EP icon faces (glyphs per the prototype NOTE).
  assert(html.includes('<path d="M4 7h12.5"/><path d="M13.8 4.3 16.5 7l-2.7 2.7"/>'),
    "Remap glyph: two opposing swap arrows");
  assert(html.includes('<path d="M9.25 3.9v2.6M14.75 3.9v2.6M9.25 17.5v2.6M14.75 17.5v2.6M3.9 9.25h2.6M3.9 14.75h2.6M17.5 9.25h2.6M17.5 14.75h2.6"/><rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/><rect x="9.7" y="9.7" width="4.6" height="4.6" fill="currentColor" stroke="none"/>'),
    "EP glyph: 2 lead ticks per side + package outline + filled centre pad");
  assert(app.includes('$("noRemapView").classList.toggle("on", view === "full")') &&
    app.includes('syncCtl($("epToggle"),'),
    "icon state = .on + aria-pressed (the hdrCircle treatment; EP via the one sync mechanism)");
  assert(app.includes('{ hidden: !pin0Defined(), on: !!state.ep, aria: "pressed" }'),
    "EP icon hides itself (no wrap span) when there is nothing to show");
  assert(app.includes('state.ep = $("epToggle").getAttribute("aria-pressed") !== "true";'),
    "EP click handler reads aria-pressed");
});

await test("bundle: mobile popups — ears pointer-only, actions in the one popup, strict centring, 350 floor; nav-menu anchor + keyboard top-anchor (2026-12-24)", () => {
  const app = editorSource();
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // A. Root cause: the hover:none rule forced EVERY badge's ears
  // to display:flex permanently on any phone (present since before
  // the 2026-12-23 queue run — not a regression). Badge ears are
  // now a hover-capable-pointer affordance only; function-block
  // touch zones (.stripBlock) keep their always-shown design.
  assert(css.includes("@media(hover:none){.stripBlock .blkZone{display:flex}}"),
    "hover:none shows function-block zones only — badge ears removed from it");
  assert(!css.includes(",.badgeEars .blkZone{display:flex}"),
    "badge ears are never forced on by the hover:none rule");
  assert(css.includes("@media(hover:hover){.badgeEars:hover{z-index:6}\n.badgeEars:hover .blkZone,.badgeEars:focus-visible .blkZone{display:flex}}"),
    "badge ear reveal gated to hover-capable pointers");
  // No new popup (Mingjie 2026-12-23): the prototype's badge
  // actions menu is NOT shipped — no menu function, no menu CSS,
  // no touch routing hook.
  assert(!app.includes("openBadgeMenu") && !app.includes("touchActions") &&
    !app.includes("badgeMenuPopup") && !css.includes("badgeMenuPopup"),
    "no badge actions menu — the existing block popup does all actions");
  // Duplicate joins Delete inside the existing block popup foot
  // (badges and function blocks share that popup), cloning the
  // saved block exactly like the desktop ear.
  assert(app.includes('dup.className = "popDup"; dup.textContent = "Duplicate";') &&
    app.includes("pin.rows[ri].splice(ci + 1, 0, structuredClone(block))"),
    "block popup foot gains Duplicate beside Delete");
  assert(css.includes(".popDup{background:var(--card);color:var(--ink);border-color:var(--line)}"),
    "Duplicate is the neutral card button in the popup foot");
  // B. Strict centring at <=600px: positionPopup centres on BOTH
  // axes of the visual viewport; the box is capped to the visual
  // viewport minus the 8px margins (taller -> top-anchored at the
  // margin by the centring math, internal scroll). Two ruled
  // exceptions (Mingjie 2026-12-24, the "mobile bundle: ears"
  // test below): the nav menu overlay hangs top-right below the
  // nav bar instead of centring, and with the software keyboard
  // open the popup top-anchors inside the visible region.
  assert(app.includes("const vw = vv?.width ?? innerWidth, vh = vv?.height ?? innerHeight;") &&
    app.includes("if (vw <= 600) {") &&
    app.includes('popupEl.style.maxWidth = (vw - 16) + "px";') &&
    app.includes('popupEl.style.left = (vx + Math.max(8, (vw - w) / 2)) + "px";') &&
    app.includes('popupEl.style.top = (vy + (kbOpen ? 8 : Math.max(8, (vh - h) / 2))) + "px";'),
    "positionPopup centres strictly on both axes of the visual viewport at <=600px (nav-menu + keyboard exceptions aside)");
  // C. Section floor 350 (Mingjie: not the prototype's 344):
  // panel min-width, splitter clamp, saved-width re-clamp; phone
  // main side padding 5px so a 360px phone shows 350 whole.
  assert(css.includes("#panel{overflow:visible;min-width:350px}"),
    "panel floor is 350px in the single-column layout");
  assert(css.includes("@media(max-width:600px){main{padding-left:5px;padding-right:5px}}"),
    "phone main side padding compresses to 5px per side");
  assert(app.includes("Math.max(350, Math.min(1000, +saved || 460))") &&
    app.includes("Math.max(350, innerWidth - e.clientX - 18)"),
    "splitter clamp and saved-width re-clamp use the 350 floor");
  assert(!app.includes("Math.max(320, innerWidth - e.clientX - 18)") &&
    !css.includes("min-width:344px"),
    "the old 320 clamp and the prototype's 344 floor are gone");
});

await test("rollout: degree control is the native select; marking terminology sweep", () => {
  const app = editorSource();
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  // The degree list: one native select, options built per class
  // (8 x 45° for quads, 4 x 90° otherwise); no Rotate button and
  // no family toggle remain in the sides row.
  assert(html.includes('<select id="orientSel"'), "degree list is the native select");
  assert(app.includes("? (dims && dims[0] !== dims[1] ? [0, 2, 4, 6] : [0, 1, 2, 3, 4, 5, 6, 7])") &&
    app.includes("degSel.innerHTML = steps.map(i =>"),
    "options listed per package class (square quads 0-315 by 45, rectangular quads even steps only — the L=W rule, others 0-270 by 90)");
  assert(app.includes('$("orientSel").addEventListener("change", () => setOrient(+$("orientSel").value));'),
    "degree list writes state.orient via setOrient");
  assert(!html.includes('id="rotateBtn"') && !app.includes('$("rotateBtn")'),
    "no Rotate button remains");
  assert(app.includes('["silk","Marking","silkFs",0]'), "Fonts row label is Marking");
  // Terminology (amendment 4): the word is "marking" in every
  // shipped string and doc — the format identifiers (silkRot,
  // silkFs, silkRotate id) keep their frozen names by design.
  const files = ["js/app.js", ...EDITOR_FILES.slice(1).map(f => "js/" + f), "js/data.js", "js/model.js", "js/format.js", "js/render.js", "js/codec.js",
    "css/style.css", "index.html", "README.md", "docs/data-format.md", "docs/pinout-atlas-v1.schema.json"];
  for (const f of files) {
    const src = fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
    assert(!/silkscreen/i.test(src), f + ": no 'silkscreen' — the word is marking");
  }
});

await test("bundle: share redesign — nav Import, 3+3 grid, submission guide link, capped message bar, ctlMax 448, full-res link choice", async () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const js = editorSource();
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // Import: the Open JSON button + file input live in the nav,
  // between + New and Library (a direct .navRight child, so it
  // rides the narrow menu and read-only hiding like + New).
  const nav = html.slice(html.indexOf('id="navRight"'), html.indexOf('id="shareStep"'));
  assert(nav.indexOf('id="newBtn"') < nav.indexOf('id="openJson"') &&
    nav.indexOf('id="openJson"') < nav.indexOf('id="examplesBtn"'),
    "Import sits between + New and Library in the nav");
  assert(html.includes('id="openJson" class="btn btn--md navBtn navLabel"') &&
    html.includes(">Import</button>") && js.includes('$("openJson").addEventListener("click"'),
    "Import is the same openJson button, nav-styled, still wired");
  // Share grid: two columns — left Copy Editor Link / Copy
  // Read-Only Link / Library Submission, right the 3 downloads.
  // (DOM order fills the 2-col grid row-wise.)
  const grid = html.slice(html.indexOf('class="shareGrid"'), html.indexOf('id="shareImg"'));
  const gridOrder = ["copyLink", "dlSvg", "copyReadOnly", "dlPng", "prepareSubmission", "dlJson"]
    .map(id => grid.indexOf(`id="${id}"`));
  assert(gridOrder.every((v, i) => v >= 0 && (i === 0 || v > gridOrder[i - 1])),
    "share grid source order yields the 3-left / 3-right columns");
  assert(!grid.includes('id="openJson"'), "Open JSON no longer in the Share grid");
  // Library Submission: a link to the in-repo guide, not a download.
  assert(grid.includes('<a id="prepareSubmission" href="https://github.com/limingjie/Pinout-Atlas/blob/main/docs/library-submission.md" target="_blank" rel="noopener">Library Submission</a>'),
    "Library Submission is an anchor to docs/library-submission.md");
  assert(!html.includes("Prepare Library Submission") &&
    !js.includes('$("prepareSubmission").addEventListener'),
    "the old Prepare download behaviour is gone");
  assert(css.includes(".shareGrid a{display:flex;align-items:center;justify-content:center"),
    "the submission anchor carries the grid button styling");
  const guide = fs.readFileSync(new URL("../docs/library-submission.md", import.meta.url), "utf8");
  assert(guide.includes("# Submitting a Part to the Library") &&
    guide.includes("gen-library-index.mjs") && guide.includes("CC0-1.0"),
    "the submission guide ships in docs/");
  const contrib = fs.readFileSync(new URL("../CONTRIBUTING.md", import.meta.url), "utf8");
  assert(contrib.includes("docs/library-submission.md") &&
    !contrib.includes("Prepare Library Submission"),
    "CONTRIBUTING points at the guide, not the removed button");
  // Message bar + status follow the shared max control size.
  assert(css.includes("#shareImgMsg{max-width:calc(var(--ctlMax) + 68px)}") &&
    css.includes("#shareStep #status{max-width:calc(var(--ctlMax) + 68px)}"),
    "share message bar capped at --ctlMax + 68px");
  assert(css.includes(":root{--ctlMax:448px;--rowGap:10px}"), "max control size lifted 400 -> 448");
  // Full-resolution choice: offered exactly when the original fits
  // the format's 60,000-char image.link cap; Auto untouched.
  assert(html.includes('<option value="orig">Original — full resolution</option>'),
    "the select offers Original — full resolution");
  assert(js.includes("const LINK_IMAGE_CAP = 60000") && js.includes("const LINK_LIMIT = 16000") &&
    js.includes("origFits") && js.includes("fullRes: true") && js.includes('warn = "orig" + origWhy') &&
    js.includes("origWhy === \"cap\"") && js.includes("origWhy === \"svg\"") &&
    js.includes("can't ride in a link") &&
    js.includes('totals.find(t => t.total <= LINK_LIMIT)') &&
    js.includes("linkImgSeq") && js.includes("if (mySeq !== linkImgSeq) return;"),
    "app.js: cap constant, fit test, budget bypass branch, cap + SVG no-offer reasons; Auto still budget-bound; refresh sequenced (newest run writes)");
  // Behavioural branches at the format layer (encodeState is the
  // ground truth app.js consults): the ESP32's real 18,211-char
  // original fits and round-trips at full resolution...
  // Image migration (2026-12-27): both parts below now carry a
  // sibling src in the library, so their embedded states are
  // reconstructed from the sibling files' bytes — byte-identical
  // to the pre-migration data (SHA-256 proven in the build
  // record), so the measured lengths stand exactly as before.
  const embeddedFromSibling = (partName, rel) => {
    const raw = structuredClone(byPart(partName));
    const bytes = fs.readFileSync(new URL("../" + rel, import.meta.url));
    raw.image = { ...raw.image,
      data: "data:image/webp;base64," + bytes.toString("base64") };
    delete raw.image.src;
    return canonicalizeState(raw);
  };
  const esp = embeddedFromSibling("ESP32-WROOM-32",
    "library/board/espressif/ESP32-WROOM-32--Custom.webp");
  assert.equal(esp.image.data.length, 18211, "ESP32 original is the measured 18,211 chars");
  const fitState = { ...esp, image: { ...esp.image, link: esp.image.data } };
  const fitBack = await decodeState(await encodeState(fitState));
  assert.equal(fitBack.image.data, esp.image.data,
    "fit branch: a link can carry the ESP32 original at full resolution");
  // ...the cap boundary is exactly 60,000 chars...
  const atCap = { ...esp, image: { ...esp.image,
    link: "data:image/webp;base64," + "A".repeat(60000 - 23) } };
  await encodeState(atCap);
  const overCap = { ...esp, image: { ...esp.image,
    link: "data:image/webp;base64," + "A".repeat(60001 - 23) } };
  await assert.rejects(() => encodeState(overCap), /too large/,
    "no-fit branch: 60,001 chars exceeds the format cap");
  // ...and the Arduino's real 92,663-char original cannot be carried.
  const uno = embeddedFromSibling("Arduino Uno",
    "library/board/arduino/Arduino-Uno--Custom.webp");
  assert.equal(uno.image.data.length, 92663, "Arduino original is the measured 92,663 chars");
  const unoState = { ...uno, image: { ...uno.image, link: uno.image.data } };
  await assert.rejects(() => encodeState(unoState), /too large/,
    "no-fit branch: the Arduino original exceeds the format cap");
});

await test("bundle: text centring inside Pins-editor chips — controlled line-height (Mingjie 2026-12-23)", () => {
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // Root cause is the platform font's natural line box under
  // line-height:normal, not box geometry (the box centre
  // construction pinned by the row-geometry assertions above is
  // untouched). The fix pins a controlled line-height on exactly
  // the text carriers Mingjie measured off-centre in his Chrome:
  // chip labels (function blocks, badge circles incl. the dashed
  // slot, comment chips), the Pins-list gap label, and the
  // pin-number value (a 20px line box, flex-centred in its 22px cell).
  assert(css.includes("#pinBuilder .chipLabel{line-height:1}"),
    "chip labels: line-height:1 (em-box line box, flex-centred)");
  assert(css.includes("#pinBuilder .offsetCard .offsetLbl{line-height:1}"),
    "gap label: line-height:1");
  assert(css.includes("#pinBuilder .pinNumVal{line-height:20px}"),
    "pin-number value: 20px line box, flex-centred in the 22px cell");
  assert(!/\.pinNumVal\{[^}]*border/.test(css) && !/\.pinNumVal\{[^}]*background/.test(css),
    "pin-number value: no border/pill/background — plain static text, not a field");
  // The gap row's number fields were already centred — the fix
  // must not disturb them. On current main they are the combined
  // gap cluster's shared .numCtl inputs (gap-UI Design 2): that
  // construction stays intact and no rule — this fix included —
  // sets a line-height on them.
  assert(css.includes(".offBox{display:flex;align-items:stretch;flex:none;height:26px"),
    "gap control: the B27 pair box construction intact");
  assert(!/\.numCtl input\{[^}]*line-height/.test(css),
    "gap number fields: no line-height set on numCtl inputs");
  assert(!/#pinBuilder \.offsetCard input\{[^}]*line-height/.test(css),
    "gap number fields: no scoped line-height override");
});

await test("bundle: pinBuilder top padding removed, first-row badge ears flip down (Mingjie 2026-12-23)", () => {
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // Mingjie: "#pinBuilder has a padding 7 on top, so first row
  // might look like centered, others not. The 7 should be
  // removed." The padding was 369d4c8's removal, resurrected by
  // 682bbf1's stale-base push (see decisions). It was also
  // load-bearing without its companion rule: badge ears reach
  // 8px above the first row and the builder clips its top edge,
  // so the 369d4c8 first-child ear flip is restored with it.
  assert(!/#pinBuilder\{[^}]*padding-top/.test(css),
    "no padding-top on #pinBuilder");
  assert(css.includes("#pinBuilder>.pinCard:first-child .badgeEars .blkZone{top:auto;bottom:-8px}"),
    "first-child row: badge ears flip to the bottom corners (not clipped by the builder's top border)");
});

await test("pin numbers: one Layout toggle, the segmented control is gone (Mingjie 2026-12-24)", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const app = editorSource();
  // The four-style segmented control (shipped 2026-12-23 as
  // bb75c13) is replaced by ONE show/hide switch in the Layout
  // diagram, in the same .tog construction as Package / Legend /
  // Spec / Pin Bands. Since Mingjie 2026-12-24 09:18 the Pinout
  // block is a label rail + toggle grid: "Pinout" at the left,
  // vertically centred; its own switches on the right with full
  // labels. Mingjie 2026-12-24 12:43 put the (now four) toggles
  // in ONE column — Show Pin Numbers / Show Pin Bands / Show
  // Badges / Keep Body Ratio, labels beside switches, all
  // switches on one x. The numbers label was renamed
  // "Show Numbers" -> "Show Pin Numbers" (Mingjie 2026-12-24
  // 12:36) so both Pinout toggles carry the pin qualifier.
  assert(!html.includes("pinNumsSeg") && !html.includes("data-pin-nums"),
    "segmented pin-numbers control removed from the Display section");
  assert(!css.includes(".pinNumsSeg"), "pinNumsSeg CSS rule removed");
  assert(html.includes('<button type="button" class="tog" data-show="pinNums" role="switch" aria-checked="true" aria-label="Show/Hide Pin Numbers"><span class="capTxt">Show Pin Numbers</span><span class="sw"></span></button>') &&
    !html.includes('<span class="capTxt">Show Numbers</span>'),
    "Layout Pinout block carries the Pin Numbers switch, full label \"Show Pin Numbers\"");
  assert(html.includes('<button type="button" class="tog" data-show="bands" role="switch" aria-checked="true" aria-label="Show/Hide Pin Bands"><span class="capTxt">Show Pin Bands</span><span class="sw"></span></button>'),
    "Layout Pinout block carries the Pin Bands switch, full label");
  assert(html.includes('<button type="button" class="tog" data-show="badges" role="switch" aria-checked="true" aria-label="Show/Hide Badges"><span class="capTxt">Show Badges</span><span class="sw"></span></button>'),
    "Layout Pinout block carries the Show Badges switch, full label");
  assert(css.includes('#pinoutSec{display:flex;align-items:center;gap:12px}'),
    "Pinout block: label rail left, vertically centred");
  assert(css.includes('grid-template-columns:1fr;gap:3px 16px'),
    "Pinout toggles: one column on the right");
  assert(!css.includes('#pinoutSec button.tog[data-show="pinNums"]{right:auto;left:8px}') &&
    !css.includes('.tog .cap{'),
    "the mirrored bar placement and its .cap construction are gone");
  assert(app.includes('pinNums: [() => state.pinNums !== "hidden",'),
    "SHOW_TOGGLES wires pinNums shown/hidden");
  assert(app.includes('pinNums: state.pinNums !== "hidden" };'),
    "syncLayoutChart syncs the Pin Numbers switch");
  assert(!app.includes("syncPinNumsSeg") && !app.includes("data-pin-nums"),
    "segmented-control wiring removed from app.js");
  // Show Badges joins the same wiring (2026-12-24): toggle-table
  // entry + Layout sync facet, chart-only like its siblings.
  assert(app.includes('badges: [() => state.showBadges !== false,'),
    "SHOW_TOGGLES wires the Show Badges switch");
  assert(app.includes('badges: state.showBadges !== false,'),
    "syncLayoutChart syncs the Show Badges switch");
  // The legend-gap trio (⇤ · gap field · ⇥) never slides: its
  // container is centred by CSS alone, and syncLayoutChart no
  // longer derives the trio's justifyContent from the legend
  // alignment it just changed (Mingjie 2026-12-24 12:43 — the
  // trio used to slide 130px across alignments).
  assert(css.includes('.sharedRow .lsBtns{display:flex;gap:4px;flex:1;min-width:0;align-items:center;justify-content:center}'),
    "legend-gap trio: container centred by CSS");
  assert(!app.includes('gap.style.justifyContent') && !app.includes('$("legendGap")'),
    "syncLayoutChart does not touch the trio's alignment");
});

await test("bundle: duplication audit #14 — one state→DOM sync mechanism (syncCtl)", () => {
  const app = editorSource();
  // The mechanism exists exactly once.
  assert.equal(app.split("function syncCtl(el, spec)").length - 1, 1,
    "syncCtl is defined once");
  // Behaviour of the mechanism itself, driven against fake elements
  // with a stub document (app.js is browser code and cannot be
  // imported here; the function is extracted verbatim).
  const start = app.indexOf("function syncCtl(el, spec)");
  const src = app.slice(start, app.indexOf("\n}", start) + 2);
  const doc = { activeElement: null };
  const syncCtl = new Function("document", src + "\nreturn syncCtl;")(doc);
  const mkEl = () => {
    const el = { value: "unset", disabled: false, hidden: false, textContent: "",
      dataset: {}, attrs: {}, classes: new Set(),
      classList: { toggle: (c, on) => on ? el.classes.add(c) : el.classes.delete(c) },
      setAttribute: (k, v) => { el.attrs[k] = v; } };
    return el;
  };
  { // value + format, unfocused: written through the format
    const el = mkEl();
    syncCtl(el, { value: 2.5, format: v => "#" + v, guardFocus: true });
    assert.equal(el.value, "#2.5", "value facet applies the format");
  }
  { // guardFocus while focused: never written (the old put() guard);
    // without guardFocus the write is verbatim.
    const el = mkEl(); doc.activeElement = el;
    syncCtl(el, { value: 9, guardFocus: true });
    assert.equal(el.value, "unset", "guardFocus never rewrites the focused field");
    doc.activeElement = null;
    const el2 = mkEl();
    syncCtl(el2, { value: 9 });
    assert.equal(el2.value, 9, "unguarded value facet writes verbatim");
  }
  { // disabled / hidden verbatim, both polarities
    const el = mkEl();
    syncCtl(el, { disabled: true, hidden: true });
    assert(el.disabled && el.hidden, "disabled/hidden facets set true");
    syncCtl(el, { disabled: false, hidden: false });
    assert(!el.disabled && !el.hidden, "disabled/hidden facets set false");
  }
  { // on facet: class + aria written together; cls names the class;
    // cls:null is the aria-only switch form.
    const el = mkEl();
    syncCtl(el, { on: true, aria: "pressed" });
    assert(el.classes.has("on") && el.attrs["aria-pressed"] === "true",
      "on facet: default class 'on' + aria written together");
    syncCtl(el, { on: false, aria: "pressed" });
    assert(!el.classes.has("on") && el.attrs["aria-pressed"] === "false",
      "on facet: off clears class + aria together");
    const el2 = mkEl();
    syncCtl(el2, { on: true, cls: null, aria: "checked" });
    assert(el2.classes.size === 0 && el2.attrs["aria-checked"] === "true",
      "cls:null = aria only (the .tog switch form)");
    const el3 = mkEl();
    syncCtl(el3, { on: true, cls: "dimOff" });
    assert(el3.classes.has("dimOff") && !("aria-pressed" in el3.attrs),
      "cls names a non-default class; no aria without the aria facet");
  }
  { // text / tip / label / data facets
    const el = mkEl();
    syncCtl(el, { text: "hi", tip: "tip!", label: "Lab", data: { value: "V" } });
    assert.equal(el.textContent, "hi"); assert.equal(el.dataset.tip, "tip!");
    assert.equal(el.attrs["aria-label"], "Lab"); assert.equal(el.dataset.value, "V");
  }
  // Every audit sync routes its control writes through the
  // mechanism (slices run to the next top-level declaration).
  const slice = name => {
    const s = app.indexOf(`function ${name}(`);
    assert(s >= 0, name + " exists");
    const rest = app.slice(s + 10);
    const m = rest.search(/\n(function|const|let|var) [A-Za-z_$]/);
    return m < 0 ? rest : rest.slice(0, m);
  };
  for (const name of ["syncUndoButtons", "syncEpControls",
      "syncRemapControl", "syncCleanupBtn", "syncCustomPkg", "syncImgFields",
      "syncLayoutChart", "syncThemePicker", "syncHeaderCfg", "syncImageCfg"])
    assert(slice(name).includes("syncCtl("), name + " routes through syncCtl");
  // syncColorZones is the sanctioned exception (the audit's own
  // carve-out for composite content): the zones are instances of
  // the shared colour control, and the sync drives them through
  // the control's own handle API (repaint / setOff) — one
  // mechanism for composite controls, as syncCtl is for plain ones.
  assert(slice("syncColorZones").includes("ctl.repaint()") &&
    slice("syncColorZones").includes("setOff(!!pkgOf(state)?.img)"),
    "syncColorZones syncs the shared colour controls via repaint/setOff");
  // The retired per-copy forms are gone (each string was unique to
  // one of the eleven hand-written copies).
  assert(!app.includes("if (document.activeElement !== el) el.value = fmtNum(v);"),
    "syncCustomPkg's private put() body is gone — the guard lives in syncCtl");
  assert(!app.includes('$("epToggle").hidden = !(ep || hasPin0);') &&
    !app.includes('$("undoBtn").disabled =') &&
    !app.includes('$("headerCfg").hidden =') &&
    !app.includes('$("imgControls").hidden ='),
    "no hand-written hidden/disabled writes left from the eleven syncs");
});

await test("side capability wiring: control and package switch use the one model (2026-12-24)", () => {
  const js = editorSource();
  assert(js.includes("const cm = sideCapability(pkg, state);"),
    "syncSidesRow reads the one capability model");
  assert(js.includes('cm.kind === "hdr1" ? key === cm.pick'),
    "a 1-row header's toggle lights from the pick, not the chart-frame selection");
  assert(js.includes("b.disabled = !sideToggleEnabled(pkg, state, key);") &&
    js.includes("if (!sideToggleEnabled(pkgOf(state), state, key)) return;"),
    "capability off/locked = disabled, and the click handler refuses by the same one decision");
  assert(js.includes("${cap(cm.pick)} only"),
    "the 1-row readout names the capability pick");
  assert(js.includes("rederiveSides(state);"),
    "the package-switch handler re-derives the selection for the new package");
});

await test("mobile bundle: ears hidden on phone, actions in popups, popup placement", () => {
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const popups = fs.readFileSync(new URL("../js/editor/popups.js", import.meta.url), "utf8");
  const blockint = fs.readFileSync(new URL("../js/editor/blockint.js", import.meta.url), "utf8");
  const pins = fs.readFileSync(new URL("../js/editor/pins.js", import.meta.url), "utf8");
  const sets = fs.readFileSync(new URL("../js/editor/sets.js", import.meta.url), "utf8");
  // One shared phone signal (the <=600px breakpoint on the
  // visual viewport), exported from the popup shell.
  assert(popups.includes("export const phoneView"), "phoneView exported from popups.js");
  assert(popups.includes("(window.visualViewport?.width ?? innerWidth) <= 600"),
    "phoneView is the visual-viewport <=600 check");
  // Item 1: every ear hidden on phone; positional click zones
  // collapse to edit so no invisible ear action survives.
  assert(css.includes("@media(max-width:600px){.blkZone{display:none!important}}"),
    "phone CSS hides every .blkZone ear (strips, badge ears, newline ear)");
  assert(blockint.includes('if (phoneView()) return "center";'),
    "phone taps are always edit taps — duplicate/remove live in the popup");
  // The set popup gains the ear's Duplicate on phone only
  // (desktop popup unchanged); the block popup already hosts
  // Duplicate + Delete for pin blocks and badges.
  assert(sets.includes('if (phoneView()) {') && sets.includes('dup.className = "popDup"'),
    "set popup Duplicate exists and is phone-gated");
  assert(pins.includes('dup.className = "popDup"') && pins.includes('del.className = "popDel popDelRight"'),
    "block popup hosts Duplicate + Delete");
  // The newline ear's Join action moves to a popup on phone.
  assert(pins.includes('b.className = "joinAction"; b.textContent = "Join next row"'),
    "newline Join next row is a popup action on phone");
  assert(css.includes(".joinAction{"), "join action row styled");
  // Item 2: keyboard-open top anchor + VisualViewport re-anchoring.
  assert(popups.includes("innerHeight - vh > 120"), "keyboard-open detection on the visual viewport");
  assert(popups.includes("kbOpen ? 8 : Math.max(8, (vh - h) / 2)"),
    "keyboard open anchors the popup to the top of the visible region");
  assert(popups.includes('window.visualViewport?.addEventListener("resize", positionPopup)'),
    "visualViewport resize re-anchors the open popup");
  assert(popups.includes('window.visualViewport?.addEventListener("scroll", positionPopup)'),
    "visualViewport scroll re-anchors the open popup");
  // Item 3: the nav menu overlay hangs top-right below the nav
  // bar on phone instead of screen-centring.
  assert(popups.includes('popupEl._menuKey === "navMenu"'), "nav menu branch in positionPopup");
  assert(popups.includes("r.bottom + (popupEl._gap ?? 8)"), "nav menu top = anchor bottom + gap");
  assert(popups.includes("r.right - w"), "nav menu right-aligned to its button");
});

await test("mobile bundle: nav menu button toggles on touch pointerup too", () => {
  const appJs = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // The iPhone-inert menu button (Mingjie 2026-12-24): the toggle
  // fires on click AND on touch/pen pointerup, deduped by a stamp
  // so the click that follows a touch cannot toggle straight back.
  assert(appJs.includes('btn.addEventListener("click", toggleNavMenu);'),
    "menu toggle bound to click");
  assert(appJs.includes('btn.addEventListener("pointerup"') &&
    appJs.includes('e.pointerType === "touch"'),
    "menu toggle also bound to touch pointerup");
  assert(appJs.includes("if (now - navToggleAt < 300) return;"),
    "toggle deduped across the pointerup -> click sequence");
  assert(css.includes("@media(max-width:600px){#navMenuBtn{touch-action:manipulation}}"),
    "menu button opts out of double-tap zoom tap handling");
});


await test("P0 guard: boot face is a loading state; capability exports pinned (2026-12-24)", () => {
  // The 09:12 regression: a61c741 was built on a stale tree and
  // silently reverted the side-capability fix, REMOVING exports
  // (sideCapability, correctSidesSelection, rederiveSides) the
  // previous deploy's modules import — a client with mixed cached
  // modules got a dead module graph and the static blank face
  // forever. These pins make a silent export removal trip the gate
  // in the common case; the push-time tree diff remains the real
  // guard (HANDOVER, P0 note).
  const model = fs.readFileSync(new URL("../js/model.js", import.meta.url), "utf8");
  const format = fs.readFileSync(new URL("../js/format.js", import.meta.url), "utf8");
  assert(model.includes("export function sideCapability("),
    "model.js keeps exporting sideCapability");
  assert(format.includes("export function correctSidesSelection(") &&
         format.includes("export function rederiveSides("),
    "format.js keeps exporting the side-correction functions");
  assert.equal(typeof sideCapability, "function", "harness re-export resolves");
  // Boot face: the static page reads as loading, never as a blank
  // part, until the startup load() lands.
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const js = editorSource();
  assert(html.includes('<body class="booting">') && html.includes('id="bootNote"'),
    "index.html boots into the loading state");
  assert(css.includes("body.booting #bootNote") && css.includes("body.booting #panel"),
    "the boot state hides the blank panel/chart behind the loading note");
  assert(js.includes('document.body.classList.remove("booting")'),
    "load() clears the boot state");
});

await test("build stamp: index.html loads one content-stamped module graph (2026-12-24)", () => {
  // The 2026-12-24 outage: a client holding modules from two deploys
  // died at link time (blank fields, dead menu). index.html now names
  // ONE build — a content hash over every js module + the stylesheet —
  // and every module URL carries it, so a torn cache can only ever
  // assemble a consistent graph. scripts/stamp.mjs is the generator;
  // this test is the drift tripwire inside the suite (check.sh also
  // runs the generator's own --check).
  const root = fileURLToPath(new URL("../", import.meta.url));
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const stamp = computeStamp(root);
  assert.deepEqual(verifyIndex(root), [], "index.html stamp is current and covers every import");
  assert(html.includes(`<script type="module" src="js/app.js?v=${stamp}">`), "entry script carries the stamp");
  assert(html.includes(`href="css/style.css?v=${stamp}"`), "stylesheet carries the stamp");
  const map = JSON.parse(html.match(/<script type="importmap">\n([\s\S]*?)\n<\/script>/)[1]);
  assert.deepEqual(Object.keys(map.imports), moduleFiles(root).map(f => "./" + f),
    "import map keys are exactly the module files");
  assert(Object.values(map.imports).every(v => v.endsWith("?v=" + stamp)),
    "every mapped module carries the stamp");
});

await test("dragging tooltip removed: grips carry no tip, no tip during any drag (2026-12-24)", () => {
  // Mingjie: "the dragging tooltip is very annoying, remove it."
  // Reproduced on the pre-fix page: hovering a pin-row grip for
  // 400ms showed "Drag to reorder, or move to the other side", and
  // the tip stayed visible for the whole HTML5 row drag. The grips
  // were the only instructional data-tips left, against the recorded
  // tooltip policy (short labels only; guidance lives in the help).
  const js = editorSource();
  assert(!js.includes("Drag to reorder, or move to the other side\";\n      card.appendChild(grip)") &&
    !js.includes('grip.dataset.tip = "Drag to reorder'),
    "pin-row grip carries no data-tip (aria-label remains)");
  assert(!js.includes('grip.dataset.tip = "Drag to move this gap'),
    "gap-row grips (normal + trailing) carry no data-tip");
  assert(js.includes('grip.setAttribute("aria-label", `Drag pin ${pin.n} to reorder'),
    "grip aria-labels stay for screen readers");
  // One suppression point for every drag kind, in the tooltip
  // module itself: native drags set the flag on dragstart, the
  // pointer block drag is watched via body.blockDragging, and arm()
  // refuses while either is active.
  assert(js.includes('document.addEventListener("dragstart", () => { dragging = true; hide(); }, true);') &&
    js.includes('document.addEventListener("dragend", () => { dragging = false; }, true);'),
    "native dragstart hides the tip and suppresses it until dragend");
  assert(js.includes('if (document.body.classList.contains("blockDragging")) hide();') &&
    js.includes('if (dragging || document.body.classList.contains("blockDragging")) return;'),
    "pointer block drag (body.blockDragging) hides + suppresses the tip; arm() refuses during any drag");
  // Ordinary hover tips are untouched: the arming path and its
  // 400ms delay remain for nav icons, side toggles, truncated labels.
  assert(js.includes('timer = setTimeout(() => show(el, tipped ? el.dataset.tip : trunc.text), 400);'),
    "non-drag hover tooltips keep working (same arm/show path)");
});

await test("simplest drag rule: only the dragged item moves; disabled-side offset greyed (2026-12-24)", () => {
  // Mingjie 2026-12-24 12:35, on the shipped 6d98768 build: "Drag
  // behavior is still buggy, I dragged pin 15 and the gap above
  // it moved too. — Only the one I dragged move. This is a very
  // simple behavior. There shouldn't be any additional logic
  // here. — The gap in the bottom side should be greyed out too."
  // Broadened 12:36: "For dragging behavior anywhere, just use
  // the simplest dragging behavior, no additional logic."
  const js = editorSource();
  const pins = fs.readFileSync(new URL("../js/editor/pins.js", import.meta.url), "utf8");
  // Pin/gap row drags: one shared single-card move; the Item B
  // bundle (a pin's gap cards travelling with it) is gone from
  // every call site — card dragover, empty-group zone, folded
  // header, and (B30, 2026-12-26) the silent EP wrap dragover
  // that unplaces pin 0.
  assert(!js.includes("dragBundleFor") && !js.includes("moveDragBundle"),
    "no drag bundle remains anywhere in the editor");
  assert.equal(pins.split("moveDragCard(drag,").length - 1, 5,
    "the single-card move: one definition + all four row-drag call sites");
  assert(pins.includes("parent.insertBefore(drag, refEl)") &&
    pins.includes("parent.appendChild(drag)") &&
    !pins.includes("for (const el of bundle)"),
    "moveDragCard moves the dragged card alone");
  assert(pins.includes("ONLY the dragged card\n// moves"),
    "the simplest-drag rule is recorded at the move");
  // Commit hazard the new rule creates (RE-PINNED, Function 7
  // P7): an offset card and its side's pins can sit in different
  // groups at commit time, so both drag commits run the
  // sequence commit FIRST — it reads the DOM's offset cards
  // before any assignment rewrite can clear them.
  assert(pins.includes("if (commitSeqDrag(wrap)) return;") &&
    pins.includes("function commitSeqDrag(wrap)"),
    "drag commits run the sequence commit first (offset cards read from the DOM)");
  // Block drags (function blocks, badges, comments — one moveBlock
  // path): the destination row is no longer re-sorted on drop, so
  // no other block in the row can move as a rider.
  assert(!pins.includes("sortRow(row)") && !pins.includes("function sortRow"),
    "moveBlock no longer re-sorts the destination row (no rider reorder)");
  assert(pins.includes("row.splice(at, 0, moved);"),
    "moveBlock inserts the dragged block alone at the drop index");
  // Set-chip drags were already simple (the drop rebuilds the set
  // order from the DOM with only the dragged chip relocated) —
  // pinned so a future rider is caught.
  const sets = fs.readFileSync(new URL("../js/editor/sets.js", import.meta.url), "utf8");
  assert(sets.includes("if (node === ph) newOrder.push(i);"),
    "set drag: only the dragged set takes the placeholder slot");
  // Disabled-side greying covers the sequence offset rows too,
  // with the same .pinInactive treatment as the group's pins
  // (RE-PINNED, Function 7 P7: offset rows are the gap rows'
  // successors; the trailing-gap card is deleted).
  assert(pins.includes('if (offKeys.has(item.key)) gr.classList.add("pinInactive");'),
    "an offset row in a disabled group is greyed like its pins");
  assert(pins.includes('if (offKeys.has(item.key)) card.classList.add("pinInactive");'),
    "the disabled group's pins keep their greying (control)");
});

await test("bundle: Auto/Manual removed everywhere; frozen defaults; lead colour off for image parts", () => {
  const js = editorSource();
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  // No Auto controls in any Custom type: no per-field switches,
  // no title-bar Auto button, no handlers, no derivation sync.
  assert(!html.includes("autoSw") && !html.includes("data-auto-key") &&
    !html.includes('id="cpResetAuto"') && !html.includes('id="pkgAutoWrap"'),
    "markup carries no Auto/Manual controls");
  assert(!js.includes("cpAutoValues") && !js.includes("cpResetAuto") &&
    !js.includes("pkgAutoWrap") && !js.includes("data-auto-key") &&
    !js.includes("CUSTOM_AUTO_KEYS"),
    "editor carries no Auto machinery (derivation, handlers, wrap sync)");
  // Frozen defaults: one helper, used by BOTH the seed and the
  // type-switch conversion; the formula is the retired Auto
  // derivation's (row length + margin, quad square, QFP span).
  assert(js.includes("function cpDefaults(type, pins)") &&
    js.includes('if (type === "IMG") return { pins: 16, bodyW: f.bodyW, bodyL: f.bodyL,') &&
    js.includes('out.span = type === "QFP" ? out.bodyW + 2 : out.bodyW;'),
    "cpDefaults: family values + row-length bodyL + quad/QFP rules, IMG verbatim");
  assert(js.includes("Object.assign(state.pkgCustom, cpDefaults(shape, state.pkgCustom.pins))"),
    "type switch re-defaults from cpDefaults");
  assert(js.includes("...cpDefaults(seedType, p.pins)"),
    "seed defaults from cpDefaults at the previous part's pin count");
  assert(js.includes("function cpWarnSync(c)"),
    "the body-shorter-than-row warning survives as a read-only sync");
  // IMG defaults live once, in CP_FAMILY.IMG (data.js).
  assert.deepEqual(CP_FAMILY.IMG, { bodyW: 12.7, bodyL: 20.32, span: 12.7,
    margin: 2.5, pitch: 2.54, lead: 0 }, "IMG defaults in CP_FAMILY");
  // A state in the seeded IMG shape: defaults survive canonicalize
  // (lead 0 valid for IMG) and the assignment is 8 Left / 8 Right.
  const st = canonicalizeState({ part: "Board", pkg: "Custom",
    pkgCustom: { pins: 16, bodyW: CP_FAMILY.IMG.bodyW, bodyL: CP_FAMILY.IMG.bodyL,
      span: CP_FAMILY.IMG.span, pitch: CP_FAMILY.IMG.pitch,
      lead: CP_FAMILY.IMG.lead, type: "IMG" },
    pins: Array.from({ length: 16 }, (_, i) =>
      ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })),
    sets: [] });
  assert.deepEqual(st.pkgCustom, { pins: 16, bodyW: 12.7, bodyL: 20.32,
    span: 12.7, pitch: 2.54, lead: 0, type: "IMG" },
    "seeded IMG shape canonicalizes verbatim (lead 0 kept, no auto field)");
  const bands = physicalBands(pkgOf(st), activePins(st));
  assert.deepEqual(bands.left.map(p => p.n), [1, 2, 3, 4, 5, 6, 7, 8],
    "IMG default assignment: 8 pins on the Left");
  assert.deepEqual(bands.right.map(p => p.n), [16, 15, 14, 13, 12, 11, 10, 9],
    "IMG default assignment: 8 pins on the Right (band order)");
  assert.deepEqual(bands.top, [], "IMG default: no Top pins");
  assert.deepEqual(bands.bottom, [], "IMG default: no Bottom pins");
  // lead 0 is IMG-only: a SOIC custom with lead 0 still fails.
  assert.throws(() => canonicalizeState({ part: "X", pkg: "Custom",
    pkgCustom: { pins: 8, bodyW: 5, bodyL: 6, span: 6, pitch: 1.27,
      lead: 0, type: "SOIC" },
    pins: [], sets: [] }), /pkgCustom\.lead/,
    "lead 0 rejected for non-IMG types");
  // Lead Color disables on the package's img kind (one gate in
  // syncColorZones, beside the zones it syncs).
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert(app.includes("colorZoneCtls.leadColor?.setOff(!!pkgOf(state)?.img)"),
    "lead colour zone disabled whenever pkgOf(state).img");
});

await test("B13: a fresh Custom seeds from the package in use, never zeros (2026-12-26)", () => {
  // Root cause: the seed read cpDefaults, whose CP_FAMILY entry
  // lazily parses the type's CP_REFERENCE package; read before
  // that package registered, the entry is the zero placeholder
  // and the seed baked the zeros in as plain values (74HC00 ->
  // SOIC Custom arrived body 0 x 0.6, span/pitch/lead 0). The
  // rule now (Mingjie: "keep reasonable package parameters"):
  // the seed is an editable copy of the package in use.
  const pkg = fs.readFileSync(new URL("../js/editor/package.js", import.meta.url), "utf8");
  assert(pkg.includes("function seedFromPkg(p, type)"),
    "seedFromPkg: the seed-from-package-in-use helper exists");
  assert(pkg.includes("state.pkgCustom = seedFromPkg(p, seedType) ||"),
    "the fresh seed goes through seedFromPkg (cpDefaults is the fallback)");
  assert(pkg.includes("if (!(seed.pins >= 2 && seed.bodyW > 0 && seed.bodyL > 0 &&"),
    "seedFromPkg refuses non-positive measures (falls back, never zeros)");
  // The lazy-zero hazard itself is closed at the root: startup
  // ensures every CP_REFERENCE package, so no live read of
  // CP_FAMILY (seed, type-switch conversion, catalogue seed)
  // can observe the zero entry.
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert(app.includes("Object.values(CP_REFERENCE)") &&
    app.includes(".map(id => ensurePackage(id).catch(() => {}))"),
    "startup ensures all CP_REFERENCE packages");
  // The switch handler no longer throws on an unfetched pick:
  // the tail is deferred to the fetch and completes whole.
  assert(pkg.includes("const finishSwitch = () => {") &&
    pkg.includes('if (state.pkg === "Custom" || pkgById(state.pkg)) finishSwitch();'),
    "package switch: tail runs synchronously when readable, defers to the fetch otherwise");
  // The values the seed must produce for the reported case:
  // 74HC00 on SOP-14 (the SOIC family's 14-pin package).
  const sop14 = pkgById("SOP-14");
  assert(sop14, "SOP-14 registered in the harness");
  const n = s => parseFloat(String(s).match(/[\d.]+/)?.[0] || 0);
  const nums = String(sop14.body).match(/[\d.]+/g).map(Number);
  const seed = { pins: sop14.pins, type: "SOIC", bodyW: nums[0],
    bodyL: nums[1] || nums[0], span: n(sop14.span) || nums[0],
    pitch: n(sop14.pitch), lead: n(sop14.lead) };
  assert.deepEqual(seed, { pins: 14, type: "SOIC", bodyW: 3.9,
    bodyL: 8.7, span: 6, pitch: 1.27, lead: 0.4 },
    "the SOP-14 seed is SOP-14's own geometry at 14 pins");
  const st = canonicalizeState({ part: "74HC00", pkg: "Custom",
    pkgCustom: seed,
    pins: Array.from({ length: 14 }, (_, i) =>
      ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })),
    sets: [] });
  assert(pkgOf(st).body === "3.9 × 8.7 mm" && pkgOf(st).span === "6 mm" &&
    pkgOf(st).pitch === "1.27 mm" && pkgOf(st).lead === "0.4 mm",
    "the seeded custom solves as the SOP-14 geometry");
  // A zero-parameter custom can never be a stored state: the
  // canonicalizer (share links, drafts, the open-part record
  // all pass through it) refuses it outright.
  assert.throws(() => canonicalizeState({ part: "X", pkg: "Custom",
    pkgCustom: { pins: 14, bodyW: 0, bodyL: 0.6, span: 0, pitch: 0,
      lead: 0, type: "SOIC" }, pins: [], sets: [] }),
    /pkgCustom\.bodyW/,
    "a zero-seeded custom is refused at load, never rendered");
});

await test("B14: the accordion never collapses the section being edited (2026-12-26)", () => {
  // Root cause: committing a Package field in an unencodable
  // state made the debounced share-link encode throw; files.js
  // surfaced it via showError, which opens the Share step — and
  // the accordion's toggle cascade closed every other step,
  // including the Package step the user was standing in. The
  // fix is one preservation path in the accordion, not per-field
  // patches: the step that last took a pointer or keyboard
  // interaction is exempt from the cascade, for every section.
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert(app.includes("let activeStep = steps.find(st => st.open) || null;"),
    "the accordion tracks the step the user is working in");
  assert(app.includes('step.addEventListener("pointerdown", () => { activeStep = step; }, true);') &&
    app.includes('step.addEventListener("focusin", () => { activeStep = step; });'),
    "pointer and keyboard interaction mark the active step");
  assert(app.includes("if (other !== step && other !== activeStep) other.open = false;"),
    "the toggle cascade never closes the active step");
  // showError still opens Share to surface the message — the
  // error path itself is unchanged; only the collateral close
  // of the edited section is gone.
  assert(app.includes('$("shareStep").open = true;'),
    "showError still opens the Share step");
});

await test("B15: the band-drag commit un-turns chart lists into the part frame (2026-12-26)", () => {
  // Root cause: commitBandDrag read the DOM's band groups —
  // CHART-frame lists, posed by the orientation turn — and
  // stored them verbatim into pkgCustom.sidePins4, a PART-frame
  // store. At any non-zero orientation the next build applied
  // the turn a second time: the whole assignment flipped and
  // the dragged pair landed swapped at the wrong end of the
  // other side (74HC00, SOIC Custom, 270 degrees, drag 8 onto 9
  // — reproduced digit-for-digit). The commit now routes
  // through the one core frame mapping (model.js rotateSides),
  // un-turned by k; addPinToSide's band branch, which shared
  // the verbatim store, goes through the same mapping.
  const pins = fs.readFileSync(new URL("../js/editor/pins.js", import.meta.url), "utf8");
  assert(pins.includes("pc.sidePins4 = rotateSides(seqs, -k);"),
    "commitBandDrag stores the un-turned lists");
  assert(pins.includes("pc.sidePins4 = rotateSides(seqs,"),
    "addPinToSide's band branch stores through the same mapping");
  // Round-trip through the real editor/model functions: at
  // every orientation step where the band commit can fire,
  // pose the bands, swap two entries in the posed lists (the
  // drag), un-turn, store — the re-posed bands must be exactly
  // the dragged lists, i.e. the drag changed exactly two pins.
  const mkState = orient => canonicalizeState({ part: "X", pkg: "Custom",
    pkgCustom: { pins: 14, bodyW: 3.9, bodyL: 8.7, span: 6,
      pitch: 1.27, lead: 0.4, type: "SOIC" },
    orient,
    pins: Array.from({ length: 14 }, (_, i) =>
      ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })),
    sets: [] });
  const listsOf = bands => Object.fromEntries(SIDE_KEYS.map(k =>
    [k, (bands?.[k] || []).filter(p => p.n !== 0).map(p => p.n)]));
  for (const s of [0, 1, 2, 3]) {
    const st = mkState(s);
    const bands = editorBands(st);
    if (!bands) continue; // diamond steps take the two-band commit
    const before = listsOf(bands);
    // The drag: swap the first two entries of the first
    // non-trivial posed list.
    const key = SIDE_KEYS.find(k => before[k].length >= 2);
    const dragged = structuredClone(before);
    [dragged[key][0], dragged[key][1]] = [dragged[key][1], dragged[key][0]];
    const k = orientOf(pkgOf(st), st).k;
    const st2 = structuredClone(st);
    st2.pkgCustom.sidePins4 = rotateSides(dragged, -k);
    assert.deepEqual(listsOf(editorBands(st2)), dragged,
      `step ${s}: the stored assignment re-poses to exactly the dragged lists`);
    // And a no-op drag un-turns back to the default assignment.
    const st3 = structuredClone(st);
    st3.pkgCustom.sidePins4 = rotateSides(before, -k);
    const pb = physicalBands(pkgOf(st3), activePins(st3));
    assert.deepEqual(listsOf(pb), listsOf(physicalBands(pkgOf(st), activePins(st))),
      `step ${s}: a no-op drag stores the default assignment`);
  }
});

await test("audit #2: a differing share link wins in a used tab; hashchange loads it (2026-12-24)", () => {
  // The old startup rule (2026-12-21, for refresh-keeps-draft) let a
  // saved draft beat ANY hash on a same-tab load: sessionStorage
  // "pinoutTab" marked the tab as used, and the draft won whenever
  // sameTab was set — so a different share link opened in that tab
  // was silently ignored, then render's link refresh overwrote the
  // URL with the draft's own frag. And with no hashchange listener,
  // pasting a new link into the address bar did nothing at all.
  // The audit's rule: the draft wins only when the URL names the
  // draft itself (no hash, or hash === draft.frag — the refresh
  // case); a differing hash is a link and loads, at startup and on
  // hashchange alike.
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  // B4R (Bug Bundle 2) refined the no-hash half of that rule —
  // with no hash, the open-part record and the draft compete by
  // timestamp — while the hash half is exactly the audit's: a
  // differing hash is a link and loads; the draft's hash branch
  // requires the hash to BE the draft's own frag.
  assert(app.includes("if (draft?.state && hashFrag && hashFrag === draft.frag) {") &&
    app.includes("if (!hashFrag) {"),
    "startup: with a hash, the draft wins only when hash === draft.frag; a differing hash loads");
  assert(!app.includes('sessionStorage.getItem("pinoutTab")') && !app.includes("sameTab ||"),
    "the sameTab rule is gone (no pinoutTab session flag, no sameTab condition)");
  assert(app.includes('window.addEventListener("hashchange"'),
    "a hashchange listener loads links navigated to in the same tab");
  assert(app.includes("if (!startupResolved) return;"),
    "the listener defers to startup for the first hash");
  assert(app.includes('JSON.parse(storeGet("draftV3"))?.frag') &&
    app.includes("if (frag === cur) return;"),
    "the listener ignores the frag the current draft was saved under");
  assert(app.includes("const next = await decodeState(location.hash);") &&
    app.includes("load(next);"),
    "a differing frag is decoded and loaded");
  assert(app.includes("Keeping your current chart."),
    "a damaged link on hashchange reports and keeps the current chart");
});

await test("audit #3: opening a link does not replace the draft; save only after the first edit (2026-12-24)", () => {
  // Pre-fix, render() saved on every load: merely opening someone's
  // share link (startup decode or the #2 hashchange path) persisted
  // the loaded state over the saved draftV3, and files.js's
  // updateShareLink wrote it a second time with the fresh frag —
  // the user's own work was gone without a single edit. The rule
  // now: load() disarms the draft; the first state-changing
  // snapshot past the load baseline (snapshot() is where every
  // editor mutation lands, via render) arms it; the one write
  // site checks the flag (Batch D #2: updateShareLink routes
  // through app.js's saveDraft, it holds no write of its own).
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const files = fs.readFileSync(new URL("../js/editor/files.js", import.meta.url), "utf8");
  assert(app.includes("export let draftEdited = false;"),
    "app.js carries the draftEdited flag");
  assert(app.includes("draftEdited = false; // audit #3: a loaded state is not the user's draft until they edit it"),
    "load() disarms the draft");
  assert(app.includes("if (history.length && !draftArmSuspend) draftEdited = true;"),
    "snapshot() arms the draft on the first change past the load baseline");
  assert(app.includes("if (!startupResolved || !draftEdited) return; // audit #3: render alone never saves"),
    "render()'s saveDraft is gated on the first user edit");
  assert(files.includes("saveDraft(frag); // audit #3: the link refresh is not an edit"),
    "updateShareLink's draft write routes through the one gated saveDraft");
  assert(app.includes("draftEdited = true; // undo/redo is a user edit (audit #3): the restored state is the draft now"),
    "undo/redo arms the draft (restore hides its change from snapshot)");
  assert(app.includes("draftArmSuspend++; render(); draftArmSuspend--;"),
    "the image-dims backfill render cannot arm the draft");
});

await test("audit B1: the Remap toggle is a view switch, not a load — history and highlight survive (2026-12-24)", () => {
  // Pre-fix, the #noRemapView handler routed through load():
  // history reset to empty (Undo dead) and the highlight search
  // cleared, for what is only a change of view. The handler now
  // flips the view and re-renders; the render runs under
  // `restoring` so snapshot() adds no history step, while
  // draftEdited is still armed directly so the new view persists
  // in the draft (audit #3, unchanged).
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert(!app.includes("load({ ...state, view:"),
    "the Remap toggle no longer routes through load()");
  assert(app.includes('view = view === "full" ? "no-remap" : "full";'),
    "the toggle flips the module view in place");
  assert(app.includes("state.view = view;"),
    "state.view stays in sync with the module view");
  assert(app.includes("draftEdited = true;\n  restoring = true; render(); restoring = false;"),
    "the toggle arms the draft (#3) and renders under restoring, recording no history step");
  assert.equal(app.split('$("noRemapView").addEventListener("click"').length - 1, 1,
    "exactly one Remap toggle handler exists (no second view-toggle path)");
});

await test("audit #4: a read-only link applies for one visit; only toggles persist it (2026-12-24)", () => {
  // Pre-fix, the Read-Only apply() wrote localStorage on EVERY
  // call — including the startup call that applies the URL
  // parameter — so opening one ?view=readonly link stored
  // readOnly=1 and every later plain visit opened read-only too.
  // The rule now: apply(ro, persist) writes only when persist is
  // set, and only the deliberate toggles (Read-Only button, Edit
  // button, Ctrl/⌘+\ and Escape) pass it. Startup passes neither:
  // the URL parameter and the stored preference both apply for
  // this visit only.
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert(app.includes("const apply = (ro, persist = false) => {"),
    "apply() takes a persist flag, defaulting to not persisting");
  assert(app.includes('if (persist) { storeSet("readOnly", ro ? "1" : "0");'),
    "the stored preference is written only when persist is set");
  assert.equal(app.split('storeSet("readOnly"').length - 1, 1,
    "exactly one readOnly write site in app.js (inside the persist gate)");
  assert(app.includes('apply(new URLSearchParams(location.search).get("view") === "readonly" ||'),
    "startup still applies the URL parameter for the visit");
  assert(app.includes('btn.addEventListener("click", () => apply(true, true));'),
    "the Read-Only button toggle persists");
  assert(app.includes('edit.addEventListener("click", () => apply(false, true));'),
    "the Edit button toggle persists (including exiting a URL read-only visit)");
  assert(app.includes('apply(!document.body.classList.contains("readOnly"), true);'),
    "the Ctrl/⌘+\\ keyboard toggle persists");
  assert(app.includes("apply(false, true);"),
    "the Escape exit persists");
});

await test("audit #5: Library pick, Import and drag-and-drop ask before replacing work; one confirmReplace for all (2026-12-24)", () => {
  // Pre-fix, only + New confirmed: a Library pick, an Import or a
  // dropped file went straight through load(), which resets the
  // Undo history — the replaced design was gone for good. The rule
  // now: one confirmReplace() in app.js, holding + New's original
  // loss test verbatim (the untouched blank state and any library
  // part loaded untouched count as "nothing to lose" and proceed at
  // once; anything else asks through the one showConfirm modal),
  // and every replace entry point routes through it. Share-link /
  // hashchange loads are navigation (#2/#3) and do NOT ask.
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const pkg = fs.readFileSync(new URL("../js/editor/package.js", import.meta.url), "utf8");
  const files = fs.readFileSync(new URL("../js/editor/files.js", import.meta.url), "utf8");
  assert(app.includes("export function confirmReplace({ title, body, confirmLabel, returnFocus, onConfirm })"),
    "app.js exports the one confirmReplace()");
  assert(app.includes('try { cur = designJson(state); blank = designJson(blankPart("SOP-16")); } catch {}') &&
    app.includes("if (cur === blank || libraryJsons.has(cur)) { onConfirm(() => {}); return; }"),
    "the loss test is + New's rule: blank or untouched library state proceeds at once");
  assert(app.includes("showConfirm({ title, body, confirmLabel, returnFocus, onConfirm });"),
    "anything else asks through the one site modal");
  assert.equal(pkg.split("confirmReplace({").length - 1, 2,
    "package.js routes both the Library pick and + New through confirmReplace");
  assert(pkg.includes('title: "Replace current pinout?",') && pkg.includes("will be replaced by ${c.part}."),
    "the Library pick asks with its part named");
  assert(!pkg.includes("openNewConfirm") && pkg.includes('title: "Start a new pinout?",') &&
    pkg.includes('confirmLabel: "Start New",'),
    "+ New keeps its own wording, via the shared guard (its private confirm is gone)");
  assert(!pkg.includes("load(await fetchLibraryPart(c))"),
    "the Library pick no longer loads directly after fetching");
  assert.equal(files.split("confirmReplace({").length - 1, 1,
    "files.js routes its one open path (Import button + drag-and-drop) through confirmReplace");
  assert(files.includes("will be replaced by ${file.name}."),
    "the Import/drop confirm names the file");
  assert(!files.includes("load(parseJsonV1(await file.text()));"),
    "openJsonFile no longer loads the parsed file directly");
  assert(files.includes("next = parseJsonV1(await file.text());"),
    "the file is parsed before the guard, so a bad file errors without asking");
});

await test("audit #6: Copy Link starts the clipboard write inside the tap and never fails silently (2026-12-24)", () => {
  // Pre-fix, both copy handlers awaited updateShareLink() (the
  // slow image-copy + deflate link build) and only then called
  // writeText, with no catch: Safari drops the tap's user
  // activation across those awaits and refuses the write, and the
  // refusal was an unhandled rejection — no copy, no message.
  // The rule now: one copyShareLink() builds the link promise and
  // hands THAT promise to ClipboardItem synchronously, so the
  // write starts within the tap; writeText on the awaited text is
  // the fallback API; and any refusal shows the link selected in
  // a field in the one confirm dialog (showCopyFallback), with a
  // status saying so. The Read-Only nav icon flashes its Copied
  // check only when the copy really happened.
  const files = fs.readFileSync(new URL("../js/editor/files.js", import.meta.url), "utf8");
  assert(files.includes('await navigator.clipboard.write([new ClipboardItem({ "text/plain": linkText })]);'),
    "the link promise is handed to ClipboardItem synchronously, inside the tap");
  assert(files.includes("await navigator.clipboard.writeText(await linkText);"),
    "writeText on the awaited text is the fallback where ClipboardItem is unavailable");
  assert(files.includes("const copyShareLink = (readOnly, okMessage, anchor) => {") &&
    files.includes('const copyEditorLink = () => copyShareLink(false,') &&
    files.includes("const copyReadOnlyLink = anchor => copyShareLink(true,"),
    "one shared copy helper serves the editor link, the read-only link and the nav icon");
  assert(!files.includes("await navigator.clipboard.writeText(linkFor(false));") &&
    !files.includes("await navigator.clipboard.writeText(linkFor(true));"),
    "the old await-the-build-then-write copies are gone");
  assert(files.includes("} catch { copied = false; }") &&
    files.includes("if (link) showCopyFallback(link, anchor);"),
    "a refused write is caught and routed to the fallback, never silent");
  assert(files.includes("input.type = \"text\"; input.readOnly = true; input.value = link;") &&
    files.includes('title: "Copy the link manually",') &&
    files.includes("showConfirm({"),
    "the fallback presents the full link in a selected field in the one confirm dialog");
  assert(files.includes("if (!await copyReadOnlyLink(btn)) return;"),
    "the nav icon shows its Copied check only on a copy that really happened");
});

await test("audit #7: blocked storage cannot strand the page on Loading…; one safe-storage helper (2026-12-24)", () => {
  // Pre-fix, the splitter's panelW read, the Read-Only startup
  // read and the theme picker's first apply all touched
  // localStorage unguarded at module/startup time. In a context
  // where storage access throws (blocked cookies, sandboxed
  // embeds), the module graph died before first render and the
  // page sat on "Loading…" forever. The rule now: js/storage.js
  // is the ONLY place that touches Web Storage — storeGet reads
  // as null, storeSet/storeRemove are silent no-ops when blocked
  // — and every call site routes through it. (The pre-paint boot
  // script in index.html cannot import modules; it keeps its own
  // single try/catch around its reads, pinned below.)
  const read = rel => fs.readFileSync(new URL("../" + rel, import.meta.url), "utf8");
  const storage = read("js/storage.js");
  assert(storage.includes("export const storeGet = (key, session = false)") &&
    storage.includes("export const storeSet = (key, value, session = false)") &&
    storage.includes("export const storeRemove = (key, session = false)"),
    "storage.js exports the one storeGet/storeSet/storeRemove helper");
  assert(storage.includes("window.sessionStorage : window.localStorage") &&
    (storage.match(/catch/g) || []).length >= 4,
    "the helper covers both storage areas and guards every access");
  const direct = /(?:localStorage|sessionStorage)\.(?:getItem|setItem|removeItem)/;
  for (const rel of moduleFiles(fileURLToPath(new URL("../", import.meta.url)))) {
    if (rel === "js/storage.js") continue;
    assert(!direct.test(read(rel)), `${rel} touches Web Storage only through the helper`);
  }
  const app = read("js/app.js");
  assert(app.includes('const saved = storeGet("panelW");') &&
    app.includes('storeSet("panelW", w);'),
    "the splitter reads and writes its width through the helper");
  assert(app.includes('(storeGet("readOnly") ??') && app.includes('storeGet("panelHidden")) === "1");'),
    "the Read-Only startup read goes through the helper");
  assert(app.includes('storeSet("draftV3", JSON.stringify({ version: 3, frag, state, view, ts: Date.now() }));') &&
    app.includes('JSON.parse(storeGet("draftV3"))'),
    "the draft save (#3 gate, with the B4R write timestamp) and restore go through the helper");
  const theme = read("js/editor/theme-picker.js");
  assert(theme.includes('apply(storeGet("uiTheme") || "auto");') &&
    theme.includes('storeSet("uiTheme", pref);'),
    "the theme picker's first apply reads through the helper");
  const pins = read("js/editor/pins.js");
  assert(pins.includes('if (storeGet("pinSort") === "number") pinSort = "number";') &&
    pins.includes('JSON.parse(storeGet("pinFoldedSides") || "[]")'),
    "the Pins viewer preferences read through the helper");
  const files = read("js/editor/files.js");
  assert(files.includes('linkImgChoice = storeGet("linkImgChoice") || "auto";') &&
    files.includes("saveDraft(frag);") && !files.includes('storeSet("draftV3"'),
    "files.js storage goes through the helper (link choice directly; the #3 draft write via app.js's saveDraft)");
  const index = read("index.html");
  assert(index.includes("try{var t=localStorage.getItem(\"uiTheme\");") &&
    index.includes("catch(e){document.documentElement.dataset.theme=\"light\";"),
    "the pre-paint boot script keeps its own guarded try/catch (it cannot import the helper)");
});

await test("audit B2: caretHistory truncates and resets with history — no caret from a discarded branch (2026-12-24)", () => {
  // Pre-fix, snapshot()'s new-branch path sliced history to
  // historyIdx + 1 but only PUSHED caretHistory, and load()
  // reset history without touching caretHistory. The arrays
  // diverged in length (startup itself ran 1 vs 2, because it
  // loads twice), so restore(idx) could read a caret belonging
  // to a discarded redo branch — or to the previous design.
  // The invariant now: caretHistory aligns 1:1 with history on
  // the live branch at every mutation site.
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert(app.includes("caretHistory = caretHistory.slice(0, historyIdx + 1);"),
    "snapshot() truncates caretHistory at the same index as history on a new branch");
  assert(app.includes("history = []; caretHistory = [];"),
    "load() resets caretHistory together with history");
  assert(app.includes("if (history.length > 100) { history.shift(); caretHistory.shift(); }"),
    "the 100-step cap still shifts both arrays together");
  assert(app.includes("{ history[historyIdx] = json; caretHistory[historyIdx] = caret ? {...caret} : null; }"),
    "the typing-coalesce path still rewrites both entries at the same index");
  const pins = fs.readFileSync(new URL("../js/editor/pins.js", import.meta.url), "utf8");
  assert.equal(pins.split("caretHistory[historyIdx] = {...caret};").length - 1, 3,
    "the arrow-key caret writes still update the current entry in place (all three sites)");
});

await test("audit B3: errors surface — every error report opens the Share section via showError (2026-12-24)", () => {
  // Pre-fix, some error reports wrote #status and nothing else:
  // #status lives inside the usually-closed Share section, so
  // "Image upload failed", a JSON-download failure and a share-link
  // encode failure were invisible — the user saw nothing happen.
  // Other sites already opened the section by hand (the damaged-
  // link and JSON-open paths). The rule now: ONE helper in app.js
  // does the whole surfacing (open the section, protect the
  // message from the next routine link refresh, set the text),
  // and every error call site routes through it. Success and info
  // messages keep writing #status directly, in place, unchanged.
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const files = fs.readFileSync(new URL("../js/editor/files.js", import.meta.url), "utf8");
  const image = fs.readFileSync(new URL("../js/editor/image.js", import.meta.url), "utf8");
  const pkg = fs.readFileSync(new URL("../js/editor/package.js", import.meta.url), "utf8");
  assert(app.includes("export const showError = msg => {") &&
    app.includes('$("shareStep").open = true; skipStatusOnce = true;') &&
    app.includes('$("status").textContent = msg;'),
    "app.js exports showError: open the Share section, skip the next routine status, set the text");
  assert(app.includes('showError(e.message + " Keeping your current chart.");'),
    "the hashchange damaged-link error routes through showError (audit #2 path)");
  assert(app.includes('showError(e.message +\n        (fb?.state ? " Showing your last part instead." : " Showing a blank part instead."));'),
    "the startup damaged-link error routes through showError (B4R: the fallback is the precedence winner, record or draft)");
  assert(app.includes("showError(`Your saved draft could not be migrated (${draftError.message})"),
    "the draft-migration error routes through showError");
  assert(files.includes("showError(`Could not open ${file.name}: ${e.message}`);"),
    "a JSON open/parse error routes through showError");
  assert(files.includes("} catch (e) { showError(e.message); }\n});"),
    "a JSON download error routes through showError (was hidden pre-fix)");
  assert(files.includes("catch (e) { showError(e.message); return; }"),
    "a share-link encode error in updateShareLink routes through showError (was hidden pre-fix)");
  assert(image.includes('showError("Image upload failed: " + err.message);'),
    "an image upload failure routes through showError (the audit's named example, was hidden pre-fix)");
  assert(pkg.includes("catch (e) { showError(e.message); return false; }") &&
    pkg.includes("} catch (e) { showError(e.message); }"),
    "library fetch and library load errors route through showError");
  assert(!files.includes('$("shareStep").open = true; setSkipStatusOnce(true);\n    $("status").textContent = `Could not open') &&
    !pkg.includes('$("shareStep").open = true; $("status").textContent'),
    "no error site still hand-rolls the open-section + status pair");
  assert(files.includes('$("status").textContent = `Share link ready (${linkFor(false).length} chars).`'),
    "the routine success message still writes #status directly (audit C3: full-link length, shortened)");
});

await test("audit B4: SVG upload preserves validated gradients + CSS, warns about the rest (2026-12-24)", () => {
  // Pre-fix, sanitizeSvg silently stripped <style>, <defs> and
  // gradients: an Inkscape/Figma file rendered flat or wrong and
  // the user was told nothing. The whitelist itself is unchanged
  // (nothing raw passes); what is new is (1) preservation of the
  // constructs that can be rebuilt from validated pieces —
  // gradients with plain-colour stops referenced by internal
  // url(#id) paints, class rules and style attributes converted
  // declaration by declaration — and (2) a visible warning in
  // the Image section naming whatever still had to be removed.
  const image = fs.readFileSync(new URL("../js/editor/image.js", import.meta.url), "utf8");
  const format = fs.readFileSync(new URL("../js/format.js", import.meta.url), "utf8");
  assert(image.includes("function svgDecls(text)") &&
    image.includes("function svgClassRules(css, dropped)") &&
    image.includes("function svgGradients(doc, dropped)"),
    "the sanitizer parses CSS declarations, class rules and gradients into validated pieces");
  assert(image.includes("const dropped = new Set();") &&
    image.includes('dropped.add("styles")') &&
    image.includes('dropped.add("gradients")') &&
    image.includes('dropped.add("effects")'),
    "every dropped construct is recorded in a category");
  assert(image.includes("return { clean: new XMLSerializer().serializeToString(root),") &&
    image.includes("const { clean, dropped } = sanitizeSvg(text);"),
    "sanitizeSvg returns the dropped list beside the cleaned SVG");
  assert(image.includes("svgUploadWarn = dropped.length ? svgWarnText(dropped) : \"\";") &&
    image.includes("could not be kept") &&
    image.includes("[svgUploadWarn, `Image loaded ("),
    "an upload with drops sets the warning, shown in the Image section's own note line");
  assert(image.includes('svgUploadWarn = ""; state.image = null;') &&
    image.includes('svgUploadWarn = "";'),
    "removing the image and raster uploads clear the warning");
  // The security posture is untouched: no raw style, no external
  // reference and no href is ever copied into the output.
  assert(!image.includes('setAttribute("style"') &&
    image.includes('a.name === "class" || a.name === "id" || a.name === "style"'),
    "class/id/style attributes are always removed, never copied");
  assert(format.includes("checkSvgSafety(svg)") &&
    !format.includes("const svgRefs = svg.replace(/url"),
    "canonicalizeState gates stored SVGs through the shared svgsafe checker (the byte-regex deny-list is retired)");
  assert(image.includes("const dangers = svgDanger(text);") &&
    image.includes("checkSvgSafety(clean)"),
    "the upload door rejects dangerous input via svgDanger and asserts its cleaned output passes the same checker");
  // Behaviour at the format gate: a preserved-gradient SVG
  // round-trips; hostile references still throw.
  const lm = byPart("LM358");
  const gradData = "data:image/svg+xml," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><defs>' +
    '<linearGradient id="g1"><stop offset="0" stop-color="#ff0000"/>' +
    '<stop offset="1" stop-color="#0000ff"/></linearGradient></defs>' +
    '<rect width="10" height="10" fill="url(#g1)"/></svg>');
  const okState = canonicalizeState({ ...structuredClone(lm),
    image: { mode: "overlay", data: gradData } });
  assert.equal(okState.image.data, gradData,
    "a sanitized gradient SVG survives canonicalizeState unchanged");
  assert.throws(() => canonicalizeState({ ...structuredClone(lm),
    image: { mode: "overlay", data: "data:image/svg+xml," + encodeURIComponent(
      '<svg><rect width="9" height="9" fill="url(https://evil.example/x.svg)"/></svg>') } }),
    /sanitized/, "an external url() reference is still rejected");
  assert.throws(() => canonicalizeState({ ...structuredClone(lm),
    image: { mode: "overlay", data: "data:image/svg+xml," + encodeURIComponent(
      '<svg><rect width="9" height="9" fill="url(#g1)" href="#g1"/></svg>') } }),
    /sanitized/, "an href in a stored SVG is still rejected");
});

await test("audit B5: a failed library index shows an error + Retry in the panel, and a finished load repaints an open panel (2026-12-24)", () => {
  const js = fs.readFileSync(new URL("../js/editor/package.js", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // The load is a tracked state machine, not a bare promise whose
  // failure is swallowed into an empty list (the old chain resolved
  // [] on total failure, indistinguishable from "not yet loaded").
  assert(js.includes('let libraryState = "loading", libraryError = null;') &&
    js.includes('libraryState = "ready"') && js.includes('libraryState = "failed"') &&
    js.includes("export const libraryReady = loadLibraryIndex();") &&
    !js.includes('export const libraryReady = fetch("catalogue.json")'),
    "library index load tracks loading / ready / failed and keeps the error");
  // Single-flight: however often the panel opens or Retry is hit
  // mid-load, there is one fetch in flight.
  assert(js.includes("if (libraryLoad) return libraryLoad;") &&
    js.includes("libraryLoad = null;"),
    "one library fetch in flight at a time; the slot frees when it settles");
  // Failure paints into the panel itself: a plain-words message
  // with the reason, plus a Retry button that re-runs the fetch.
  assert(js.includes('if (libraryState === "failed")') &&
    js.includes('"Library could not be loaded"') &&
    js.includes('retry.className = "libRetry"; retry.textContent = "Retry";') &&
    js.includes('retry.addEventListener("click", retryLibrary);') &&
    js.includes("const retryLibrary = () => { loadLibraryIndex(); libraryPaint?.(); };"),
    "a failed load shows 'Library could not be loaded' + reason and a Retry button in the panel");
  assert(css.includes(".libBrowse button.libRetry{font-weight:600}"),
    "the Retry row is styled like the panel's other action rows");
  // "Still loading" is only the loading state now: a ready-but-empty
  // index no longer masquerades as loading.
  assert(js.includes('libraryState === "ready"') &&
    js.includes('"Library is still loading'),
    "the loading text is gated on the loading state, not on an empty list");
  // Repaint: the open panel registers its paint, a settling load
  // calls it while the Library panel is the open popup, and closing
  // the panel unregisters it.
  assert(js.includes("libraryPaint = paint;") &&
    js.includes('if (libraryPaint && popupEl?._menuKey === "library") libraryPaint();') &&
    js.includes("onClose: () => { libraryPaint = null;"),
    "a finished load repaints the open Library panel; closing unregisters the paint");
});

await test("audit B6: the library index loads first; catalogue.json is only a fallback, so the repo-served setup never fires its guaranteed 404 (2026-12-24)", () => {
  const js = fs.readFileSync(new URL("../js/editor/package.js", import.meta.url), "utf8");
  const build = fs.readFileSync(new URL("../scripts/build-library.mjs", import.meta.url), "utf8");
  const gen = fs.readFileSync(new URL("../scripts/gen-library-index.mjs", import.meta.url), "utf8");
  // Fetch order inside fetchLibraryIndex: the committed index is
  // requested first, catalogue.json only in its catch (fallback).
  const fn = js.slice(js.indexOf("const fetchLibraryIndex"), js.indexOf("let libraryLoad"));
  assert(fn.startsWith('const fetchLibraryIndex = () => fetch("library/index.json")') &&
    fn.indexOf('fetch("library/index.json")') < fn.indexOf('fetch("catalogue.json")') &&
    fn.includes(".catch(indexErr =>"),
    "the index fetch comes first and catalogue.json is only reached through its catch");
  // The B5 error semantics survive the reversal: a total failure
  // still reports the index error, never the catalogue's bare 404.
  assert(fn.includes("throw indexErr") &&
    fn.includes("the index request failed (HTTP ${r.status})"),
    "when both fetches fail, the reported error is still the index request's");
  // The reversal is sound because the two files are one generation:
  // build-library.mjs writes dist/catalogue.json from the same
  // collectEntries() output, in the same format, that
  // gen-library-index.mjs commits as library/index.json — and the
  // dist build copies library/ into dist, so the index is present
  // in the Actions setup too.
  assert(build.includes('path.join(dist,"catalogue.json"),JSON.stringify(entries,null,2)') &&
    build.includes('"library"') &&
    gen.includes("JSON.stringify(entries, null, 2)"),
    "catalogue.json and library/index.json are byte-identical generations of the same entries, and dist carries both");
});

await test("audit C1: narrow-width overflows — 320px panel floor, popup foot wrap, Orientation label column (2026-12-24)", () => {
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // (1) 320px: the 350px panel floor stays where it fits (360px
  // phones and up), and is given up below 360px, where the floor
  // itself is wider than the screen — no sideways scrolling.
  assert(css.includes("#panel{overflow:visible;min-width:350px}"),
    "the 350px panel floor is unchanged where it fits");
  assert(css.includes("@media(max-width:359px){#panel{min-width:0}}"),
    "below 360px the panel takes the screen width instead of forcing a sideways scroll");
  // (2) Block popup foot wraps: the edit-mode row (Remapping switch
  // + Duplicate + Delete + Done) is wider than the fixed 330px
  // popup at every width; nowrap shrank/pushed the label out.
  assert(css.includes(".popFoot{display:flex;align-items:center;gap:8px;flex-wrap:wrap}"),
    "the block popup's foot row wraps instead of shrinking the Remapping (dashed) label");
  // (3) Orientation label: the <=520px segRow label column is 68px
  // (the widest label, "Orientation", measures 65px at 12px; the
  // old 48px slid it under the control), the ctlIndent follows at
  // 68 + 8, and fontRow keeps its 48px column.
  assert(css.includes(".segRow{grid-template-columns:68px minmax(0,1fr)}") &&
    css.includes(".segRow{grid-template-columns:68px minmax(0,var(--ctlMax))}") &&
    css.includes(".fontRow{grid-template-columns:48px minmax(0,var(--ctlMax))}") &&
    css.includes(".ctlIndent{padding-left:76px}") &&
    !css.includes(".segRow{grid-template-columns:48px"),
    "narrow segRow label column fits 'Orientation' whole, fontRow and the indent keep their alignment");
});

await test("audit C2: touch + phone editing ergonomics — 16px touch controls, sticky chart, landscape columns, side-toggle hit area (2026-12-24)", () => {
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // (1) Touch devices (hover: none): every text control takes a
  // 16px floor — iOS Safari auto-zooms a focused control below
  // 16px, and the compact editor sizes them all at 12-14px. The
  // !important floor beats every per-control compact size at
  // once; hover-capable (desktop) rendering is untouched.
  assert(css.includes("@media(hover:none){\n  input,select,textarea{font-size:16px!important}\n}"),
    "touch devices get a 16px floor on input/select/textarea");
  // (2) Phone portrait: main becomes a block so the sticky
  // chart's containing block spans the whole page, and the chart
  // sticks at the top, page-background, height-capped; Read-Only
  // is guarded out (its own layout stands).
  assert(css.includes("@media(max-width:600px) and (orientation:portrait){") &&
    css.includes('html:not([data-read-only="1"]) body:not(.readOnly) main{flex:none;display:block}') &&
    css.includes("position:sticky;top:6px;z-index:30;background:var(--bg);max-height:56vh"),
    "portrait phone: block main + sticky capped chart, read-only guarded out");
  // (3) Landscape phone (short landscape viewport): the stacked
  // layout gives way to chart + editor columns, the panel
  // scrolling internally and the chart at full height.
  assert(css.includes("@media(max-width:1020px) and (max-height:500px) and (orientation:landscape){") &&
    css.includes("grid-template-columns:minmax(0,1fr) minmax(350px,44%);grid-template-rows:minmax(0,1fr)") &&
    css.includes("#chart svg{height:100%}"),
    "landscape phone: side-by-side columns, internal panel scroll, full-height chart");
  // (4) Side toggles: the 20px chip is unchanged, an invisible
  // ::after apron (inset -10px) makes the hit area ~40px.
  assert(css.includes(".sideEdge{position:relative}") &&
    css.includes('.sideEdge::after{content:"";position:absolute;inset:-10px}'),
    "side toggle hit area is ~40px via the invisible apron, chip box unchanged");
});

await test("audit C3: all-sizes UI — top-bar undo/redo + share/download, image field/note agreement, one link length, keyboard splitter, shorter Share messages (2026-12-24)", () => {
  const read = rel => fs.readFileSync(new URL("../" + rel, import.meta.url), "utf8");
  const html = read("index.html"), css = read("css/style.css"),
        app = read("js/app.js"), files = read("js/editor/files.js"),
        image = read("js/editor/image.js");
  const nav = html.slice(html.indexOf('<nav class="navRight"'),
                         html.indexOf("</nav>"));
  // (1) Undo/Redo act on the global history but lived only in the
  // Pins section header. They move (not copy) to the top bar as
  // ordinary nav buttons — same ids, so syncUndoButtons and the
  // click bindings follow untouched; the Pins header keeps its
  // own controls. Read-Only hides them with the rest of the nav.
  assert(nav.includes('id="undoBtn"') && nav.includes('id="redoBtn"') &&
    nav.includes('class="btn btn--md navBtn" type="button" data-tip="Undo (Ctrl/⌘+Z)"') &&
    !html.includes('id="undoBtn" type="button"') &&
    css.includes("button.navBtn:disabled{opacity:.4;cursor:default}") &&
    !css.includes(".hdrOpts #undoBtn") && !css.includes("#undoBtn,#redoBtn{"),
    "undo/redo are top-bar nav buttons; the Pins-header styling is gone");
  assert(app.includes('$("undoBtn").addEventListener("click", undo);') &&
    app.includes('$("redoBtn").addEventListener("click", redo);'),
    "the id bindings (and Ctrl+Z/Y) are untouched by the move");
  // (2) Share/Download in the top bar in edit mode: the read-only
  // link copy icon and the Download menu were display:none outside
  // Read-Only. Only #editBtn (the exit-read-only button) stays
  // mode-gated now; the two affordances show in both modes, and
  // the Share section's 3+3 grid is not duplicated into the nav.
  assert(css.includes("#editBtn{display:none}") &&
    !css.includes("#editBtn,#copyNavBtn,#downloadWrap{display:none}") &&
    css.includes('body.readOnly .navRight>#copyNavBtn') &&
    html.split('id="copyLink"').length - 1 === 1 &&
    html.split('id="dlSvg"').length - 1 === 1,
    "copy-link icon + download menu show in edit mode too; editBtn alone stays read-only-only");
  // (3) Image field/note agreement: a loaded image with no file
  // name (LM358's embedded SVG, link copies) reads "Embedded
  // image" in the field, matching the "Image loaded" note; no
  // image still reads empty (placeholder "No image").
  assert(image.includes('syncCtl($("imgName"), { value: !im ? "" : im.name || "Embedded image" })') &&
    image.includes("Image loaded ("),
    "the image field falls back to 'Embedded image' when bytes are loaded under no name");
  // (4) One link length: both Share readouts count the full link
  // as copied — #linkLen's totals include the "#" (urlBase + 1)
  // and #status reports linkFor(false).length, not frag.length.
  assert(files.includes('const urlBase = linkFor(false).split("#")[0].length + 1;') &&
    files.includes('$("status").textContent = `Share link ready (${linkFor(false).length} chars).`') &&
    !files.includes("(${frag.length} chars)"),
    "linkLen totals and the status both count the full copied link");
  // (5) Keyboard splitter: focusable role="separator" with the
  // width range as its aria value range; arrows step, Home/End
  // hit the clamps, and keys land on the same --panelW + stored
  // panelW pair as the drag (whose clamp expressions are kept).
  assert(html.includes('<div id="splitter" role="separator" tabindex="0" aria-orientation="vertical"') &&
    html.includes('aria-valuemin="350" aria-valuemax="1000"') &&
    app.includes('sp.addEventListener("keydown", e => {') &&
    app.includes('if (e.key === "ArrowLeft") w = panelW + step;') &&
    app.includes('if (e.key === "ArrowRight") w = panelW - step;') &&
    app.includes('sp.setAttribute("aria-valuenow", String(Math.round(panelW)))') &&
    app.includes("Math.max(350, innerWidth - e.clientX - 18)") &&
    css.includes("#splitter:focus::before,#splitter:focus::after"),
    "the splitter is a keyboard-operable separator with aria-valuenow tracking");
  // (6) Shorter routine Share messages: copy confirmations and
  // the ready/download statuses state the fact only. Error and
  // warning copy (showError sites, the no-image warnings) is not
  // touched by this item.
  assert(files.includes('"Editor link copied."') && files.includes('"Read-only link copied."') &&
    files.includes(' = "JSON downloaded.";') &&
    !files.includes("it opens this exact pinout, editable") &&
    !files.includes("distraction-free, with Edit to change it") &&
    !files.includes("nothing is stored on a server") &&
    !files.includes("Anyone opening it sees the full chart"),
    "routine Share success/status strings are one-fact lines");
});

await test("audit Batch D #2: duplication unification — one draft write, one remap-button sync, one side list, one comment chip (2026-12-24)", () => {
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const files = fs.readFileSync(new URL("../js/editor/files.js", import.meta.url), "utf8");
  const format = fs.readFileSync(new URL("../js/format.js", import.meta.url), "utf8");
  const codec = fs.readFileSync(new URL("../js/codec.js", import.meta.url), "utf8");
  const pins = fs.readFileSync(new URL("../js/editor/pins.js", import.meta.url), "utf8");
  const render = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  // Draft saving: app.js's saveDraft is the only routine draft
  // write (the startup legacy-migration write is a separate
  // one-time rescue with a different payload); files.js's link
  // refresh calls it with the frag it just encoded.
  assert(app.includes("export function saveDraft(frag) {"),
    "saveDraft is the shared draft write");
  assert.equal((app.match(/storeSet\("draftV3", JSON\.stringify\(\{ version: 3, frag, state, view, ts: Date\.now\(\) \}\)\)/g) || []).length, 1,
    "exactly one routine draftV3 payload write, inside saveDraft (B4R: the payload carries its write timestamp)");
  assert(!files.includes('storeSet("draftV3"') && files.includes("saveDraft(frag);"),
    "files.js holds no draft write of its own");
  // Remap button state: the aria-pressed/.on pair lives in
  // syncRemapView; load, buildEditor and the toggle call it.
  assert.equal(app.split('setAttribute("aria-pressed", String(view === "full"))').length - 1, 1,
    "the remap aria-pressed write exists once");
  assert.equal(app.split('classList.toggle("on", view === "full")').length - 1, 1,
    "the remap .on write exists once");
  assert.equal(app.split("syncRemapView();").length - 1, 3,
    "load, buildEditor and the Remap toggle all call the one sync");
  // Side lists: no module retypes the canonical list; the
  // sideDir vocabulary names the same list object.
  for (const [name, src] of [["format.js", format], ["codec.js", codec], ["pins.js", pins]])
    assert(!src.includes('["top", "left", "right", "bottom"]'),
      name + " uses SIDE_KEYS, not a retyped list");
  assert(SIDE_DIR_KEYS === SIDE_KEYS,
    "SIDE_DIR_KEYS is the canonical list under its own name");
  // Comment chip: one drawing function, one call per band path.
  assert(render.includes("function commentChip(x, cy, pin, comment) {"),
    "render.js draws the comment chip in one place");
  assert.equal(render.split("commentChip(").length - 1, 4,
    "one definition, one call per band path (L/R, T/B, GND band, and the EP callout row — EP redesign 2026-12-26)");
});

await test("library family labels: ch32v203/dac resolve via LIB_FAM_LABELS, not the Title-Case fallback", () => {
  const js = editorSource();
  assert(js.includes('ch32v203: "CH32V203"'),
    "CH32V203 family label in the map (fallback would read Ch32v203)");
  assert(js.includes('dac: "DAC"'),
    "DAC family label in the map (fallback would read Dac)");
  // ch32fun ship (library 119) family slugs: every ch32 slug in the
  // shipped tree resolves via the map — zero Title-Case fallbacks.
  for (const [slug, label] of [["ch32l103", "CH32L103"], ["ch32v002", "CH32V002"],
    ["ch32v004", "CH32V004"], ["ch32v005", "CH32V005"], ["ch32v006", "CH32V006"],
    ["ch32v103", "CH32V103"], ["ch32v208", "CH32V208"], ["ch32v307", "CH32V307"],
    ["ch32x033", "CH32X033"], ["ch32x035", "CH32X035"], ["ch57x", "CH57x"],
    ["ch58x", "CH58x"], ["ch641", "CH641"]])
    assert(js.includes(`${slug}: "${label}"`),
      `${label} family label in the map (fallback would read ${slug[0].toUpperCase() + slug.slice(1)})`);
  // Naming audit #2: famous-MCU pre-clearance (the cpu category, the
  // ti/nxp/mos-technology vendors, 18 families incl. the held Tier 2
  // slugs) + hygiene pins for slugs that already display correctly by
  // fallback — pinned so a future slug rename can't silently change a
  // settled label. Digit-led and hyphenated keys are quoted in source.
  const pinned = (slug, label) =>
    js.includes(`${slug}: "${label}"`) || js.includes(`"${slug}": "${label}"`);
  assert(pinned("cpu", "CPU"),
    "CPU category label in LIB_CAT_LABELS (fallback would read Cpu)");
  for (const [slug, label] of [["ti", "TI"], ["nxp", "NXP"],
    ["mos-technology", "MOS Technology"], ["winbond", "Winbond"]])
    assert(pinned(slug, label), `${label} vendor label in LIB_VENDOR_LABELS`);
  for (const [slug, label] of [["esp8266", "ESP8266"], ["mcs48", "MCS-48"],
    ["msp430", "MSP430"], ["stm8", "STM8"], ["lpc1100", "LPC1100"],
    ["tms1000", "TMS1000"], ["pic12", "PIC12"], ["pic18", "PIC18"],
    ["pic24", "PIC24"], ["psoc1", "PSoC 1"], ["efm8", "EFM8"],
    ["rl78", "RL78"], ["68hc11", "68HC11"], ["68hc805", "68HC805"],
    ["rp2040", "RP2040"], ["rp2350", "RP2350"], ["nrf52", "nRF52"],
    ["dspic33", "dsPIC33"], ["8051", "8051"], ["audio", "Audio"],
    ["darlington", "Darlington"], ["display", "Display"], ["flash", "Flash"],
    ["motor", "Motor"], ["optocoupler", "Optocoupler"]])
    assert(pinned(slug, label), `${label} family label in LIB_FAM_LABELS`);
});

await test("image.src editor surface: Source seg, Apply refusals, export ruling, A5 designJson", () => {
  // Source pins over the editor sources (the behaviours themselves
  // are Playwright-verified on the real page; these pins keep the
  // wiring and the ruled messages from drifting silently).
  const img = fs.readFileSync(new URL("../js/editor/image.js", import.meta.url), "utf8");
  const files = fs.readFileSync(new URL("../js/editor/files.js", import.meta.url), "utf8");
  const pkg = fs.readFileSync(new URL("../js/editor/package.js", import.meta.url), "utf8");
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert(html.includes('data-img-source="upload"') && html.includes('data-img-source="link"')
    && html.includes('id="imgUrl"') && html.includes('id="imgApplyLink"'),
    "index.html carries the Source segmented control and the Image Link row");
  assert(img.includes("Image link refused: use HTTPS, not HTTP (mixed content)."),
    "Apply refuses http:// with the spec message");
  assert(img.includes("Linked SVG is not accepted. Upload the SVG instead, so it can be sanitized."),
    "Apply refuses linked SVG with the spec message");
  assert(img.includes("Image link could not be loaded: "), "Apply load failure keeps the previous source");
  assert(img.includes("Linked image — "), "note line names the linked source");
  assert(files.includes("if (im?.src) { wrap.hidden = true; im.link = null; return; }"),
    "refreshLinkImage writes no share copy for a src state");
  assert(files.includes("PNG export stopped: the chart's image is an external link"),
    "PNG export blocked for external src (copyright ruling)");
  assert(files.includes("carries the link, not a copy of the image"),
    "SVG export of an external src keeps the reference with the warning");
  assert(pkg.includes("if (c.image) c.image.link = null;"),
    "A5: designJson excludes the manufactured share copy from the comparison");
});

await test("format rollout C4 + shared colour control: zones carry paints — presets write values, Custom writes hex (2026-12-25)", () => {
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const ctl = fs.readFileSync(new URL("../js/editor/colorctl.js", import.meta.url), "utf8");
  const sets = fs.readFileSync(new URL("../js/editor/sets.js", import.meta.url), "utf8");
  const pop = fs.readFileSync(new URL("../js/editor/popups.js", import.meta.url), "utf8");
  assert(app.includes('["leadColor", LEAD_COLORS, "leadColor", "#c0c0c0", "Lead Color"]') &&
    app.includes('["pkgColor", PKG_COLORS, "pkgColor", "#111111", "Package Color"]') &&
    app.includes('["markingColor", MARKING_COLORS, "markingColor", null, "Marking Color"]'),
    "zone defaults are the default paints (the C3 state form)");
  assert(app.includes("buildColorZones") && app.includes("makeColorControl") &&
    app.includes("nameOf: v => colorNameOf(colors, v)") &&
    app.includes("presets: Object.entries(colors).map(([name, value]) => ({ name, value }))"),
    "zones are built by the shared control, presets = the zone table in order, names via colorNameOf");
  assert(ctl.includes("export function makeColorControl") && ctl.includes("parseHex") &&
    ctl.includes('type="color"') && ctl.includes("Custom") &&
    ctl.includes("set(entry.value)") && ctl.includes("groupedColors()"),
    "one control: preset swatches write their paint value; Custom = native colour input + hex field; default presets are the grouped set palette");
  assert(sets.includes('makeColorControl({ label: "Background"') &&
    sets.includes('makeColorControl({ label: "Text"') &&
    !sets.includes("makeColorDropdown") && !pop.includes("openColorMenu"),
    "set colour fields call the shared control; the C4 zone menu and the sets-local copy are gone");
  // Every preset paint is a first-class state value through the
  // canonicalize funnel (the control can only write what the funnel
  // keeps), and a custom hex round-trips state -> file -> state.
  for (const [table, key] of [[LEAD_COLORS, "leadColor"], [PKG_COLORS, "pkgColor"], [MARKING_COLORS, "markingColor"]])
    for (const v of Object.values(table)) {
      const s = canonicalizeState({ ...blankPart("DIP-8"), style: { [key]: v } });
      assert.equal(s.style[key], v, `${key} preset ${String(v)} round-trips`);
    }
  const custom = canonicalizeState({ ...blankPart("DIP-8"),
    style: { leadColor: "#123abc", pkgColor: "#0a5c2e", markingColor: "#fed321" } });
  assert.deepEqual([custom.style.leadColor, custom.style.pkgColor, custom.style.markingColor],
    ["#123abc", "#0a5c2e", "#fed321"], "custom hex paints are state values");
  const file = parseJsonV1(jsonV1Text(custom));
  assert.deepEqual([file.style.leadColor, file.style.pkgColor, file.style.markingColor],
    ["#123abc", "#0a5c2e", "#fed321"], "custom hex paints reach the downloaded JSON unchanged");
});

await test("bug bundle 1+2: B5 predefined load asserts by-number; B4R open-part record; B2 phone chart cap; B3 lead basis", () => {
  const appJs = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const pinsJs = fs.readFileSync(new URL("../js/editor/pins.js", import.meta.url), "utf8");
  const filesJs = fs.readFileSync(new URL("../js/editor/files.js", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // B5: the catalogue branch of pinSortSorted asserts by-number
  // unless this part's own session toggled; load() resets the
  // session; the toggle records it. The stored localStorage
  // override keeps governing Custom parts only.
  assert(pinsJs.includes("if (isCataloguePart())") &&
    pinsJs.includes("return pinSortSession ? pinSortSession === \"number\" : true;"),
    "B5: catalogue parts assert by-number on load, session toggle excepted");
  assert(pinsJs.includes("export const resetPinSortSession = () => { pinSortSession = null; };") &&
    pinsJs.includes("pinSortSession = pinSort;"),
    "B5: the session choice is reset by load and set by the toggle");
  assert(appJs.includes("resetPinSortSession(); // B5:"),
    "B5: load() resets the pin-sort session");
  assert(pinsJs.includes("syncPinSortBtn(); // B5: the face marks the order"),
    "B5: buildPins syncs the toggle face with the order the list renders");
  // B4R (Bug Bundle 2, superseding Bundle 1's B4 session
  // mirror): the open part is persisted SYNCHRONOUSLY by
  // load() into the localStorage open-part record, load()
  // clears the replaced part's hash frag, and the link
  // refresh re-syncs the record with its frag. Startup
  // AWAITS the package index before validating any persisted
  // state (the B4R "Unknown package" race), then applies one
  // precedence: hash first; with no hash, the newer of the
  // record and the draft (tie to the draft).
  assert(appJs.includes("export function saveOpenPart(frag = null)") &&
    appJs.includes('storeSet("openPartV1", JSON.stringify('),
    "B4R: saveOpenPart writes the localStorage open-part record");
  assert(appJs.includes("saveOpenPart();") &&
    appJs.includes('window.history.replaceState(null, "", window.location.pathname + window.location.search);'),
    "B4R: load() persists the open part and clears the stale frag");
  assert(filesJs.includes("saveOpenPart(frag);") &&
    !filesJs.includes("sessionStateV1"),
    "B4R: the link refresh syncs the record with its frag; the session mirror is retired");
  assert(appJs.indexOf("await loadPackageIndex()") >= 0 &&
    appJs.indexOf("await loadPackageIndex()") < appJs.indexOf("let draft = null"),
    "B4R: startup awaits the package index before validating persisted states");
  assert(appJs.includes('storeGet("openPartV1")') &&
    appJs.includes("if (open?.state && (!draft?.state || (open.ts || 0) > (draft.ts || 0))) {"),
    "B4R: no-hash precedence — the newer of record and draft wins");
  assert(appJs.indexOf("open?.state && (!draft?.state") <
    appJs.indexOf('const lm358 = (await libraryReady)'),
    "B4R: the record restore runs before the fresh-landing fallback");
  // B2: inside the phone-portrait query the chart SVG is capped
  // by a vh length, so the 56vh wrap cap binds the SVG itself
  // instead of letting a tall chart overflow over the editor
  // (percentage heights do not resolve through the clamped
  // flex wrap — measured). Scoped to the query: desktop CSS
  // is untouched.
  const pq = css.indexOf("@media(max-width:600px) and (orientation:portrait)");
  assert(pq > 0 && css.indexOf('body:not(.readOnly) #chart svg{max-height:calc(56vh - 56px)}', pq) > pq,
    "B2: the portrait phone query caps the chart SVG by a vh length");
  // B3 basis: an IMG part's chart and preview are byte-identical
  // across lead colours (the renderer paints no lead-coloured
  // element for image packages — the Lead zone's IMG gate is
  // consistent), while a plain SOIC part's chart DOES follow
  // leadColor (the control's value is the render's value).
  for (const name of ["ESP32-WROOM-32", "Raspberry Pi Pico"]) {
    const base = canonicalizeState(structuredClone(byPart(name)));
    const recoloured = canonicalizeState(structuredClone(
      { ...byPart(name), style: { ...(byPart(name).style || {}), leadColor: "#12ab34" } }));
    assert.equal(renderSVG(recoloured, { view: "full" }), renderSVG(base, { view: "full" }),
      `B3: ${name} chart ignores leadColor (IMG)`);
    assert.equal(renderPackagePreview(recoloured), renderPackagePreview(base),
      `B3: ${name} preview ignores leadColor (IMG)`);
  }
  const lm = canonicalizeState(structuredClone(byPart("LM358")));
  const lmGold = canonicalizeState(structuredClone(
    { ...byPart("LM358"), style: { ...(byPart("LM358").style || {}), leadColor: "#d4a017" } }));
  assert.notEqual(renderSVG(lmGold, { view: "full" }), renderSVG(lm, { view: "full" }),
    "B3: LM358 chart follows leadColor");
});

await test("EP redesign: editor EP section — pinned on top, no side; Custom drag round-trip (2026-12-26)", () => {
  const pins = fs.readFileSync(new URL("../js/editor/pins.js", import.meta.url), "utf8");
  // The pin-0 rows head the list in buildPins, ahead of the
  // side groups, and pin 0's card joins them (key "EP")
  // whenever pin 0 is unplaced. B26 (2026-12-26): the
  // "EP / Pin 0" section title/header is REMOVED — no header
  // item is created for EP; the row simply shows first. B30
  // (2026-12-26): the drop zone's hint line is REMOVED too —
  // no EP zone element renders in any state; unplacing is
  // the silent wrap dragover onto the first side header.
  assert(!pins.includes('hdr: "EP / Pin 0"'),
    "B26: no EP / Pin 0 section header is created in buildPins");
  assert(!pins.includes("orderedItems.push({ zone: \"EP\" });"),
    "B30: no EP zone element is rendered in any state (the drop is silent)");
  assert(pins.includes('orderedItems.push({ pin, key: "EP" });'),
    "the unplaced pin-0 card belongs to the EP group, not a side");
  assert(!pins.includes("Pin 0 on no side"),
    "B30: the pin-0 hint line is removed from the editor entirely");
  assert(pins.includes('moveDragCard(drag, "EP", hdr);'),
    "B30: dragging pin 0 onto the first side header unplaces it (silent drop)");
  assert(pins.includes('item.key !== "EP"'),
    "no + add-pin button on the EP header (pin 0 is never minted by a side add)");
  // The drag round-trip at the data level: the sequence drag
  // commit writes each governed side from its cards — a side
  // whose cards all left writes the EMPTY sequence (or pin 0
  // would resurrect), and the EP group itself owns no side.
  assert(pins.includes("if (!cards.length && !cur.length) continue;"),
    "commitSeqDrag writes an emptied side's empty sequence");
  assert(!pins.includes('seqGroups.set("EP"'),
    "the EP section registers no side in seqGroups (it belongs to no side)");
  // Placement is exactly pin0DefOf over the part's sequences:
  // moving pin 0 into a side places it (normal pin); removing
  // it unplaces it (callout).
  const pc = { sidesABCD: { A: [{ offset: 1 }, 1, 2], B: [], C: [], D: [] } };
  assert.equal(pin0DefOf(pc), null, "no pin 0 in any sequence: unplaced");
  pc.sidesABCD.A = [{ offset: 1 }, 1, 0, 2];
  assert.deepEqual(pin0DefOf(pc), { side: "A", index: 1 }, "pin 0 placed in side A");
  pc.sidesABCD.A = [{ offset: 1 }, 1, 2];
  assert.equal(pin0DefOf(pc), null, "pin 0 dragged back out: unplaced again");
});

await test("B18: a sequence commit keeps sidePins4 derived from sides (the drag-wipe regression)", () => {
  // Mingjie 2026-12-26 (Arduino Uno): a pin-to-pin drag in the
  // by-sides editor "wipes all pins", while a gap-to-pin drag
  // works. Root cause (investigation, records/INVESTIGATION.md):
  // commitSeqDrag wrote the new sequence to pkgCustom.sides
  // alone; pkgCustom.sidePins4 — the store the listing rebuilds
  // its groups from — kept the old order, the two stores
  // disagreed, seqMatchFor no longer recognised the side as
  // governed, and the side fell back to a bare pin-only listing
  // (its offset cards and append row vanished; both sides for a
  // cross-side drag). The fix: ONE derivation
  // (format.js deriveSidePins4, the same one canonicalizeState
  // applies) stored by every sequence writer.
  const pinsSrc = fs.readFileSync(new URL("../js/editor/pins.js", import.meta.url), "utf8");
  assert(pinsSrc.includes('import { deriveSidePins4 } from "../format.js";'),
    "pins.js imports the one derivation");
  assert(pinsSrc.includes("const sp4 = deriveSidePins4(pc.sides, pc.type);"),
    "syncSidePins4 derives through the shared helper");
  const commit = pinsSrc.slice(pinsSrc.indexOf("function commitSeqDrag"),
    pinsSrc.indexOf("function commitBandDrag"));
  assert(commit.includes("syncSidePins4(); buildPins(); render();"),
    "commitSeqDrag refreshes the derived assignment before rebuilding");
  const add = pinsSrc.slice(pinsSrc.indexOf("function addPinToSide"),
    pinsSrc.indexOf("function removePin"));
  assert(add.includes("commitGroupSequence(grp39, els);") &&
         pinsSrc.includes("const commitGroupSequence = (grp, bandEls, opts = {}) => {") &&
         pinsSrc.slice(pinsSrc.indexOf("const commitGroupSequence"),
           pinsSrc.indexOf("const insertSeqOffset")).includes("syncSidePins4();"),
    "B39: addPinToSide's governed branch commits through the one path, which refreshes the derived assignment");
  const mat = pinsSrc.slice(pinsSrc.indexOf("function materialiseSides"),
    pinsSrc.indexOf("// Gap values live"));
  assert(mat.includes("syncSidePins4();"),
    "materialiseSides refreshes the derived assignment");
  // The derivation itself, on an Uno-shaped governed Custom
  // (offsets, a multi-row element, pin 0 placed): pin order per
  // chart side, offsets contributing nothing, pin 0 in no list.
  const sides = { A: [{ offset: 35.01 }, 1, 2, 3, { offset: 5.14 }, 4],
    B: [], C: [{ offset: 25.84 }, 0, { pin: 9, rows: 2 }, 8], D: [] };
  assert.deepEqual(deriveSidePins4(sides, "IMG"),
    { top: [], left: [1, 2, 3, 4], right: [9, 8], bottom: [] },
    "derivation: A=left, C=right; offsets skipped; pin 0 excluded; {pin,rows} counts");
  assert.equal(deriveSidePins4(sides, "QFN"), undefined,
    "quad type with a two-side-only derivation gets no sidePins4 (perimeter rules)");
  assert.deepEqual(deriveSidePins4({ A: [1], B: [2], C: [3], D: [4] }, "QFN"),
    { top: [4], left: [1], right: [3], bottom: [2] },
    "quad type with pins on all four sides keeps its derivation");
  assert.equal(deriveSidePins4(null, "IMG"), undefined, "no sides, no derivation");
  // The invariant the wipe broke, exercised end to end: take a
  // governed Custom state, perform the commit's data effect for
  // a pin swap (rewrite the sequence, then store the
  // derivation, exactly as commitSeqDrag now does), and the
  // result must already be canonical — canonicalizeState, which
  // re-derives sidePins4 from sides, must change nothing. Before
  // the fix the commit stored no derivation, so this equality
  // was the reload that "healed" the listing.
  const base = { ...structuredClone(GENERIC_EXAMPLE), pkg: "Custom",
    pkgCustom: { pins: 8, bodyW: 18, bodyL: 10, span: 15, pitch: 2.54, lead: 0.5,
      type: "IMG", img: { src: "x.png", w: 100, h: 80 },
      sides: { A: [{ offset: 35.01 }, 1, 2, 3, 4, { offset: 3.97 }],
               B: [], C: [{ offset: 25.84 }, 5, 6, 7, 8, { offset: 3.99 }], D: [] } } };
  const st = canonicalizeState(structuredClone(base));
  assert.deepEqual(st.pkgCustom.sidePins4,
    { top: [], left: [1, 2, 3, 4], right: [5, 6, 7, 8], bottom: [] },
    "canonicalize derives the assignment from the sequences");
  const dragged = structuredClone(st);
  dragged.pkgCustom.sides.A = [{ offset: 35.01 }, 1, 3, 2, 4, { offset: 3.97 }];
  dragged.pkgCustom.sidePins4 = deriveSidePins4(dragged.pkgCustom.sides, "IMG");
  assert.deepEqual(dragged.pkgCustom.sidePins4.left, [1, 3, 2, 4],
    "the swap is in the derived assignment too — the listing keeps governing the side");
  assert.deepEqual(canonicalizeState(dragged).pkgCustom.sidePins4,
    dragged.pkgCustom.sidePins4,
    "post-commit state is already canonical: no reload needed to heal it");
  // And the chart solver still reads the swapped side as a
  // sequence (sequenceMatches): pin centres follow the swapped
  // order's offsets, not a pitch-packed fallback.
  const pkg = pkgOf(dragged);
  const solved = solveSideSequences(pkg,
    physicalBands(pkg, activePins(dragged).filter(p => p.n !== 0)), dragged);
  assert(solved?.left && solved.left.entries.length === 4,
    "the swapped side still solves as a sequence");
});

await test("B16: switching to Custom seeds from the package in use — sequences included, stale Custom never restored", () => {
  // Mingjie 2026-12-26 (WROOM screenshot): switching from a
  // predefined package to Custom wiped the gaps (B13 seeded
  // geometry only), and a previously stored Custom could be
  // restored instead of the package on screen. Root cause
  // (records/INVESTIGATION.md): the switch never deleted
  // state.pkgCustom, so syncCustomPkg's `if (!state.pkgCustom)`
  // seed branch never ran for a part that had ever been Custom;
  // and seedFromPkg copied measures only, never the sequences.
  const pkg = fs.readFileSync(new URL("../js/editor/package.js", import.meta.url), "utf8");
  // R1: the switch handler discards a leftover pkgCustom when
  // entering Custom from a non-Custom package (the family-switch
  // conversion, prevPkg === "Custom", keeps its live Custom).
  assert(pkg.includes('if (state.pkg === "Custom" && prevPkg !== "Custom")\n    delete state.pkgCustom;'),
    "the pkg change handler discards a stale pkgCustom on entering Custom");
  // The seed extension: sequences + ep + silkRot copied from
  // the package in use, behind the pin-count guard, with the
  // derived assignment stored through the one derivation (B18).
  assert(pkg.includes("state.pkgCustom.sides = structuredClone(p.sidesABCD);"),
    "the seed copies the previous package's sequences (offsets included)");
  assert(pkg.includes("state.pkgCustom.pins === p.pins"),
    "the sequence copy is guarded on equal pin counts");
  assert(pkg.includes("const sp4 = deriveSidePins4(state.pkgCustom.sides, seedType);"),
    "the seed stores the derived assignment via deriveSidePins4");
  assert(pkg.includes("state.pkgCustom.ep = structuredClone(p.ep);") &&
         pkg.includes("state.pkgCustom.silkRot = p.silkRot;"),
    "the seed copies the EP object and the marking rotation");
  // The seeded shape is canonical: a state carrying exactly
  // what the seed writes survives canonicalizeState with its
  // sequences, offsets, ep and silkRot intact (this is the
  // state the WROOM/SOP-14 switches now produce).
  const sop14 = pkgById("SOP-14");
  const seeded = canonicalizeState({ ...structuredClone(GENERIC_EXAMPLE), pkg: "Custom",
    pkgCustom: { pins: sop14.pins, type: "SOIC", bodyW: 3.9, bodyL: 8.7,
      span: 6, pitch: 1.27, lead: 0.4,
      sides: structuredClone(sop14.sidesABCD),
      ep: structuredClone(sop14.ep), silkRot: sop14.silkRot } });
  assert.deepEqual(seeded.pkgCustom.sides, sop14.sidesABCD,
    "the seeded sequences (0.54 offsets and the pin-0 element included) survive canonicalize");
  assert.deepEqual(seeded.pkgCustom.ep, sop14.ep, "the seeded EP object survives");
  assert.equal(seeded.pkgCustom.silkRot, 90, "the seeded silkRot survives");
  assert.deepEqual(seeded.pkgCustom.sidePins4.left, [1, 2, 3, 4, 5, 6, 7],
    "the derived assignment matches the seeded sequences");
});

await test("B17+B8+B31+B27: offset fidelity — the pair field stores the composed total exactly as entered; the popup no longer touches offsets", () => {
  // B17 investigation numbers (records/INVESTIGATION.md):
  // storage and solver were always faithful (770 stored
  // offsets, recompose loss 0), but two commit paths rewrote
  // data the user never edited: (1) the popup prefilled
  // {rows: 1, mm: 0} — a no-edit commit moved a pin a full
  // pitch (the Pico's 1.27 mm lead became 5.08); (2) the
  // unsigned rows clamp rewrote a negative trailing offset to
  // its mm remainder (-20.08 -> +0.24). B17 fixed both inside
  // the rows+mm editor; B8 then DELETED the decomposition, so
  // fidelity became structural: one signed mm field, prefilled
  // with the actual space, committing exactly the typed value.
  // B31 closes the popup half of the story for good: the block
  // popup's Offset type is REMOVED, so no popup prefill or
  // popup commit can ever rewrite an offset again — the only
  // offset editor left is the in-place card.
  const pinsSrc = fs.readFileSync(new URL("../js/editor/pins.js", import.meta.url), "utf8");
  assert(!pinsSrc.includes("const offsetInit") && !pinsSrc.includes("spaceMm") &&
    !pinsSrc.includes("const writeSeqSpace") && !pinsSrc.includes("const leadingSeqEl"),
    "B31: the popup's offset prefill and its sequence write path are deleted");
  assert(!pinsSrc.includes("{ rows: 1, mm: 0 }") && !pinsSrc.includes("decomposeOffset"),
    "the one-row prefill default and the decomposition are gone");
  // B27: the card commit is the pair writer — the composed
  // total (rows x pitch + signed mm) is stored exactly as
  // entered, the pair preserved alongside it (editor state
  // only), no recomposition, no clamp, no roll-up.
  // RE-PINNED (B38): the preserved pair is {r, signed mm};
  // the B27 form {r, s, m} split sign from magnitude for the
  // toggle, which B38 deleted.
  assert(pinsSrc.includes("el.offset = p.total;") &&
    pinsSrc.includes("el.pair = { r: p.rows, m: p.mm }"),
    "the pair commit stores the composed total exactly as entered");
  // The census result the decomposition era established, kept
  // as the data statement it always was: stored values were
  // never wrong (WROOM A 7.23 @1.27; Pico 1.27 @2.54; the
  // -20.08 trailing case) — only the editor's view of them
  // lied, and B8 removed the view, not the data.
  const fmt = v => { const x = Math.round((v || 0) * 10000) / 10000;
    return Object.is(x, -0) ? 0 : x; }; // pins.js fmtOffsetVal, replicated (B32: 4dp — was 3dp)
  for (const v of [7.23, 1.27, -20.08, 0.63, 35.01, 1.005, 0.8225])
    assert.equal(fmt(v), v, `the offset display shows ${v} at its stored precision`);
});


// B9/B10 (2026-12-26): the by-sides redesign — TWO header
// buttons (pin + offset, no menu), the dashed end-append row
// DELETED, and AUTO-CALCULATION: the side's LAST offset is
// always the compensator, re-derived from the SOLVER's fill
// accounting on every insert / remove / value edit, so the
// side always fills its axis exactly (the compensator may go
// negative). Behavioural proof (74HC00 SOIC Custom click
// matrix, exact sequences) is the run's Playwright gate —
// work/verify-b9b10.mjs; this test pins the structure.
await test("editor: B9/B10 header buttons + solver compensation", () => {
  const pins = fs.readFileSync(new URL("../js/editor/pins.js", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // The compensator is derived from the solver's accounting
  // (the B17 lesson: never a second, divergent computation).
  assert(pins.includes("const compensateSide = (side, keepTrailing = false) => {") &&
         pins.includes("solveSideSequences(pkg, bands, state)") &&
         pins.includes("const trail = axis - Math.max(...centres) / solved.unitK - otherSum;"),
    "the compensator is re-derived from solveSideSequences");
  // The old machinery is gone: no editor-side remainder walk,
  // no end-append birth path, no dashed append row anywhere.
  assert(!pins.includes("seqRemainder") && !pins.includes("appendSeqOffset") &&
         !pins.includes("seqAppend") && !css.includes(".seqAppendBtn"),
    "seqRemainder / appendSeqOffset / the append rows are deleted");
  // The header carries TWO explicit buttons; insertion is the
  // header's job, and the EP section takes no part.
  assert(pins.includes('addOff.className = "pinSideAdd pinSideAddOff"') &&
         pins.includes("addOffsetToSide(item.key)"),
    "the side header builds the Offset button beside the pin button");
  // Every mutation path compensates: header pin insert (before
  // the trailing compensator), header/Shift+Enter offset
  // insert, offset value edits (non-last), offset removal,
  // pin removal.
  assert(pins.includes("els.splice(els.length - 1, 0, n);") &&
         pins.includes("commitGroupSequence(grp39, els);"),
    "B39: addPinToSide inserts before the band-trailing compensator and commits (which compensates)");
  assert(pins.includes("const insertSeqOffset = (grp, atPin = null) => {") &&
         pins.includes("els.splice(bp, 0, { offset: pitch });"),
    "B39: one band-order insertion path serves the header button and Shift+Enter");
  assert(pins.includes("if (grp.homeRev) compensateLeading(side);") &&
         pins.includes("else compensateSide(side);") &&
         pins.includes("{ skipCompensate: item.bandPos === item.bandLen - 1 }"),
    "B39: editing a non-band-trailing offset is absorbed at the band's trailing end (compensateSide / compensateLeading mirror); editing the band-trailing element itself stands");
});

await test("B39: solver band items — the one construction's mapping matrix", () => {
  // The solver emits offset elements as band items (band.
  // solvedItems), each carrying its home (stored) side +
  // stored sequence index. For every GOVERNED band, at every
  // orientation step: the items are exactly the stored
  // sequence's elements (item count == sequence length), their
  // stored indices run monotonically (ascending in band order
  // for an unreversed band, descending for a reversed one),
  // pin items match the band's pin order, and offset items
  // point at the stored offset element with the same value.
  const fixtures = ["MC68HC11A8", "74HC02", "74HC08", "CP2102",
                    "ESP32-WROOM-32", "74HC00"];
  let governedBands = 0, reversedSeen = false;
  for (const name of fixtures) {
    const base = byPart(name);
    assert(base, name + ": fixture exists in the catalogue");
    const st0 = canonicalizeState(structuredClone(base));
    const pkg = pkgOf(st0);
    const defs = pkg?.sidesABCD;
    assert(defs, name + ": fixture carries definition sequences");
    const steps = pkg.sides === 4 ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 2, 3];
    for (const step of steps) {
      const st = { ...structuredClone(st0), orient: step };
      const bands = editorBands(st) ||
        (() => { const lr = editorSides(st);
                 return { left: lr.left, right: lr.right, top: [], bottom: [] }; })();
      for (const key of SIDE_KEYS) {
        const band = bands[key];
        if (!band || !band.solvedItems) continue;
        const pinNs = band.solvedItems.filter(i => i.kind === "pin").map(i => i.n);
        assert.deepEqual(pinNs, band.map(p => p.n),
          `${name} step ${step} ${key}: pin items are the band's pins in band order`);
        for (const it of band.solvedItems) {
          if (it.kind !== "offset") continue;
          const el = defs[it.side]?.[it.idx];
          assert(el && typeof el === "object" && "offset" in el &&
            Math.abs(el.offset - it.mm) < 1e-9,
            `${name} step ${step} ${key}: offset item (${it.side},${it.idx}) points at its stored element`);
        }
        if (!band.seqGoverned) continue;
        governedBands++;
        const seq = defs[band.homeSide];
        assert(seq, `${name} step ${step} ${key}: governed band has a home sequence`);
        assert.equal(band.solvedItems.length, seq.length,
          `${name} step ${step} ${key}: governed band items are the whole sequence, verbatim`);
        const idxs = band.solvedItems.map(i => i.idx);
        const want = band.homeRev ? [...idxs].sort((a, b) => b - a)
                                  : [...idxs].sort((a, b) => a - b);
        assert.deepEqual(idxs, want,
          `${name} step ${step} ${key}: stored indices run monotonically in band order (rev=${band.homeRev})`);
        if (band.homeRev) reversedSeen = true;
      }
    }
  }
  assert(governedBands >= 20, `governed bands exercised (${governedBands})`);
  assert(reversedSeen, "at least one reversed governed band exercised (the PLCC-52 class)");
});

await test("B39: a band-frame leading edit advances exactly that band by one pitch", () => {
  // Simulate the editor's band-frame write at the solver
  // level: take a turned governed band whose FIRST item is an
  // offset, add one pitch to THAT element (addressed by its
  // item's home side + stored index), subtract one pitch from
  // the band's LAST item (compensation at the band's trailing
  // end), re-solve through chartBands with the modified
  // definition, and require: every pin centre of that band
  // moves by exactly one pitch (band-frame magnitude), and no
  // other band's centre moves at all.
  const cases = [["MC68HC11A8", null], ["74HC02", 2], ["74HC08", 2],
                 ["CP2102", null]];
  let edits = 0;
  for (const [name, onlyStep] of cases) {
    const st0 = canonicalizeState(structuredClone(byPart(name)));
    const pkg = pkgOf(st0);
    const numbered = activePins(st0).filter(p => p.n !== 0);
    const steps = pkg.sides === 4 ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 2, 3];
    for (const step of steps) {
      if (onlyStep != null && step !== onlyStep) continue;
      const st = { ...structuredClone(st0), orient: step };
      const bands = chartBands(pkg, numbered, st);
      if (!bands) continue;
      const centresOf = bs => Object.fromEntries(SIDE_KEYS.map(k =>
        [k, Object.fromEntries((bs[k]?.solvedEntries || []).map(e => [e.n, e.centre]))]));
      const before = centresOf(bands);
      for (const key of SIDE_KEYS) {
        const band = bands[key];
        if (!band?.seqGoverned || !band.solvedItems?.length) continue;
        const first = band.solvedItems[0];
        const last = band.solvedItems[band.solvedItems.length - 1];
        if (first.kind !== "offset" || last.kind !== "offset" ||
            first.side !== last.side || first.idx === last.idx) continue;
        const pitch = parseFloat(pkg.pitch) || 2.54;
        const defs2 = structuredClone(pkg.sidesABCD);
        defs2[first.side][first.idx] =
          { ...defs2[first.side][first.idx],
            offset: defs2[first.side][first.idx].offset + pitch };
        defs2[last.side][last.idx] =
          { ...defs2[last.side][last.idx],
            offset: defs2[last.side][last.idx].offset - pitch };
        const b2 = chartBands({ ...pkg, sidesABCD: defs2 }, numbered, st);
        if (!b2) continue;
        const after = centresOf(b2);
        const unitK = band.unitK;
        for (const k2 of SIDE_KEYS) {
          for (const [n, c] of Object.entries(before[k2])) {
            const d = Math.abs((after[k2]?.[n] ?? c) - c);
            if (k2 === key)
              assert(Math.abs(d - pitch * unitK) < 0.51,
                `${name} step ${step} ${key}: pin ${n} advances exactly one pitch (${d} vs ${pitch * unitK})`);
            else
              assert(d < 0.01, `${name} step ${step}: other band ${k2} pin ${n} does not move (${d})`);
          }
        }
        edits++;
      }
    }
  }
  assert(edits >= 4, `band-frame leading edits exercised (${edits})`);
});
