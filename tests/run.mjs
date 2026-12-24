// Test harness: node tests/run.mjs  (no dependencies, Node >= 18)
import assert from "node:assert";
import fs from "node:fs";
import { PACKAGES, DEFAULT_SETS, DEFAULT_SET_COLORS, fallbackSet, blankPart, epOf, pkgById, CP_FAMILY, CP_REFERENCE, LEAD_COLORS, PKG_COLORS, MARKING_COLORS, chartSides, chartBands, physicalBands, takeByNumber, SIDE_KEYS, effGap, gapMM, defaultRightOrder, effectiveRightOrder, activePins, pinHasContent, lineHeightPt, pairPitchPt, gapKFor, orientOf, orientDefault, selSidesOf } from "../js/data.js";
import { canonicalizeState, toJsonV1, jsonV1Text, parseJsonV1, fromJsonV1, migrateLegacyState, parseNumText, fmtNum, stepNumText, CUSTOM_AUTO_KEYS, CUSTOM_PKG_TYPES, SPACING_KEYS, DEFAULT_SPACING, STYLE_DEFAULTS, LINK_SPACING_KEYS, legacyDefaultOrder, svgViewBoxSize, FONT_KEYS, VIEW_VALUES, META_KEYS, PIN_NUM_STYLES, RIGHT_ORDERS, SIDE_DIR_KEYS, JSON_TOP_KEYS, JSON_DISPLAY_KEYS, JSON_STYLE_KEYS, JSON_PKG_CUSTOM_KEYS, JSON_HEADER_KEYS, JSON_IMAGE_KEYS, JSON_SET_KEYS, JSON_PIN_KEYS, JSON_GAP_KEYS, JSON_BLOCK_KEYS } from "../js/format.js";

/* The retired built-in EXAMPLE state, kept as a local fixture (the
   editor no longer ships it — first load lands on the LM358 library
   part, + New is blankPart("SOP-16")). Same content the old
   data.js GENERIC_EXAMPLE carried. */
const _setsNamed = names => structuredClone(names.map(n => DEFAULT_SETS.find(s => s.name === n)));
const _fn = (label, cat, kind) => kind ? { label, cat, kind } : { label, cat };
const _badge = (text, cat) => ({ badge: text, cat });
const GENERIC_EXAMPLE = {
  part: "EXAMPLE", subtitle: "", pkg: "SOP-8", marking: ["EXAMPLE", "SOP-8"], logo: "",
  spec: "Generic example — edit anything, or open an example above",
  sets: _setsNamed(["GPIO","Power","XTAL","Debug","I2C","PWM","USART","ADC","Ground"]),
  pins: [
    { n: 1, rows: [[_badge("IO","GPIO"), _fn("PA0","GPIO"), _fn("ADC0","ADC"), _fn("TX","USART")]] },
    { n: 2, rows: [[_badge("IO","GPIO"), _fn("PA1","GPIO"), _fn("OSCI","XTAL")]] },
    { n: 3, rows: [[_badge("IO","GPIO"), _fn("PA2","GPIO"), _fn("OSCO","XTAL")]] },
    { n: 4, rows: [[_badge("P","Power"), _fn("VDD","Power"), { comment: "3.3V" }]] },
    { n: 5, rows: [[_badge("G","Ground"), _fn("GND","Ground")]] },
    { n: 6, rows: [[_badge("IO","GPIO"), _fn("PB0","GPIO"), _fn("SDA","I2C"), _fn("PWM0","PWM")]] },
    { n: 7, rows: [[_badge("IO","GPIO"), _fn("PB1","GPIO"), _fn("SCL","I2C"), _fn("RX_","USART","r")]] },
    { n: 8, rows: [[_badge("IO","GPIO"), _fn("PB2","GPIO"), _fn("SWIO","Debug")]] },
  ],
};
// Library parts are standalone JSON (the submission format); tests
// load the same committed index + files the site loads, so a broken
// submission fails here.
const LIBRARY_INDEX = JSON.parse(fs.readFileSync(new URL("../library/index.json", import.meta.url), "utf8"));
const CATALOGUE = LIBRARY_INDEX.map(c =>
  parseJsonV1(fs.readFileSync(new URL("../" + c.url, import.meta.url), "utf8")));
const byPart = part => CATALOGUE.find(p => p.part === part);
import { renderSVG, renderPackagePreview, footprintBox, pkgOf, editorSides, editorBands, esc } from "../js/render.js";
import { collectEntries, slug } from "../scripts/library-index.mjs";
import { pack, unpack, encodeState, decodeState } from "../js/codec.js";
import { THEMES, themeSetColor, contrast } from "../js/themes.js";
import { brandGroup, brandStackedGroup, brandStackW, brandStackH, BRAND_PINOUT_EM, BRAND_ATLAS_EM } from "../js/brand.js";

let passed = 0, failed = 0;
const test = (name, fn) => Promise.resolve()
  .then(fn).then(() => { passed++; console.log("ok  ", name); })
  .catch(e => { failed++; console.log("FAIL", name, "-", e.message); });
const blocks = s => s.pins.flatMap(p => p.rows.flat());

await test("library index matches files, sorted, part/pkg/meta agree", () => {
  const files = [];
  (function walk(d, rel) { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const r = rel ? rel + "/" + e.name : e.name;
    e.isDirectory() ? walk(new URL(e.name + "/", d), r)
      : e.name.endsWith(".json") && e.name !== "index.json" && files.push("library/" + r);
  } })(new URL("../library/", import.meta.url), "");
  assert.deepEqual(LIBRARY_INDEX.map(c => c.url).sort(), files.sort(),
    "every library part file indexed, no orphans");
  const parts = LIBRARY_INDEX.map(c => c.part);
  assert.deepEqual(parts, [...parts].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), "index sorted by part (no pinned EXAMPLE — the Examples category is retired)");
  // The committed index must be exactly what the generator produces
  // (run scripts/gen-library-index.mjs after adding/moving a part).
  assert.deepEqual(LIBRARY_INDEX, collectEntries(new URL("..", import.meta.url).pathname),
    "committed library/index.json is fresh");
  LIBRARY_INDEX.forEach((c, i) => {
    assert.equal(CATALOGUE[i].part, c.part, c.url + " part");
    assert.equal(CATALOGUE[i].pkg, c.pkg, c.url + " pkg");
    assert.equal(CATALOGUE[i].meta.vendor, c.vendor, c.url + " vendor");
    assert.equal(CATALOGUE[i].meta.family, c.family, c.url + " family");
    assert.equal(CATALOGUE[i].meta.layer, c.layer, c.url + " layer");
    assert.equal(c.url.split("/")[1], c.category, c.url + " category is first folder");
    assert(["mcu", "logic", "analog", "board"].includes(c.category),
      c.url + " category on the frozen list");
  });
});
await test("library parts are canonical JSON v1; generic + blank are clean rows", () => {
  for (const c of LIBRARY_INDEX) {
    const text = fs.readFileSync(new URL("../" + c.url, import.meta.url), "utf8");
    assert.equal(jsonV1Text(parseJsonV1(text)), text, c.url + " canonical byte-identical");
    assert(!/"kind": null|"col":|"badges":|"setsOrder"|"showNoRemapBadge"|"blockFont"|"showPkgName"/.test(text),
      c.url + " no dead fields");
  }
  for (const s of [canonicalizeState(structuredClone(GENERIC_EXAMPLE)), canonicalizeState(blankPart("SOP-8"))])
    for (const pin of s.pins) assert(Array.isArray(pin.rows), "rows model");
});
await test("library parts + generic example canonicalize and render both views", () => {
  for (const part of [...CATALOGUE, GENERIC_EXAMPLE]) {
    const s = canonicalizeState(structuredClone(part));
    for (const view of ["full", "no-remap"]) {
      const svg = renderSVG(s, { view });
      assert(svg.startsWith("<svg"), "svg root");
      assert(svg.includes(s.part), "title present");
      assert(!svg.replace(/data:image\/[^"]+/g,"").includes("NaN") && !svg.includes("undefined"), "no NaN/undefined");
    }
  }
});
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
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert(app.includes('const lm358 = (await libraryReady).find(c => c.part === "LM358")'),
    "fresh load looks up the LM358 library entry");
  assert(app.includes("load(await fetchLibraryPart(lm358))"), "fresh load loads the LM358 part file");
  assert(app.includes('if (!landed) load(blankPart("SOP-16"))'), "fetch failure falls back to the blank");
  assert(!app.includes("GENERIC_EXAMPLE") && !app.includes("blankExample"), "embedded EXAMPLE state gone from app");
  const data = fs.readFileSync(new URL("../js/data.js", import.meta.url), "utf8");
  assert(!data.includes("GENERIC_EXAMPLE") && !data.includes("blankExample"), "embedded EXAMPLE state gone from data");
});
await test("blankPart SOP-16: + New blank start (no sample content)", () => {
  const s = canonicalizeState(blankPart("SOP-16"));
  assert.equal(s.part, "", "part name cleared");
  assert.equal(s.pkg, "SOP-16", "blank package");
  assert.deepEqual(s.marking, [], "no silkscreen sample");
  assert.equal(s.spec, "", "no spec sample line");
  assert.equal(s.pins.length, 16, "SOP-16 pin count");
  for (const p of s.pins) assert.deepEqual(p.rows, [[]], "every pin row empty");
  assert.deepEqual(s.sets.map(x => x.name), ["GPIO", "Power", "Ground", "Default"],
    "default function sets");
  for (const view of ["full", "no-remap"]) {
    const svg = renderSVG(s, { view });
    assert(svg.startsWith("<svg"), "svg root");
    assert(!svg.includes("PA0") && !svg.includes("SWIO"), "no sample pin content");
    assert(!svg.replace(/data:image\/[^"]+/g, "").includes("NaN") && !svg.includes("undefined"), "no NaN/undefined");
  }
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert(html.indexOf('id="newBtn"') > -1, "nav New button exists");
  assert(html.indexOf('id="newBtn"') < html.indexOf('id="examplesBtn"'),
    "New button sits before Library in the nav");
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert(app.includes('load(blankPart("SOP-16"))'), "New loads the blank state");
  assert(app.includes("Start a new pinout?"), "New confirm modal present");
  assert(app.includes("can't be brought back with Undo"), "modal states Undo cannot restore");
});
await test("no-remap view hides dashed functions, full view shows them", () => {
  const s = canonicalizeState(structuredClone(byPart("CH32V003J4M6")));
  assert(renderSVG(s, { view: "full" }).includes("T2CH3_"));
  assert(!renderSVG(s, { view: "no-remap" }).includes("T2CH3_"));
});
await test("badges lead rows, comments end rows, after canonicalize", () => {
  for (const part of CATALOGUE) {
    const s = canonicalizeState(structuredClone(part));
    for (const pin of s.pins) for (const row of pin.rows) {
      const kinds = row.map(b => b.badge || b.badgeSpacer ? "B" : b.comment ? "C" : "F").join("");
      assert(/^B*F*C?$/.test(kinds), `row order ${kinds}`);
    }
  }
});
await test("codec round-trip preserves blocks, flags, sets", async () => {
  for (const part of [...CATALOGUE, GENERIC_EXAMPLE]) {
    const s = canonicalizeState(structuredClone(part));
    s.showLegend = false;
    const back = await decodeState(await encodeState(s));
    assert.equal(blocks(back).length, blocks(s).length, "block count");
    assert.equal(back.showLegend, false); assert(!("showBrand" in back), "brand always on, no flag");
    assert.equal(back.part, s.part);
  }
});
await test("badge set (unified color) round-trips", async () => {
  const s = canonicalizeState(structuredClone(byPart("CH32V003J4M6")));
  const badge = blocks(s).find(b => b.badge); badge.cat = "Timer";
  const back = await decodeState(await encodeState(s));
  assert.equal(blocks(back).find(b => b.badge).cat, "Timer");
});
await test("custom sets and custom package round-trip", async () => {
  const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  s.sets = [{ name: "Mine", bg: "#123456", fg: "#abcdef" }];
  for (const b of blocks(s)) if (b.cat) b.cat = "Mine";
  s.pkg = "Custom";
  s.pkgCustom = { pins: 8, bodyW: 3.9, bodyL: 5, span: 6, pitch: 1.27, lead: 0.45, type: "DIP", auto: ["bodyL"] };
  const back = await decodeState(await encodeState(s));
  assert.deepEqual(back.sets, s.sets); assert.deepEqual(back.pkgCustom, s.pkgCustom);
});
await test("old p0/p1/p2 links get an explicit old-format error", async () => {
  for (const old of ["p0.abc", "p1.abc", "p2.abc", "#p2.xyz"])
    await assert.rejects(decodeState(old), /old p[012] format.*can't be opened/);
  await assert.rejects(decodeState("hello"), /not a Pinout Atlas share link/);
  await assert.rejects(decodeState("p3.!!!"), /not a Pinout Atlas share link/);
  await assert.rejects(decodeState("p3.aGVsbG8"), /damaged or uses unsupported/);
});
await test("pack/unpack is lossless for pins", () => {
  const s = canonicalizeState(structuredClone(byPart("CH32V003J4M6")));
  const back = canonicalizeState(unpack(pack(s)));
  assert.equal(blocks(back).length, blocks(s).length);
});
await test("packages have sane metadata", () => {
  assert.equal(PACKAGES.length, 70, "70 packages (LQFP/TQFP added 2026-12-22)");
  const ssop36 = pkgById("SSOP-36");
  assert.equal(ssop36.pins, 36); assert.equal(ssop36.body, "7.6 × 10.3 mm");
  assert.equal(ssop36.pitch, "0.5 mm"); assert.equal(ssop36.span, "10.4 mm");
  for (const p of PACKAGES) {
    assert(p.pins >= 3, p.id + " pin count");
    assert(parseFloat(p.pitch) > 0 && parseFloat(p.lead) > 0, p.id + " pitch/lead");
  }
});
await test("chart is mirror-symmetric in width and centered title", () => {
  const s = canonicalizeState(structuredClone(byPart("CH32V003J4M6")));
  const svg = renderSVG(s, { view: "full" });
  const cx = +svg.match(/data-content-x="(\d+)"/)[1];
  const cw = +svg.match(/data-content-w="(\d+)"/)[1];
  assert(svg.includes(`x="${cx + cw / 2}"`), "title at exact content centre");
});
await test("link length stays reasonable", async () => {
  const frag = await encodeState(canonicalizeState(structuredClone(byPart("CH32V003J4M6"))));
  assert(frag.length < 900, `J4M6 link ${frag.length} chars`);
  console.log("     J4M6 link:", frag.length, "chars");
});
await test("badge reserve from real badges only", () => {
  const s = canonicalizeState(structuredClone(byPart("74HC00")));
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
  const s = canonicalizeState(structuredClone(byPart("74HC00"))); // 1-2 cols
  const svg = renderSVG(s, { view: "full" });
  const w = +svg.match(/width="(\d+)"/)[1];
  assert(w < 1700, `74HC00 width ${w}, was 2800`);
  assert(svg.includes('fill="#ffffff"/>'), "boundary border");
});
await test("grayed-out pins beyond package count do not affect chart", async () => {
  const base = canonicalizeState(structuredClone(GENERIC_EXAMPLE)); // SOP-8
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
    "canonicalize adds no badge spacers from grayed pins");
  const back = await decodeState(await encodeState(s));
  assert.equal(back.pins.length, 12, "grayed pins survive share link");
  // QFN: greyed pins must not widen the diamond fan-out either
  const q = structuredClone(base); q.pkg = "QFN-16"; q.pins = [];
  for (let n = 1; n <= 64; n++)
    q.pins.push({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] });
  const q16 = structuredClone(q); q16.pins = q16.pins.slice(0, 16);
  assert.equal(renderSVG(q), renderSVG(q16), "QFN chart identical");
});
await test("2026-12-22 defaults: Title/Block/Spec bold, silk normal, blocks 150x50, silk 90 CW", async () => {
  const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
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
  assert.equal(pack(s)[6][14], 0, "chartTheme slot 0 = Signature");
  assert.equal(pack(s).length, 12, "p3 tuple has no annotations slot");
});
await test("alignment geometry: margins, package width, legend area, vertical centre", () => {
  const attr = (svg, k) => +svg.match(new RegExp(`data-${k}="([\\d.-]+)"`))[1];
  for (const part of [...CATALOGUE, GENERIC_EXAMPLE])
    for (const footPos of ["left", "right"])
      for (const legendPos of ["left", "centre", "right"]) {
        const s = canonicalizeState(structuredClone(part));
        if (s.showFootprint === false) continue; // board photo: no footprint
        s.style = { ...(s.style || {}), footPos, legendPos };
        delete s.style.footW;
        const svg = renderSVG(s);
        const cx = attr(svg, "content-x"), cw = attr(svg, "content-w");
        const fw = attr(svg, "foot-w"), fx = attr(svg, "foot-x");
        const W = 2 * cx + cw, tag = `${s.part} ${footPos}/${legendPos}`;
        assert.equal(fw, Math.round(cw / 6), tag + " auto footW = content/6");
        assert.equal(fx, footPos === "right" ? W - cx - fw : cx, tag + " package edge at margin");
        const scale = +svg.match(/scale\(([\d.]+)\)/)[1];
        // Rotation-aware (four-side rollout): at an odd quarter
        // turn the footprint group rotates, so the box's HEIGHT
        // maps to the reserved footW; the rotated transform's
        // centring translate carries -box.height/2.
        const rotM = svg.match(/rotate\((\d+)\) scale\(([\d.]+)\) translate\((-?[\d.]+) (-?[\d.]+)\)/);
        const drawn = rotM && (+rotM[1] % 180 === 90)
          ? scale * (-2 * +rotM[4]) : scale * attr(svg, "foot-box-w");
        assert(Math.abs(drawn - fw) < 1, tag + " drawn = reserved width");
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
await test("spacing named keys + subtitleGap; side margin mirrored", () => {
  const a = canonicalizeState(structuredClone(byPart("CH32V003J4M6")));
  assert.deepEqual(Object.keys(a.style.spacing),
    ["top", "bottom", "side", "titleGap", "footerGap", "legendSpecGap", "subtitleGap"]);
  const c = structuredClone(a); c.style.spacing.side = 80;
  const svg = renderSVG(c);
  const cx = +svg.match(/data-content-x="(\d+)"/)[1];
  const cropX = +svg.match(/viewBox="(-?\d+) 0/)[1];
  assert.equal(cx - cropX, 80, "side margin field drives both sides");
  assert.equal(pack(c)[6][12].length, 6, "codec spacing6");
  assert.deepEqual(unpack(pack(c)).style.spacing, c.style.spacing);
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
    const s = canonicalizeState({ ...structuredClone(GENERIC_EXAMPLE), pkg: p.id });
    const vb = renderPackagePreview(s).match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    assert(Math.abs(+vb[1] - box.width) < .1 && Math.abs(+vb[2] - box.height) < .1,
      p.id + " preview box");
  }
});

await test("footprint dims: text clearance 36 on every measure; header extension lines unified", () => {
  // Mingjie 2026-12-23: dimension text crowded the arrows on ALL
  // measures, and the header footprint was missing the lines near
  // its pitch/head arrowheads. Root cause of the second: hDim/vDim
  // were always shared, but the extension-line group existed only
  // in the IC branch (image had its own copy) — the header branch
  // returned early with none. Now one ext/extGroup helper serves
  // all three branches, and DIM_TEXT (the single clearance knob)
  // is 36, horizontal and vertical alike.
  const dimLines = svg => [...svg.matchAll(/<line x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)" stroke="#1e88c7" stroke-width="2"\/>/g)]
    .map(m => ({ x1: +m[1], y1: +m[2], x2: +m[3], y2: +m[4] }));
  const textPos = (svg, label) => {
    const m = svg.match(new RegExp(`<text x="([\\d.-]+)" y="([\\d.-]+)"[^>]*>${label.replace(".", "\\.")}</text>`));
    assert(m, "label " + label); return { x: +m[1], y: +m[2] };
  };
  const extGroupOf = svg => svg.match(/<g stroke="#1e88c7" stroke-width="1\.4">([\s\S]*?)<\/g>/)?.[1];
  // LM358 (DIP): length text 36 above its line, width text 36 right
  // of its line, pitch text 36 below its line; ext group unchanged.
  const lm = renderPackagePreview(canonicalizeState(structuredClone(byPart("LM358"))));
  const lmLines = dimLines(lm);
  const topLine = Math.min(...lmLines.filter(l => l.y1 === l.y2).map(l => l.y1));
  assert.equal(topLine - textPos(lm, "9.8 mm").y, 36, "length text clearance 36");
  const rightLine = Math.max(...lmLines.filter(l => l.x1 === l.x2).map(l => l.x1));
  const wText = lm.match(/<text x="([\d.-]+)"[^>]*transform="rotate\(-90 ([\d.-]+) [\d.-]+\)"[^>]*>6\.35 mm<\/text>/);
  assert(wText, "width text present");
  assert.equal(+wText[1] - rightLine, 36, "width text clearance 36");
  const botLine = Math.max(...lmLines.filter(l => l.y1 === l.y2).map(l => l.y1));
  assert.equal(textPos(lm, "2.54 mm").y - botLine, 36, "pitch text clearance 36");
  assert.equal((extGroupOf(lm).match(/<line/g) || []).length, 10, "DIP ext lines still 10");
  // Header (Pi GPIO 2x20): the ext group now exists with the same
  // 8 lines the shared construction gives (length 2, width 2,
  // pitch 2, head 2), the pitch lines running from the body bottom
  // edge to 5 past the dimension line, and pitch text clearance 36.
  const piState = canonicalizeState(structuredClone(byPart("Raspberry Pi GPIO Pinout")));
  const pi = renderPackagePreview(piState);
  const piExt = extGroupOf(pi);
  assert(piExt, "header ext group present");
  assert.equal((piExt.match(/<line/g) || []).length, 8, "header ext lines = 8");
  const piPkg = pkgOf(piState), piBox = footprintBox(piPkg, piPkg.id);
  const p0 = piBox.left + (piBox.bw / piPkg.header.positions) / 2;
  const yBot = piBox.top + piBox.bh;
  assert(piExt.includes(`<line x1="${p0.toFixed(1)}" y1="${yBot.toFixed(1)}" x2="${p0.toFixed(1)}" y2="${(yBot + 35).toFixed(1)}"/>`),
    "header pitch extension line at first post centre, body edge to 5 past the dim line");
  const piLines = dimLines(pi);
  const piBot = Math.max(...piLines.filter(l => l.y1 === l.y2).map(l => l.y1));
  assert.equal(textPos(pi, "2.54 mm").y - piBot, 36, "header pitch text clearance 36");
});

await test("show/hide switches geometry: all Package/Legend/Spec/Bands combos", () => {
  for (let mask = 0; mask < 16; mask++) {
    const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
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
await test("No Remapping badge removed; GND pad is Pin 0 (bottom-band rule at 0°, centre row at 135°, 2-sided bottom)", () => {
  const q = canonicalizeState(structuredClone(byPart("CH592F")));
  for (const view of ["full", "no-remap"]) {
    const svg = renderSVG(q, { view });
    assert(!svg.includes("No Remapping"), view + ": no badge");
    assert(!svg.includes(">*</text>"), view + ": no * pin number");
    assert(svg.includes(">0</text>"), view + ": pin 0 labelled 0");
    // Default (square, all four sides since Mingjie's ruling):
    // the bottom band carries pins 1-7, so the bottom-band rule
    // (Mingjie 2026-12-24) puts Pin 0 IN that band as its first
    // entry — the fallback strip below the band no longer runs.
    // (The centred fallback is pinned in the EP test via an
    // explicit {L,R} selection on an image part.)
    assert(!svg.includes('data-pin0-band="1"'), view + ": no fallback pin-0 strip at the square default");
    const bGlyphs = [...svg.matchAll(/<g data-band4="B"[^>]*>([\s\S]*?)<\/g>/g)]
      .map(m => m[1]).find(c => c.includes('r="24"'));
    const bNums = [...bGlyphs.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1]);
    assert.deepEqual(bNums.slice(0, 2), ["0", "1"],
      view + ": pin 0 is the bottom band's first entry, left of pin 1");
  }
  // Diamond step (orient 3 = 135°): the pre-rollout presentation.
  const qd = canonicalizeState(structuredClone(byPart("CH592F")));
  qd.orient = 3;
  const dsvg = renderSVG(qd, { view: "full" });
  assert(!dsvg.includes("data-pin0-band"), "diamond: QFN keeps centre row, no bottom band");
  assert(renderSVG(q, { view: "full" }).includes(">Remap</text>"), "legend Remap chip remains");
  const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE)); // SOP-8 + EP data
  s.ep = true;
  s.pins.push({ n: 0, rows: [[{ label: "GND", cat: "Ground" }]] });
  const svg = renderSVG(s);
  const yOf = label => Math.min(...[...svg.matchAll(new RegExp(`y="([0-9.]+)"[^>]*>${label}</text>`, "g"))].map(m => +m[1]));
  assert(svg.includes(">0</text>") && !svg.includes(">*</text>"), "2-sided pin 0 labelled 0");
  assert(yOf("GND") > yOf("PB1"), "2-sided GND bottom row below last pin pair");
  // narrow band + solid connector + circled 0, two exact band rows
  const band = svg.match(/data-pin0-band="1" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"/);
  assert(band, "narrow pin0 band present");
  assert.equal(+band[3], 150 + 28, "narrow band = chip + 14 each side");
  const cx = +svg.match(/data-content-x="(\d+)"/)[1], cw = +svg.match(/data-content-w="(\d+)"/)[1];
  assert(Math.abs(+band[1] + +band[3] / 2 - (cx + cw / 2)) < 1, "band centred");
  const line = svg.match(/<line data-pin0-line="1" x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"([^>]*)\/>/);
  assert(line, "connector present");
  assert(!line[5].includes("stroke-dasharray"), "connector solid (dashed = remapping only)");
  assert.equal(+line[4], +band[2], "line stops at band top, no band overlap");
  const circle = svg.match(/data-pin0-circle="1" cx="([\d.]+)" cy="([\d.]+)" r="24"/);
  assert(circle && +circle[1] === +line[1], "circled 0 on the line");
  assert.equal(+circle[2] - 24 - +line[2], 10, "circle 10 clear of body (centred in 68 row)");
  assert.equal(+band[2] - (+circle[2] + 24), 10, "circle 10 clear of band");
  assert.equal(+svg.match(/data-pin0-band-top="([\d.]+)"/)[1] - +line[2], 68,
    "connector row = one band height (LINE_H), GND band = next row");
  // footer-share squeeze: footprint starts at GND band top, legend
  // pushed below GND band, chart height 893 (prototype B; was 894
  // before the DIM_TEXT 36 clearance grew the footprint box aspect)
  assert.equal(+svg.match(/data-foot-y="([\d.]+)"/)[1], +band[2], "squeeze: footY = GND band top");
  assert.equal(+svg.match(/data-legend-spec-y="([\d.]+)"/)[1], +band[2] + 68 + 25,
    "legend pushed to GND bottom + 25 when it would collide");
  assert.equal(+svg.match(/height="([\d.]+)"/)[1], 893, "squeezed height");
  // enlarging footerGap past LINE_H pushes footer down 1:1
  const gap = structuredClone(s);
  gap.style = { ...(gap.style || {}), spacing: { ...(gap.style?.spacing || {}), footerGap: 150 } };
  assert.equal(+renderSVG(gap).match(/data-foot-y="([\d.]+)"/)[1], +band[2] + 82,
    "footerGap 150: footer 150 below last pin band");
  // footprint overlapping the band (wide EP + huge footW) falls back
  const wide = structuredClone(s);
  wide.pins = wide.pins.filter(p => p.n !== 0);
  wide.pins.push({ n: 0, rows: [[{ label: "GND", cat: "Ground" }, { label: "AGND", cat: "Ground" },
    { label: "PGND", cat: "Ground" }, { label: "DGND", cat: "Ground" }]] });
  wide.style = { ...(wide.style || {}), footW: 900 };
  assert.equal(+renderSVG(wide).match(/data-foot-y="([\d.]+)"/)[1], +band[2] + 68 + 50,
    "overlap: dedicated rows fallback (pinout bottom + footerGap)");
  const hidden = structuredClone(s); hidden.ep = false;
  assert(!renderSVG(hidden).includes(">0</text>"), "merged EP option off hides Pin 0");
  const noBands = structuredClone(s); noBands.showPinBands = false;
  const nb = renderSVG(noBands);
  assert(!nb.includes("data-pin0-band=\"1\"") && nb.includes("data-pin0-line"), "bands off: band gone, line+0 remain");
  // merged EP option: bit16 = ep, bit4 = !ep (legacy hideGndPad)
  assert(pack(hidden)[7] & 4 && !(pack(hidden)[7] & 16), "EP off: bit4 set, bit16 clear");
  assert.equal(unpack(pack(hidden)).ep, false, "EP off with Pin 0 data survives link");
  assert.equal(unpack(pack(s)).ep, true, "EP on survives link");
  // earlier p3 link (ep bit clear, hideGndPad clear, Pin 0 data shown,
  // e.g. inherent QFN) still shows Pin 0 after the merge
  const legacy = pack(s); legacy[7] &= ~16; legacy[7] &= ~4;
  assert.equal(unpack(legacy).ep, true, "legacy shown Pin 0 merges to EP on");
  const legacyHidden = pack(s); legacyHidden[7] |= 4; // EP on but pad hidden
  assert.equal(unpack(legacyHidden).ep, false, "legacy hidden pad merges to EP off");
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
  // EP on, no Pin 0 data: synthesized bottom GND; codec bit 16 round-trips
  const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  assert(!renderSVG(s).includes("data-pin0-band"), "EP default off: no Pin 0");
  s.ep = true;
  const svg = renderSVG(s);
  assert(svg.includes("data-pin0-band") && svg.includes(">GND</text>"), "EP on synthesizes Pin 0");
  assert(pack(s)[7] & 16, "codec EP bit 16 in p3");
  const back = await decodeState(await encodeState(s));
  assert.equal(back.ep, true, "EP survives link");
  const off = await decodeState(await encodeState(canonicalizeState(structuredClone(GENERIC_EXAMPLE))));
  assert.equal(off.ep, false, "EP off survives link");
  // SSOP with imported Pin 0 data: merged option shown (data exists),
  // renders bottom style when on
  const ssop = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  ssop.pkg = "SSOP-16"; ssop.ep = true;
  for (let n = 9; n <= 16; n++) ssop.pins.push({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] });
  ssop.pins.push({ n: 0, rows: [[{ label: "GND", cat: "Ground" }]] });
  assert(renderSVG(ssop).includes("data-pin0-band"), "SSOP imported Pin 0 bottom style");
  // DFN inherent with Pin 0 data: bottom style; without data: no row
  const dfn = canonicalizeState(structuredClone(GENERIC_EXAMPLE)); dfn.pkg = "DFN-8";
  assert(!renderSVG(dfn).includes("data-pin0-band"), "DFN no Pin 0 data: no row");
  dfn.ep = true;
  dfn.pins.push({ n: 0, rows: [[{ label: "GND", cat: "Ground" }]] });
  assert(renderSVG(dfn).includes("data-pin0-band"), "DFN EP on: bottom Pin 0");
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
await test("EP Pin 0 row rule: visible only if EP checked or row has a function", async () => {
  const base = () => canonicalizeState(structuredClone(GENERIC_EXAMPLE)); // SOP-8
  // empty + unchecked: pruned (no grey ghost row), EP stays off
  let s = base(); s.ep = false; s.pins.push({ n: 0, rows: [[]] });
  s = canonicalizeState(s);
  assert(!s.pins.some(p => p.n === 0), "empty Pin 0 + EP off pruned");
  assert.equal(s.ep, false, "EP off kept");
  // empty + no ep flag (sparse import): also pruned, not auto-on
  s = base(); delete s.ep; s.pins.push({ n: 0, rows: [[], []] });
  s = canonicalizeState(s);
  assert(!s.pins.some(p => p.n === 0) && s.ep === false,
    "empty Pin 0 without ep flag pruned, EP not auto-on");
  // function + unchecked: row kept (greyed in editor), chart hidden,
  // survives link round-trip still off
  s = base(); s.ep = false;
  s.pins.push({ n: 0, rows: [[{ label: "GND", cat: "Ground" }]] });
  s = canonicalizeState(s);
  assert(s.pins.some(p => p.n === 0), "Pin 0 with GND + EP off kept");
  assert(!renderSVG(s).includes("data-pin0-band"), "chart hides it while off");
  const back = await decodeState(await encodeState(s));
  assert(back.ep === false && back.pins.some(p => p.n === 0),
    "greyed Pin 0 data survives link");
  // badge/comment/spacer counts as data: kept, not pruned
  for (const blk of [{ badge: "G", cat: "Ground" }, { comment: "note" }, { spacer: true }]) {
    s = base(); s.ep = false; s.pins.push({ n: 0, rows: [[blk]] });
    assert(canonicalizeState(s).pins.some(p => p.n === 0),
      "Pin 0 with " + Object.keys(blk)[0] + " + EP off kept");
  }
  // checked + empty: row stays editable
  s = base(); s.ep = true; s.pins.push({ n: 0, rows: [[]] });
  s = canonicalizeState(s);
  assert(s.pins.some(p => p.n === 0) && s.ep === true,
    "empty Pin 0 + EP on kept");
  // no-EP package, empty Pin 0, unchecked: pruned (checkbox hides)
  s = base(); s.pkg = "DIP-8"; s.ep = false; s.pins.push({ n: 0, rows: [[]] });
  assert(!canonicalizeState(s).pins.some(p => p.n === 0),
    "DIP empty Pin 0 pruned");
  // editor wiring: buildPins prunes so uncheck / delete-last-block
  // while unchecked removes the row live
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert(app.includes("function pruneEmptyPin0()"), "editor prune helper");
  assert(/function buildPins\(\) \{\s*\n\s*pruneEmptyPin0\(\);/.test(app),
    "buildPins prunes empty Pin 0");
});
await test("chart brand B: always on, title row 0.42x top-aligned, flexible side, banner not cropped", async () => {
  const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  const on = renderSVG(s);
  assert(on.includes('data-brand="1"') && on.includes('data-brand-mark="1"'), "brand on by default");
  assert(!/limingjie|github\.io/.test(on), "no URL on chart");
  const fs = +on.match(/data-brand-fs="([\d.]+)"/)[1];
  assert(Math.abs(fs - 42) < 0.1, `brand fs ${fs} = 0.42 x title 100`);
  const bx = +on.match(/data-brand-x="([\d.-]+)"/)[1];
  const contentX = +on.match(/data-content-x="([\d.-]+)"/)[1];
  assert(Math.abs(bx - contentX) < 1, "centred title: brand left at content edge");
  assert(on.includes('data-brand-side="left"'), "brand side left");
  // cap-top aligned: brand baseline = titleY - (100-42)*0.716
  const titleY = +on.match(/<text x="[\d.-]+" y="([\d.-]+)" text-anchor="middle"[^>]*>EXAMPLE<\/text>/)[1];
  const brandBase = +on.match(/data-brand="1"[\s\S]*?<text x="[\d.-]+" y="([\d.-]+)"/)[1];
  assert(Math.abs((brandBase - fs * 0.716) - (titleY - 100 * 0.716)) < 0.2, "cap tops aligned");
  // left-title themes: brand right, inside crop (banner right-crop fix)
  for (const id of ["datasheet", "swiss", "poster"]) {
    const t = structuredClone(s); t.style.chartTheme = THEMES.findIndex(x => x.id === id);
    const svg = renderSVG(t);
    const cx = +svg.match(/viewBox="(-?[\d.]+) 0 ([\d.]+)/)[1];
    const cw = +svg.match(/viewBox="-?[\d.]+ 0 ([\d.]+)/)[1];
    const x = +svg.match(/data-brand-x="([\d.-]+)"/)[1];
    const f2 = +svg.match(/data-brand-fs="([\d.]+)"/)[1];
    assert(x + f2 * 7.12 <= cx + cw - 23, id + " brand right edge inside banner/crop");
    assert(x >= cx + 23, id + " brand left edge inside crop");
    if (id !== "poster") assert(svg.includes('data-brand-side="right"'), id + " title left -> brand right");
  }
  // brand is IP: always on, no option/flag anywhere. A legacy
  // showBrand:false / display.brand:false / codec bit 32 is ignored.
  const off = structuredClone(s); off.showBrand = false;
  assert(renderSVG(off).includes('data-brand="1"'), "legacy showBrand:false still shows brand");
  assert(!("showBrand" in canonicalizeState(off)), "canonical state has no showBrand");
  assert(!(pack(s)[7] & 32), "pack never sets reserved bit 32");
  const legacy = pack(structuredClone(s)); legacy[7] |= 32;
  assert(renderSVG(unpack(legacy)).includes('data-brand="1"'),
    "old link with hideBrand bit still shows brand");
  assert(!jsonV1Text(s).includes('"brand"'), "JSON writer emits no brand flag");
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
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  assert(js.includes('localStorage.getItem("openSection")') &&
    js.includes('localStorage.setItem("openSection"'),
    "refresh keeps the opened section");
  assert(!html.includes("densityBtn") && !css.includes("comfortable"),
    "Compact only, no Comfortable mode or density button");
  assert(!html.includes("navGlyph"), "theme icon is fixed-size SVG, not a text glyph");
  for (const f of ["images/favicon.svg","images/favicon-32.png","images/touch-icon.png"])
    assert(fs.existsSync(new URL("../" + f, import.meta.url)), f + " exists");
});
await test("unified section headers statics: collapsed summary, expanded controls, info popup", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
    summaries[4].includes('id="epToggle"') && summaries[4].includes('id="undoBtn"') &&
    summaries[4].indexOf('id="pinSortBtn"') < summaries[4].indexOf('id="noRemapView"'),
    "Pins options in title bar, sort toggle first in the cluster");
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
    css.includes(".hdrCircle,.hdrOpts #undoBtn,.hdrOpts #redoBtn{width:24px;height:24px"),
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
await test("unified block interaction statics: strips, Mickey ears, drag threshold", () => {
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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

/* ---- Stage 2: JSON v1 + p3 exhaustive round-trips ---- */
const canonEq = (a, b, msg) =>
  assert.equal(JSON.stringify(canonicalizeState(a)), JSON.stringify(canonicalizeState(b)), msg);
await test("exhaustive style/flags/view round-trip: JSON v1 and p3 link, SVG identical", async () => {
  for (let mask = 0; mask < 64; mask++) {
    const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
    s.showFootprint = !(mask & 1); s.showLegend = !(mask & 2);
    s.showPinBands = !(mask & 8);
    s.ep = !!(mask & 16);
    s.view = mask % 2 ? "no-remap" : "full";
    const viaLink = await decodeState(await encodeState(s));
    canonEq(viaLink, s, "link flags mask " + mask);
    assert.equal(renderSVG(viaLink, { view: viaLink.view }),
                 renderSVG(s, { view: s.view }), "svg mask " + mask);
    canonEq(parseJsonV1(jsonV1Text(s)), s, "json flags mask " + mask);
  }
  for (const silkRot of [0, 90, 180, 270])
    for (let boldMask = 0; boldMask < 16; boldMask++)
      for (const footPos of ["left", "right"])
        for (const legendPos of ["left", "centre", "right"]) {
          const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
          s.style = { ...s.style, chipW: 123, chipH: 44, leadColor: "Gold",
            pkgColor: "White", silkRot, titleFs: 88, blockFs: 30, specFs: 28,
            silkFs: 40, fonts: { title: "Georgia", block: "JetBrains Mono",
              spec: "Inter", silk: "Courier New" },
            bold: { title: !!(boldMask & 1), block: !!(boldMask & 2),
                    spec: !!(boldMask & 4), silk: !!(boldMask & 8) },
            footPos, legendPos, showSpec: boldMask % 2 === 0, footW: 321,
            spacing: { top: 10, bottom: 20, side: 30, titleGap: 40,
                       footerGap: 60, legendSpecGap: 15 } };
          canonEq(await decodeState(await encodeState(s)), s, "style combo");
          canonEq(parseJsonV1(jsonV1Text(s)), s, "style combo json");
          assert.equal(renderSVG(await decodeState(await encodeState(s))), renderSVG(s));
        }
});
await test("sets encodings: default/mask/index/custom/unused/reordered round-trip", async () => {
  const mk = sets => { const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
    s.sets = sets; return canonicalizeState(s); };
  const cases = [
    structuredClone(DEFAULT_SETS),                                  // 0 = default
    structuredClone(DEFAULT_SETS.filter(s => ["GPIO", "Power", "Ground"].includes(s.name))
      .concat(DEFAULT_SETS.filter(s => ["XTAL", "Debug", "I2C", "PWM", "USART", "ADC"].includes(s.name)))), // ascending mask-ish
    [...GENERIC_EXAMPLE.sets].reverse(),                            // index array
    [{ name: "Mine", bg: "#123456", fg: "#abcdef" },
     ...structuredClone(GENERIC_EXAMPLE.sets)],                     // custom + unused first
  ];
  for (const sets of cases) {
    const s = mk(sets);
    canonEq(await decodeState(await encodeState(s)), s, "sets link");
    canonEq(parseJsonV1(jsonV1Text(s)), s, "sets json");
  }
  assert.equal(pack(mk(structuredClone(DEFAULT_SETS)))[8], 0, "default sets encode 0");
});
await test("pkgCustom all types x auto subsets; unknown type/auto rejected", async () => {
  for (const type of ["SOIC", "DIP", "QFN", "SOT"])
    for (let m = 0; m < 8; m++) {
      const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
      s.pkg = "Custom";
      s.pkgCustom = { pins: 8, bodyW: 3.9, bodyL: 5, span: 6, pitch: 1.27,
        lead: 0.45, type,
        auto: ["bodyW", "bodyL", "span"].filter((_, i) => m & (1 << i)) };
      const c = canonicalizeState(s);
      canonEq(await decodeState(await encodeState(c)), c, type + " auto " + m);
      canonEq(parseJsonV1(jsonV1Text(c)), c, type + " json");
    }
  const badType = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  badType.pkg = "Custom";
  badType.pkgCustom = { pins: 8, bodyW: 1, bodyL: 2, span: 3, pitch: 1, lead: 1, type: "BGA", auto: [] };
  assert.throws(() => canonicalizeState(badType), /Unknown custom package type "BGA"/);
  badType.pkgCustom.type = "SOIC"; badType.pkgCustom.auto = ["bogus"];
  assert.throws(() => canonicalizeState(badType), /pkgCustom\.auto/);
});
await test("auto keys: one canonical list (format.js), frozen codec order", async () => {
  // Duplication audit #1: the editor kept its own copy (CP_AUTO_KEYS) in a
  // DIFFERENT order. The codec encodes pkgCustom.auto as a bitmask indexed
  // by CUSTOM_AUTO_KEYS, so the list's order is part of the link format.
  assert.deepEqual(CUSTOM_AUTO_KEYS, ["bodyW", "bodyL", "span", "pitch", "lead"],
    "CUSTOM_AUTO_KEYS order is codec-visible (bitmask positions) and frozen");
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert(!app.includes("CP_AUTO_KEYS"), "editor's private auto-key list is gone");
  assert(app.includes("CUSTOM_AUTO_KEYS") &&
    /import \{[^}]*CUSTOM_AUTO_KEYS[^}]*\} from "\.\/format\.js"/.test(app),
    "app.js imports the canonical list from format.js");
  assert(!/\[\s*"pitch"\s*,\s*"lead"\s*,\s*"bodyL"\s*,\s*"bodyW"\s*,\s*"span"\s*\]/.test(app),
    "no second auto-key list literal survives in app.js");
  // Bit positions in the packed tuple are the frozen order, bit for bit.
  const mkAuto = auto => {
    const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
    s.pkg = "Custom";
    s.pkgCustom = { pins: 8, bodyW: 3.9, bodyL: 5, span: 6, pitch: 1.27,
      lead: 0.45, type: "SOIC", auto };
    return canonicalizeState(s);
  };
  const maskOf = c => pack(c).find(a => Array.isArray(a) && a.length >= 8 &&
    a[0] === 8 && a[6] === 0)[7];
  CUSTOM_AUTO_KEYS.forEach((k, i) =>
    assert.equal(maskOf(mkAuto([k])), 1 << i, `auto bit for ${k} is ${i}`));
  assert.equal(maskOf(mkAuto([...CUSTOM_AUTO_KEYS])), 31, "full auto set = mask 31");
  // The old editor order and the canonical order are the same SET: a state
  // written either way canonicalizes, links and saves byte-identically.
  const OLD_EDITOR_ORDER = ["pitch", "lead", "bodyL", "bodyW", "span"];
  for (const type of CUSTOM_PKG_TYPES)
    for (const subset of [OLD_EDITOR_ORDER, ["lead", "span"], ["bodyW", "pitch"]]) {
      const build = auto => {
        const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
        s.pkg = "Custom";
        s.pkgCustom = { pins: 8, bodyW: 3.9, bodyL: 5, span: 6, pitch: 1.27,
          lead: 0.45, type, auto };
        return canonicalizeState(s);
      };
      const asOld = build(OLD_EDITOR_ORDER.filter(k => subset.includes(k)));
      const asCanon = build(CUSTOM_AUTO_KEYS.filter(k => subset.includes(k)));
      assert.equal(await encodeState(asOld), await encodeState(asCanon),
        `${type} [${subset}] link identical from either written order`);
      assert.equal(jsonV1Text(asOld), jsonV1Text(asCanon),
        `${type} [${subset}] JSON identical from either written order`);
    }
});
await test("style defaults: one canonical definition (format.js STYLE_DEFAULTS)", async () => {
  // Duplication audit #2: the defaults were restated as literals in
  // canonicalizeState, codec pack (elision) and codec unpack (fallbacks).
  // The values are wire-visible — pack elides a field iff it equals the
  // default, unpack restores the default for an elided field — so the
  // values below are frozen by the link format.
  assert.deepEqual(STYLE_DEFAULTS, {
    chipW: 150, chipH: 50, leadColor: "Silver", pkgColor: "Black",
    markingColor: "Auto", titleFs: 100, subtitleFs: 42, blockFs: 36,
    specFs: 36,
    fonts: { title: "Sans", subtitle: "Sans", block: "Mono", spec: "Sans", silk: "Mono" },
  }, "STYLE_DEFAULTS values are frozen (link elision depends on them)");
  assert.deepEqual(LINK_SPACING_KEYS, SPACING_KEYS.slice(0, 6),
    "LINK_SPACING_KEYS is the named first-six slice of SPACING_KEYS");
  assert.deepEqual(LINK_SPACING_KEYS,
    ["top", "bottom", "side", "titleGap", "footerGap", "legendSpecGap"],
    "the six spacing keys in the link tuple, in wire order (subtitleGap rides in the style extension)");
  // One definition: codec reads the defaults from format.js, never literals.
  const codec = fs.readFileSync(new URL("../js/codec.js", import.meta.url), "utf8");
  assert(/import \{[^}]*STYLE_DEFAULTS[^}]*\} from "\.\/format\.js"/.test(codec) &&
         /import \{[^}]*LINK_SPACING_KEYS[^}]*\} from "\.\/format\.js"/.test(codec),
    "codec.js imports STYLE_DEFAULTS and LINK_SPACING_KEYS from format.js");
  for (const lit of ["=== 150", "=== 50", "=== 100", "=== 42", "=== 36",
                     "|| 150", "|| 50", "|| 100", "|| 42", "|| 36",
                     '"Silver"', '"Black"', "SPACING_KEYS.slice(0, 6)"])
    assert(!codec.includes(lit), `codec.js must not restate the default literal ${lit}`);
  const format = fs.readFileSync(new URL("../js/format.js", import.meta.url), "utf8");
  assert.equal((format.match(/chipW: 150/g) || []).length, 1,
    "the default chipW literal exists only in the STYLE_DEFAULTS definition");
  assert(format.includes("STYLE_DEFAULTS.chipW") && format.includes("STYLE_DEFAULTS.fonts"),
    "canonicalizeState consumes STYLE_DEFAULTS");
  // Canonicalize fills every defaulted field from the one definition.
  const bare = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  for (const k of ["chipW", "chipH", "leadColor", "pkgColor", "markingColor",
                   "titleFs", "subtitleFs", "blockFs", "specFs"])
    assert.equal(bare.style[k], STYLE_DEFAULTS[k], `canonical default for ${k}`);
  assert.deepEqual(bare.style.fonts, STYLE_DEFAULTS.fonts, "canonical default fonts");
  assert.deepEqual(bare.style.spacing, DEFAULT_SPACING, "canonical default spacing");
  // Elision agreement (the drift scenario): a field written AT its
  // default links byte-identically to the field omitted — pack elides
  // against the same values unpack restores.
  const explicit = structuredClone(GENERIC_EXAMPLE);
  explicit.style = { chipW: 150, chipH: 50, leadColor: "Silver", pkgColor: "Black",
    markingColor: "Auto", titleFs: 100, subtitleFs: 42, blockFs: 36, specFs: 36,
    fonts: { title: "Sans", subtitle: "Sans", block: "Mono", spec: "Sans", silk: "Mono" },
    spacing: { ...DEFAULT_SPACING } };
  assert.equal(await encodeState(canonicalizeState(explicit)), await encodeState(bare),
    "explicit defaults elide to the same link as omitted defaults");
  assert.equal(jsonV1Text(canonicalizeState(explicit)), jsonV1Text(bare),
    "explicit defaults save to the same JSON as omitted defaults");
  // Every defaulted field off default round-trips through the link.
  const off = structuredClone(GENERIC_EXAMPLE);
  off.style = { chipW: 200, chipH: 64, leadColor: "Gold", pkgColor: "White",
    markingColor: "Grey", titleFs: 120, subtitleFs: 50, blockFs: 40, specFs: 30,
    fonts: { title: "Serif", subtitle: "Serif", block: "Sans", spec: "Mono", silk: "Sans" },
    spacing: { top: 60, subtitleGap: 33 } };
  const offC = canonicalizeState(off);
  canonEq(await decodeState(await encodeState(offC)), offC, "off-default style link");
  canonEq(parseJsonV1(jsonV1Text(offC)), offC, "off-default style json");
  // The legacy spacing array's missing entries also fill from
  // DEFAULT_SPACING (migrateLegacyState consumes the same definition).
  const legacy = structuredClone(GENERIC_EXAMPLE);
  legacy.style = { spacing: [undefined, 0, undefined, undefined, undefined, undefined, undefined] };
  const mig = migrateLegacyState(legacy);
  for (const k of LINK_SPACING_KEYS)
    assert.equal(mig.style.spacing[k], DEFAULT_SPACING[k], `legacy spacing default for ${k}`);
});
await test("gap scale: one canonical definition (data.js gapKFor), frozen values", async () => {
  // Duplication audit #4: the pair-pitch scale behind gapK was derived
  // three times — render.js (LINE_H and gapK), format.js (the load-time
  // legacy pt -> mm conversion) and app.js (gapKOf, the editor's gap
  // clamp). The scale is behaviour-visible: it positions every gap in
  // the chart, converts legacy pt gaps on load, and bounds the
  // editor's mm field — so the values below are frozen.
  assert.equal(lineHeightPt(50), 68, "line height floors at 68");
  assert.equal(lineHeightPt(54), 68, "floor holds up to chipH 54");
  assert.equal(lineHeightPt(64), 78, "line height = chipH + 14 above the floor");
  assert.equal(pairPitchPt(50), 84, "pair pitch = line height + 16");
  assert.equal(gapKFor(50, 2.54), 84 / 2.54, "gapK at the default block height");
  assert.equal(gapKFor(72, 1.27), (Math.max(68, 72 + 14) + 16) / 1.27,
    "gapK matches the historical formula");
  // One definition: the arithmetic lives in data.js only; the three
  // former sites import and call it.
  const data = fs.readFileSync(new URL("../js/data.js", import.meta.url), "utf8");
  assert(data.includes("export const gapKFor"), "data.js defines gapKFor");
  for (const [file, name] of [["render.js", "renderer"], ["format.js", "format"], ["app.js", "editor"]]) {
    const src = fs.readFileSync(new URL("../js/" + file, import.meta.url), "utf8");
    assert(new RegExp(`import \\{[^}]*gapKFor[^}]*\\} from "\\./data\\.js"`).test(src),
      `${name} imports gapKFor from data.js`);
    assert(!src.includes("Math.max(68"), `${name} must not restate the line-height formula`);
  }
  const render = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  assert(render.includes("LINE_H = lineHeightPt(CHIP_H)"),
    "renderer derives LINE_H from lineHeightPt");
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert(app.includes("gapKOf = () => gapKFor("), "editor gapKOf delegates to gapKFor");
  // Behaviour pin: a legacy pt gap converts at the shared scale —
  // chipH 72 on the LM358 (DIP-8, pitch 2.54): gapK = 102/2.54, so a
  // pt 20 gap lands on exactly 20/gapK mm.
  const obj = JSON.parse(fs.readFileSync(
    new URL("../library/analog/opamp/LM358--DIP-8.json", import.meta.url), "utf8"));
  obj.style = { ...(obj.style || {}), chipH: 72 };
  obj.pins.find(p => p.n === 2).gapSet = { rows: 1, pt: 20 };
  const conv = parseJsonV1(JSON.stringify(obj));
  assert.equal(conv.pins.find(p => p.n === 2).gapSet.mm, 20 / gapKFor(72, 2.54),
    "legacy pt gap converts at gapKFor");
});
await test("pins round-trip: Pin 0 first/last, greyed, gaps, empty rows, all block types, unicode", async () => {
  const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  s.part = "Ünïcode/Part"; s.marking = ["A/B", "líne2"]; s.logo = "Lögo";
  s.spec = "spéc / with slash";
  s.pins.push({ n: 0, rows: [[{ label: "GND", cat: "Ground" }]] });
  s.pins.push({ n: 12, rows: [[], [{ badgeSpacer: true }, { spacer: true },
    { label: "FAR", cat: "Timer", kind: "r" }, { comment: "greyed" }]] });
  const c = canonicalizeState(s);
  canonEq(await decodeState(await encodeState(c)), c, "pins link");
  canonEq(parseJsonV1(jsonV1Text(c)), c, "pins json");
  const pin0First = structuredClone(c);
  pin0First.pins = [pin0First.pins.at(-2), ...pin0First.pins.filter(p => p.n !== 0)];
  canonEq(await decodeState(await encodeState(pin0First)), pin0First, "pin0 first");
  for (const part of CATALOGUE) {
    const ex = canonicalizeState(structuredClone(part));
    const back = await decodeState(await encodeState(ex));
    if (ex.image) { // bytes never in link: config survives; the
      // retired anchors/showNumbers/leaders ride in neither state
      // nor link (audit #12) — no bytes = the chart simply shows
      // no image (no placeholder, no "missing" state — removed
      // 2026-12-23)
      assert.equal(back.image.data, "", ex.part + " image bytes stay out of the link");
      assert(!("missing" in back.image), ex.part + " no missing flag");
      for (const k of ["anchors", "showNumbers", "leaders"])
        assert(!(k in back.image) && !(k in ex.image), ex.part + " " + k + " not carried");
      assert(!renderSVG(back).includes("<image"), ex.part + " no image element without bytes");
    } else {
      // Share links do not carry meta (JSON-only bookkeeping), and the
      // library files carry extended meta — compare link round-trips
      // with meta stripped from both sides.
      const stripMeta = o => { const c = structuredClone(o); delete c.meta; return c; };
      canonEq(stripMeta(back), stripMeta(ex), ex.part + " link");
      assert.equal(renderSVG(back), renderSVG(ex), ex.part + " svg");
    }
    assert.equal(jsonV1Text(parseJsonV1(jsonV1Text(ex))), jsonV1Text(ex), ex.part + " json canonical");
  }
});
await test("silent-loss fixes: unknown cat auto-adds, duplicate sets/pins rejected, stale EP/pkgCustom dropped", async () => {
  const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  s.pins[0].rows[0].push({ label: "X", cat: "Nope" }, { label: "Y", cat: "Timer" });
  const c = canonicalizeState(s);
  assert(c.sets.some(x => x.name === "Nope" && x.bg === "#78909c"), "unknown cat auto-added grey");
  assert(c.sets.some(x => x.name === "Timer"), "library cat auto-added with library colour");
  const back = await decodeState(await encodeState(c));
  assert.equal(blocks(back).find(b => b.label === "X").cat, "Nope", "cat survives link, not set 0");
  const dup = structuredClone(c); dup.sets.push({ ...dup.sets[0] });
  assert.throws(() => canonicalizeState(dup), /Duplicate function set name/);
  assert.throws(() => pack(dup), /Duplicate function set name/);
  const dupPin = structuredClone(c); dupPin.pins.push(structuredClone(dupPin.pins[0]));
  assert.throws(() => canonicalizeState(dupPin), /Duplicate pin number/);
  const stale = structuredClone(c); stale.pkg = "DIP-8"; stale.ep = true;
  stale.pkgCustom = { pins: 8, bodyW: 1, bodyL: 2, span: 3, pitch: 1, lead: 1, type: "SOIC", auto: [] };
  const cleaned = canonicalizeState(stale);
  assert.equal(cleaned.ep, false, "stale EP cleared on DIP");
  assert.equal(cleaned.pkgCustom, undefined, "stale pkgCustom dropped");
  assert(!renderSVG(cleaned).includes("data-pin0-band"), "stale EP does not synthesize Pin 0");
  const before = JSON.stringify(s);
  pack(s); assert.equal(JSON.stringify(s), before, "pack does not mutate input");
});
await test("JSON v1 validation: human errors, sparse accepted, meta preserved, unknown fields rejected", () => {
  assert.throws(() => parseJsonV1('{"part":"X"}'), /no Pinout Atlas "format"\/"version" header/);
  assert.throws(() => parseJsonV1('{"format":"pinout-atlas","version":2}'), /Unsupported .* version 2/);
  assert.throws(() => parseJsonV1("not json"), /not valid JSON/);
  const sparse = { format: "pinout-atlas", version: 1, part: "SPARSE", pkg: "SOP-8",
    meta: { author: "A", source: "datasheet", license: "MIT", notes: "n", extra: 1 },
    pins: [{ n: 1, rows: [[{ badge: "IO", cat: "GPIO" }, { label: "PA0", cat: "GPIO" }]] }] };
  const s = fromJsonV1(structuredClone(sparse));
  assert.equal(s.meta.author, "A"); assert.equal(s.meta.extra, 1, "meta extras preserved");
  assert.equal(s.style.spacing.side, 50, "sparse defaults filled");
  assert.equal(toJsonV1(s).meta.extra, 1, "meta round-trips");
  const typo = structuredClone(sparse); typo.pkgs = "SOP-8";
  assert.throws(() => fromJsonV1(typo), /unknown field "pkgs"/);
  const badPkg = structuredClone(sparse); badPkg.pkg = "BGA-64";
  assert.throws(() => fromJsonV1(badPkg), /Unknown package "BGA-64"/);
  const noCat = structuredClone(sparse); delete noCat.pins[0].rows[0][1].cat;
  assert.throws(() => fromJsonV1(noCat), /needs a function set/);
  const staleCustom = structuredClone(sparse);
  staleCustom.pkgCustom = { pins: 8, bodyW: 1, bodyL: 2, span: 3, pitch: 1, lead: 1, type: "SOIC", auto: [] };
  assert.throws(() => fromJsonV1(staleCustom), /only used when "pkg" is "Custom"/);
  const badColor = structuredClone(sparse);
  badColor.sets = [{ name: "GPIO", bg: "blue", fg: "#fff" }];
  assert.throws(() => fromJsonV1(badColor), /hex colors/);
  const short = structuredClone(sparse);
  short.sets = [{ name: "GPIO", bg: "#ABC", fg: "#FFF" }];
  assert.equal(fromJsonV1(short).sets[0].bg, "#aabbcc", "colours normalized #rrggbb");
});
await test("malformed p3 payloads rejected with damaged-link errors", async () => {
  const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  const mutations = [
    a => { a[6] = a[6].slice(0, 5); },                 // short style
    a => { a[6][14] = 99; },                           // chartTheme unsupported
    a => { a[7] = 64; },                               // flags out of range
    a => { a[8] = [999]; },                            // set index
    a => { a[8] = -1 << 25; },                         // set mask bits
    a => { a[9] = [8, 1, 2, 3, 1, 1, 9, 0]; },         // pkgCustom type
    a => { a[10][0][0][1][1] = 999; },                 // block set index
    a => { a[11] = [1, 2]; },                          // pin numbers length
    a => { a[5] = 7; },                                // view
    a => { a[1] = "NOPE-1"; },                         // unknown package
  ];
  for (const mutate of mutations) {
    const a = pack(structuredClone(s)); mutate(a);
    assert.throws(() => unpack(a), /damaged|Unknown package/, JSON.stringify(a).slice(0, 80));
  }
});
await test("legacy draft migration: pads, spacing array, dead fields, CH592F bake", () => {
  const old = {
    part: "CH592F", pkg: "QFN-28", marking: ["CH592F"], logo: "", spec: "",
    setsOrder: ["GPIO"], prevPkg: "SOP-8", showNoRemapBadge: false,
    style: { blockFont: "Georgia", showPkgName: false,
             spacing: [10, 999, 20, 30, 40, 50, 15] },
    sets: [{ name: "GPIO", bg: "#1e9bf0", fg: "#fff" },
           { name: "USART", bg: "#ec008c", fg: "#ffffff" },
           { name: "Ground", bg: "#424242", fg: "#ffffff" }],
    pins: [
      { n: 1, badges: ["IO"], note: "hi", pads: [{ name: "PA0", fns: [
        { label: "PA0", cat: "GPIO", kind: null, col: 0, line: 0 }] }] },
      { n: 11, rows: [[{ label: "RXD1", cat: "USART", kind: null, col: 3 }]] },
      { n: 0, badges: [], rows: [[{ label: "GND", cat: "Ground" }]] },
    ],
  };
  const s = migrateLegacyState(old);
  assert.equal(s.pins[0].rows[0][0].badge, "IO");
  assert.equal(s.pins[0].rows[0].at(-1).comment, "hi");
  assert.deepEqual(s.style.spacing,
    { top: 10, bottom: 20, side: 30, titleGap: 40, footerGap: 50, legendSpecGap: 15, subtitleGap: 20 });
  assert.equal(s.style.fonts.block, "Georgia", "blockFont folded into fonts.block");
  assert.equal(s.pins[1].rows[0][0].label, "RXD1_");
  assert.equal(s.pins[1].rows[0][0].kind, "r");
  assert(!JSON.stringify(s).includes("showNoRemapBadge"), "dead fields gone");
  assert.equal(s.sets[0].fg, "#ffffff", "colours normalized");
});
await test("MIT license present; schema doc present", () => {
  const lic = fs.readFileSync(new URL("../LICENSE", import.meta.url), "utf8");
  assert(lic.includes("MIT License") && lic.includes("Copyright (c) 2026 Mingjie Li"));
  const schema = JSON.parse(fs.readFileSync(
    new URL("../docs/pinout-atlas-v1.schema.json", import.meta.url), "utf8"));
  assert.equal(schema.properties.format.const, "pinout-atlas");
  assert.equal(schema.properties.version.const, 1);
});

await test("JSON v1 schema states format.js's key tables + enums (audit #8)", () => {
  const schema = JSON.parse(fs.readFileSync(
    new URL("../docs/pinout-atlas-v1.schema.json", import.meta.url), "utf8"));
  const P = o => Object.keys(o?.properties || {});
  const eqSet = (a, b, what) =>
    assert.deepEqual([...a].sort(), [...b].sort(), `${what}: schema != format.js`);
  // Key lists: the schema's properties at every object level are
  // exactly the key tables fromJsonV1 enforces (format.js) — the
  // format had two specifications (audit #8: the schema still
  // carried the retired pinNums enum and rejected every file the
  // writer emits); now any drift fails here.
  eqSet(P(schema), JSON_TOP_KEYS, "top level");
  assert.equal(schema.additionalProperties, false, "top level closed");
  eqSet(P(schema.properties.display), JSON_DISPLAY_KEYS, "display");
  eqSet(P(schema.properties.style), JSON_STYLE_KEYS, "style");
  eqSet(P(schema.$defs.fontMap), FONT_KEYS, "style.fonts");
  eqSet(P(schema.properties.style.properties.fontSizes), FONT_KEYS, "style.fontSizes");
  eqSet(P(schema.properties.style.properties.bold), FONT_KEYS, "style.bold");
  eqSet(P(schema.properties.style.properties.italic), FONT_KEYS, "style.italic");
  eqSet(P(schema.properties.style.properties.underline), FONT_KEYS, "style.underline");
  eqSet(P(schema.properties.style.properties.spacing), SPACING_KEYS, "style.spacing");
  eqSet(P(schema.properties.pkgCustom), JSON_PKG_CUSTOM_KEYS, "pkgCustom");
  eqSet(P(schema.properties.pkgCustom.properties.header), JSON_HEADER_KEYS, "pkgCustom.header");
  eqSet(P(schema.properties.image), JSON_IMAGE_KEYS, "image");
  eqSet(P(schema.properties.sets.items), JSON_SET_KEYS, "sets[]");
  eqSet(P(schema.properties.pins.items), JSON_PIN_KEYS, "pins[]");
  eqSet(P(schema.$defs.gap), JSON_GAP_KEYS, "gap objects");
  eqSet(P(schema.$defs.block), JSON_BLOCK_KEYS, "blocks");
  eqSet(P(schema.properties.pkgCustom.properties.sidePins4), SIDE_DIR_KEYS, "sidePins4 sides");
  eqSet(P(schema.properties.sideOrder4), SIDE_DIR_KEYS, "sideOrder4 sides");
  eqSet(P(schema.properties.sideDir), SIDE_DIR_KEYS, "sideDir sides");
  // meta is the one open object: known keys pinned, extras allowed
  // (the loader preserves them verbatim).
  eqSet(P(schema.properties.meta), META_KEYS, "meta known keys");
  assert(schema.properties.meta.additionalProperties !== false, "meta stays open");
  // Enums the code carries as tables:
  eqSet(schema.properties.pkgCustom.properties.type.enum, CUSTOM_PKG_TYPES, "pkgCustom.type enum");
  eqSet(schema.properties.pkgCustom.properties.auto.items.enum, CUSTOM_AUTO_KEYS, "pkgCustom.auto enum");
  eqSet(schema.properties.style.properties.leadColor.enum, Object.keys(LEAD_COLORS), "leadColor enum");
  eqSet(schema.properties.style.properties.pkgColor.enum, Object.keys(PKG_COLORS), "pkgColor enum");
  eqSet(schema.properties.style.properties.markingColor.enum, Object.keys(MARKING_COLORS), "markingColor enum");
  eqSet(schema.properties.view.enum, VIEW_VALUES, "view enum");
  eqSet(schema.properties.rightOrder.enum, RIGHT_ORDERS, "rightOrder enum");
  // pinNums: the canonical pair plus the retired four-style values
  // the loader still migrates (docs/data-format.md).
  eqSet(schema.properties.display.properties.pinNums.enum,
    [...PIN_NUM_STYLES, "circled", "none", "dots", "plain"], "pinNums enum");
  for (const k of SIDE_DIR_KEYS)
    assert.equal(schema.properties.sideDir.properties[k].const, "desc", `sideDir.${k} is "desc"`);
  // chartTheme: the schema's stated maximum + name list track the
  // theme table (append-only).
  const ct = schema.properties.style.properties.chartTheme;
  assert.equal(ct.maximum, THEMES.length - 1, "chartTheme maximum tracks THEMES");
  for (const t of THEMES)
    assert(ct.description.includes(t.name), `chartTheme description names ${t.name}`);
  // The loader's remaining stated vocabularies (inline in
  // canonicalizeState; pinned literally here against the schema):
  eqSet(schema.properties.image.properties.fit.enum,
    ["fit", "stretch", "custom", "contain", "cover"], "image.fit enum");
  eqSet(schema.properties.image.properties.marking.enum,
    ["over", "under", "hidden"], "image.marking enum");
  eqSet(schema.properties.image.properties.rotate.enum,
    [0, 45, 90, 135, 180, 225, 270, 315], "image.rotate enum");
  eqSet(schema.properties.image.properties.mode.enum,
    ["overlay", "replace"], "image.mode enum");
  eqSet(schema.properties.pkgCustom.properties.header.properties.kind.enum,
    ["header", "socket"], "header.kind enum");
  eqSet(schema.properties.pkgCustom.properties.header.properties.numbering.enum,
    ["odd-even", "sequential"], "header.numbering enum");
  // Writer coverage: every key toJsonV1 can emit exists in the
  // schema at its level, so the site's own downloads always
  // satisfy the published schema's property lists.
  const covered = (keys, props, what) => {
    for (const k of keys) assert(k in props, `${what}: writer emits "${k}", schema lacks it`);
  };
  const walk = j => {
    covered(Object.keys(j), schema.properties, "top");
    covered(Object.keys(j.display), schema.properties.display.properties, "display");
    covered(Object.keys(j.style), schema.properties.style.properties, "style");
    covered(Object.keys(j.style.fonts), schema.$defs.fontMap.properties, "style.fonts");
    covered(Object.keys(j.style.fontSizes), schema.properties.style.properties.fontSizes.properties, "style.fontSizes");
    covered(Object.keys(j.style.bold), schema.properties.style.properties.bold.properties, "style.bold");
    covered(Object.keys(j.style.italic), schema.properties.style.properties.italic.properties, "style.italic");
    covered(Object.keys(j.style.spacing), schema.properties.style.properties.spacing.properties, "style.spacing");
    covered(Object.keys(j.meta), schema.properties.meta.properties, "meta");
    if (j.pkgCustom) {
      covered(Object.keys(j.pkgCustom), schema.properties.pkgCustom.properties, "pkgCustom");
      if (j.pkgCustom.header)
        covered(Object.keys(j.pkgCustom.header), schema.properties.pkgCustom.properties.header.properties, "pkgCustom.header");
      if (j.pkgCustom.sidePins4)
        covered(Object.keys(j.pkgCustom.sidePins4), schema.properties.pkgCustom.properties.sidePins4.properties, "sidePins4");
    }
    if (j.image) covered(Object.keys(j.image), schema.properties.image.properties, "image");
    for (const s of j.sets) covered(Object.keys(s), schema.properties.sets.items.properties, "sets[]");
    for (const p of j.pins) {
      covered(Object.keys(p), schema.properties.pins.items.properties, "pins[]");
      for (const g of [p.gap, p.gapSet, ...(p.gapList || [])])
        if (g) covered(Object.keys(g), schema.$defs.gap.properties, "pin gap");
      for (const row of p.rows) for (const b of row)
        covered(Object.keys(b), schema.$defs.block.properties, "blocks");
    }
    if (j.sideOrder4) covered(Object.keys(j.sideOrder4), schema.properties.sideOrder4.properties, "sideOrder4");
    if (j.sideDir) covered(Object.keys(j.sideDir), schema.properties.sideDir.properties, "sideDir");
    if (j.gapEnd) for (const g of j.gapEnd)
      if (g) covered(Object.keys(g), schema.$defs.gap.properties, "gapEnd");
  };
  walk(toJsonV1(canonicalizeState({
    part: "Rich", pkg: "Custom",
    pkgCustom: { pins: 8, bodyW: 5, bodyL: 5, span: 7, pitch: 1.27, lead: 0.4, type: "SOIC",
      sidePins4: { top: [], left: [1, 2, 3, 4], right: [5, 6, 7, 8], bottom: [] } },
    pins: [{ n: 1, rows: [[{ badge: "IO" }, { label: "A", cat: "GPIO", kind: "r" },
              { spacer: true }, { badgeSpacer: true }, { comment: "note" }]],
             gap: { rows: 1, mm: 0.5 }, gapSet: { rows: 0, mm: 0 }, gapList: [{ rows: 2, mm: 0 }] },
           ...[2, 3, 4, 5, 6, 7, 8].map(n => ({ n, rows: [[]] }))],
    sideDir: { right: "desc" }, gapEnd: [{ rows: 1, mm: 0 }, null],
    image: { data: "", fit: "custom", rotate: 45, anchors: { "1": [0.5, 0.5, "L"] } },
  })));
  walk(toJsonV1(canonicalizeState({
    part: "Hdr", pkg: "Custom",
    pkgCustom: { pins: 16, bodyW: 5.08, bodyL: 20.32, span: 5.08, pitch: 2.54, lead: 0.64,
      type: "HDR", header: { rows: 2, positions: 8, pitch: 2.54, kind: "socket", numbering: "sequential" } },
    pins: Array.from({ length: 16 }, (_, k) => ({ n: k + 1, rows: [[]] })),
    sideOrder: [[1, 3, 5, 7, 9, 11, 13, 15], [2, 4, 6, 8, 10, 12, 14, 16]],
  })));
  const imgJson = toJsonV1(canonicalizeState({
    part: "Img", pkg: "Custom",
    pkgCustom: { pins: 4, bodyW: 20, bodyL: 30, span: 20, pitch: 2.54, lead: 0.64, type: "IMG",
      sidePins4: { top: [], left: [1, 2], right: [3, 4], bottom: [] } },
    pins: [1, 2, 3, 4].map(n => ({ n, rows: [[]] })),
    image: { data: "data:image/png;base64,iVBORw0KGgo=", iw: 100, ih: 50 },
  }));
  walk(imgJson);
  assert.equal(imgJson.style.pkgColor, "Transparent", "IMG canonical colour is the schema-listed Transparent");
});

await test("audit #12: vestigial image fields (anchors/showNumbers/leaders) accepted, dropped, never emitted", async () => {
  // Proven vestigial before removal: no read of the three fields
  // exists in render.js / app.js / data.js — canonicalize stored
  // them, toJsonV1 emitted them, the codec tuple carried them,
  // and nothing else ever looked. The renderer draws image parts
  // from gaps + Scale/Offset only.
  const VEST = ["anchors", "showNumbers", "leaders"];
  // Meta and image bytes/name/dims never ride in a link;
  // normalize them away before comparing a link round-trip with
  // its source (the same allowances the catalogue round-trip
  // test makes).
  const stripVolatile = s => { const c = structuredClone(s);
    delete c.meta;
    if (c.image) { c.image.data = ""; c.image.name = "";
      delete c.image.iw; delete c.image.ih; c.image.link = null; }
    return c; };
  for (const name of ["LM358", "Arduino Uno"]) {
    const raw = structuredClone(byPart(name));
    raw.image = { ...raw.image, showNumbers: false, leaders: false,
      anchors: { "1": [0.25, 0.5, "L"], "2": [0.75, 0.5] } };
    const withVest = canonicalizeState(raw);
    const plain = canonicalizeState(byPart(name));
    for (const k of VEST) assert(!(k in withVest.image), name + ": " + k + " dropped by canonicalize");
    assert.equal(renderSVG(withVest), renderSVG(plain), name + ": render ignores the fields");
    assert(!jsonV1Text(withVest).includes('"anchors"'), name + ": JSON never emits them");
    const back = await decodeState(await encodeState(withVest));
    for (const k of VEST) assert(!(k in back.image), name + ": " + k + " not in link round-trip");
    canonEq(stripVolatile(back), stripVolatile(withVest), name + " link");
  }
  // Acceptance stays liberal, like the other retired keys (mode,
  // missing): even a malformed value is ignored, not an error.
  const junk = structuredClone(byPart("LM358"));
  junk.image = { ...junk.image, anchors: "junk", showNumbers: "junk", leaders: 7 };
  assert.doesNotThrow(() => canonicalizeState(junk), "malformed vestigial values ignored");
  assert.doesNotThrow(() => parseJsonV1(JSON.stringify({ format: "pinout-atlas", version: 1,
    ...toJsonV1(junk), image: { ...toJsonV1(junk).image, anchors: [1, 2] } })),
    "JSON carrying the fields still loads");
  // Legacy share links (written by the pre-removal codec: image
  // tuple of 12/13 elements with the dead three at [9..11] and
  // scaleY at [12]) decode to the same state minus the fields.
  const legacyA = "p3.VZBBT8MwDIX_SuRrX7I4bVk5tuIyCRgHKAfLhx6KqNSxahr_H3ktKCiR4vfF7ymO0ONTWTcEeji8-IYgG1CQwe9hdudlvAzX6fw1zG44LfP0MY0Xt3OlL1Pvdm5zRkhEvNneP6fraOR3idFtK_ZrZ1RsRwXhCK7Bd2Ak4yIidHx7dS0hqaoBOjy71hM410Wme0-ossuu-N_c5WYL77LwviCUaipugx8X354WstcmMDikv4HWSoQRQ6oRQ21zSIMY9qtkCwqNrv_iq5uBq3twYtUf";
  const a = await decodeState(legacyA); // LM358 overlay, scaleY 0.8 at the legacy position
  assert.equal(a.part, "LM358");
  assert.equal(a.image.fit, "custom"); assert.equal(a.image.scale, 1.2);
  assert.equal(a.image.scaleY, 0.8, "legacy 13-element tuple: scaleY read from [12]");
  for (const k of VEST) assert(!(k in a.image), "legacy link A: " + k + " dropped");
  canonEq(stripVolatile(await decodeState(await encodeState(a))), stripVolatile(a),
    "legacy A re-encoded round-trip");
  const legacyB = "p3.bZNra9swFIb_itDXvnGlc3TzGIMQZ2OwdaHNSkHoQyAmNbR2yWX7tt8-FCepAkU29qNzkWw_jnK6XR-6fhC_-0FCzg67_fAqEROkhJwuX9vNiiksxK1ouk23X72IG7EY_rZbcSOm_epl2IjndrVutztxKxbPw374JA67djvZHd7eXrp2LaEQFdSx4XK76ndvq23b7yXqPDuOmIOnI8GPBSrhdDF5QoNg4RCgCVpDh4TIBEsVwZvKjXdUWQNVOQN3bh4TYq5mmGMHj4AaWh27EDRDm5xioR20hw7QNUiBNIhADDIgC3IgDwqgGqzAGkwJMaWEGGOUdzOJcCL5_df9_KuEPvP9_GG-lPBn5oofi7At4dtdI0Ef02PXF5lTJcEX0CVQCVyCKcEW8DD7IWEu1EwLmh4fhz_eVKNZQr0TFfSv0VrCFaiusC6oCWUbf9XFXVXZsspcJXIZKneyfJp80RL28kmePk_UyFk1ed_-YXErHn42Yr7u9t3Qj0bLrM84zsISspAxaqgqn5Q1zTaqqoaqwvhqTubnYVnBW5_elY_ZaYaqPGmrrAnBWFdT4IQY8lKVspatCuwc22BJ-SypyeJOVBWYa_J1HeqaLZksIhnoHKot2WCcd2yNYufT5Ucal3a5e_oP";
  const b = await decodeState(legacyB); // Arduino Uno, 12-element tuple
  assert.equal(b.part, "Arduino Uno");
  assert.equal(b.image.scaleY ?? b.image.scale, b.image.scale,
    "legacy 12-element tuple: scaleY = scale (canonical form omits it)");
  for (const k of VEST) assert(!(k in b.image), "legacy link B: " + k + " dropped");
  canonEq(stripVolatile(await decodeState(await encodeState(b))), stripVolatile(b),
    "legacy B re-encoded round-trip");
  // Source guards: the plumbing itself is gone (acceptance lives
  // on only as the JSON_IMAGE_KEYS table + the schema properties,
  // pinned by the audit #8 drift test above).
  const fmt = fs.readFileSync(new URL("../js/format.js", import.meta.url), "utf8");
  const cod = fs.readFileSync(new URL("../js/codec.js", import.meta.url), "utf8");
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert(!fmt.includes("showNumbers: im.showNumbers") && !fmt.includes("leaders: im.leaders")
    && !fmt.includes('"image.anchors" must'), "format.js no longer validates/stores the fields");
  assert(!cod.includes("im.showNumbers") && !cod.includes("im.leaders") && !cod.includes("im.anchors")
    && !cod.includes('"image anchor"'), "codec no longer packs/parses the fields");
  assert(!app.includes("anchors: {}"), "editor image seed carries no anchors");
  assert(JSON_IMAGE_KEYS.includes("anchors") && JSON_IMAGE_KEYS.includes("showNumbers")
    && JSON_IMAGE_KEYS.includes("leaders"), "acceptance table keeps the legacy keys");
});

await test("chart themes: all 25 render distinct, codec/JSON round-trip, contrast", async () => {
  assert.equal(THEMES.length, 25);
  assert.deepEqual(THEMES.map(t => t.name),
    ["Signature","Datasheet","Blueprint","Poster","PCB","Terminal","Dark Studio",
     "Schematic","Neon","Swiss","GitHub Light","GitHub Dark","Oscilloscope",
     "Night Vision","Paper Notebook","High-Contrast","Retro","Brick","Round Brick",
     "Print B/W","Post-it","Post-it Board","Bread","Breadboard","Redacted"]);
  const svgs = new Set();
  for (let i = 0; i < THEMES.length; i++) {
    const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
    s.style.chartTheme = i;
    const svg = renderSVG(s);
    assert(svg.includes(`data-chart-theme="${THEMES[i].id}"`), THEMES[i].name + " marker");
    svgs.add(svg);
    assert.equal(pack(s)[6][14], i, THEMES[i].name + " codec slot");
    assert.equal((await decodeState(await encodeState(s))).style.chartTheme, i,
      THEMES[i].name + " link round-trip");
    assert.equal(parseJsonV1(jsonV1Text(s)).style.chartTheme, i,
      THEMES[i].name + " JSON round-trip");
    assert.equal(renderSVG(await decodeState(await encodeState(s))), svg,
      THEMES[i].name + " SVG identical after link");
    // title/spec ink on theme bg, and every library set block, >= 4.5
    // (Signature keeps the user's exact colours by design; Redacted
    // blocks are black/white). High-Contrast is AAA >= 7.
    const target = THEMES[i].id === "high-contrast" ? 7 : 4.5;
    assert(contrast(THEMES[i].ink, THEMES[i].bg) >= 4.5, THEMES[i].name + " ink/bg");
    if (i !== 0 && THEMES[i].id !== "redacted")
      for (const set of DEFAULT_SETS) {
        const c = themeSetColor(THEMES[i], set);
        assert(contrast(c.bg, c.fg) >= target,
          `${THEMES[i].name} ${set.name} ${c.bg}/${c.fg} = ${contrast(c.bg, c.fg).toFixed(2)}`);
      }
  }
  assert.equal(svgs.size, 25, "every theme renders differently");
  // Stub pin number always #111 on the lead (Neon was white-on-white
  // 1.00:1): every theme lead / default Silver lead >= 4.5 vs #111.
  for (const t of THEMES)
    assert(contrast("#111111", t.lead || "#c0c0c0") >= 4.5,
      t.name + " stub pin number contrast");
  { const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
    s.style.chartTheme = THEMES.findIndex(t => t.id === "neon");
    assert(renderSVG(s).includes('fill="#111">1</text>'), "Neon pin 1 number #111"); }
  // Datasheet/Swiss rules: midpoint of their gap, reserve floors
  // titleGap/bottom at 50 in those themes even when user set 0.
  for (const [id, rule] of [["datasheet","datasheet-top"],["swiss","swiss-top"]]) {
    const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
    s.style.chartTheme = THEMES.findIndex(t => t.id === id);
    s.style.spacing = { ...s.style.spacing, titleGap: 0, bottom: 0 };
    const svg = renderSVG(s);
    const y = +svg.match(new RegExp(`data-rule="${rule}" x1="[\\d.-]+" y1="([\\d.-]+)"`))[1];
    const titleY = +svg.match(/<text x="[\d.-]+" y="([\d.-]+)"[^>]*letter-spacing="-3">/)[1];
    const bandTop = Math.min(...[...svg.matchAll(/<rect x="[\d.-]+" y="([\d.-]+)" width="[\d.-]+" height="68"/g)].map(m => +m[1]));
    assert(Math.abs(y - (titleY + bandTop) / 2) < 0.6,
      `${id} top rule midpoint ${y} vs ${(titleY + bandTop) / 2}`);
    assert(bandTop - titleY >= 40, id + " reserve keeps a real gap");
    if (id === "datasheet") {
      const H = +svg.match(/height="(\d+)"/)[1];
      const by = +svg.match(/data-rule="datasheet-bottom" x1="[\d.-]+" y1="([\d.-]+)"/)[1];
      assert(by < H - 20 && by > H - 40, "datasheet bottom rule midpoint of reserved bottom: " + by + "/" + H);
    }
  }
  { // Notebook left side: dedicated 250 binding margin, 3 holes
    const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
    s.style.chartTheme = THEMES.findIndex(t => t.id === "notebook");
    const svg = renderSVG(s);
    const cropX = +svg.match(/viewBox="(-?[\d.]+) 0/)[1];
    const cx = +svg.match(/data-content-x="(\d+)"/)[1];
    const bx = +svg.match(/data-brand-x="([\d.-]+)"/)[1];
    assert.equal(cx - cropX, 250, "notebook content 250 from page left");
    assert(bx >= cx, "notebook brand right of margin lines");
    assert(svg.includes(`x1="${cropX + 142}"`), "notebook ruled lines start right of red margin");
    assert(svg.includes(`cx="${cropX + 64}"`), "notebook holes inside binding margin");
    assert.equal([...svg.matchAll(/r="17" fill="#e0e0e0"/g)].length, 3, "notebook exactly 3 holes");
    const ruled = [...svg.matchAll(/y1="([\d.]+)"[^>]*stroke="#90caf9"/g)].map(m => +m[1]);
    const bandBottoms = [...svg.matchAll(/<rect x="[\d.-]+" y="([\d.-]+)" width="[\d.-]+" height="68" fill="#fffdf0"/g)]
      .map(m => +m[1] + 68);
    assert(bandBottoms.length && bandBottoms.every(y => ruled.includes(y)),
      "notebook ruled lines exactly on band row bottoms: " + ruled + " vs " + bandBottoms);
  }
  // dense QFN renders in every theme too
  const q = byPart("CH592F");
  for (let i = 0; i < THEMES.length; i++) {
    const s = canonicalizeState(structuredClone(q)); s.style.chartTheme = i;
    assert(renderSVG(s).includes(`data-chart-theme="${THEMES[i].id}"`), "CH592F " + THEMES[i].name);
  }
  // user-edited set colours win (except forced palettes)
  const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  s.sets[0] = { name: "GPIO", bg: "#123456", fg: "#abcdef" };
  s.style.chartTheme = 2; // Blueprint
  assert(renderSVG(s).includes("#123456"), "user colour wins over theme remap");
  s.style.chartTheme = 15; // High-Contrast forces AAA palette
  assert(!renderSVG(s).includes("#123456"), "High-Contrast forces palette");
  assert.throws(() => canonicalizeState({ ...structuredClone(GENERIC_EXAMPLE),
    style: { chartTheme: 25 } }), /Unsupported chart theme/);
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert(html.includes('id="themePicker"'), "theme picker in Display");
  assert(html.includes('id="themeSelectBtn"') &&
    html.includes('aria-haspopup="listbox"') &&
    !html.includes('id="themeMenu"') &&
    fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8")
      .includes('pop.setAttribute("role", "listbox")'),
    "theme picker is a dropdown, not a grid (menu on the popup shell)");
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert(app.includes('role", "option"') && app.includes("themeSwatch") &&
    app.includes("ArrowDown") && app.includes("Escape"),
    "theme dropdown: grouped options, swatches, keyboard");
});
await test("Redacted ~50%: half stripped from SVG, red seals on top", () => {
  const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  s.style.chartTheme = 24;
  const svg = renderSVG(s);
  const labels = ["PA0","ADC0","TX","PA1","OSCI","PA2","OSCO","VDD","GND",
                  "PB0","SDA","PWM0","PB1","SCL","RX_","PB2","SWIO"];
  const readable = labels.filter(l => svg.includes(`>${l}<`));
  assert(readable.length >= 6 && readable.length <= 12,
    "about half readable: " + readable.join(","));
  assert(svg.includes(">PA0<") && svg.includes(">GND<"), "first + GND readable");
  assert(!svg.includes(">ADC0<") && !svg.includes(">PA1<"),
    "redacted labels stripped, not covered");
  assert(svg.includes("REDACTED") && svg.includes("TOP SECRET") &&
    svg.includes('data-red-seals="1"') && svg.includes("★") &&
    svg.includes("#c62828"), "obvious red seals present");
  assert(svg.includes("SPECIFICATION WITHHELD"), "spec withheld");
  assert(!svg.includes("Generic example"), "spec text stripped");
});

await test("Caret ArrowUp/Down walks display order (Pin 0 first)", () => {
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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

await test("sideOrder override + drag guards (74HC00 duplication regression)", () => {
  const pkg = pkgById("SOT-23-3");
  const base = canonicalizeState(blankPart("SOT-23-3"));
  const numbered = base.pins.filter(p => p.n !== 0);
  // package default: Left 1,2 / Right 3
  assert.deepEqual(chartSides(pkg, numbered).left.map(p => p.n), [1, 2]);
  assert.deepEqual(chartSides(pkg, numbered).right.map(p => p.n), [3]);
  // user override wins; each pin is placed exactly once
  const withOrder = canonicalizeState({ ...structuredClone(base), sideOrder: [[2, 1], [3]] });
  assert.deepEqual(withOrder.sideOrder, [[2, 1], [3]]);
  const sides = chartSides(pkg, numbered, withOrder.sideOrder);
  assert.deepEqual(sides.left.map(p => p.n), [2, 1]);
  assert.deepEqual(sides.right.map(p => p.n), [3]);
  // a pin listed on both sides is rejected, never rendered twice
  assert.throws(() => canonicalizeState({ ...structuredClone(base),
    sideOrder: [[1, 2], [2, 3]] }), /sideOrder/);
  // codec (slot 16) + JSON round-trips carry the override
  assert.deepEqual(unpack(pack(withOrder)).sideOrder, [[2, 1], [3]]);
  assert.deepEqual(parseJsonV1(jsonV1Text(withOrder)).sideOrder, [[2, 1], [3]]);
  // default-split parts ignore sideOrder: their order is state.pins
  const dip = canonicalizeState(blankPart("DIP-14"));
  const dipSides = chartSides(pkgById("DIP-14"),
    dip.pins.filter(p => p.n !== 0), [[2, 1], [3]]);
  assert.deepEqual(dipSides.left.map(p => p.n), [1, 2, 3, 4, 5, 6, 7]);
  // drag-commit guards in the editor source
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert(app.includes("!inDrag.has(p.n)"),
    "commitRowDrag tests rest against p.n, not the pin object (duplication bug)");
  assert(!app.includes("!inDrag.has(p)"),
    "the pin object is never tested against the number set");
  assert(app.includes("armCardDrag(wrap, row, grip)"),
    "gap rows are armed as drag items with the same grip");
  assert(app.includes("state.sideOrder = [leftNs, rightNs]"),
    "package-defined side drag writes the sideOrder override");
});

await test("take pins by number, once: one shared helper (audit #6)", () => {
  const numbered = [1, 2, 3, 4, 5, 6].map(n => ({ n, rows: [[]] }));
  // first claim wins across lists; unknown numbers drop out;
  // a missing list is empty; the claim set reports coverage.
  const { taken, seen } = takeByNumber(numbered, [[1, 2, 3], [3, 4, 99], null, [5, 6]]);
  assert.deepEqual(taken.map(l => l.map(p => p.n)), [[1, 2, 3], [4], [], [5, 6]]);
  assert.equal(seen.size, 6);
  assert.equal(takeByNumber(numbered, [[1], [2]]).seen.size, 2,
    "partial coverage stays visible to the completeness check");
  // the pattern lives in exactly one place in data.js, and
  // pinGroups' object-level guard is written once in app.js.
  const data = fs.readFileSync(new URL("../js/data.js", import.meta.url), "utf8");
  assert.equal(data.split("seen.add(p)").length - 1, 1,
    "the byN + seen + take block exists only inside takeByNumber");
  assert(data.includes("export function takeByNumber"), "helper exported from data.js");
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert.equal(app.split("const once = pins =>").length - 1, 1,
    "pinGroups' dedupe guard is hoisted to one definition");
});

await test("unknown-set fallback: one factory in data.js (audit #9)", () => {
  // Factory semantics: same shape, a FRESH object per call. The
  // auto-added copy lands in state.sets, whose entries the editor
  // recolours in place — a shared singleton would recolour every
  // other unknown set along with the edited one.
  const a = fallbackSet("Nope"), b = fallbackSet("Nope");
  assert.deepEqual(a, { name: "Nope", bg: "#78909c", fg: "#ffffff" });
  assert.notEqual(a, b, "each call returns a fresh object");
  a.bg = "#000000";
  assert.equal(fallbackSet("Nope").bg, "#78909c",
    "mutating one fallback leaves the next untouched");
  assert.deepEqual(DEFAULT_SET_COLORS, { bg: "#78909c", fg: "#ffffff" });
  assert.deepEqual(DEFAULT_SETS.find(s => s.name === "Default"),
    { name: "Default", ...DEFAULT_SET_COLORS },
    "the DEFAULT_SETS Default entry is the fallback colours");
  // canonicalize auto-adds a fallback set per unknown category, and
  // each auto-added set is independently editable.
  const raw = blankPart("SOP-8"); raw.sets = [];
  raw.pins[0].rows = [[{ label: "A", cat: "Ghost" }]];
  raw.pins[1].rows = [[{ label: "B", cat: "Phantom" }]];
  const s = canonicalizeState(raw);
  const ghost = s.sets.find(x => x.name === "Ghost");
  const phantom = s.sets.find(x => x.name === "Phantom");
  assert.deepEqual(ghost, fallbackSet("Ghost"));
  assert.deepEqual(phantom, fallbackSet("Phantom"));
  assert.notEqual(ghost, phantom, "auto-added sets are distinct objects");
  ghost.bg = "#111111";
  assert.equal(phantom.bg, "#78909c", "recolouring one leaves the other");
  // The colour literal lives in data.js only; every former copy site
  // routes through the factory / the colours constant. (app.js keeps
  // one palette swatch pair — a colour-picker entry, not a fallback.)
  const render = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const format = fs.readFileSync(new URL("../js/format.js", import.meta.url), "utf8");
  assert(!render.includes("#78909c"), "render.js holds no fallback-colour literal");
  assert(!format.includes("#78909c"), "format.js holds no fallback-colour literal");
  assert(!/bg:\s*"#78909c"/.test(app), "app.js holds no fallback object literal");
  assert(render.includes("|| fallbackSet(name)") && app.includes("|| fallbackSet(name)"),
    "both setOf copies fall back through the factory");
  assert(format.includes("fallbackSet(b.cat)") && format.includes("DEFAULT_SET_COLORS.bg"),
    "format.js auto-add + per-field fallback route through data.js");
});

await test("SVG natural size: one viewBox parser in format.js (audit #10)", () => {
  // Shared semantics, exactly as both former copies behaved: raw
  // (unrounded) [w, h] from a 4-number viewBox with positive size;
  // anything else is null.
  assert.deepEqual(svgViewBoxSize('<svg viewBox="0 0 100 50"></svg>'), [100, 50]);
  assert.deepEqual(svgViewBoxSize('<svg viewBox="-10.5 -20 100.6 50.4"></svg>'), [100.6, 50.4],
    "fractional sizes and negative origins pass through unrounded");
  assert.deepEqual(svgViewBoxSize('<svg viewBox = "0  0   24 24"></svg>'), [24, 24],
    "loose whitespace around = and between numbers parses");
  assert.equal(svgViewBoxSize('<svg viewBox="0 0 -100 50"></svg>'), null, "negative width rejected");
  assert.equal(svgViewBoxSize('<svg viewBox="0 0 100 0"></svg>'), null, "zero height rejected");
  assert.equal(svgViewBoxSize('<svg viewBox="0 0 100"></svg>'), null, "three numbers rejected");
  assert.equal(svgViewBoxSize('<svg viewBox="0,0,100,50"></svg>'), null, "comma form rejected");
  assert.equal(svgViewBoxSize("<svg viewBox='0 0 100 50'></svg>"), null, "single quotes rejected");
  assert.equal(svgViewBoxSize('<svg width="100" height="50"></svg>'), null,
    "no width/height fallback in the shared parser (that fallback is editor-only)");
  // The parse lives in exactly one place; both call sites route
  // through it, each keeping its own behaviour around it: the
  // renderer consumes the raw size, the editor rounds it into the
  // stored iw/ih and keeps its width/height-attr fallback.
  const render = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const format = fs.readFileSync(new URL("../js/format.js", import.meta.url), "utf8");
  assert(format.includes("export function svgViewBoxSize"), "parser exported from format.js");
  for (const [name, src] of [["render.js", render], ["app.js", app]])
    assert(!src.includes("viewBox\\s*="), `${name} holds no private viewBox regex`);
  assert(render.includes("svgViewBoxSize(svg)"), "imageDims routes through the shared parser");
  assert(app.includes("svgViewBoxSize(text)"), "svgNaturalDims routes through the shared parser");
  assert(app.includes("Math.round(size[0])"), "the editor still rounds into stored iw/ih");
  assert(app.includes("match(/<svg[^>]*\\swidth"), "the editor keeps its width/height-attr fallback");
});

await test("Custom Auto geometry: derived from the catalogue, once (audit #11)", () => {
  // The values the derivation must reproduce — the constants the
  // editor carried as literals before the consolidation. Any drift
  // between the catalogue's reference parts and these numbers fails
  // here, loudly, instead of silently changing Custom Auto values.
  assert.deepEqual(CP_FAMILY, {
    SOIC: { bodyW: 3.9, span: 6, margin: 0.3, pitch: 1.27, lead: 0.45 },
    DIP: { bodyW: 6.35, span: 7.62, margin: 1.2, pitch: 2.54, lead: 0.5 },
    QFN: { bodyW: 4, span: 4, margin: 0.6, pitch: 0.4, lead: 0.2 },
    SOT: { bodyW: 1.6, span: 2.8, margin: 0.5, pitch: 0.95, lead: 0.4 },
    QFP: { bodyW: 10, span: 12, margin: 0.3, pitch: 0.5, lead: 0.22 },
    IMG: { bodyW: 50, bodyL: 70, span: 50, margin: 2.5, pitch: 2.54, lead: 0.64 },
  }, "CP_FAMILY equals the historic constants, derived not restated");
  // Each catalogue-backed entry IS its reference part's parsed
  // geometry (first-number parse, the codebase's pattern): bodyW is
  // the body string's first number, the rest are the plain fields.
  const n1 = s => parseFloat(String(s).match(/[\d.]+/)?.[0] || 0);
  for (const [type, id] of Object.entries(CP_REFERENCE)) {
    const p = pkgById(id), f = CP_FAMILY[type];
    assert.equal(p.id, id, `${type}: reference part ${id} exists in the catalogue`);
    assert.deepEqual({ bodyW: f.bodyW, span: f.span, pitch: f.pitch, lead: f.lead },
      { bodyW: n1(p.body), span: n1(p.span), pitch: n1(p.pitch), lead: n1(p.lead) },
      `${type}: family geometry is ${id}'s catalogue geometry`);
  }
  assert.deepEqual(CP_REFERENCE, { SOIC: "SOP-8", DIP: "DIP-8", QFN: "QFN-28",
    SOT: "SOT-23-6", QFP: "LQFP-64-10x10" }, "the reference part per type is pinned");
  // One source: the editor imports the family; no literal copy of
  // the geometry survives in app.js.
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const data = fs.readFileSync(new URL("../js/data.js", import.meta.url), "utf8");
  assert(app.includes("CP_FAMILY,") || app.includes("CP_FAMILY }") ||
    app.includes("CP_FAMILY,"), "app.js imports CP_FAMILY from data.js");
  assert(!app.includes("const CP_FAMILY"), "app.js holds no CP_FAMILY definition");
  for (const lit of ["bodyW:3.9,span:6.0", "bodyW:6.35,span:7.62", "bodyW:4,span:4",
      "bodyW:1.6,span:2.8", "bodyW:10,span:12"])
    assert(!app.includes(lit), `app.js no longer restates the geometry (${lit})`);
  assert(data.includes("export const CP_FAMILY"), "CP_FAMILY is exported from data.js");
});

await test("esc + slug: one definition each (audit #13)", () => {
  // esc lives once, exported from render.js, with its exact historic
  // behaviour (the renderer's copy — String() coercion, five escapes).
  assert.equal(esc("A&B <Co> \"q\" 'x'"), "A&amp;B &lt;Co&gt; &quot;q&quot; &#39;x&#39;");
  assert.equal(esc(""), "");
  assert.equal(esc("plain"), "plain");
  assert.equal(esc(42), "42");
  const render = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  assert.equal((render.match(/const esc =/g) || []).length, 1,
    "exactly one esc definition, in render.js");
  assert(render.includes("export const esc ="), "esc is exported from render.js");
  // The build script imports it; its private copy (the String(s ?? "")
  // variant — different only on null/undefined, which no build call
  // site can pass) is gone.
  const build = fs.readFileSync(new URL("../scripts/build-library.mjs", import.meta.url), "utf8");
  assert(!/const esc =/.test(build), "build-library.mjs keeps no private esc");
  assert(/import \{[^}]*\besc\b[^}]*\} from "\.\.\/js\/render\.js"/.test(build),
    "build-library.mjs imports esc from render.js");
  // slug lives once, in scripts/library-index.mjs — the trimming form,
  // the one the committed part-page URLs were built with. The audit-era
  // second slug (app.js's download filename, no edge trimming) no
  // longer exists anywhere: downloads use the raw part name.
  assert.equal(slug("LM358"), "LM358");
  assert.equal(slug("LM358 "), "LM358", "trailing separator trimmed (the audit's example)");
  assert.equal(slug(" LM358"), "LM358", "leading separator trimmed");
  assert.equal(slug("  Raspberry Pi Pico  "), "Raspberry-Pi-Pico");
  assert.equal(slug("CH552/4E"), "CH552-4E", "slash becomes one dash");
  assert.equal(slug("a--b"), "a-b", "separator runs collapse");
  assert.equal(slug("--x--"), "x");
  assert.equal(slug("---"), "");
  assert.equal(slug(""), "");
  assert.equal(slug("ünïcode µC"), "n-code-C", "non-ASCII is separator");
  assert.equal(slug("Part (Rev. 2)"), "Part-Rev-2");
  assert.equal(slug("GPIO Header 2×20"), "GPIO-Header-2-20");
  for (const file of ["../js/app.js", "../scripts/build-library.mjs", "../scripts/gen-library-index.mjs"])
    assert(!/const slug|function slug/.test(fs.readFileSync(new URL(file, import.meta.url), "utf8")),
      `no second slug definition in ${file}`);
  // Every committed part page is exactly the shared slug's output:
  // slug(part), or slug(part + " " + pkg) when two parts share a name.
  const bySlug = new Map();
  for (const e of LIBRARY_INDEX) {
    const b = slug(e.part);
    if (!bySlug.has(b)) bySlug.set(b, []);
    bySlug.get(b).push(e);
  }
  for (const e of LIBRARY_INDEX) {
    const want = bySlug.get(slug(e.part)).length > 1
      ? `part/${slug(`${e.part} ${e.pkg}`)}/` : `part/${slug(e.part)}/`;
    assert.equal(e.page, want, `${e.part}: committed page is the shared slug's output`);
  }
});

await test("Pin 0 row carries a greyed-out grip for column alignment", () => {
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  assert(app.includes('grip0.className = "pinGrip pinGripOff"'),
    "Pin 0 row renders the same grip element, disabled variant");
  assert(css.includes(".pinGripOff{cursor:default;opacity:.35}"),
    "Pin 0 grip is greyed out in CSS");
});

await test("bundle: subtitle, marking color, B/I, segmented controls", async () => {
  const base = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  const emptySvg = renderSVG(base);
  assert(!emptySvg.includes('data-subtitle="1"'), "empty subtitle renders nothing");
  assert.equal(+emptySvg.match(/data-subtitle-extra="([\d.]+)"/)[1], 0,
    "empty subtitle zero extra height");
  const s = structuredClone(base);
  s.part = "CH552"; s.subtitle = "Advanced 8051 MCU";
  s.style.markingColor = "Gold";
  s.style.italic = { title: true, subtitle: true, block: false, spec: false, silk: true };
  s.style.underline = { title: false, subtitle: true, block: true, spec: true, silk: false };
  s.style.bold.subtitle = true;
  s.style.fonts.subtitle = "Georgia"; s.style.subtitleFs = 50;
  s.style.spacing.subtitleGap = 20;
  const c = canonicalizeState(s);
  const svg = renderSVG(c);
  assert(svg.includes('data-subtitle="1"') && svg.includes(">Advanced 8051 MCU<"),
    "subtitle under title");
  assert(Math.abs(+svg.match(/data-subtitle-extra="([\d.]+)"/)[1] - (20 + 50 * .72)) < .2,
    "subtitle extra = gap + cap height");
  assert(svg.includes('font-style="italic"') && !svg.includes('text-decoration="underline"'),
    "italic renders, underline removed (legacy data stripped)");
  assert(svg.includes("#d4a017"), "marking Gold renders (silk/dot)");
  // round-trips: JSON v1 + p3 link, SVG identical
  assert.equal(renderSVG(parseJsonV1(jsonV1Text(c))), svg, "JSON round-trip SVG");
  assert.equal(renderSVG(unpack(pack(c))), svg, "p3 round-trip SVG");
  assert.equal(renderSVG(await decodeState(await encodeState(c))), svg, "link round-trip SVG");
  const back = unpack(pack(c));
  assert.equal(back.subtitle, "Advanced 8051 MCU");
  assert.equal(back.style.markingColor, "Gold");
  assert.equal(back.style.spacing.subtitleGap, 20);
  // default state link unchanged shape: style 15, no subtitle slot
  const dp = pack(base);
  assert.equal(dp[6].length, 15, "default style ext omitted");
  assert.equal(dp.length, 12, "empty subtitle slot omitted");
  // old-shape link (style 15) decodes with new defaults
  assert.equal(unpack(dp).style.markingColor, "Auto");
  assert.equal(unpack(dp).style.subtitleFs, 42);
  // Redacted withholds subtitle, stripped from export
  const r = structuredClone(c); r.style.chartTheme = 24;
  assert(!renderSVG(r).includes("Advanced 8051"), "redacted subtitle stripped");
  // marking Auto preserves historic silk colour
  const auto = structuredClone(base);
  assert(renderSVG(auto).includes('fill="#ffffff"'), "Auto marking white on Black");
  auto.style.pkgColor = "White";
  assert(renderSVG(auto).includes('fill="#111111"'), "Auto marking black on White");
  // segmented statics
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert(html.indexOf('id="pkg"') < html.indexOf('id="pkgPreview"') &&
    html.indexOf('id="pkgPreview"') < html.indexOf('id="leadColor"') &&
    html.indexOf('id="markingColor"') < html.indexOf('id="customPkg"'),
    "Package order A: Package, Preview, Colors, Custom");
  assert(css.includes(".pkgSeg{grid-template-columns:1fr 2fr}") &&
    css.includes(".colorsSeg,.customSeg{grid-template-columns:1fr 1fr 1fr}") &&
    css.includes(".segRow{display:grid;grid-template-columns:60px"),
    "segmented grid: Package 1/3+2/3, Colors/custom thirds, label 60");
  assert(html.includes('id="subtitle"') && html.includes('id="navSubtitle"') &&
    html.includes('data-sp="subtitleGap"') && html.includes('id="subtitleSec"'),
    "subtitle field, nav row, Layout bar + gap");
  assert(html.includes('class="hdrCircle" id="noRemapView" data-tip="Show Remapping Functions" aria-label="Remap"') &&
    html.includes('class="hdrCircle" id="epToggle" data-tip="Show Exposed Pad (EP / Pin 0)" aria-label="Exposed Pad (EP)"') &&
    !html.includes('<span class="lbl">Remap</span>') && !html.includes('<span class="lbl">EP</span>'),
    "Pins header: Remap / EP are icon buttons, full names in tooltip + aria-label");
  assert(js.includes('bindNumField($(id), { unit: "mm",') &&
    js.includes('["chipW","chipW","×","W"]'),
    "custom labels on top (no tags) + Block Dimension W x H");
  assert(js.includes('["subtitle","Subtitle","subtitleFs",42]') &&
    !js.includes('"underline","U","Underline"') && css.includes(".fmtBtns{") &&
    css.includes(".fmtBtns{display:grid;grid-template-columns:1fr 1fr;"),
    "Fonts subtitle row + B/I segmented, underline removed");
  // evening bundle statics
  assert(html.includes('id="pkgSizes"') && html.includes("pkgPreviewRow") &&
    !html.includes('id="pkgInfo"') && js.includes('"Incl. leads"') &&
    js.includes('"Also known"'), "preview sizes A: label/value list right of drawing");
  assert(html.includes('class="colorZone" id="leadColor"') &&
    html.includes('class="colorZone" id="markingColor"') &&
    js.includes("colorDot") && js.includes("openColorMenu") &&
    css.includes(".colorPopup{"), "colour dots: custom popup zones for the 3 colours");
  assert(html.includes("<span>Count</span>") && html.includes('data-auto-key="pitch"') &&
    html.includes('data-auto-key="bodyL"') &&
    !js.includes('"COUNT"') && css.includes(".customLabels{"),
    "custom fields A: small label above each field, no tag inside");
  assert(css.includes(".hdrOpts .hdrCircle{padding:0}") &&
    css.includes("details.step summary{font-weight:700}") &&
    css.includes(".step h3{font-size:12.5px;font-weight:700"),
    "+ centred (specificity fix) + heading ladder A");
  assert(html.includes("<h3>Package Width</h3>") &&
    html.includes("<h3>Block Dimension</h3>") &&
    html.includes('class="segCtl footSeg"') &&
    css.includes(".ctlIndent{padding-left:68px;max-width:calc(var(--ctlMax) + 68px)") &&
    css.includes(".footSeg{grid-template-columns:58px 88px"),
    "Package Width + Block Dimension headers, Auto segmented zone");
  assert(css.includes('body.readOnly #chart svg,html[data-read-only="1"] #chart svg{width:100%;height:100%;max-width:none') && !css.includes('data-readOnly') &&
    html.includes('dataset.readOnly="1"') &&
    js.includes('document.documentElement.dataset.readOnly'),
    "read-only contain fill + hide panel before first paint");
  assert(css.includes("--ctlMax:448px") && css.includes(".ddHandle{width:var(--ctlZone)") &&
    js.includes("DD_SVG") && !js.includes("▾") && !html.includes("▾"),
    "shared max 448 + unified dropdown handle, no text chevrons");
  assert(!css.includes("#footW{width:") && !css.includes("button,#footW"),
    "Package Width number vertical alignment: legacy footW cap removed");
  assert(js.includes("growPartText") && js.includes('new ResizeObserver(() => growPartText())'),
    "Part textareas auto-grow on resize/open");
  assert(css.includes("#navSubtitle{flex:1 1000 auto"),
    "nav subtitle ellipsizes before title");
  assert(js.includes('$("navSpec").textContent = specTxt;') &&
    css.includes("#navSubtitle{color:var(--muted);font-size:12px;font-weight:500;letter-spacing:.05em"),
    "nav row 2 spec only; subtitle distinct 12px/500/tracked vs title");
  assert(css.includes(":focus{outline:none}") &&
    css.includes(".segCtl :focus-visible,.numCtl input:focus-visible{outline:none;box-shadow:inset") &&
    css.includes(".segCtl>select:focus-visible,.segCtl>button:focus-visible,.segCtl>input:focus-visible{outline:none;box-shadow:inset 0 0 0 2px var(--accent)}"),
    "focus subtle: mouse no ring, keyboard soft inset in zones; segmented children carry it on the element");
  assert(js.includes('url.searchParams.set("view", "readonly")') &&
    js.includes("copyReadOnlyLink") &&
    html.includes("Copy Read-Only Link"),
    "read-only link via ?view=readonly");
});

await test("bundle: descender gap B, set lock/cleanup, JSON array order", () => {
  const base = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  const extra = s => +renderSVG(s).match(/data-subtitle-extra="([\d.]+)"/)[1];
  const mk = (part, theme, titleFont) => {
    const s = structuredClone(base);
    s.part = part; s.subtitle = "32-bit RISC-V4C 20MHz / BLE 5.4";
    s.style.chartTheme = theme; s.style.spacing.subtitleGap = 12;
    if (titleFont) s.style.fonts.title = titleFont;
    return canonicalizeState(s);
  };
  // Datasheet Georgia old-style digits 5/9 descend: +0.22*100 allowance,
  // so gap 12 = 12 clear below the ink (was ~6 units of overlap).
  assert(Math.abs(extra(mk("CH592F", 1)) - (22 + 12 + 42 * .72)) < .2,
    "Datasheet CH592F descender allowance");
  assert(Math.abs(extra(mk("CH592F", 16)) - (22 + 12 + 42 * .72)) < .2,
    "Retro serif descender allowance");
  // Sans digits sit on the baseline; caps-only serif title unchanged.
  assert(Math.abs(extra(mk("CH592F", 0)) - (12 + 42 * .72)) < .2,
    "Signature Sans digits do not descend");
  assert(Math.abs(extra(mk("EXAMPLE", 1)) - (12 + 42 * .72)) < .2,
    "Datasheet caps-only title unchanged");
  // Slash descends in any font; user Serif/Georgia title counts;
  // a mono theme font overrides the user title font.
  assert(Math.abs(extra(mk("CH552/4T", 0)) - (22 + 12 + 42 * .72)) < .2,
    "slash descender allowance");
  assert(Math.abs(extra(mk("CH592F", 0, "Serif")) - (22 + 12 + 42 * .72)) < .2,
    "user Serif title descender allowance");
  assert(Math.abs(extra(mk("CH592F", 5, "Serif")) - (12 + 42 * .72)) < .2,
    "mono theme font overrides user Serif");

  // JSON array order is the sequence (format B, no order fields):
  // sets = legend priority, rows top-first, blocks outward,
  // pins by n (array order preserved, never sorted by the writer).
  const shuffled = fromJsonV1({
    format: "pinout-atlas", version: 1, part: "ORDER", pkg: "SOP-8",
    sets: [
      { name: "Zeta", bg: "#1565c0", fg: "#ffffff" },
      { name: "Alpha", bg: "#c62828", fg: "#ffffff" },
      { name: "Mid", bg: "#2e7d32", fg: "#ffffff" },
      { name: "Unused", bg: "#616161", fg: "#ffffff" }],
    pins: [
      { n: 2, rows: [[{ label: "B2", cat: "Alpha" }],
        [{ badge: "IO", cat: "Zeta" }, { badge: "A", cat: "Mid" },
         { label: "B1", cat: "Zeta" }]] },
      { n: 1, rows: [[{ label: "A1", cat: "Mid" }]] },
      ...[8, 7, 6, 5, 4, 3].map(n => ({ n, rows: [[]] }))],
  });
  const text1 = jsonV1Text(shuffled);
  assert.equal(jsonV1Text(parseJsonV1(text1)), text1,
    "shuffled sets/pins/rows/blocks round-trip byte-identical");
  const back = parseJsonV1(text1);
  assert.deepEqual(back.sets.map(s => s.name),
    ["Zeta", "Alpha", "Mid", "Unused"], "sets order preserved");
  assert.deepEqual(back.pins.map(p => p.n), [2, 1, 8, 7, 6, 5, 4, 3],
    "pins array order preserved (n is identity)");
  assert.deepEqual(back.pins[0].rows.map(row =>
    row.map(b => b.badge || b.label)), [["B2"], ["IO", "A", "B1"]],
    "rows top-first, blocks outward, badges unsorted");
  const svg = renderSVG(back);
  assert(svg.indexOf(">Zeta<") < svg.indexOf(">Alpha<") &&
    svg.indexOf(">Alpha<") < svg.indexOf(">Mid<") &&
    !svg.includes(">Unused<"), "legend follows sets array order");

  // Set lock + broom cleanup statics (behaviour Playwright-verified).
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert(html.indexOf('id="cleanupSetsBtn"') > 0 &&
    html.indexOf('id="cleanupSetsBtn"') < html.indexOf('id="addSetBtn"') &&
    html.includes('id="cleanupSetsBadge"'),
    "broom cleanup circle left of Add Set, with count badge");
  assert(js.includes("function setUsage(name)") &&
    js.includes("function unusedSets()") &&
    js.includes("unused.filter(s => s !== state.sets[selectedSet])") &&
    js.includes("function openCleanupConfirm()") &&
    js.includes("cancel.focus(); // safe default") &&
    js.includes("lastSnapAt = 0; // cleanup is exactly one undo step"),
    "usage count, keep-one cleanup, confirm modal, one undo step");
  assert(js.includes("const LOCK_SVG") && js.includes('stroke="#fff"') &&
    !js.includes("🔒") && js.includes("locked: !!use.total") &&
    js.includes("del.disabled = !!use.total") &&
    js.includes('else if (was.zone === "lock")') &&
    js.includes('e.key === "Delete" && (canRemove || locked)'),
    "plain lock zone, popup Delete disabled, Delete key blocked");
  assert(!js.includes("cat = state.sets[0].name") &&
    !js.includes("move to the first remaining"),
    "no silent reassignment when a set is removed");
  assert(css.includes(".modalBack{") && css.includes(".hdrBadge{") &&
    css.includes(".blkInteract.locked .blkZone.del{cursor:default}"),
    "modal, badge and locked-zone styles");
});

await test("bundle: LQFP/TQFP, per-field Auto, SEO library layers", () => {
  const qfp = PACKAGES.filter(p => ["LQFP","TQFP"].includes(p.type));
  assert.equal(qfp.length, 19, "19 LQFP/TQFP entries");
  for (const p of qfp) {
    assert.equal(p.sides, 4, p.id + " 4-sided");
    assert.equal(parseFloat(p.span), parseFloat(p.body) + 2, p.id + " span body+2");
    const box = footprintBox(p, p.id);
    assert(box.stub > 6, p.id + " true lead stub, not QFN 6");
    assert(renderPackagePreview({ pkg:p.id, pins:[], sets:[] }).includes("<svg"), p.id + " preview");
  }
  assert.equal(footprintBox(pkgById("QFN-28"), "QFN-28").stub, 6, "QFN stub stays 6");
  const custom = canonicalizeState({ part:"X", pkg:"Custom",
    pkgCustom:{ pins:64, bodyW:10, bodyL:10, span:12, pitch:.5, lead:.22,
      type:"QFP", auto:["pitch","lead","bodyW","bodyL","span"] },
    pins:Array.from({length:64},(_,i)=>({n:i+1,rows:[[]]})), sets:[] });
  assert.deepEqual(custom.pkgCustom.auto, ["bodyW","bodyL","span","pitch","lead"]);
  assert.deepEqual(unpack(pack(custom)).pkgCustom, custom.pkgCustom, "QFP + auto mask round-trip");
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert(html.includes('id="prepareSubmission"') && html.includes('id="cpResetAuto"') &&
    js.includes("cpAutoValues") && js.includes("Auto would be") &&
    js.includes('fetch("catalogue.json")'), "per-field pills + submission + catalogue menu");
  const build = fs.readFileSync(new URL("../scripts/build-library.mjs", import.meta.url), "utf8");
  assert(build.includes("sitemap.xml") && build.includes("catalogue.json") &&
    build.includes("Pin Table"), "SEO static build");
  const pagesUrl = new URL("../.github/workflows/pages.yml", import.meta.url);
  if (fs.existsSync(pagesUrl)) { const pages = fs.readFileSync(pagesUrl, "utf8");
    assert(pages.includes("upload-pages-artifact") && pages.includes("deploy-pages"),
      "Pages Actions workflow"); }
  const lib = [];
  (function walk(d){ for (const e of fs.readdirSync(d,{withFileTypes:true}))
    e.isDirectory() ? walk(new URL(e.name+"/",d)) :
      e.name.endsWith(".json") && e.name !== "index.json" && lib.push(new URL(e.name,d)); })(new URL("../library/",import.meta.url));
  assert.equal(lib.length, 18, "18 curated library files");
  assert(build.includes("collectEntries") && build.includes('"library"') &&
    !build.includes('"examples"'), "build copies library only, entries carry category");
  assert(js.includes('fetch("library/index.json")') && !js.includes("examples/index.json"),
    "editor falls back to the committed library index");
  for (const u of lib) { const s = parseJsonV1(fs.readFileSync(u,"utf8"));
    assert(["Verified","Community"].includes(s.meta.layer), "layer");
    assert(["CC0-1.0","CC BY-SA 4.0 (photo)"].includes(s.meta.license), "CC0 data / CC photo"); }
});

await test("bundle: valign, rotate/DIP/QFN silk, QFP dims, asymmetric, image, header", async () => {
  // valign one rule fs*0.36: comment shrunk, badge, QFN pin, Remap BFS
  const ex = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  ex.pins[3].rows[0].find(b=>b.comment).comment = "1.7-3.6V";
  const svg = renderSVG(ex);
  assert(!svg.includes('y="') || !/1\.7-3\.6V/.test(svg) || svg.includes("1.7-3.6V"), "comment renders");
  const cFs = Math.min(36, Math.floor(136/(8*.62)));
  assert(svg.includes(`font-size="${cFs}"`), "comment fs shrinks with BFS cap");
  // DIP silk default 0, others 90; QFN marking = silkRot-45 in
  // the diamond frame. Rollout: at the square default (0°) the
  // marking sits upright (angle normalized mod 360); the classic
  // diamond step keeps the historic 45 — since the rotation fix
  // that pose is orient 1 = 45° (it was labelled 135° before the
  // CW anchor was unified).
  const dip = canonicalizeState({part:"X",pkg:"DIP-8",pins:[{n:1,rows:[[]]}]});
  assert.equal(dip.style.silkRot, 0, "DIP silk 0 default");
  const qfn = canonicalizeState(structuredClone(byPart("CH592F")));
  assert(renderSVG(qfn).includes("rotate(0 "), "QFN marking upright at the square default");
  const qfnD = canonicalizeState(structuredClone(byPart("CH592F")));
  qfnD.orient = 1;
  assert(renderSVG(qfnD).includes("rotate(45 "), "QFN marking 45 at the classic diamond step");
  // rotate button plain SVG button in index
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert(html.includes('<button type="button" id="silkRotate"') && !html.includes(">↻<"), "plain rotate button");
  // QFP side dims: square box, sideLead reserves
  for (const p of PACKAGES.filter(p=>["LQFP","TQFP"].includes(p.type))) {
    const box = footprintBox(p, p.id);
    assert(Math.abs(box.width-box.height)<0.01, p.id+" square footprint box");
    assert(Math.abs(box.left-box.right)<0.01 && Math.abs(box.left-box.top)<0.01, p.id+" equal reserves");
  }
  const qfnBox = footprintBox(pkgById("QFN-28"), "QFN-28");
  assert.equal(Math.round(qfnBox.left), 14, "QFN left reserve unchanged");
  // asymmetric: pin 3 middle row SOT-23-3 / SOT-89, tab SOT-223
  for (const id of ["SOT-23-3","SOT-89","SOT-223"]) {
    const p = pkgById(id);
    const st = canonicalizeState({part:id,pkg:id,marking:[id],
      pins:Array.from({length:p.pins},(_,i)=>({n:i+1,rows:[[{label:"P"+(i+1),cat:"GPIO"}]]}))});
    const out = renderSVG(st);
    const yOf = n => +out.match(new RegExp(`>${n}</text>`)) && null;
    assert(out.includes(">P"+p.pins+"</text>"), id+" renders");
    // unified side model: offset pin is a built-in gap (pkgGap),
    // and its lead Y sits exactly one pair pitch below pin 1's
    const mid = {"SOT-23-3":3,"SOT-89":2,"SOT-223":4}[id];
    assert(!("chartL" in p) && Array.isArray(p.sidePins), id+" sidePins model, no chartL/chartR");
    assert.equal(p.pkgGap[mid], 1, id+" middle pin built-in gap");
    const leadMap = Object.fromEntries(out.match(/data-lead-y="([^"]+)"/)[1]
      .split(",").map(e => e.split(":").map(Number)).map(([n,y]) => [n,y]));
    assert.equal(leadMap[mid] - leadMap[1], 84, id+" middle pin one pitch down");
  }
  // chart height = max side height exactly, no phantom row. Per
  // package (same package, so footprint/spec sizes cancel): adding
  // one genuine gap row on the last left pin adds exactly one pitch
  // (84) of height, and suppressing the right side's built-in gap
  // adds NOTHING (the left side still defines the 3-row height) —
  // the buggy hLast made the suppressed render one row SHORTER
  // than the base render on SC-70-5/SOT-23-5/SOT-223/SOT-89.
  { // band rows from the drawn body rect: height = rows*84 - 16
    const bandRows = out => { const r = [...out.matchAll(
        /<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)"/g)]
        .map(m => m.slice(1).map(Number))
        .find(r => r[2] < 400 && r[3] >= 100 && (r[3] + 16) % 84 === 0);
      return (r[3] + 16) / 84; };
    for (const id of ["SOT-23-3","SOT-89","SOT-223","SOT-23-5","SC-70-5"]) {
      const p = pkgById(id);
      const mk = pins => canonicalizeState({part:"X",pkg:id,marking:["X"],pins});
      const basePins = () => Array.from({length:p.pins},(_,i)=>
        ({n:i+1,rows:[[{label:"P"+(i+1),cat:"GPIO"}]]}));
      const base = renderSVG(mk(basePins()));
      const lm = Object.fromEntries(base.match(/data-lead-y="([^"]+)"/)[1]
        .split(",").map(e => e.split(":").map(Number)).map(([n,y]) => [n,y]));
      if (id === "SC-70-5" || id === "SOT-23-5") {
        assert.equal(lm[5] - lm[1], 0, id+" pin 5 level with pin 1");
        assert.equal(lm[4] - lm[1], 168, id+" pin 4 two pitches down");
        assert.equal(lm[3] - lm[1], 168, id+" pin 4 aligns with pin 3");
      }
      assert.equal(bandRows(base), 3, id+" base chart is exactly 3 rows");
      const leftLast = p.sidePins[0][p.sidePins[0].length - 1];
      const tallerPins = basePins();
      tallerPins[leftLast - 1].gap = { rows: 1, mm: 0 };
      assert.equal(bandRows(renderSVG(mk(tallerPins))), 4,
        id+" one genuine extra gap row = 4 rows");
      const rightMid = Object.keys(p.pkgGap).map(Number)
        .find(n => p.sidePins[1].includes(n));
      const suppPins = basePins();
      suppPins[rightMid - 1].gapSet = { rows: 0, mm: 0 };
      assert.equal(bandRows(renderSVG(mk(suppPins))), 3,
        id+" suppressing right built-in gap: still 3 rows (no phantom row)");
    }
  }
  // image overlay/replace + header examples
  const lm = byPart("LM358");
  assert.equal(lm.image.mode, "overlay"); assert(lm.image.data.startsWith("data:image/svg+xml"));
  assert(!/script|metadata|c2pa/i.test(decodeURIComponent(lm.image.data)), "LM358 svg sanitized");
  assert(renderSVG(lm).includes('data-ic-image="overlay"'), "overlay renders");
  const ard = byPart("Arduino Uno");
  assert.equal(ard.image.mode, "replace");
  assert(!("anchors" in ard.image) && !("showNumbers" in ard.image) && !("leaders" in ard.image),
    "arduino: vestigial image fields not carried (audit #12)");
  assert(!renderSVG(ard).includes("data-anchor"), "no anchor dots in chart");
  { // Image-type pin numbers are QFP-style: circled numbers at the
    // band edge with leader lines to the area edge (2026-12-23) —
    // one circle + one leader per pin, no plain-text stub numbers.
    const ardSvg = renderSVG(ard);
    assert.equal((ardSvg.match(/<circle cx="[\d.-]+" cy="[\d.-]+" r="24"/g) || []).length, 32,
      "arduino: 32 circled pin numbers (QFP style)");
    assert.equal((ardSvg.match(/<polyline points="[^"]*" fill="none" stroke="[^"]*" stroke-width="2.5"\/>/g) || []).length, 32,
      "arduino: 32 leader lines to the area edge");
  }
  assert.deepEqual(ard.pkgCustom.sidePins4, { top: [],
    left: Array.from({length:14},(_,i)=>i+1),
    right: Array.from({length:18},(_,i)=>i+15), bottom: [] },
    "arduino sides 14/18 via the unified sidePins4 (migrated from sidePins)");
  assert(!("sidePins" in ard.pkgCustom), "arduino: legacy sidePins gone after migration");
  assert(ard.image.data.startsWith("data:image/webp"), "arduino user photo webp");
  { // solved alignment: socket rows (lead Ys) — left starts one gap
    // block down, right group 2 starts at pin 25's gap
    const lm2 = Object.fromEntries(renderSVG(ard).match(/data-lead-y="([^"]+)"/)[1]
      .split(",").map(e => e.split(":").map(Number)).map(([n,y]) => [n,y]));
    assert(Math.abs(lm2[1] - lm2[15] - 303.4) <= 1, "arduino left top gap (13 rows + 0.72mm) vs right (10 rows - 0.83mm)");
    assert(Math.abs(lm2[9] - lm2[8] - 169.8) <= 1, "arduino power->analog gap");
    assert(Math.abs(lm2[25] - lm2[24] - 136.5) <= 1, "arduino D8->D7 gap");
  }
  const pi = byPart("Raspberry Pi GPIO Pinout");
  assert.equal(pi.pkgCustom.header.kind, "header");
  assert.equal(pi.pkgCustom.pins, 40);
  const piSvg = renderSVG(pi);
  assert(piSvg.includes(">GPIO02</text>") && piSvg.includes(">SDA1</text>"), "pi functions");
  // header 1xN + sequential + codec round-trip
  const h1 = canonicalizeState(structuredClone(pi));
  h1.pkgCustom.header = {rows:1,positions:8,pitch:2,numbering:"sequential",kind:"header"};
  h1.pins = h1.pins.slice(0,8);
  const h1c = canonicalizeState(h1);
  assert.equal(h1c.pkgCustom.pins, 8); assert.equal(h1c.pkgCustom.header.head, 0.5);
  assert(renderSVG(h1c).includes(">3V3</text>"), "1xN renders");
  const back = await decodeState(await encodeState(pi));
  assert.deepEqual(back.pkgCustom.header, pi.pkgCustom.header, "header codec");
  // image bytes never in link; without bytes the chart shows no
  // image at all (the "Image missing" placeholder was removed)
  const ardBack = await decodeState(await encodeState(ard));
  assert.equal(ardBack.image.data, "");
  assert(!renderSVG(ardBack).includes("<image") &&
    !renderSVG(ardBack).includes("Image missing"), "no bytes -> no image, no placeholder");
  // unsanitized svg rejected
  assert.throws(() => canonicalizeState({...structuredClone(lm),
    image:{mode:"overlay",data:"data:image/svg+xml,"+encodeURIComponent("<svg><script>x</script></svg>")}}),
    /sanitized/, "script svg rejected");
});

await test("item D: LM358 example adopts Mingjie's Custom/Stretch-Y tuning, wires land on rows", () => {
  const lm = byPart("LM358");
  // His tuned file (2026-12-23): Custom fit, scale 1, Stretch Y 0.84,
  // ptX 0 — with ONE audit nudge: ptY -7 -> -4 (below). The share-link
  // raster copy (image.link, a base64 PNG) is stripped: shipped
  // library parts carry link null, the SVG in image.data is the artwork.
  assert.equal(lm.image.fit, "custom");
  assert.equal(lm.image.scale, 1); assert.equal(lm.image.scaleY, 0.84);
  assert.equal(lm.image.ptX, 0); assert.equal(lm.image.ptY, -4);
  assert(!lm.image.link, "no share-link raster copy in a shipped example");
  assert.equal(lm.image.marking, "hidden");
  // Geometry audit: the SVG's six wire endpoints (viewBox 202 192
  // 149 121) must land on their pin rows. Left x=205 wires -> pins
  // 1/2/3, right x=348 wires -> pins 7/6/5. At ptY -7 every endpoint
  // sat +1.9..+4.8 chart units BELOW its row centre (systematic, all
  // six); the least-squares ptY at scaleY 0.84 is -3.9, so ptY -4
  // leaves residuals within +/-1.8 (row pitch is 84).
  const svg = renderSVG(lm);
  const tag = svg.match(/<image data-ic-image="overlay"[^>]*>/)[0];
  const at = Object.fromEntries([...tag.matchAll(/ (x|y|width|height)="([\d.-]+)"/g)]
    .map(m => [m[1], +m[2]]));
  const leads = Object.fromEntries(svg.match(/data-lead-y="([^"]+)"/)[1]
    .split(",").map(e => e.split(":").map(Number)).map(([n, y]) => [n, y]));
  const ends = [[205, 194, 1], [205, 231.5, 2], [205, 269, 3],
                [348, 232.5, 7], [348, 269.5, 6], [348, 307.5, 5]];
  for (const [sx, sy, pin] of ends) {
    const cy = at.y + (sy - 192) / 121 * at.height;
    assert(Math.abs(cy - leads[pin]) <= 2,
      `LM358 wire for pin ${pin} lands on its row (residual ${+(cy - leads[pin]).toFixed(2)})`);
  }
});

await test("bundle: always all sets, popup chips, multi-select, sticky, outside commit", () => {
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
    js.includes('localStorage.getItem("libGroupBy")') && js.includes("Multi-vendor"),
    "Library panel: collapsible two-view tree, persisted grouping, Multi-vendor rule");
  assert(js.includes("External URLs always open in a new tab") &&
    js.includes('a.target = "_blank"'), "external URLs new tab");
});

await test("bundle: pin gaps, custom numbers, precise image, link copy, popup fixes", async () => {
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  // canonical: gap/num survive, num == n dropped, zero gap dropped.
  // The gap input above is LEGACY pt: canonicalize converts it to
  // mm at the part's pitch scale (SOP-8 pitch 1.27, pair pitch 84).
  assert.deepEqual(base.pins[1].gap, { rows: 1, mm: 10 / (84 / 1.27) });
  assert.equal(base.pins[1].num, "A5");
  assert.equal(base.pins[3].num, "", "empty num = unnumbered, kept");
  assert.equal(base.image.ptX, 5); assert.equal(base.image.ptY, -12);
  assert.equal(base.image.link, null);
  assert(!("anchors" in base.image) && !("showNumbers" in base.image) && !("leaders" in base.image),
    "vestigial image fields in the input are dropped by canonicalize (audit #12)");
  assert.throws(() => canonicalizeState({ ...base, pins: base.pins.map((p, i) =>
    i === 0 ? { ...p, num: "TOOLONG" } : p) }), /num.*at most 3/);
  assert.throws(() => canonicalizeState({ ...base, pins: base.pins.map((p, i) =>
    i === 0 ? { ...p, gap: { rows: -1 } } : p) }), /gap\.rows/);
  // JSON round-trip keeps gap (mm)/num/link
  const withLink = { ...base, image: { ...base.image, link: "data:image/webp;base64,BBBB" } };
  const back = parseJsonV1(jsonV1Text(withLink));
  assert.deepEqual(back.pins[1].gap, { rows: 1, mm: 10 / (84 / 1.27) });
  assert.equal(back.pins[1].num, "A5");
  assert.equal(back.image.link, "data:image/webp;base64,BBBB");
  assert.equal(back.image.data, base.image.data, "link copy never replaces full image in JSON");
  // codec round-trip: slot 20 carries the gap in mm, slot 14 the
  // num, slot 15 the image pt offsets + link copy as data
  const dec = await decodeState(await encodeState(withLink));
  assert.deepEqual(dec.pins[1].gap, { rows: 1, mm: 10 / (84 / 1.27) });
  assert.equal(dec.pins[1].num, "A5");
  assert.equal(dec.image.ptX, 5); assert.equal(dec.image.ptY, -12);
  assert.equal(dec.image.data, "data:image/webp;base64,BBBB", "link copy restores the image");
  const decNoLink = await decodeState(await encodeState(base));
  assert.equal(decNoLink.image.data, "", "no copy in link -> no image data");
  assert.equal(decNoLink.image.ptY, -12, "pt offsets travel without a copy");
  // render: gap shifts pin 2's lead down by rows x pair pitch +
  // mm x k (k = pair pitch / pitch mm — the same 10 pt as before,
  // expressed in mm at the SOP-8 pitch)
  const leadOf = svg => Object.fromEntries(
    (svg.match(/data-lead-y="([^"]*)"/)?.[1] || "").split(",")
      .filter(Boolean).map(s => s.split(":").map(Number)).map(([n, y]) => [n, y]));
  const noGap = canonicalizeState({ ...base, image: null,
    pins: base.pins.map(p => ({ n: p.n, rows: p.rows })) });
  const y0 = leadOf(renderSVG(noGap)), y1 = leadOf(renderSVG({ ...noGap, image: null,
    pins: noGap.pins.map(p => p.n === 2 ? { ...p, gap: { rows: 1, mm: 10 / (84 / 1.27) } } : p) }));
  const pairPitch = (68 + 16); // LINE_H + 16 at default block height
  assert.equal(y1[2] - y0[2], pairPitch + 10, "gap = 1 row + 10 pt worth of mm on its pin");
  assert.equal(y1[3] - y0[3], pairPitch + 10, "gap is cumulative down the side");
  assert.equal(y1[1] - y0[1], 0, "pins above the gap unmoved");
  // render: custom numbers in stubs, font shrinks, empty = blank
  const svgNum = renderSVG(base);
  assert(svgNum.includes(">A5</text>"), "custom num A5 rendered");
  assert(!svgNum.includes(">4</text>"), "unnumbered pin 4 shows no digit");
  // render: pt offsets move the drawn image exactly
  const imgXY = svg => { const m = svg.match(/<image[^>]*? x="([\d.-]+)" y="([\d.-]+)"/); return [+m[1], +m[2]]; };
  const [ax, ay] = imgXY(renderSVG(base));
  const [bx, by] = imgXY(renderSVG({ ...base, image: { ...base.image, ptX: 0, ptY: 0 } }));
  assert.equal(ax - bx, 5);
  // Move uses MATH coordinates (2026-12-23): ptY -12 = 12 pt DOWN
  // on paper, so the SVG y grows by 12 (render converts y-up).
  assert.equal(ay - by, 12, "ptY is math (+Y up): -12 moves the image down 12");
  // statics: editor + popup fixes
  assert(js.includes("pinNumInput") && js.includes("Duplicate pin number(s)"),
    "custom number input + duplicate flag");
  assert(js.includes("gapCard") && !js.includes("gapHover") && js.includes("pinSideHdr")
    && js.includes("pinGroups()") && js.includes("commitRowDrag"), "gap rows + grouped pins editor; hover Gap action removed (popup type instead)");
  assert(css.includes("height:24px;line-height:1;padding:0 8px;display:flex;align-items:center"),
    "side group headers: one fixed 24px flex box — Left/Right exactly the same height");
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
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  assert(js.includes('item.className = "popSetItem"') &&
    js.includes("Plain dropdown shell") &&
    !js.includes("setBtn.style.background"),
    "set dropdown is a plain shell; menu items are the real set blocks");
  assert(js.includes('samples.function.textContent = txt || "FUNC"') &&
    js.includes('samples.badge.textContent = (txt || "IO").slice(0, 2).toUpperCase()') &&
    js.includes("2px dashed ${s.bg}"),
    "samples are a live demo of text + set (+ remap outline)");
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

await test("bundle: gap is a type in the block popup (row 2, inserts on click)", () => {
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // two type rows (prototype block-popup-2row v3): row 1 content
  // types, row 2 no-content types with Gap last; the hidden-gem
  // Tab cycle follows the rows and only ever selects
  assert(js.includes('const ROW1 = ["badge", "function", "comment", "newline"]') &&
    js.includes('const ROW2 = ["badgeSpacer", "spacer", "gap"]'),
    "type rows: row 1 badge/function/comment/newline, row 2 badgeSpacer/spacer/gap");
  assert(js.includes('"badge", "function", "comment", "newline", "badgeSpacer", "spacer"') &&
    js.includes('if (nextPin) order.push("gap")'),
    "Tab cycle follows the rows (gap last, only when a following pin exists)");
  assert(css.includes(".popTypeRow{display:grid") &&
    css.includes("grid-template-columns:34px 88px 88px 30px"),
    "both rows share one column grid (sample + 4px highlight each side)");
  // row 2 click inserts at once and closes; row 1 selects for Done
  assert(js.includes("if (ROW2.includes(t)) { commit(false); return; }"),
    "row 2 click commits immediately (insert + close)");
  // gap target = following pin in the side group (existing model)
  assert(js.includes("grp.pins[grp.pins.indexOf(pin) + 1]"),
    "gap lands on the following pin in its group");
  assert(js.includes('if (type === "gap") {') &&
    js.includes("setGapSeq(nextPin, [{ rows, mm }])") &&
    js.includes('if (type === "gap") return false'),
    "commit writes the gap total as the main entry; outside click never commits a gap");
  // settings row reuses the gap row's controls; sample is the
  // dashed ↕ block at full function-block size (no row miniature)
  assert(js.includes("popGapRow") && js.includes('gap:["↕","tGap"]') &&
    !js.includes("gapMini"),
    "popup gap settings row + dashed ↕ gap sample, miniature gone");
  assert(css.includes(".popSample.tGap{width:80px;height:22px") &&
    css.includes(".gapSeg{grid-template-columns:minmax(0,1fr) 22px minmax(0,1.2fr)"),
    "gap sample 80x22 dashed block; popup + list share the one combined gap cluster (Design 2 supersedes the 44px loose fields)");
  // one entry point: the hover Gap action is gone from source + CSS
  assert(!js.includes("gapHover") && !css.includes(".gapHover"),
    "hover Gap action removed from app.js and style.css");
  // popup width lives in ONE rule (the base shell), fitted to the
  // 7-type row (measured in Playwright)
  assert(css.includes("z-index:50;width:330px") &&
    !css.includes(".blockPopup{width:430px") && !css.includes(".blockPopup{width:320px"),
    "block popup width fits all 7 types, single width rule in the base shell");
});

await test("bundle: unified popups — one shell, labels everywhere, one selection", () => {
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const rend = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  const data = fs.readFileSync(new URL("../js/data.js", import.meta.url), "utf8");
  // (A) Image is a package branch whose only variant is Custom
  // (taxonomy layer 2026-12-23: engineType() reports "Image" for
  // the branch; the shape/seed maps translate it to the IMG shape;
  // the IMG family entry itself lives in data.js since audit #11)
  assert(js.includes('["Image", "image"]') && js.includes('pkgBranch === "image"') &&
    js.includes('engineType()') && js.includes('Image:"IMG"') &&
    data.includes("IMG:{bodyW:50,bodyL:70,span:50"), "Image type plumbing (branch, variants, maps, auto family)");
  assert(rend.includes('const isImg = state.pkg === "Custom" && state.pkgCustom?.type === "IMG"') &&
    rend.includes("const imgK = isImg ? (LINE_H + 16) / Math.max(state.pkgCustom.pitch") &&
    rend.includes("let pkgW = isImg ? (imgOdd ? state.pkgCustom.bodyL : state.pkgCustom.bodyW) * imgK") &&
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
  assert.equal(ard.style.pkgColor, "Transparent", "arduino body transparent (photo is the body)");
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
    for (const [n, f] of Object.entries(fy))
      assert(Math.abs(ey + f * eh - leadYs[n]) <= 5,
        `arduino pin ${n} socket Y within 5 units of its lead Y`);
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
  // (B) gap totals: gapSet overrides, zero suppresses a built-in.
  // Totals are in stored units {rows, mm} (gapMM); effGap converts
  // to chart pt at a given k (pt per mm).
  const sot = pkgById("SOT-23-3");
  assert.deepEqual(gapMM(sot, { n: 3 }), { rows: 1, mm: 0 }, "built-in surfaces as total");
  assert.deepEqual(gapMM(sot, { n: 3, gapSet: { rows: 0, mm: 0 } }), { rows: 0, mm: 0 },
    "gapSet 0/0 suppresses the built-in gap");
  assert.deepEqual(gapMM(sot, { n: 2, gapSet: { rows: 2, mm: 7 } }), { rows: 2, mm: 7 },
    "gapSet replaces built-in + user for that pin");
  assert.deepEqual(gapMM(sot, { n: 3, gap: { rows: 1, mm: 5 } }), { rows: 2, mm: 5 },
    "addition model still applies without an override");
  assert.deepEqual(effGap(sot, { n: 2, gapSet: { rows: 2, mm: 7 } }, 84 / 0.95),
    { rows: 2, pt: 7 * (84 / 0.95) }, "effGap converts mm to pt at k = pair pitch / pitch");
  // gapSet survives JSON (kept at 0/0) + codec slot 20
  const gs = canonicalizeState({ part: "Q", pkg: "SOT-23-3",
    pins: [{ n: 1, rows: [[]] }, { n: 2, rows: [[]] },
           { n: 3, rows: [[]], gapSet: { rows: 0, pt: 0 } }], sets: [] });
  assert.deepEqual(gs.pins[2].gapSet, { rows: 0, mm: 0 }, "gapSet 0/0 kept by canonicalize (legacy pt input)");
  assert.deepEqual(unpack(pack(gs)).pins[2].gapSet, { rows: 0, mm: 0 },
    "gapSet codec round-trip (slot 20)");
  const gs2 = canonicalizeState({ part: "Q", pkg: "SOT-23-3",
    pins: [{ n: 1, rows: [[]] }, { n: 2, rows: [[]], gapSet: { rows: 3, pt: -12 } },
           { n: 3, rows: [[]] }], sets: [] });
  assert.deepEqual(unpack(pack(gs2)).pins[1].gapSet, { rows: 3, mm: -12 / (84 / 0.95) },
    "gapSet values codec round-trip (legacy pt migrated at the SOT pitch)");
  // deleting SOT-23-3's right built-in gap moves pin 3 to the top row
  const sotState = blankPart("SOT-23-3");
  const leadY = s => Object.fromEntries(renderSVG(s).match(/data-lead-y="([^"]+)"/)[1]
    .split(",").map(e => e.split(":").map(Number)).map(([n, y]) => [n, y]));
  const before = leadY(sotState);
  sotState.pins.find(p => p.n === 3).gapSet = { rows: 0, mm: 0 };
  const after = leadY(sotState);
  assert(after[3] < before[3] && after[3] === after[1],
    "pin 3 joins the top row once its built-in gap is overridden to 0");
  // editor presents totals everywhere (rows, drag, popup); since
  // the 2026-12-23 duplicate simplification the rows are per-entry
  // sequence cards (gapSeqOf/setGapSeq) whose sum is the total
  assert(js.includes("const gapTotalOf") && js.includes("const gapSeqOf") &&
    js.includes("gapRowEl(item.gap, item.key, item.idx, item.val)") &&
    js.includes("seq.splice(idx, 1)"),
    "Pins editor gap rows show + write effective totals (per-entry cards)");
  // greyed beyond-count rows carry the inert grip too (Pin 0 rule),
  // on pin rows and gap rows alike — identical column geometry
  assert(js.includes("is beyond the package pin count") &&
    js.includes("cannot be dragged here"),
    "beyond-count rows render the greyed inert grip");
});

await test("bundle: Image Overlay is its own section (out of Package)", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  // Exact repro (Mingjie): Custom Header -> DIP left the header options
  // on screen. The pkg change handler must re-sync the header section on
  // EVERY branch, not just the header one.
  assert(js.includes('syncCustomPkg(); syncHeaderCfg(); syncEpControls(); buildPins(); render();\n});'),
    "pkg change handler syncs headerCfg on the non-header branch too");
  // syncCustomPkg must convert a stale pkgCustom shape before computing
  // isHdr: a leftover type "HDR" hid the standard grouped fields forever
  const sync = js.slice(js.indexOf("function syncCustomPkg()"),
    js.indexOf("function syncCustomPkg()") + 2600);
  assert(sync.indexOf("state.pkgCustom.type !== shape") > -1 &&
    sync.indexOf("state.pkgCustom.type !== shape") < sync.indexOf("const isHdr"),
    "shape conversion runs before the isHdr decision in syncCustomPkg");
  // headerCfg visibility itself stays gated on Custom + HDR + header
  // data (plus the USB placeholder override: USB hides the groups)
  assert(js.includes('syncCtl($("headerCfg"), { hidden: usbActive() ||') &&
    js.includes('!(state.pkg === "Custom" && state.pkgCustom?.type === "HDR" && h) });'),
    "headerCfg gated on Custom/HDR only");
  // Image custom uses the standard grouped fields (not header fields):
  // syncCustomPkg hides customPkg only for HDR, and IMG has a CP_FAMILY
  // entry (the literal lives in data.js since audit #11 derived the
  // rest of CP_FAMILY there from the catalogue).
  const data = fs.readFileSync(new URL("../js/data.js", import.meta.url), "utf8");
  assert(data.includes("IMG:{bodyW:50,bodyL:70,span:50,margin:2.5,pitch:2.54,lead:0.64}"),
    "IMG has standard custom-package fields (Length/Width in mm, Lead/Span greyed)");
});

await test("bundle: simplified header config (squeezed row, one Pins group, derived dims)", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
    js.includes('syncCtl(mk, { disabled: hdrFamily, on: hdrFamily, cls: "off" })') &&
    css.includes(".colorZone.off{"),
    "marking greyed + silkscreen disabled for headers");
  // Pin 1 marker always on: a stored pin1:false upgrades in canon.
  const pi = canonicalizeState(structuredClone(byPart("Raspberry Pi GPIO Pinout")));
  pi.pkgCustom.header.pin1 = false;
  assert.equal(canonicalizeState(pi).pkgCustom.header.pin1, true,
    "pin1 forced true (marker always shown)");
  // Old header keys still canonicalize (preset dims fill, pins derive).
  const h = canonicalizeState(structuredClone(byPart("Raspberry Pi GPIO Pinout")));
  assert.equal(h.pkgCustom.pins, 40);
  assert.equal(h.pkgCustom.header.rows, 2);
  assert.equal(h.pkgCustom.header.positions, 20);
  // Pre-existing crash fixed with this bundle: pinGroups passed the
  // 1-row header's null left-column slots through as pins and
  // buildPins died on pin.n — the [1|2] switch needs the null guard.
  assert(js.includes("const once = pins => pins.filter(p => p && !seen.has(p) && seen.add(p));"),
    "pinGroups filters null side slots (1-row header left column)");
});

await test("bundle: package taxonomy — unified row, type/family layers, DFN family", () => {
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // DFN split (2026-12-23): DFN/WSON presets form their own family;
  // the family list is exactly the ten preset types.
  for (const id of ["DFN-6", "DFN-8", "DFN-10", "WSON-8"])
    assert.equal(pkgById(id).type, "DFN", id + " reclassified DFN");
  assert.deepEqual([...new Set(PACKAGES.map(p => p.type))].sort(),
    ["DFN", "DIP", "LQFP", "MSOP", "QFN", "SOIC", "SOT", "SSOP", "TQFP", "TSSOP"],
    "ten package families");
  assert.deepEqual(PACKAGES.filter(p => p.type === "DFN").map(p => p.id),
    ["DFN-6", "DFN-8", "DFN-10", "WSON-8"], "DFN family membership");
  // The split is a family label only: DFN/WSON geometry (2-sided,
  // inherent EP) is untouched, and a custom seeded from a DFN keeps
  // the QFN shape it always took (CUSTOM_PKG_TYPES has no DFN).
  assert.equal(pkgById("DFN-8").sides, 2, "DFN stays 2-sided");
  assert.equal(pkgById("DFN-8").ep, "inherent", "DFN EP stays inherent");
  assert.equal((js.match(/DFN:"QFN"/g) || []).length, 2,
    "shape + seed maps preserve DFN -> QFN custom shape");
  // Taxonomy layer: three branches over the untouched engine, all
  // engine reads through engineType(); classification on load.
  assert(js.includes("const engineType = ()") &&
    js.includes('pkgBranch === "image" ? "Image"') &&
    js.includes('pkgBranch === "connector" ? "Header" : pkgFamily') &&
    js.includes('if (state.pkg === "Custom" && state.pkgCustom?.type === "IMG") pkgBranch = "image"') &&
    js.includes('connKind = state.pkgCustom.header?.kind === "socket" ? "socket" : "header"'),
    "branch classification on load + engineType translator");
  // Middle select: Families for ICs (filtered Package list), Kinds
  // for Connector (USB placeholder is row-only and disabled).
  assert(js.includes("function fillMidSel()") &&
    js.includes('new Option("Pin Header", "header")') &&
    js.includes('new Option("Pin Socket", "socket")') &&
    js.includes('new Option("USB", "usb")') &&
    js.includes('lab.textContent = "Family"') && js.includes('lab.textContent = "Kind"'),
    "middle select carries Family (ICs) / Kind (Connector)");
  assert(js.includes("PACKAGES.filter(p => p.type === pkgFamily)"),
    "Package list filtered to the chosen family");
  assert(js.includes('new Option("Not designed yet", "")') &&
    js.includes("sel.disabled = true"),
    "USB package slot is a disabled placeholder");
  // One labelled-row grammar: labels above each select, 48px row in
  // every branch (Playwright-verified), hdrTopLabels gone.
  assert(html.includes('class="customLabels pkgLabels" id="pkgLabels"') &&
    html.includes('id="pkgKindLabel"') && !html.includes("hdrTopLabels") &&
    css.includes(".pkgLabels{grid-template-columns:1fr 1fr 2fr}") &&
    css.includes("#pkgRow.midOff .pkgSeg{grid-template-columns:1fr 2fr}"),
    "unified labelled row, per-branch grid templates");
});

await test("bundle: gap row UI (+ sign, right-edge actions, duplicate), trailing gap, Shift+Enter, cross-side drag", () => {
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const rend = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  // (1) "+" between rows and mm — built once by the shared
  // gap-field builder as ONE combined cluster (Design 2) and
  // placed by all three sites; the list cards put the label in
  // the pin-number column first.
  assert(js.includes('plus.textContent = "+"') &&
    js.includes("parts: [lbl, seg]") &&
    js.includes("seg.append(r.wrap, plus, m.wrap)") &&
    js.includes("row.append(numCol, gapF.seg);"),
    "gap displays rows + mm as one combined cluster with a visible +");
  // (2) actions at the right edge: [duplicate] [x] in .rowTools language
  assert(js.includes('tools.className = "rowTools gapTools"') &&
    js.includes("tools.append(dup, rm)") &&
    css.includes(".gapCard .gapTools{margin-left:auto") &&
    css.includes(".gapCard .gapTools button{width:28px;height:28px"),
    "gap actions [duplicate][x] at right edge, pin-row action style");
  // (3) duplicate is an independent entry in the pin's OWN gap
  // sequence (2026-12-23 simplification supersedes the original
  // "lands on the following pin / trailing" behaviour asserted
  // here): never the next pin's total, never the trailing gap.
  assert(js.includes("Duplicate gap before pin") &&
    js.includes("seq.splice(idx + 1, 0, { rows: g.rows || 0, mm: g.mm || 0 })") &&
    js.includes("setGapSeq(pin, seq)") &&
    !js.includes("Duplicate trailing gap below itself"),
    "duplicate inserts an independent copy below itself in the same pin's sequence");
  // (4) Shift+Enter in both keyboard contexts + info text
  assert(js.includes("function addGapBelow(pinN)") &&
    js.includes('e.key === "Enter" && e.shiftKey') &&
    js.includes("Shift+Enter on a pin row adds a gap below it"),
    "Shift+Enter creates a gap below (trailing on the last row), documented in Pins info");
  // (5) cross-side drag: pin cards adopt the drop group; gap cards stay
  assert(js.includes('if (drag.classList.contains("gapCard") && dragGrp !== cardGrp) return;') &&
    js.includes("for (const el of bundle) el.dataset.group = destGrp;") &&
    js.includes("function moveDragBundle(drag, bundle, destGrp, refEl)"),
    "pin rows drag across sides (group adoption, gap bundle included — Item B); gap cards stay in-side");
  // trailing gap model: render extends ONLY its own side's bottom
  const bandRows = out => { const r = [...out.matchAll(
      /<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)"/g)]
      .map(m => m.slice(1).map(Number))
      .find(r => r[2] < 400 && r[3] >= 100 && (r[3] + 16) % 84 === 0);
    return (r[3] + 16) / 84; };
  const sot = canonicalizeState({ part: "X", pkg: "SOT-23-3", marking: ["X"],
    pins: [1, 2, 3].map(n => ({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] })) });
  assert.equal(bandRows(renderSVG(sot)), 3, "SOT-23-3 base 3 rows");
  const trailR = structuredClone(sot); trailR.gapEnd = [null, { rows: 2, mm: 0 }];
  assert.equal(bandRows(renderSVG(trailR)), 4,
    "right trailing gap past the taller side = 4 rows");
  const trailL = structuredClone(sot); trailL.gapEnd = [{ rows: 1, mm: 0 }, null];
  assert.equal(bandRows(renderSVG(trailL)), 4, "left trailing gap = 4 rows");
  const trailR1 = structuredClone(sot); trailR1.gapEnd = [null, { rows: 1, mm: 0 }];
  assert.equal(bandRows(renderSVG(trailR1)), 3,
    "right trailing gap that only levels the sides = still 3 rows");
  const trailMm = structuredClone(sot);
  trailMm.gapEnd = [{ rows: 0, mm: 40 / (84 / 0.95) }, null]; // = 40 pt at the SOT pitch
  const H = out => +out.match(/<svg[^>]*height="([\d.]+)"/)[1];
  assert(H(renderSVG(trailMm)) > H(renderSVG(sot)),
    "mm-only trailing gap still extends the chart");
  assert(rend.includes('state.gapEnd?.[side === "L" ? 0 : 1]'), "renderer reads gapEnd per side");
  // gapEnd round-trips: JSON v1 + codec slot 20 (legacy pt input
  // migrates at the SOT-23-3 pitch scale)
  const withTrail = canonicalizeState({ ...structuredClone(sot),
    gapEnd: [null, { rows: 2, pt: -10 }] });
  assert.deepEqual(withTrail.gapEnd, [null, { rows: 2, mm: -10 / (84 / 0.95) }], "gapEnd canonical");
  assert.deepEqual(parseJsonV1(jsonV1Text(withTrail)).gapEnd,
    [null, { rows: 2, mm: -10 / (84 / 0.95) }], "gapEnd JSON round-trip");
  assert.deepEqual(unpack(pack(withTrail)).gapEnd,
    [null, { rows: 2, mm: -10 / (84 / 0.95) }], "gapEnd codec round-trip (slot 20)");
  const noTrail = canonicalizeState({ ...structuredClone(sot),
    gapEnd: [{ rows: 0, pt: 0 }, null] });
  assert.equal(noTrail.gapEnd, undefined, "all-zero gapEnd is omitted");
});

await test("bundle: gap duplicate simplification (independent gapList entries)", () => {
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  // model: entry 0 = main gap (gap/gapSet), extras = pin.gapList;
  // the chart sums the whole sequence via gapMM/effGap.
  const pkg = pkgById("SOT-23-3");
  assert.deepEqual(gapMM(pkg, { n: 1, gap: { rows: 1, mm: 5 },
    gapList: [{ rows: 1, mm: 5 }, { rows: 0, mm: -10 }] }),
    { rows: 2, mm: 0 }, "gapMM sums main + extras");
  assert.deepEqual(gapMM(pkg, { n: 3, gapSet: { rows: 2, mm: 0 },
    gapList: [{ rows: 2, mm: 0 }] }),
    { rows: 4, mm: 0 }, "extras add on top of a gapSet total too");
  // canonical JSON v1: gapList kept, zero entries dropped
  const st = canonicalizeState({ part: "X", pkg: "SOT-23-3", marking: ["X"],
    pins: [1, 2, 3].map(n => ({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]],
      ...(n === 2 ? { gap: { rows: 1, mm: 0 },
                      gapList: [{ rows: 1, mm: 0 }, { rows: 0, mm: 0 }] } : {}) })) });
  const p2 = st.pins.find(p => p.n === 2);
  assert.deepEqual(p2.gapList, [{ rows: 1, mm: 0 }],
    "gapList canonical, 0/0 entries dropped");
  assert.deepEqual(parseJsonV1(jsonV1Text(st)).pins.find(p => p.n === 2).gapList,
    [{ rows: 1, mm: 0 }], "gapList JSON round-trip");
  assert.deepEqual(unpack(pack(st)).pins.find(p => p.n === 2).gapList,
    [{ rows: 1, mm: 0 }], "gapList codec round-trip (slot 20)");
  // rendering: main {1,0} + extra {1,0} before pin 2 draws the
  // same total as a single {2,0} gap — chart sums the sequence.
  const bandRows = out => { const r = [...out.matchAll(
      /<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)"/g)]
      .map(m => m.slice(1).map(Number))
      .find(r => r[2] < 400 && r[3] >= 100 && (r[3] + 16) % 84 === 0);
    return (r[3] + 16) / 84; };
  const seqSt = canonicalizeState({ part: "X", pkg: "SOT-23-5", marking: ["X"],
    pins: [1, 2, 3, 4, 5].map(n => ({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]],
      ...(n === 2 ? { gapList: [{ rows: 1, mm: 0 }] } : {}) })) });
  assert.equal(bandRows(renderSVG(seqSt)), 4,
    "an extra gap entry extends the chart like a main gap row");
  // editor source guards: sequence helpers + per-entry cards, and
  // NO accumulation paths left (next-pin total / trailing extension)
  assert(js.includes("const gapSeqOf = pin =>") &&
    js.includes("const setGapSeq = (pin, seq) =>") &&
    js.includes("row.dataset.gapIdx = idx") &&
    js.includes("gapRowEl(item.gap, item.key, item.idx, item.val)"),
    "editor renders one card per sequence entry");
  assert(!js.includes("becomes (or extends) the trailing gap") &&
    !js.includes("Duplicate trailing gap"),
    "no duplicate path merges into the following pin or the trailing gap");
});

await test("bundle: gap offset pt -> mm — migration renders byte-identical", () => {
  // The SAME chart described once with legacy pt gaps and once
  // with mm gaps (mm = pt / k at the part's pitch, k = pair pitch
  // 84 / pitch mm) must render BYTE-IDENTICAL SVG after load —
  // for a catalogue 2-sided part (SOT), a DIP, a custom Image part
  // and a custom header (header pitch) alike. Covers all four gap
  // carriers (gap, gapSet, gapList, gapEnd).
  const K = pitch => 84 / pitch;
  const rowsOf = n => [[{ label: "P" + n, cat: "GPIO" }]];
  const build = (base, pitch, unit) => {
    const v = pt => unit === "mm" ? pt / K(pitch) : pt;
    const st = { ...base, pins: base.pins.map(p => ({ ...p })) };
    const p2 = st.pins.find(p => p.n === 2), p3 = st.pins.find(p => p.n === 3);
    p2.gap = { rows: 1, [unit]: v(17) };
    p2.gapList = [{ rows: 0, [unit]: v(5) }];
    p3.gapSet = { rows: 2, [unit]: v(-13) };
    st.gapEnd = [{ rows: 1, [unit]: v(21) }, null];
    return canonicalizeState(st);
  };
  const cases = [
    { base: { part: "MIG", pkg: "SOT-23-3",
        pins: [1, 2, 3].map(n => ({ n, rows: rowsOf(n) })) }, pitch: 0.95 },
    { base: { part: "MIG", pkg: "DIP-14",
        pins: Array.from({ length: 14 }, (_, i) => ({ n: i + 1, rows: rowsOf(i + 1) })) },
      pitch: 2.54 },
    { base: { part: "MIG", pkg: "Custom",
        pkgCustom: { pins: 4, bodyW: 53, bodyL: 68, span: 53, pitch: 2.54,
          lead: 0.64, type: "IMG", sidePins: [[1, 2], [3, 4]] },
        pins: [1, 2, 3, 4].map(n => ({ n, rows: rowsOf(n) })) }, pitch: 2.54 },
    { base: { part: "MIG", pkg: "Custom",
        pkgCustom: { pins: 8, bodyW: 5, bodyL: 20, span: 5, pitch: 2,
          lead: 0.5, type: "HDR",
          header: { rows: 2, positions: 4, pitch: 2, kind: "header",
            numbering: "odd-even" } },
        pins: Array.from({ length: 8 }, (_, i) => ({ n: i + 1, rows: rowsOf(i + 1) })) },
      pitch: 2 },
  ];
  for (const { base, pitch } of cases) {
    const fromPt = build(base, pitch, "pt");
    const fromMm = build(base, pitch, "mm");
    assert.equal(renderSVG(fromPt), renderSVG(fromMm),
      `${base.pkgCustom?.type || base.pkg}: legacy pt file renders byte-identical after mm migration`);
    // round-trip stability: canonical mm re-saved and re-opened
    // renders the same again (no drift)
    assert.equal(renderSVG(parseJsonV1(jsonV1Text(fromMm))), renderSVG(fromMm),
      `${base.pkgCustom?.type || base.pkg}: mm round-trip is stable`);
    assert.equal(renderSVG(unpack(pack(fromMm))), renderSVG(fromMm),
      `${base.pkgCustom?.type || base.pkg}: mm codec round-trip is stable`);
  }
  // Old share link: pt payloads in slots 14/17/18/19, no slot 20 —
  // unpack + canonicalize must land on the same chart as the mm
  // state (SOT-23-3 case above).
  const { base, pitch } = cases[0];
  const fromMm = build(base, pitch, "mm");
  const bare = canonicalizeState({ ...base,
    pins: base.pins.map(p => ({ n: p.n, rows: p.rows })) });
  const tuple = pack(bare);
  const pad = n => { while (tuple.length < n)
    tuple.push(tuple.length === 12 ? "" : 0); };
  pad(14); tuple.push([[1, 1, 17, 0]]);   // pin 2 gap {1 row, 17 pt}
  pad(17); tuple.push([[2, 2, -13]]);     // pin 3 gapSet {2, -13 pt}
  pad(18); tuple.push([[1, 21], [0, 0]]); // gapEnd left {1, 21 pt}
  pad(19); tuple.push([[1, [[0, 5]]]]);   // pin 2 gapList [{0, 5 pt}]
  assert.equal(renderSVG(unpack(tuple)), renderSVG(fromMm),
    "old pt share link renders byte-identical after mm migration");
});

await test("bundle: gaps on headers — header columns use the unified side/gap path", () => {
  // 2026-12-23 (user): "Gap should work on every package, including
  // headers" + "the render to the pin row and gap should be always
  // consistent for any type of package". Header columns are sides of
  // the one side model (chartSides/headerColumns): the renderer must
  // NOT exclude headers from the side geometry, and the body cells
  // must sit at the pins' per-side lead Ys, not a rigid grid.
  // (Item C, 2026-12-23: the old gapMode opt-out is gone entirely —
  // ONE per-side stack feeds every family, quad included.)
  const rjs = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  assert(!rjs.includes("gapMode") && rjs.includes("ONE side geometry for EVERY package family"),
    "one unified per-side geometry, no gapMode opt-out for any family");
  const leadMap = svg => Object.fromEntries(
    (svg.match(/data-lead-y="([^"]*)"/)[1]).split(",").map(s => s.split(":").map(Number)));
  const expectShift = (state, pinN, gap, label) => {
    const before = leadMap(renderSVG(state));
    const s2 = structuredClone(state);
    s2.pins.find(p => p.n === pinN).gap = gap;
    const after = leadMap(renderSVG(s2));
    const sides = chartSides({ header: s2.pkgCustom?.header || null },
      s2.pins.filter(p => p.n !== 0), s2.sideOrder);
    const affected = new Set();
    for (const arr of [sides.left, sides.right]) {
      const i = arr.findIndex(p => p && p.n === pinN);
      if (i >= 0) arr.slice(i).forEach(p => p && affected.add(p.n));
    }
    // gaps are mm now: every part in this test has pitch 2.54, so
    // the shift is rows x pair pitch + mm x (84 / 2.54); lead Ys
    // are rounded integers, so the expectation is rounded too
    const shift = Math.round(gap.rows * 84 + (gap.mm || 0) * (84 / 2.54));
    for (const [n, y] of Object.entries(before))
      assert.equal(after[n] - y, affected.has(+n) ? shift : 0,
        `${label}: pin ${n} shifts by its side's gap only`);
  };
  const pi = () => canonicalizeState(structuredClone(byPart("Raspberry Pi GPIO Pinout")));
  expectShift(pi(), 9, { rows: 1, mm: 17 / (84 / 2.54) }, "HDR-2x20 odd-even, left column gap");
  expectShift(pi(), 20, { rows: 1, mm: 17 / (84 / 2.54) }, "HDR-2x20 odd-even, right column gap");
  expectShift(pi(), 5, { rows: 3, mm: 21 / (84 / 2.54) }, "HDR-2x20, 3 rows + larger gap");
  // identical spacing math as a DIP part carrying the same gap
  expectShift(canonicalizeState(structuredClone(byPart("74HC00"))),
    9, { rows: 1, mm: 17 / (84 / 2.54) }, "DIP-14 control, same gap");
  // sequential numbering + 1xN keep working through the same path
  const seq = pi(); seq.pkgCustom.header.numbering = "sequential";
  expectShift(canonicalizeState(seq), 25, { rows: 2, mm: 0 }, "HDR-2x20 sequential");
  const one = pi();
  one.pkgCustom.header = { ...one.pkgCustom.header, rows: 1, positions: 8 };
  one.pkgCustom.pins = 8; one.pins = one.pins.slice(0, 8);
  expectShift(canonicalizeState(one), 5, { rows: 1, mm: 17 / (84 / 2.54) }, "HDR-1x8");
  // trailing gap extends a header chart like any other side
  const t = pi(), h0 = +renderSVG(t).match(/height="([\d.]+)"/)[1];
  t.gapEnd = [{ rows: 2, mm: 0 }, { rows: 0, mm: 0 }];
  assert.equal(+renderSVG(t).match(/height="([\d.]+)"/)[1] - h0, 168,
    "gapEnd on a header column extends the chart by 2 pitches");
});

await test("item C: gap unification — quad gaps work, per-side heights kill phantom bands", () => {
  // Case 1 (Mingjie 2026-12-23 11:27): TQFP-32 chart rotated (the
  // diamond), editor gap after pin 3 — the chart ignored it because
  // the quad path opted out of gaps (gapMode = !isQFN). Case 2
  // (11:29, inverse): TSSOP-20 with NO gaps showed phantom bands
  // under pins 7 and 9 because the shared pair grid sized each row
  // by the MAX line count of both pins at that index (pins 14/12
  // opposite have 2 lines). Fix: ONE per-side stack for every
  // family — a pin's height and gaps come from its own side only.
  const leadMap = svg => Object.fromEntries(
    (svg.match(/data-lead-y="([^"]*)"/)[1]).split(",").map(s => s.split(":").map(Number)));
  // A 1-row gap on pin N shifts exactly that pin and every pin
  // below it ON ITS CHART SIDE by exactly one pair pitch (84), and
  // nothing on the other side. sideOf resolves the chart side from
  // the rendered order itself: pins are walked in each side's
  // sequence, so this works for every family incl. quad sequences.
  const expectGap = (state, pinN, sideSeq, label) => {
    const before = leadMap(renderSVG(state));
    const s2 = structuredClone(state);
    s2.pins.find(p => p.n === pinN).gap = { rows: 1, mm: 0 };
    const after = leadMap(renderSVG(s2));
    const i = sideSeq.indexOf(pinN);
    assert(i >= 0, label + ": pin in side sequence");
    const affected = new Set(sideSeq.slice(i));
    for (const [n, y] of Object.entries(before))
      assert.equal(after[n] - y, affected.has(+n) ? 84 : 0,
        `${label}: pin ${n} shifts by exactly the gap on its side only`);
  };
  const seq = (a, b) => Array.from({ length: Math.abs(b - a) + 1 },
    (_, i) => a + Math.sign(b - a) * i);
  // 2-sided: DIP-14 and SOP-8 (left side, pin 3; right side, pin 12)
  const dip = () => canonicalizeState(structuredClone(byPart("74HC00")));
  expectGap(dip(), 3, seq(1, 7), "DIP-14 left gap");
  expectGap(dip(), 12, seq(14, 8), "DIP-14 right gap");
  const sop = () => canonicalizeState(structuredClone(byPart("LM358")));
  expectGap(sop(), 2, seq(1, 4), "SOP-8 left gap");
  // Quad: QFN-28 (CH592F) — left sequence is [22..28, 1..7] with EP
  // off in this example; gap on pin 2 moves pins 2..7 only.
  // Quad sequences below are the DIAMOND's (the pre-rollout
  // default); the rollout default is the square, so these builders
  // pin the classic diamond step (orient 1 since the rotation fix
  // unified the CW anchor; it was labelled 135°/orient 3 before).
  // Square-default gap coverage lives in the rollout test block.
  const qfn = () => { const s = canonicalizeState(structuredClone(byPart("CH592F"))); s.orient = 1; return s; };
  expectGap(qfn(), 2, [...seq(22, 28), ...seq(1, 7)], "QFN-28 left gap");
  expectGap(qfn(), 10, [...seq(21, 15), ...seq(14, 8)], "QFN-28 right gap");
  // Quad: TQFP-32-5x5 (the Case 1 part/package): CH32 No Remapping
  // pins on the catalogue TQFP-32; gap on pin 4 = editor gap after
  // pin 3, left sequence [25..32, 1..8].
  const tqfp = () => { const s = canonicalizeState({ ...structuredClone(
    byPart("CH32V003F4P6 No Remapping")), pkg: "TQFP-32-5x5" }); s.orient = 1; return s; };
  expectGap(tqfp(), 4, [...seq(25, 32), ...seq(1, 8)], "TQFP-32 left gap (Case 1)");
  expectGap(tqfp(), 13, [...seq(24, 17), ...seq(16, 9)], "TQFP-32 right gap");
  const lqfp = () => { const s = canonicalizeState({ ...structuredClone(
    byPart("CH32V003F4P6 No Remapping")), pkg: "LQFP-32" }); s.orient = 1; return s; };
  expectGap(lqfp(), 4, [...seq(25, 32), ...seq(1, 8)], "LQFP-32 left gap");
  // SOT built-in gaps still exact under the per-side stack
  for (const [id, mid, first] of [["SOT-23-3", 3, 1], ["SOT-89", 2, 1], ["SOT-223", 4, 1]]) {
    const p = pkgById(id);
    const st = canonicalizeState({ part: id, pkg: id, marking: [id],
      pins: Array.from({ length: p.pins }, (_, i) =>
        ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })) });
    const lm = leadMap(renderSVG(st));
    assert.equal(lm[mid] - lm[first], 84, id + " built-in gap = one pitch");
  }
  // SC-70-5 / SOT-23-5 asymmetric: pin 5 level with pin 1, pin 4
  // two pitches down (built-in gap), user gap adds on top per side
  for (const id of ["SC-70-5", "SOT-23-5"]) {
    const p = pkgById(id);
    const st = canonicalizeState({ part: id, pkg: id, marking: [id],
      pins: Array.from({ length: p.pins }, (_, i) =>
        ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })) });
    const lm = leadMap(renderSVG(st));
    assert.equal(lm[5] - lm[1], 0, id + " pin 5 level with pin 1");
    assert.equal(lm[4] - lm[1], 168, id + " pin 4 two pitches down");
    expectGap(st, 4, [5, 4], id + " right user gap");
    expectGap(st, 2, [1, 2, 3], id + " left user gap");
  }
  // Case 2 as shipped: TSSOP-20 CH32V003F4P6, no gaps defined —
  // left pitch follows each pin's OWN line count: pin 1 has 2
  // lines (152), pins 2-5 one line (84), pin 6 two lines (152),
  // and the old phantom spots (7->8, 9->10) are a plain 84.
  const lm2 = leadMap(renderSVG(canonicalizeState(
    structuredClone(byPart("CH32V003F4P6")))));
  assert.deepEqual(seq(1, 9).map(n => lm2[n + 1] - lm2[n]),
    [152, 84, 84, 84, 84, 152, 84, 84, 84],
    "Case 2: left pitch = own line counts, no phantom bands");
  // Image type regression check: gaps already worked; the unified
  // stack must keep Arduino's exact lead offsets.
  const lmA = leadMap(renderSVG(canonicalizeState(
    structuredClone(byPart("Arduino Uno")))));
  assert(Math.abs(lmA[1] - lmA[15] - 303.4) <= 1, "Image: arduino left top gap unchanged");
  assert(Math.abs(lmA[25] - lmA[24] - 136.5) <= 1, "Image: arduino D8->D7 gap unchanged");
});

await test("bundle: Image type mm area + no leads, implicit mode, fit/flip rework", async () => {
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const rend = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  const { pkgOf, renderPackagePreview, footprintBox } =
    await import("../js/render.js");
  // (A) Image type: Lead/Span greyed, Length/Width stay in mm (the
  // board's real dimensions — the pt experiment was replaced the
  // same day by the one-mm-scale model), Auto in the Package title
  // bar (label "Auto", Mingjie's pick over "Reset")
  assert(js.includes("function syncImgFields") && js.includes('syncCtl(inp, { disabled: isImg })') &&
    !js.includes('isImg ? "pt" : "mm"'),
    "Lead/Span disabled for IMG; Length/Width stay mm (no pt unit switch)");
  const pkgSummary = html.slice(html.indexOf('stepTitle">Package'),
    html.indexOf('stepTitle">Image Overlay'));
  assert(pkgSummary.includes('id="pkgAutoWrap"') &&
    pkgSummary.includes('id="cpResetAuto"') &&
    pkgSummary.includes('>Auto</button>') &&
    !html.slice(html.indexOf('id="customPkg"'),
      html.indexOf('stepTitle">Image Overlay')).includes("cpResetAuto") &&
    js.includes('$("pkgAutoWrap").style.display'),
    "Reset All to Auto = title-bar 'Auto' button, gone from the fields body");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  assert(!css.includes("#pkgAutoWrap{display:none}") &&
    pkgSummary.includes('id="pkgAutoWrap" style="display:none"'),
    "Auto wrap hides via INLINE display only (a stylesheet display:none " +
    "would override the JS '' show value — Playwright-caught regression)");
  // (A2) render: area = mm dims x k (k = pair pitch / pitch), no
  // leads anywhere, numbers not on leads
  const imgState = canonicalizeState({ part: "Board", pkg: "Custom",
    pkgCustom: { pins: 4, bodyW: 53.4, bodyL: 68.6, span: 53.4, pitch: 2.54,
      lead: 0.64, type: "IMG" },
    pins: [1, 2, 3, 4].map(n => ({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] })),
    sets: [], image: { data: "data:image/webp;base64,AAAA", name: "board.webp" } });
  assert.equal(pkgOf(imgState).img, true, "pkgOf flags IMG");
  assert.equal(pkgOf(imgState).body, "53.4 × 68.6 mm", "IMG body is mm");
  const svg = renderSVG(imgState);
  assert(svg.includes('width="1765.98') && svg.includes('height="2268.66'),
    "chart area = 53.4 x k wide x 68.6 x k tall (k = 84 / 2.54)");
  assert(!svg.includes('width="76" height="40"'), "no lead stubs in the pinout chart");
  assert(!renderPackagePreview(imgState).includes('fill="url(#leadGrad)"'),
    "no leads in the footprint preview");
  assert.equal(footprintBox(pkgOf(imgState), "IMG").stub, 0, "no lead stub reserve");
  const soic = canonicalizeState({ part: "IC", pkg: "Custom",
    pkgCustom: { pins: 4, bodyW: 3.9, bodyL: 5, span: 6, pitch: 1.27,
      lead: 0.45, type: "SOIC" },
    pins: [1, 2, 3, 4].map(n => ({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] })),
    sets: [] });
  assert(renderSVG(soic).includes('width="76" height="40"'),
    "control: SOIC custom still draws stubs (test is not vacuous)");
  // (B) implicit mode: derived from the package, stored mode ignored
  assert.equal(imgState.image.mode, "replace", "IMG image = area mode");
  assert.equal(canonicalizeState({ ...soic,
    image: { data: "data:image/webp;base64,AAAA", mode: "replace" } })
    .image.mode, "overlay", "IC package image = overlay even if a file says replace");
  // fit migration: legacy values land on the new three modes
  const fitOf = image => canonicalizeState({ ...soic, image }).image.fit;
  assert.equal(fitOf({ data: "data:image/webp;base64,AAAA", fit: "contain" }), "fit");
  assert.equal(fitOf({ data: "data:image/webp;base64,AAAA", fit: "contain", scale: 2 }), "custom");
  assert.equal(fitOf({ data: "data:image/webp;base64,AAAA", fit: "cover" }), "custom");
  assert.equal(fitOf({ data: "data:image/webp;base64,AAAA", fit: "stretch" }), "stretch");
  assert.equal(fitOf({ data: "data:image/webp;base64,AAAA" }), "fit", "default fit is Fit");
  // fit rendering: Fit ignores the transform, Custom applies it
  const fitXY = s => { const m = renderSVG(s)
    .match(/<image[^>]* x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)"/);
    return m.slice(1).map(Number); };
  const cust = canonicalizeState({ ...soic, image: { data: "data:image/webp;base64,AAAA",
    fit: "custom", scale: 2, ptX: 10, ptY: 20 } });
  const cust0 = canonicalizeState({ ...soic, image: { data: "data:image/webp;base64,AAAA",
    fit: "custom", scale: 2, ptX: 0, ptY: 0 } });
  const fitS = canonicalizeState({ ...soic, image: { data: "data:image/webp;base64,AAAA",
    fit: "fit", scale: 2, ptX: 10, ptY: 20 } });
  assert(Math.abs(fitXY(cust)[2] - 2 * fitXY(fitS)[2]) < 0.2, "custom scale doubles the box");
  assert(Math.abs(fitXY(cust)[0] - fitXY(cust0)[0] - 10) < 0.2, "custom ptX moves +X right");
  assert(Math.abs(fitXY(cust)[1] - fitXY(cust0)[1] + 20) < 0.2,
    "custom ptY is math: +20 = 20 pt UP on paper (SVG y shrinks)");
  // flips: X and Y are separate; legacy flip = flipX; flipY rides
  // the codec in imageExt's optional 4th element
  const fl = canonicalizeState({ ...soic, image: { data: "data:image/webp;base64,AAAA",
    flip: true, flipY: true } });
  assert.equal(fl.image.flipX, true); assert.equal(fl.image.flipY, true);
  assert(renderSVG(fl).includes("scale(-1 1)") && renderSVG(fl).includes("scale(1 -1)"),
    "both flip transforms render");
  const flBack = await decodeState(await encodeState(fl));
  assert.equal(flBack.image.flipX, true); assert.equal(flBack.image.flipY, true,
    "flipY survives a share link");
  // filename: kept in JSON, shown in the editor, not in links
  assert.equal(parseJsonV1(jsonV1Text(imgState)).image.name, "board.webp",
    "image name round-trips JSON");
  assert(js.includes('syncCtl($("imgName"), { value: im?.name || "" })') && js.includes("imgBrowseBtn") &&
    js.includes("name: file.name"), "filename field + Browse wiring");
  // no missing state anywhere
  assert(!rend.includes("Image missing") && !js.includes("Image missing") &&
    !js.includes("image missing"), "no 'image missing' text in render/editor");
});

await test("bundle: QFN/LQFP/TQFP fanout — minimized horizontal straights, angle and landings unchanged", async () => {
  // Fanout lines: 3-point polylines (circle -> bend -> pad). The
  // horizontal straight is (bend - circle); the diagonal must stay
  // exactly 45°, landings stay on pad centres, no line goes back and
  // no two lines cross. Extraction pairs each polyline with the
  // circle at its first point: since the paint-order fix
  // (2026-12-24) every leader line precedes every circle in the
  // document, so the two are no longer adjacent.
  const fanout = svg => {
    const circ = new Map();
    for (const m of svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="24"[^/]*\/>\s*<text[^>]*>([^<]*)<\/text>/g))
      circ.set(m[1] + "," + m[2], m[3]);
    const rows = [];
    for (const m of svg.matchAll(/<polyline points="([\d.,\s-]+)" fill="none" stroke="[^"]*" stroke-width="2\.5"\/>/g)) {
      const pts = m[1].trim().split(/\s+/).map(p => p.split(",").map(Number));
      if (pts.length === 3 && circ.has(pts[0][0] + "," + pts[0][1]))
        rows.push({ pin: circ.get(pts[0][0] + "," + pts[0][1]), a: pts[0], b: pts[1], c: pts[2] });
    }
    return rows;
  };
  const segInt = (p1, p2, p3, p4) => {
    const d = (p2[0]-p1[0])*(p4[1]-p3[1]) - (p2[1]-p1[1])*(p4[0]-p3[0]);
    if (!d) return false;
    const t = ((p3[0]-p1[0])*(p4[1]-p3[1]) - (p3[1]-p1[1])*(p4[0]-p3[0])) / d;
    const u = ((p3[0]-p1[0])*(p2[1]-p1[1]) - (p3[1]-p1[1])*(p2[0]-p1[0])) / d;
    return t > 0.001 && t < 0.999 && u > 0.001 && u < 0.999;
  };
  const checkFanout = (label, state, maxAvg, maxMax) => {
    const rows = fanout(renderSVG(state, { view: "full" }));
    assert(rows.length >= 16, label + ": fanout lines present");
    const hs = rows.map(r => Math.abs(r.b[0] - r.a[0]));
    const avg = hs.reduce((s, x) => s + x, 0) / hs.length;
    // The retired clearance solver guaranteed every straight >=
    // the circle radius (24); the 76-slot rule (2026-12-24) lets a
    // bend sit UNDER its disc (CH592F min straight 2) — the disc
    // paints above its line (paint-order rule), so the line still
    // terminates at the disc edge. What must never happen is a
    // straight going BACK (bend behind the circle centre, away
    // from the pad): the signed check in the loop below pins it.
    assert(avg <= maxAvg, label + ": avg straight " + avg.toFixed(0) + " <= " + maxAvg);
    assert(Math.max(...hs) <= maxMax, label + ": max straight " + Math.max(...hs).toFixed(0) + " <= " + maxMax);
    for (const r of rows) {
      assert(Math.abs(Math.abs(r.c[0]-r.b[0]) - Math.abs(r.c[1]-r.b[1])) <= 1.5,
        label + " pin " + r.pin + ": diagonal stays 45°");
      const dir = Math.sign(r.c[0] - r.a[0]);
      assert(!Math.sign(r.b[0] - r.a[0]) || Math.sign(r.b[0] - r.a[0]) === dir,
        label + " pin " + r.pin + ": no line goes back");
    }
    for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++)
      for (const [a1, a2] of [[rows[i].a, rows[i].b], [rows[i].b, rows[i].c]])
        for (const [b1, b2] of [[rows[j].a, rows[j].b], [rows[j].b, rows[j].c]])
          assert(!segInt(a1, a2, b1, b2), label + ": lines " + rows[i].pin + "/" + rows[j].pin + " must not cross");
  };
  const mk = (pkgId, n) => {
    const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
    s.pkg = pkgId; s.pins = [];
    for (let k = 1; k <= n; k++) s.pins.push({ n: k, rows: [[{ label: "P" + k, cat: "GPIO" }]] });
    const c = canonicalizeState(s);
    c.orient = 1; // classic diamond step: the construction these bounds pin
    return c;
  };
  const dia = part => { const s = canonicalizeState(structuredClone(byPart(part))); s.orient = 1; return s; };
  // before the derived zone these averaged 402 (max 485) on 64 pins
  checkFanout("LQFP-64", mk("LQFP-64-10x10", 64), 130, 220);
  checkFanout("QFN-64", mk("QFN-64", 64), 130, 220);
  checkFanout("QFN-48", mk("QFN-48", 48), 110, 180);
  checkFanout("CH592F (real example)", dia("CH592F"), 80, 120);
  checkFanout("CH591F (real example)", dia("CH591F"), 80, 120);
  // Square family (rollout default): the same bend construction
  // lands on the straight edges. Pinned invariants: every leader
  // present, diagonal exactly 45°, landing exactly on the body
  // perimeter. (Bend containment / crossings are NOT pinned:
  // with sides deselected, fanned pins' diagonals form the
  // approved prototype's harness pattern, incl. go-back bends
  // that can leave the crop — measured numbers and the design
  // note are in decisions.md, four-side rollout entry. The all-4
  // selection is crossing-free, asserted in the rollout block.)
  const checkSquare = (label, state, minRows = 16) => {
    const svg = renderSVG(state, { view: "full" });
    const rows = fanout(svg);
    // The extractor's circle+text pattern matches the VERTICAL
    // bands' leaders. Since the quad default became all four
    // sides (Mingjie's ruling), a 28-pin quad shows only its 14
    // vertical-band leaders here — the horizontal bands carry
    // their numbers inside the rotated band and are pinned by
    // the ruling test's geometry instead.
    assert(rows.length >= minRows, label + ": square fanout lines present");
    const xs = rows.map(r => r.c[0]), ys = rows.map(r => r.c[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    for (const r of rows) {
      assert(Math.abs(Math.abs(r.c[0]-r.b[0]) - Math.abs(r.c[1]-r.b[1])) <= 1.5,
        label + " pin " + r.pin + ": square diagonal stays 45°");
      assert(Math.abs(r.c[0]-x0) <= 1.5 || Math.abs(r.c[0]-x1) <= 1.5 ||
             Math.abs(r.c[1]-y0) <= 1.5 || Math.abs(r.c[1]-y1) <= 1.5,
        label + " pin " + r.pin + ": landing on the body perimeter");
    }
  };
  const mkSq = (pkgId, n) => { const s = mk(pkgId, n); delete s.orient; return s; };
  checkSquare("LQFP-64 square", mkSq("LQFP-64-10x10", 64));
  checkSquare("QFN-48 square", mkSq("QFN-48", 48));
  checkSquare("CH592F square", canonicalizeState(structuredClone(byPart("CH592F"))), 14);
  checkSquare("STM32 square", canonicalizeState(structuredClone(byPart("STM32F103C8T6"))));
});

await test("bundle: overlay Rotate in 45-degree steps", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const sel = html.slice(html.indexOf('id="imgRotate"'),
    html.indexOf("</select>", html.indexOf('id="imgRotate"')));
  for (const a of [0, 45, 90, 135, 180, 225, 270, 315])
    assert(sel.includes(`value="${a}"`), "Rotate offers " + a + "°");
  const mk = rot => canonicalizeState({ part: "T", pkg: "DIP-8",
    pins: [1, 2].map(n => ({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] })),
    sets: [], image: { data: "data:image/webp;base64,AAAA", rotate: rot } });
  for (const a of [0, 45, 90, 135, 180, 225, 270, 315])
    assert.equal(mk(a).image.rotate, a, "canonical keeps " + a);
  assert.equal(mk(-90).image.rotate, 270, "-90 normalizes to 270");
  assert.equal(mk(405).image.rotate, 45, "405 normalizes to 45");
  assert.equal(mk(30).image.rotate, 0, "non-45-multiple falls back to 0");
  assert(renderSVG(mk(45)).includes("rotate(45 "), "SVG carries rotate(45)");
  assert.equal(unpack(pack(mk(315))).image.rotate, 315, "share link keeps 315");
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
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  // Gap commit reads go through the helper's commit parse too
  // (via the shared gap-field builder, bundle 2).
  assert(app.includes("readMm: () => clampGapMM(m.ctl.read())") && app.includes("clampGapMM(v)"),
    "gap fields parse through the helper");
  assert(!app.includes("clampGapMM(parseFloat("), "no raw parseFloat gap parse remains");
});

await test("bundle: pin numbers — one toggle, placement follows the edge's lead", async () => {
  // Storage: canonical default, JSON v1 round-trip, codec slot 21.
  const dip = canonicalizeState(structuredClone(byPart("74HC00")));
  assert.equal(dip.pinNums, "shown", "default is shown");
  assert.equal(toJsonV1(dip).display.pinNums, "shown");
  { const s = canonicalizeState(structuredClone(byPart("74HC00")));
    s.pinNums = "hidden";
    assert.equal(parseJsonV1(jsonV1Text(s)).pinNums, "hidden", "JSON round-trip hidden");
    const back = await decodeState(await encodeState(s));
    assert.equal(back.pinNums, "hidden", "link round-trip hidden");
    assert.equal(pack(s).length, 22, "slot 21 appended for hidden");
    assert.equal(pack(s)[21], 1, "slot 21 writes index 1 (hidden)"); }
  assert.equal(pack(dip).length <= 21, true, "shown writes no slot 21");
  assert.equal(canonicalizeState({ ...dip, pinNums: "bogus" }).pinNums, "shown",
    "unknown value falls back to shown");
  // Migration: the retired four-style values decode to the same
  // visual result — circled/dots/plain -> shown, none -> hidden —
  // in JSON v1 and in slot 21 alike.
  for (const [legacy, want] of [["circled", "shown"], ["dots", "shown"],
      ["plain", "shown"], ["none", "hidden"]]) {
    const j = JSON.parse(jsonV1Text(dip)); j.display.pinNums = legacy;
    assert.equal(parseJsonV1(JSON.stringify(j)).pinNums, want, "JSON migrates " + legacy); }
  { const base = (() => { const s = canonicalizeState(structuredClone(byPart("74HC00")));
      s.pinNums = "hidden"; return pack(s); })();
    for (const [raw, want] of [[0, "shown"], [1, "hidden"], [2, "shown"], [3, "shown"]]) {
      const t = structuredClone(base); t[21] = raw;
      assert.equal(unpack(t).pinNums, want, "slot 21 legacy index " + raw + " -> " + want); } }
  // On-lead (DIP, L/R bands): the number sits on the stub. Hidden
  // drops the glyph AND the leads and reclaims the slot — 62
  // (76 - 14) per side — exactly like the T/B path below (the
  // no-number-no-lead ruling, 2026-12-24; before it, hidden on
  // the L/R path dropped only the glyph and kept the bare lead).
  const cropW = svg => +svg.match(/<rect x="-?[\d.]+" y="0" width="([\d.]+)"/)[1];
  const stubTexts = svg => (svg.match(/<text[^>]*fill="#111"[^>]*>\d+<\/text>/g) || []).length;
  const stubRects = svg => (svg.match(/height="40" fill="#[0-9a-fA-F]+"/g) || []).length;
  const dipSvg = st => { const s = canonicalizeState(structuredClone(byPart("74HC00")));
    s.pinNums = st; return renderSVG(s); };
  assert.equal(stubTexts(dipSvg("shown")), 14, "DIP shown: one number per lead");
  assert.equal(stubTexts(dipSvg("hidden")), 0, "DIP hidden: no numbers");
  assert.equal(stubRects(dipSvg("shown")), 14, "DIP shown: one lead stub per pin");
  assert.equal(stubRects(dipSvg("hidden")), 0, "DIP hidden: no leads");
  assert.equal(cropW(dipSvg("shown")) - cropW(dipSvg("hidden")), 124,
    "DIP hidden: L/R slot reclaimed, 62 per side");
  // The DIP fix: rotated to top/bottom bands (orient 2 = k 1), a
  // leaded part keeps on-lead numbers — lead stubs inside the band
  // groups, ZERO circles, ZERO leader polylines — in every
  // direction (steps 0/2 put the pins on T/B, 1/3 on L/R).
  const leaders = svg => (svg.match(/<polyline[^>]*stroke-width="2\.5"/g) || []).length;
  const circles = svg => (svg.match(/r="24"/g) || []).length;
  for (const step of [0, 1, 2, 3]) {
    const s = canonicalizeState(structuredClone(byPart("74HC00")));
    s.orient = step;
    const svg = renderSVG(s);
    assert.equal(circles(svg), 0, "DIP step " + step + ": no number circles");
    assert.equal(leaders(svg), 0, "DIP step " + step + ": no leader lines");
    assert.equal(stubTexts(svg), 14, "DIP step " + step + ": numbers on leads");
  }
  // Hidden on the rotated DIP reclaims the T/B number slot: the
  // band's function chips sit exactly 62 (76 - 14) closer to the
  // body edge and the canvas closes up by the same per band.
  const bandChipMaxX = (svg, side) => {
    const g = svg.match(new RegExp(`<g data-band4="${side}"[^>]*>([\\s\\S]*?)</g>`))[1];
    const xs = [...g.matchAll(/<rect x="(-?[\d.]+)" y="[\d.-]+" width="150"/g)].map(m => +m[1]);
    return Math.max(...xs); };
  const viewH = svg => +svg.match(/viewBox="[\d.]+ 0 [\d.]+ ([\d.]+)"/)[1];
  { const s = canonicalizeState(structuredClone(byPart("74HC00"))); s.orient = 2;
    const on = renderSVG(s);
    const sOff = structuredClone(s); sOff.pinNums = "hidden";
    const offSvg = renderSVG(sOff);
    assert.equal(stubTexts(offSvg), 0, "rotated DIP hidden: no numbers");
    assert.equal(bandChipMaxX(offSvg, "B") - bandChipMaxX(on, "B"), 62,
      "rotated DIP hidden: bottom-band chips 62 closer to the body");
    assert(viewH(offSvg) < viewH(on), "rotated DIP hidden: canvas height shrinks"); }
  // Leadless families reclaim the slot in hidden (L/R fanout zone
  // and number column alike), and show circle + leader when on.
  const fam = (part, st) => { const s = canonicalizeState(structuredClone(byPart(part)));
    s.pinNums = st; return renderSVG(s); };
  for (const part of ["CH592F", "Raspberry Pi GPIO Pinout", "Arduino Uno"]) {
    assert(cropW(fam(part, "hidden")) < cropW(fam(part, "shown")), part + " hidden reclaims width");
    assert.equal(circles(fam(part, "hidden")), 0, part + " hidden: no number circles");
    assert.equal(leaders(fam(part, "hidden")), 0, part + " hidden: no leaders");
    assert(circles(fam(part, "shown")) > 0, part + " shown: circles present");
  }
  // Paint order (the layering fix): every leader polyline precedes
  // every number circle in the document, so circles paint above
  // their lines and each line terminates at its circle's edge.
  { const svg = fam("CH592F", "shown");
    const lastLine = Math.max(...[...svg.matchAll(/<polyline[^>]*stroke-width="2\.5"/g)].map(m => m.index));
    const firstCirc = Math.min(...[...svg.matchAll(/<circle[^>]*r="24"/g)].map(m => m.index));
    assert(lastLine < firstCirc, "CH592F: all leaders precede all number circles"); }
  // The 76 slot: at a square step every leader's first segment is
  // exactly 38 (circle centre to bend), so the visible leader —
  // centre minus the 24 radius — is 14 on all four sides.
  { const s = canonicalizeState(structuredClone(byPart("STM32F103C8T6")));
    const svg = renderSVG(s);
    const firsts = [...svg.matchAll(/<polyline points="([\d.,\s-]+)"[^>]*stroke-width="2\.5"/g)]
      .map(m => { const p = m[1].trim().split(/\s+/).map(q => q.split(",").map(Number));
        return Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]); })
      .filter(v => v > 0);
    assert(firsts.length >= 48, "STM32: leaders present on all four sides");
    assert(firsts.every(v => Math.abs(v - 38) < 0.6),
      "STM32: every first segment is 38 (visible leader 14)"); }
  // Pin 0 follows the toggle: shown = circled 0 on the connector
  // line; hidden = the line only.
  const ep = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  ep.ep = true;
  const epSvg = st => { const s = structuredClone(ep); s.pinNums = st; return renderSVG(canonicalizeState(s)); };
  assert(epSvg("shown").includes('data-pin0-circle="1"'), "pin 0 shown: circled");
  assert(!epSvg("hidden").includes('data-pin0-circle="1"'), "pin 0 hidden: no circle");
  assert(epSvg("hidden").includes('data-pin0-line="1"'), "pin 0 hidden: connector line stays");
  // Unnumbered pins (num "") stay unnumbered.
  const un = canonicalizeState(structuredClone(byPart("74HC00")));
  un.pins[0].num = "";
  assert.equal(stubTexts(renderSVG(canonicalizeState(un))), 13,
    "unnumbered pin carries no number");
});

await test("bundle: overlay 45-degree Fit bbox + Custom stretch ratio + title-bar image buttons", async () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const imgEl = svg => { const m = svg.match(/<image[^>]* x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)" preserveAspectRatio="([^"]*)"[^>]*transform="([^"]*)"/);
    return { x: +m[1], y: +m[2], w: +m[3], h: +m[4], par: m[5], transform: m[6] }; };
  const rotBBox = (cw, ch, deg) => { const r = deg * Math.PI / 180,
    c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r));
    return [cw * c + ch * s, cw * s + ch * c]; };
  // Non-square generic Image part: area 53 x 68 mm at pitch 2.54,
  // image 530 x 680 (aspect differs from the area's).
  const mk = image => canonicalizeState({ part: "Board", pkg: "Custom",
    pkgCustom: { pins: 4, bodyW: 53, bodyL: 68, span: 53, pitch: 2.54,
      lead: 0.64, type: "IMG" },
    pins: [1, 2, 3, 4].map(n => ({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] })),
    sets: [], image });
  const DATA = "data:image/webp;base64,AAAA";
  const k = 84 / 2.54, AW = 53 * k, AH = 68 * k;
  // Fit at 0: height-driven, exactly as before.
  const f0 = imgEl(renderSVG(mk({ data: DATA, fit: "fit", iw: 530, ih: 680 })));
  assert(Math.abs(f0.h - AH) < 0.2 && Math.abs(f0.w - AH * 530 / 680) < 0.2, "Fit 0: height-driven");
  // Fit at 45: rotated bbox fits the area entirely and touches it
  // (exact factor, no unexplained shrink).
  const f45 = imgEl(renderSVG(mk({ data: DATA, fit: "fit", iw: 530, ih: 680, rotate: 45 })));
  const [bw45, bh45] = rotBBox(f45.w, f45.h, 45);
  assert(bw45 <= AW + 0.3 && bh45 <= AH + 0.3, "Fit 45: rotated bbox inside the area");
  assert(Math.abs(bw45 - AW) < 1.5, "Fit 45: bbox touches the limiting dimension exactly");
  // Fit at 180: geometry unchanged from 0. Fit at 90/270
  // (verification fix 2026-12-24): the fit is computed for the
  // TURNED content — the displayed box is the contain of the
  // swapped-dims image in the area (here width-limited, touching
  // the area width exactly), the element is that box transposed
  // about the area centre, ratio-exact (par none). The legacy
  // assertion (element box unchanged from 0) pinned the bug
  // Mingjie reported: the unrotated box merely turned, its
  // bounding box transposing past the area.
  {
    const f = imgEl(renderSVG(mk({ data: DATA, fit: "fit", iw: 530, ih: 680, rotate: 180 })));
    assert(Math.abs(f.w - f0.w) < 0.05 && Math.abs(f.h - f0.h) < 0.05 &&
      Math.abs(f.x + f.w / 2 - (f0.x + f0.w / 2)) < 0.05, "Fit 180: unchanged geometry");
  }
  for (const deg of [90, 270]) {
    const f = imgEl(renderSVG(mk({ data: DATA, fit: "fit", iw: 530, ih: 680, rotate: deg })));
    const s = Math.min(AW / 680, AH / 530), dw = 680 * s, dh = 530 * s;
    assert(Math.abs(f.w - dh) < 0.15 && Math.abs(f.h - dw) < 0.15 && f.par === "none",
      "Fit " + deg + ": element = transposed contain of the turned image");
    assert(Math.abs(f.x + f.w / 2 - (f0.x + f0.w / 2)) < 0.11 &&
      Math.abs(f.y + f.h / 2 - (f0.y + f0.h / 2)) < 0.11,
      "Fit " + deg + ": centre = area centre");
    assert(Math.abs(dw - AW) < 0.15 && dh <= AH + 0.15,
      "Fit " + deg + ": displayed box inside the area, touching the limiting dimension");
  }
  // Stretch at 45: the element box IS the area box (fills exactly
  // in the local frame), rotation about the area centre.
  const s45 = imgEl(renderSVG(mk({ data: DATA, fit: "stretch", rotate: 45 })));
  assert(Math.abs(s45.w - AW) < 0.2 && Math.abs(s45.h - AH) < 0.2 && s45.par === "none",
    "Stretch 45: box = area box, par none");
  assert(s45.transform.startsWith("rotate(45 "), "Stretch 45: rotated in the local frame");
  // IC Fit at 45: content's rotated bbox fits the body box (the 0°
  // element box), computed via the contain content size.
  const soic = canonicalizeState({ part: "IC", pkg: "Custom",
    pkgCustom: { pins: 4, bodyW: 3.9, bodyL: 5, span: 6, pitch: 1.27, lead: 0.45, type: "SOIC" },
    pins: [1, 2, 3, 4].map(n => ({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] })), sets: [] });
  const ic0 = imgEl(renderSVG({ ...soic, image: { data: DATA, fit: "fit", iw: 200, ih: 50 } }));
  const ic45 = imgEl(renderSVG({ ...soic, image: { data: DATA, fit: "fit", iw: 200, ih: 50, rotate: 45 } }));
  const cs = Math.min(ic45.w / 200, ic45.h / 50),
        [ibw, ibh] = rotBBox(200 * cs, 50 * cs, 45);
  assert(ibw <= ic0.w + 0.3 && ibh <= ic0.h + 0.3, "IC Fit 45: rotated content inside the body");
  // Custom: independent X/Y scales, fills its box, composes with
  // Rotate + Flip.
  const cu = imgEl(renderSVG(mk({ data: DATA, fit: "custom", scale: 0.5, scaleY: 1.5, rotate: 45, flipX: true })));
  assert(Math.abs(cu.w - AW * 0.5) < 0.2 && Math.abs(cu.h - AH * 1.5) < 0.2 && cu.par === "none",
    "Custom: box = area x scale / scaleY, filled exactly");
  assert(cu.transform.includes("rotate(45") && cu.transform.includes("scale(-1 1)"),
    "Custom: rotate + flip compose");
  // scaleY storage: JSON + codec round-trips; absent = scale.
  const stY = mk({ data: DATA, fit: "custom", scale: 0.5, scaleY: 1.5 });
  assert.equal(stY.image.scaleY, 1.5, "canonical keeps a distinct scaleY");
  assert.equal(parseJsonV1(jsonV1Text(stY)).image.scaleY, 1.5, "scaleY round-trips JSON");
  const decY = await decodeState(await encodeState(stY));
  assert.equal(decY.image.scaleY, 1.5, "scaleY round-trips share links (tuple slot 13)");
  const stEq = mk({ data: DATA, fit: "custom", scale: 2 });
  assert.equal(stEq.image.scaleY, undefined, "scaleY omitted when equal to scale (byte-stable files)");
  const decEq = await decodeState(await encodeState(stEq));
  assert.equal(decEq.image.scaleY ?? decEq.image.scale, 2, "old/equal links decode scaleY = scale");
  // Editor wiring: Custom entry from current geometry, Stretch Y
  // row, title-bar buttons; the body controls are gone.
  assert(app.includes("function customEntryPatch()") &&
    app.includes("updateImage(customEntryPatch())"),
    "entering Custom (seg control, drag, wheel) initialises from the current geometry");
  const imgSec = html.slice(html.indexOf('stepTitle">Image Overlay'),
    html.indexOf('stepTitle">Function Sets'));
  assert(imgSec.includes('id="imgStretchRow"') && imgSec.includes('id="imgScaleYPct"'),
    "Stretch Y row in Custom");
  assert(imgSec.includes('id="imgFlipXBtn"') && imgSec.includes('id="imgFlipYBtn"') &&
    imgSec.includes('class="hdrOpts"'),
    "Flip X / Flip Y are title-bar circle buttons (Centre moved to the Move row, Item E)");
  assert(!imgSec.includes('id="imgReset"') && !imgSec.includes('id="imgFlipX"') &&
    !imgSec.includes("Centre &amp; Fit"), "bottom Centre & Fit button + Flip checkboxes removed");
  assert(app.includes('$("imgFlipXBtn").addEventListener("click"') &&
    app.includes('$("imgCentreBtn").addEventListener("click"') &&
    app.includes("offsetX: 0, offsetY: 0, ptX: 0, ptY: 0 }); });"),
    "image buttons wired (Centre = Move 0, scale kept)");
  assert(css.includes(".hdrCircle.on{"), "title-bar toggle has a clear active state");
});

await test("bundle: gap fields built once — one shared builder for all three sites", () => {
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  // One builder, defined once; the three hand-built copies are gone.
  assert.equal(app.split("function buildGapFields(").length - 1, 1,
    "buildGapFields is defined exactly once");
  assert(!app.includes("mkGapNum") && !app.includes("const mkNum"),
    "the per-site gap field factories (mkGapNum / mkNum) are gone");
  assert.equal(app.split("const gapF = buildGapFields({").length - 1, 3,
    "all three sites call the shared builder (popup, gap card, trailing card)");
  // The popup calls it in manual mode and commits through the
  // builder's clamped read-backs; the two Pins-list cards use the
  // change-mode callbacks.
  assert(app.includes('events: "none",') && app.includes("const rows = gapF.readRows();") &&
    app.includes("const mm = gapF.readMm();"),
    "popup: events none + readRows/readMm commit");
  assert.equal(app.split("row.append(numCol, gapF.seg);").length - 1, 2,
    "both Pins-list cards place the number column + cluster");
  assert.equal(app.split('numCol.className = "gapNumCol";').length - 1, 2,
    "both Pins-list cards build the pin-number label column");
  assert(app.includes("gapRow.append(...gapF.parts);"), "popup appends the builder's parts");
  // Conversion, clamping and warning live only in the builder.
  assert.equal(app.split('className = "gapWarn"').length - 1, 1,
    "the .gapWarn warning is constructed in exactly one place");
  assert.equal(app.split("clampGapRows(v)").length - 1, 1,
    "the rows clamp (integer 0..99) is applied in exactly one place");
  assert(app.includes("readRows: () => clampGapRows(r.ctl.read())") &&
    app.includes('mk(fmtGapMM(mm || 0), mmLabel, "0.01",'),
    "mm display (fmtGapMM, step 0.01) and the clamped reads live in the builder");
  assert(app.includes('warn.textContent = "mm beyond ±½ pitch — convert to rows"') &&
    app.includes("Math.abs(mm || 0) > pitchMmOf(pkgOf(state)) / 2"),
    "the half-pitch warning threshold + text live in the builder");
  // The builder builds on bindNumField, it does not undo it.
  assert(app.includes("const ctl = bindNumField(inp, { events,"),
    "gap fields are still wired through bindNumField");
  // Every site appends the shared warning identically.
  assert.equal(app.split("if (gapF.warn) ").length - 1, 3,
    "all three sites append gapF.warn the same way");
});

await test("bundle: gap control — combined cluster, steppers on the unit, label in the number column", () => {
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // ONE combined .segCtl cluster from the single builder:
  // [rows numCtl | "+" divider cell | mm numCtl].
  assert(app.includes('seg.className = "segCtl gapSeg"') &&
    app.includes("seg.append(r.wrap, plus, m.wrap)") &&
    app.includes('plus.className = "gapPlus"'),
    "buildGapFields assembles one .segCtl.gapSeg cluster with a + divider cell");
  // Each half is the STANDARD unit-wrapped numCtl (bindNumField's
  // unit option), so its steppers come from makeNumCtl — overlaid
  // on the unit cell, never a gap-specific docked arrangement
  // (the prototype's docked-left steppers were rejected by
  // Mingjie: "the +/- should lay on top of unit").
  assert(app.includes("bindNumField(inp, { events, unit,") &&
    app.includes('"rows");') && app.includes('"mm");'),
    "gap halves are unit-wrapped numCtls (rows / mm)");
  assert(!css.includes(".gapSeg .arrows{left") && !css.includes("dock"),
    "no docked-left stepper variant exists in the gap CSS");
  // The unit cell is widened to 34px so "rows" fits beneath the
  // steppers, and the steppers widen by the same amount — they
  // still cover the unit exactly (the standard overlay at gap
  // scale).
  assert(css.includes(".gapSeg .numCtl .unit{width:34px}") &&
    css.includes(".gapSeg .numCtl .arrows{width:34px}") &&
    css.includes(".gapSeg .numCtl .arrows button{width:34px}"),
    "gap unit cell 34px, steppers overlaid on it at the same 34px");
  // The "Gap" label lives in the pin-number column at both list
  // sites: a .gapNumCol box with .pinNum's metrics (43px column
  // = 34px pill + 8px padding + 1px divider).
  assert(css.includes(".gapNumCol{flex:none;width:43px"),
    "label column box = the pin-number column's 43px");
  assert(!css.includes("padding-left:44px"),
    "the old past-the-column label offset is gone");
  // The loose-field styling is gone with the loose fields.
  assert(!css.includes(".gapCard input{") && !css.includes(".popGapRow input{"),
    "loose gap-field CSS removed (the fields live in numCtls now)");
  // Cluster scale per site: the standard 32px .segCtl in the
  // popup; 28px inside the 35px gap rows.
  assert(css.includes(".gapCard .gapSeg{height:28px}") &&
    css.includes(".gapCard .gapSeg .numCtl{height:26px}"),
    "gap-row cluster runs at 28px; the popup keeps the standard 32px");
});

await test("bundle: one confirm-dialog builder for both modals", () => {
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  assert(app.includes("function openNewConfirm()") &&
    app.includes('title: "Start a new pinout?"') &&
    app.includes('confirmLabel: "Start New"') &&
    app.includes('returnFocus: $("newBtn")') &&
    app.includes("onConfirm: close => { close(); startNew(); }"),
    "new confirm goes through showConfirm, keeps its action");
  assert.equal(app.split("\n  showConfirm({").length - 1, 2,
    "exactly two showConfirm call sites");
});


await test("bundle: menus on the shared popup shell (colour, Download, theme)", () => {
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // All three menus open through showPopup with a menuKey.
  for (const frag of ['menuKey: "theme"', 'menuKey: "download"',
    'menuKey: "color:" + id', 'pop.classList.add("themePopup")',
    'pop.classList.add("downloadPopup")', 'pop.classList.add("colorPopup")']) {
    assert(app.includes(frag), frag + " — menu built on showPopup");
  }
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
    css.includes(".blockPopup.colorPopup{"),
    "menu styling hangs off the popup shell classes");
  // The shell gained the menu support exactly once.
  for (const frag of ["opts.isAnchorTarget", "opts.globalEsc", "opts.liveAnchor",
    "popupEl._prep = opts.prep", "popupEl._onClose = opts.onClose"]) {
    assert.equal(app.split(frag).length - 1, 1,
      frag + " implemented once in the shell");
  }
  assert.equal(app.split("function showPopup(").length - 1, 1,
    "showPopup defined once");
  // popupEl._menuKey is assigned once in showPopup and read once in
  // positionPopup (the menu viewport cap added by the Examples
  // phone fix) — still shell-only, never per-menu.
  assert.equal(app.split("popupEl._menuKey").length - 1, 2,
    "popupEl._menuKey assigned in showPopup, read in positionPopup");
  // Menu behaviours are wired through the shell options.
  assert(app.includes('scroll: "close"'), "colour menu closes on scroll (as before)");
  assert(app.includes('scroll: "move"'), "theme + Download menus reposition on scroll");
  assert(app.includes("globalEsc: true"), "Download menu keeps its global Esc close");
  assert(app.includes('mk("dlSvgNav", "Download SVG", downloadSvg)') &&
    app.includes('mk("dlPngNav", "Download PNG", downloadPng)'),
    "Download items keep their ids, labels and actions");
});

await test("bundle: one dropdown species — native selects, one focus treatment", () => {
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // The rule: every plain-text choice dropdown in the panel is a
  // native <select> — Package row, Image row and Share field in
  // index.html, the font family select built in buildFontRows.
  // orientSel (four-side rollout) is the same native species: the
  // degree list that replaced the Rotate button.
  for (const id of ["pkgType", "hdrKindSel", "pkg", "imgMarking",
    "imgRotate", "imgLinkSize", "orientSel"]) {
    assert(html.includes(`<select id="${id}"`), id + " is a native select");
  }
  assert(app.includes('document.createElement("select"); font.className = "fontSel"'),
    "fontSel is a native select");
  assert.equal(html.split("<select").length - 1, 7,
    "index.html carries exactly the seven native selects, no hidden extras");
  assert.equal(app.split('createElement("select")').length - 1, 1,
    "app.js builds exactly one select element (fontSel)");
  // The documented rich-content exceptions stay button+menu: theme
  // (swatch + name), colour zones (dot + name), popup set picker
  // (real set blocks in its menu).
  assert(html.includes('id="themeSelectBtn"') && html.includes('class="colorZone"'),
    "theme + colour-zone exceptions keep their rich buttons");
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
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
    app.includes('{ hidden: !(ep || hasPin0), on: !!state.ep, aria: "pressed" }'),
    "header icons sync via aria-pressed, never .checked");
  assert(!app.includes('noRemapView").checked') && !app.includes('epToggle").checked') &&
    !app.includes('addEventListener("change", e => {\n  state.ep'),
    "no .checked sync or change listener remains for the header icons");
  // Custom-package Auto: five switches, state text + aria-checked.
  assert.equal(html.split('class="tog autoSw"').length - 1, 5, "five Auto switches");
  for (const k of ["pitch", "lead", "bodyL", "bodyW", "span"])
    assert(html.includes(`class="tog autoSw" data-auto-key="${k}" role="switch"`), "autoSw " + k);
  assert(app.includes('b.querySelector(".swTxt").textContent = on ? "Auto" : "Manual"') &&
    app.includes('syncCtl(b, { on, cls: null, aria: "checked",') &&
    !app.includes('b.classList.toggle("manual"'), "Auto switches sync text + aria-checked");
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
  // five since Pin Numbers joined them (2026-12-24).
  assert.equal(html.split('class="tog" data-show=').length - 1, 5, "five layout switches kept");
  // Documented exception: the Package header Auto is a one-shot reset
  // ACTION (no on/off state), so it stays a plain button.
  assert(html.includes('id="cpResetAuto" data-tip="Reset All Custom Fields to Auto">Auto</button>'),
    "cpResetAuto stays an action button (decisions.md exception)");
});


await test("bundle: one button base — the .btn base + two size variants", () => {
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  assert.equal(html.split("btn btn--md navBtn").length - 1, 10,
    "ten nav buttons on the base (Import joined the set from the Share grid)");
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

await test("bundle: overlay Stretch/Custom fill the BODY box on 4-sided packages", () => {
  // Mingjie 2026-12-23: LM358 artwork on LQFP-32, Stretch at
  // Rotate 45 — the image rendered as a huge diamond overflowing
  // the body. Root cause: the fill modes filled the pin-BAND box
  // (760 x 1328 for LQFP-32) instead of the BODY box (the diamond's
  // bounding square, 760 x 760 at the body centre).
  const imgEl = svg => { const m = svg.match(/<image[^>]* x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)" preserveAspectRatio="([^"]*)"[^>]*transform="([^"]*)"/);
    return { x: +m[1], y: +m[2], w: +m[3], h: +m[4], par: m[5], transform: m[6] }; };
  const DATA = "data:image/webp;base64,AAAA";
  // The diamond premise (body = polygon, fill = its bounding
  // square) is the diamond step's; the rollout default is the
  // square, so this block pins orient 3. The square default's own
  // clip invariant is asserted at the end of the block.
  const mk = image => { const s = canonicalizeState({ part: "LM358", pkg: "LQFP-32",
    pins: Array.from({ length: 32 }, (_, i) => ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })),
    sets: [], image }); s.orient = 3; return s; };
  const bodyOf = svg => { const clip = svg.match(/<clipPath id="icClip">(.+?)<\/clipPath>/)[1];
    const rect = clip.match(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)"/);
    if (rect) return { x: +rect[1], y: +rect[2], w: +rect[3], h: +rect[4],
      cx: +rect[1] + rect[3] / 2, cy: +rect[2] + rect[4] / 2 };
    const p = clip.match(/<polygon points="([^"]+)"/)[1]
      .split(" ").map(pt => pt.split(",").map(Number));
    const xs = p.map(q => q[0]), ys = p.map(q => q[1]);
    return { x: Math.min(...xs), y: Math.min(...ys),
      w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys),
      cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2 }; };
  const rotCorners = (e, deg) => { const cx = e.x + e.w / 2, cy = e.y + e.h / 2,
      r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return [[e.x, e.y], [e.x + e.w, e.y], [e.x + e.w, e.y + e.h], [e.x, e.y + e.h]]
      .map(([px, py]) => [cx + (px - cx) * c - (py - cy) * s, cy + (px - cx) * s + (py - cy) * c]); };
  const base = renderSVG(mk({ data: DATA, fit: "stretch", rotate: 0 }));
  const B = bodyOf(base);
  assert(Math.abs(B.w - B.h) < 0.3, "LQFP diamond body is a square bbox");
  for (const deg of [0, 30, 45, 90]) {
    const e = imgEl(renderSVG(mk({ data: DATA, fit: "stretch", rotate: deg })));
    // Local frame: the element box IS the body box at every angle.
    assert(Math.abs(e.x - B.x) < 0.2 && Math.abs(e.y - B.y) < 0.2 &&
      Math.abs(e.w - B.w) < 0.2 && Math.abs(e.h - B.h) < 0.2 && e.par === "none",
      "Stretch " + deg + ": box = body box");
    // Rotated corners = the body box corners rotated about the
    // body centre (image corners on body corners, local frame).
    const want = rotCorners({ x: B.x, y: B.y, w: B.w, h: B.h }, deg);
    rotCorners(e, deg).forEach(([px, py], i) =>
      assert(Math.abs(px - want[i][0]) < 0.3 && Math.abs(py - want[i][1]) < 0.3,
        "Stretch " + deg + ": corner " + i + " on rotated body corner"));
    // The diamond body is inside the rotated fill at every angle
    // (its vertices lie on the fill's inscribed circle), so the
    // clipped visible image fills the body exactly: no underfill.
    const ccx = B.cx, ccy = B.cy;
    assert(Math.abs(e.x + e.w / 2 - ccx) < 0.2 && Math.abs(e.y + e.h / 2 - ccy) < 0.2,
      "Stretch " + deg + ": centred on the body centre");
  }
  // Custom derived from Stretch (scale = scaleY = 1, Move 0)
  // renders exactly the Stretch box at 45.
  const s45 = imgEl(renderSVG(mk({ data: DATA, fit: "stretch", rotate: 45 })));
  const c45 = imgEl(renderSVG(mk({ data: DATA, fit: "custom", scale: 1, scaleY: 1, rotate: 45 })));
  assert.deepEqual([c45.x, c45.y, c45.w, c45.h], [s45.x, s45.y, s45.w, s45.h],
    "Custom(1,1) at 45 = Stretch at 45 on LQFP");
  // Fit on the same part is byte-identical to the pre-fix geometry
  // (band-box reference, bd1ef02 factor): box 593.1 x 1036.4 at 45
  // for a 149x121 image — measured on the real page before the fix.
  const f45 = imgEl(renderSVG(mk({ data: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%22202%20192%20149%20121%22%3E%3C%2Fsvg%3E", fit: "fit", rotate: 45, iw: 149, ih: 121 })));
  assert(Math.abs(f45.w - 593.1) < 0.3 && Math.abs(f45.h - 1036.4) < 0.3,
    "Fit 45 on LQFP unchanged (band-box reference kept)");
  // 2-sided packages: fill box == band box == body box, so Stretch
  // at 0 is byte-identical (LM358 shipped example geometry).
  const dip = canonicalizeState(structuredClone(byPart("LM358")));
  const d0 = imgEl(renderSVG({ ...dip, image: { ...dip.image, fit: "stretch", rotate: 0 } }));
  const dipBody = bodyOf(renderSVG({ ...dip, image: { ...dip.image, fit: "stretch", rotate: 0 } }));
  assert(Math.abs(d0.x - dipBody.x) < 0.2 && Math.abs(d0.w - dipBody.w) < 0.2,
    "DIP Stretch box = body box (unchanged)");
  // Square default (rollout): the clip is the axis-aligned body
  // rect — exactly the bbox the pad landings span on all 4 edges.
  const sq = canonicalizeState({ part: "LM358", pkg: "LQFP-32",
    pins: Array.from({ length: 32 }, (_, i) => ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })),
    sets: [], image: { data: DATA, fit: "stretch", rotate: 0 } });
  const sqSvg = renderSVG(sq);
  const sqClip = bodyOf(sqSvg);
  const land = [...sqSvg.matchAll(/<polyline points="([\d.,\s-]+)" fill="none" stroke="[^"]*" stroke-width="2\.5"\/>/g)]
    .map(m => m[1].trim().split(/\s+/).map(p => p.split(",").map(Number)))
    .filter(p => p.length === 3).map(p => p[2]);
  assert(land.length >= 16, "square: fanout landings present");
  assert(Math.abs(sqClip.x - Math.min(...land.map(p => p[0]))) < 1.5 &&
         Math.abs(sqClip.y - Math.min(...land.map(p => p[1]))) < 1.5 &&
         Math.abs(sqClip.x + sqClip.w - Math.max(...land.map(p => p[0]))) < 1.5 &&
         Math.abs(sqClip.y + sqClip.h - Math.max(...land.map(p => p[1]))) < 1.5,
    "square: overlay clip = the body rect the pads span");
});

await test("bundle: package preview 60/40, compact cap 150, photo in Image preview", async () => {
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // 60/40 columns on desktop (Mingjie's 2/5 for the readouts,
  // prototype pkg-params-compact); the <=520px media query stays
  // 50/50 so narrow screens keep readout room. The row rule
  // explicitly un-caps the preview width
  assert(css.includes(".pkgPreviewRow{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr)"),
    "preview row is 60/40");
  assert(css.includes(".pkgPreviewRow #pkgPreview{margin:0!important;width:auto;max-width:none;display:flex;justify-content:center;align-items:center}"),
    "row rule sets max-width:none and centres the preview in its column");
  // the preview row has no label: it must not reserve the 68px label
  // column the labelled rows carry (a padding-left on the shared-width
  // rule was the live reservation — a blank strip left of the preview)
  assert(css.includes(".pkgPreviewRow{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:12px;align-items:center}"),
    "preview row rule carries no margin-left label reservation");
  assert(css.includes(".pkgPreviewRow{max-width:calc(var(--ctlMax) + 68px);box-sizing:border-box}"),
    "preview row shared-width rule carries no padding-left label reservation");
  assert(!css.includes(".pkgPreviewRow{max-width:calc(var(--ctlMax) + 68px);padding-left:68px"),
    "preview row label-column padding is gone");
  assert(css.includes(".ctlIndent{padding-left:68px;max-width:calc(var(--ctlMax) + 68px)"),
    "labelled indent rows keep their 68px label column");
  const mq = css.slice(css.indexOf("@media(max-width:520px)"));
  assert(mq.includes(".pkgPreviewRow{margin-left:0;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}"),
    "phone preview row is 50/50 too");
  // Compact recipe (prototype pkg-params-compact, Mingjie-approved):
  // height cap 260 -> 150 so the block shrinks (LM358 189 -> 152px,
  // Pico 141 -> 152px at the 60/40 split), the row's bottom margin
  // trims to 2px, and the readout list tightens (padding 1px,
  // line-height 1.25) so it never becomes the tall column
  assert(css.includes(".pkgPreviewRow #pkgPreview svg{width:auto;max-width:100%;height:auto;max-height:150px;margin:0 auto}"),
    "preview svg height cap is 150px, aspect-sized and centred by the row rule");
  assert(css.includes("details.step>.pkgPreviewRow{margin-bottom:2px!important}"),
    "preview row bottom margin trimmed to 2px");
  assert(css.includes("#pkgSizes{margin:0;font-size:12px;line-height:1.25;min-width:0}"),
    "readout list line-height tightened to 1.25");
  assert(css.includes("#pkgSizes>div{display:flex;justify-content:space-between;gap:10px;padding:1px 0;"),
    "readout rows padding tightened to 1px");
  assert(!css.includes("max-height:260px"), "old 260px cap gone");
  assert(!css.includes("max-height:190px"), "old 190px cap gone");
  // legacy bare #pkgPreview rules no longer carry the 170px cap
  assert(!/#pkgPreview\{[^}]*max-width:170px/.test(css),
    "no bare #pkgPreview rule carries max-width:170px");
  assert(!css.includes("max-width:150px"), "old 150px preview cap gone");
  // Image type: the preview embeds the part's photo (clipped to the
  // body rect); a package without a photo gains no <image>
  const imgState = canonicalizeState({ part: "Board", pkg: "Custom",
    pkgCustom: { pins: 4, bodyW: 53.4, bodyL: 68.6, span: 53.4, pitch: 2.54,
      lead: 0.64, type: "IMG" },
    pins: [1, 2, 3, 4].map(n => ({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] })),
    sets: [], image: { data: "data:image/webp;base64,AAAA", name: "board.webp" } });
  const prev = renderPackagePreview(imgState);
  assert(prev.includes("<image") && prev.includes('href="data:image/webp;base64,AAAA"'),
    "IMG preview shows the photo");
  assert(prev.includes('id="pkgPrevClip"'), "preview photo clipped to the body rect");
  const noPhoto = canonicalizeState({ ...imgState, image: null });
  assert(!renderPackagePreview(noPhoto).includes("<image"),
    "IMG preview without a photo has no <image>");
  const dip = canonicalizeState(structuredClone(byPart("LM358")));
  assert(!renderPackagePreview(dip).includes("<image"),
    "non-IMG preview unchanged (no <image>)");
});

await test("bundle: shared image transform — footprint photo rotated, chart footer gains the photo", async () => {
  const { footprintBox, pkgOf } = await import("../js/render.js");
  // Mingjie 2026-12-23 (live Arduino): the panel preview fitted the
  // photo by native aspect into the footprint frame (Length
  // horizontal) instead of using the chart's transform, so the
  // board faced 90° from the chart; the chart's own footprint had
  // no photo at all. Decision: ROTATE THE IMAGE, never re-measure —
  // one footprintPhoto placement (chart imageEl area call into the
  // transposed box + rotate(-90) about the body centre) serves the
  // panel preview AND the chart footer.
  const ard = canonicalizeState(structuredClone(byPart("Arduino Uno")));
  const box = footprintBox(pkgOf(ard), "IMG");
  const cx = box.left + box.bw / 2, cy = box.top + box.bh / 2;
  const prev = renderPackagePreview(ard);
  assert(prev.includes(`<g transform="rotate(-90 ${cx.toFixed(1)} ${cy.toFixed(1)})">`),
    "panel preview photo group rotates -90 about the body centre");
  // the placed <image> is the chart's area placement into the
  // transposed box: height-driven Fit -> height = box.bw (the
  // Length side), width follows the photo aspect (530x757)
  const pm = prev.match(/<image[^>]* x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)"/);
  assert(pm, "preview carries the photo <image>");
  const [, px, py, pw, ph] = pm.map(Number);
  assert(Math.abs(ph - box.bw) < 0.2 && Math.abs(pw - box.bw * 530 / 757) < 0.6,
    "preview photo placed by the chart's height-driven area fit (transposed box)");
  assert(Math.abs(py - (cy - box.bw / 2)) < 0.2 &&
         Math.abs(px - (cx - box.bh / 2 + (box.bh - pw) / 2)) < 0.6,
    "preview photo box is the transposed footprint box, same centre");
  // chart: the photo now appears TWICE (area + footer footprint),
  // the footer one under the same rotate(-90) group + its own clip
  const chart = renderSVG(ard);
  assert.equal((chart.match(/<image /g) || []).length, 2,
    "chart draws the photo in the area AND the footer footprint");
  assert(chart.includes('id="footImgClip"') &&
         chart.includes(`<g transform="rotate(-90 ${cx.toFixed(1)} ${cy.toFixed(1)})">`),
    "footer photo uses the shared footprintPhoto transform");
  // footprint hidden -> no footer photo (toggleable with the dims)
  const noFoot = renderSVG({ ...ard, showFootprint: false });
  assert.equal((noFoot.match(/<image /g) || []).length, 1,
    "footer photo follows the footprint toggle");
  // a flipped overlay stays consistent: the flip rides inside
  // imageEl on every surface (chart area, footer, panel preview)
  const flipped = canonicalizeState({ ...structuredClone(byPart("Arduino Uno")),
    image: { ...ard.image, flipX: true } });
  assert(renderPackagePreview(flipped).includes("scale(-1 1)"),
    "preview photo carries the Flip X transform");
  assert.equal((renderSVG(flipped).match(/scale\(-1 1\)/g) || []).length, 2,
    "chart area + footer photos both carry the Flip X transform");
  // IMG without a photo: no footer photo, no clip, previews as before
  const bare = canonicalizeState({ part: "Board", pkg: "Custom",
    pkgCustom: { pins: 4, bodyW: 53.4, bodyL: 68.6, span: 53.4, pitch: 2.54,
      lead: 0.64, type: "IMG" },
    pins: [1, 2, 3, 4].map(n => ({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] })),
    sets: [], image: null });
  assert(!renderSVG(bare).includes("footImgClip") &&
         !renderSVG(bare).includes("<image"),
    "IMG without a photo gains no footer <image>");
  // non-IMG parts never gain a footer photo
  assert(!renderSVG(canonicalizeState(structuredClone(byPart("LM358"))))
    .includes("footImgClip"), "non-IMG chart has no footprint photo");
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

await test("item A: per-side direction — sideDir model, legacy migration, chart untouched", async () => {
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // The retired model's helpers stay as the MIGRATION vocabulary:
  // the old package defaults decide what a pre-sideDir state with
  // no explicit pick meant (legacyDefaultOrder, format.js).
  assert.equal(defaultRightOrder({}), "natural", "normal package defaults Natural");
  assert.equal(defaultRightOrder({ img: true }), "reverse", "Image package defaults Reverse");
  assert.equal(defaultRightOrder({ header: { numbering: "odd-even" } }), "reverse",
    "odd/even header defaults Reverse");
  assert.equal(defaultRightOrder({ header: { numbering: "sequential" } }), "natural",
    "sequential header defaults Natural");
  assert.equal(effectiveRightOrder({ img: true }, "natural"), "natural",
    "an explicit user pick overrides the package default");
  assert.equal(effectiveRightOrder({}, undefined), "natural");
  // Real examples resolve to the stated legacy defaults
  const ch32 = canonicalizeState(structuredClone(byPart("CH32V003F4P6")));
  assert.equal(legacyDefaultOrder(ch32), "natural", "CH32 example legacy default Natural");
  const ard = canonicalizeState(structuredClone(byPart("Arduino Uno")));
  assert.equal(legacyDefaultOrder(ard), "reverse", "Arduino Image example legacy default Reverse");
  const pi = canonicalizeState(structuredClone(byPart("Raspberry Pi GPIO Pinout")));
  assert.equal(legacyDefaultOrder(pi), "reverse", "Pi odd/even header legacy default Reverse");
  assert.equal(ch32.sideDir, undefined, "no flips -> canonical carries no sideDir");
  assert.equal(ard.sideDir, undefined,
    "JSON/files never bake the Reverse default into sideDir");
  // Legacy migration through canonicalizeState: an explicit old
  // pick converts (reverse -> { right: "desc" }); the field retires.
  const picked = canonicalizeState({ ...structuredClone(ch32), rightOrder: "reverse" });
  assert.deepEqual(picked.sideDir, { right: "desc" }, "legacy reverse migrates to sideDir");
  assert.equal(picked.rightOrder, undefined, "rightOrder never survives canonicalize");
  assert.equal(canonicalizeState({ ...structuredClone(ch32), rightOrder: "natural" }).sideDir,
    undefined, "legacy natural migrates to no sideDir");
  assert.throws(() => canonicalizeState({ ...structuredClone(ch32), rightOrder: "sideways" }),
    /rightOrder/, "bogus rightOrder still rejected");
  assert.throws(() => canonicalizeState({ ...structuredClone(ch32), sideDir: { right: "up" } }),
    /sideDir/, "bogus sideDir value rejected");
  assert.throws(() => canonicalizeState({ ...structuredClone(ch32), sideDir: { middle: "desc" } }),
    /sideDir/, "bogus sideDir side rejected");
  // sideDir persistence: JSON v1 round-trip; an explicit sideDir in
  // a JSON file wins over a legacy rightOrder in the same file.
  assert.deepEqual(parseJsonV1(jsonV1Text(picked)).sideDir, { right: "desc" },
    "sideDir JSON round-trip");
  assert.deepEqual(canonicalizeState({ ...structuredClone(ch32),
    sideDir: { left: "desc", top: "desc" }, rightOrder: "natural" }).sideDir,
    { left: "desc", top: "desc" }, "explicit sideDir beats legacy rightOrder");
  // Codec: slot 26 bitmask (top 1, left 2, right 4, bottom 8).
  const flipped = pack(picked);
  assert.equal(flipped.length, 27, "slot 26 is the appended tuple slot");
  assert.equal(flipped[26], 4, "{ right: desc } packs to bit 4");
  assert.deepEqual(unpack(flipped).sideDir, { right: "desc" }, "slot 26 round-trip");
  const multi = pack(canonicalizeState({ ...structuredClone(ch32),
    sideDir: { top: "desc", bottom: "desc" } }));
  assert.equal(multi[26], 9, "{ top, bottom: desc } packs to bits 1+8");
  assert.equal(pack(ch32)[26], undefined,
    "Natural-default state, no flips -> no slot 26 written (link unchanged)");
  // Legacy links: slot 22 (decode-only now) still migrates — and
  // a present slot 22 suppresses the Reverse-default bake below,
  // so an explicit legacy pick always wins. (Built on the Arduino
  // tuple: slots <= 22 encode identically in both codec eras, and
  // a Reverse-default part is exactly where the bake could bite.)
  const legacy22 = pack(ard).slice(0, 23);
  legacy22[22] = 2;
  assert.deepEqual(unpack(legacy22).sideDir, { right: "desc" },
    "legacy slot 22 = reverse migrates to sideDir");
  legacy22[22] = 1;
  assert.equal(unpack(legacy22).sideDir, undefined,
    "legacy slot 22 = natural migrates to no sideDir (no bake over an explicit pick)");
  // Legacy links with NO order slots at all: a Reverse-default
  // package's old links baked the package trend (the editor used
  // to show it unflipped), so unpack bakes { right: "desc" }...
  assert.deepEqual(unpack(pack(ard).slice(0, 26)).sideDir, { right: "desc" },
    "slot-less Arduino link bakes the Reverse default");
  assert.equal(unpack(pack(ch32).slice(0, 26)).sideDir, undefined,
    "slot-less Natural-default link bakes nothing");
  // ...and a Reverse-default state WRITTEN by the new codec
  // carries slot 26 = 0 as the new-semantics marker, so its own
  // link round-trips to "no flips" instead of baking.
  const ardPacked = pack(ard);
  assert.equal(ardPacked.length, 27, "Reverse-default state writes the slot-26 marker");
  assert.equal(ardPacked[26], 0, "marker value 0 = no flips under the new semantics");
  assert.equal(unpack(ardPacked).sideDir, undefined, "marker prevents the legacy bake");
  // sideDir never reaches the chart: byte-identical renders, and
  // sideOrder (the chart order model, slot 16) is untouched.
  for (const base of [ch32, ard, pi]) {
    const plain = renderSVG(canonicalizeState(structuredClone(base)));
    const desc = renderSVG(canonicalizeState({ ...structuredClone(base),
      sideDir: { right: "desc", top: "desc" } }));
    assert.equal(plain, desc, base.part + ": chart byte-identical with sideDir set");
    assert.equal(canonicalizeState({ ...structuredClone(base),
      sideDir: { right: "desc" } }).sideOrder, base.sideOrder,
      base.part + ": sideOrder untouched by sideDir");
  }
  // Editor wiring (source guards; behaviour Playwright-verified):
  // the toggle header on every named group, the display flip in
  // one helper, drag commits translating displayed -> chart order.
  assert(js.includes('lbl.className = "pinSideName"') &&
    js.includes('btn.className = "pinDirBtn"') &&
    js.includes('txt.className = "pinDirText"') &&
    !js.includes("rightOrderCtl"),
    "toggle header built: fixed-width name cell, SVG toggle, direction text");
  assert(js.includes("function displayGroups()") &&
    js.includes("function sideDisplayFlipped(chartPins, key)") &&
    js.includes('R = [...R].reverse();') &&
    js.includes("sideDisplayFlipped(groups.find(g => g.key === key)?.pins, key)"),
    "display flip is one helper; both drag commits flip DOM sequences back to chart order");
  assert(js.includes("if (sideDisplayFlipped(g.pins, g.key)) items.reverse();"),
    "buildPins flips a flipped group's item sequence whole (gap cards travel with their pins)");
  // Fixed group order (Mingjie's ruling): Left -> Bottom ->
  // Right -> Top, in the editor groups AND the Orientation readout.
  assert(js.includes("const GROUP_ORDER = { L: 0, B: 1, R: 2, T: 3 };") &&
    js.includes('["left", "bottom", "right", "top"].filter(k => eff.has(k))'),
    "groups and readout share the fixed Left -> Bottom -> Right -> Top order");
  assert(css.includes(".pinSideHdr .pinSideName{flex:0 0 54px}") &&
    css.includes(".pinSideHdr .pinDirBtn.on{background:var(--ink)") &&
    !css.includes("rightOrderCtl"),
    "toggle column alignment + filled flipped state in CSS");
});

await test("side-group folding: viewer-preference state, chevron header, codec/chart exclusion", () => {
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const codec = fs.readFileSync(new URL("../js/codec.js", import.meta.url), "utf8");
  const format = fs.readFileSync(new URL("../js/format.js", import.meta.url), "utf8");
  // The folded set follows the pinSort viewer-preference pattern:
  // localStorage, keyed by side key, default all expanded.
  assert(js.includes('localStorage.getItem("pinFoldedSides")') &&
    js.includes('localStorage.setItem("pinFoldedSides", JSON.stringify([...foldedSides]))') &&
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
  // DOM (the drag commits read the DOM); a drag bundle's fold
  // class follows its destination group; adding to a folded
  // group unfolds it; the folded header itself is a drop target.
  assert(js.includes('foldBtn.className = "pinSideFold"') &&
    js.includes('h.className = "pinSideHdr" + (item.folded ? " folded" : "")') &&
    js.includes('el.classList.toggle("pinFoldedRow", sideFolded(destGrp))') &&
    js.includes("setSideFolded(item.key, false);") &&
    js.includes('card.classList.add("pinFoldedRow")') &&
    css.includes(".pinFoldedRow{display:none}") &&
    css.includes(".pinSideHdr .pinSideFold{") &&
    css.includes(".pinSideHdr.folded .pinSideFold svg{transform:rotate(-90deg)}"),
    "chevron header, DOM-kept hidden rows, add unfolds, bundle follows the destination fold");
});

await test("item B: cross-side pin drag (unequal split via sideOrder, gaps travel with the pin)", () => {
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  // Model: a COMPLETE sideOrder override now wins on a default-split
  // package too — that is what lets a cross-side drag keep an
  // unequal split. DIP-14 with pin 14 moved into the Left side:
  const dip = canonicalizeState(blankPart("DIP-14"));
  const dipPkg = pkgById("DIP-14");
  const dipNum = dip.pins.filter(p => p.n !== 0);
  const unequal = [[1, 2, 14, 3], [4, 5, 6, 7, 8, 9, 10, 11, 12, 13]];
  const sides = chartSides(dipPkg, dipNum, unequal);
  assert.deepEqual(sides.left.map(p => p.n), unequal[0],
    "complete override honoured on a default-split part (unequal split survives)");
  assert.deepEqual(sides.right.map(p => p.n), unequal[1]);
  // An INCOMPLETE override still falls through to the default split
  // (the pre-Item-B DIP behaviour the older test pins down).
  assert.deepEqual(chartSides(dipPkg, dipNum, [[2, 1], [3]]).left.map(p => p.n),
    [1, 2, 3, 4, 5, 6, 7], "incomplete override ignored, default split applies");
  // 4-sided packages: the sides are the perimeter derivation
  // (quadSides) — left 22..28,1..7 · right 21..15,14..8 on a
  // 28-pin part. A COMPLETE sideOrder wins there too (the
  // unify-move bundle: quad editor groups are these left/right
  // bands, so a quad drag writes the same override as any other
  // package); an incomplete one falls through to the derivation.
  const qfn = canonicalizeState(blankPart("QFN-28"));
  const qfnNum = qfn.pins.filter(p => p.n !== 0);
  const qfnDflt = chartSides(pkgById("QFN-28"), qfnNum);
  assert.deepEqual(qfnDflt.left.map(p => p.n),
    [22, 23, 24, 25, 26, 27, 28, 1, 2, 3, 4, 5, 6, 7],
    "QFN-28 default sides are the perimeter derivation (left)");
  assert.deepEqual(qfnDflt.right.map(p => p.n),
    [21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8],
    "QFN-28 default sides are the perimeter derivation (right)");
  const qfnMoved = chartSides(pkgById("QFN-28"), qfnNum,
    [[1, 2], [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28]]);
  assert.deepEqual(qfnMoved.left.map(p => p.n), [1, 2],
    "complete sideOrder honoured on a quad package");
  assert.equal(chartSides(pkgById("QFN-28"), qfnNum, [[1, 2], [3]]).left.length, 14,
    "incomplete sideOrder on a quad package falls back to the derivation");
  // The override round-trips through canonicalize / JSON / codec on
  // a default-split part, and the chart follows it.
  const withOrder = canonicalizeState({ ...structuredClone(dip), sideOrder: unequal });
  assert.deepEqual(withOrder.sideOrder, unequal, "canonical keeps the unequal override");
  assert.deepEqual(parseJsonV1(jsonV1Text(withOrder)).sideOrder, unequal, "JSON round-trip");
  assert.deepEqual(unpack(pack(withOrder)).sideOrder, unequal, "codec slot 16 round-trip");
  const svg = renderSVG(withOrder);
  assert(svg.startsWith("<svg") && !svg.includes("NaN"), "chart renders with the override");
  assert.notEqual(svg, renderSVG(dip), "chart actually follows the cross-side partition");
  // Commit wiring (source guards; behaviour Playwright-verified):
  // the flat-model branch writes the override exactly when the
  // split is unequal and clears it when a drag rebalances.
  assert(js.includes("if (leftNs.length !== Math.ceil(draggedTotal / 2))") &&
    js.includes("state.sideOrder = [leftNs, rightNs];") &&
    js.includes("else delete state.sideOrder;"),
    "commitRowDrag keeps an unequal split as sideOrder, clears it when balanced");
  // The dragged pin's gap cards move as one bundle with it and
  // adopt the drop group, so its gap lands on it in the new side.
  assert(js.includes("let bundle = [drag];") &&
    js.includes("s.dataset.gapFor === drag.dataset.n") &&
    js.includes("const destFlipped = sideDisplayFlipped(") &&
    js.includes("bundle = destFlipped ? [drag, ...gaps.reverse()] : [...gaps, drag];") &&
    js.includes("for (const el of bundle) el.dataset.group = destGrp;") &&
    js.includes("if (bundle.includes(card)) return;"),
    "dragover moves the pin's gap cards with it, ordered for the destination display, group adoption for the whole bundle");
});

await test("bundle: Library panel on the shared popup shell, viewport-clamped (Phase 2)", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  assert(js.includes('localStorage.getItem("libGroupBy")') &&
    js.includes('localStorage.setItem("libGroupBy", mode)') &&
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
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  const data = fs.readFileSync(new URL("../js/data.js", import.meta.url), "utf8");
  const render = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  // One side model: quadSides is the single perimeter derivation,
  // chartSides routes quad packages to it and honours a complete
  // sideOrder on them (no sides!==4 carve-out remains anywhere).
  assert(data.includes("export function quadSides(pkg, numbered)") &&
    data.includes("if (pkg.sides === 4) return quadSides(pkg, numbered);") &&
    !data.includes("pkg.sides !== 4"),
    "chartSides: quad derivation + complete-override, no quad carve-out");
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
  // Commit: quad drags write sideOrder (and clear it back at the
  // derived order); the flat-model and pkgDefinedSides branches
  // are untouched for the families that already used them.
  assert(app.includes('} else if (pkgOf(state)?.sides === 4) {') &&
    app.includes("const dflt = chartSides(pkgOf(state), act);"),
    "commitRowDrag: quad branch writes/clears sideOrder against the derivation");
  // A quad part with a complete sideOrder renders FOLLOWING it:
  // swapping two left-band pins changes the chart, and the
  // override round-trips through canonicalize/JSON/codec.
  // sideOrder is the two-band (diamond) override — at the square
  // steps the editor writes sideOrder4 instead — so this block
  // pins the classic diamond step (orient 1 since the rotation
  // fix; the override applies at k = 0, as it did at the old
  // orient 3).
  const qfn = canonicalizeState(blankPart("QFN-28"));
  qfn.orient = 1;
  const swapped = [[23, 22, 24, 25, 26, 27, 28, 1, 2, 3, 4, 5, 6, 7],
                   [21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8]];
  const withOrder = canonicalizeState({ ...structuredClone(qfn), sideOrder: swapped });
  withOrder.orient = 1;
  assert.deepEqual(withOrder.sideOrder, swapped, "canonical keeps a quad override");
  assert.deepEqual(parseJsonV1(jsonV1Text(withOrder)).sideOrder, swapped, "quad override JSON round-trip");
  assert.deepEqual(unpack(pack(withOrder)).sideOrder, swapped, "quad override codec round-trip");
  assert.notEqual(renderSVG(withOrder), renderSVG(qfn),
    "chart follows a quad sideOrder (drag is visible on the chart)");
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
  // Gap cluster in a gap card: content-sized fixed columns
  // (rows 2 digits / mm signed 2-decimal, each + its 34px unit
  // cell, the 22px + divider between) instead of flex:1
  // stretch, starting at the pin rows' function-block edge
  // (70px from the number column's divider). The popup sites
  // keep the stretching base .gapSeg rule.
  assert(css.includes(".gapCard .gapSeg{flex:0 1 auto;margin-left:70px;") &&
    css.includes("grid-template-columns:minmax(0,76px) 22px minmax(0,100px)}") &&
    css.includes(".gapSeg{grid-template-columns:minmax(0,1fr) 22px minmax(0,1.2fr);"),
    "gap cluster: content width + block-edge left space in cards, stretch kept in popups");
});

await test("bundle: empty-pin cleanup — beyond-count pins dropped only when empty (Mingjie 2026-12-23)", async () => {
  // Mingjie's principle: "if user defined 30 pins but accidentally
  // change to a 8 pin package, we should keep those pins and grey
  // them out. However, we should not keep all empty pins like all
  // the way to 144."
  const fnPin = n => ({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] });
  const emptyPin = n => ({ n, rows: [[]] });
  const mkPart = (pkg, pins) => canonicalizeState({
    ...structuredClone(GENERIC_EXAMPLE), pkg, pins });
  assert.equal(pinHasContent(fnPin(1)), true, "function block = content");
  assert.equal(pinHasContent(emptyPin(1)), false, "no blocks = empty");
  // (a) 30 content pins, package switched 32 -> 8: pins 9-30 are
  // KEPT (they render greyed); switching back makes all 30 live.
  let s = mkPart("TQFP-32-5x5", Array.from({ length: 30 }, (_, i) => fnPin(i + 1)));
  assert.equal(activePins(s).length, 30, "30 content pins live on TQFP-32");
  s = canonicalizeState({ ...s, pkg: "DIP-8" });
  assert.equal(s.pins.length, 30, "content pins 9-30 kept on DIP-8");
  assert.equal(activePins(s).length, 8, "only 8 live on DIP-8 (rest greyed)");
  s = canonicalizeState({ ...s, pkg: "TQFP-32-5x5" });
  assert.equal(activePins(s).length, 30, "all 30 live again back on TQFP-32");
  // (b) stray EMPTY pins numbered to 144 on a 32-pin package are
  // dropped on load — canonicalize, file and share-link paths.
  const stray = mkPart("TQFP-32-5x5",
    [...Array.from({ length: 32 }, (_, i) => i % 3 ? fnPin(i + 1) : emptyPin(i + 1)),
     ...Array.from({ length: 112 }, (_, i) => emptyPin(33 + i))]);
  assert.equal(stray.pins.length, 32, "empty pins 33-144 dropped");
  assert(!stray.pins.some(p => p.n > 32), "no pin entries beyond the count remain");
  assert(!parseJsonV1(jsonV1Text(stray)).pins.some(p => p.n > 32),
    "file round-trip keeps them dropped");
  const raw = structuredClone(GENERIC_EXAMPLE); raw.pkg = "TQFP-32-5x5";
  raw.pins = [...Array.from({ length: 32 }, (_, i) => fnPin(i + 1)),
              ...Array.from({ length: 112 }, (_, i) => emptyPin(33 + i))];
  const viaLink = await decodeState(await encodeState(raw));
  assert(!viaLink.pins.some(p => p.n > 32), "share link drops empty strays");
  // (c) empty pins WITHIN the count are untouched.
  const within = mkPart("DIP-8", Array.from({ length: 8 }, (_, i) => emptyPin(i + 1)));
  assert.equal(within.pins.length, 8, "within-count empty pins kept");
  // (d) a beyond-count pin whose only content is a gap or a comment
  // (or a gap override / custom number / spacer / badge) is KEPT.
  for (const extra of [{ gap: { rows: 1, mm: 0 } }, { gapSet: { rows: 0, mm: 0 } },
                       { gapList: [{ rows: 2, mm: 0 }] }, { num: "X" }]) {
    const kept = mkPart("DIP-8", [...Array.from({ length: 8 }, (_, i) => fnPin(i + 1)),
      { n: 9, rows: [[]], ...extra }]);
    assert(kept.pins.some(p => p.n === 9),
      "pin 9 with only " + Object.keys(extra)[0] + " kept");
  }
  for (const blk of [{ comment: "note" }, { spacer: true }, { badgeSpacer: true },
                     { badge: "G", cat: "Ground" },
                     { label: "F", cat: "GPIO", kind: "r" }]) {
    const kept = mkPart("DIP-8", [...Array.from({ length: 8 }, (_, i) => fnPin(i + 1)),
      { n: 9, rows: [[blk]] }]);
    assert(kept.pins.some(p => p.n === 9),
      "pin 9 with only a " + Object.keys(blk)[0] + " kept");
  }
  // (e) Pin 0 is exempt from the drop.
  const withEp = mkPart("SOP-8", [...Array.from({ length: 8 }, (_, i) => fnPin(i + 1)),
    { n: 0, rows: [[{ label: "GND", cat: "Ground" }]] }, emptyPin(40)]);
  assert(withEp.pins.some(p => p.n === 0), "Pin 0 kept");
  assert(!withEp.pins.some(p => p.n === 40), "empty stray beside Pin 0 still dropped");
  // Editor side: resizePins (the package-switch / count-change
  // funnel) applies the same rule, so the drop holds live in the
  // editor, not only on load/save.
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const rz = app.slice(app.indexOf("function resizePins"), app.indexOf("const snapPins"));
  assert(rz.includes("pinHasContent(p)") && rz.includes("p.n <= count"),
    "resizePins drops beyond-count empty pins on a switch");
});

await test("bundle: pins header icons — sort toggle (123 / Sides) + Remap/EP icon toggles", () => {
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  // Viewer preference only: localStorage pinSort in try/catch (the
  // openSection / panelW pattern); the word pinSort exists nowhere
  // in the state pipeline or the renderer, so it can never leak
  // into state, the JSON or a share link.
  assert(app.includes('localStorage.getItem("pinSort")') &&
    app.includes('localStorage.setItem("pinSort", pinSort)'),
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
  const pi = canonicalizeState(structuredClone(byPart("Raspberry Pi GPIO Pinout")));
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
  // rightOrder applies only in Sides order: the flip lives in the grouped
  // branch of displayGroups; the Number branch never consults it.
  assert(app.includes("function displayGroups()") &&
    app.includes('return pinGroups().map(g => !sideDisplayFlipped(g.pins, g.key)'),
    "right-side flip is L/R-only");
  // Grips: pin rows and gap cards arm only for L/R rows outside
  // Number mode; the trailing gap renders its inert grip when sorted.
  assert(app.includes('(item.key === "L" || item.key === "R") && !pinSortSorted()'),
    "pin-row grips inert in Number mode");
  assert(app.includes('(key === "L" || key === "R") && !pinSortSorted()'),
    "gap-card grips inert in Number mode");
  assert(app.includes("Trailing gap cannot be dragged in numeric order"),
    "trailing-gap grip inert in Number mode");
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
  assert(app.includes('{ hidden: !(ep || hasPin0), on: !!state.ep, aria: "pressed" }'),
    "EP icon hides itself (no wrap span) when there is nothing to show");
  assert(app.includes('state.ep = $("epToggle").getAttribute("aria-pressed") !== "true";'),
    "EP click handler reads aria-pressed");
});

await test("bundle: mobile popups — ears pointer-only, actions in the one popup, strict centring, 350 floor", () => {
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  // margin by the centring math, internal scroll).
  assert(app.includes("const vw = vv?.width ?? innerWidth, vh = vv?.height ?? innerHeight;") &&
    app.includes("if (vw <= 600) {") &&
    app.includes('popupEl.style.maxWidth = (vw - 16) + "px";') &&
    app.includes('popupEl.style.left = (vx + Math.max(8, (vw - w) / 2)) + "px";') &&
    app.includes('popupEl.style.top = (vy + Math.max(8, (vh - h) / 2)) + "px";'),
    "positionPopup centres strictly on both axes of the visual viewport at <=600px");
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

await test("rollout: orientation zero point + sides/orient codec round-trips", async () => {
  // The rollout zero point: a quad's absence pose is the SQUARE
  // with pin 1 on the bottom (step 0, k = 3); a 2-side IC's
  // absence pose is its classic render, labelled 90° (step 1).
  const stm = canonicalizeState(structuredClone(byPart("STM32F103C8T6")));
  const stmPkg = pkgOf(stm);
  assert.deepEqual(orientOf(stmPkg, {}), { steps: 0, deg: 0, quad: true, family: "square", k: 3 },
    "quad absence = step 0, square, k=3");
  assert.deepEqual(orientOf(stmPkg, { orient: 1 }), { steps: 1, deg: 45, quad: true, family: "diamond", k: 0 },
    "quad step 1 = the classic diamond, labelled 45° (rotation fix: one CW anchor)");
  assert.deepEqual(orientOf(stmPkg, { orient: 3 }), { steps: 3, deg: 135, quad: true, family: "diamond", k: 1 },
    "quad step 3 = the 135° diamond, k = 1 (was k = 0 before the fix)");
  const lm = canonicalizeState(structuredClone(byPart("LM358")));
  assert.deepEqual(orientOf(pkgOf(lm), {}), { steps: 1, deg: 90, quad: false, family: "flat", k: 0 },
    "2-side absence = step 1, labelled 90°, classic pose");
  assert.equal(orientDefault(stmPkg), 0, "quad default step 0");
  assert.equal(orientDefault(pkgOf(lm)), 1, "2-side default step 1");
  // Round-trips: link codec + JSON keep sides / orient /
  // sideOrder4 / sidePins4 exactly.
  const fields = s => ({ sides: s.sides ?? null, orient: s.orient ?? null,
    sideOrder4: s.sideOrder4 ?? null, sidePins4: s.pkgCustom?.sidePins4 ?? null });
  const cases = [];
  const c1 = structuredClone(stm); c1.sides = ["left", "right", "bottom"]; c1.orient = 6; cases.push(canonicalizeState(c1));
  const c2 = structuredClone(stm); c2.orient = 3; cases.push(canonicalizeState(c2));
  cases.push(canonicalizeState(structuredClone(byPart("ESP32-WROOM-32"))));
  const c4 = structuredClone(lm); c4.orient = 2; cases.push(canonicalizeState(c4));
  const c5 = structuredClone(stm); c5.sides = ["bottom"]; cases.push(canonicalizeState(c5));
  const c6 = structuredClone(stm); c6.sides = ["left", "right"]; cases.push(canonicalizeState(c6));
  const c7 = structuredClone(stm); c7.orient = 2; cases.push(canonicalizeState(c7));
  const c8 = structuredClone(stm); c8.sides = ["left", "right"]; c8.orient = 2; cases.push(canonicalizeState(c8));
  for (const [i, s] of cases.entries()) {
    assert.deepEqual(fields(unpack(pack(s))), fields(s), "case " + i + ": codec round-trip");
    assert.deepEqual(fields(parseJsonV1(jsonV1Text(s))), fields(s), "case " + i + ": JSON round-trip");
    const back = await decodeState(await encodeState(s));
    assert.deepEqual(fields(back), fields(s), "case " + i + ": share-link round-trip");
  }
  // ESP32 migration shape (design v3): sidePins4 with the bottom
  // band populated, pin 39 present as Pin 0, 39 pins total.
  const esp = byPart("ESP32-WROOM-32");
  assert.deepEqual(esp.pkgCustom.sidePins4.bottom, [15, 16, 17, 18, 19, 20, 21, 22, 23, 24],
    "ESP32 bottom band = pins 15-24");
  assert.deepEqual(esp.pkgCustom.sidePins4.left, Array.from({ length: 14 }, (_, i) => i + 1), "ESP32 left band");
  assert.deepEqual(esp.pkgCustom.sidePins4.right, Array.from({ length: 14 }, (_, i) => 38 - i), "ESP32 right band");
  assert.equal(esp.pins.length, 39, "ESP32 has 39 pins (38 + Pin 0)");
  assert(esp.pins.some(p => p.n === 0), "ESP32 carries Pin 0");
  assert.deepEqual(esp.sides, ["left", "right", "bottom"], "ESP32 stored sides L+R+B");
  // The class-default storage rule (Mingjie's quad ruling,
  // 2026-12-23): a square-family quad stores a selection only
  // when it differs from ALL FOUR sides — an explicit
  // { left, right } survives canonicalize and every round-trip
  // above, and explicit all-four collapses back to the absence.
  // Non-quads keep the historic rule exactly: { left, right }
  // is the absence, any other stored selection is kept.
  assert.deepEqual(cases[5].sides, ["left", "right"],
    "quad explicit {L,R} is a stored selection, not the default (c6)");
  assert.equal(cases[6].sides, undefined,
    "rotated quad, no selection: stays absent — its link filler is the all-four mask (c7)");
  assert.deepEqual(cases[7].sides, ["left", "right"],
    "rotated quad's explicit {L,R} (a real slot-24 mask 6) is not the filler (c8)");
  const stmAll4 = structuredClone(stm); stmAll4.sides = ["top", "left", "right", "bottom"];
  assert.equal(canonicalizeState(stmAll4).sides, undefined,
    "quad explicit all-four = the default, stored as absence");
  const lmSides = structuredClone(lm); lmSides.sides = ["left", "right"];
  assert.equal(canonicalizeState(lmSides).sides, undefined,
    "non-quad {L,R} still decodes to the absence");
  const lmAll = structuredClone(lm); lmAll.sides = ["top", "left", "right", "bottom"];
  assert.deepEqual(canonicalizeState(lmAll).sides, ["top", "left", "right", "bottom"],
    "non-quad stored selection kept as stored");
});

await test("rotation fix: CW anchor, L=W rule, straight leaders, upright numbers, footprint transposition", () => {
  // L=W rule: a rectangular quad (Custom QFP 7 x 5) has no 45°
  // steps — a stored diamond step migrates DOWN to the preceding
  // square step on load (45 -> 0 = the default, field dropped;
  // 135 -> 90; 225 -> 180; 315 -> 270), and orientOf clamps the
  // same way for in-memory states. A square quad keeps all 8.
  const rect = { part: "RECT32", pkg: "Custom",
    pkgCustom: { type: "QFP", pins: 32, bodyW: 5, bodyL: 7, span: 9, pitch: 0.5, lead: 0.22 },
    pins: Array.from({ length: 32 }, (_, i) => ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })),
    sets: [] };
  const mig = s => canonicalizeState({ ...structuredClone(rect), orient: s }).orient ?? 0;
  assert.deepEqual([1, 3, 5, 7].map(mig), [0, 2, 4, 6], "rectangular quad: diamond steps migrate down on load");
  assert.deepEqual([0, 2, 4, 6].map(mig), [0, 2, 4, 6], "rectangular quad: square steps untouched");
  const rectState = canonicalizeState(structuredClone(rect));
  assert.deepEqual(orientOf(pkgOf(rectState), { orient: 1 }),
    { steps: 0, deg: 0, quad: true, family: "square", k: 3 },
    "orientOf clamps a diamond step on a rectangular quad to the preceding square step");
  const sq = { ...structuredClone(rect), pkgCustom: { ...rect.pkgCustom, bodyW: 7, bodyL: 7 } };
  assert.equal(canonicalizeState({ ...sq, orient: 1 }).orient, 1, "square quad keeps its diamond step");
  // Footprint transposition (D4): odd footTurns swap the drawn
  // body W/L — the RECT footprint box ratio follows the rule.
  const rp = pkgOf(rectState);
  const ratio = t => { const b = footprintBox(rp, rp.id, t); return b.bw / b.bh; };
  assert(Math.abs(ratio(0) - 7 / 5) < 0.01 && Math.abs(ratio(3) - 5 / 7) < 0.01,
    "footprint box transposes at odd footTurns (7/5 <-> 5/7)");
  // D3 + upright numbers on the STM32 default (square, all four
  // sides): every leader segment is axis-aligned, and every T/B
  // band number text carries the +90 counter-rotation that keeps
  // it upright inside the -90 band group.
  const stm = canonicalizeState(structuredClone(byPart("STM32F103C8T6")));
  const svg = renderSVG(stm);
  const segs = [];
  for (const m of svg.matchAll(/<polyline points="([^"]+)"[^>]*stroke-width="2\.5"\/>/g)) {
    const pts = m[1].trim().split(/\s+/).map(p => p.split(",").map(Number));
    for (let i = 0; i + 1 < pts.length; i++) segs.push([pts[i], pts[i + 1]]);
  }
  assert(segs.length > 0 &&
    segs.every(([a, b]) => Math.abs(a[0] - b[0]) <= 0.5 || Math.abs(a[1] - b[1]) <= 0.5),
    "square pose: no diagonal leader segments");
  const tbTexts = [...svg.matchAll(/<text[^>]*transform="rotate\(90 [^"]*"[^>]*>(\d+)<\/text>/g)];
  assert(tbTexts.length === 24,
    "T/B band pin numbers counter-rotated upright (24 texts)");
});

await test("rollout: quad default is square with pin 1 on the bottom; LM358 degrees", () => {
  const leadOrder = svg => (svg.match(/data-lead-y="([^"]*)"/)[1]).split(",").map(s => +s.split(":")[0]);
  const stm = canonicalizeState(structuredClone(byPart("STM32F103C8T6")));
  const svg = renderSVG(stm);
  // Since Mingjie's ruling (2026-12-23) the default selection is
  // ALL FOUR sides (pinned in the ruling test below): pin 1 heads
  // the BOTTOM band — it sits on the bottom edge, first in band
  // order — and the left band heads at pin 37.
  const bands = chartBands(pkgOf(stm), activePins(stm).filter(p => p.n !== 0), stm);
  assert.deepEqual(bands.bottom.map(p => p.n),
    Array.from({ length: 12 }, (_, i) => i + 1),
    "STM32 default: bottom band = pins 1-12, pin 1 at its head");
  assert.equal(leadOrder(svg)[0], 37,
    "STM32 default: left band heads at pin 37 (four bands drawn)");
  assert(svg.includes("rotate(0 "), "STM32 marking upright at the square default");
  // LM358 (2-side): absence == step 1 (90°) byte-identical; the
  // other steps are the turned poses.
  const lm = canonicalizeState(structuredClone(byPart("LM358")));
  const classic = renderSVG(lm);
  assert.equal(renderSVG({ ...structuredClone(lm), orient: 1 }), classic, "LM358 absence = 90° step, byte-identical");
  assert.deepEqual(leadOrder(renderSVG({ ...structuredClone(lm), orient: 3 })),
    [5, 6, 7, 8, 4, 3, 2, 1], "LM358 at 270°: bands swapped end for end");
  assert.notEqual(renderSVG({ ...structuredClone(lm), orient: 0 }), classic, "LM358 at 0° turns the part");
  assert.notEqual(renderSVG({ ...structuredClone(lm), orient: 2 }), classic, "LM358 at 180° turns the part");
});

await test("unification completion: headers rotate like every other part (2026-12-24)", async () => {
  // Mingjie (2026-12-24 01:04): "connector cannot rotate, it
  // doesn't have the degree dropdown. I thought it's part of the
  // unification." It is now: a header is a flat part in the ONE
  // orientation system — orientOf gives it the 90° steps, the
  // class default (absence) is step 1 (90°, k = 0, the classic
  // pose every existing header file/link renders), and the
  // degree list shows for it. The two carve-outs are gone.
  const dataSrc = fs.readFileSync(new URL("../js/data.js", import.meta.url), "utf8");
  const appSrc = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert(!dataSrc.includes("if (pkg?.header) return { steps: 0"),
    "orientOf no longer fixes headers at k = 0");
  assert(!appSrc.includes("degSel.hidden = !!pkg?.header"),
    "the degree list no longer hides for headers");
  assert(appSrc.includes("new Set(SIDE_KEYS.filter(k => bands[k].length))"),
    "pinGroups takes a 1-row header's group selection from the resolved bands, not the stored pick");
  const pi = canonicalizeState(structuredClone(byPart("Raspberry Pi GPIO Pinout")));
  const piPkg = pkgOf(pi);
  assert.equal(piPkg.header.rows, 2, "Pi GPIO is a 2-row header");
  assert.deepEqual(orientOf(piPkg, {}),
    { steps: 1, deg: 90, quad: false, family: "flat", k: 0 },
    "header absence = step 1 (90°), k = 0 — the classic pose");
  assert.deepEqual([0, 1, 2, 3].map(s => orientOf(piPkg, { orient: s }).k), [3, 0, 1, 2],
    "header steps map to k exactly like every flat part");
  assert.equal(orientDefault(piPkg), 1, "header default step is 1");
  // Fixtures: a 2x8 odd-even header, its sequential twin, a 1x8
  // header (sequential), and a 2x8 socket — all derived from the
  // Pi part's header config, the suite's usual header source.
  const mkHdr = (rows, positions, extra = {}) => {
    const s = structuredClone(pi); s.part = "HDRT";
    s.pkgCustom.header = { ...s.pkgCustom.header, rows, positions, ...extra };
    s.pkgCustom.pins = rows * positions; s.pins = s.pins.slice(0, rows * positions);
    return canonicalizeState(s);
  };
  const hdr2 = mkHdr(2, 8), hdr2seq = mkHdr(2, 8, { numbering: "sequential" }),
    hdr1 = mkHdr(1, 8, { numbering: "sequential" }),
    sock2 = mkHdr(2, 8, { kind: "socket" });
  // ---- Migration: legacy header states render byte-identical.
  // A legacy state is one the pre-change site could write: no
  // orient field (headers could not store one), for a 1-row
  // header possibly the single Left/Right pick. Absence decodes
  // to step 1 and renders the classic pose; the codec and JSON
  // round-trips of those states are render-preserving.
  const hdr1L = structuredClone(hdr1); hdr1L.sides = ["left"];
  const hdr1R = structuredClone(hdr1); hdr1R.sides = ["right"];
  for (const [nm, s] of [["pi", pi], ["hdr2", hdr2], ["hdr2seq", hdr2seq],
      ["hdr1", hdr1], ["hdr1L", canonicalizeState(hdr1L)],
      ["hdr1R", canonicalizeState(hdr1R)], ["sock2", sock2]]) {
    assert.equal(s.orient, undefined, nm + ": fixture carries no orient field");
    const classic = renderSVG(s);
    assert.equal(renderSVG({ ...structuredClone(s), orient: 1 }), classic,
      nm + ": explicit step 1 = the absence pose, byte-identical");
    assert.equal(renderSVG(unpack(pack(s))), classic, nm + ": codec round-trip renders identical");
    assert.equal(renderSVG(parseJsonV1(jsonV1Text(s))), classic, nm + ": JSON round-trip renders identical");
    const back = await decodeState(await encodeState(s));
    assert.equal(back.orient, undefined, nm + ": legacy link decodes with no orient");
    assert.equal(renderSVG(back), classic, nm + ": legacy link renders the classic pose");
  }
  assert.notEqual(renderSVG(canonicalizeState(hdr1L)), renderSVG(hdr1),
    "the 1-row Left pick is a different pose from the Right default");
  // A stored non-default step survives every round-trip.
  for (const step of [0, 2, 3]) {
    const s = { ...structuredClone(hdr2), orient: step };
    assert.equal(unpack(pack(s)).orient, step, "codec keeps header orient " + step);
    assert.equal(parseJsonV1(jsonV1Text(canonicalizeState(s))).orient, step,
      "JSON keeps header orient " + step);
    assert.equal(renderSVG(unpack(pack(s))), renderSVG(s),
      "rotated header renders identical after codec round-trip, step " + step);
  }
  // ---- Band assignments: the columns turn with the part.
  const bandsOf = s => { const b = chartBands(pkgOf(s),
    activePins(s).filter(p => p.n !== 0), s);
    return b && Object.fromEntries(SIDE_KEYS.map(k => [k, b[k].map(p => p.n)])); };
  const seq = (a, b) => Array.from({ length: Math.abs(b - a) + 1 },
    (_, i) => a + Math.sign(b - a) * i);
  assert.equal(bandsOf(hdr2), null, "hdr2 at the default step stays on the two-band path");
  assert.deepEqual(bandsOf({ ...hdr2, orient: 2 }),
    { top: seq(15, 1).filter(n => n % 2), left: [], right: [], bottom: seq(16, 2).filter(n => !(n % 2)) },
    "hdr2 at 180°: top band = left column reversed, bottom = right column reversed");
  assert.deepEqual(bandsOf({ ...hdr2, orient: 0 }),
    { top: seq(2, 16).filter(n => !(n % 2)), left: [], right: [], bottom: seq(1, 15).filter(n => n % 2) },
    "hdr2 at 0°: bottom band = left column forward (pin 1 on the bottom edge)");
  assert.deepEqual(bandsOf({ ...hdr2, orient: 3 }),
    { top: [], left: seq(16, 2).filter(n => !(n % 2)), right: seq(15, 1).filter(n => n % 2), bottom: [] },
    "hdr2 at 270°: the columns swap sides end for end");
  // 1-row: the single part-frame side (the stored pick) turns
  // with the part — one occupied chart side per step, its order
  // following the turn.
  const hdr1At = (pick, step) => {
    const s = structuredClone(hdr1); if (pick) s.sides = [pick];
    if (step !== 1) s.orient = step; return bandsOf(canonicalizeState(s)); };
  const one = (side, arr) => Object.fromEntries(SIDE_KEYS.map(k => [k, k === side ? arr : []]));
  assert.deepEqual(hdr1At(null, 1), one("right", seq(1, 8)), "1-row default: row on the right, 1-8 down");
  assert.deepEqual(hdr1At("left", 1), one("left", seq(1, 8)), "1-row Left pick: row on the left, 1-8 down");
  assert.deepEqual(hdr1At(null, 0), one("top", seq(1, 8)), "1-row default at 0°: row across the top, 1-8");
  assert.deepEqual(hdr1At(null, 2), one("bottom", seq(8, 1)), "1-row default at 180°: row across the bottom, reversed");
  assert.deepEqual(hdr1At("left", 0), one("bottom", seq(1, 8)), "1-row Left pick at 0°: row across the bottom, 1-8");
  assert.deepEqual(hdr1At("left", 3), one("right", seq(8, 1)), "1-row Left pick at 270°: row on the right, reversed");
  // The effective selection of a rotated 2-row header names the
  // pair its columns sit on — never phantom sides.
  assert.deepEqual([...selSidesOf({ ...hdr2, orient: 2 }, piPkg)].sort(), ["bottom", "top"],
    "selSidesOf clamps a rotated 2-row header to the top/bottom pair");
  // Editor groups follow the same bands (fixed L->B->R->T order
  // is the editor's own sort; membership is chartBands').
  assert(editorBands({ ...hdr2, orient: 2 }).top.length === 8 &&
    editorBands({ ...hdr2, orient: 2 }).bottom.length === 8,
    "editor groups at 180° are the top/bottom bands");
  assert.equal(editorBands(hdr2), null, "editor groups at the default step use the two-band grouping");
  // ---- Rendered geometry: posts, leaders, pin 1, per step.
  const postsOf = svg => [...svg.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)" fill="[^"]*" stroke="#8a6d1f" stroke-width="2"\/>/g)]
    .map(m => ({ cx: +m[1] + +m[3] / 2, cy: +m[2] + +m[4] / 2 }));
  const circlesOf = svg => {
    const plain = svg.replace(/<g data-band4="[TB]"[^>]*>[\s\S]*?<\/g>/g, "");
    const out = [...plain.matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)" r="24"[^>]*\/><text x="[\d.-]+" y="[\d.-]+"[^>]*>(\d+)<\/text>/g)]
      .map(m => ({ cx: +m[1], cy: +m[2], n: +m[3] }));
    for (const g of svg.matchAll(/<g data-band4="[TB]" transform="translate\(([\d.-]+) ([\d.-]+)\) rotate\(-90\)">([\s\S]*?)<\/g>/g))
      for (const m of g[3].matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)" r="24"[^>]*\/><text[^>]*>(\d+)<\/text>/g))
        out.push({ cx: +g[1] + +m[2], cy: +g[2] - +m[1], n: +m[3] });
    return out;
  };
  const leadersOf = svg => [...svg.matchAll(/<polyline points="([^"]+)" fill="none" stroke="[^"]*" stroke-width="2\.5"\/>/g)]
    .map(m => m[1].trim().split(/\s+/).map(p => p.split(",").map(Number)));
  const bodyOf = (svg, posts) => {
    let best = null;
    for (const m of svg.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)" fill="[^"]*"[^>]*\/>/g)) {
      const r = { x: +m[1], y: +m[2], w: +m[3], h: +m[4] };
      if (posts.every(p => p.cx >= r.x - 1 && p.cx <= r.x + r.w + 1 &&
          p.cy >= r.y - 1 && p.cy <= r.y + r.h + 1) &&
          (!best || r.w * r.h < best.w * best.h)) best = r;
    }
    return best;
  };
  // The pin-1 marker's corner, clockwise from the classic pose:
  // step 1 TL, step 2 TR, step 3 BR, step 0 BL.
  const cornerAt = { 0: "BL", 1: "TL", 2: "TR", 3: "BR" };
  for (const [nm, mk] of [["hdr2", hdr2], ["pi", pi], ["hdr1", hdr1]]) {
    for (const step of [0, 1, 2, 3]) {
      const s = step === 1 ? mk : { ...structuredClone(mk), orient: step };
      const svg = renderSVG(s), posts = postsOf(svg),
        circles = circlesOf(svg), leaders = leadersOf(svg), body = bodyOf(svg, posts);
      const n = s.pkgCustom.header.rows * s.pkgCustom.header.positions;
      assert.equal(posts.length, n, `${nm} step ${step}: one post per pin`);
      assert.equal(leaders.length, n, `${nm} step ${step}: one leader per pin`);
      for (const pts of leaders) {
        const circ = circles.find(c => Math.abs(c.cx - pts[0][0]) < 0.6 && Math.abs(c.cy - pts[0][1]) < 0.6);
        assert(circ, `${nm} step ${step}: leader starts on its number circle`);
        const [ex, ey] = pts[pts.length - 1];
        if (step === 1 || step === 3)
          assert(posts.some(p => Math.abs(p.cx - ex) < 0.6 && Math.abs(p.cy - ey) < 0.6),
            `${nm} step ${step}: pin ${circ.n}'s leader ends on its post`);
        else {
          assert(Math.abs(ey - body.y) < 0.6 || Math.abs(ey - (body.y + body.h)) < 0.6,
            `${nm} step ${step}: pin ${circ.n}'s leader ends on the body edge`);
          assert(posts.some(p => Math.abs(p.cx - ex) < 0.6),
            `${nm} step ${step}: pin ${circ.n} has its post at its band position`);
        }
      }
      const mkM = svg.match(/<path d="M([\d.-]+) ([\d.-]+) h-?26 l-?26 -?26 Z|<path d="M([\d.-]+) ([\d.-]+) h-?26 l-?26 26 Z|<path d="M([\d.-]+) ([\d.-]+) h26 l-26 -?26 Z|<path d="M([\d.-]+) ([\d.-]+) h26 l-26 26 Z/);
      assert(mkM, `${nm} step ${step}: pin-1 marker drawn`);
      const [mx, my] = [+(mkM[1] || mkM[3] || mkM[5] || mkM[7]), +(mkM[2] || mkM[4] || mkM[6] || mkM[8])];
      const corner = (my < body.y + body.h / 2 ? "T" : "B") + (mx < body.x + body.w / 2 ? "L" : "R");
      assert.equal(corner, cornerAt[step], `${nm} step ${step}: pin-1 marker in the ${cornerAt[step]} corner`);
      // Pin 1's post is the post nearest that corner.
      const bands = bandsOf(s), side = SIDE_KEYS.find(k => bands?.[k]?.includes(1)) ||
        (editorSides(s).left.some(p => p?.n === 1) ? "left" : "right");
      const idx = (bands ? bands[side] : editorSides(s)[side].filter(Boolean).map(p => p.n)).indexOf(1);
      const p1 = step === 1 || step === 3
        ? posts.find(p => { const c1 = circles.find(c => c.n === 1);
            const l1 = leaders.find(q => Math.abs(q[0][0] - c1.cx) < 0.6 && Math.abs(q[0][1] - c1.cy) < 0.6);
            return Math.abs(p.cx - l1[l1.length - 1][0]) < 0.6 && Math.abs(p.cy - l1[l1.length - 1][1]) < 0.6; })
        : posts[(side === "bottom" ? bands.top.length : 0) + idx];
      const dMin = Math.min(...posts.map(p => Math.hypot(p.cx - mx, p.cy - my)));
      assert(Math.abs(Math.hypot(p1.cx - mx, p1.cy - my) - dMin) < 0.6,
        `${nm} step ${step}: pin 1's post is nearest the marker corner`);
    }
    // The body transposes: wider than tall at 0°/180°, taller
    // than wide at 90°/270°.
    const b1 = bodyOf(renderSVG(mk), postsOf(renderSVG(mk)));
    const b0 = bodyOf(renderSVG({ ...structuredClone(mk), orient: 0 }), postsOf(renderSVG({ ...structuredClone(mk), orient: 0 })));
    assert(b1.h > b1.w && b0.w > b0.h, nm + ": body transposes with the orientation");
  }
});


await test("rollout: EP placement — bottom-band rule: Pin 0 first in a populated bottom band, centred fallback otherwise", () => {
  const vb = svg => svg.match(/<svg[^>]*viewBox="(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)"/).slice(1).map(Number);
  // The bottom band's two groups (parts, then number glyphs) in
  // document order; glyph texts are the band's numbers in entry
  // order, parts rects its row strips in the band's local frame.
  // (Balanced extraction: a band group can nest <g> elements.)
  const bandB = svg => {
    const out = [];
    let idx = 0;
    while (true) {
      const i = svg.indexOf('<g data-band4="B"', idx);
      if (i < 0) break;
      const tr = svg.slice(i).match(/transform="translate\(([-\d.]+) [-\d.]+\) rotate\(-90\)"/);
      let depth = 0, j = i;
      while (j < svg.length) {
        if (svg.startsWith("<g ", j) || svg.startsWith("<g>", j)) depth++;
        else if (svg.startsWith("</g>", j)) { depth--; if (!depth) break; }
        j++;
      }
      out.push({ ox: +tr[1], body: svg.slice(i, j + 4) });
      idx = j + 4;
    }
    return out;
  };
  const glyphNums = g => [...g.body.matchAll(/<circle cx="([-\d.]+)" cy="([-\d.]+)"[^>]*\/><text[^>]*>([^<]*)<\/text>/g)]
    .map(m => ({ n: m[3], cx: g.ox + +m[2] }));
  // ESP32: the bottom band HAS pins -> Pin 0 is the band's first
  // entry (Mingjie 2026-12-24: "place it on the left of the left
  // most one on bottom, the same vertical style; the band and
  // block should be always the same as other pins"). No fallback
  // strip, no data-pin0 group at all.
  const esp = canonicalizeState(structuredClone(byPart("ESP32-WROOM-32")));
  const eSvg = renderSVG(esp);
  assert(!eSvg.includes("data-pin0-band") && !eSvg.includes("data-pin0-circle"),
    "ESP32: no fallback pin-0 group when the bottom band carries pins");
  const [eParts, eGlyphs] = bandB(eSvg);
  const eNums = glyphNums(eGlyphs);
  assert.equal(eNums[0].n, "0", "ESP32: pin 0 is the bottom band's first entry");
  assert(eNums[0].cx < eNums[1].cx, "ESP32: pin 0 left of the leftmost bottom pin");
  assert(eParts.body.includes(">GND</text>"), "ESP32: pin 0's GND block draws in the band");
  // The EP entry's row strip is the same rect construction as
  // its neighbour's (same x/width in the band's local frame).
  const eRects = [...eParts.body.matchAll(/<rect x="([-\d.]+)" y="([-\d.]+)" width="([-\d.]+)" height="([-\d.]+)"/g)]
    .filter(r => +r[4] === 68);
  assert(eRects.length >= 2 && eRects[0][1] === eRects[1][1] && eRects[0][3] === eRects[1][3],
    "ESP32: pin 0's band strip matches its neighbours'");
  // CH592F at the default: all four sides in effect, the bottom
  // band HAS pins (1-7) — same rule, pin 0 first in the band.
  const q = canonicalizeState(structuredClone(byPart("CH592F")));
  const qSvg = renderSVG(q);
  assert(!qSvg.includes("data-pin0-band"), "CH592F default: no fallback pin-0 strip");
  const [, qGlyphs] = bandB(qSvg);
  const qNums = glyphNums(qGlyphs);
  assert.deepEqual(qNums.map(x => x.n).slice(0, 2), ["0", "1"],
    "CH592F default: pin 0 first in the bottom band, left of pin 1");
  assert(qNums[0].cx < qNums[1].cx, "CH592F default: pin 0 at the band's left end");
  // At 180° (orient 2) the chart's bottom band carries the
  // part's physical bottom pins 8-14: pin 0 sits left of pin 8.
  const q180 = canonicalizeState(structuredClone(byPart("CH592F")));
  q180.orient = 2;
  const [, q180Glyphs] = bandB(renderSVG(q180));
  assert.deepEqual(glyphNums(q180Glyphs).map(x => x.n).slice(0, 2), ["0", "8"],
    "CH592F 180°: pin 0 first in the bottom band, left of pin 8");
  // The assignment itself: chartBands carries Pin 0 at the head
  // of the bottom band (the editor groups read the same bands),
  // and editorBands agrees.
  const qBands = chartBands(pkgOf(q), activePins(q).filter(p => p.n !== 0), q);
  assert.equal(qBands.bottom[0].n, 0, "chartBands: pin 0 heads the bottom band");
  assert.equal(editorBands(q).bottom[0].n, 0, "editorBands: pin 0 heads the bottom group");
  // With an explicit { left, right } selection on a KNOWN
  // package, Mingjie's 2026-12-24 (00:51) ruling applies: the
  // bottom side carries pins, so it cannot be deselected — the
  // state renders exactly the all-bands default, pin 0 in the
  // band included. (The centred branch below is exercised on
  // an IMAGE part, where deselecting a pinned side remains the
  // user's freedom.)
  const q2raw = structuredClone(byPart("CH592F")); q2raw.sides = ["left", "right"];
  const q2 = canonicalizeState(q2raw);
  assert.deepEqual(q2.sides, ["left", "right"], "CH592F explicit {L,R} stored");
  const q2Svg = renderSVG(q2);
  assert.equal(q2Svg, qSvg, "CH592F {L,R}: renders the all-bands chart (pinned sides locked on)");
  const e2raw = structuredClone(byPart("ESP32-WROOM-32")); e2raw.sides = ["left", "right"];
  const e2 = canonicalizeState(e2raw);
  const e2Svg = renderSVG(e2);
  assert(!e2Svg.includes('data-pin0-vert="1"'), "ESP32 {L,R}: no vertical EP (bottom deselected — image freedom)");
  const band = e2Svg.match(/<rect data-pin0-band="1" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"/);
  assert(band, "ESP32 {L,R}: centred pin-0 band present (fallback unchanged)");
  const [e2vx, , e2vw] = vb(e2Svg);
  assert(Math.abs(+band[1] + +band[3] / 2 - (e2vx + e2vw / 2)) < 1, "ESP32 {L,R}: pin-0 band centred on the chart");
});

await test("rollout: one-sided body alignment — no space kept, body packs to the populated side", () => {
  const vb = svg => svg.match(/<svg[^>]*viewBox="(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)"/).slice(1).map(Number);
  // USB proof (amendment 6): an Image/Custom part, sides {Right},
  // body aligned LEFT — the area's left edge sits exactly one
  // side margin (50) inside the crop; {Left} mirrors; {L,R}
  // stays centred.
  const usbPins = Array.from({ length: 16 }, (_, i) => ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "Power" }]] }));
  // The assignment spans both edges (the one-sided cases below
  // fan it onto the single selected side); the pinned behaviour
  // is the SELECTION-driven packing, not the assignment.
  const usb = sides => canonicalizeState({ part: "USB-C 16P", pkg: "Custom",
    pkgCustom: { pins: 16, bodyW: 7.4, bodyL: 8.9, span: 7.4, pitch: 0.5, lead: 0.3, type: "IMG",
      sidePins4: { left: Array.from({ length: 8 }, (_, i) => i + 1),
                   right: Array.from({ length: 8 }, (_, i) => 16 - i) } },
    pins: usbPins, sets: [], sides });
  const areaOf = svg => { const a = svg.match(/<rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="(1243\.2)" height="([\d.]+)"/); return { x: +a[1], w: +a[3] }; };
  const rSvg = renderSVG(usb(["right"])), [rvx, , rvw] = vb(rSvg), rArea = areaOf(rSvg);
  assert(Math.abs(rArea.x - rvx - 50) < 0.6, "USB {Right}: body flush LEFT (one margin from the crop edge)");
  const lSvg = renderSVG(usb(["left"])), [lvx, , lvw] = vb(lSvg), lArea = areaOf(lSvg);
  assert(Math.abs(lvx + lvw - (lArea.x + lArea.w) - 50) < 0.6, "USB {Left}: body flush RIGHT");
  const bSvg = renderSVG(usb(["left", "right"])), [bvx, , bvw] = vb(bSvg), bArea = areaOf(bSvg);
  assert(Math.abs(bArea.x + bArea.w / 2 - (bvx + bvw / 2)) < 1, "USB {L,R}: body centred (symmetric selection unchanged)");
  // 1-row header, single-choice side: the strip packs the same way.
  const labels = ["VCC", "GND", "TX", "RX", "SCL", "SDA", "MOSI", "MISO"];
  const hdr = sides => canonicalizeState({ part: "HDR-1x8", pkg: "Custom",
    pkgCustom: { bodyL: 20.32, bodyW: 2.54, header: { kind: "header", pitch: 2.54, positions: 8, rows: 1 },
      lead: 0.64, pins: 8, pitch: 2.54, span: 2.54, type: "HDR" },
    pins: labels.map((l, i) => ({ n: i + 1, rows: [[{ label: l, cat: "Signal" }]] })), sets: [], sides });
  const stripOf = svg => { const s = svg.match(/<rect x="(-?[\d.]+)" y="163" width="120" height="([\d.]+)"/); return { x: +s[1], w: 120 }; };
  const hrSvg = renderSVG(hdr(["right"])), [hvx, , hvw] = vb(hrSvg), hStrip = stripOf(hrSvg);
  assert(Math.abs(hStrip.x - hvx - 50) < 0.6, "HDR-1x8 {Right}: strip flush LEFT, empty sides keep no space");
  const hlSvg = renderSVG(hdr(["left"])), [hlx, , hlw] = vb(hlSvg), hlStrip = stripOf(hlSvg);
  assert(Math.abs(hlx + hlw - (hlStrip.x + hlStrip.w) - 50) < 0.6, "HDR-1x8 {Left}: strip flush RIGHT");
});

await test("rollout: square-default gaps + all-4 fanout is crossing-free", () => {
  const leadMap = svg => Object.fromEntries(
    (svg.match(/data-lead-y="([^"]*)"/)[1]).split(",").map(s => s.split(":").map(Number)));
  const leadOrder = svg => (svg.match(/data-lead-y="([^"]*)"/)[1]).split(",").map(s => +s.split(":")[0]);
  // Gaps on the square path: derive the band sequences from the
  // render itself (data-lead-y lists the two VERTICAL bands —
  // in the all-4 default view, CH592F's left 22-28 and right
  // 14-8), then the Item C rule — a gap shifts exactly its own
  // side's pins from that pin down by one pitch (84).
  const q = canonicalizeState(structuredClone(byPart("CH592F")));
  const order = leadOrder(renderSVG(q));
  const leftSeq = order.slice(0, order.length / 2), rightSeq = order.slice(order.length / 2);
  const pinN = leftSeq[3];
  const before = leadMap(renderSVG(q));
  const q2 = structuredClone(q);
  q2.pins.find(p => p.n === pinN).gap = { rows: 1, mm: 0 };
  const after = leadMap(renderSVG(q2));
  const affected = new Set(leftSeq.slice(3));
  // The vertical stack is CENTRED in the all-4 view, so the
  // added pitch also re-centres every band by half a pitch; the
  // Item C rule is the RELATIVE one — pins of the gap's own side
  // from the gap pin down move exactly +84 against every other
  // pin, and no pin moves against its own set.
  const base = after[leftSeq[0]] - before[leftSeq[0]];
  for (const [n, y] of Object.entries(before))
    assert.equal(after[n] - y - base, affected.has(+n) ? 84 : 0,
      "square gap: pin " + n + " shifts by its side's gap only (relative to the re-centred stack)");
  assert(rightSeq.length === leftSeq.length, "square bands balanced in this fixture");
  // All four sides selected (the default since Mingjie's ruling;
  // set explicitly here so the fixture is self-contained): no
  // fanout needed — leaders are the T/B construction + short L/R
  // straights: zero crossings, zero go-backs (the harness pattern
  // appears only under deselection).
  const stm = canonicalizeState(structuredClone(byPart("STM32F103C8T6")));
  stm.sides = ["top", "left", "right", "bottom"];
  const svg = renderSVG(stm, { view: "full" });
  const re = /<polyline points="([\d.,\s-]+)" fill="none" stroke="[^"]*" stroke-width="2\.5"\/>/g;
  const segs = []; let m;
  while ((m = re.exec(svg))) { const pts = m[1].trim().split(/\s+/).map(p => p.split(",").map(Number));
    for (let i = 0; i + 1 < pts.length; i++) segs.push([pts[i], pts[i + 1]]); }
  const segInt = (p1, p2, p3, p4) => {
    const d = (p2[0]-p1[0])*(p4[1]-p3[1]) - (p2[1]-p1[1])*(p4[0]-p3[0]);
    if (!d) return false;
    const t = ((p3[0]-p1[0])*(p4[1]-p3[1]) - (p3[1]-p1[1])*(p4[0]-p3[0])) / d;
    const u = ((p3[0]-p1[0])*(p2[1]-p1[1]) - (p3[1]-p1[1])*(p2[0]-p1[0])) / d;
    return t > 0.001 && t < 0.999 && u > 0.001 && u < 0.999;
  };
  let cross = 0;
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++)
    if (segInt(segs[i][0], segs[i][1], segs[j][0], segs[j][1])) cross++;
  assert.equal(cross, 0, "all-4 square fanout: no leader crossings");
});

await test("quad default (Mingjie ruling): all four sides, straight leaders; pinned sides locked on", () => {
  // Mingjie, on the rollout STM32 screenshot: "it's not 4
  // sides... If it's 4 sides, you should not use 45 degree line,
  // all lines should be straight." A quad in the SQUARE family
  // now defaults to ALL FOUR sides — the true 4-side pinout.
  // The diamond family is untouched (odd steps still force
  // { left, right }). A stored selection is kept as stored —
  // but since the 2026-12-24 (00:51) ruling a KNOWN package
  // cannot deselect a side it has pins on, so an explicit
  // { left, right } on a catalogue quad renders the all-bands
  // chart (the fanout view survives on image parts only).
  const leaderSegs = svg => {
    const re = /<polyline points="([\d.,\s-]+)" fill="none" stroke="[^"]*" stroke-width="2\.5"\/>/g;
    const segs = []; let m;
    while ((m = re.exec(svg))) { const pts = m[1].trim().split(/\s+/).map(p => p.split(",").map(Number));
      for (let i = 0; i + 1 < pts.length; i++) segs.push([pts[i], pts[i + 1]]); }
    return segs;
  };
  const crossings = segs => {
    const segInt = (p1, p2, p3, p4) => {
      const d = (p2[0]-p1[0])*(p4[1]-p3[1]) - (p2[1]-p1[1])*(p4[0]-p3[0]);
      if (!d) return false;
      const t = ((p3[0]-p1[0])*(p4[1]-p3[1]) - (p3[1]-p1[1])*(p4[0]-p3[0])) / d;
      const u = ((p3[0]-p1[0])*(p2[1]-p1[1]) - (p3[1]-p1[1])*(p2[0]-p1[0])) / d;
      return t > 0.001 && t < 0.999 && u > 0.001 && u < 0.999;
    };
    let cross = 0;
    for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++)
      if (segInt(segs[i][0], segs[i][1], segs[j][0], segs[j][1])) cross++;
    return cross;
  };
  const diagLen = ([a, b]) => Math.abs(a[0] - b[0]) > 0.01 && Math.abs(a[1] - b[1]) > 0.01
    ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0;
  for (const name of ["STM32F103C8T6", "CH592F", "CH591F"]) {
    const raw = structuredClone(byPart(name));
    const def = canonicalizeState(raw);
    assert.equal(def.sides, undefined, name + ": library state carries no stored selection");
    assert.deepEqual([...selSidesOf(def, pkgOf(def))], ["top", "left", "right", "bottom"],
      name + ": effective default selection = all four sides");
    const svg = renderSVG(def);
    const all4raw = structuredClone(raw);
    all4raw.sides = ["top", "left", "right", "bottom"];
    assert.equal(renderSVG(canonicalizeState(all4raw)), svg,
      name + ": default render = the explicit all-4 render, byte-for-byte");
    const segs = leaderSegs(svg);
    assert.equal(crossings(segs), 0, name + ": default leaders never cross");
    // The fanout's chart-spanning 45° diagonals (measured before
    // the ruling: up to 2780 pt long, 240 crossings on the
    // STM32) are gone. The only non-orthogonal segments left are
    // the short pad->row jogs of the band construction itself
    // (<= ~87 pt, under 1.2 band pitches) where a leader steps
    // from the pad's pitch to its band row's pitch.
    assert(Math.max(...segs.map(diagLen)) < 100,
      name + ": no diagonal leader segment longer than the pad->row jog");
    const bands = editorBands(def);
    assert(bands && ["top", "left", "right", "bottom"].every(k => bands[k].length > 0),
      name + ": editor groups all four bands at first load");
    // The explicit { left, right } selection is kept as
    // stored, but the pinned sides are locked on in effect
    // (00:51 ruling): the render is the all-bands chart.
    const lrRaw = structuredClone(raw); lrRaw.sides = ["left", "right"];
    const lr = canonicalizeState(lrRaw);
    assert.deepEqual(lr.sides, ["left", "right"], name + ": explicit {L,R} stored");
    assert.equal(renderSVG(lr), svg, name + ": explicit {L,R} renders the all-bands chart (pinned sides locked on)");
    assert.equal(crossings(leaderSegs(renderSVG(lr))), 0, name + ": no fanout crossings under the lock");
    // The diamond family is untouched: an odd step still forces
    // the two-band path.
    const dia = canonicalizeState(structuredClone(raw)); dia.orient = 3;
    assert.equal(editorBands(dia), null, name + ": diamond step keeps the two-band path");
  }
  // Non-quad defaults are exactly as before.
  const lm = canonicalizeState(structuredClone(byPart("LM358")));
  assert.deepEqual([...selSidesOf(lm, pkgOf(lm))], ["left", "right"],
    "LM358: non-quad default stays { left, right }");
});

await test("rollout: degree control is the native select; marking terminology sweep", () => {
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  const files = ["js/app.js", "js/data.js", "js/format.js", "js/render.js", "js/codec.js",
    "css/style.css", "index.html", "README.md", "docs/data-format.md", "docs/pinout-atlas-v1.schema.json"];
  for (const f of files) {
    const src = fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
    assert(!/silkscreen/i.test(src), f + ": no 'silkscreen' — the word is marking");
  }
});

await test("bundle: share redesign — nav Import, 3+3 grid, submission guide link, capped message bar, ctlMax 448, full-res link choice", async () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  // ground truth app.js consults): the ESP32's real 29,779-char
  // original fits and round-trips at full resolution...
  const esp = canonicalizeState(structuredClone(byPart("ESP32-WROOM-32")));
  assert.equal(esp.image.data.length, 29779, "ESP32 original is the measured 29,779 chars");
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
  const uno = canonicalizeState(structuredClone(byPart("Arduino Uno")));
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
  // pin-number input (its 20px content height).
  assert(css.includes("#pinBuilder .chipLabel{line-height:1}"),
    "chip labels: line-height:1 (em-box line box, flex-centred)");
  assert(css.includes("#pinBuilder .gapCard .gapLbl{line-height:1}"),
    "gap label: line-height:1");
  assert(css.includes("#pinBuilder .pinNumInput{line-height:20px}"),
    "pin-number input: line-height = its 20px content height");
  // The gap row's number fields were already centred — the fix
  // must not disturb them. On current main they are the combined
  // gap cluster's shared .numCtl inputs (gap-UI Design 2): that
  // construction stays intact and no rule — this fix included —
  // sets a line-height on them.
  assert(css.includes(".gapCard .gapSeg .numCtl{height:26px}"),
    "gap cluster: the gap bundle's numCtl construction intact");
  assert(!/\.numCtl input\{[^}]*line-height/.test(css),
    "gap number fields: no line-height set on numCtl inputs");
  assert(!/#pinBuilder \.gapCard input\{[^}]*line-height/.test(css),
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
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  // The four-style segmented control (shipped 2026-12-23 as
  // bb75c13) is replaced by ONE show/hide switch in the Layout
  // diagram, in the same .tog construction as Package / Legend /
  // Spec / Pin Bands: the Pinout block's second switch, cap
  // "Numbers", mirrored to the block's left edge.
  assert(!html.includes("pinNumsSeg") && !html.includes("data-pin-nums"),
    "segmented pin-numbers control removed from the Display section");
  assert(!css.includes(".pinNumsSeg"), "pinNumsSeg CSS rule removed");
  assert(html.includes('<button type="button" class="tog" data-show="pinNums" role="switch" aria-checked="true" aria-label="Show/Hide Pin Numbers"><span class="cap">Numbers</span><span class="sw"></span></button>'),
    "Layout Pinout block carries the Pin Numbers switch");
  assert(css.includes('#pinoutSec button.tog[data-show="pinNums"]{right:auto;left:8px}'),
    "Pin Numbers switch mirrors to the Pinout block's left edge");
  assert(app.includes('pinNums: [() => state.pinNums !== "hidden",'),
    "SHOW_TOGGLES wires pinNums shown/hidden");
  assert(app.includes('pinNums: state.pinNums !== "hidden" };'),
    "syncLayoutChart syncs the Pin Numbers switch");
  assert(!app.includes("syncPinNumsSeg") && !app.includes("data-pin-nums"),
    "segmented-control wiring removed from app.js");
});

await test("bundle: unified side model — one four-side assignment for every package (2026-12-24)", async () => {
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  // (1) physicalBands is TOTAL: every library part and every
  // catalogue package has a four-side assignment placing each
  // numbered pin exactly once (the model no longer returns null
  // for default-split or header parts).
  const checkTotal = (st, label) => {
    const numbered = activePins(st).filter(p => p.n !== 0);
    const bands = physicalBands(pkgOf(st), numbered);
    assert(bands, `${label}: physicalBands non-null`);
    const placed = SIDE_KEYS.flatMap(k => bands[k])
      .map(p => (typeof p === "object" ? p.n : p)).sort((a, b) => a - b);
    assert.deepEqual(placed,
      numbered.map(p => p.n).slice().sort((a, b) => a - b),
      `${label}: every numbered pin placed exactly once`);
  };
  for (const st of CATALOGUE) checkTotal(st, st.part);
  for (const p of PACKAGES) {
    checkTotal(canonicalizeState({ part: p.id, pkg: p.id,
      pins: Array.from({ length: p.pins }, (_, i) => ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })) }), p.id);
  }
  checkTotal(canonicalizeState({ part: "HDR", pkg: "Custom",
    pkgCustom: { pins: 20, bodyW: 25, bodyL: 6, span: 25, pitch: 2.54, lead: 0.64, type: "HDR",
      header: { rows: 2, positions: 10, pitch: 2.54, kind: "header", numbering: "odd-even",
        head: 2.5, slot: 0, stripW: 5, stripH: 8.5, post: 6, socketH: 0, rowSpacing: 2.54, pin1: true } },
    pins: Array.from({ length: 20 }, (_, i) => ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })) }), "HDR 2x10");
  // (2) Migration: the legacy two-side pkgCustom.sidePins
  // canonicalizes to sidePins4 (top/bottom empty) — the identical
  // assignment, the identical chart — from JSON and from an
  // old-form share-link tuple alike.
  const legacy = { part: "LEGACY", pkg: "Custom",
    pkgCustom: { pins: 8, bodyW: 20, bodyL: 30, span: 20, pitch: 2.54, lead: 0.3, type: "IMG",
      sidePins: [[1, 2, 3, 4], [8, 7, 6, 5]] },
    pins: Array.from({ length: 8 }, (_, i) => ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })) };
  const migrated = canonicalizeState(structuredClone(legacy));
  assert.deepEqual(migrated.pkgCustom.sidePins4,
    { top: [], left: [1, 2, 3, 4], right: [8, 7, 6, 5], bottom: [] },
    "sidePins canonicalizes to sidePins4, top/bottom empty");
  assert(!("sidePins" in migrated.pkgCustom), "legacy key dropped by canonicalize");
  const direct = canonicalizeState({ ...structuredClone(legacy),
    pkgCustom: { ...structuredClone(legacy.pkgCustom), sidePins: undefined,
      sidePins4: { top: [], left: [1, 2, 3, 4], right: [8, 7, 6, 5], bottom: [] } } });
  assert.equal(renderSVG(migrated), renderSVG(direct),
    "legacy and unified forms render the identical chart");
  const tuple = pack(migrated); const inner = tuple[9];
  inner[9] = [[1, 2, 3, 4], [8, 7, 6, 5]]; inner.length = 10;
  const fromOldLink = unpack(tuple);
  assert.deepEqual(fromOldLink.pkgCustom.sidePins4, migrated.pkgCustom.sidePins4,
    "old-form link tuple decodes to the identical assignment");
  assert.equal(renderSVG(fromOldLink), renderSVG(migrated), "old link renders identically");
  // (3) Every library part's assignment survives a share-link
  // round-trip unchanged (the migration is pinned per part).
  for (const st of CATALOGUE) {
    const back = await decodeState(await encodeState(st));
    assert.deepEqual(physicalBands(pkgOf(back), activePins(back)),
      physicalBands(pkgOf(st), activePins(st)),
      `${st.part}: link round-trip keeps the assignment`);
  }
  // (4) The Pico's debug header: bottom-side pins 41-43 in board
  // order (SWCLK, GND, SWDIO), unnumbered — the official pinout
  // designates them by name only, outside the 1-40 castellated
  // numbering, so their display numbers are blank.
  const pico = byPart("Raspberry Pi Pico");
  assert.deepEqual(pico.pkgCustom.sidePins4.bottom, [41, 42, 43], "pico: debug pins on the bottom side");
  assert.deepEqual(pico.pkgCustom.sidePins4.left, Array.from({ length: 20 }, (_, i) => i + 1), "pico: left 1-20 unchanged");
  assert.deepEqual(pico.pkgCustom.sidePins4.right, Array.from({ length: 20 }, (_, i) => 40 - i), "pico: right 40-21 unchanged");
  assert.equal(pico.pkgCustom.pins, 43, "pico: pin ceiling covers the debug pins");
  assert.deepEqual(pico.pins.filter(p => p.n >= 41).map(p => [p.n, p.rows[0][0].label, p.num]),
    [[41, "SWCLK", ""], [42, "GND", ""], [43, "SWDIO", ""]],
    "pico: debug pins named, unnumbered, in board order");
  assert.deepEqual(pico.sides, ["left", "right", "bottom"], "pico: stored selection includes bottom");
  assert.deepEqual(editorBands(pico).bottom.map(p => p.n), [41, 42, 43], "pico: editor bottom group = debug pins");
  const picoSvg = renderSVG(pico);
  for (const lbl of ["SWCLK", "GND", "SWDIO"]) assert(picoSvg.includes(lbl), `pico: chart shows ${lbl}`);
  // (5) sideOrder4 is a chart-frame assignment override,
  // honoured where the band path is in play. At a DIP's default
  // pose (the two-band world) it would name a side the part
  // does not have, so it is ignored there; on a quad part it
  // wins outright. And a DIP turned to 0° presents its own two
  // sides on the chart's top/bottom bands (sides live in the
  // part's frame; rotation maps them).
  const lm = byPart("LM358");
  const moved = canonicalizeState({ ...structuredClone(lm),
    sideOrder4: { top: [1], left: [2, 3, 4], right: [8, 7, 6, 5], bottom: [] } });
  assert.equal(chartBands(pkgOf(moved), activePins(moved), moved), null,
    "sideOrder4 ignored at a DIP's default two-band pose");
  const turned = canonicalizeState({ ...structuredClone(lm), orient: 0 });
  const tb = editorBands(turned);
  assert(tb && tb.top.length === 4 && tb.bottom.length === 4 &&
    !tb.left.length && !tb.right.length,
    "DIP at 0°: editor bands are its two sides, on chart top/bottom");
  const ch592 = byPart("CH592F");
  const phys = physicalBands(pkgOf(ch592),
    activePins(ch592).filter(p => p.n !== 0));
  const so4 = { top: [phys.left[0].n], left: phys.left.slice(1).map(p => p.n),
    right: phys.right.map(p => p.n), bottom: phys.bottom.map(p => p.n) };
  const qmoved = canonicalizeState({ ...structuredClone(ch592), sideOrder4: so4 });
  assert.deepEqual(chartBands(pkgOf(qmoved), activePins(qmoved), qmoved).top.map(p => p.n),
    so4.top, "sideOrder4 honoured on a quad part");
  // (6) The two-band projection of a four-side part is its own
  // left/right lists, not the numeric default split.
  const esp = byPart("ESP32-WROOM-32");
  const espSides = chartSides(pkgOf(esp), activePins(esp));
  assert.deepEqual({ left: espSides.left.map(p => p.n), right: espSides.right.map(p => p.n) },
    { left: Array.from({ length: 14 }, (_, i) => i + 1),
      right: Array.from({ length: 14 }, (_, i) => 38 - i) },
    "chartSides projects sidePins4 left/right as stored");
  // (8) A Custom DIP is dual-inline by definition (2026-12-24
  // reversal): exactly two sides everywhere. A stored four-side
  // assignment for it canonicalizes away — the top/bottom lists
  // empty out, their pins stay unplaced — and no editor path
  // can assign a pin to a third side: the physical assignment
  // has exactly two sides and the chart draws no pin elsewhere.
  const cdip = canonicalizeState({ part: "CDIP", pkg: "Custom",
    pkgCustom: { pins: 16, bodyW: 10, bodyL: 20, span: 7.62, pitch: 2.54, lead: 0.46, type: "DIP",
      sidePins4: { top: [1, 2], left: [3, 4, 5, 6], right: [16, 15, 14, 13], bottom: [12, 11, 10, 9, 8, 7] } },
    pins: Array.from({ length: 16 }, (_, i) => ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })),
    sides: ["top", "left", "right", "bottom"] });
  assert.deepEqual(cdip.pkgCustom.sidePins4.top, [], "custom DIP: stored top assignment emptied");
  assert.deepEqual(cdip.pkgCustom.sidePins4.bottom, [], "custom DIP: stored bottom assignment emptied");
  assert.deepEqual(cdip.pkgCustom.sidePins4.left, [3, 4, 5, 6], "custom DIP: left assignment kept");
  assert.deepEqual(cdip.pkgCustom.sidePins4.right, [16, 15, 14, 13], "custom DIP: right assignment kept");
  const cdipPhys = physicalBands(pkgOf(cdip), activePins(cdip));
  assert.deepEqual([cdipPhys.top.length, cdipPhys.bottom.length], [0, 0],
    "custom DIP: physical assignment has exactly two sides");
  const cdipSvg = renderSVG(cdip);
  assert(cdipSvg.startsWith("<svg") && !cdipSvg.includes("NaN"), "custom DIP: renders clean");
  assert(!cdipSvg.includes(">P1<") && !cdipSvg.includes(">P12<"),
    "custom DIP: pins from the emptied sides are not charted");
  assert(cdipSvg.includes(">P3<") && cdipSvg.includes(">P16<"),
    "custom DIP: its two sides chart normally");
  // (9) A known package cannot turn off a side it has pins on
  // (Mingjie's ruling, 2026-12-24 00:51): for non-image
  // packages the effective selection always includes every
  // pinned chart side — a legacy deselected state migrates in
  // effect to all pinned sides selected and renders the
  // all-bands chart, never the diagonal fanout. Image parts
  // keep the freedom.
  const stm = byPart("STM32F103C8T6");
  const stmDesel = canonicalizeState({ ...structuredClone(stm), sides: ["left", "right"] });
  assert.deepEqual([...selSidesOf(stmDesel, pkgOf(stmDesel))].sort(),
    ["bottom", "left", "right", "top"],
    "STM32 with top/bottom deselected: pinned sides are selected in effect");
  assert.equal(renderSVG(stmDesel), renderSVG(stm),
    "legacy deselected STM32 renders the all-bands chart, byte-identical");
  const lmDesel = canonicalizeState({ ...structuredClone(lm), sides: ["left"] });
  assert.deepEqual([...selSidesOf(lmDesel, pkgOf(lmDesel))].sort(), ["left", "right"],
    "DIP with one side deselected: the pinned side is selected in effect");
  const picoDesel = canonicalizeState({ ...structuredClone(pico), sides: ["left", "right"] });
  assert.deepEqual([...selSidesOf(picoDesel, pkgOf(picoDesel))].sort(), ["left", "right"],
    "Pico (image): bottom stays deselected — the image-only freedom");
  assert(app.includes("(pinned && pinned.has(key));"),
    "Orientation disables the toggle of a pinned side on known packages");
  // (7) Editor wiring (source guards): the Orientation
  // row shows for every part; editability is the IMG / own-Custom
  // rule; add/remove pin helpers exist; the old hidden-row gating
  // is gone.
  assert(app.includes('$("sidesLab").textContent = "Orientation";') &&
    html.includes('id="sidesLab">Orientation</span>'),
    "one row name for every package: Orientation");
  assert(!app.includes("(!pkg?.header && !pkg?.img)"), "no metadata-gated hidden Sides row");
  assert(app.includes('state.pkgCustom.type === "IMG"') &&
    app.includes("function addPinToSide(key)") &&
    app.includes("function removePin(pin)") &&
    app.includes("if (dragGrp !== cardGrp && !assignmentEditable()) return;"),
    "assignment editability: IMG + own Custom editable, catalogue fixed");
  // (7b) Editability follows the package's KIND, never its
  // origin (Mingjie, 2026-12-24 01:21): an image package is
  // fully controllable whether it came from the library or was
  // user-defined. The gate's image test is the resolved
  // package's own img flag — the renderer's signal — not the
  // "Custom" sentinel the state arrived under; the add/remove
  // helpers route through the same one gate.
  const ard = byPart("Arduino Uno");
  for (const [nm, st] of [["Pico", pico], ["ESP32", esp], ["Arduino", ard]])
    assert(pkgOf(canonicalizeState(structuredClone(st)))?.img === true,
      `library image package resolves as image kind: ${nm}`);
  assert(!pkgOf(canonicalizeState(structuredClone(lm)))?.img,
    "LM358 (catalogue DIP with an overlay photo) is not an image package");
  assert(app.includes("if (pkgOf(state)?.img) return true;") &&
    !app.includes('if (state.pkgCustom && state.pkgCustom.type === "IMG") return true;'),
    "the editability gate tests the resolved package kind (pkgOf().img), not the state's origin");
  assert(app.includes("if (!assignmentEditable()) return;") &&
    app.includes("if (!assignmentEditable() || pin.n === 0) return;"),
    "addPinToSide / removePin route through the one kind-based gate");
  assert(app.includes('new Set(o.k % 2 ? ["top", "bottom"] : ["left", "right"])') &&
    app.includes("(offered && !offered.has(key)) ||"),
    "Orientation offers exactly the part's own sides, rotated into chart position");
});

await test("bundle: duplication audit #14 — one state→DOM sync mechanism (syncCtl)", () => {
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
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
  for (const name of ["syncColorZones", "syncUndoButtons", "syncEpControls",
      "syncRemapControl", "syncCleanupBtn", "syncCustomPkg", "syncImgFields",
      "syncLayoutChart", "syncThemePicker", "syncHeaderCfg", "syncImageCfg",
      "cpAuto"])
    assert(slice(name).includes("syncCtl("), name + " routes through syncCtl");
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

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
