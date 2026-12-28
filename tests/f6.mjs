// F6 — unified renderer (migration step 8 pins): the pin-tab's
// seat and shape come from the ONE definition path every pin
// uses (pinDefOf for the centre, solvePinShape / solveTabShape
// for the shape), both surfaces consume the ONE silk fit
// (solveSilkFit), the pin-tab survives canonicalize / JSON /
// share link on any custom type, and legacy tab tuples keep
// their 6-element shape. Fixtures mirror records/REVISION.md
// §8.4's verified cases (Custom SOT-223, stock + edited).
import { assert, fs, test, byPart, canonicalizeState, pkgOf,
  renderSVG, renderPackagePreview, encodeState, decodeState,
  jsonV1Text, parseJsonV1, pack, GENERIC_EXAMPLE } from "./harness.mjs";
import { pinDefOf, solvePinShape, solveTabShape, solveSilkFit,
  solveSilkMetrics, FONT_METRICS, fontClassOf } from "../js/model.js";

const AMS = byPart("AMS1117");
const SOT223 = JSON.parse(fs.readFileSync(
  new URL("../packages/SOT-223.json", import.meta.url), "utf8"));
// The verified Custom fixture (REVISION §8): an AMS1117 clone
// rebuilt as a Custom SOT whose tab is pin 4; sidesC replaces
// side C when given (the offset-edit case).
const customTab = sidesC => {
  const sides = structuredClone(SOT223.sides);
  if (sidesC) sides.C = sidesC;
  const st = structuredClone(AMS);
  delete st.style;
  st.pkg = "Custom";
  st.pkgCustom = { pins: 4, type: "SOT", bodyW: 3.5, bodyL: 6.5,
    span: 7, pitch: 2.3, lead: 0.7, sides, tabW: 3, tabPin: 4, silkRot: 90 };
  return canonicalizeState(st);
};
const EDITED_C = [{ offset: 2.10 }, 4, { offset: 4.40 }];
const rects = svg => [...svg.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)" fill="([^"]+)"/g)]
  .map(m => ({ x: +m[1], y: +m[2], w: +m[3], h: +m[4], fill: m[5] }));
const near = (got, want, tol, msg) =>
  assert(Math.abs(got - want) <= tol, `${msg}: got ${got}, want ${want} ±${tol}`);

await test("F6: the tab's centre is pinDefOf's — stock 3.25, edited 2.10, exact", () => {
  const catPkg = pkgOf(canonicalizeState(structuredClone(AMS)));
  const d0 = pinDefOf(catPkg, catPkg.tabPin);
  assert.equal(d0.side, "C");
  assert.equal(d0.centreMm, 3.25, "stock centre = the 3.25 offset accumulation, exactly");
  const edPkg = pkgOf(customTab(EDITED_C));
  const d1 = pinDefOf(edPkg, edPkg.tabPin);
  assert.equal(d1.side, "C");
  assert.equal(d1.centreMm, 2.10, "edited centre = the 2.10 offset before the tab, exactly");
  // No tab-only solve remains in the shipped code path.
  const model = fs.readFileSync(new URL("../js/model.js", import.meta.url), "utf8");
  assert(!/function solveTabPin|function footprintTabLead/.test(model),
    "solveTabPin / footprintTabLead stay deleted (REVISION §8.2)");
});

