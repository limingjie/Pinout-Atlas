// Test harness: node tests/run.mjs  (no dependencies, Node >= 18)
import assert from "node:assert";
import fs from "node:fs";
import { GENERIC_EXAMPLE, PACKAGES, normalizeState } from "../js/data.js";
// Examples are standalone JSON (the submission format); tests load the
// same files the site loads, so a broken submission fails here.
const EXAMPLE_INDEX = JSON.parse(fs.readFileSync(new URL("../examples/index.json", import.meta.url), "utf8"));
const CATALOGUE = EXAMPLE_INDEX.map(c =>
  JSON.parse(fs.readFileSync(new URL("../examples/" + c.file, import.meta.url), "utf8")));
const byPart = part => CATALOGUE.find(p => p.part === part);
import { renderSVG } from "../js/render.js";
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
  for (const p of PACKAGES) {
    assert(p.pins >= 3, p.id + " pin count");
    assert(parseFloat(p.pitch) > 0 && parseFloat(p.lead) > 0, p.id + " pitch/lead");
  }
});
await test("chart is mirror-symmetric in width and centered title", () => {
  const s = normalizeState(structuredClone(byPart("CH32V003J4M6")));
  const svg = renderSVG(s, { view: "full" });
  assert(svg.includes('x="1400"'), "title at center of 2800-wide canvas");
});
await test("link length stays reasonable", async () => {
  const frag = await encodeState(normalizeState(structuredClone(byPart("CH32V003J4M6"))));
  assert(frag.length < 900, `J4M6 link ${frag.length} chars`);
  console.log("     J4M6 link:", frag.length, "chars");
});
await test("badge reserve kept after deleting badges", () => {
  const s = normalizeState(structuredClone(byPart("74HC00")));
  const withBadges = renderSVG(s, { view: "full" });
  for (const pin of s.pins) for (const row of pin.rows)
    pin.rows[pin.rows.indexOf(row)] = row.filter(b => !b.badge);
  s.badgeReserve = 0;
  const noBadges = renderSVG(s, { view: "full" });
  const chipX = svg => Math.max(...[...svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="132"/g)]
    .filter(m => +m[1] < 1400 && +m[2] < 800).map(m => +m[1])); // pin area, not legend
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
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
