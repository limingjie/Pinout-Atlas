// B43 Phase 1 suite — the fixture gate (amended plan, 2026-12-27).
// Imported LAST by tests/run.mjs: it asserts over the fixture set the
// harness loads from tests/fixtures/ (pinned real parts/packages +
// synthetic fixtures), through the harness render cache (A3:
// render once, assert many). Structural invariants are primary
// (A4); full-SVG hashes survive only for the canonical set — the
// synthetic fixtures at step 0 — in fixtures/golden/render-hashes.json.
// A5 layout invariants, A7 canonicalize-idempotence, the exact
// side-travel invariant over the pinned packages, and the
// deliberately-broken-package proof (moved from Phase 2 into
// Phase 1 by amendment) live here. Corpus-wide versions of these
// assertions stay in the existing suites until Phase 2 extracts
// them to tests/audit/ — no assertion is deleted by this phase.
import { createHash } from "node:crypto";
import { assert, fs, test, FIXTURE_PART_PATHS, FIXTURE_PARTS, FIXTURE_PACKAGE_IDS,
  FIXTURE_PACKAGES, SYN_PARTS, SYN_PACKAGE_FIXTURES, fixtureRender, renderCacheStats,
  canonicalizeState, renderSVG, pkgById, byPart } from "./harness.mjs";

const sha = s => createHash("sha256").update(s).digest("hex");
const ALL_FIXTURES = [...FIXTURE_PARTS, ...SYN_PARTS];

await test("B43 fixtures: pinned lists load — 8 real parts, 10 pinned packages", () => {
  assert.equal(FIXTURE_PART_PATHS.length, 8, "real-parts.txt has 8 entries");
  assert.equal(FIXTURE_PARTS.length, 8, "all pinned parts parse");
  for (const p of FIXTURE_PARTS) assert(p && p.part, "pinned part has a name");
  assert.equal(FIXTURE_PACKAGE_IDS.length, 10, "pinned-packages.txt has 10 entries");
  FIXTURE_PACKAGES.forEach((pkg, i) =>
    assert(pkg, `pinned package ${FIXTURE_PACKAGE_IDS[i]} is registered`));
  assert.equal(SYN_PARTS.length, 4, "4 synthetic part fixtures load");
  assert.equal(SYN_PACKAGE_FIXTURES.length, 2, "2 synthetic package fixtures load");
});

await test("B43 A7: canonicalize is idempotent on every fixture", () => {
  for (const f of ALL_FIXTURES) {
    const once = canonicalizeState(structuredClone(f));
    const twice = canonicalizeState(structuredClone(once));
    assert.equal(JSON.stringify(twice), JSON.stringify(once),
      `${f.part}: canonicalize(canonicalize(x)) == canonicalize(x)`);
  }
});

await test("B43 A3: render cache — each fixture x step rendered exactly once", () => {
  const before = renderCacheStats();
  for (const f of ALL_FIXTURES)
    for (let step = 0; step < 8; step++) {
      fixtureRender(f, step, "chart");
      fixtureRender(f, step, "preview");
    }
  const mid = renderCacheStats();
  assert.equal(mid.misses - before.misses, ALL_FIXTURES.length * 8 * 2,
    "first pass renders every fixture x step x kind once");
  for (const f of ALL_FIXTURES)
    for (let step = 0; step < 8; step++) {
      fixtureRender(f, step, "chart");
      fixtureRender(f, step, "preview");
    }
  assert.equal(renderCacheStats().misses, mid.misses,
    "second pass renders nothing — all assertions read the cache");
});

