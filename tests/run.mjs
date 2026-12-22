// Test harness: node tests/run.mjs  (no dependencies, Node >= 18)
import assert from "node:assert";
import fs from "node:fs";
import { GENERIC_EXAMPLE, PACKAGES, normalizeState, epOf, pkgById } from "../js/data.js";
// Examples are standalone JSON (the submission format); tests load the
// same files the site loads, so a broken submission fails here.
const EXAMPLE_INDEX = JSON.parse(fs.readFileSync(new URL("../examples/index.json", import.meta.url), "utf8"));
const CATALOGUE = EXAMPLE_INDEX.map(c =>
  JSON.parse(fs.readFileSync(new URL("../examples/" + c.file, import.meta.url), "utf8")));
const byPart = part => CATALOGUE.find(p => p.part === part);
import { renderSVG, renderPackagePreview, footprintBox } from "../js/render.js";
import { pack, unpack, encodeState, decodeState } from "../js/codec.js";

let passed = 0, failed = 0;
const test = (name, fn) => Promise.resolve()
  .then(fn).then(() => { passed++; console.log("ok  ", name); })
  .catch(e => { failed++; console.log("FAIL", name, "-", e.message); });
const blocks = s => s.pins.flatMap(p => p.rows.flat());

await test("examples index matches files, sorted, part/pkg agree", () => {
  const files = fs.readdirSync(new URL("../examples/", import.meta.url))
    .filter(f => f.endsWith(".json") && f !== "index.json").sort();
  assert.deepEqual(EXAMPLE_INDEX.map(c => c.file).sort(), files, "every example file indexed, no orphans");
  const parts = EXAMPLE_INDEX.map(c => c.part);
  assert.deepEqual(parts, [...parts].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), "index sorted by part");
  EXAMPLE_INDEX.forEach((c, i) => {
    assert.equal(CATALOGUE[i].part, c.part, c.file + " part");
    assert.equal(CATALOGUE[i].pkg, c.pkg, c.file + " pkg");
  });
});
await test("examples + generic example normalize and render both views", () => {
  for (const part of [...CATALOGUE, GENERIC_EXAMPLE]) {
    const s = normalizeState(structuredClone(part));
    for (const view of ["full", "no-remap"]) {
      const svg = renderSVG(s, { view });
      assert(svg.startsWith("<svg"), "svg root");
      assert(svg.includes(s.part), "title present");
      assert(!svg.includes("NaN") && !svg.includes("undefined"), "no NaN/undefined");
    }
  }
});
await test("no-remap view hides dashed functions, full view shows them", () => {
  const s = normalizeState(structuredClone(byPart("CH32V003J4M6")));
  assert(renderSVG(s, { view: "full" }).includes("T2CH3_"));
  assert(!renderSVG(s, { view: "no-remap" }).includes("T2CH3_"));
});
await test("badges lead rows, comments end rows, after normalize", () => {
  for (const part of CATALOGUE) {
    const s = normalizeState(structuredClone(part));
    for (const pin of s.pins) for (const row of pin.rows) {
      const kinds = row.map(b => b.badge || b.badgeSpacer ? "B" : b.comment ? "C" : "F").join("");
      assert(/^B*F*C?$/.test(kinds), `row order ${kinds}`);
    }
  }
});
await test("codec round-trip preserves blocks, flags, sets", async () => {
  for (const part of [...CATALOGUE, GENERIC_EXAMPLE]) {
    const s = normalizeState(structuredClone(part));
    s.showLegend = false; s.showNoRemapBadge = false;
    const back = await decodeState(await encodeState(s));
    assert.equal(blocks(back).length, blocks(s).length, "block count");
    assert.equal(back.showLegend, false); assert.equal(back.showNoRemapBadge, false);
    assert.equal(back.part, s.part);
  }
});
await test("badge set (unified color) round-trips", async () => {
  const s = normalizeState(structuredClone(byPart("CH32V003J4M6")));
  const badge = blocks(s).find(b => b.badge); badge.cat = "Timer";
  const back = await decodeState(await encodeState(s));
  assert.equal(blocks(back).find(b => b.badge).cat, "Timer");
});
await test("custom sets and custom package round-trip", async () => {
  const s = normalizeState(structuredClone(GENERIC_EXAMPLE));
  s.sets = [{ name: "Mine", bg: "#123456", fg: "#abcdef" }];
  s.pkg = "Custom";
  s.pkgCustom = { pins: 8, bodyW: 3.9, bodyL: 5, span: 6, pitch: 1.27, lead: 0.45, type: "DIP", auto: ["bodyL"] };
  const back = await decodeState(await encodeState(s));
  assert.deepEqual(back.sets, s.sets); assert.deepEqual(back.pkgCustom, s.pkgCustom);
});
await test("legacy p1 object link still decodes", async () => {
  const s = normalizeState(structuredClone(byPart("CH32V003J4M6")));
  const bytes = new TextEncoder().encode(JSON.stringify(s));
  const stream = new Blob([bytes]).stream()
    .pipeThrough(new CompressionStream("deflate-raw"));
  const buf = Buffer.from(await new Response(stream).arrayBuffer());
  const frag = "p1." + buf.toString("base64url");
  const back = await decodeState(frag);
  assert.equal(back.part, s.part);
});
await test("pack/unpack is lossless for pins", () => {
  const s = normalizeState(structuredClone(byPart("CH32V003J4M6")));
  const back = normalizeState(unpack(pack(s)));
  assert.equal(blocks(back).length, blocks(s).length);
});
await test("packages have sane metadata", () => {
  assert.equal(PACKAGES.length, 51, "51 packages (SSOP-36 added 2026-12-22)");
  const ssop36 = pkgById("SSOP-36");
  assert.equal(ssop36.pins, 36); assert.equal(ssop36.body, "7.6 × 10.3 mm");
  assert.equal(ssop36.pitch, "0.5 mm"); assert.equal(ssop36.span, "10.4 mm");
  for (const p of PACKAGES) {
    assert(p.pins >= 3, p.id + " pin count");
    assert(parseFloat(p.pitch) > 0 && parseFloat(p.lead) > 0, p.id + " pitch/lead");
  }
});
await test("chart is mirror-symmetric in width and centered title", () => {
  const s = normalizeState(structuredClone(byPart("CH32V003J4M6")));
  const svg = renderSVG(s, { view: "full" });
  const cx = +svg.match(/data-content-x="(\d+)"/)[1];
  const cw = +svg.match(/data-content-w="(\d+)"/)[1];
  assert(svg.includes(`x="${cx + cw / 2}"`), "title at exact content centre");
});
await test("link length stays reasonable", async () => {
  const frag = await encodeState(normalizeState(structuredClone(byPart("CH32V003J4M6"))));
  assert(frag.length < 900, `J4M6 link ${frag.length} chars`);
  console.log("     J4M6 link:", frag.length, "chars");
});
await test("badge reserve from real badges only", () => {
  const s = normalizeState(structuredClone(byPart("74HC00")));
  const withBadges = renderSVG(s, { view: "full" });
  for (const pin of s.pins) for (const row of pin.rows)
    pin.rows[pin.rows.indexOf(row)] = row.filter(b => !b.badge);
  const noBadges = renderSVG(s, { view: "full" });
  const chipX = svg => { const footY = +svg.match(/data-foot-y="([\d.]+)"/)[1];
    return Math.max(...[...svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="150"/g)]
    .filter(m => +m[1] < 1400 && +m[2] < footY - 1).map(m => +m[1])); }; // pin area, not legend
  assert(chipX(noBadges) >= chipX(withBadges), "reserve kept");
});
await test("chart canvas crops to content with a boundary", () => {
  const s = normalizeState(structuredClone(byPart("74HC00"))); // 1-2 cols
  const svg = renderSVG(s, { view: "full" });
  const w = +svg.match(/width="(\d+)"/)[1];
  assert(w < 1700, `74HC00 width ${w}, was 2800`);
  assert(svg.includes('fill="#ffffff"/>'), "boundary border");
});
await test("grayed-out pins beyond package count do not affect chart", async () => {
  const base = normalizeState(structuredClone(GENERIC_EXAMPLE)); // SOP-8
  const s = structuredClone(base);
  for (let n = 9; n <= 12; n++) s.pins.push({ n, rows: [[
    { badge: "A", cat: "ADC" }, { badge: "IO", cat: "GPIO" },
    { badge: "P", cat: "Power" }, { badge: "G", cat: "Ground" },
    { label: "HIDDEN" + n, cat: "Timer", kind: "r" },
    { spacer: true }, { spacer: true }, { spacer: true },
    { label: "FARAWAY", cat: "Timer" },
    { comment: "a very long hidden comment" }]] });
  assert.equal(renderSVG(s), renderSVG(structuredClone(base)),
    "chart identical with greyed pins present");
  assert.equal(s.pins[0].rows[0].filter(b => b.badgeSpacer).length,
    base.pins[0].rows[0].filter(b => b.badgeSpacer).length,
    "normalize adds no badge spacers from grayed pins");
  const back = await decodeState(await encodeState(s));
  assert.equal(back.pins.length, 12, "grayed pins survive share link");
  // QFN: greyed pins must not widen the diamond fan-out either
  const q = structuredClone(base); q.pkg = "QFN-16"; q.pins = [];
  for (let n = 1; n <= 64; n++)
    q.pins.push({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] });
  const q16 = structuredClone(q); q16.pins = q16.pins.slice(0, 16);
  assert.equal(renderSVG(q), renderSVG(q16), "QFN chart identical");
});
await test("2026-12-22 defaults: Title/Block/Spec bold, silk normal, blocks 150x50, silk 90 CW; old links keep old defaults", async () => {
  const s = normalizeState(structuredClone(GENERIC_EXAMPLE));
  const svg = renderSVG(s);
  assert(svg.includes('width="150" height="50"'), "block 150x50");
  assert(svg.includes('font-size="100"'), "title 100");
  assert(svg.includes('rotate(90 '), "silkscreen 90 CW");
  assert(!svg.replace(/<g data-brand="1"[\s\S]*?<\/g>/, "").includes('font-weight="600"'),
    "no 600 block weight (chart brand mark excepted)");
  assert(/rotate\(90 [^)]*\)"><text[^>]*font-weight="400"/.test(svg), "silkscreen normal by default");
  const silkBold = structuredClone(s); silkBold.style = { bold:{ silk:true } };
  assert(/rotate\(90 [^)]*\)"><text[^>]*font-weight="700"/.test(renderSVG(silkBold)), "explicit silk bold renders bold");
  const silkBack = await decodeState(await encodeState(silkBold));
  assert.equal(silkBack.style.bold.silk, true, "explicit silk bold survives link");
  const silkDef = structuredClone(s); silkDef.style = {};
  const silkDefBack = await decodeState(await encodeState(silkDef));
  assert.equal(silkDefBack.style.bold.silk, false, "silk normal default survives link");
  const regular = structuredClone(s);
  regular.style = { bold:{ title:false, block:false, spec:false, silk:false }, silkRot:0 };
  const rsvg = renderSVG(regular);
  assert(rsvg.includes('font-weight="400"'), "regular = 400, visibly lighter than bold 700");
  const back = await decodeState(await encodeState(regular));
  assert.equal(back.style.bold.block, false, "all-regular survives link");
  assert.equal(back.style.silkRot, 0, "silk 0 survives link");
  const old = pack(structuredClone(s)); old[6] = (old[6] || []).slice(0, 16);
  while (old[6].length < 16) old[6].push(0);
  old[6][4] = 0; old[6][12] = 0;
  const oldBack = unpack(old);
  assert.equal(oldBack.style.chipW, 132); assert.equal(oldBack.style.silkRot, 0);
  assert.equal(oldBack.style.bold.block, false); assert.equal(oldBack.style.fonts.silk, "Sans");
});
await test("alignment geometry: margins, package width, legend area, vertical centre", () => {
  const attr = (svg, k) => +svg.match(new RegExp(`data-${k}="([\\d.-]+)"`))[1];
  for (const part of [...CATALOGUE, GENERIC_EXAMPLE])
    for (const footPos of ["left", "right"])
      for (const legendPos of ["left", "centre", "right"]) {
        const s = normalizeState(structuredClone(part));
        s.style = { ...(s.style || {}), footPos, legendPos };
        delete s.style.footW;
        const svg = renderSVG(s);
        const cx = attr(svg, "content-x"), cw = attr(svg, "content-w");
        const fw = attr(svg, "foot-w"), fx = attr(svg, "foot-x");
        const W = 2 * cx + cw, tag = `${s.part} ${footPos}/${legendPos}`;
        assert.equal(fw, Math.round(cw / 6), tag + " auto footW = content/6");
        assert.equal(fx, footPos === "right" ? W - cx - fw : cx, tag + " package edge at margin");
        const scale = +svg.match(/scale\(([\d.]+)\)/)[1];
        assert(Math.abs(scale * attr(svg, "foot-box-w") - fw) < 1, tag + " drawn = reserved width");
        const aL = attr(svg, "area-l"), aR = attr(svg, "area-r");
        if (footPos === "left") assert(aL >= cx + fw, tag + " legend clears package");
        else assert(aR <= W - cx - fw, tag + " legend clears package");
        assert(aL >= cx && aR <= W - cx, tag + " legend area inside margins");
        const [cropX, cropW] = svg.match(/viewBox="(-?\d+) 0 (\d+)/).slice(1).map(Number);
        assert.equal(cx - cropX, 50, tag + " left margin = spacing");
        assert.equal(cropX + cropW - (W - cx), 50, tag + " right margin = spacing");
        const footY = attr(svg, "foot-y");
        const footerH = attr(svg, "footer-h"), lsY = attr(svg, "legend-spec-y"),
              lsH = attr(svg, "legend-spec-h");
        // legend+spec block centre = footer centre
        assert(Math.abs((lsY + lsH / 2) - (footY + footerH / 2)) < 1,
          tag + " legend+spec vertically centred in footer");
        const legendY = Math.min(...[...svg.matchAll(/<rect x="[\d.]+" y="([\d.]+)" width="150"/g)]
          .map(m => +m[1]).filter(y => y >= footY - 1));
        assert(Math.abs(legendY - lsY) < 1, tag + " first legend row at block top");
      }
});
await test("right-margin spacing slot is legacy/ignored (mirrored side margin)", () => {
  const a = normalizeState(structuredClone(byPart("CH32V003J4M6")));
  a.style = { spacing: [50, 50, 50, 50, 50, 50, 25] };
  const b = structuredClone(a); b.style.spacing[1] = 150;
  assert.equal(renderSVG(b), renderSVG(a));
  const c = structuredClone(a); c.style.spacing[3] = 80;
  const svg = renderSVG(c);
  const cx = +svg.match(/data-content-x="(\d+)"/)[1];
  const cropX = +svg.match(/viewBox="(-?\d+) 0/)[1];
  assert.equal(cx - cropX, 80, "side margin field drives both sides");
});
await test("footprint box: per-side reserves, labels inside, preview matches", () => {
  for (const p of PACKAGES) {
    const box = footprintBox(p, p.id);
    assert(box.left >= 8 && box.right >= 8 && box.top >= 8, p.id + " pad");
    assert(Math.abs(box.width - (box.left + 520 + box.right)) < .01, p.id + " width");
    if (/^(DFN|WSON)/.test(p.id)) // 2-sided, nothing drawn left of body
      assert(box.left === 8, p.id + " left is pad only, left=" + box.left);
    if (/^QFN/.test(p.id)) // left pads (stub 6) + pad
      assert(box.left === 14, p.id + " left is stub+pad, left=" + box.left);
    const s = normalizeState({ ...structuredClone(GENERIC_EXAMPLE), pkg: p.id });
    const vb = renderPackagePreview(s).match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    assert(Math.abs(+vb[1] - box.width) < .1 && Math.abs(+vb[2] - box.height) < .1,
      p.id + " preview box");
  }
});

await test("show/hide switches geometry: all Package/Legend/Spec/Bands combos", () => {
  for (let mask = 0; mask < 16; mask++) {
    const s = normalizeState(structuredClone(GENERIC_EXAMPLE));
    s.showFootprint = !(mask & 1); s.showLegend = !(mask & 2);
    s.showPinBands = !(mask & 4);
    s.style = { ...(s.style || {}), showSpec: !(mask & 8) };
    const svg = renderSVG(s);
    assert(!svg.includes("NaN") && !svg.includes("undefined"), "combo " + mask);
    const cx = +svg.match(/data-content-x="(\d+)"/)[1];
    const aL = +svg.match(/data-area-l="([\d.-]+)"/)[1];
    if (!s.showFootprint) assert.equal(aL, cx, "package hidden: legend area full width");
    if (!s.showFootprint && !s.showLegend && mask & 8)
      assert.equal(+svg.match(/data-footer-h="([\d.]+)"/)[1], 0, "all footer hidden collapses");
  }
});
await test("No Remapping badge removed; GND pad is Pin 0 (QFN centre, 2-sided bottom)", () => {
  const q = normalizeState(structuredClone(byPart("CH592F")));
  for (const view of ["full", "no-remap"]) {
    const svg = renderSVG(q, { view });
    assert(!svg.includes("No Remapping"), view + ": no badge");
    assert(!svg.includes(">*</text>"), view + ": no * pin number");
    assert(svg.includes(">0</text>"), view + ": pin 0 labelled 0");
    assert(!svg.includes("data-pin0-band"), view + ": QFN keeps centre row, no bottom band");
  }
  assert(renderSVG(q, { view: "full" }).includes(">Remap</text>"), "legend Remap chip remains");
  const s = normalizeState(structuredClone(GENERIC_EXAMPLE)); // SOP-8 + EP data
  s.pins.push({ n: 0, rows: [[{ label: "GND", cat: "Ground" }]] });
  const svg = renderSVG(s);
  const yOf = label => Math.min(...[...svg.matchAll(new RegExp(`y="([0-9.]+)"[^>]*>${label}</text>`, "g"))].map(m => +m[1]));
  assert(svg.includes(">0</text>") && !svg.includes(">*</text>"), "2-sided pin 0 labelled 0");
  assert(yOf("GND") > yOf("PB1"), "2-sided GND bottom row below last pin pair");
  // narrow band + dashed connector + circled 0 on the line, derived gap
  const band = svg.match(/data-pin0-band="1" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"/);
  assert(band, "narrow pin0 band present");
  assert.equal(+band[3], 150 + 28, "narrow band = chip + 14 each side");
  const cx = +svg.match(/data-content-x="(\d+)"/)[1], cw = +svg.match(/data-content-w="(\d+)"/)[1];
  assert(Math.abs(+band[1] + +band[3] / 2 - (cx + cw / 2)) < 1, "band centred");
  const line = svg.match(/data-pin0-line="1" x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"[^>]*stroke-dasharray/);
  assert(line, "dashed connector present");
  const circle = svg.match(/data-pin0-circle="1" cx="([\d.]+)" cy="([\d.]+)" r="24"/);
  assert(circle && +circle[1] === +line[1], "circled 0 on the line");
  assert(+circle[2] - 24 >= +line[2] + 15, "circle >=15 clear of body");
  assert(+circle[2] + 24 <= +line[4] - 15, "circle >=15 clear of chip");
  assert(+circle[2] + 24 <= +band[2] - 8, "circle 8 clear of narrow band");
  assert.equal(+svg.match(/data-pin0-band-top="([\d.]+)"/)[1] - +line[2], 73, "derived gap body bottom -> band (64 + chip inset 9)");
  const hidden = structuredClone(s); hidden.showGndPad = false;
  assert(!renderSVG(hidden).includes(">0</text>"), "GND pad toggle hides Pin 0");
  const noBands = structuredClone(s); noBands.showPinBands = false;
  const nb = renderSVG(noBands);
  assert(!nb.includes("data-pin0-band=\"1\"") && nb.includes("data-pin0-line"), "bands off: band gone, line+0 remain");
  // codec bit 4 stays reserved/round-trips, never reused
  const legacy = structuredClone(s); legacy.showNoRemapBadge = false;
  assert(pack(legacy)[7] & 4, "reserved badge bit preserved in pack");
  assert.equal(unpack(pack(legacy)).showNoRemapBadge, false);
});
await test("EP: property on existing packages, codec flag, Pin 0 synthesis, footprint clean", async () => {
  const optional = ["SOP-8","SOP-14","SOP-16","SOP-20W","SOP-24W","SOP-28W","SSOP-36",
    "TSSOP-8","TSSOP-14","TSSOP-16",
    "TSSOP-20","TSSOP-24","TSSOP-28","TSSOP-38","MSOP-8","MSOP-10","VSSOP-8","VSSOP-10"];
  for (const id of optional) {
    const ep = epOf(pkgById(id));
    assert(ep && !ep.inherent, id + " EP optional");
  }
  assert.equal(epOf(pkgById("SOP-8")).size, "2.3 × 2.3 mm");
  assert.equal(epOf(pkgById("TSSOP-16")).size, "3.0 × 3.0 mm");
  for (const id of ["DFN-6","DFN-8","DFN-10","WSON-8","QFN-16","QFN-28","QFN-64"])
    assert(epOf(pkgById(id))?.inherent, id + " EP inherent");
  for (const id of ["SSOP-16","SSOP-20","SSOP-24","SSOP-28","DIP-8","SOT-223"])
    assert.equal(epOf(pkgById(id)), null, id + " no EP checkbox");
  // EP on, no Pin 0 data: synthesized bottom GND; codec bit 32 round-trips
  const s = normalizeState(structuredClone(GENERIC_EXAMPLE));
  assert(!renderSVG(s).includes("data-pin0-band"), "EP default off: no Pin 0");
  s.ep = true;
  const svg = renderSVG(s);
  assert(svg.includes("data-pin0-band") && svg.includes(">GND</text>"), "EP on synthesizes Pin 0");
  assert(pack(s)[7] & 32, "codec EP bit 32");
  const back = await decodeState(await encodeState(s));
  assert.equal(back.ep, true, "EP survives link");
  const off = await decodeState(await encodeState(normalizeState(structuredClone(GENERIC_EXAMPLE))));
  assert.equal(off.ep, false, "EP off survives link / old links default off");
  // SSOP with imported Pin 0 data renders bottom style, no EP flag needed
  const ssop = normalizeState(structuredClone(GENERIC_EXAMPLE));
  ssop.pkg = "SSOP-16";
  for (let n = 9; n <= 16; n++) ssop.pins.push({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] });
  ssop.pins.push({ n: 0, rows: [[{ label: "GND", cat: "Ground" }]] });
  assert(renderSVG(ssop).includes("data-pin0-band"), "SSOP imported Pin 0 bottom style");
  // DFN inherent with Pin 0 data: bottom style; without data: no row
  const dfn = normalizeState(structuredClone(GENERIC_EXAMPLE)); dfn.pkg = "DFN-8";
  assert(!renderSVG(dfn).includes("data-pin0-band"), "DFN no Pin 0 data: no row");
  dfn.pins.push({ n: 0, rows: [[{ label: "GND", cat: "Ground" }]] });
  assert(renderSVG(dfn).includes("data-pin0-band"), "DFN Pin 0 bottom style");
  // EP never drawn in footprint preview
  const prev = renderPackagePreview(s);
  assert(!/EP|GND/.test(prev), "footprint preview has no EP/GND");
  // multi-function EP widens narrow band
  const multi = structuredClone(s);
  multi.pins.push({ n: 0, rows: [[{ label: "GND", cat: "Ground" }, { label: "AGND", cat: "Ground" }]] });
  const mb = renderSVG(multi).match(/data-pin0-band="1" x="[\d.]+" y="[\d.]+" width="([\d.]+)"/);
  assert.equal(+mb[1], 2 * 150 + 14 + 28, "multi-chip band widens");
});
await test("chart brand: bottom centre, default on, ~1.8% width, zero height change, codec bit 64", async () => {
  const s = normalizeState(structuredClone(GENERIC_EXAMPLE));
  const on = renderSVG(s);
  assert(on.includes('data-brand="1"') && on.includes(">Pinout Atlas</text>"), "brand on by default");
  assert(!/limingjie|github\.io/.test(on), "no URL on chart");
  const fs = +on.match(/data-brand-fs="(\d+)"/)[1];
  const cropW = +on.match(/viewBox="-?\d+ 0 (\d+)/)[1];
  assert(Math.abs(fs / cropW - 0.018) < 0.002, `brand fs ${fs} ~1.8% of ${cropW}`);
  const cx = +on.match(/data-content-x="(\d+)"/)[1], cw = +on.match(/data-content-w="(\d+)"/)[1];
  const textX = +on.match(/<text x="([\d.]+)"[^>]*>Pinout Atlas<\/text>/)[1];
  assert(Math.abs(textX + 2.6 * fs - (cx + cw / 2)) < 1, "brand group centred");
  const off = structuredClone(s); off.showBrand = false;
  const offSvg = renderSVG(off);
  assert(!offSvg.includes('data-brand="1"'), "brand toggle off hides it");
  assert.equal(on.match(/height="(\d+)"/)[1], offSvg.match(/height="(\d+)"/)[1],
    "zero chart height change at default spacing");
  assert.equal(on.match(/width="(\d+)"/)[1], offSvg.match(/width="(\d+)"/)[1],
    "zero chart width change");
  // too-small bottom margin grows by exactly the shortfall, no more
  const tight = structuredClone(s); tight.style = { spacing: [50,50,0,50,50,50,25] };
  const tightOff = structuredClone(tight); tightOff.showBrand = false;
  const dh = +renderSVG(tight).match(/height="(\d+)"/)[1] -
             +renderSVG(tightOff).match(/height="(\d+)"/)[1];
  assert.equal(dh, fs + 20, "minimal growth = brand height + clearances");
  // codec: bit 64 = brand OFF; old links (bit clear) default ON
  assert(!(pack(s)[7] & 64), "brand on: bit 64 clear");
  assert(pack(off)[7] & 64, "brand off: bit 64 set");
  assert.equal((await decodeState(await encodeState(off))).showBrand, false, "brand off survives link");
  assert.equal((await decodeState(await encodeState(s))).showBrand, true, "brand on survives link");
  const legacy = pack(structuredClone(s)); legacy[7] &= ~64;
  assert.equal(unpack(legacy).showBrand, true, "old link defaults brand on");
});
await test("nav, favicon, native spinner statics", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  for (const id of ["navTitle","navSpec","editBtn","panelBtn","themeBtn","densityBtn","query","examplesBtn"])
    assert(html.includes(`id="${id}"`), "nav control " + id);
  assert(html.includes("Read-Only") && html.includes("✎ Edit"), "Read-Only / Edit naming");
  assert(html.includes('rel="icon" href="favicon.svg"'), "favicon svg link");
  assert(html.includes('rel="apple-touch-icon" href="apple-touch-icon.png"'), "apple touch icon");
  assert(html.includes('src="favicon.svg"'), "nav icon reuses favicon");
  assert(html.includes('data-show="brand"'), "Chart Brand switch in Display");
  const sp = [...html.matchAll(/<input class="sp[^"]*"[^>]*>/g)].map(m => m[0]);
  assert(sp.length >= 6 && sp.every(t => t.includes('type="number"') && t.includes('step="5"')),
    "Layout spacing inputs are native number steppers: " + sp.join(" "));
  assert(css.includes("::-webkit-inner-spin-button"), "spinner always visible");
  for (const f of ["favicon.svg","favicon-32.png","apple-touch-icon.png"])
    assert(fs.existsSync(new URL("../" + f, import.meta.url)), f + " exists");
});
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
