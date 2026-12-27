// Codec suite — the #p3. share-link codec (js/codec.js).
// One of the per-area suites imported by tests/run.mjs
// (repo-structure Phase 3: tests moved verbatim from the
// single-file suite, in their original relative order).
import { assert, orientOf, orientDefault, canonicalizeState, jsonV1Text, parseJsonV1, pkgOf, pack, unpack, encodeState, decodeState, renderSVG, GENERIC_EXAMPLE, CATALOGUE, byPart, test, blocks } from "./harness.mjs";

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

await test("colours in links: values ride the tuple; null marking elides; legacy names decode to values (format rollout C3)", async () => {
  const base = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  // Default marking (Auto) is null in state (format rollout C3)
  // and elides on the wire; decode restores the null default.
  assert.equal(base.style.markingColor, null, "default marking colour is null (Auto)");
  const backBase = await decodeState(await encodeState(base));
  assert.deepEqual([backBase.style.leadColor, backBase.style.pkgColor, backBase.style.markingColor],
    ["#c0c0c0", "#111111", null], "default colours survive the link as values");
  // Custom hex colours ride the style tuple as strings.
  const custom = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  custom.style.leadColor = "#123456"; custom.style.pkgColor = "#0a5c2e";
  custom.style.markingColor = "#fedcba";
  const backCustom = await decodeState(await encodeState(custom));
  assert.deepEqual([backCustom.style.leadColor, backCustom.style.pkgColor, backCustom.style.markingColor],
    ["#123456", "#0a5c2e", "#fedcba"], "custom hex colours round-trip");
  // A PRE-ROLLOUT link carries palette NAMES in the same slots
  // (style base [2] lead, [3] package; extension slot 19 marking);
  // decoding maps them to values in the canonicalize funnel.
  const t = pack(custom);
  assert.equal(t[6].length, 22, "non-default marking rides the style extension");
  t[6][2] = "Gold"; t[6][3] = "White"; t[6][19] = "Grey";
  const legacy = unpack(t);
  assert.deepEqual([legacy.style.leadColor, legacy.style.pkgColor, legacy.style.markingColor],
    ["#d4a017", "#f5f5f5", "#9e9e9e"], "legacy name slots decode to values");
  // The special paints ride the tuple too.
  const specials = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  specials.style.leadColor = "url(#leadGrad)"; specials.style.pkgColor = "none";
  specials.style.markingColor = "#111111";
  const backSpecials = await decodeState(await encodeState(specials));
  assert.deepEqual([backSpecials.style.leadColor, backSpecials.style.pkgColor, backSpecials.style.markingColor],
    ["url(#leadGrad)", "none", "#111111"], "special paints round-trip");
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
  assert.deepEqual(back.sets, s.sets);
  // The retired auto list does not survive the round-trip: slot 7
  // is written 0 and decode drops the field (2026-12-24).
  const want = { ...s.pkgCustom }; delete want.auto;
  assert.deepEqual(back.pkgCustom, want, "pkgCustom round-trips with auto dropped");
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

await test("link length stays reasonable", async () => {
  const frag = await encodeState(canonicalizeState(structuredClone(byPart("CH32V003J4M6"))));
  assert(frag.length < 900, `J4M6 link ${frag.length} chars`);
  console.log("     J4M6 link:", frag.length, "chars");
});

await test("malformed p3 payloads rejected with damaged-link errors", async () => {
  const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  const mutations = [
    a => { a[6] = a[6].slice(0, 5); },                 // short style
    a => { a[6][14] = 99; },                           // chartTheme unsupported
    a => { a[7] = 64; },                               // flags out of range
    a => { a[8] = [999]; },                            // set index
    a => { a[8] = -1 << 25; },                         // set mask bits
    a => { a[9] = [8, 1, 2, 3, 1, 1, 10, 0]; },        // pkgCustom type (10 = first invalid index after the (a2) appends)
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
  // Non-quads: { left, right } is the absence — and since the
  // 2026-12-24 capability correction, a stored selection is
  // first intersected with the pair the package's nature offers
  // at the stored orientation, so an impossible side loads
  // corrected instead of kept (the chart never changes:
  // selSidesOf's clamp already rendered it as corrected).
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
  assert.equal(canonicalizeState(lmAll).sides, undefined,
    "non-quad stored selection corrected to the offered pair (here the default: absence)");
  assert.equal(renderSVG(canonicalizeState(lmAll)), renderSVG(lm),
    "the capability correction never changes the chart");
});

await test("pin-number removal: legacy slot-14 num dropped on decode, never written", async () => {
  // Fixture generated with the PRE-REMOVAL codec: a SOP-8 whose
  // pin 2 carries the custom display number "A5" and pin 4 the
  // blank "" (unnumbered) in codec slot 14. Since the removal
  // (2026-12-24) the entry is shape-validated and dropped unread:
  // the pins print their true numbers.
  const legacy = "p3.ZY5BCsJQDETvMuspJF9bdVn44sq20OomzP2vIb-pIEiGJC8MSQLT67nd1w3EOi_dFQwRaDKG0Q64tTYjcrJLvKTLxKOc2ZWheO_NGhFYRgNNEpP8h961gv6lx1TBkvSXlL-0pb7fwthDjFMCJH0A";
  const st = await decodeState(legacy);
  assert(st.pins.every(p => !("num" in p)), "decoded state carries no num");
  const svg = renderSVG(st);
  assert(!svg.includes("A5"), "legacy custom text not rendered");
  assert(svg.includes(">2</text>"), "pin 2 prints its true number");
  assert(svg.includes(">4</text>"), "formerly unnumbered pin 4 prints its true number");
  // And a fresh link round-trips with no num anywhere (pack has
  // no num source left: canonicalize drops it, slot 14 unwritten).
  const s = canonicalizeState(structuredClone(byPart("LM358")));
  const back = await decodeState(await encodeState(s));
  assert(back.pins.every(p => !("num" in p)), "round-trip carries no num");
});

await test("EP consistency: pkgCustom.ep boolean — codec round-trips (true, absent) + legacy pair decodes", async () => {
  // The unified EP model: slot 14 of the pkgCustom tuple carries
  // the boolean 1 (or 0); the EP build's sized [w, l] pair form
  // still DECODES (to true) so links shared during its brief life
  // keep working.
  const base = { part: "EP Codec", pkg: "Custom",
    pkgCustom: { pins: 8, bodyW: 3.9, bodyL: 4.9, span: 6, pitch: 1.27, lead: 0.45, type: "SOIC" },
    pins: [{ n: 1, rows: [[{ label: "A", cat: "GPIO" }]] }] };
  const withEp = canonicalizeState(structuredClone(base));
  withEp.pkgCustom.ep = true;
  const tuple = pack(withEp);
  assert.equal(tuple[9][14], 1, "slot 14 writes the boolean 1");
  const backEp = await decodeState(await encodeState(withEp));
  assert.equal(backEp.pkgCustom.ep, true, "ep true survives the link");
  const none = canonicalizeState(structuredClone(base));
  assert(!pack(none)[9][14], "slot 14 empty when no EP (tuple trimmed)");
  const backNone = await decodeState(await encodeState(none));
  assert.equal(backNone.pkgCustom.ep, undefined, "absent ep stays absent");
  // Legacy: a link whose slot 14 holds the retired [w, l] pair.
  const legacy = pack(withEp);
  legacy[9][14] = [2, 3];
  assert.equal(unpack(legacy).pkgCustom.ep, true, "legacy [w, l] pair decodes to boolean true");
  // JSON v1 carries the boolean.
  const j = parseJsonV1(jsonV1Text(withEp));
  assert.equal(j.pkgCustom.ep, true, "JSON v1 carries pkgCustom.ep as true");
});