await test("B43 structural: every cached fixture render is a well-formed SVG", () => {
  for (const f of ALL_FIXTURES)
    for (let step = 0; step < 8; step++)
      for (const kind of ["chart", "preview"]) {
        const svg = fixtureRender(f, step, kind);
        assert(svg.startsWith("<svg"), `${f.part} step ${step} ${kind}: svg root`);
        const vb = svg.match(/viewBox="([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+)"/);
        assert(vb, `${f.part} step ${step} ${kind}: viewBox present`);
        const nums = vb.slice(1).map(Number);
        assert(nums.every(Number.isFinite), `${f.part} step ${step} ${kind}: viewBox finite`);
        assert(nums[2] > 0 && nums[3] > 0, `${f.part} step ${step} ${kind}: viewBox positive`);
        // Strip embedded image payloads first: base64 data can
        // legitimately contain the substring "NaN" (Pico's does).
        const bare = svg.replace(/data:[^")]+/g, "data:");
        assert(!bare.includes("NaN") && !bare.includes("undefined"),
          `${f.part} step ${step} ${kind}: no NaN/undefined leaks`);
      }
});

await test("B43 A4: canonical golden hashes — synthetics at step 0 only", () => {
  const goldenPath = new URL("./fixtures/golden/render-hashes.json", import.meta.url);
  const current = {};
  for (const f of SYN_PARTS)
    for (const kind of ["chart", "preview"])
      current[`${f.part}|0|${kind}`] = sha(fixtureRender(f, 0, kind));
  if (process.argv.includes("--update-golden")) {
    fs.writeFileSync(goldenPath, JSON.stringify(current, null, 1) + "\n");
    console.log("     render-hashes.json regenerated (canonical set only)");
    return;
  }
  const golden = JSON.parse(fs.readFileSync(goldenPath, "utf8"));
  assert.deepEqual(Object.keys(current).sort(), Object.keys(golden).sort(),
    "golden file covers exactly the canonical set (synthetics x step 0 x 2 kinds)");
  for (const k of Object.keys(current))
    assert.equal(current[k], golden[k], `${k}: hash matches golden`);
});

/* Exact side travel, integer units of 0.0001 mm — the B32 invariant
   from tests/packages.mjs, applied here to the pinned packages and
   to raw package files, so the broken-package proof below exercises
   the very assertion the gate runs. Returns true iff every populated
   side's total travel equals its side length with zero remainder. */
function sideTravelExact(f) {
  const u = v => Math.round(v * 10000);
  const sideLen = { A: f.body.l, C: f.body.l, B: f.body.w, D: f.body.w };
  for (const s of ["A", "B", "C", "D"]) {
    const seq = (f.sides && f.sides[s]) || [];
    let acc = 0, pins = 0;
    seq.forEach((el, i) => {
      if (el && typeof el === "object" && "offset" in el) { acc += u(el.offset); return; }
      pins++;
      const prev = seq[i - 1];
      if (i > 0 && (typeof prev === "number" || (prev && "pin" in prev))) acc += u(f.pitch);
    });
    if (pins && acc !== u(sideLen[s])) return false;
  }
  return true;
}
const rawPackage = id => {
  const e = JSON.parse(fs.readFileSync(new URL("../packages/index.json", import.meta.url), "utf8"))
    .find(x => x.id === id);
  return JSON.parse(fs.readFileSync(new URL("../" + e.url, import.meta.url), "utf8"));
};

await test("B43 packages: pinned packages satisfy exact side travel", () => {
  for (const id of FIXTURE_PACKAGE_IDS) {
    const raw = rawPackage(id);
    // Packages whose sides are not sequence-modelled (header/custom
    // shapes carry no A-D sides object) are covered by the packages
    // suite's own invariants; the travel invariant applies where a
    // sides object exists.
    if (raw.sides) assert(sideTravelExact(raw), `${id}: travel == side length exactly`);
  }
});

await test("B43 proof: a deliberately broken package is caught by the gate assertion", () => {
  const good = rawPackage("DIP-8");
  assert(sideTravelExact(good), "control: unmodified DIP-8 passes");
  const broken = structuredClone(good);
  // Break it the B32 way: push one end offset 0.25 mm over, so the
  // side's total travel no longer equals its side length.
  const seq = broken.sides.A;
  const end = seq.find(el => el && typeof el === "object" && "offset" in el);
  end.offset = Math.round((end.offset + 0.25) * 10000) / 10000;
  assert.equal(sideTravelExact(broken), false,
    "broken DIP-8 (end offset +0.25 mm) fails the exact-travel assertion");
});

/* A5 layout invariants, measured from the renderer's own
   Measurements overlay (renderSVG with {measure:true}).
   Asymmetry is read from the Point 5 PINOUT MARGIN PAIR — the
   overlay's ink-sourced margins (crop edge to solveInkExtent's
   centred extent cL/cR, the same margins Point 5 paints) — read
   by IDENTITY from the pair's rails (see measureInk). Body
   centring keeps the identity read: the body is the overlay's
   first item rect, the frame is the crop extent named by the
   root viewBox. Both are exact reads of emitted coordinates
   (one decimal, as emitted) — no estimation.

   RE-SOURCING (points-build Blocker 1 = A, Mingjie 2026-12-27):
   A5's asymmetry previously read the overlay's item-UNION gap
   labels (texts[0]/texts[1]). That read was valid while the
   union approximated the pinout, but at title-size brand the
   union describes header composition, not pinout centring
   (LM358 union asym read 359.5 on the step-4 tree while its
   ink margins are exactly equal). The ink margins are what
   A5 asserts — the extent the solver itself centres — so the
   metric now reads those. Tier bounds are UNCHANGED. Corpus
   check of the new read (all 200 parts x 8 steps, step-4b
   probe): no part's ink asymmetry exceeds 0.3 — the solver
   centres the ink extent by construction, so asymmetry now
   PASSes wherever the layout is a centred design, and the
   genuine deviations live in the centre metric (below).

   GATE POLICY — THREE TIERS (Mingjie's blocker-2 ruling,
   2026-12-27: "pass on accurate, set a warning level, yellow on
   certain error and not blocking shipment, fail beyond that";
   supersedes Blocker 2's options A/B/C in the Phase 1 record):
     PASS — asym <= 5 AND centre <= 2 (the amendment bounds).
     WARN (yellow) — beyond a pass bound but <= 30 on that metric:
       printed as a warning naming fixture, step, metric and value;
       the suite still passes and the gate does NOT block shipment.
       (Measured basis on the ink read: LM317 centre 27.8 by
       design at the odd steps, ink asym 0.0 at every step.)
     FAIL — beyond 30 on any metric whose measurement is valid.
   Metrics that are INVALID BY CONSTRUCTION for a fixture class
   report WARN-by-class with the reason printed, never magnitude-
   fail, because the number does not measure what A5 asserts:
     - image parts' CENTRE read: for image.mode "replace" parts the
       overlay's body item rect is the image extent, not the body
       (Phase 1 record section 4 artefact). Their asymmetry metric
       stays magnitude-tiered normally (ink read: Pico worst
       0.0071, WROOM worst 0.3 — both PASS; the union read's
       5.5/20.3+ values were union artefacts, now retired).
     - USB Micro-B's asymmetry AND centre: one-sided crop-flush
       layout by settled design (centre reads 127.0; its ink
       margins happen to read equal, but the class rule covers
       the fixture whose layout is flush by construction).
   The centred-design fixtures (LM358, AMS1117, 74HC00,
   STM32F103C8T6) must land in PASS at every step — on the ink
   read their asymmetry is 0.0 and centre worst 0.1 at every
   step (step-4b probe, all 8 steps each). */
function measureInk(svg) {
  const g = svg.match(/<g data-measurements="1">([\s\S]*?)<\/g>/)[1];
  const rects = [...g.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)"/g)]
    .map(x => x.slice(1).map(Number));
  const vb = svg.match(/viewBox="([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+)"/)
    .slice(1).map(Number);
  const cropL = vb[0], cropR = vb[0] + vb[2], H = vb[3];
  // The pinout margin pair, by IDENTITY (not emission order):
  // the pair's rails are VERTICAL lines at the two crop edges
  // spanning the pinout items' vertical union — a span strictly
  // shorter than the frame's full height (the frame side rails
  // span 0..H and are excluded by that test; footer and beside
  // rails never touch a crop edge). Emitted coordinates are
  // one-decimal while the viewBox is raw, so crop-edge identity
  // is tested within the emission rounding (0.1). The pair's
  // inner rails sit at the ink extent's edges: the left margin
  // is the first inner rail right of the left crop edge, the
  // right margin mirrors it. A missing pair is a gate failure,
  // not a zero: asym = Infinity lands in FAIL tier.
  const lines = [...g.matchAll(/<line x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)"/g)]
    .map(m => m.slice(1).map(Number));
  const vlines = lines.filter(l => l[0] === l[2]);
  const isL = x => Math.abs(x - cropL) <= 0.1, isR = x => Math.abs(x - cropR) <= 0.1;
  const spans = new Map();
  for (const [x, y1, , y2] of vlines) {
    if (!isL(x) && !isR(x)) continue;
    if (y2 - y1 > H - 1) continue; // frame side rails: full height
    const key = y1 + "," + y2;
    if (!spans.has(key)) spans.set(key, { y1, y2, edges: new Set() });
    spans.get(key).edges.add(isL(x) ? "L" : "R");
  }
  const span = [...spans.values()].find(s => s.edges.size === 2)
    || [...spans.values()].sort((a, b) => (b.y2 - b.y1) - (a.y2 - a.y1))[0];
  let asym = Infinity;
  if (span) {
    const inner = vlines
      .filter(([, y1, , y2]) => y1 === span.y1 && y2 === span.y2)
      .map(l => l[0]).filter(x => !isL(x) && !isR(x)).sort((a, b) => a - b);
    const mL = inner.length ? inner[0] - cropL : 0;
    const mR = inner.length ? cropR - inner[inner.length - 1] : 0;
    asym = Math.abs(mL - mR);
  }
  // Body and frame by IDENTITY (reader update under Mingjie's
  // Q1=A ruling, 2026-12-27, after Layout R3 point 7 redesigned
  // the overlay): body is the FIRST dashed-red item rect (the
  // builder adds the body extent before every other item and
  // emits in add order; rails are <line>s, never rects); the
  // frame is the crop extent named by the root viewBox — the
  // same extent the pre-R3 overlay drew as its first rect.
  const body = rects[0];
  const frameCx = cropL + vb[2] / 2;
  return { asym, centre: Math.abs((body[0] + body[2] / 2) - frameCx) };
}
const A5_PASS_BOUND = { asym: 5, centre: 2 };
const A5_WARN_MAX = 30;
const a5Tier = (value, passBound) =>
  value <= passBound ? "PASS" : value <= A5_WARN_MAX ? "WARN" : "FAIL";
/* One-sided crop-flush fixtures: BOTH metrics are invalid by
   construction (the layout is flush on one side by settled design,
   so neither number measures centring). */
const A5_FLUSH_ONE_SIDED = ["USB Micro-B Receptacle (USB 2.0)"];
const A5_FLUSH_REASON = "one-sided crop-flush layout by settled design — the metric does not measure centring for this fixture";
const A5_IMAGE_CENTRE_REASON = "image part (image.mode \"replace\"): the overlay's body item rect is the image extent, not the body — the centre read does not measure body centring";
/* Returns null when the metric's measurement is valid for this
   fixture, or the by-class reason when it is invalid by
   construction. */
function a5InvalidReason(f, metric) {
  if (A5_FLUSH_ONE_SIDED.includes(f.part)) return A5_FLUSH_REASON;
  if (metric === "centre" && f.image && f.image.mode === "replace")
    return A5_IMAGE_CENTRE_REASON;
  return null;
}
/* Evaluate one fixture state at all 8 steps: a verdict per
   (step, metric) — { step, metric, value, tier, byClass, reason }.
   Invalid-by-construction metrics are WARN-by-class at every step
   (the read is invalid even when it happens to print 0.0). */
function a5Evaluate(f) {
  const verdicts = [];
  for (let step = 0; step < 8; step++) {
    const m = measureInk(renderSVG({ ...f, orient: step }, { measure: true }));
    for (const metric of ["asym", "centre"]) {
      const reason = a5InvalidReason(f, metric);
      verdicts.push(reason
        ? { step, metric, value: m[metric], tier: "WARN", byClass: true, reason }
        : { step, metric, value: m[metric], tier: a5Tier(m[metric], A5_PASS_BOUND[metric]), byClass: false, reason: null });
    }
  }
  return verdicts;
}
const a5GateOk = verdicts => !verdicts.some(v => v.tier === "FAIL");

const A5_SCOPED = ["LM358", "AMS1117", "74HC00", "STM32F103C8T6"];
await test("B43 A5: layout invariants over the centred-design fixtures (asym <= 5, centre <= 2)", () => {
  for (const name of A5_SCOPED) {
    const f = FIXTURE_PARTS.find(p => p.part === name);
    assert(f, `${name} is a fixture`);
    for (let step = 0; step < 8; step++) {
      const { asym, centre } = measureInk(renderSVG({ ...f, orient: step }, { measure: true }));
      assert(asym <= 5, `${name} step ${step}: L/R asymmetry ${asym} <= 5`);
      assert(centre <= 2, `${name} step ${step}: body centre offset ${centre} <= 2`);
    }
  }
});

await test("B43 A5 tiers: three-tier gate over every fixture (WARN prints, FAIL blocks)", () => {
  for (const f of FIXTURE_PARTS) {
    const verdicts = a5Evaluate(f);
    for (const v of verdicts) {
      if (v.tier !== "WARN") continue;
      console.log(v.byClass
        ? `     A5 WARN ${f.part} step ${v.step}: ${v.metric} ${v.value.toFixed(1)} — WARN by class: ${v.reason}`
        : `     A5 WARN ${f.part} step ${v.step}: ${v.metric} ${v.value.toFixed(1)} — beyond pass bound ${A5_PASS_BOUND[v.metric]}, within warning level ${A5_WARN_MAX} (yellow — does not block shipment)`);
    }
    if (A5_SCOPED.includes(f.part))
      assert(verdicts.every(v => v.tier === "PASS"),
        `${f.part}: centred-design fixture lands in PASS at every step`);
    const fails = verdicts.filter(v => v.tier === "FAIL");
    assert(a5GateOk(verdicts),
      `${f.part}: no FAIL-tier A5 verdict (got ${fails.map(v => `${v.metric} ${v.value.toFixed(1)} at step ${v.step}`).join(", ")})`);
  }
});

await test("B43 A5 proof: tier boundaries are exact (classifier arithmetic)", () => {
  // PASS bound is inclusive; the warning band is (bound, 30];
  // beyond 30 fails. Values are the emitted one-decimal reads.
  assert.equal(a5Tier(0, 5), "PASS", "asym 0 passes");
  assert.equal(a5Tier(5, 5), "PASS", "asym 5 == pass bound passes");
  assert.equal(a5Tier(5.1, 5), "WARN", "asym 5.1 is in the warning band");
  assert.equal(a5Tier(30, 5), "WARN", "asym 30 == warning level still warns");
  assert.equal(a5Tier(30.1, 5), "FAIL", "asym 30.1 beyond the warning level fails");
  assert.equal(a5Tier(2, 2), "PASS", "centre 2 == pass bound passes");
  assert.equal(a5Tier(2.1, 2), "WARN", "centre 2.1 is in the warning band");
  assert.equal(a5Tier(30, 2), "WARN", "centre 30 == warning level still warns");
  assert.equal(a5Tier(30.1, 2), "FAIL", "centre 30.1 beyond the warning level fails");
});

await test("B43 A5 proof: rendered WARN and FAIL cases land in their tiers", () => {
  // WARN, magnitude tier, on a real render: LM317's body sits
  // off-centre by design — centre 27.8 at the odd steps
  // (2 < 27.8 <= 30 -> WARN); its ink asymmetry is 0.0 at every
  // step (the union read's 26.0 on the Phase 1 tree was a union
  // artefact). The gate stays green.
  const lm317 = FIXTURE_PARTS.find(p => p.part === "LM317");
  const v317 = a5Evaluate(lm317);
  const c1 = v317.find(v => v.metric === "centre" && v.step === 1);
  assert.equal(c1.tier, "WARN", "LM317 step 1 centre is WARN tier");
  assert.equal(c1.value.toFixed(1), "27.8", "LM317 step 1 centre reads 27.8");
  assert(v317.some(v => v.tier === "WARN" && !v.byClass), "LM317 has magnitude-tier WARN verdicts");
  assert(a5GateOk(v317), "LM317: WARN does not block the gate");
  // FAIL, on a real render — RECALIBRATED EXEMPLAR (Blocker 1 = A
  // re-sourcing): the previous exemplar, SYN-CUSTOM-QUAD's union
  // asym 133.6, was a header-composition artefact of the retired
  // union read; on the ink read the quad's margins are exactly
  // equal (asserted below — its ink is centred by construction).
  // The rendered FAIL exemplar is now the catalogue 78xx: a
  // one-sided TO-220 layout whose BODY is genuinely off-centre —
  // centre 59.7 at step 1 (59.8 at steps 3/7), and 59.7 > 30 ->
  // FAIL; the gate rejects it. (78xx is not a gated fixture; it
  // serves here as the rendered proof that the FAIL tier fires
  // on a genuine centring deviation, not on a measurement
  // artefact.) The step-1 read was 59.8 until the spec font
  // default change (Mingjie 2026-12-27, spec normal by
  // default): at the regular spec factor the spec block and
  // frame narrow (cropW 1568 -> 1501.75 at the turned steps),
  // moving the read to 59.724 — the body is as off-centre as
  // ever; only the frame it is read against moved.
  const v78 = a5Evaluate(byPart("78xx"));
  const f1 = v78.find(v => v.metric === "centre" && v.step === 1);
  assert.equal(f1.tier, "FAIL", "78xx step 1 centre is FAIL tier");
  assert.equal(f1.value.toFixed(1), "59.7", "78xx step 1 centre reads 59.7");
  assert.equal(a5GateOk(v78), false, "78xx: FAIL blocks the gate");
  const quad = SYN_PACKAGE_FIXTURES[0];
  const pins = Array.from({ length: quad.pins }, (_, i) => ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] }));
  const quadState = canonicalizeState({ part: "SYN-CUSTOM-QUAD", pkg: "Custom", pkgCustom: structuredClone(quad),
    pins, sets: structuredClone(SYN_PARTS[0].sets) });
  const vQuad = a5Evaluate(quadState);
  assert(vQuad.every(v => v.tier === "PASS"),
    "SYN-CUSTOM-QUAD: ink read PASSes at every step (the union read's 133.6 was an artefact)");
  assert(a5GateOk(vQuad), "SYN-CUSTOM-QUAD: gate stays green on the ink read");
  // WARN by class, on real renders: Micro-B's centre magnitude
  // exceeds the warning level (127.0) yet every verdict is
  // WARN-by-class and the gate stays green — the class rule, not
  // the magnitude, is what carries it.
  const microB = FIXTURE_PARTS.find(p => A5_FLUSH_ONE_SIDED.includes(p.part));
  const vMB = a5Evaluate(microB);
  assert(vMB.every(v => v.tier === "WARN" && v.byClass), "Micro-B: every verdict is WARN by class");
  assert(vMB.some(v => v.value > A5_WARN_MAX), "Micro-B: raw magnitudes exceed the warning level (class rule is load-bearing)");
  assert(a5GateOk(vMB), "Micro-B: WARN by class does not block the gate");
  // Image parts: centre is WARN-by-class at every step; asymmetry
  // stays magnitude-tiered — on the ink read Pico's asym is
  // 0.0071 at step 0 -> PASS, not by class (the union read's 5.5
  // WARN was an artefact of the same retired read).
  // RECALIBRATION (brand interval rule, 2026-12-27): the pinned
  // read was 0.1 under Point 3. The interval rule narrows Pico's
  // frame (the brand no longer widens it), the band-centring
  // shift changes with the frame, and the ink-margin residue —
  // the Point 5 class, Delta = 2|s| <= 0.40 in image parts —
  // reads 0.0071. The verdict's TIER is unchanged (PASS, not by
  // class); only the residue's exact value moved.
  const pico = FIXTURE_PARTS.find(p => p.part === "Raspberry Pi Pico");
  const vPico = a5Evaluate(pico);
  assert(vPico.filter(v => v.metric === "centre").every(v => v.tier === "WARN" && v.byClass),
    "Pico: centre verdicts are WARN by class");
  const p0 = vPico.find(v => v.metric === "asym" && v.step === 0);
  assert.equal(p0.tier, "PASS", "Pico step 0 asym is PASS on the ink read");
  assert.equal(p0.value.toFixed(3), "0.007", "Pico step 0 asym reads 0.0071");
  assert.equal(p0.byClass, false, "Pico step 0 asym is not a by-class verdict");
  assert(a5GateOk(vPico), "Pico: gate stays green");
});

await test("B43 synthetic packages: pkgCustom fixtures build valid Custom states and render", () => {
  const [quad, hdr] = SYN_PACKAGE_FIXTURES;
  assert.equal(quad.type, "QFP", "SYN-CUSTOM-QUAD is a quad custom");
  assert(quad.sides && Object.values(quad.sides).flat()
    .some(el => el && typeof el === "object" && el.offset < 0),
    "quad fixture carries a signed offset crossing zero");
  assert.equal(hdr.type, "HDR", "SYN-CUSTOM-HDR is a header custom");
  assert.equal(hdr.header.rows, 2, "HDR fixture is 2-row");
  for (const [name, pc, count] of [["SYN-CUSTOM-QUAD", quad, quad.pins], ["SYN-CUSTOM-HDR", hdr, hdr.pins]]) {
    const pins = Array.from({ length: count }, (_, i) => ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] }));
    const st = canonicalizeState({ part: name, pkg: "Custom", pkgCustom: structuredClone(pc),
      pins, sets: structuredClone(SYN_PARTS[0].sets) });
    const svg = renderSVG(st);
    assert(svg.startsWith("<svg") && !svg.replace(/data:[^")]+/g, "data:").includes("NaN"), `${name}: renders cleanly`);
  }
});
