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
  canonicalizeState, renderSVG, pkgById } from "./harness.mjs";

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
   Measurements overlay (renderSVG with {measure:true}): the overlay
   group's first four gap labels are L, R, T, B in emission order.
   Body and frame are read by IDENTITY, not emission position (see
   measureGaps): the body is the overlay's first item rect, and the
   frame is the crop extent named by the root viewBox.
   Asymmetry = |gapL - gapR|; body centring = |body centre x -
   frame centre x|. Both are exact reads of emitted coordinates
   (one decimal, as emitted) — no estimation.

   GATE POLICY — THREE TIERS (Mingjie's blocker-2 ruling,
   2026-12-27: "pass on accurate, set a warning level, yellow on
   certain error and not blocking shipment, fail beyond that";
   supersedes Blocker 2's options A/B/C in the Phase 1 record):
     PASS — asym <= 5 AND centre <= 2 (the amendment bounds).
     WARN (yellow) — beyond a pass bound but <= 30 on that metric:
       printed as a warning naming fixture, step, metric and value;
       the suite still passes and the gate does NOT block shipment.
       (Measured basis, re-calibrated on the post-R3 tree: LM317
       centre 27.8 by design; Pico asymmetry worst 10.7. On the
       Phase 1 tree LM317 read 26.0/27.8 and Pico/WROOM asymmetry
       20.3/25.7 — Layout R3 narrowed all three.)
     FAIL — beyond 30 on any metric whose measurement is valid.
   Metrics that are INVALID BY CONSTRUCTION for a fixture class
   report WARN-by-class with the reason printed, never magnitude-
   fail, because the number does not measure what A5 asserts:
     - image parts' CENTRE read: for image.mode "replace" parts the
       overlay's body item rect is the image extent, not the body
       (Phase 1 record section 4 artefact). Their asymmetry metric
       stays magnitude-tiered normally.
     - USB Micro-B's asymmetry AND centre: one-sided crop-flush
       layout by settled design (measured 130.8/127.0 on the
       post-R3 tree; 135.9/127.1 in Phase 1).
   The centred-design fixtures (LM358, AMS1117, 74HC00,
   STM32F103C8T6) must land in PASS at every step — worst measured
   0.5 / 0.1, in Phase 1 and again on the post-R3 tree. */
function measureGaps(svg) {
  const g = svg.match(/<g data-measurements="1">([\s\S]*?)<\/g>/)[1];
  const rects = [...g.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)"/g)]
    .map(x => x.slice(1).map(Number));
  const texts = [...g.matchAll(/<text[^>]*>([\d.-]+)<\/text>/g)].map(x => Number(x[1]));
  // Body and frame are identified by IDENTITY, not by emission
  // position (reader update under Mingjie's Q1=A ruling,
  // 2026-12-27, after Layout R3 point 7 redesigned the overlay):
  //   body — the FIRST dashed-red item rect in the group. The
  //     overlay builder adds the body extent before every other
  //     item (bands, ground band, footprint, legend/spec block,
  //     title, subtitle, brand, EP callout) and emits the items
  //     in add order; the margin rails are <line> elements, never
  //     rects — so rects[0] is the body item under the point-7
  //     emission, for flat and diamond poses alike.
  //   frame — the crop frame the pre-R3 overlay drew as its first
  //     rect (cropLeft..cropRight x full height) is no longer
  //     drawn; the identical extent is identified by the root
  //     viewBox ("cropLeft 0 cropW H"), so the frame centre is
  //     viewBox-min-x + viewBox-width / 2 — the same extent the
  //     old positional read (rects[0] vs rects[1]) measured
  //     against. The metric's meaning is unchanged.
  const body = rects[0];
  const vb = svg.match(/viewBox="([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+)"/)
    .slice(1).map(Number);
  const frameCx = vb[0] + vb[2] / 2;
  return { asym: Math.abs(texts[0] - texts[1]),
           centre: Math.abs((body[0] + body[2] / 2) - frameCx) };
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
    const m = measureGaps(renderSVG({ ...f, orient: step }, { measure: true }));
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
      const { asym, centre } = measureGaps(renderSVG({ ...f, orient: step }, { measure: true }));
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
  // (2 < 27.8 <= 30 -> WARN); its asym read 26.0 on the Phase 1
  // tree and improved to 0.0 under Layout R3. The gate stays
  // green.
  const lm317 = FIXTURE_PARTS.find(p => p.part === "LM317");
  const v317 = a5Evaluate(lm317);
  const c1 = v317.find(v => v.metric === "centre" && v.step === 1);
  assert.equal(c1.tier, "WARN", "LM317 step 1 centre is WARN tier");
  assert.equal(c1.value.toFixed(1), "27.8", "LM317 step 1 centre reads 27.8");
  assert(v317.some(v => v.tier === "WARN" && !v.byClass), "LM317 has magnitude-tier WARN verdicts");
  assert(a5GateOk(v317), "LM317: WARN does not block the gate");
  // FAIL, on a real render: the SYN-CUSTOM-QUAD synthetic (built
  // the same way as in the synthetic-packages test) is deliberately
  // asymmetric — asym 133.6 at step 0, and 133.6 > 30 -> FAIL; the
  // gate rejects it. (Re-calibrated on the post-R3 tree; the
  // Phase 1 tree read 116.6.) This proves the FAIL tier fires on
  // rendered data, not only on classifier inputs.
  const quad = SYN_PACKAGE_FIXTURES[0];
  const pins = Array.from({ length: quad.pins }, (_, i) => ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] }));
  const quadState = canonicalizeState({ part: "SYN-CUSTOM-QUAD", pkg: "Custom", pkgCustom: structuredClone(quad),
    pins, sets: structuredClone(SYN_PARTS[0].sets) });
  const vQuad = a5Evaluate(quadState);
  const q0 = vQuad.find(v => v.metric === "asym" && v.step === 0);
  assert.equal(q0.tier, "FAIL", "SYN-CUSTOM-QUAD step 0 asym is FAIL tier");
  assert.equal(q0.value.toFixed(1), "133.6", "SYN-CUSTOM-QUAD step 0 asym reads 133.6");
  assert.equal(a5GateOk(vQuad), false, "SYN-CUSTOM-QUAD: FAIL blocks the gate");
  // WARN by class, on real renders: Micro-B's magnitudes exceed
  // the warning level (worst 130.8) yet every verdict is
  // WARN-by-class and the gate stays green — the class rule, not
  // the magnitude, is what carries it.
  const microB = FIXTURE_PARTS.find(p => A5_FLUSH_ONE_SIDED.includes(p.part));
  const vMB = a5Evaluate(microB);
  assert(vMB.every(v => v.tier === "WARN" && v.byClass), "Micro-B: every verdict is WARN by class");
  assert(vMB.some(v => v.value > A5_WARN_MAX), "Micro-B: raw magnitudes exceed the warning level (class rule is load-bearing)");
  assert(a5GateOk(vMB), "Micro-B: WARN by class does not block the gate");
  // Image parts: centre is WARN-by-class at every step; asymmetry
  // stays magnitude-tiered (Pico asym 5.5 at step 0 -> WARN, not
  // by class; 20.3 on the Phase 1 tree — R3 narrowed it, still
  // beyond the pass bound).
  const pico = FIXTURE_PARTS.find(p => p.part === "Raspberry Pi Pico");
  const vPico = a5Evaluate(pico);
  assert(vPico.filter(v => v.metric === "centre").every(v => v.tier === "WARN" && v.byClass),
    "Pico: centre verdicts are WARN by class");
  const p0 = vPico.find(v => v.metric === "asym" && v.step === 0);
  assert.equal(p0.tier, "WARN", "Pico step 0 asym is magnitude-tier WARN");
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