await test("F6: both surfaces seat the edited tab at centre − tabW/2 (start 0.60 mm)", () => {
  const st = customTab(EDITED_C);
  const pkg = pkgOf(st);
  // Footprint: measure from the drawn body's left edge.
  const pr = rects(renderPackagePreview(st));
  const body = pr.filter(r => r.fill === "#111111").sort((a, b) => b.w * b.h - a.w * a.h)[0];
  const S = body.w / 6.5;
  const tabP = pr.find(r => r.y + r.h <= body.y + 0.6 && Math.abs(r.w - pkg.tabW * S) < 1);
  assert(tabP, "footprint draws the pin-tab lead");
  near((tabP.x + tabP.w / 2 - body.x) / S, 2.10, 0.011, "footprint tab centre (mm)");
  near((tabP.x - body.x) / S, 0.60, 0.011, "footprint tab start (mm)");
  near(tabP.w / S, 3.0, 0.02, "footprint tab width (mm)");
  // Chart (orient 0): the pin stubs are the ruler, as in the
  // REVISION §8.4 instrument.
  const cr = rects(renderSVG({ ...st, orient: 0 }));
  const stubs = cr.filter(r => r.fill === "#c0c0c0" && Math.abs(r.w - 76) < 1);
  const pins = stubs.filter(r => r.h < 40).sort((a, b) => a.y - b.y);
  const tabC = stubs.find(r => r.h > 40);
  assert.equal(pins.length, 3, "three ordinary stubs");
  assert(tabC, "chart draws the tab stub at true width");
  const unitK = ((pins[2].y + pins[2].h / 2) - (pins[0].y + pins[0].h / 2)) / 4.6;
  const origin = (pins[0].y + pins[0].h / 2) - 0.95 * unitK;
  near((tabC.y + tabC.h / 2 - origin) / unitK, 2.10, 0.011, "chart tab centre (mm)");
  near((tabC.y - origin) / unitK, 0.60, 0.011, "chart tab start (mm)");
  near(tabC.h / unitK, 3.0, 0.02, "chart tab width (mm)");
});

await test("F6: ONE pin shape — chart thickness = wMm × unitK, footprint widths from the same builder", () => {
  const pkg = pkgOf(canonicalizeState(structuredClone(AMS)));
  assert.deepEqual(solvePinShape(pkg, 4), { pin: 4, tab: true, wMm: 3 });
  assert.deepEqual(solvePinShape(pkg, 1), { pin: 1, tab: false, wMm: 0.7 });
  assert.equal(solveTabShape(pkg).wMm, 3);
  assert.equal(solveTabShape(pkg).pin, 4);
  const chart = renderSVG(canonicalizeState(structuredClone(AMS)));
  // unitK = 84/2.3 for this body: tab 3.0 mm -> 109.6, lead 0.7 mm -> 25.6.
  assert(chart.includes('height="109.6"'), "chart tab stub is tabW × unitK thick");
  assert(chart.includes('height="25.6"'), "chart lead stub is leadW × unitK thick");
  const prev = renderPackagePreview(canonicalizeState(structuredClone(AMS)));
  assert(prev.includes('width="240.0"') || prev.includes('width="240"'),
    "footprint tab is tabW × S wide (3 × 80)");
  assert(prev.includes('width="56.0"') || prev.includes('width="56"'),
    "footprint lead is leadW × S wide (0.7 × 80)");
});

await test("F6: ONE silk fit — one margin, both caps, rotation swaps the extents", () => {
  // Margin 40 inside both extents; cap binds when extents are huge.
  assert.equal(solveSilkFit(["A"], 100000, 100000, 54), 54, "pinout cap 54 binds");
  assert.equal(solveSilkFit(["A"], 100000, 100000, 84), 84, "footprint cap 84 binds");
  near(solveSilkFit(["AMS1117"], 300, 200, 84),
    Math.min(84, (300 - 40) / 7 / 0.58, (200 - 40) / 1 / 1.25), 1e-12,
    "fit = min(cap, width term, height term) at margin 40");
  // The pinout passes its marking font's own advance (Layout R3).
  const adv = FONT_METRICS[fontClassOf("Mono")].adv;
  const st = { marking: ["LONGNAME"], logo: "", style: {} };
  const fs0 = solveSilkMetrics(st, { pkgW: 200, bodyH: 100 }).fs;
  const fs90 = solveSilkMetrics({ ...st, style: { silkRot: 90 } }, { pkgW: 200, bodyH: 100 }).fs;
  near(fs0, Math.max(16, solveSilkFit(["LONGNAME"], 200, 100, 54, adv)), 1e-12,
    "silkRot 0 fits over (pkgW, bodyH)");
  near(fs90, Math.max(16, solveSilkFit(["LONGNAME"], 100, 200, 54, adv)), 1e-12,
    "silkRot 90 fits over the swapped extents (bodyH, pkgW)");
  assert(fs90 < fs0, "the swapped fit is the smaller one here — the swap is real");
});

