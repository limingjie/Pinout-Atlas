// Format suite — canonical state and the JSON v1 format (js/format.js).
// One of the per-area suites imported by tests/run.mjs
// (repo-structure Phase 3: tests moved verbatim from the
// single-file suite, in their original relative order).
import { assert, fs, pkgById, epOf, DEFAULT_SETS, LEAD_COLORS, PKG_COLORS, MARKING_COLORS, activePins, pinHasContent, defaultRightOrder, effectiveRightOrder, ratioCapable, pkgOf, orientOf, orientDefault, canonicalizeState, toJsonV1, jsonV1Text, parseJsonV1, fromJsonV1, rederiveSides, CUSTOM_AUTO_KEYS, CUSTOM_PKG_TYPES, SPACING_KEYS, DEFAULT_SPACING, STYLE_DEFAULTS, LINK_SPACING_KEYS, legacyDefaultOrder, svgViewBoxSize, FONT_KEYS, VIEW_VALUES, META_KEYS, PIN_NUM_STYLES, RIGHT_ORDERS, SIDE_DIR_KEYS, JSON_TOP_KEYS, JSON_DISPLAY_KEYS, JSON_STYLE_KEYS, JSON_PKG_CUSTOM_KEYS, JSON_HEADER_KEYS, JSON_IMAGE_KEYS, JSON_SET_KEYS, JSON_PIN_KEYS, JSON_BLOCK_KEYS, renderSVG, pack, unpack, encodeState, decodeState, THEMES, GENERIC_EXAMPLE, CATALOGUE, byPart, editorSource, test, blocks, canonEq } from "./harness.mjs";

await test("badges lead rows, comments end rows, after canonicalize", () => {
  for (const part of CATALOGUE) {
    const s = canonicalizeState(structuredClone(part));
    for (const pin of s.pins) for (const row of pin.rows) {
      const kinds = row.map(b => b.badge || b.badgeSpacer ? "B" : b.comment ? "C" : "F").join("");
      assert(/^B*F*C?$/.test(kinds), `row order ${kinds}`);
    }
  }
});

await test("spacing named keys + subtitleGap; side margin mirrored", () => {
  const a = canonicalizeState(structuredClone(byPart("CH32V003J4M6")));
  assert.deepEqual(Object.keys(a.style.spacing),
    ["top", "bottom", "side", "titleGap", "footerGap", "legendSpecGap", "subtitleGap", "footerBesideGap"]);
  const c = structuredClone(a); c.style.spacing.side = 80;
  const svg = renderSVG(c);
  const cx = +svg.match(/data-content-x="(\d+)"/)[1];
  const cropX = +svg.match(/viewBox="(-?\d+) 0/)[1];
  assert.equal(cx - cropX, 80, "side margin field drives both sides");
  assert.equal(pack(c)[6][12].length, 6, "codec spacing6");
  assert.deepEqual(unpack(pack(c)).style.spacing, c.style.spacing);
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
  const app = editorSource();
  assert(app.includes("function pruneEmptyPin0()"), "editor prune helper");
  assert(/function buildPins\(\) \{\s*\n\s*pruneEmptyPin0\(\);/.test(app),
    "buildPins prunes empty Pin 0");
});

/* ---- Stage 2: JSON v1 + p3 exhaustive round-trips ---- */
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
          s.style = { ...s.style, chipW: 123, chipH: 44, leadColor: "#d4a017",
            pkgColor: "#f5f5f5", silkRot, titleFs: 88, blockFs: 30, specFs: 28,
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

await test("UART predefined set: appended last (index 20), first 20 frozen", async () => {
  // USART/UART audit (2026-12-24): a predefined UART set, deep
  // violet, APPENDED to DEFAULT_SETS. The list is frozen wire
  // vocabulary — #p3. links encode sets by index/mask — so the
  // first 20 entries (names, order, colours) must never change.
  const FROZEN20 = [
    ["GPIO", "#1e9bf0", "#ffffff"], ["Power", "#ff0000", "#ffffff"],
    ["Ground", "#424242", "#ffffff"], ["Debug", "#ff7043", "#ffffff"],
    ["XTAL", "#bbdefb", "#0d2a6b"], ["ADC", "#ffc400", "#111111"],
    ["I2C", "#c04df0", "#ffffff"], ["SPI", "#0d2a6b", "#ffffff"],
    ["USART", "#ec008c", "#ffffff"], ["Timer", "#00796b", "#ffffff"],
    ["OPAMP", "#b6f000", "#111111"], ["Reset", "#ff0000", "#ffffff"],
    ["PWM", "#00bcd4", "#ffffff"], ["CAP", "#00bfa5", "#ffffff"],
    ["USB", "#90a4ae", "#ffffff"], ["Input", "#607d8b", "#ffffff"],
    ["Output", "#37474f", "#ffffff"], ["LCD", "#9e9d24", "#111111"],
    ["Default", "#78909c", "#ffffff"], ["ANT", "#b6f000", "#111111"],
  ];
  assert.equal(DEFAULT_SETS.length, 21, "DEFAULT_SETS has 21 entries");
  assert.deepEqual(DEFAULT_SETS.slice(0, 20).map(s => [s.name, s.bg, s.fg]), FROZEN20,
    "the first 20 predefined sets are unchanged (names, order, colours)");
  assert.deepEqual(DEFAULT_SETS[20], { name: "UART", bg: "#5e35b1", fg: "#ffffff" },
    "UART is appended last, deep violet, white text");
  // Codec round-trip over all 21 sets: the full list encodes and
  // decodes back identical (mask bits for indices 0..19 untouched).
  const mk = sets => { const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
    s.sets = sets; return canonicalizeState(s); };
  const all = mk(structuredClone(DEFAULT_SETS));
  canonEq(await decodeState(await encodeState(all)), all, "all-21 sets link");
  canonEq(parseJsonV1(jsonV1Text(all)), all, "all-21 sets json");
  // Auto-add on load clones the predefined UART (not the grey
  // fallback) for a pin whose cat names it but whose part omits it.
  const raw = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  raw.sets = raw.sets.filter(s => s.name !== "UART");
  raw.pins[0].rows = [[{ label: "TXD", cat: "UART" }]];
  const s2 = canonicalizeState(raw);
  assert.deepEqual(s2.sets.find(x => x.name === "UART"),
    { name: "UART", bg: "#5e35b1", fg: "#ffffff" },
    "auto-add clones the predefined UART set");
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

await test("auto keys: retired field — validated, dropped, legacy links load", async () => {
  // The Auto/Manual mechanism was removed 2026-12-24. CUSTOM_AUTO_KEYS
  // survives in format.js as the legacy vocabulary: old states' auto
  // lists still validate against it, and the codec's slot 7 (the old
  // bitmask) keeps its frozen positions on decode — but the field is
  // accept-and-drop, like pin "num": canonical states never carry it.
  assert.deepEqual(CUSTOM_AUTO_KEYS, ["bodyW", "bodyL", "span", "pitch", "lead"],
    "CUSTOM_AUTO_KEYS order is frozen (legacy bitmask positions)");
  const app = editorSource();
  assert(!app.includes("CP_AUTO_KEYS"), "editor's private auto-key list is gone");
  assert(!app.includes("CUSTOM_AUTO_KEYS"),
    "the editor no longer references the retired auto list at all");
  const mkAuto = auto => {
    const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
    s.pkg = "Custom";
    s.pkgCustom = { pins: 8, bodyW: 3.9, bodyL: 5, span: 6, pitch: 1.27,
      lead: 0.45, type: "SOIC", auto };
    return canonicalizeState(s);
  };
  const maskOf = c => pack(c).find(a => Array.isArray(a) && a.length >= 8 &&
    a[0] === 8 && a[6] === 0)[7];
  for (const auto of [[], ["pitch"], [...CUSTOM_AUTO_KEYS], ["lead", "span"]]) {
    const c = mkAuto(auto);
    assert(!("auto" in c.pkgCustom), `auto [${auto}] dropped at canonicalize`);
    assert.equal(maskOf(c), 0, "codec slot 7 is written 0 (retired bitmask)");
  }
  // A legacy tuple carrying a real bitmask (31 = every key) still
  // unpacks, and the mask is dropped, not applied.
  const legacy = mkAuto([]);
  const tuple = pack(legacy);
  const pc = tuple.find(a => Array.isArray(a) && a.length >= 8 && a[0] === 8 && a[6] === 0);
  pc[7] = 31;
  const back = canonicalizeState(unpack(tuple));
  assert(!("auto" in back.pkgCustom), "legacy auto bitmask dropped on decode");
  assert.deepEqual(back.pkgCustom, legacy.pkgCustom, "legacy link geometry untouched");
  // States written with either historical key order save identically.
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
    chipW: 150, chipH: 50, leadColor: "#c0c0c0", pkgColor: "#111111",
    markingColor: null, titleFs: 100, subtitleFs: 42, blockFs: 36,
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
  explicit.style = { chipW: 150, chipH: 50, leadColor: "#c0c0c0", pkgColor: "#111111",
    markingColor: null, titleFs: 100, subtitleFs: 42, blockFs: 36, specFs: 36,
    fonts: { title: "Sans", subtitle: "Sans", block: "Mono", spec: "Sans", silk: "Mono" },
    spacing: { ...DEFAULT_SPACING } };
  assert.equal(await encodeState(canonicalizeState(explicit)), await encodeState(bare),
    "explicit defaults elide to the same link as omitted defaults");
  assert.equal(jsonV1Text(canonicalizeState(explicit)), jsonV1Text(bare),
    "explicit defaults save to the same JSON as omitted defaults");
  // Every defaulted field off default round-trips through the link.
  const off = structuredClone(GENERIC_EXAMPLE);
  off.style = { chipW: 200, chipH: 64, leadColor: "#d4a017", pkgColor: "#f5f5f5",
    markingColor: "#9e9e9e", titleFs: 120, subtitleFs: 50, blockFs: 40, specFs: 30,
    fonts: { title: "Serif", subtitle: "Serif", block: "Sans", spec: "Mono", silk: "Sans" },
    spacing: { top: 60, subtitleGap: 33 } };
  const offC = canonicalizeState(off);
  canonEq(await decodeState(await encodeState(offC)), offC, "off-default style link");
  canonEq(parseJsonV1(jsonV1Text(offC)), offC, "off-default style json");
  // Missing entries in a spacing object also fill from
  // DEFAULT_SPACING. (This assertion used to ride through
  // migrateLegacyState's legacy spacing-array conversion; the shim
  // was removed on 2026-12-25 and the defaults-table intent is now
  // exercised directly through canonicalizeState.)
  const partial = structuredClone(GENERIC_EXAMPLE);
  partial.style = { spacing: { top: 60 } };
  const pc = canonicalizeState(partial);
  for (const k of LINK_SPACING_KEYS)
    assert.equal(pc.style.spacing[k], k === "top" ? 60 : DEFAULT_SPACING[k], `spacing default for ${k}`);
});

await test("colours: paint values in state; legacy names mapped in the funnel (format rollout C3)", async () => {
  const withStyle = style => canonicalizeState({ ...structuredClone(GENERIC_EXAMPLE), style });
  // Every legacy palette name maps to its paint value.
  const legacy = withStyle({ leadColor: "Gold", pkgColor: "White", markingColor: "Grey" });
  assert.deepEqual([legacy.style.leadColor, legacy.style.pkgColor, legacy.style.markingColor],
    ["#d4a017", "#f5f5f5", "#9e9e9e"], "legacy names map to values");
  assert.equal(withStyle({ markingColor: "Auto" }).style.markingColor, null, "Auto maps to null");
  assert.equal(withStyle({ leadColor: "Shiny gold" }).style.leadColor, "url(#leadGrad)", "Shiny gold maps to the gradient paint");
  assert.equal(withStyle({ pkgColor: "Transparent" }).style.pkgColor, "none", "Transparent maps to \"none\"");
  assert.equal(withStyle({ leadColor: "Warm silver" }).style.leadColor, "#c9bfae", "Warm silver maps");
  assert.equal(withStyle({ pkgColor: "Dark green" }).style.pkgColor, "#1b3a2a", "Dark green maps");
  // Defaults are the paint values themselves.
  const bare = withStyle({});
  assert.deepEqual([bare.style.leadColor, bare.style.pkgColor, bare.style.markingColor],
    ["#c0c0c0", "#111111", null], "colour defaults are values");
  // Hex is normalised like set colours (#rgb expands, case folds);
  // the fields' own special values pass through untouched.
  assert.equal(withStyle({ markingColor: "#FFF" }).style.markingColor, "#ffffff", "hex normalised");
  assert.equal(withStyle({ leadColor: "url(#leadGrad)" }).style.leadColor, "url(#leadGrad)", "gradient passes");
  assert.equal(withStyle({ pkgColor: "none" }).style.pkgColor, "none", "\"none\" passes");
  // A special in the wrong field, and unknown values, are errors.
  assert.throws(() => withStyle({ leadColor: "none" }), /Unknown lead color/, "lead rejects \"none\"");
  assert.throws(() => withStyle({ pkgColor: "url(#leadGrad)" }), /Unknown package color/, "package rejects the gradient");
  assert.throws(() => withStyle({ markingColor: "Purple" }), /Unknown marking color/, "unknown marking rejected");
  // The writer emits values: a state set by legacy name saves as hex.
  assert(jsonV1Text(legacy).includes('"leadColor": "#d4a017"'), "writer emits the mapped hex");
  // And a pre-rollout FILE (names in JSON) parses to values.
  const oldFile = JSON.parse(jsonV1Text(bare));
  oldFile.style = { leadColor: "Silver", pkgColor: "Black", markingColor: "Auto" };
  const parsed = parseJsonV1(JSON.stringify(oldFile));
  assert.deepEqual([parsed.style.leadColor, parsed.style.pkgColor, parsed.style.markingColor],
    ["#c0c0c0", "#111111", null], "legacy file names parse to values");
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
      if (ex.image.src) // image migration (2026-12-27): a src
        // part's REFERENCE rides the link, so the recipient's
        // chart does draw the image — from the reference, never
        // from bytes (data stays "" above).
        assert.equal(back.image.src, ex.image.src, ex.part + " src reference rides the link");
      else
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

await test("format rollout: positional sets/pins/blocks read + written, legacy forms accepted", () => {
  // The written form (2026-12-25 rollout): positional sets, tagged
  // blocks, [n, rows…, trailer?] pins, combined fonts, position
  // letters, spec as line array — and the sparse writer.
  const file = { format: "pinout-atlas", version: 1, part: "NEWFORM", pkg: "DIP-8",
    spec: ["Line one", "Line two"],
    sets: [["GPIO", "#ffffff", "#1e9bf0"], ["Power", "#ffffff", "#ff0000"]],
    pins: [
      [1, [["b", "IO", "GPIO"], ["f", "PA0", "GPIO"], ["fr", "RX_", "GPIO"], ["c", "3.3V"], ["fs"], ["bs"]]],
      [2, [["f", "GND", "Power"]], { gap: { rows: 1, mm: 0.5 }, gapSet: { rows: 0, mm: 0 } }],
      ...[3, 4, 5, 6, 7, 8].map(n => [n, []]),
    ],
    style: { fonts: { title: ["Serif", 90, "BI"], silk: ["Mono", null] },
             footPos: "R", legendPos: "L", chipW: 200 },
  };
  const s = fromJsonV1(structuredClone(file));
  assert.equal(s.spec, "Line one\nLine two", "spec array joins to the state string");
  assert.deepEqual(s.sets[0], { name: "GPIO", bg: "#1e9bf0", fg: "#ffffff" }, "set [name, fg, bg]");
  const blocks = s.pins[0].rows[0];
  // Canonical row order: badges (incl. badge spacer) first, then
  // functions/spacers, comment last — the input row's groups.
  assert.deepEqual(blocks[0], { badge: "IO", cat: "GPIO" });
  assert.deepEqual(blocks[1], { badgeSpacer: true }, "bs = badge spacer");
  assert.deepEqual(blocks[2], { label: "PA0", cat: "GPIO" });
  assert.deepEqual(blocks[3], { label: "RX_", cat: "GPIO", kind: "r" }, "fr = remap");
  assert.deepEqual(blocks[4], { spacer: true }, "fs = spacer");
  assert.deepEqual(blocks[5], { comment: "3.3V" });
  // RE-PINNED (Function 7 P7): the gap carriers are deleted —
  // the trailer is accepted and its gap fields dropped, unread.
  assert.equal(s.pins[1].gap, undefined, "gap trailer dropped (P7)");
  assert.equal(s.pins[1].gapSet, undefined, "gapSet trailer dropped (P7)");
  assert.equal(s.style.fonts.title, "Serif");
  assert.equal(s.style.titleFs, 90, "combined size splits to the flat field");
  assert.equal(s.style.bold.title, true); assert.equal(s.style.italic.title, true, "\"BI\" splits");
  assert.equal(s.style.silkFs, undefined, "silk null size = unset");
  assert.equal(s.style.footPos, "right", "position letter R");
  assert.equal(s.style.legendPos, "left", "position letter L");
  // Writer emits exactly this form, sparse: default-valued fields
  // are absent, non-defaults present.
  const out = JSON.parse(jsonV1Text(s));
  assert.deepEqual(out.spec, ["Line one", "Line two"]);
  assert.deepEqual(out.sets[0], ["GPIO", "#ffffff", "#1e9bf0"]);
  assert.deepEqual(out.pins[0][1][3], ["fr", "RX_", "GPIO"]);
  assert.equal(out.style.chipW, 200);
  assert.equal(out.style.footPos, "R"); assert.equal(out.style.legendPos, "L");
  assert.deepEqual(out.style.fonts.title, ["Serif", 90, "BI"], "combined fonts written");
  assert(!("fontSizes" in out.style) && !("bold" in out.style) && !("italic" in out.style),
    "no separate font keys written");
  assert(!("subtitle" in out) && !("display" in out) && !("view" in out),
    "sparse: default-valued top fields omitted");
  assert(!out.meta || !("author" in out.meta), "meta.author not emitted");
  assert.equal(jsonV1Text(parseJsonV1(jsonV1Text(s))), jsonV1Text(s), "sparse round-trip byte-identical");
  // Legacy forms stay readable (D7): object sets/pins/blocks,
  // string spec, separate fontSizes/bold/italic, word positions.
  const legacy = { format: "pinout-atlas", version: 1, part: "OLD", pkg: "DIP-8",
    spec: "One\nTwo",
    sets: [{ name: "GPIO", bg: "#1e9bf0", fg: "#ffffff" }],
    pins: [{ n: 1, rows: [[{ label: "PA0", cat: "GPIO" }]] },
           ...[2, 3, 4, 5, 6, 7, 8].map(n => ({ n, rows: [[]] }))],
    style: { fonts: { title: "Serif" }, fontSizes: { title: 90 }, bold: { title: true },
             footPos: "right", legendPos: "centre" } };
  const ls = fromJsonV1(structuredClone(legacy));
  assert.equal(ls.spec, "One\nTwo");
  assert.equal(ls.style.fonts.title, "Serif");
  assert.equal(ls.style.titleFs, 90, "legacy fontSizes folds in");
  assert.equal(ls.style.bold.title, true, "legacy bold folds in");
  assert.equal(ls.style.footPos, "right");
  assert.equal(ls.style.legendPos, "centre");
  // Bad positional forms are errors, not guesses.
  const badTag = structuredClone(file); badTag.pins[0][1][0] = ["x", "IO", "GPIO"];
  assert.throws(() => fromJsonV1(badTag), /unknown block tag "x"/);
  const badSet = structuredClone(file); badSet.sets = [["GPIO", "#ffffff"]];
  assert.throws(() => fromJsonV1(badSet), /positional set is \[name, fg, bg\]/);
  const badPin = structuredClone(file); badPin.pins[0] = ["one", []];
  assert.throws(() => fromJsonV1(badPin), /starts with its number/);
});

await test("format rollout: sparse stripping is per-role for fonts (HDR-shaped part)", () => {
  // A role is stripped iff its whole [family, size, attrs] triple
  // equals the default role triple; a deviating role keeps its
  // line even when the rest of the style is default.
  const s = canonicalizeState({ part: "ROLE", pkg: "SOP-8",
    pins: Array.from({ length: 8 }, (_, k) => ({ n: k + 1, rows: [[]] })),
    style: { fonts: { spec: "Serif" }, specFs: 30, italic: { spec: true }, bold: { spec: false } } });
  const out = JSON.parse(jsonV1Text(s));
  assert.deepEqual(out.style.fonts, { spec: ["Serif", 30, "I"] },
    "only the deviating role survives stripping");
  const back = parseJsonV1(jsonV1Text(s));
  assert.equal(back.style.fonts.spec, "Serif");
  assert.equal(back.style.specFs, 30);
  assert.equal(back.style.italic.spec, true);
  assert.equal(back.style.bold.spec, false);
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
  // fontSizes / bold / italic are no longer file keys (format
  // rollout 2026-12-25): sizes and attrs live inside the combined
  // fonts roles, so the style table and the schema both lack them.
  assert(!("fontSizes" in schema.properties.style.properties), "schema: no fontSizes key");
  assert(!("bold" in schema.properties.style.properties), "schema: no bold key");
  assert(!("italic" in schema.properties.style.properties), "schema: no italic key");
  eqSet(P(schema.properties.style.properties.underline), FONT_KEYS, "style.underline");
  eqSet(P(schema.properties.style.properties.spacing), SPACING_KEYS, "style.spacing");
  eqSet(P(schema.properties.pkgCustom), JSON_PKG_CUSTOM_KEYS, "pkgCustom");
  eqSet(P(schema.properties.pkgCustom.properties.header), JSON_HEADER_KEYS, "pkgCustom.header");
  eqSet(P(schema.properties.image), JSON_IMAGE_KEYS, "image");
  eqSet(P(schema.$defs.setObject), JSON_SET_KEYS, "sets[] object form");
  eqSet(P(schema.$defs.pinObject), JSON_PIN_KEYS, "pins[] object form");
  // RE-PINNED (Function 7 P7): the gap trailer keys and the gap
  // value def are deleted with the carriers — the trailer carries
  // only the legacy "num".
  eqSet(P(schema.$defs.pinTrailer), ["num"], "pins[] trailer");
  assert(!("gap" in schema.$defs), "schema: no gap def");
  eqSet(P(schema.$defs.block), JSON_BLOCK_KEYS, "blocks");
  eqSet(P(schema.properties.pkgCustom.properties.sidePins4), SIDE_DIR_KEYS, "sidePins4 sides");
  // (sideOrder4 deleted with the carriers, P7.)
  eqSet(P(schema.properties.sideDir), SIDE_DIR_KEYS, "sideDir sides");
  // meta is the one open object: known keys pinned, extras allowed
  // (the loader preserves them verbatim).
  eqSet(P(schema.properties.meta), META_KEYS, "meta known keys");
  assert(schema.properties.meta.additionalProperties !== false, "meta stays open");
  // Enums the code carries as tables:
  eqSet(schema.properties.pkgCustom.properties.type.enum, CUSTOM_PKG_TYPES, "pkgCustom.type enum");
  eqSet(schema.properties.pkgCustom.properties.auto.items.enum, CUSTOM_AUTO_KEYS, "pkgCustom.auto enum");
  // Colours (format rollout C3): the schema no longer enumerates
  // palette names — the written form is the paint value. Pin the
  // stated forms, and pin that every value the legacy name map
  // (the data.js tables) can produce is one of those forms.
  const HEX6 = "^#[0-9a-f]{6}$";
  const lcS = schema.properties.style.properties.leadColor;
  assert.equal(lcS.anyOf[0].pattern, HEX6, "leadColor hex form");
  assert.deepEqual(lcS.anyOf[1].enum, [LEAD_COLORS["Shiny gold"]], "leadColor special is the gradient paint");
  const pcS = schema.properties.style.properties.pkgColor;
  assert.equal(pcS.anyOf[0].pattern, HEX6, "pkgColor hex form");
  assert.deepEqual(pcS.anyOf[1].enum, [PKG_COLORS.Transparent], "pkgColor special is the Transparent paint");
  const mcS = schema.properties.style.properties.markingColor;
  assert.equal(mcS.pattern, HEX6, "markingColor hex form");
  assert(mcS.type.includes("null") && MARKING_COLORS.Auto === null, "markingColor null is Auto");
  for (const [table, special] of [[LEAD_COLORS, "url(#leadGrad)"], [PKG_COLORS, "none"], [MARKING_COLORS, undefined]])
    for (const v of Object.values(table))
      assert(v === null || v === special || /^#[0-9a-f]{6}$/.test(v),
        `legacy map value ${v} is a writable colour form`);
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
    // Sets and pins are positional in the written form (format
    // rollout 2026-12-25): coverage = the schema states the
    // positional branches and the writer's shapes match them.
    for (const s of j.sets) {
      assert(Array.isArray(s) && s.length === 3, "sets[]: writer emits [name, fg, bg]");
      assert(schema.$defs.setPositional, "schema states the positional set form");
    }
    for (const p of j.pins) {
      assert(Array.isArray(p) && Number.isInteger(p[0]), "pins[]: writer emits [n, row, …]");
      assert(schema.$defs.pinPositional, "schema states the positional pin form");
      const rest = p.slice(1);
      const trailer = rest.length && rest[rest.length - 1] !== null &&
        typeof rest[rest.length - 1] === "object" && !Array.isArray(rest[rest.length - 1])
        ? rest[rest.length - 1] : null;
      const rows = trailer ? rest.slice(0, -1) : rest;
      if (trailer) {
        covered(Object.keys(trailer), schema.$defs.pinTrailer.properties, "pin trailer");
        for (const g of [trailer.gap, trailer.gapSet, ...(trailer.gapList || [])])
          if (g) covered(Object.keys(g), schema.$defs.gap.properties, "pin gap");
      }
      for (const row of rows) for (const b of row) {
        assert(Array.isArray(b) && ["f", "fr", "b", "c", "fs", "bs"].includes(b[0]),
          "blocks: writer emits tagged arrays");
        assert(schema.$defs.blockTagged, "schema states the tagged block form");
      }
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
  assert.equal(imgJson.style.pkgColor, "none", "IMG canonical colour is \"none\" (Transparent)");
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
  const app = editorSource();
  assert(!fmt.includes("showNumbers: im.showNumbers") && !fmt.includes("leaders: im.leaders")
    && !fmt.includes('"image.anchors" must'), "format.js no longer validates/stores the fields");
  assert(!cod.includes("im.showNumbers") && !cod.includes("im.leaders") && !cod.includes("im.anchors")
    && !cod.includes('"image anchor"'), "codec no longer packs/parses the fields");
  assert(!app.includes("anchors: {}"), "editor image seed carries no anchors");
  assert(JSON_IMAGE_KEYS.includes("anchors") && JSON_IMAGE_KEYS.includes("showNumbers")
    && JSON_IMAGE_KEYS.includes("leaders"), "acceptance table keeps the legacy keys");
});

await test("image.src: linked source is the one source (canonicalize, JSON, link, render)", async () => {
  // SPEC-FINAL (2026-12-25): src present+valid ⇒ data cleared,
  // link forced null; the reference rides the share link as
  // imageExt's optional 7th element; the renderer draws from src.
  // Embedded base fixture: the Raspberry Pi Pico — since the
  // 2026-12-27 image migration it is the library's remaining big
  // embedded IMG part (Arduino Uno, this test's former base, now
  // carries a sibling src itself).
  const base = () => structuredClone(byPart("Raspberry Pi Pico"));
  const withSrc = (src, extra = {}) => {
    const raw = base();
    raw.image = { ...raw.image, src, iw: 530, ih: 757, ...extra };
    return canonicalizeState(raw);
  };
  const SIB = "library/board/arduino/Arduino-Uno--Custom.webp";
  const EXT = "https://example.com/photos/board.JPG?size=full";
  for (const src of [SIB, EXT, "https://example.com/a/b.webp", "library/x/y.png"]) {
    const s = withSrc(src, { link: "data:image/webp;base64,AAAA" });
    assert.equal(s.image.src, src, src + ": src kept");
    assert.equal(s.image.data, "", src + ": embedded bytes cleared");
    assert.equal(s.image.link, null, src + ": share copy forced null");
    assert.equal(s.image.iw, 530); assert.equal(s.image.ih, 757);
    assert(renderSVG(s).includes(`href="${src}"`), src + ": render draws the reference");
    // JSON v1 round-trips src unchanged.
    const j = parseJsonV1(jsonV1Text(s));
    assert.equal(j.image.src, src, src + ": JSON round-trip");
    assert.equal(j.image.data, ""); assert.equal(j.image.link, null);
    // Share link: the reference itself travels (slot 15, 7th element).
    const frag = await encodeState(s);
    const back = await decodeState(frag);
    assert.equal(back.image.src, src, src + ": link round-trip carries src");
    assert.equal(back.image.data, "", src + ": no bytes in link");
    assert.equal(back.image.link, null, src + ": no copy in link");
    assert.equal(back.image.iw, 530); assert.equal(back.image.ih, 757);
    assert(renderSVG(back).includes(`href="${src}"`), src + ": recipient renders the image");
  }
  // Refusals at canonicalize: http:// and linked SVG are errors
  // naming the rule; other unusable forms are dropped, not stored.
  for (const bad of ["http://example.com/x.png", "https://example.com/x.svg",
                     "library/board/x.svg", "library/x/y.gif.svg"]) {
    assert.throws(() => withSrc(bad), /Image link refused|Linked SVG/, bad + " refused");
  }
  for (const drop of ["https://example.com/page.html", "ftp://example.com/x.png",
                      "library/x/y.gif", "images/x.png", "https://example.com/x.bmp"]) {
    const s = withSrc(drop);
    assert(!("src" in s.image) || !s.image.src, drop + ": dropped by canonicalize");
  }
  // A src state whose dims are unknown still renders (layout uses
  // the stored dims when present; absence never blocks the image).
  const noDims = base();
  noDims.image = { ...noDims.image, src: SIB }; delete noDims.image.iw; delete noDims.image.ih;
  assert(renderSVG(canonicalizeState(noDims)).includes(`href="${SIB}"`));
  // Embedded states are untouched: no src key appears.
  const emb = canonicalizeState(base());
  assert(!("src" in emb.image), "embedded image gains no src key");
  assert(emb.image.data.length > 1000, "embedded bytes stand");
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
  const app = editorSource();
  const format = fs.readFileSync(new URL("../js/format.js", import.meta.url), "utf8");
  assert(format.includes("export function svgViewBoxSize"), "parser exported from format.js");
  for (const [name, src] of [["render.js", render], ["app.js", app]])
    assert(!src.includes("viewBox\\s*="), `${name} holds no private viewBox regex`);
  assert(render.includes("svgViewBoxSize(svg)"), "imageDims routes through the shared parser");
  assert(app.includes("svgViewBoxSize(text)"), "svgNaturalDims routes through the shared parser");
  assert(app.includes("Math.round(size[0])"), "the editor still rounds into stored iw/ih");
  assert(app.includes("match(/<svg[^>]*\\swidth"), "the editor keeps its width/height-attr fallback");
});

await test("item A: per-side direction — sideDir model, legacy migration, chart untouched", async () => {
  const js = editorSource();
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
  const pi = canonicalizeState(structuredClone(byPart("Raspberry Pi GPIO")));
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
  // the FIXED-direction header on every named group (Mingjie
  // 2026-12-25 23:45: the per-side reorder is CANCELLED — the
  // editor reads no sideDir, flips nothing for display, and
  // the drag commits read the DOM in chart order directly).
  assert(js.includes('lbl.className = "pinSideName"') &&
    js.includes('ind.className = "pinDirBtn"') &&
    js.includes('txt.className = "pinDirText"') &&
    !js.includes("rightOrderCtl") &&
    !js.includes("sideDisplayFlipped") &&
    !js.includes("state.sideDir"),
    "fixed-direction header built: name cell, static direction arrow, range text; no reorder machinery");
  assert(js.includes("function displayGroups()") &&
    js.includes("return pinGroups();") &&
    !js.includes("items.reverse()"),
    "no display flip: groups pass through unflipped; buildPins lists band order verbatim");
  // Fixed group order (Mingjie's ruling): Left -> Bottom ->
  // Right -> Top, in the editor groups AND the Orientation readout.
  assert(js.includes("const GROUP_ORDER = { L: 0, B: 1, R: 2, T: 3 };") &&
    js.includes('["left", "bottom", "right", "top"].filter(k => eff.has(k))'),
    "groups and readout share the fixed Left -> Bottom -> Right -> Top order");
  assert(css.includes(".pinSideHdr .pinSideName{flex:0 0 54px}") &&
    !css.includes(".pinDirBtn.on{") &&
    !css.includes("rightOrderCtl"),
    "direction indicator is static in CSS (no flipped state)");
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
  // (d) a beyond-count pin whose only content is a comment (or a
  // spacer / badge) is KEPT. RE-PINNED (Function 7 P7): a pin
  // whose only extra is a gap carrier is NO LONGER kept — the
  // carriers are deleted, so the pin is empty like the num case.
  for (const extra of [{ gap: { rows: 1, mm: 0 } }, { gapSet: { rows: 0, mm: 0 } },
                       { gapList: [{ rows: 2, mm: 0 }] }]) {
    const kept = mkPart("DIP-8", [...Array.from({ length: 8 }, (_, i) => fnPin(i + 1)),
      { n: 9, rows: [[]], ...extra }]);
    assert(!kept.pins.some(p => p.n === 9),
      "pin 9 with only " + Object.keys(extra)[0] + " dropped as empty (P7)");
  }
  // A beyond-count pin whose only extra is a legacy "num" is NOT
  // kept: pin-number customization was removed (2026-12-24), so the
  // dropped key leaves the pin empty like any contentless stray.
  const numOnly = mkPart("DIP-8", [...Array.from({ length: 8 }, (_, i) => fnPin(i + 1)),
    { n: 9, rows: [[]], num: "X" }]);
  assert(!numOnly.pins.some(p => p.n === 9),
    "pin 9 with only a legacy num dropped as empty");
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
  const app = editorSource();
  const rz = app.slice(app.indexOf("function resizePins"), app.indexOf("const snapPins"));
  assert(rz.includes("pinHasContent(p)") && rz.includes("p.n <= count"),
    "resizePins drops beyond-count empty pins on a switch");
});

await test("side capability correction: impossible stored sides load corrected (2026-12-24)", () => {
  const hdr = sides => ({ part: "HDR-1x8", pkg: "Custom",
    pkgCustom: { bodyL: 20.32, bodyW: 2.54, header: { kind: "header", pitch: 2.54, positions: 8, rows: 1 },
      lead: 0.64, pins: 8, pitch: 2.54, span: 2.54, type: "HDR" },
    pins: Array.from({ length: 8 }, (_, i) => ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })),
    sets: [], sides });
  const hdrBad = canonicalizeState(hdr(["top", "bottom"]));
  assert.equal(hdrBad.sides, undefined,
    "1-row header: a stored Top/Bottom selection corrects to the default (Right) pick");
  assert.equal(renderSVG(hdrBad), renderSVG(canonicalizeState(hdr())),
    "1-row header: the correction renders exactly the default pick");
  assert.deepEqual(canonicalizeState(hdr(["left"])).sides, ["left"],
    "1-row header: the exact [\"left\"] pick is kept");
  assert.equal(canonicalizeState(hdr(["right"])).sides, undefined,
    "1-row header: [\"right\"] is the default pick, stored as absence");
  assert.equal(canonicalizeState(hdr(["top", "left"])).sides, undefined,
    "1-row header: a mixed impossible list corrects to the default pick, not a phantom Left pick");
  const dip = canonicalizeState(structuredClone(byPart("74HC00")));
  const dipTop = canonicalizeState({ ...structuredClone(dip), sides: ["top"] });
  assert.equal(dipTop.sides, undefined,
    "DIP-14 at 90°: a stored Top side corrects away (the offered pair is Left/Right)");
  assert.equal(renderSVG(dipTop), renderSVG(dip),
    "DIP-14: the corrected state renders byte-identical to the default state");
  const dipTB = canonicalizeState({ ...structuredClone(dip), orient: 2, sides: ["top", "bottom"] });
  assert.equal(dipTB.sides, undefined,
    "DIP-14 at 180°: a stored Top/Bottom list names chart sides — under the part-frame selection (2026-12-24 unification) a DIP's only edges are Left/Right, so it corrects to the default");
  assert.equal(renderSVG(dipTB),
    renderSVG(canonicalizeState({ ...structuredClone(dip), orient: 2 })),
    "DIP-14 at 180°: the corrected state renders byte-identical to the default state (the pair is locked on either way)");
  const dipLT = canonicalizeState({ ...structuredClone(dip), sides: ["left", "top"] });
  assert.deepEqual(dipLT.sides, ["left"],
    "DIP-14 at 90°: a mixed list keeps only the offered side");
  const stm = canonicalizeState(structuredClone(byPart("STM32F103C8T6")));
  assert.deepEqual(canonicalizeState({ ...structuredClone(stm), sides: ["top"] }).sides, ["top"],
    "quad package: all four sides are capable, a stored selection is kept");
  const esp = canonicalizeState(structuredClone(byPart("ESP32-WROOM-32")));
  assert.deepEqual(canonicalizeState({ ...structuredClone(esp), sides: ["top"] }).sides, ["top"],
    "image package: the user defines the sides, a stored selection is kept");
  // rederiveSides: the same correction applied live on a package
  // switch / header shape change in the editor.
  const flipped = canonicalizeState(hdr());
  flipped.sides = ["left", "right"];
  rederiveSides(flipped);
  assert.equal(flipped.sides, undefined,
    "rederive: a multi-side selection does not survive the header becoming 1-row");
  const switched = canonicalizeState(structuredClone(stm));
  switched.pkg = "DIP-14"; delete switched.pkgCustom;
  switched.orient = 0; switched.sides = ["top", "left", "right", "bottom"];
  rederiveSides(switched);
  assert.equal(switched.sides, undefined,
    "rederive: quad -> DIP keeps the DIP's part-frame pair (Left/Right), which is the default — stored as absence (the chart pair Top/Bottom at 0° is those same edges turned, via selSidesOf)");
});

await test("bundle: Keep Ratio — default on, coercion, JSON + codec slot 27, ratioCapable verdicts", () => {
  // Mingjie 2026-12-24: "In layout -> pinout, as an option for
  // keeping the ratio, by default true. For library components
  // not for it, disable the option."
  // Default: a state without the field canonicalizes ON, and a
  // legacy link (tuple shorter than slot 27) decodes ON.
  const stm = canonicalizeState(structuredClone(byPart("STM32F103C8T6")));
  assert.equal(stm.keepRatio, true, "default is ON when the field is absent");
  assert.equal(unpack(pack(stm).slice(0, 27)).keepRatio, true,
    "legacy tuple without slot 27 loads with the ratio applied");
  assert.equal(pack(stm)[27], undefined,
    "the default never grows a link (no slot 27 for an ON state)");
  // JSON: always emitted, round-trips both ways.
  assert.equal(toJsonV1(stm).display.keepRatio, true, "JSON emits display.keepRatio");
  const off = canonicalizeState({ ...structuredClone(byPart("STM32F103C8T6")), keepRatio: false });
  assert.equal(off.keepRatio, false, "explicit OFF survives canonicalize on a capable part");
  assert.equal(parseJsonV1(jsonV1Text(off)).keepRatio, false, "JSON round-trip of OFF");
  assert.equal(parseJsonV1(jsonV1Text(stm)).keepRatio, true, "JSON round-trip of ON");
  // Codec slot 27: OFF on a capable part writes 1 at index 27
  // and decodes back to false.
  const t = pack(off);
  assert.equal(t.length, 28, "OFF on a capable part appends slot 27");
  assert.equal(t[27], 1, "slot 27 carries OFF as 1");
  assert.equal(unpack(t).keepRatio, false, "slot 27 round-trip");
  const damaged = pack(off); damaged[27] = 7;
  assert.throws(() => unpack(damaged), /keep ratio/,
    "a damaged slot 27 value is rejected");
  // ratioCapable verdicts across the whole library, from DATA:
  // exactly the multi-row parts (bonded-pad CH32V003J4M6,
  // CH32V004F6P1, CH32V005F6P6, CH32V006F8P6, CH32X033F8P6) and
  // the twenty-two Image parts (fourteen boards + the eight USB
  // connectors) are incapable; everything else is capable.
  const incapable = [];
  for (const part of CATALOGUE) {
    const st = canonicalizeState(structuredClone(part));
    if (!ratioCapable(pkgOf(st), st.pins)) incapable.push(st.part);
    // canonicalize agrees with the helper on every part
    assert.equal(st.keepRatio, ratioCapable(pkgOf(st), st.pins),
      st.part + ": canonical keepRatio is the capability verdict");
  }
  assert.deepEqual(incapable.sort(), [
    "Adafruit Feather", "Arduino Nano", "BBC micro:bit", "Blue Pill",
    "ESP32-S3 DevKitC-1", "NodeMCU V2", "SparkFun Pro Micro",
    "Teensy 4.0", "Wemos D1 Mini",
    "Arduino Uno", "CH32V003J4M6", "CH32V004F6P1", "CH32V005F6P6",
    "CH32V006F8P6", "CH32X033F8P6",
    "ESP32 DevKitC", "ESP32-WROOM-32", "ESP32-WROOM-32E", "USB Micro-B Receptacle (USB 2.0)",
    "USB Micro-B Receptacle (USB 3.0)", "USB Mini-B Receptacle (USB 2.0)",
    "Raspberry Pi Pico", "USB Type-A Receptacle (USB 2.0)",
    "USB Type-A Receptacle (USB 3.0)", "USB Type-B Receptacle (USB 2.0)",
    "USB Type-B Receptacle (USB 3.0)", "USB Type-C Receptacle (Full-Featured)"].sort(),
    "incapable = the five multi-row parts + the twenty-two Image parts");
  // The verdict is data-driven, not a name list: the SAME part
  // with its multi-row pins flattened becomes capable, and a
  // capable part given a multi-row pin becomes incapable.
  const f4 = canonicalizeState(structuredClone(byPart("CH32V003J4M6")));
  assert.equal(ratioCapable(pkgOf(f4), f4.pins), false, "J4M6 multi-row data -> incapable");
  const flat = f4.pins.map(p => ({ ...p, rows: [p.rows.flat()] }));
  assert.equal(ratioCapable(pkgOf(f4), flat), true, "flattened rows -> capable");
  const stmMulti = [...stm.pins, { n: 99, rows: [[{ label: "A", cat: "GPIO" }], [{ label: "B", cat: "GPIO" }]] }];
  assert.equal(ratioCapable(pkgOf(stm), stmMulti), false, "one multi-row pin -> incapable");
  assert.equal(ratioCapable({ img: true }, stm.pins), false, "an Image package is never capable");
  // Coercion: ON stored for an incapable part loads OFF, and an
  // incapable part's link carries no slot 27 (the value is
  // derivable at decode), so its tuple keeps its earlier length.
  const f4on = canonicalizeState({ ...structuredClone(byPart("CH32V003J4M6")), keepRatio: true });
  assert.equal(f4on.keepRatio, false, "ON for J4M6 coerces OFF at load");
  assert.equal(pack(f4on)[27], undefined, "no slot 27 for an incapable part");
  assert.equal(unpack(pack(f4on)).keepRatio, false, "decode re-derives the coerced OFF");
  // Editor wiring: the Layout switch, its toggle-table entry and
  // the Layout sync (incl. the disabled facet) all exist.
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert(html.includes('data-show="keepRatio"') && html.includes('aria-label="Keep Body Ratio"') &&
    html.includes('<span class="capTxt">Keep Body Ratio</span>'),
    "the Keep Body Ratio switch sits in the Layout Pinout block's toggle grid");
  const js = editorSource();
  assert(js.includes("keepRatio: [() => state.keepRatio !== false,"),
    "SHOW_TOGGLES drives the switch like its siblings");
  assert(js.includes("keepRatio: state.keepRatio !== false,") &&
    js.includes("disabled: !ratioCapable(pkgOf(state), state.pins)"),
    "Layout sync mirrors the state and disables the switch by the one verdict");

});

await test("bundle: Show Badges — default on, JSON + codec slot 28 (written only when off)", () => {
  // Mingjie 2026-12-24 12:43 (prototype) + 13:37 (ship ruling):
  // a Show Badges switch in Layout -> Pinout; badges off hides
  // the discs in the chart only and RECLAIMS the badge column
  // (see the render suite). Default ON: a state without the
  // field canonicalizes ON, and a legacy link (tuple shorter
  // than slot 28) decodes ON.
  const stm = canonicalizeState(structuredClone(byPart("STM32F103C8T6")));
  assert.equal(stm.showBadges, true, "default is ON when the field is absent");
  assert.equal(pack(stm)[28], undefined,
    "the default never grows a link (no slot 28 for an ON state)");
  assert.equal(unpack(pack(stm).slice(0, 28)).showBadges, true,
    "legacy tuple without slot 28 loads with badges shown");
  // JSON: always emitted, round-trips both ways.
  assert.equal(toJsonV1(stm).display.showBadges, true, "JSON emits display.showBadges");
  const off = canonicalizeState({ ...structuredClone(byPart("STM32F103C8T6")), showBadges: false });
  assert.equal(off.showBadges, false, "explicit OFF survives canonicalize");
  assert.equal(parseJsonV1(jsonV1Text(off)).showBadges, false, "JSON round-trip of OFF");
  assert.equal(parseJsonV1(jsonV1Text(stm)).showBadges, true, "JSON round-trip of ON");
  // Codec slot 28: OFF writes 1 at index 28 (slots before it
  // padded exactly as slot 27's discipline: slot 27 padded 0,
  // which reads back as Keep Ratio's default ON) and decodes
  // back to false.
  const t = pack(off);
  assert.equal(t.length, 29, "OFF appends slot 28");
  assert.equal(t[27], 0, "slot 27 padded with 0 (Keep Ratio default) on the way to slot 28");
  assert.equal(t[28], 1, "slot 28 carries OFF as 1");
  assert.equal(unpack(t).showBadges, false, "slot 28 round-trip");
  const damaged = pack(off); damaged[28] = 7;
  assert.throws(() => unpack(damaged), /show badges/,
    "a damaged slot 28 value is rejected");
});

await test("SVG safety unification: one svgsafe rule at the import gate (2026-12-25)", async () => {
  // Mingjie's ruling: reject dangerous, clean+warn benign (the
  // cleaning half is the upload door's, pinned in editor.mjs).
  // The gate is no longer a byte-regex deny-list: stored bytes
  // must be in the sanitizer's output language, checked by the
  // shared pure checker in js/svgsafe.js. Every case below that
  // is ACCEPTED by the pre-fix gate (raw <style>, <foreignObject>,
  // <animate>, DOCTYPE/ENTITY, non-SVG bytes, and a scripted SVG
  // wrapped in base64) must now throw; the false positive (visible
  // <text> wording) must now pass.
  const { checkSvgSafety, svgDanger } = await import("../js/svgsafe.js");
  const lm = byPart("LM358");
  const uri = s => "data:image/svg+xml," + encodeURIComponent(s);
  const gate = data => () => canonicalizeState({ ...structuredClone(lm),
    image: { mode: "overlay", data } });
  const good = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#f00"/></svg>';
  assert.equal(canonicalizeState({ ...structuredClone(lm),
    image: { mode: "overlay", data: uri(good) } }).image.data, uri(good),
    "a plain clean SVG passes the gate unchanged");
  assert.throws(gate(uri('<svg><script>alert(1)</script></svg>')),
    /sanitized.*<script>/, "a scripted SVG is rejected, naming the script");
  assert.throws(gate(uri('<svg onload="alert(1)"><rect width="1" height="1"/></svg>')),
    /sanitized.*event-handler/, "an onload handler is rejected, naming the handler");
  assert.throws(gate(uri('<svg><foreignObject width="10"><body>x</body></foreignObject></svg>')),
    /sanitized/, "a foreignObject SVG is rejected (accepted pre-fix)");
  assert.throws(gate(uri('<svg><style>.a{fill:red}</style><rect width="1" height="1"/></svg>')),
    /sanitized.*<style>/, "a raw <style> element is rejected (accepted pre-fix)");
  assert.throws(gate(uri('<svg><rect width="1" height="1"><animate attributeName="x" values="0;1"/></rect></svg>')),
    /sanitized/, "a SMIL <animate> element is rejected (accepted pre-fix)");
  assert.throws(gate(uri('<!DOCTYPE svg [<!ENTITY x "y">]><svg><rect width="1" height="1"/></svg>')),
    /sanitized.*DOCTYPE/, "a DOCTYPE/ENTITY SVG is rejected (accepted pre-fix)");
  assert.throws(gate(uri('<html><body>hi</body></html>')),
    /sanitized/, "bytes that are not an SVG document are rejected (accepted pre-fix)");
  // The verified hole: a base64-wrapped scripted SVG sailed
  // through the old gate (the regex only ever saw base64).
  const b64 = "data:image/svg+xml;base64,"
    + Buffer.from('<svg><script>alert(1)</script></svg>').toString("base64");
  assert.throws(gate(b64), /sanitized.*plain URI-encoded/,
    "a base64-wrapped scripted SVG is rejected (passed the old gate entirely)");
  const charset = "data:image/svg+xml;charset=utf-8,"
    + encodeURIComponent('<svg><script>alert(1)</script></svg>');
  assert.throws(gate(charset), /sanitized.*plain URI-encoded/,
    "a charset-wrapped scripted SVG is rejected");
  // Character data is data: visible words are not markup.
  const words = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><text x="1" y="2">href= and javascript: notes</text></svg>';
  assert.equal(canonicalizeState({ ...structuredClone(lm),
    image: { mode: "overlay", data: uri(words) } }).image.data, uri(words),
    "a <text> whose visible words read href=/javascript: passes (rejected pre-fix)");
  // The shared checkers themselves, door-independent.
  assert.equal(checkSvgSafety(good).ok, true, "checker accepts a clean SVG");
  assert.equal(svgDanger('<svg><script>x</script></svg>')[0], "a <script> element",
    "danger scan names a script");
  assert.equal(svgDanger('<svg><a href="https://evil.example/x"><rect width="1" height="1"/></a></svg>').length, 1,
    "danger scan names an external href");
  assert.deepEqual(svgDanger('<svg><metadata>cruft</metadata><rect width="1" height="1"/></svg>'), [],
    "danger scan leaves benign cruft (metadata) to clean+warn");
  assert.deepEqual(svgDanger('<svg><style>.a{fill:#f00}</style><rect class="a" width="1" height="1"/></svg>'), [],
    "danger scan leaves convertible CSS to clean+warn");
  assert.equal(svgDanger('<svg><style>@import "https://evil.example/x.css";</style></svg>').length, 1,
    "danger scan names a <style> @import");
});

await test("package orient resolution: part > package > class default (amendment 2, 2026-12-26)", () => {
  // Class default only: an ordinary 2-side part with no package
  // orient stores no orient field (absence = step 1).
  const plain = canonicalizeState(structuredClone(byPart("LM358")));
  assert(!("orient" in plain), "LM358: no package orient, absence = class default 1");
  assert.equal(orientOf(pkgOf(plain), plain).steps, 1, "LM358 resolves class default step 1");
  // Package beats class: a Custom IMG package declaring orient 0
  // (the USB / micro:bit pose) resolves step 0 with NO part field.
  const usb = canonicalizeState({ ...structuredClone(byPart("USB Micro-B Receptacle (USB 2.0)")) });
  assert.equal(usb.pkgCustom.orient, 0, "Micro-B USB2: pkgCustom.orient 0 carried");
  assert(!("orient" in usb), "Micro-B USB2: part field dropped — it equals the package default");
  assert.equal(orientOf(pkgOf(usb), usb).steps, 0, "Micro-B USB2 resolves package step 0");
  assert.equal(orientDefault(pkgOf(usb)), 0, "orientDefault reads the package value before the class fallback");
  // Part beats package: an explicit part orient wins and is stored.
  const over = canonicalizeState({ ...structuredClone(byPart("USB Micro-B Receptacle (USB 2.0)")), orient: 2 });
  assert.equal(over.orient, 2, "part orient 2 beats pkgCustom.orient 0 and is stored");
  assert.equal(orientOf(pkgOf(over), over).steps, 2, "part orient 2 is the effective step");
  // Range validation vs side structure (Q7): a two-sided Custom
  // package rejects step 4; a four-sided one accepts up to 7.
  assert.throws(() => canonicalizeState({ ...structuredClone(GENERIC_EXAMPLE), pkg: "Custom",
    pkgCustom: { pins: 8, bodyW: 4, bodyL: 5, span: 6, pitch: 1.27, lead: 0.4,
      type: "SOIC", orient: 4 } }),
    /pkgCustom\.orient/, "two-sided pkgCustom.orient 4 is rejected");
  const quad = canonicalizeState({ ...structuredClone(GENERIC_EXAMPLE), pkg: "Custom",
    pkgCustom: { pins: 28, bodyW: 5, bodyL: 5, span: 5, pitch: 0.5, lead: 0.25,
      type: "QFN", orient: 5 } });
  assert.equal(quad.pkgCustom.orient, 5, "four-sided pkgCustom.orient 5 is accepted and carried");
});

await test("silkRot resolution: part style > package field > 0 (amendment 2026-12-26; DIP reversed by B32)", () => {
  // Package beats the bare default: a SOP-8 part with no style
  // value resolves the package file's declared 90; a DIP-8 part
  // resolves 90 too since B32 (2026-12-27) — DIP packages now
  // DECLARE silkRot 90 (the 2026-12-26 omission = 0 choice is
  // reversed; decisions.md B32 amendment entry).
  const sop = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  assert.equal(sop.style.silkRot, 90, "SOP-8: package silkRot 90 is the default");
  const dip = canonicalizeState(structuredClone(byPart("LM358")));
  assert.equal(dip.style.silkRot, 90, "LM358 (DIP-8): DIP package declares silkRot 90 (B32)");
  // Part beats package: an explicit style value wins over the
  // package's 90. (B32: the three library parts that stored
  // style.silkRot: 0 on 90-packages — CY8C29466, STM8S103F3,
  // W25Q32 — had that override REMOVED, so they now resolve
  // their package's 90 like every other part on those packages.)
  const over = canonicalizeState({ ...structuredClone(GENERIC_EXAMPLE),
    style: { silkRot: 0 } });
  assert.equal(over.style.silkRot, 0, "part style.silkRot 0 beats package 90");
  for (const name of ["CY8C29466", "STM8S103F3", "W25Q32"])
    assert.equal(canonicalizeState(structuredClone(
      CATALOGUE.find(p => p.part.startsWith(name)))).style.silkRot, 90,
      `${name}: B32 removed the stored override — package 90 resolves`);
  // Custom packages: pkgCustom.silkRot is the package value;
  // absent, the default is 0 for EVERY type — there is no
  // per-family fallback (a Custom SOIC without the field is 0,
  // not the old code rule's 90).
  const cust = canonicalizeState({ ...structuredClone(GENERIC_EXAMPLE), pkg: "Custom",
    pkgCustom: { pins: 8, bodyW: 4, bodyL: 5, span: 6, pitch: 1.27, lead: 0.4,
      type: "SOIC", silkRot: 180 } });
  assert.equal(cust.style.silkRot, 180, "Custom: pkgCustom.silkRot is the package default");
  assert.equal(cust.pkgCustom.silkRot, 180, "Custom: pkgCustom.silkRot is carried");
  const custBare = canonicalizeState({ ...structuredClone(GENERIC_EXAMPLE), pkg: "Custom",
    pkgCustom: { pins: 8, bodyW: 4, bodyL: 5, span: 6, pitch: 1.27, lead: 0.4, type: "SOIC" } });
  assert.equal(custBare.style.silkRot, 0, "Custom SOIC without silkRot resolves 0 (no family fallback)");
  assert.throws(() => canonicalizeState({ ...structuredClone(GENERIC_EXAMPLE), pkg: "Custom",
    pkgCustom: { pins: 8, bodyW: 4, bodyL: 5, span: 6, pitch: 1.27, lead: 0.4,
      type: "SOIC", silkRot: 45 } }),
    /silkRot/, "pkgCustom.silkRot outside the enum is rejected");
});

await test("EP consistency: ep boolean grammar — packages migrated, pkgCustom.ep validated", () => {
  // The unified EP model (2026-12-26, supersedes the EP build's
  // object grammar of the same day): every catalogue package's
  // ep is the BOOLEAN true — presence only, no size stored
  // (the sized {w, l} objects and bare {} are both gone);
  // absence stays absence.
  assert.equal(pkgById("SOP-16").ep, true, "SOP-16 ep is boolean true (was the sized object {2.4, 5.1})");
  assert.equal(pkgById("QFN-32").ep, true, "QFN-32 ep is boolean true (was a bare object)");
  assert.equal(pkgById("SOP-14").ep, true, "SOP-14 ep is boolean true (was a bare object)");
  assert.equal(pkgById("DIP-8").ep, undefined, "DIP-8 has no ep");
  assert.equal(epOf(pkgById("SOP-16")), true, "epOf reads presence: true");
  assert.equal(epOf(pkgById("DIP-8")), null, "epOf reads absence: null");
  // pkgCustom.ep validation: canonical true; the EP build's
  // object form migrates to true on read; junk is rejected.
  const base = { part: "EP Val", pkg: "Custom",
    pkgCustom: { pins: 8, bodyW: 3.9, bodyL: 4.9, span: 6, pitch: 1.27, lead: 0.45, type: "SOIC" },
    pins: [{ n: 1, rows: [[]] }] };
  assert.throws(() => canonicalizeState({ ...structuredClone(base),
    pkgCustom: { ...base.pkgCustom, ep: "inherent" } }), /ep/,
    "the legacy string form is rejected in pkgCustom");
  assert.throws(() => canonicalizeState({ ...structuredClone(base),
    pkgCustom: { ...base.pkgCustom, ep: 2 } }), /ep/,
    "a numeric pkgCustom.ep is rejected");
  const ok = canonicalizeState({ ...structuredClone(base),
    pkgCustom: { ...base.pkgCustom, ep: true } });
  assert.equal(ok.pkgCustom.ep, true, "pkgCustom.ep true accepted");
  const migrated = canonicalizeState({ ...structuredClone(base),
    pkgCustom: { ...base.pkgCustom, ep: { w: 2.3, l: 2.3 } } });
  assert.equal(migrated.pkgCustom.ep, true, "legacy sized object migrates to true on read");
  const bare = canonicalizeState({ ...structuredClone(base),
    pkgCustom: { ...base.pkgCustom, ep: {} } });
  assert.equal(bare.pkgCustom.ep, true, "legacy bare object migrates to true on read");
  const dropped = canonicalizeState({ ...structuredClone(base),
    pkgCustom: { ...base.pkgCustom, ep: false } });
  assert.equal(dropped.pkgCustom.ep, undefined, "pkgCustom.ep false drops (absence)");
});