await test("F6: footprint name follows the PACKAGE silkRot, never the part override", () => {
  // The marking element is the <text> carrying the package name
  // (pkg.id — "SOT" for this custom); dimension texts also carry
  // rotate(-90) and are not the marking.
  const nameEl = svg => [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)]
    .find(m => m[2] === "SOT");
  const along = nameEl(renderPackagePreview(customTab(null))); // pkgCustom.silkRot 90
  assert(along, "footprint draws the package name");
  assert(!/rotate\(/.test(along[1]),
    "silkRot 90 (along the length) reads horizontal — no transform emitted");
  const st0 = customTab(null);
  st0.pkgCustom.silkRot = 0;
  const across = nameEl(renderPackagePreview(canonicalizeState(st0)));
  assert(across && /rotate\(-90/.test(across[1]),
    "silkRot 0 (across the length) turns the footprint name vertical");
});

await test("F6: pin-tab canonicalize — pair accepted on any type, plate geometry stays TO-only", () => {
  const st = customTab(null);
  assert.equal(st.pkgCustom.tabW, 3);
  assert.equal(st.pkgCustom.tabPin, 4);
  assert.equal(st.pkgCustom.tabL, undefined, "no plate length is invented");
  assert.equal(st.pkgCustom.tabSide, undefined, "no plate side is invented");
  const pkg = pkgOf(st);
  assert.equal(pkg.tabPin, 4, "pkgOf passes the pin-tab through");
  assert.deepEqual(pkg.sidePins?.map(a => a.length), [3, 1],
    "pkgOf derives the footprint frame from the custom's own sequences");
  assert.throws(() => canonicalizeState({
    part: "X", pkg: "Custom",
    pkgCustom: { pins: 4, bodyW: 3.5, bodyL: 6.5, span: 7, pitch: 2.3, lead: 0.7,
      type: "SOT", tabW: 3, tabL: 6 },
    pins: [{ n: 1, rows: [[]] }],
  }), /TO/, "plate geometry (tabL) on a SOT custom is still rejected");
});

await test("F6: pin-tab survives JSON + share link; legacy TO tuple keeps 6 elements", async () => {
  const st = customTab(EDITED_C);
  const viaJson = parseJsonV1(jsonV1Text(st));
  assert.equal(viaJson.pkgCustom.tabPin, 4, "JSON round-trip keeps tabPin");
  const viaLink = await decodeState(await encodeState(st));
  assert.equal(viaLink.pkgCustom.tabPin, 4, "share link keeps tabPin (7th tuple element)");
  assert.equal(viaLink.pkgCustom.tabL, undefined, "share link does not invent tabL");
  const again = await encodeState(viaLink);
  assert.equal(again, await encodeState(st), "pin-tab link re-encodes byte-identically");
  // Legacy shape: a TO plate custom's tab tuple stays 6 long.
  const toState = canonicalizeState({
    part: "TO Custom", pkg: "Custom",
    pkgCustom: { pins: 3, bodyW: 15, bodyL: 10.2, span: 28.8, pitch: 2.54, lead: 0.8,
      type: "TO", tabW: 7.9, tabL: 6, tabHole: 3.7, tabHoleQ: 2.79, tabSide: "right",
      sidePins4: { top: [], left: [1, 2, 3], right: [], bottom: [] } },
    pins: [1, 2, 3].map(n => ({ n, rows: [[{ label: "P" + n, cat: "Power" }]] })),
    sets: [{ name: "Power", bg: "#111111", fg: "#ffffff" }],
  });
  // The pkgCustom tuple is pack()[9] (codec layout: sets at 8,
  // pkgCustom at 9); its slot 11 is the tab tuple.
  const pcTuple = pack(toState)[9];
  assert.equal(pcTuple[0], 3, "pack()[9] is the TO pkgCustom tuple");
  assert.equal(pcTuple[11].length, 6, "TO tab tuple keeps its legacy 6 elements");
  const pinTuple = pack(st)[9];
  assert.equal(pinTuple[0], 4, "pack()[9] is the pin-tab pkgCustom tuple");
  assert.equal(pinTuple[11].length, 7, "pin-tab tuple carries the 7th element");
  assert.equal(pinTuple[11][6], 4, "the 7th element is the tab's pin number");
});

await test("F6 regression: a silkRot pin-tab JSON write must not poison later JSON defaults", () => {
  // defaultJsonFor's sparse-strip default is cached per Custom
  // type; before the cache key carried pkgCustom.silkRot, the
  // pin-tab write (SOT, silkRot 90) primed the "Custom|SOT"
  // default, and a later SOT custom whose style silkRot (90,
  // resolved from SOP-8) merely restated it was stripped against
  // the poisoned default and re-resolved to 0 on load — a silent
  // JSON round-trip loss. This is the format suite's SOT case,
  // run after the pin-tab write on purpose.
  jsonV1Text(customTab(EDITED_C));
  const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  s.pkg = "Custom";
  s.pkgCustom = { pins: 8, bodyW: 3.9, bodyL: 5, span: 6, pitch: 1.27,
    lead: 0.45, type: "SOT", auto: [] };
  const c = canonicalizeState(s);
  const back = canonicalizeState(parseJsonV1(jsonV1Text(c)));
  assert.equal(back.style.silkRot, 90,
    "the plain SOT custom keeps its resolved silkRot through JSON after the pin-tab write");
  assert.equal(JSON.stringify(back), JSON.stringify(c),
    "the plain SOT custom JSON round-trips whole after the pin-tab write");
});

await test("F6 step 7: ONE package renderer — both entry points call packageDrawing (source pin)", () => {
  // The entry-point collapse: the package drawing is assembled
  // in exactly one place (packageDrawing in render.js); the
  // panel preview and the chart footer are condition sets
  // passed to it, not two assemblies. footprintGroup and
  // footprintPhoto therefore have ONE call site each (their
  // other match is the definition), and packageDrawing has
  // exactly two (preview + chart footer).
  const src = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  const count = re => (src.match(re) || []).length;
  assert.equal(count(/footprintGroup\(/g), 2,
    "footprintGroup: definition + the one call inside packageDrawing");
  assert.equal(count(/footprintPhoto\(/g), 2,
    "footprintPhoto: definition + the one call inside packageDrawing");
  assert.equal(count(/packageDrawing\(/g), 3,
    "packageDrawing: definition + preview + chart footer call sites");
  const at = src.indexOf("function packageDrawing");
  const body = src.slice(at, at + 1200);
  assert(body.includes("footprintGroup(") && body.includes("footprintPhoto("),
    "the one renderer assembles the footprint group + the photo");
});

await test("F6: editor tab cleanup keeps an intact pin-tab pair on non-TO types (source pin)", () => {
  const src = fs.readFileSync(new URL("../js/editor/package.js", import.meta.url), "utf8");
  assert(src.includes('for (const k of ["tabL", "tabHole", "tabHoleQ", "tabSide", "tabPlastic"])'),
    "cleanup strips only the plate geometry on non-TO types");
  assert(src.includes("state.pkgCustom.tabW != null && state.pkgCustom.tabPin != null"),
    "an intact pin-tab pair survives the cleanup; a lone half is dropped with the geometry");
  assert(src.includes("state.pkgCustom.tabPin = p.tabPin"),
    "seeding a catalogue pin-tab package copies the tab identity onto the custom");
});
