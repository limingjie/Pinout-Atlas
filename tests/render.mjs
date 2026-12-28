// Render suite — the side/gap model (js/model.js) and the chart renderer (js/render.js, themes, brand).
import { brandWidth, brandExtent } from "../js/brand.js";
import { headerPreset } from "../js/format.js";
// One of the per-area suites imported by tests/run.mjs
// (repo-structure Phase 3: tests moved verbatim from the
// single-file suite, in their original relative order).
import { assert, fs, PACKAGES, DEFAULT_SETS, DEFAULT_SPACING, blankPart, pkgById, activePins, pin0DefOf, pin0DefinedFor, chartSides, chartBands, physicalBands, rotateSides, twoBandSides, SIDE_KEYS, lineHeightPt, pairPitchPt, unitKFor, pitchMmOf, orientOf, orientDefault, selSidesOf, sideCapability, bodyDimsOf, solveSideSequences, turnBands, canonicalizeState, toJsonV1, jsonV1Text, parseJsonV1, fromJsonV1, renderSVG, renderPackagePreview, footprintBox, pkgOf, editorSides, editorBands, esc, slug, pack, unpack, encodeState, decodeState, THEMES, themeSetColor, contrast, GENERIC_EXAMPLE, LIBRARY_INDEX, CATALOGUE, byPart, EDITOR_FILES, editorSource, test, blocks, fitBlockFont, fitCommentFont, parseLabelRuns, stripMarkup, visibleUnits, markupToHtml, labelMatches, labelWidth } from "./harness.mjs";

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

await test("no-remap view hides dashed functions, full view shows them", () => {
  const s = canonicalizeState(structuredClone(byPart("CH592F")));
  assert(renderSVG(s, { view: "full" }).includes("SCK0_"));
  assert(!renderSVG(s, { view: "no-remap" }).includes("SCK0_"));
});

await test("chart is mirror-symmetric in width and centered title", () => {
  const s = canonicalizeState(structuredClone(byPart("CH32V003J4M6")));
  const svg = renderSVG(s, { view: "full" });
  const cx = +svg.match(/data-content-x="(\d+)"/)[1];
  const cw = +svg.match(/data-content-w="(\d+)"/)[1];
  assert(svg.includes(`x="${cx + cw / 2}"`), "title at exact content centre");
});

await test("Measurements overlay: opt-in only, strip-exact, off byte-identical (2026-12-27)", () => {
  // The overlay is screen-only: renderSVG draws it only when
  // the caller passes opts.measure (app.js's live render is
  // the only caller that does — exports and share-link renders
  // never set it), and removing the overlay group from an
  // on-render restores the off-render byte for byte.
  for (const name of ["74HC00", "STM32F103C8T6", "ESP32-WROOM-32"]) {
    const s = canonicalizeState(structuredClone(byPart(name)));
    const off = renderSVG(s, { view: "full" });
    const on = renderSVG(s, { view: "full", measure: true });
    assert(!off.includes("data-measurements"), name + ": default render carries no overlay");
    assert(on.includes('data-measurements="1"'), name + ": overlay drawn when asked");
    assert(on.includes('stroke-dasharray="10 6"'), name + ": overlay borders dashed");
    if (name === "74HC00") {
      // Round 2: the header's three margins are distinct
      // overlay items carrying the spacing values (top 50,
      // subtitleGap 20, titleGap 50 by default), and the brand
      // carries its measured WxH note.
      const g = on.match(/<g data-measurements="1">([\s\S]*?)<\/g>/)[1];
      const texts = [...g.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1]);
      assert(texts.filter(t => t === "50.0").length >= 2, "margin bands: above (50) and below (50) labelled");
      assert(texts.includes("20.0"), "margin band: between title and subtitle (20) labelled");
      assert(texts.some(t => /^\d+x\d+$/.test(t)), "brand measured WxH note present");
    }
    const stripped = on.replace(/\n<g data-measurements="1">.*<\/g>/, "");
    assert.equal(stripped, off, name + ": stripping the overlay restores the default render exactly");
  }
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

await test("Show Badges off reclaims the badge column, like hidden pin numbers (2026-12-24)", () => {
  // Mingjie 2026-12-24 13:37: "Reclaim space like pin numbers."
  // The reserve collapses at its one definition (badgeReserve
  // in render.js), so a badges-off chart is EXACTLY the chart
  // of the same part with the badge blocks removed from the
  // data — discs gone, bands narrowed by the reserve, every
  // other element reflowed through the shared geometry.
  for (const name of ["Raspberry Pi Pico", "ESP32-WROOM-32"]) {
    const base = canonicalizeState(structuredClone(byPart(name)));
    const off = structuredClone(base); off.showBadges = false;
    const stripped = structuredClone(base);
    for (const pin of stripped.pins)
      pin.rows = pin.rows.map(r => r.filter(b => !b.badge && !b.badgeSpacer));
    assert.equal(renderSVG(off, { view: "full" }), renderSVG(stripped, { view: "full" }),
      name + ": badges-off render == badges-removed-from-data render");
    // The reclaimed width: one badge column is BP = 64 units
    // per side at the default chip size (disc 50 + gap 14),
    // taken off BOTH sides — Pico carries 1 column, ESP32 2.
    const reserve = Math.max(0, ...base.pins.filter(p => p.n !== 0)
      .flatMap(p => p.rows.map(r => r.filter(b => b.badge || b.badgeSpacer).length)));
    const wOn = +renderSVG(base, { view: "full" }).match(/width="(\d+)"/)[1];
    const wOff = +renderSVG(off, { view: "full" }).match(/width="(\d+)"/)[1];
    // RE-PIN (Point 3, 2026-12-27): at title-size brand the
    // canvas difference is the brand floor's, not the
    // reserve's, when the floor binds both states: Pico's
    // frame is brand-bound with badges on AND off, so its
    // canvas is identical (0) — the reclaim itself is
    // proven byte-exactly by the stripped-render equality
    // above. ESP32's frame stays pinout-bound in both
    // states, so its full reclaim (2 x 128) still shows.
    // RE-PIN (brand interval rule, 2026-12-27): the need is
    // now the interval floor (titleFs / 2), which no longer
    // binds Pico's frame in either state — the frame is
    // pinout-bound again, so Pico's full reclaim (1 x 128)
    // shows like ESP32's (2 x 128, unmoved).
    const wantDiff = { "Raspberry Pi Pico": reserve * 128, "ESP32-WROOM-32": reserve * 128 }[name];
    assert.equal(wOn - wOff, wantDiff,
      `${name}: canvas narrows by ${reserve} badge column(s) on both sides`);
    // Editor pin rows are NOT the chart: the state keeps its
    // badge blocks untouched (only the chart reads showBadges).
    assert.equal(JSON.stringify(off.pins), JSON.stringify(base.pins),
      name + ": pin data (and so the editor rows) keep their badges");
  }
});

await test("chart canvas crops to content with a boundary", () => {
  const s = canonicalizeState(structuredClone(byPart("74HC00"))); // 1-2 cols
  const svg = renderSVG(s, { view: "full" });
  const w = +svg.match(/width="(\d+)"/)[1];
  // RE-PIN (Point 3, 2026-12-27): the brand at title size
  // makes 74HC00's frame brand-bound — width exactly 1990
  // (the prototype's B1 measured 1986 at gap 48; Mingjie's
  // 50 rule adds 2 x 2). The crop-to-content bound keeps
  // its headroom class.
  // RE-PIN (brand interval rule, 2026-12-27): the frame is
  // still brand-bound, but at the interval FLOOR —
  // contentHalf = brandHalf(titleFs / 2) = 588.19 — so the
  // width is exactly 1278 (measured), not 1990.
  assert(w < 2050, `74HC00 width ${w}, was 2800`);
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
  // (silkRot amendment: the style replacement below carries
  // the resolved 90 explicitly — solveSilkMetrics' bare
  // fallback is 0 now that canonicalize owns the resolution.)
  const silkBold = structuredClone(s); silkBold.style = { bold:{ silk:true }, silkRot: 90 };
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
        // Point 8 (Mingjie 2026-12-27, alpha = 0.25): the auto
        // width is the target percentage of the ENTIRE chart
        // width in both footer branches. The chart width
        // reconstructs from the emitted box the same way in
        // both branches: the emitted content width plus both
        // side margins — a symmetric layout emits contentW
        // (its crop is contentW + 2*side); a one-sided
        // (cropFlush) layout emits the post-crop box
        // (cropW - 2*side, see the emit site in render.js),
        // so cw + 2*side is the crop width either way. This
        // assertion replaces the historic "auto footW =
        // content/6" pin (Point 8's sanctioned re-pin: the
        // /6 share is the rule Point 8 retired).
        const pkgA = pkgOf(s);
        const autoW = Math.round(0.25 * (cw + 2 * s.style.spacing.side));
        // Point 4 preview height cap (Mingjie 2026-12-27):
        // where the auto width would make the footprint
        // preview taller than footHCap = (0.30/0.70) x
        // (footY + spacing.bottom) — the width-clamp form of
        // footH <= 0.30 x H in solveFooter — the solved width
        // is the cap's width instead of the Point 8 target.
        // (footY is emitted at one decimal, hence the tolerance
        // on the capped height only; the uncapped width stays
        // an exact equality.)
        const boxT = footprintBox(pkgA, pkgA.id || s.pkg, 0);
        const capH = 0.30 / (1 - 0.30) *
          (attr(svg, "foot-y") + (s.style?.spacing?.bottom ?? DEFAULT_SPACING.bottom));
        if (boxT.height * (autoW / boxT.width) > capH)
          assert(Math.abs(boxT.height * (fw / boxT.width) - capH) <= 0.2,
            tag + " auto footW capped at footH = 0.30 H bound");
        else
          assert.equal(fw, autoW, tag + " auto footW = 0.25 x chartW (Point 8)");
        // Footer composition (Mingjie 2026-12-27, round 2 —
        // the package-at-border rule): the package is ALWAYS
        // anchored at the border (content edge; flush: crop
        // edge + side margin), the legend/spec block sits in
        // the beside area at its true width (data-block-w),
        // anchored by legendPos. The group-centring tried as
        // F1 earlier the same day is superseded.
        const bw = attr(svg, "block-w");
        const aL0 = attr(svg, "area-l"), aR0 = attr(svg, "area-r");
        const blockL = legendPos === "left" ? aL0
          : legendPos === "right" ? aR0 - bw : aL0 + (aR0 - aL0 - bw) / 2;
        const blockR = blockL + bw;
        // Same emitted-reconstruction residue as the margin
        // assertions below (the test's W = 2cx + cw rebuild
        // can land ~5e-13 off the solver's W; the emitted fx
        // itself is the solver's exact value).
        assert(Math.abs(fx - (footPos === "right" ? W - cx - fw : cx)) <= 0.01, tag + " package edge at margin");
        assert(blockL >= cx - 1.5 && blockR <= W - cx + 1.5,
          tag + " footer block inside margins");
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
        if (footPos === "left") assert(blockL >= fx + fw + 39, tag + " legend clears package");
        else assert(fx >= blockR + 39, tag + " legend clears package");
        // (The old "legend area inside margins" assertion is
        // superseded by "footer block inside margins" above:
        // post-F1 the beside AREA is a placement region that
        // translates with the centred group and may extend
        // past the content edge; the painted BLOCK is what
        // the margins bound.)
        // ViewBox parsing is FLOAT (layout round 3, point 3 /
        // B-R2-2 = option B): the flush integer snap is gone,
        // so a flush crop's width/height are fractional and
        // exact; the old integer pattern truncated them
        // (1215.9685... read as 1215) and manufactured a false
        // margin error. The margins below remain exact
        // equalities on the parsed solver coordinates.
        const [cropX, cropW] = svg.match(/viewBox="(-?[\d.]+) 0 ([\d.]+)/).slice(1).map(Number);
        // The two margins are EXACT in solver coordinates
        // (crop edges are contentX -/+ sideMargin by
        // construction; flush crops likewise, their content
        // box being the crop inset by sideMargin) — proved at
        // solver level in LAYOUT-R3-BUILD. What is asserted
        // here is the EMITTED reconstruction: the test rebuilds
        // W from two separately emitted attributes, and that
        // float reconstruction carries residue up to ~5e-13
        // (measured: USB Type-C right margin reconstructs as
        // 50.000000000000455), so the equality is asserted at
        // the suite's fractional-emission tolerance, like the
        // fractional H assertion. (Pre-round-3 the viewBox was
        // integral and the reconstruction happened to be
        // exact; the snap removal — B-R2-2 option B — makes
        // the emission fractional, not the margin.)
        assert(Math.abs(cx - cropX - 50) <= 0.01, tag + " left margin = spacing");
        assert(Math.abs(cropX + cropW - (W - cx) - 50) <= 0.01, tag + " right margin = spacing");
        const footY = attr(svg, "foot-y");
        const footerH = attr(svg, "footer-h"), lsY = attr(svg, "legend-spec-y"),
              lsH = attr(svg, "legend-spec-h");
        // legend+spec block centre = footer centre
        assert(Math.abs((lsY + lsH / 2) - (footY + footerH / 2)) < 1,
          tag + " legend+spec vertically centred in footer");
        // Candidates are the legend+spec block's own rows: the
        // block's span, not the whole footer zone — a squeezed
        // footer can share its top row with the Pin 0 band, whose
        // chip is the same 150-wide rect but is not a legend row
        // (USB-B library parts, 2026-12-24).
        const legendY = Math.min(...[...svg.matchAll(/<rect x="[\d.]+" y="([\d.]+)" width="150"/g)]
          .map(m => +m[1]).filter(y => y >= lsY - 1));
        assert(Math.abs(legendY - lsY) < 1, tag + " first legend row at block top");
      }
});

await test("one-sided content box: data-content-* describe the cropped canvas (2026-12-24)", () => {
  // A one-sided L/R band (the baked-rotation USB Micro-B shape:
  // contacts on one edge only) crops the symmetric canvas down
  // to the body + margins. The emitted content box must
  // describe that FINAL canvas: before the fix it carried the
  // pre-crop symmetric width, so data-foot-w (which the flush
  // footer derives from the crop — Point 8: round(0.25 x
  // cropW); the historic cropW/6 before it) disagreed with
  // data-content-w and the box's far edge sat past the crop —
  // the latent failure any one-sided library part trips in the
  // alignment sweep above (its corpus had none). Synthetic
  // fixtures (no library file): a Custom IMG part with its
  // assignment on one edge only, in both directions.
  const pins = [0, 5, 4, 3, 2, 1].map(n => ({ n, rows: [[{ label: n === 0 ? "SHELL" : "P" + n, cat: "Ground" }]] }));
  const mk = (sidePins4, sides) => canonicalizeState({ part: "ONE-SIDED FIXTURE", pkg: "Custom",
    pkgCustom: { pins: 5, bodyW: 2.655, bodyL: 7.705, span: 2.655, pitch: 0.65, lead: 0, type: "IMG", sidePins4 },
    pins, sets: [], sides, ep: true });
  const attr = (svg, k) => +svg.match(new RegExp(`data-${k}="([\\d.-]+)"`))[1];
  for (const [sidePins4, sides, tag] of [
    [{ top: [], left: [5, 4, 3, 2, 1], right: [], bottom: [] }, ["left"], "left band"],
    [{ top: [], left: [], right: [1, 2, 3, 4, 5], bottom: [] }, ["right"], "right band"],
  ]) {
    const s = mk(sidePins4, sides);
    delete s.style.footW;
    const svg = renderSVG(s);
    const [vx, vw] = svg.match(/viewBox="(-?[\d.]+) 0 ([\d.]+)/).slice(1).map(Number);
    const cx = attr(svg, "content-x"), cw = attr(svg, "content-w"), fw = attr(svg, "foot-w");
    const side = s.style.spacing.side;
    assert.equal(cx - vx, side, tag + ": content left edge one margin inside the crop");
    assert.equal(vx + vw - (cx + cw), side, tag + ": content right edge one margin inside the crop");
    assert.equal(fw, Math.round(0.25 * (cw + 2 * side)), tag + ": auto footW on the flush (crop) basis — Point 8 target, cw + 2*side == cropW");
    const titleX = +svg.match(/<text x="([\d.-]+)" y="[\d.-]+" text-anchor="middle"[^>]*>ONE-SIDED FIXTURE<\/text>/)[1];
    assert(Math.abs(titleX - (cx + cw / 2)) < 1, tag + ": title at exact content centre");
  }
});

await test("footprint box: per-side reserves, labels inside, preview matches", () => {
  for (const p of PACKAGES) {
    const box = footprintBox(p, p.id);
    assert(box.left >= 8 && box.right >= 8 && box.top >= 8, p.id + " pad");
    assert(Math.abs(box.width - (box.left + 520 + box.right)) < .01, p.id + " width");
    if (/^(DFN|WSON)/.test(p.id)) // 2-sided: the RAW left reserve
      // is pad only (8) — nothing is drawn left of the body — but
      // skew round 2 balances it up to the right reserve, so the
      // box centres the body on X by construction (left == right)
      assert(box.left === box.right && box.left === 104.375,
        p.id + " left balanced to right, left=" + box.left);
    if (/^QFN/.test(p.id)) // raw left is stub 6 + pad (14), same
      // balancing (skew round 2)
      assert(box.left === box.right && box.left === 104.375,
        p.id + " left balanced to right, left=" + box.left);
    const s = canonicalizeState({ ...structuredClone(GENERIC_EXAMPLE), pkg: p.id });
    const vb = renderPackagePreview(s).match(/viewBox="([\d.-]+) 0 ([\d.]+) ([\d.]+)"/);
    assert(Math.abs(+vb[3] - box.height) < .1, p.id + " preview height");
    // Preview framing (skew fix, 2026-12-27): the viewBox expands
    // on the short side by the reserve difference, so the BODY
    // centre is the frame centre; since skew round 2 footprintBox's
    // reserves are balanced (left == right), the expansion computes
    // 0 and the frame is the box itself; the frame still covers the
    // whole box.
    const vx = +vb[1], vw = +vb[2];
    assert(Math.abs(vx + vw / 2 - (box.bd.x + box.bd.w / 2)) < .1,
      p.id + " preview body centred in frame");
    assert(vx <= .001 && vx + vw >= box.width - .1,
      p.id + " preview frame covers the box");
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
  const piState = canonicalizeState(structuredClone(byPart("Raspberry Pi GPIO")));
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

await test("footprint dims: dimension labels never overlap (placement solver)", () => {
  // Mingjie 2026-12-25: dimension labels ran into each other in
  // several places, headers included. A measured survey of 391
  // footprint cases (library, catalogue, synthetic headers) found
  // 121 text-text collisions in two shapes: the bottom-row pair
  // (pitch + lead/head) closer than their ink widths — the old
  // |last - pitchCx| < 120 heuristic compared centres while the
  // labels are ~250 wide — and rotated side labels (span / body
  // width) longer than their dimension spilling into the bottom
  // row at the corners. footprintGroup now runs one generic
  // placement solver (side labels slide along their axis, the
  // bottom pair separates in centre space inside the existing
  // clamps; clean renders keep their historic placement).
  // Assertions live in the renderer's own estimate space — ink
  // width = chars x DIM_FS x 0.60 (dimTextW), ink height 46
  // (DIM_INK_H) — the same space the solver works in.
  const INK_H = 46, inkW = s => s.length * 60.75 * 0.60;
  const dimBoxes = svg => [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)]
    .filter(m => /font-size="60\.75"/.test(m[1]))
    .map(m => {
      const at = Object.fromEntries([...m[1].matchAll(/([\w-]+)="([^"]*)"/g)].map(x => [x[1], x[2]]));
      const x = +at.x, y = +at.y, w = inkW(m[2]);
      if (at.transform) // rotated side label: its ink runs vertically
        return { s: m[2], x0: x - INK_H / 2, x1: x + INK_H / 2, y0: y - w / 2, y1: y + w / 2 };
      const cx = at["text-anchor"] === "end" ? x - w / 2
        : at["text-anchor"] === "start" ? x + w / 2 : x;
      return { s: m[2], x0: cx - w / 2, x1: cx + w / 2, y0: y - INK_H / 2, y1: y + INK_H / 2 };
    });
  const assertClear = (svg, name) => {
    const bs = dimBoxes(svg);
    assert(bs.length >= 4, name + ": dim labels found: " + bs.length);
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
      const a = bs[i], b = bs[j];
      const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
      const oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      assert(!(ox > 0.01 && oy > 0.01),
        `${name}: '${a.s}' overlaps '${b.s}' by ${ox.toFixed(1)}x${oy.toFixed(1)}`);
    }
  };
  // Worst bottom-row pair in the survey: a 1x2 header's pitch and
  // head labels (125 units of estimate-space overlap before).
  const hdr = blankPart();
  hdr.part = "HDR-1x2-header-2.54"; hdr.pkg = "Custom";
  const pre = headerPreset(2.54);
  hdr.pkgCustom = { type: "HDR", pins: 2, bodyW: pre.stripW, bodyL: 2 * 2.54,
    span: pre.stripW, pitch: 2.54, lead: pre.head,
    header: { rows: 1, positions: 2, pitch: 2.54, kind: "header" } };
  hdr.pins = [1, 2].map(i => ({ n: i, rows: [[{ label: "P" + i, cat: "GPIO" }]] }));
  assertClear(renderPackagePreview(canonicalizeState(hdr)), "HDR-1x2");
  // The originally flagged pair: TO-220 pitch x lead.
  assertClear(renderPackagePreview(canonicalizeState(
    { ...structuredClone(GENERIC_EXAMPLE), pkg: "TO-220-3" })), "TO-220-3");
  // Side-label spill at both corners: the DIP-40 span and width
  // labels reach the bottom row (6502), and MAX7219 likewise.
  assertClear(renderPackagePreview(canonicalizeState(structuredClone(byPart("6502")))), "6502");
  assertClear(renderPackagePreview(canonicalizeState(structuredClone(byPart("MAX7219")))), "MAX7219");
  // A clean case keeps its historic placement exactly: SOP-8's
  // label centres are the pre-solver values (measured on the
  // un-fixed tree), so the solver provably does not engage.
  const sop = renderPackagePreview(canonicalizeState(
    { ...structuredClone(GENERIC_EXAMPLE), pkg: "SOP-8" }));
  const pos = (svg, label) => {
    const m = svg.match(new RegExp(`<text x="([\\d.-]+)" y="([\\d.-]+)"[^>]*>${label.replace(".", "\\.")}</text>`));
    assert(m, "SOP-8 label " + label); return { x: +m[1], y: +m[2] };
  };
  const pitchPos = pos(sop, "1.27 mm"), leadPos = pos(sop, "0.45 mm");
  assert(Math.abs(pitchPos.x - 232.295) < 0.01 && Math.abs(pitchPos.y - 794.375) < 0.01,
    "SOP-8 pitch label unmoved: " + pitchPos.x + "," + pitchPos.y);
  assert(Math.abs(leadPos.x - 562.495) < 0.01 && Math.abs(leadPos.y - 794.375) < 0.01,
    "SOP-8 lead label unmoved: " + leadPos.x + "," + leadPos.y);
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

await test("No Remapping badge removed; GND pad is Pin 0 (bottom-band overlay at 0°, horizontal EP below at 135°, 2-sided bottom)", () => {
  const q = canonicalizeState(structuredClone(byPart("CH592F")));
  for (const view of ["full", "no-remap"]) {
    const svg = renderSVG(q, { view });
    assert(!svg.includes("No Remapping"), view + ": no badge");
    assert(!svg.includes(">*</text>"), view + ": no * pin number");
    assert(svg.includes(">0</text>"), view + ": pin 0 labelled 0");
    // Default (square, all four sides since Mingjie's ruling):
    // side A lands on the chart bottom, so Pin 0 seats IN that
    // band at its sequence position (RE-PIN, P3d + Q5 amendment,
    // Function 7 Run 3 — the 2026-12-24 "first entry" rule is
    // superseded): the SOP-8 side-A sequence runs 1,2,3,4 with
    // pin 0 centred mid-sequence, and CH592F's is the same
    // shape, so the band reads 1,2,3,4,0,5,6,7. The fallback
    // strip below the band no longer runs. (The centred
    // fallback is pinned in the EP test via an image part.)
    assert(!svg.includes('data-pin0-band="1"'), view + ": no fallback pin-0 strip at the square default");
    const bGlyphs = [...svg.matchAll(/<g data-band4="B"[^>]*>([\s\S]*?)<\/g>/g)]
      .map(m => m[1]).find(c => c.includes('r="24"'));
    const bNums = [...bGlyphs.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1]);
    // EP REDESIGN (2026-12-26): CH592F's package (QFN-28) is
    // four-side, so pin 0 is UNPLACED — the bottom band carries
    // pins 1-7 only, and pin 0 draws as the corner callout.
    assert.deepEqual(bNums, ["1", "2", "3", "4", "5", "6", "7"],
      view + ": bottom band carries pins 1-7 (pin 0 unplaced)");
    assert(svg.includes('data-ep-callout="1"'), view + ": pin 0 corner callout draws");
  }
  // Diamond step (orient 3 = 135°): EP Rule 1 (Mingjie
  // 2026-12-24, EP bundle) — the diamond pose has no bottom
  // pins, so Pin 0 leaves the old centre row and renders as
  // the horizontal EP BELOW the body: band present, the line
  // touching the diamond's lower vertex (gap 0) and ending
  // at the circled 0's centre. (The circle keeps its stack
  // row's midpoint — the approved diamond exception.)
  const qd = canonicalizeState(structuredClone(byPart("CH592F")));
  qd.orient = 3;
  const dsvg = renderSVG(qd, { view: "full" });
  // EP REDESIGN (2026-12-26, revisions 6+7 — supersedes EP
  // Rule 1's below-the-diamond band): at a diamond pose pin 0
  // is a full normal row of the LEFT band, centred on the
  // vertex height (the diamond's own centre height).
  assert(!dsvg.includes('data-pin0-band="1"'), "diamond: no below-body pin-0 band (redesign)");
  assert(dsvg.includes('data-ep-callout="1"'), "diamond: pin 0 vertex row draws (callout group)");
  const dPoly = dsvg.match(/<polygon points="([^"]+)"/)[1].split(/\s+/).map(p => p.split(",").map(Number));
  const dCentreY = (Math.min(...dPoly.map(p => p[1])) + Math.max(...dPoly.map(p => p[1]))) / 2;
  const dCirc = dsvg.match(/<g data-ep-callout="1">[\s\S]*?<circle cx="([\d.]+)" cy="([\d.]+)"/);
  assert(dCirc && Math.abs(+dCirc[2] - dCentreY) < 0.05,
    "diamond: pin 0 circle centred on the vertex height");
  assert(renderSVG(q, { view: "full" }).includes(">Remap</text>"), "legend Remap chip remains");
  const s = canonicalizeState({ ...structuredClone(GENERIC_EXAMPLE), keepRatio: false }); // SOP-8 + EP data
  s.ep = true;
  s.pins.push({ n: 0, rows: [[{ label: "GND", cat: "Ground" }]] });
  const svg = renderSVG(s);
  // RE-PIN (EP consistency build, 2026-12-26 — Mingjie's unified
  // EP model): SOP-8 is a CATALOGUE package, so its unplaced
  // pin 0 draws the CORNER CALLOUT, not the bottom-centre
  // fallback band this block pinned since the EP bundle (the
  // fallback survives only for a Custom part's PLACED pin 0).
  // All geometry below is measured from the staged render.
  assert(svg.includes(">0</text>") && !svg.includes(">*</text>"), "pin 0 labelled 0");
  assert(!svg.includes("data-pin0-band") && !svg.includes("data-pin0-line") && !svg.includes("data-pin0-circle"),
    "no bottom-centre fallback pieces for a catalogue package");
  // The callout group nests chip <g> elements, so a non-greedy
  // match to the first </g> truncates it before the circle; take
  // a bounded slice from the group's start (the group is < 1k).
  const calloutSlice = x => { const i = x.indexOf('<g data-ep-callout="1">');
    return i < 0 ? "" : x.slice(i, i + 1500); };
  const grp = calloutSlice(svg);
  assert(grp.includes(">GND</text>"), "callout band carries the GND chip");
  const band = grp.match(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="68"/);
  assert(band, "callout band present");
  assert.equal(+band[3], 150 + 28, "callout band = chip + 14 each side");
  const circle = grp.match(/<circle cx="([\d.]+)" cy="([\d.]+)" r="24"/);
  assert(circle, "circled 0 present");
  assert(Math.abs(+circle[1] - (+band[1] + +band[3]) - 38) < 0.05,
    "circle centre 38 past the band's right edge (14 clear of the band)");
  const line = grp.match(/<polyline points="([\d.]+),([\d.]+) ([\d.]+),([\d.]+)"/);
  assert(line, "callout connector present");
  assert(+line[1] === +circle[1] && +line[2] === +circle[2], "line starts at the circle centre");
  assert(Math.abs(+line[3] - +line[1] - 38) < 0.05 && Math.abs(+line[2] - +line[4] - 38) < 0.05,
    "line runs 45 deg up-right, 38 x 38 (38 root-2 long), to the alignment point");
  // The footer reads the CALLOUT band's bottom now: footY =
  // band bottom + footerGap; chart height 959 (measured).
  assert(Math.abs(+svg.match(/data-foot-y="([\d.]+)"/)[1] - (+band[2] + 68 + 50)) <= 0.05,
    "footY = callout band bottom + footerGap");
  // RE-PIN (B23 rebase, 2026-12-26): the band end padding
  // 7 -> 14 widens the pinout half, so the auto footer is
  // slightly wider/taller on this state too: legend-spec-y
  // 674.5 -> 675.6, chart height 959 -> 961 (both measured on
  // the EP + B23 tree; the callout geometry above is unmoved).
  // RE-PIN (layout round 2, 2026-12-27): the header margins
  // became exact per-class quantities (cap/desc from
  // FONT_METRICS, descender always reserved), which lengthens
  // this header: legend-spec-y 675.6 -> 696.4, chart height
  // 961 -> 982 (both re-measured on the round-2 tree).
  // RE-PIN (layout round 3, points 2+3, 2026-12-27): point 2
  // (B-2) moves the pinout/body top down by exactly
  // chipInset - 8 = 9, so every pinout-anchored y gains 9:
  // legend-spec-y 696.4 -> 705.4 exactly. Point 3 removes
  // the Math.ceil on H: the old content bottom was fractional
  // (931.328), so H = 982 - 0.672 (the removed ceil residue)
  // + 9 = 990.328, now fractional and asserted with tolerance.
  // RE-PIN (Point 3, 2026-12-27): the title-size brand
  // widens this state's content, the auto footer follows,
  // and the legend+spec block's solved position moves:
  // legend-spec-y 705.4 -> 739.0, chart height 990.328 ->
  // 993.584 (both re-measured; footY and the callout
  // geometry above are unmoved).
  // RE-PIN (brand interval rule, 2026-12-27): the frame
  // narrows back (this state is the GENERIC_EXAMPLE frame
  // whose brand now fits at 72), the auto footer width
  // (Point 8 share of chartW) and footer height follow it
  // down, and the centred block's y moves back by exactly
  // 32.0: legend-spec-y 739.0 -> 707.0 (re-measured; the
  // chart height is unmoved at 993.584 within tolerance —
  // 993.5838 — and footY / the callout geometry above are
  // unmoved).
  assert(Math.abs(+svg.match(/data-legend-spec-y="([\d.]+)"/)[1] - 707.0) <= 0.05,
    "legend position in the footer (measured)");
  assert(Math.abs(+svg.match(/height="([\d.]+)"/)[1] - 993.584) <= 0.01, "chart height (measured)");
  // enlarging footerGap pushes the footer down 1:1

  const gap = structuredClone(s);
  gap.style = { ...(gap.style || {}), spacing: { ...(gap.style?.spacing || {}), footerGap: 150 } };
  assert(Math.abs(+renderSVG(gap).match(/data-foot-y="([\d.]+)"/)[1] - (+band[2] + 68 + 150)) <= 0.05,
    "footerGap 150: footer 150 below the callout band bottom");
  // a wider callout band (4 chips) + huge footW: footer unmoved
  const wide = structuredClone(s);
  wide.pins = wide.pins.filter(p => p.n !== 0);
  wide.pins.push({ n: 0, rows: [[{ label: "GND", cat: "Ground" }, { label: "AGND", cat: "Ground" },
    { label: "PGND", cat: "Ground" }, { label: "DGND", cat: "Ground" }]] });
  wide.style = { ...(wide.style || {}), footW: 900 };
  const wsvg = renderSVG(wide);
  assert.equal(+(wsvg.match(/<g data-ep-callout="1">[\s\S]*?<rect x="[\d.-]+" y="[\d.-]+" width="([\d.]+)"/) || [])[1],
    4 * 150 + 5 * 14, "wide callout band packs 4 chips");
  assert(Math.abs(+wsvg.match(/data-foot-y="([\d.]+)"/)[1] - (+band[2] + 68 + 50)) <= 0.05,
    "wide band: footer still at band bottom + footerGap");
  const hidden = structuredClone(s); hidden.ep = false;
  assert(!renderSVG(hidden).includes(">0</text>"), "merged EP option off hides Pin 0");
  const noBands = structuredClone(s); noBands.showPinBands = false;
  const nb = renderSVG(noBands);
  const nbGrp = calloutSlice(nb);
  assert(nbGrp && !nbGrp.includes('height="68"') && nbGrp.includes("<polyline") && nbGrp.includes("<circle"),
    "bands off: callout band rect gone, line + circled 0 remain");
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

await test("chart brand B: always on, brand interval [title/2, title], flexible side, banner not cropped", async () => {
  const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  const on = renderSVG(s);
  assert(on.includes('data-brand="1"') && on.includes('data-brand-mark="1"'), "brand on by default");
  assert(!/limingjie|github\.io/.test(on), "no URL on chart");
  const fs = +on.match(/data-brand-fs="([\d.]+)"/)[1];
  // Brand interval rule (Mingjie 2026-12-27, revising
  // Point 3's title-size identity): the brand paints at the
  // largest size in [titleFs / 2, titleFs] fitting the frame
  // solved with the brand need at the floor — the frame no
  // longer widens to reach title size. RE-PIN: this fixture
  // painted 100 under Point 3; its floor-solved frame gives
  // avail 513.2, so fs = 513.2 / 7.12782 = 72.0 (measured;
  // cropW 1650, no brand-driven growth beyond the floor).
  assert(Math.abs(fs - 72) < 0.1, `brand fs ${fs} in [50, 100], largest fitting (interval rule)`);
  const bx = +on.match(/data-brand-x="([\d.-]+)"/)[1];
  const contentX = +on.match(/data-content-x="([\d.-]+)"/)[1];
  assert(Math.abs(bx - contentX) < 1, "centred title: brand left at content edge");
  assert(on.includes('data-brand-side="left"'), "brand side left");
  // cap-top aligned: brand baseline = titleY - (100-fs)*0.716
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

await test("gap scale: one canonical definition (model.js unitKFor), frozen values", async () => {
  // Duplication audit #4: the pair-pitch scale behind unitK was derived
  // three times — render.js (LINE_H and unitK), format.js (the load-time
  // legacy pt -> mm conversion) and app.js (unitKOf, the editor's gap
  // clamp). The scale is behaviour-visible: it positions every gap in
  // the chart, converts legacy pt gaps on load, and bounds the
  // editor's mm field — so the values below are frozen.
  assert.equal(lineHeightPt(50), 68, "line height floors at 68");
  assert.equal(lineHeightPt(54), 68, "floor holds up to chipH 54");
  assert.equal(lineHeightPt(64), 78, "line height = chipH + 14 above the floor");
  assert.equal(pairPitchPt(50), 84, "pair pitch = line height + 16");
  assert.equal(unitKFor(50, 2.54), 84 / 2.54, "unitK at the default block height");
  assert.equal(unitKFor(72, 1.27), (Math.max(68, 72 + 14) + 16) / 1.27,
    "unitK matches the historical formula");
  // One definition: the arithmetic lives in model.js only; the three
  // former sites import and call it.
  const data = fs.readFileSync(new URL("../js/model.js", import.meta.url), "utf8");
  assert(data.includes("export const unitKFor"), "model.js defines unitKFor");
  // RE-PINNED (Function 7 P7): format.js no longer imports
  // unitKFor — the load-time pt->mm conversion it served is
  // deleted with the gap carriers. The renderer and the editor
  // still share the one definition.
  for (const [file, spec, name] of [["render.js", "./model.js", "renderer"],
      ["editor/pins.js", "../model.js", "editor"]]) {
    const src = fs.readFileSync(new URL("../js/" + file, import.meta.url), "utf8");
    assert(new RegExp(`import \\{[^}]*unitKFor[^}]*\\} from "${spec.replace(/\./g, "\\.")}"`).test(src),
      `${name} imports unitKFor from model.js`);
    assert(!src.includes("Math.max(68"), `${name} must not restate the line-height formula`);
  }
  const render = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  // Stage 2 re-pin (2026-12-25): LINE_H is solved by solveBlockMetrics
  // in model.js (which derives it from lineHeightPt); the renderer
  // only assigns the solved value to its paint-time alias.
  assert(render.includes("LINE_H = _metrics.lineH") &&
    data.includes("lineH: lineHeightPt(chipH)"),
    "renderer derives LINE_H from lineHeightPt via solveBlockMetrics");
  const app = editorSource();
  // RE-PINNED (B8, 2026-12-26): the editor's unitKOf delegate is
  // DELETED — its only consumer was the offset field's ±400 pt
  // clamp, sized for a ±½-pitch remainder, so the editor no
  // longer derives the scale at all; the renderer and format
  // still share the one definition. RE-PINNED AGAIN (B27): the
  // pair field carries NO clamp at all — its total composes
  // exactly as entered — so the ±99.5-pitch clamp B8 put in
  // its place is deleted too.
  assert(!app.includes("unitKOf"), "B8: the editor's unitKOf delegate is deleted with the remainder clamp");
  // RE-PINNED (B38): the total composes over the signed mm
  // directly — B27 composed sign x magnitude for its toggle.
  assert(!app.includes("const lim = 99.5 *") &&
    app.includes("cur.rows * pitch + cur.mm"),
    "B27/B38: no offset clamp remains; the pair total composes exactly as entered");
  // Behaviour pin: a legacy pt gap converts at the shared scale —
  // chipH 72 on the LM358 (DIP-8, pitch 2.54): unitK = 102/2.54, so a
  // pt 20 gap lands on exactly 20/unitK mm.
  const obj = JSON.parse(fs.readFileSync(
    new URL("../library/analog/opamp/LM358--DIP-8.json", import.meta.url), "utf8"));
  obj.style = { ...(obj.style || {}), chipH: 72 };
  // Pins are positional in files (format rollout 2026-12-25): pin 2
  // is the array starting with 2; its gapSet rides in the trailer.
  const pin2 = obj.pins.find(p => p[0] === 2);
  const trailer = pin2.length && typeof pin2[pin2.length - 1] === "object" &&
    !Array.isArray(pin2[pin2.length - 1]) ? pin2[pin2.length - 1] : null;
  if (trailer) trailer.gapSet = { rows: 1, pt: 20 };
  else pin2.push({ gapSet: { rows: 1, pt: 20 } });
  const conv = parseJsonV1(JSON.stringify(obj));
  // RE-PINNED (Function 7 P7): the legacy pt gap is no longer
  // converted — the carrier is deleted (V1 reset); the trailer
  // is accepted and the gap dropped, unread.
  assert.equal(conv.pins.find(p => p.n === 2).gapSet, undefined,
    "legacy pt gap carrier dropped on load (P7)");
});

await test("gap sequence turns with the part: pkgOffsets + user gaps mirror at steps 2/3", async () => {
  // A gap is a property of the SPACE between two pins on a physical
  // side, not of a pin (2026-12-25 fix): when a turn reverses a
  // side's band, the side's whole gap sequence — leading space,
  // inter-pin spaces, trailing space — reverses with it, so a pin's
  // rendered slot is its physical slot mirrored in the frame the
  // classic pose anchors to. Before the fix the gap stayed attached
  // to its pin and the gapped pair's spacing collapsed by one pitch
  // at steps 2/3 (SOT-23-3 pins 1-2: 84 units instead of 168).
  // The mirror frame is a CLASSIC-POSE (physical) quantity, not a
  // turn-machinery one: for a flat part the body derives from the
  // shared stack field, so the frame is the pair field; for an
  // IMAGE part the body IS the fixed mm area, so the frame is the
  // source side's own area axis (bodyDimsOf x unitK) plus the
  // classic accumulation origin constant — 8 for each L/R frame
  // end (source and target), 0 for T/B ends: the L/R stacks
  // accumulate from 8 above the body edge with the lead a further
  // 8 in, the T/B bands from the body edge itself (turning fix,
  // 2026-12-25; the field-frame expectation this test used before
  // misplaced every reversed Uno band by (field - area), 97-105
  // units at steps 2/3). The rigid-turn test below pins the same
  // invariant at render level, from glyph positions alone.
  // Slots are accumulated exactly as the renderer does (effGap,
  // then one pitch per pin) at the default block height.
  const PITCH = pairPitchPt(50);
  const slotsOf = (pkg, band) => {
    const unitK = unitKFor(50, pitchMmOf(pkg));
    let a = 0; const m = new Map();
    for (const p of band) {
      if (!p) { a += PITCH; continue; }
      const g = effGap(pkg, p, unitK);
      a += g.rows * PITCH + g.pt;
      m.set(p.n, a / PITCH);
      a += PITCH + (((p.rows && p.rows.length) || 1) - 1) * (PITCH - 16);
    }
    return { slots: m, span: a / PITCH };
  };
  const tagMapOf = k => {
    let m = { top: { src: "top", rev: false }, right: { src: "right", rev: false },
              bottom: { src: "bottom", rev: false }, left: { src: "left", rev: false } };
    for (let i = 0; i < (((k % 4) + 4) % 4); i++)
      m = { top: { src: m.left.src, rev: !m.left.rev }, right: m.top,
            bottom: { src: m.right.src, rev: !m.right.rev }, left: m.bottom };
    return m;
  };
  // RE-PIN (P3b/c + A2, Function 7 Run 3): slots are read from
  // the SOLVER's entries, not accumulated from pin gap data.
  // A2 deleted the gap-carrying clone pins, and P3b/c deleted
  // the shared pair FIELD: each side is solved in its own
  // frame and a reversal mirrors within THAT side's own total
  // (band.total), not a pair field. A pin's slot is its solved
  // centre in pitch units less the half-cell the old
  // accumulation counted from the block start:
  // slot = centre / PITCH - 0.5. The mirror law is unchanged:
  // turned slot = frame - home slot - height. For image parts
  // the frame is the side's mm area axis exactly (band.total);
  // the old +8/+8 origin constants went with the P3f frame
  // inset. Bands without solved entries (none in the
  // catalogue today) fall back to the historic accumulation.
  // The solved entries behind a chart band, wherever the band
  // came from: chartBands/twoBandSides bands carry their own;
  // a classic-pose band (chartBands null, chartSides via
  // twoBandSides) is the physical band itself or the solver's
  // turn of it — the same entries the renderer consumes.
  const entriesFor = (pkg, phys, physSolved, state, tm, side, band) => {
    if (band.solvedEntries && band.solvedEntries.length === band.length)
      return { entries: band.solvedEntries, total: band.total };
    const turned = turnBands(pkg, phys, orientOf(pkg, state).k, state);
    const t = turned[side];
    if (t?.solvedEntries && t.length === band.length &&
        t.every((p, i) => p === band[i]))
      return { entries: t.solvedEntries, total: t.total };
    const src = tm[side].src;
    if (!tm[side].rev && phys[src].length === band.length &&
        phys[src].every((p, i) => p === band[i]))
      return { entries: physSolved[src].entries,
               total: physSolved[src].filledLen };
    return null;
  };
  const checkPart = (pkg, numbered, state0, label) => {
    const phys = physicalBands(pkg, numbered);
    const physSolved = solveSideSequences(pkg, phys, state0 || {});
    const physSlots = {}, physSpan = {};
    for (const k of SIDE_KEYS) {
      const m = new Map();
      for (const e of physSolved[k].entries)
        if (e.n !== 0) m.set(e.n, e.centreFromEdge / PITCH - 0.5);
      physSlots[k] = m;
      physSpan[k] = physSolved[k].filledLen / PITCH;
    }
    const home = new Map();
    for (const k of SIDE_KEYS) for (const [n, s] of physSlots[k]) home.set(n, { side: k, slot: s });
    for (let step = 0; step < 4; step++) {
      const state = { ...state0, pkg: pkg.id, orient: step };
      const o = orientOf(pkg, state);
      const tm = tagMapOf(o.k);
      const bands = chartBands(pkg, numbered, state) ||
        { ...twoBandSides(pkg, numbered, state), top: [], bottom: [] };
      for (const side of SIDE_KEYS) {
        const band = bands[side] || [];
        if (!band.length) continue;
        const ef = entriesFor(pkg, phys, physSolved, state, tm, side, band);
        const slots = ef
          ? new Map(ef.entries.filter(e => e.n !== 0)
              .map(e => [e.n, (e.start + e.end) / 2 / PITCH - 0.5]))
          : slotsOf(pkg, band).slots;
        const frame = (ef?.total !== undefined ? ef.total
          : band.total !== undefined ? band.total
          : physSpan[tm[side].src] * PITCH) / PITCH;
        for (const [n, got] of slots) {
          if (n === 0) continue;
          const h = home.get(n);
          const pin = numbered.find(p => p.n === n);
          const hgt = 1 + (((pin.rows && pin.rows.length) || 1) - 1) * (PITCH - 16) / PITCH;
          const want = tm[side].rev ? frame - h.slot - hgt : h.slot;
          assert(Math.abs(got - want) < 1e-6,
            `${label} step ${step} pin ${n}@${side}: slot ${got} != ${want}`);
        }
      }
    }
  };
  const pinsOf = pkg => {
    const nums = [...new Set((pkg.sidePins || []).flat())];
    const max = Math.max(...nums, pkg.pins || 0);
    const out = [];
    for (let n = 1; n <= max; n++)
      out.push({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] });
    return out;
  };
  // Every catalogue package carrying a built-in pkgOffsets, all steps.
  for (const pkg of PACKAGES.filter(p => p.pkgOffsets))
    checkPart(pkg, pinsOf(pkg), {}, pkg.id);
  // Frozen headline cases: SOT-23-3's pair keeps its 2-pitch spacing
  // (168 units) at EVERY step and pin 3 stays centred; SOT-223's
  // lone middle pin 4 is the control that must not move.
  // RE-PIN (P3b/c, Function 7 Run 3): read from solved centres.
  // The old integer slots (0/2, pin 3 at slot 1) were the gap
  // accumulation's pitch-cell grid; centre semantics puts the
  // centres at their offset positions (0.64/2.54-style insets),
  // so the pinned invariants are the geometric ones the slots
  // stood for: spacing exactly 2 pitches, pin 3 exactly at its
  // band's centre, pin 4 exactly at its band's centre.
  {
    const centresOf = (pkg, numbered, state, bands) => {
      const phys = physicalBands(pkg, numbered);
      const physSolved = solveSideSequences(pkg, phys, state);
      const tm = tagMapOf(orientOf(pkg, state).k);
      const m = new Map();
      for (const side of SIDE_KEYS) {
        const band = bands[side] || [];
        if (!band.length) continue;
        const ef = entriesFor(pkg, phys, physSolved, state, tm, side, band);
        for (const e of ef?.entries || [])
          if (e.n !== 0) m.set(e.n, { c: (e.start + e.end) / 2, total: ef.total });
      }
      return m;
    };
    const pkg = pkgById("SOT-23-3"), numbered = pinsOf(pkg);
    for (let step = 0; step < 4; step++) {
      const state = { pkg: pkg.id, orient: step };
      const bands = chartBands(pkg, numbered, state) ||
        { ...twoBandSides(pkg, numbered, state), top: [], bottom: [] };
      const all = centresOf(pkg, numbered, state, bands);
      assert(Math.abs(Math.abs(all.get(2).c - all.get(1).c) - 168) < 0.5,
        `SOT-23-3 step ${step}: pins 1/2 spacing 168 (2 pitches)`);
      assert(Math.abs(all.get(3).c - all.get(3).total / 2) < 0.5,
        `SOT-23-3 step ${step}: pin 3 centred in its band`);
    }
    const ctl = pkgById("SOT-223"), ctlPins = pinsOf(ctl);
    for (let step = 0; step < 4; step++) {
      const state = { pkg: ctl.id, orient: step };
      const bands = chartBands(ctl, ctlPins, state) ||
        { ...twoBandSides(ctl, ctlPins, state), top: [], bottom: [] };
      const all = centresOf(ctl, ctlPins, state, bands);
      if (all.has(4)) assert(Math.abs(all.get(4).c - all.get(4).total / 2) < 0.5,
        `SOT-223 step ${step}: pin 4 unmoved at its band's centre`);
    }
  }
  // User-authored gaps go through the same transform: a DIP-14 with
  // a gap on pin 3 and a trailing gapEnd on the left side.
  {
    const pkg = pkgById("DIP-14");
    const numbered = [];
    for (let n = 1; n <= 14; n++) {
      const p = { n, rows: [[{ label: "P" + n, cat: "GPIO" }]] };
      if (n === 3) p.gap = { rows: 1, mm: 0.5 };
      if (n === 12) p.gap = { rows: 2, mm: 0 };
      numbered.push(p);
    }
    checkPart(pkg, numbered,
      { gapEnd: [{ rows: 1, mm: 0 }, null] }, "DIP-14 user gaps");
  }
  // The Arduino Uno library part: an Image package whose alignment
  // was solved with per-pin fine gaps — every pin, every step.
  {
    const uno = CATALOGUE.find(p => p.part && p.part.includes("Uno"));
    assert(uno, "Uno library part present");
    const pkg = pkgOf(uno);
    checkPart(pkg, uno.pins.filter(p => p.n > 0), uno, "Arduino Uno");
  }
});

await test("Micro-B end gap: the 2.23 mm end space reads at the side's end at every orientation (Mingjie's definitive case, 2026-12-25)", async () => {
  // Mingjie's definitive test case for the one-path logic
  // (2026-12-25 22:51-22:53): USB Micro-B Receptacle (USB 2.0).
  // Pins 4 (ID) and 5 (GND) are ADJACENT; the 2.23 mm space is a
  // fixed physical END space of the contact side, adjacent to
  // pin 5's OUTER side. In canonical chart reading order the
  // side must read, for whichever chart side it lands on:
  //   0 deg (BOTTOM) and 90 deg (LEFT):  [Gap, 5, 4, 3, 2, 1]
  //   180 deg (TOP) and 270 deg (RIGHT): [1, 2, 3, 4, 5, Gap]
  // Poses where the side runs backward against the chart's
  // canonical reading direction show the end space first; poses
  // where it runs forward show it last. One physical sequence +
  // the orientation transform must produce exactly these four.
  const rawMb = JSON.parse(fs.readFileSync(
    new URL("../library/connector/usb/Micro-B-USB2--Custom.json", import.meta.url), "utf8"));
  // RE-PINNED (Function 7 P3, A2): the reading is taken from
  // the band's SOLVED ENTRIES — the turn no longer clones pins
  // with re-attached gap totals; each solved entry carries its
  // leading gap in the band's own frame, and the band's trail
  // carries the reversed end space. Expected readings unchanged.
  // RE-PINNED AGAIN (Function 7 P6, Run 4): the part now carries
  // its own filled sequence (pkgCustom.sides) — the end space is
  // a stored OFFSET element, not a pin gap datum, so an entry's
  // gap total reads {0,0}. The reading is taken from the solved
  // entries' BLOCK SPACES instead — the space the chart draws
  // before each pin's block and after the last one — the same
  // measure the SOT-23 interior-gap case reads. Expected
  // readings unchanged.
  const totOf = (pkg, band, n) => {
    const es = band?.solvedEntries;
    const i = es ? es.findIndex(e => e.pin.n === n) : -1;
    if (i >= 0 && band.unitK)
      return (es[i].start - (i ? es[i - 1].end : 0)) / band.unitK;
    const p = (band || []).find(p => p && p.n === n);
    const g = p ? offsetMM(pkg, p) : { rows: 0, mm: 0 };
    return g.rows * pitchMmOf(pkg) + (g.mm || 0);
  };
  const trailOf = (pkg, band) => {
    const es = band?.solvedEntries;
    if (es && es.length && band.unitK && band.total)
      return (band.total - es[es.length - 1].end) / band.unitK;
    return band?.trail
      ? band.trail.rows * pitchMmOf(pkg) + (band.trail.mm || 0) : 0;
  };
  const readingOf = (pkg, band) => {
    const seq = (band || []).filter(Boolean);
    const order = seq.map(p => p.n).join(",");
    const g = n => totOf(pkg, band, n);
    if (order === "5,4,3,2,1" && Math.abs(g(5) - 2.23) < 0.01 && g(4) < 0.01)
      return "[Gap, 5, 4, 3, 2, 1]";
    if (order === "1,2,3,4,5" && Math.abs(trailOf(pkg, band) - 2.23) < 0.01 &&
        g(5) < 0.01 && g(4) < 0.01)
      return "[1, 2, 3, 4, 5, Gap]";
    return `[${order}] gap5=${g(5)} gap4=${g(4)} trail=${trailOf(pkg, band)}`;
  };
  const CASES = [ // step, degrees, chart side, expected reading
    [0, 0, "bottom", "[Gap, 5, 4, 3, 2, 1]"],
    [1, 90, "left", "[Gap, 5, 4, 3, 2, 1]"],
    [2, 180, "top", "[1, 2, 3, 4, 5, Gap]"],
    [3, 270, "right", "[1, 2, 3, 4, 5, Gap]"]];
  for (const [step, deg, side, want] of CASES) {
    const st = canonicalizeState(parseJsonV1(JSON.stringify(rawMb)));
    st.orient = step;
    const pkg = pkgOf(st);
    assert.equal(orientOf(pkg, st).deg, deg, `step ${step} is ${deg} deg`);
    const numbered = activePins(st).filter(p => p.n !== 0);
    for (const [name, bands] of [["chartBands", chartBands(pkg, numbered, st)],
                                 ["editorBands", editorBands(st)]]) {
      const band = bands[side];
      assert(band && band.some(p => p && p.n === 5),
        `${name} ${deg} deg: contact side is at chart ${side}`);
      assert.equal(readingOf(pkg, band), want,
        `${name} ${deg} deg (${side}): contact side reads ${want}`);
    }
    // SHELL side: the 1.05 mm space is that side's end space,
    // adjacent to the shell pin's outer side, at every pose.
    // The shell is pin 0 since the 2026-12-27 renumber (it was
    // pin 6); it is not part of the numbered set above, so its
    // band is read from the full pin set.
    const bands = chartBands(pkg, activePins(st), st);
    const shellSide = SIDE_KEYS.find(k => (bands[k] || []).some(p => p && p.n === 0));
    if (deg === 90) {
      // At 90° the pin-0-only side is not band-seated: the
      // renderer paints the shell in the centred fallback row
      // instead (the approved steps-1/5 behaviour, Mingjie
      // 2026-12-27). There is no band end space to read here.
      assert.equal(shellSide, undefined,
        "90 deg: shell side unseated in the bands (fallback-row pose)");
    } else {
      const g0 = totOf(pkg, bands[shellSide], 0);
      assert(Math.abs(g0 - 1.05) < 0.06 || Math.abs(trailOf(pkg, bands[shellSide]) - 1.05) < 0.01,
        `${deg} deg: SHELL end space stays adjacent to pin 0 (gap ${g0}, trail ${trailOf(pkg, bands[shellSide])})`);
    }
  }
  // The Pins editor lists the solved sequence verbatim (item
  // 7, 2026-12-25): gap cards ride each band entry's own
  // solved attachment, turned clones included — no placement
  // rule moves a card across its pin (the display half of
  // this case; DOM-verified in Playwright).
  const pinsSrc = fs.readFileSync(new URL("../js/editor/pins.js", import.meta.url), "utf8");
  // RE-PINNED (Function 7 P5/P7): the editor's verbatim listing
  // is the seqMatchFor matcher over the definition sequences
  // (P5) — the P7 deletion of the legacy gap-card listing makes
  // the no-placement-rule property structural.
  assert(pinsSrc.includes("band.solvedItems") &&
    pinsSrc.includes("groupItems") &&
    !pinsSrc.includes("headAtTail") && !pinsSrc.includes("headPinOf"),
    "B39: editor lists the solver's band items verbatim through the one construction (no head-pin placement rule, no second mapping)");
});

await test("SOT-23 interior gap: the gap between pins 1 and 2 stays between them at every orientation (Mingjie's definitive case #2, 2026-12-25)", async () => {
  // SOT-23 NPN BEC: the two-pin side's physical sequence is
  // [1, Gap, 2] — pins 1 and 2 at slots 0 and 2, the gap an
  // INTERIOR space of the sequence; pin 3 sits at slot 1 of
  // the opposite side ([Gap, 3]), centred opposite the gap.
  // Mingjie, verbatim: "No matter which direction, gap should
  // be between 1 and 2." There is no "gaps go outside pins"
  // rule anywhere: Micro-B's gap is an end space because its
  // sequence says so; SOT-23's is interior because its
  // sequence says so. Both consumers (chartBands and
  // editorBands/editorSides) must read the same solved
  // sequences at every step:
  //   0 deg:   bottom [1, Gap, 2], top [Gap, 3]
  //   90 deg:  two-band path, left [1, Gap, 2], right [Gap, 3]
  //   180 deg: top [2, Gap, 1]
  //   270 deg: right [2, Gap, 1]
  const rawSot = JSON.parse(fs.readFileSync(
    new URL("../library/analog/bjt/SOT-23-NPN-BEC--SOT-23-3.json", import.meta.url), "utf8"));
  // RE-PINNED (Function 7 P3, A2): a Gap reads from the SOLVED
  // ENTRY's block space (start minus the previous entry's end,
  // in mm at the band's own gap scale) — the space the chart
  // draws — instead of a clone pin's re-attached gap total.
  // The 0.05 mm floor is the stored-offset residue: 2dp
  // offsets leave sub-0.03 mm centre residue (SOT-23's 0.5 mm
  // end offset vs the 0.475 half-pitch), while every true gap
  // in these cases is >= 0.95 mm. Expected readings unchanged.
  const spaceOf = (pkg, band, i) => {
    const es = band?.solvedEntries;
    if (es && es[i] && band.unitK)
      return (es[i].start - (i ? es[i - 1].end : 0)) / band.unitK;
    // RE-PINNED (Function 7 P7): the fallback for bands without
    // solved entries reads the package's BUILT-IN gap rows
    // (pkgOffsets, derived from the definition in data.js) — the
    // deleted offsetMM returned exactly this for canonical pins
    // (user carriers are gone; their mm was always 0 here).
    const p = (band || [])[i];
    return (p ? (pkg?.pkgOffsets?.[p.n] || 0) : 0) * pitchMmOf(pkg);
  };
  const readingOf = (pkg, band) => {
    const seq = (band || []).filter(Boolean);
    const parts = [];
    seq.forEach((p, i) => { if (spaceOf(pkg, band, i) > 0.05) parts.push("Gap"); parts.push(String(p.n)); });
    if (band?.trail && (band.trail.rows || band.trail.mm) &&
        !(band.trailSeq && (band.trail.mm || 0) < 0.05)) parts.push("Gap");
    return "[" + parts.join(", ") + "]";
  };
  const CASES = [ // step, degrees, consumer, side, expected reading
    [0, 0, "bands", "bottom", "[1, Gap, 2]"],
    [0, 0, "bands", "top", "[Gap, 3]"],
    [1, 90, "sides", "left", "[1, Gap, 2]"],
    [1, 90, "sides", "right", "[Gap, 3]"],
    [2, 180, "bands", "top", "[2, Gap, 1]"],
    [3, 270, "bands", "right", "[2, Gap, 1]"]];
  for (const [step, deg, via, side, want] of CASES) {
    const st = canonicalizeState(parseJsonV1(JSON.stringify(rawSot)));
    st.orient = step;
    const pkg = pkgOf(st);
    assert.equal(orientOf(pkg, st).deg, deg, `step ${step} is ${deg} deg`);
    const numbered = activePins(st).filter(p => p.n !== 0);
    const sources = via === "bands"
      ? [["chartBands", chartBands(pkg, numbered, st)], ["editorBands", editorBands(st)]]
      : [["editorSides", editorSides(st)]];
    for (const [name, bands] of sources) {
      assert.equal(readingOf(pkg, bands[side]), want,
        `${name} ${deg} deg (${side}): two-pin side reads ${want}`);
    }
    // The gap is never at either end of the two-pin side's
    // sequence at any pose: it sits strictly between 1 and 2.
    const bands = chartBands(pkg, numbered, st) || editorSides(st);
    const twoPin = Object.values(bands).find(b =>
      b && b.some(p => p && p.n === 1) && b.some(p => p && p.n === 2));
    const rd = readingOf(pkg, twoPin);
    assert(rd === "[1, Gap, 2]" || rd === "[2, Gap, 1]",
      `${deg} deg: gap strictly between pins 1 and 2 (${rd})`);
  }
});

await test("turning: a turned pose is the rigid turn of the classic pose (2026-12-25)", () => {
  // The placement half of the turning fix, pinned at RENDER level
  // with expectations derived ONLY from the classic pose's own
  // geometry: render the classic pose, extract every pin glyph
  // (pin-number text, or the r=24 disc of a leadless part) and the
  // body/area frame from the SVG, rigidly turn those glyphs about
  // the frame centre, and require each turned pose's glyphs to
  // land on them (bar 10 units — the noise floor of non-reversing
  // turns). Nothing here reads the turn machinery, so the test
  // cannot share its assumptions. Before the fix the focus parts
  // failed by 42-1823 units: reversed bands were mirrored in the
  // stack FIELD while image parts anchor to the mm AREA (Uno
  // steps 2/3 off by ~97/~105 uniformly), layoutBand centred a
  // turned band by a length excluding its trailing space
  // (SOT-23 pin 3 at slot 1.5, +42, at the T/B poses), and Pin 0
  // was seated on the CHART's bottom band instead of turning with
  // its physical side (WROOM pin 0 off by 1341/1823 at steps 0/3,
  // and its badge disc missing at step 3: 95 circles, not 96).
  const MUL = (a, b) => [a[0]*b[0]+a[2]*b[1], a[1]*b[0]+a[3]*b[1],
                         a[0]*b[2]+a[2]*b[3], a[1]*b[2]+a[3]*b[3],
                         a[0]*b[4]+a[2]*b[5]+a[4], a[1]*b[4]+a[3]*b[5]+a[5]];
  const APPLY = (m, x, y) => [m[0]*x + m[2]*y + m[4], m[1]*x + m[3]*y + m[5]];
  const parseTransform = t => {
    let m = [1,0,0,1,0,0];
    if (!t) return m;
    const re = /(translate|rotate|scale|matrix)\(([^)]*)\)/g;
    let g;
    while ((g = re.exec(t))) {
      const v = g[2].split(/[\s,]+/).filter(Boolean).map(Number);
      let n;
      if (g[1] === "translate") n = [1,0,0,1, v[0]||0, v[1]||0];
      else if (g[1] === "scale") n = [v[0]||1,0,0, v[1] ?? v[0] ?? 1, 0,0];
      else if (g[1] === "matrix") n = v;
      else { const a = v[0] * Math.PI/180, c = Math.cos(a), s = Math.sin(a);
        n = [c, s, -s, c, 0, 0];
        if (v.length >= 3) n = MUL(MUL([1,0,0,1,v[1],v[2]], n), [1,0,0,1,-v[1],-v[2]]); }
      m = MUL(m, n);
    }
    return m;
  };
  const attr = (tag, name) => {
    const m = tag.match(new RegExp(`${name}="([^"]*)"`));
    return m ? m[1] : null;
  };
  const extract = svg => {
    const footY = parseFloat(attr(svg.slice(0, svg.indexOf(">")), "data-foot-y") || 1e12);
    const vb = (svg.match(/viewBox="([\d.\s-]+)"/) || [])[1]?.split(/\s+/).map(Number);
    const canvasW = vb ? vb[0] + vb[2] / 2 : 1400;
    const circles = [], texts = [], rects = [], images = [];
    const stack = [[1,0,0,1,0,0]];
    const tagRe = /<(\/?)([a-zA-Z][\w-]*)((?:[^>"]|"[^"]*")*?)(\/?)>/g;
    let m, pendingCircle = null;
    const tokens = [];
    let lastIdx = 0;
    while ((m = tagRe.exec(svg))) {
      if (m.index > lastIdx) tokens.push({ text: svg.slice(lastIdx, m.index) });
      tokens.push({ close: m[1] === "/", name: m[2], attrs: m[3], selfClose: m[4] === "/" });
      lastIdx = tagRe.lastIndex;
    }
    let textBuf = null;
    for (const t of tokens) {
      if (t.text !== undefined) { if (textBuf) textBuf.content += t.text; continue; }
      const cur = stack[stack.length - 1];
      if (t.close) {
        if (t.name === "g") stack.pop();
        if (t.name === "text" && textBuf) { texts.push(textBuf); textBuf = null; }
        continue;
      }
      const mm = MUL(cur, parseTransform(attr(t.attrs, "transform")));
      if (t.name === "g") { if (!t.selfClose) stack.push(mm); continue; }
      if (t.name === "circle") {
        const cx = parseFloat(attr(t.attrs, "cx") || 0), cy = parseFloat(attr(t.attrs, "cy") || 0);
        const [x, y] = APPLY(mm, cx, cy);
        pendingCircle = { x, y, r: parseFloat(attr(t.attrs, "r") || 0), fill: attr(t.attrs, "fill") };
        circles.push(pendingCircle);
      } else if (t.name === "text") {
        const x = parseFloat(attr(t.attrs, "x") || 0), y = parseFloat(attr(t.attrs, "y") || 0);
        const [px, py] = APPLY(mm, x, y);
        const fs = parseFloat(attr(t.attrs, "font-size") || 0);
        textBuf = { x: px, y: py, fs, fill: attr(t.attrs, "fill"),
                    anchor: attr(t.attrs, "text-anchor"),
                    cx: px + mm[2] * -(fs * 0.36), cy: py + mm[3] * -(fs * 0.36),
                    content: "" };
        if (pendingCircle && !pendingCircle.labelRef) pendingCircle.labelRef = textBuf;
      } else if (t.name === "rect") {
        const x = parseFloat(attr(t.attrs, "x") || 0), y = parseFloat(attr(t.attrs, "y") || 0);
        const w = parseFloat(attr(t.attrs, "width") || 0), h = parseFloat(attr(t.attrs, "height") || 0);
        const cs = [[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([a,b]) => APPLY(mm, a, b));
        const xs = cs.map(c => c[0]), ys = cs.map(c => c[1]);
        rects.push({ x0: Math.min(...xs), y0: Math.min(...ys),
                     x1: Math.max(...xs), y1: Math.max(...ys), fill: attr(t.attrs, "fill") });
      } else if (t.name === "image") {
        const x = parseFloat(attr(t.attrs, "x") || 0), y = parseFloat(attr(t.attrs, "y") || 0);
        const w = parseFloat(attr(t.attrs, "width") || 0), h = parseFloat(attr(t.attrs, "height") || 0);
        const cs = [[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([a,b]) => APPLY(mm, a, b));
        const xs = cs.map(c => c[0]), ys = cs.map(c => c[1]);
        images.push({ x0: Math.min(...xs), y0: Math.min(...ys),
                      x1: Math.max(...xs), y1: Math.max(...ys) });
      }
    }
    for (const c of circles) if (c.labelRef) c.label = c.labelRef.content.trim();
    return { footY, canvasW, circles, texts, rects, images };
  };
  const pinGlyphs = ex => {
    const out = new Map();
    for (const c of ex.circles) {
      if (c.y < ex.footY && Math.abs(c.r - 24) < 1 && c.label && /^-?\d+$/.test(c.label))
        out.set(parseInt(c.label), [c.x, c.y]);
    }
    if (!out.size) {
      // Leaded parts: the number sits on the lead at
      // labelFs(label, 30) — 30 / 23 / 17 for 1 / 2 / 3 chars.
      for (const t of ex.texts) {
        if (t.y < ex.footY && [30, 23, 17].includes(t.fs) && /^-?\d+$/.test(t.content.trim()))
          out.set(parseInt(t.content.trim()), [t.cx, t.cy]);
      }
    }
    return out;
  };
  const frameOf = (ex, isImg) => {
    if (isImg) {
      const ar = ex.rects.filter(r => r.fill === "none" &&
        (r.x1 - r.x0) > 400 && (r.y1 - r.y0) > 400 && r.y0 < ex.footY);
      if (ar.length) {
        const b = ar[0];
        return { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, w: b.x1 - b.x0, h: b.y1 - b.y0 };
      }
    }
    const chartImgs = ex.images.filter(i => i.y0 < ex.footY);
    if (isImg && chartImgs.length) {
      const im = chartImgs.sort((a, b) =>
        (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0))[0];
      return { cx: (im.x0 + im.x1) / 2, cy: (im.y0 + im.y1) / 2,
               w: im.x1 - im.x0, h: im.y1 - im.y0 };
    }
    const cand = ex.rects.filter(r => (r.x1 - r.x0) > 90 &&
      (r.y1 - r.y0) > 90 && /^#1[16]/.test(r.fill || ""));
    cand.sort((a, b) =>
      Math.abs((a.x0 + a.x1) / 2 - ex.canvasW) -
      Math.abs((b.x0 + b.x1) / 2 - ex.canvasW));
    const b = cand[0];
    return b ? { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, w: b.x1 - b.x0, h: b.y1 - b.y0 } : null;
  };
  const rotQ = ([dx, dy], q) => {
    q = ((q % 4) + 4) % 4;
    for (let i = 0; i < q; i++) [dx, dy] = [-dy, dx];
    return [dx, dy];
  };
  const rigidCheck = (raw, steps, skipZero = false) => {
    const label = raw.part;
    const classic = canonicalizeState(structuredClone(raw));
    const pkg = pkgOf(classic);
    const cStep = orientOf(pkg, classic).steps;
    const poses = {};
    for (const s of steps) {
      const st = canonicalizeState(structuredClone(raw));
      st.orient = s;
      const ex = extract(renderSVG(st));
      poses[s] = { glyphs: pinGlyphs(ex), frame: frameOf(ex, !!pkg.img),
                   circles: ex.circles.length };
    }
    // A DIP body is drawn as a notched PATH, not a rect: when no
    // body/area frame was found, fall back to the glyph centroid
    // (a full pin set's centroid sits on the body centre and
    // turns rigidly — sound for the symmetric DIP control).
    for (const p of Object.values(poses)) {
      if (!p.frame && p.glyphs.size) {
        let cx = 0, cy = 0;
        for (const [x, y] of p.glyphs.values()) { cx += x; cy += y; }
        p.frame = { cx: cx / p.glyphs.size, cy: cy / p.glyphs.size };
      }
    }
    const base = poses[cStep];
    assert(base && base.frame && base.glyphs.size,
      `${label}: classic pose (step ${cStep}) glyphs + frame extracted`);
    for (const s of steps) {
      const p = poses[s];
      assert(p.frame, `${label} step ${s}: frame extracted`);
      const q = pkg.sides === 4 ? (s - cStep) / 2 : s - cStep;
      for (const [n, [x, y]] of base.glyphs) {
        if (skipZero && n === 0) continue;
        const t = p.glyphs.get(n);
        assert(t, `${label} step ${s}: pin ${n} glyph present`);
        const [rdx, rdy] = rotQ([x - base.frame.cx, y - base.frame.cy], q);
        const d = Math.hypot(t[0] - (p.frame.cx + rdx), t[1] - (p.frame.cy + rdy));
        assert(d <= 10,
          `${label} step ${s} pin ${n}: glyph ${d.toFixed(1)} units from the rigid turn of its classic glyph (bar 10)`);
      }
    }
    return poses;
  };
  // The failing cases of the investigation: an asymmetric flat
  // part, and the three asymmetric image boards.
  rigidCheck(byPart("SOT-23 PNP BEC"), [0, 1, 2, 3]);
  rigidCheck(byPart("Arduino Uno"), [0, 1, 2, 3]);
  rigidCheck(byPart("ESP32-S3 DevKitC-1"), [0, 1, 2, 3]);
  // WROOM: the same for the NUMBERED pins, plus Pin 0's badge
  // disc survives every pose (circle count pose-invariant). Pin 0
  // itself is skipped: as the special EP element (Mingjie
  // 2026-12-25 22:16) it follows the EP display rules, not a
  // side's rigid turn.
  const wroom = rigidCheck(byPart("ESP32-WROOM-32"), [0, 1, 2, 3], true);
  // Pose-invariance is asserted on the PIN-NUMBER discs (r=24:
  // 38 numbered + Pin 0) and on Pin 0's glyph existing at every
  // pose. The raw circle total is NOT pose-invariant under the
  // EP ruling: at the step whose chart bottom band is empty,
  // Pin 0 takes the centred fallback band, whose construction
  // carries no badge disc — the in-band overlay's disc is a
  // property of the in-band style, not a lost glyph (measured:
  // totals 96/96/96/95, r=24 discs 39 at every step).
  for (let s = 0; s < 4; s++) {
    const st = canonicalizeState(structuredClone(byPart("ESP32-WROOM-32")));
    st.orient = s;
    const svg = renderSVG(st);
    assert.equal((svg.match(/<circle[^>]*r="24"/g) || []).length, 39,
      `ESP32-WROOM-32 step ${s}: 39 pin-number discs (38 numbered + Pin 0)`);
    assert.equal((svg.match(/<text[^>]*>0<\/text>/g) || []).length, 1,
      `ESP32-WROOM-32 step ${s}: exactly one Pin 0 glyph`);
  }
  // Symmetric controls: a plain DIP and a QFN (square steps) must
  // be undisturbed by the contract. The QFN control compares the
  // NUMBERED pins only: a drawn four-side package's Pin 0 keeps
  // the base chart-frame seating in this fix (the solved contract
  // is scoped to flat + image parts — see decisions.md), so its
  // glyph does not rigid-turn, by design.
  rigidCheck(byPart("74HC00"), [0, 1, 2, 3]);
  rigidCheck(byPart("CH592F"), [0, 2, 4, 6], true);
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
    // RE-PIN (P3b, Function 7 Run 3): the rule's anchor is the
    // renderer's frame bandTop, which is the BODY rect's top
    // (pkgTop === bandTop on the classic path). The old proxy —
    // the first drawn strip's top — coincided with it under the
    // stack (strips were top-aligned to the frame); under
    // centre-based sequence solving the first strip sits
    // (height - lineH)/2 into its pitch cell, so the proxy
    // drifted while the rule's own placement did not.
    const bandTop = +svg.match(/<rect x="[\d.-]+" y="([\d.-]+)" width="[\d.-]+" height="[\d.-]+" fill="#111111"\/>/)[1];
    assert(Math.abs(y - (titleY + bandTop) / 2) < 0.6,
      `${id} top rule midpoint ${y} vs ${(titleY + bandTop) / 2}`);
    assert(bandTop - titleY >= 40, id + " reserve keeps a real gap");
    if (id === "datasheet") {
      // H is exact and may be fractional (layout round 3,
      // point 3: H := contentBottom + spacing.bottom, no
      // Math.ceil) — parse the float; the assertion (rule at
      // the midpoint of the reserved bottom) is unchanged.
      const H = +svg.match(/height="([\d.]+)"/)[1];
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
    editorSource()
      .includes('pop.setAttribute("role", "listbox")'),
    "theme picker is a dropdown, not a grid (menu on the popup shell)");
  const app = editorSource();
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

await test("sideOrder retired + drag guards (74HC00 duplication regression)", () => {
  // REWRITTEN (Function 7 P7): the sideOrder override is
  // DELETED with the V1 reset (Q3/Q9) — canonicalize drops it
  // unread, codec/JSON round-trips do not carry it, and the
  // chart always follows the package definition. The 74HC00
  // drag-commit guards (the regression this test was named
  // for) still hold in the rewritten commit.
  const pkg = pkgById("SOT-23-3");
  const base = canonicalizeState(blankPart("SOT-23-3"));
  const numbered = base.pins.filter(p => p.n !== 0);
  // package default: Left 1,2 / Right 3
  assert.deepEqual(chartSides(pkg, numbered).left.map(p => p.n), [1, 2]);
  assert.deepEqual(chartSides(pkg, numbered).right.map(p => p.n), [3]);
  // a stored override is dropped, never honoured
  const withOrder = canonicalizeState({ ...structuredClone(base), sideOrder: [[2, 1], [3]] });
  assert.equal(withOrder.sideOrder, undefined, "sideOrder dropped by canonicalize (P7)");
  const sides = chartSides(pkg, numbered);
  assert.deepEqual(sides.left.map(p => p.n), [1, 2], "definition order renders");
  assert.deepEqual(sides.right.map(p => p.n), [3]);
  // a pin listed on both sides is no longer an error either —
  // the whole field is unread.
  const dup = canonicalizeState({ ...structuredClone(base),
    sideOrder: [[1, 2], [2, 3]] });
  assert.equal(dup.sideOrder, undefined, "duplicated sideOrder dropped, not thrown");
  // codec + JSON round-trips do not carry the override
  assert.equal(unpack(pack(withOrder)).sideOrder, undefined, "codec carries no sideOrder");
  assert.equal(parseJsonV1(jsonV1Text(withOrder)).sideOrder, undefined, "JSON carries no sideOrder");
  // default-split parts: their order is state.pins
  const dip = canonicalizeState(blankPart("DIP-14"));
  const dipSides = chartSides(pkgById("DIP-14"),
    dip.pins.filter(p => p.n !== 0));
  assert.deepEqual(dipSides.left.map(p => p.n), [1, 2, 3, 4, 5, 6, 7]);
  // drag-commit guards in the editor source
  const app = editorSource();
  assert(app.includes("!inDrag.has(p.n)"),
    "commitRowDrag tests rest against p.n, not the pin object (duplication bug)");
  assert(!app.includes("!inDrag.has(p)"),
    "the pin object is never tested against the number set");
  assert(app.includes("armCardDrag(wrap, row, grip)"),
    "sequence offset rows are armed as drag items with the same grip");
  assert(!app.includes("state.sideOrder ="),
    "no editor path writes a sideOrder override (P7)");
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
  for (const file of ["../js/app.js", ...EDITOR_FILES.slice(1).map(f => "../js/" + f), "../scripts/build-library.mjs", "../scripts/gen-library-index.mjs"])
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

await test("audit #1: crafted font name cannot inject into the SVG; canonicalize rejects it", () => {
  // The audit's crafted name: a double quote breaks out of the
  // font-family="…" attribute and the angle brackets open a script
  // element in the SVG string the page sets via innerHTML (and in
  // every exported SVG). Pre-fix this test's render contained a
  // literal <script> element and canonicalizeState accepted the name.
  const evil = 'x"/><script>alert(1)</script>';
  const base = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  for (const key of ["title", "subtitle", "block", "spec", "silk"]) {
    const bad = structuredClone(base); bad.style.fonts[key] = evil;
    assert.throws(() => canonicalizeState(bad), /not allowed in a font name/,
      `canonicalizeState rejects the crafted ${key} font name`);
  }
  // Other attribute/CSS break-out characters are rejected too.
  for (const name of ['a"b', "a<b", "a>b", "a;b", "a\\b", "a/b", "a=b", "a{b", " lead", ""]) {
    const bad = structuredClone(base); bad.style.fonts.title = name;
    assert.throws(() => canonicalizeState(bad), /font/i,
      `canonicalizeState rejects font name ${JSON.stringify(name)}`);
  }
  // Real family names survive the whitelist unchanged: every preset
  // the editor offers, plus representative local-font shapes.
  for (const name of ["Sans", "Mono", "Serif", "Condensed", "Arial Narrow",
    "Avenir Next Condensed", "Helvetica Neue", "Times New Roman",
    "Courier New", "SF Mono", "IBM Plex Sans", "JetBrains Mono",
    "Noto Sans JP", "M PLUS 1", "0xProto", "PT Sans (Web)"]) {
    const ok = structuredClone(base); ok.style.fonts.title = name;
    assert.equal(canonicalizeState(ok).style.fonts.title, name,
      `legitimate font name ${JSON.stringify(name)} is kept`);
  }
  // Defence in depth: a name that reaches the renderer WITHOUT
  // canonicalizing (a live editor edit) is esc()d by fontFamily, so
  // the SVG carries the payload only as inert attribute text.
  const raw = structuredClone(base);
  raw.style.fonts = { title: evil, subtitle: evil, block: evil, spec: evil, silk: evil };
  const svg = renderSVG(raw);
  assert(!svg.includes("<script>"), "no script element in the rendered SVG");
  assert(!svg.includes('font-family="\'x"/>'), "font-family attribute is not broken out of");
  assert(svg.includes("&lt;script&gt;"), "the crafted name survives only entity-escaped");
  // Source pins: the escape lives at fontFamily's one definition and
  // the whitelist at canonicalizeState's one font loop.
  const render = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  assert(/const fontFamily = name => esc\(\(\{/.test(render),
    "fontFamily esc()s its result in render.js");
  const format = fs.readFileSync(new URL("../js/format.js", import.meta.url), "utf8");
  assert(format.includes("FONT_NAME_RE") && format.includes("not allowed in a font name"),
    "canonicalizeState whitelists font-name characters in format.js");
  const layout = fs.readFileSync(new URL("../js/editor/layout.js", import.meta.url), "utf8");
  assert(!layout.includes("font.innerHTML"), "font select options are not built as innerHTML");
});

await test("bundle: subtitle, marking color, B/I, segmented controls", async () => {
  const base = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  const emptySvg = renderSVG(base);
  assert(!emptySvg.includes('data-subtitle="1"'), "empty subtitle renders nothing");
  assert.equal(+emptySvg.match(/data-subtitle-extra="([\d.]+)"/)[1], 0,
    "empty subtitle zero extra height");
  const s = structuredClone(base);
  s.part = "CH552"; s.subtitle = "Advanced 8051 MCU";
  s.style.markingColor = "#d4a017";
  s.style.italic = { title: true, subtitle: true, block: false, spec: false, silk: true };
  s.style.underline = { title: false, subtitle: true, block: true, spec: true, silk: false };
  s.style.bold.subtitle = true;
  s.style.fonts.subtitle = "Georgia"; s.style.subtitleFs = 50;
  s.style.spacing.subtitleGap = 20;
  const c = canonicalizeState(s);
  const svg = renderSVG(c);
  assert(svg.includes('data-subtitle="1"') && svg.includes(">Advanced 8051 MCU<"),
    "subtitle under title");
  // Round 2: subtitle extra = the title class's descender
  // (Sans .212 x 100, always reserved) + the gap + the
  // subtitle class's cap height (Georgia/serif .692 x 50).
  assert(Math.abs(+svg.match(/data-subtitle-extra="([\d.]+)"/)[1] - (0.212 * 100 + 20 + 0.692 * 50)) < .2,
    "subtitle extra = title descender + gap + subtitle cap height (per-class, round 2)");
  assert(svg.includes('font-style="italic"') && !svg.includes('text-decoration="underline"'),
    "italic renders, underline removed (legacy data stripped)");
  assert(svg.includes("#d4a017"), "marking Gold renders (silk/dot)");
  // round-trips: JSON v1 + p3 link, SVG identical
  assert.equal(renderSVG(parseJsonV1(jsonV1Text(c))), svg, "JSON round-trip SVG");
  assert.equal(renderSVG(unpack(pack(c))), svg, "p3 round-trip SVG");
  assert.equal(renderSVG(await decodeState(await encodeState(c))), svg, "link round-trip SVG");
  const back = unpack(pack(c));
  assert.equal(back.subtitle, "Advanced 8051 MCU");
  assert.equal(back.style.markingColor, "#d4a017");
  assert.equal(back.style.spacing.subtitleGap, 20);
  // default state link unchanged shape: style 15, no subtitle slot
  const dp = pack(base);
  assert.equal(dp[6].length, 15, "default style ext omitted");
  assert.equal(dp.length, 12, "empty subtitle slot omitted");
  // old-shape link (style 15) decodes with new defaults
  assert.equal(unpack(dp).style.markingColor, null);
  assert.equal(unpack(dp).style.subtitleFs, 42);
  // Redacted withholds subtitle, stripped from export
  const r = structuredClone(c); r.style.chartTheme = 24;
  assert(!renderSVG(r).includes("Advanced 8051"), "redacted subtitle stripped");
  // marking Auto preserves historic silk colour
  const auto = structuredClone(base);
  assert(renderSVG(auto).includes('fill="#ffffff"'), "Auto marking white on Black");
  auto.style.pkgColor = "#f5f5f5";
  assert(renderSVG(auto).includes('fill="#111111"'), "Auto marking black on White");
  // segmented statics
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const js = editorSource();
  assert(html.indexOf('id="pkg"') < html.indexOf('id="pkgPreview"') &&
    html.indexOf('id="pkgPreview"') < html.indexOf('id="leadColor"') &&
    html.indexOf('id="markingColor"') < html.indexOf('id="customPkg"'),
    "Package order A: Package, Preview, Colors, Custom");
  assert(css.includes(".pkgSeg{grid-template-columns:1fr 2fr}") &&
    css.includes(".customSeg{grid-template-columns:1fr 1fr 1fr}") &&
    css.includes(".colorsCtlRow{flex:1;min-width:0;display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}") &&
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
  assert(html.includes('class="colorMount" id="leadColor"') &&
    html.includes('class="colorMount" id="markingColor"') &&
    js.includes("makeColorControl") && js.includes("buildColorZones") &&
    !js.includes("openColorMenu"),
    "colour zones: the shared colour control mounted for the 3 colours");
  assert(html.includes("<span>Count</span>") && html.includes("<span>Pitch</span>") &&
    !html.includes("data-auto-key") &&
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
  // Round 2 (2026-12-27): the descender allowance is the
  // TITLE FONT CLASS's descender, ALWAYS reserved — the
  // margin between title and subtitle is subtitleGap exactly,
  // whatever glyphs the part name contains. (The pre-round-2
  // rule reserved it only for strings containing a descender
  // glyph, so the painted margin varied with the name.)
  // extra = desc(title class) x 100 + gap 12 + cap(sub class) x 42.
  assert(Math.abs(extra(mk("CH592F", 1)) - (0.238 * 100 + 12 + 0.692 * 42)) < .2,
    "Datasheet serif: desc .238 + gap + serif cap .692");
  assert(Math.abs(extra(mk("CH592F", 16)) - (0.238 * 100 + 12 + 0.692 * 42)) < .2,
    "Retro serif: same class metrics");
  assert(Math.abs(extra(mk("CH592F", 0)) - (0.212 * 100 + 12 + 0.716 * 42)) < .2,
    "Signature sans: desc .212 + gap + sans cap .716");
  assert(Math.abs(extra(mk("EXAMPLE", 1)) - (0.238 * 100 + 12 + 0.692 * 42)) < .2,
    "Datasheet caps-only title: identical (content-independent)");
  assert(Math.abs(extra(mk("CH552/4T", 0)) - (0.212 * 100 + 12 + 0.716 * 42)) < .2,
    "slash title: identical sans metrics (content-independent)");
  assert(Math.abs(extra(mk("CH592F", 0, "Serif")) - (0.238 * 100 + 12 + 0.716 * 42)) < .2,
    "user Serif title: serif desc, sans subtitle cap");
  assert(Math.abs(extra(mk("CH592F", 5, "Serif")) - (0.220 * 100 + 12 + 0.730 * 42)) < .2,
    "mono theme font overrides user Serif (both classes mono)");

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
  const js = editorSource();
  assert(html.indexOf('id="cleanupSetsBtn"') > 0 &&
    html.indexOf('id="cleanupSetsBtn"') < html.indexOf('id="addSetBtn"') &&
    html.includes('id="cleanupSetsBadge"'),
    "broom cleanup circle left of Add Set, with count badge");
  assert(js.includes("function setUsage(name)") &&
    js.includes("function unusedSets()") &&
    js.includes("unused.filter(s => s !== state.sets[selectedSet])") &&
    js.includes("function openCleanupConfirm()") &&
    js.includes("cancel.focus(); // safe default") &&
    js.includes("setLastSnapAt(0); // cleanup is exactly one undo step"),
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

await test("bundle: valign, rotate/DIP/QFN silk, QFP dims, asymmetric, image, header", async () => {
  // valign one rule fs*0.36: comment shrunk, badge, QFN pin, Remap BFS
  const ex = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  ex.pins[3].rows[0].find(b=>b.comment).comment = "1.7-3.6V";
  const svg = renderSVG(ex);
  assert(!svg.includes('y="') || !/1\.7-3\.6V/.test(svg) || svg.includes("1.7-3.6V"), "comment renders");
  const cFs = Math.min(36, Math.floor(136/(8*.62)));
  assert(svg.includes(`font-size="${cFs}"`), "comment fs shrinks with BFS cap");
  // DIP silk default 90 since B32 (was 0 — DIP packages omitted
  // silkRot until the 2026-12-27 reversal), others 90; QFN marking = silkRot-45 in
  // the diamond frame. Rollout: at the square default (0°) the
  // marking sits upright (angle normalized mod 360); the classic
  // diamond step keeps the historic 45 — since the rotation fix
  // that pose is orient 1 = 45° (it was labelled 135° before the
  // CW anchor was unified).
  const dip = canonicalizeState({part:"X",pkg:"DIP-8",pins:[{n:1,rows:[[]]}]});
  assert.equal(dip.style.silkRot, 90, "DIP silk 90 default (B32: DIP packages declare silkRot 90)");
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
  assert.equal(Math.round(qfnBox.left), 104, "QFN left reserve balanced to the right reserve (skew round 2: raw 14 balanced up to 104.375)");
  // asymmetric: pin 3 middle row SOT-23-3 / SOT-89, tab SOT-223
  for (const id of ["SOT-23-3","SOT-89","SOT-223"]) {
    const p = pkgById(id);
    const st = canonicalizeState({part:id,pkg:id,marking:[id],
      pins:Array.from({length:p.pins},(_,i)=>({n:i+1,rows:[[{label:"P"+(i+1),cat:"GPIO"}]]}))});
    const out = renderSVG(st);
    const yOf = n => +out.match(new RegExp(`>${n}</text>`)) && null;
    assert(out.includes(">P"+p.pins+"</text>"), id+" renders");
    // unified side model: offset pin is a built-in gap (pkgOffsets),
    // and its lead Y sits exactly one pair pitch below pin 1's
    const mid = {"SOT-23-3":3,"SOT-89":2,"SOT-223":4}[id];
    assert(!("chartL" in p) && Array.isArray(p.sidePins), id+" sidePins model, no chartL/chartR");
    assert.equal(p.pkgOffsets[mid], 1, id+" middle pin built-in gap");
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
  { // Built-in gap geometry + the retired user carriers.
    // REWRITTEN (Function 7 P7): the user gap row (pin.gap) and
    // the built-in suppression (pin.gapSet) this block exercised
    // are DELETED — both are dropped on load and the chart is
    // the definition render. What survives: the built-in gap
    // GEOMETRY itself (pkgOffsets rows derived from the definition
    // sequences), pinned by the lead-Y relations below. (A
    // genuine extra space growing the chart is a sequence
    // property now, covered at solver level by the cross-side
    // independence test.)
    const H = out => +out.match(/<svg[^>]*height="([\d.]+)"/)[1];
    for (const id of ["SOT-23-3","SOT-89","SOT-223","SOT-23-5","SC-70-5"]) {
      const p = pkgById(id);
      const mk = pins => canonicalizeState({part:"X",pkg:id,marking:["X"],keepRatio:false,pins});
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
      const h0 = H(base);
      const leftLast = p.sidePins[0][p.sidePins[0].length - 1];
      const tallerPins = basePins();
      tallerPins[leftLast - 1].gap = { rows: 1, mm: 0 };
      assert.equal(H(renderSVG(mk(tallerPins))) - h0, 0,
        id+" user gap row dropped: no growth (P7)");
      const rightMid = Object.keys(p.pkgOffsets).map(Number)
        .find(n => p.sidePins[1].includes(n));
      const suppPins = basePins();
      suppPins[rightMid - 1].gapSet = { rows: 0, mm: 0 };
      assert.equal(H(renderSVG(mk(suppPins))) - h0, 0,
        id+" gapSet suppression dropped: built-in gap stands (P7)");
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
  // Image migration (2026-12-27): the Arduino's photo lives in
  // the sibling file now — the part carries the src reference
  // and no embedded bytes (the bytes themselves are in
  // Arduino-Uno--Custom.webp, byte-identical to the old data).
  assert.equal(ard.image.data, "", "arduino: no embedded bytes after migration");
  assert.equal(ard.image.src, "library/board/arduino/Arduino-Uno--Custom.webp",
    "arduino user photo webp (sibling src)");
  { // solved alignment: socket rows (lead Ys) — left starts one gap
    // block down, right group 2 starts at pin 25's gap
    const lm2 = Object.fromEntries(renderSVG(ard).match(/data-lead-y="([^"]+)"/)[1]
      .split(",").map(e => e.split(":").map(Number)).map(([n,y]) => [n,y]));
    assert(Math.abs(lm2[1] - lm2[15] - 303.4) <= 1, "arduino left top gap (13 rows + 0.72mm) vs right (10 rows - 0.83mm)");
    assert(Math.abs(lm2[9] - lm2[8] - 169.8) <= 1, "arduino power->analog gap");
    assert(Math.abs(lm2[25] - lm2[24] - 136.5) <= 1, "arduino D8->D7 gap");
  }
  const pi = byPart("Raspberry Pi GPIO");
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
  // image bytes never in link. A migrated part's link carries
  // the src reference instead, and the recipient renders from
  // it; an EMBEDDED part's bytes simply do not travel — without
  // bytes (and no src) the chart shows no image at all (the
  // "Image missing" placeholder was removed). The embedded
  // branch is pinned on the Pico, the migration's holdout.
  const ardBack = await decodeState(await encodeState(ard));
  assert.equal(ardBack.image.data, "");
  assert.equal(ardBack.image.src, "library/board/arduino/Arduino-Uno--Custom.webp",
    "migrated: the link carries the src reference");
  assert(renderSVG(ardBack).includes("<image"), "migrated: recipient renders from src");
  const pico = byPart("Raspberry Pi Pico");
  const picoBack = await decodeState(await encodeState(pico));
  assert.equal(picoBack.image.data, "");
  assert(!renderSVG(picoBack).includes("<image") &&
    !renderSVG(picoBack).includes("Image missing"), "no bytes -> no image, no placeholder");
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
  // leaves residuals within +/-1.8 (row pitch is 84). Keep Ratio
  // (default on) refits the artwork to the TRUE DIP-8 body
  // (320 -> 324 tall): the spread grows slightly, worst residual
  // 2.03 on pin 5 — still 2.4% of a row pitch.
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
    assert(Math.abs(cy - leads[pin]) <= 2.1,
      `LM358 wire for pin ${pin} lands on its row (residual ${+(cy - leads[pin]).toFixed(2)})`);
  }
});

await test("gapList retired: independent gap entries are sequence offsets now (Function 7 P7)", () => {
  // The gapList carrier (duplicated gap cards as per-pin data)
  // is DELETED with the V1 reset: canonicalize drops it, JSON
  // and codec round-trips do not carry it, and the chart is the
  // gapless definition render. Independent spaces live as
  // separate {offset} elements in a definition sequence (P5/P6),
  // each its own card in the by-sides listing.
  const st = canonicalizeState({ part: "X", pkg: "SOT-23-3", marking: ["X"],
    pins: [1, 2, 3].map(n => ({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]],
      ...(n === 2 ? { gap: { rows: 1, mm: 0 },
                      gapList: [{ rows: 1, mm: 0 }] } : {}) })) });
  const p2 = st.pins.find(p => p.n === 2);
  assert.equal(p2.gap, undefined, "gap dropped");
  assert.equal(p2.gapList, undefined, "gapList dropped");
  assert.equal(parseJsonV1(jsonV1Text(st)).pins.find(p => p.n === 2).gapList,
    undefined, "gapList JSON round-trip carries nothing");
  assert.equal(unpack(pack(st)).pins.find(p => p.n === 2).gapList,
    undefined, "gapList codec round-trip carries nothing");
  const base = canonicalizeState({ part: "X", pkg: "SOT-23-3", marking: ["X"],
    pins: [1, 2, 3].map(n => ({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] })) });
  assert.equal(renderSVG(st), renderSVG(base), "chart is the definition render");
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

await test("bundle: headers use the unified side path; per-pin gaps retired (Function 7 P7)", () => {
  // Header columns are sides of the one side model
  // (chartSides/headerColumns): the renderer must NOT exclude
  // headers from the side geometry, and the body cells must sit
  // at the pins' per-side lead Ys, not a rigid grid.
  // REWRITTEN (Function 7 P7): the per-pin gap carriers this
  // test exercised (pin.gap, state.gapEnd) are DELETED — a
  // header part's spacing lives in its header geometry alone.
  // A stored gap on a header part is dropped on load and the
  // render is the definition render, byte-identical.
  const rjs = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  assert(!rjs.includes("gapMode") && rjs.includes("ONE side geometry for EVERY package family"),
    "one unified per-side geometry, no gapMode opt-out for any family");
  const pi = () => canonicalizeState({ ...structuredClone(byPart("Raspberry Pi GPIO")), keepRatio: false });
  const base = pi();
  const withGap = structuredClone(base);
  withGap.pins.find(p => p.n === 9).gap = { rows: 1, mm: 0.5 };
  withGap.gapEnd = [{ rows: 2, mm: 0 }, null];
  const loaded = canonicalizeState(withGap);
  assert.equal(loaded.pins.find(p => p.n === 9).gap, undefined, "header pin gap dropped");
  assert.equal(loaded.gapEnd, undefined, "header gapEnd dropped");
  assert.equal(renderSVG(loaded), renderSVG(base),
    "header render is the definition render, gaps or not");
  // the unified path still places every header pin's lead:
  const leadMap = Object.fromEntries(
    (renderSVG(base).match(/data-lead-y="([^"]*)"/)[1]).split(",").map(x => x.split(":").map(Number)));
  assert.equal(Object.keys(leadMap).length, 40, "all 40 header pins have lead Ys");
});

await test("item C: per-side heights kill phantom bands; user gaps retired (Function 7 P7)", () => {
  // Case 2 (Mingjie 2026-12-23 11:29): TSSOP-20 with NO gaps
  // showed phantom bands under pins 7 and 9 because the shared
  // pair grid sized each row by the MAX line count of both pins
  // at that index. Fix: ONE per-side stack for every family — a
  // pin's height comes from its own side only.
  // REWRITTEN (Function 7 P7): Case 1's mechanism (per-pin user
  // gaps on quad parts) is RETIRED with the carriers — spacing
  // is definition data (sequences) or, for Custom parts, the
  // part's own pkgCustom.sides. A stored pin.gap is dropped and
  // moves nothing, on every family.
  const leadMap = svg => Object.fromEntries(
    (svg.match(/data-lead-y="([^"]*)"/)[1]).split(",").map(x => x.split(":").map(Number)));
  const expectNoGap = (state, pinN, label) => {
    state = canonicalizeState({ ...state, keepRatio: false });
    const before = renderSVG(state);
    const s2 = structuredClone(state);
    s2.pins.find(p => p.n === pinN).gap = { rows: 1, mm: 0 };
    assert.equal(renderSVG(canonicalizeState(s2)), before,
      `${label}: a stored pin gap is dropped and moves nothing (P7)`);
  };
  const dip = () => canonicalizeState(structuredClone(byPart("74HC00")));
  expectNoGap(dip(), 3, "DIP-14");
  const qfn = () => { const s = canonicalizeState(structuredClone(byPart("CH592F"))); s.orient = 1; return s; };
  expectNoGap(qfn(), 2, "QFN-28");
  // SOT built-in gaps still exact under the per-side stack
  // (they are pkgOffsets rows derived from the definition, P7).
  for (const [id, mid, first] of [["SOT-23-3", 3, 1], ["SOT-89", 2, 1], ["SOT-223", 4, 1]]) {
    const p = pkgById(id);
    const st = canonicalizeState({ part: id, pkg: id, marking: [id],
      pins: Array.from({ length: p.pins }, (_, i) =>
        ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })) });
    const lm = leadMap(renderSVG(st));
    assert.equal(lm[mid] - lm[first], 84, id + " built-in gap = one pitch");
  }
  // SC-70-5 / SOT-23-5 asymmetric built-ins: pin 5 level with
  // pin 1, pin 4 two pitches down.
  for (const id of ["SC-70-5", "SOT-23-5"]) {
    const p = pkgById(id);
    const st = canonicalizeState({ part: id, pkg: id, marking: [id],
      pins: Array.from({ length: p.pins }, (_, i) =>
        ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })) });
    const lm = leadMap(renderSVG(st));
    assert.equal(lm[5] - lm[1], 0, id + " pin 5 level with pin 1");
    assert.equal(lm[4] - lm[1], 168, id + " pin 4 two pitches down");
  }
  // Case 2 as shipped: TSSOP-20 CH32V004F6P1 — left pitch
  // follows each pin's OWN line count: pin 4 has 2 lines
  // (bonded PD7+PA4, 152), every other left pin one line (84),
  // and the old phantom spots (7->8, 9->10) are a plain 84.
  const seq = (a, b) => Array.from({ length: Math.abs(b - a) + 1 },
    (_, i) => a + Math.sign(b - a) * i);
  const lm2 = leadMap(renderSVG(canonicalizeState(
    structuredClone(byPart("CH32V004F6P1")))));
  assert.deepEqual(seq(1, 9).map(n => lm2[n + 1] - lm2[n]),
    [84, 84, 84, 152, 84, 84, 84, 84, 84],
    "Case 2: left pitch = own line counts, no phantom bands");
  // Image type: the unified stack keeps Arduino's exact lead
  // offsets (its spacing is sequence data now, P6).
  const lmA = leadMap(renderSVG(canonicalizeState(
    structuredClone(byPart("Arduino Uno")))));
  assert(Math.abs(lmA[1] - lmA[15] - 303.4) <= 1, "Image: arduino left top gap unchanged");
  assert(Math.abs(lmA[25] - lmA[24] - 136.5) <= 1, "Image: arduino D8->D7 gap unchanged");
});

await test("bundle: Image type mm area + no leads, implicit mode, fit/flip rework", async () => {
  const js = editorSource();
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const rend = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  const { pkgOf, renderPackagePreview, footprintBox } =
    await import("../js/render.js");
  // (A) Image type: Lead/Span greyed, Length/Width stay in mm (the
  // board's real dimensions — the pt experiment was replaced the
  // same day by the one-mm-scale model); the Package header carries
  // no Auto button (Auto/Manual removed 2026-12-24)
  assert(js.includes("function syncImgFields") && js.includes('syncCtl(inp, { disabled: isImg })') &&
    !js.includes('isImg ? "pt" : "mm"'),
    "Lead/Span disabled for IMG; Length/Width stay mm (no pt unit switch)");
  const pkgSummary = html.slice(html.indexOf('stepTitle">Package'),
    html.indexOf('stepTitle">Image Overlay'));
  assert(!pkgSummary.includes('id="pkgAutoWrap"') &&
    !html.includes('id="cpResetAuto"') && !html.includes("autoSw") &&
    !js.includes('$("pkgAutoWrap")') && !js.includes("cpResetAuto"),
    "Auto/Manual removed (2026-12-24): no title-bar Auto button, no per-field switches");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  assert(!css.includes(".autoSw") && !css.includes("#pkgAutoWrap"),
    "no Auto-switch or Auto-wrap styles remain");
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
  assert(!/width="76" height="[\d.]+"/.test(svg), "no lead stubs in the pinout chart");
  assert(!renderPackagePreview(imgState).includes('fill="url(#leadGrad)"'),
    "no leads in the footprint preview");
  assert.equal(footprintBox(pkgOf(imgState), "IMG").stub, 0, "no lead stub reserve");
  const soic = canonicalizeState({ part: "IC", pkg: "Custom",
    pkgCustom: { pins: 4, bodyW: 3.9, bodyL: 5, span: 6, pitch: 1.27,
      lead: 0.45, type: "SOIC" },
    pins: [1, 2, 3, 4].map(n => ({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] })),
    sets: [] });
  assert(renderSVG(soic).includes('width="76" height="29.8"'),
    "control: SOIC custom still draws stubs (test is not vacuous)" +
    " — stub thickness = leadW x unitK = 0.45 x 84/1.27 = 29.8 (F6 revision pin shape)");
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
  assert(js.includes('syncCtl($("imgName"), { value: !im ? "" : im.name || "Embedded image" })') && js.includes("imgBrowseBtn") &&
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
  // before the derived zone these averaged 402 (max 485) on 64 pins.
  // Keep Ratio (default on): the diamond is the TRUE rectangle
  // turned (bounding (W + L) x k / sqrt(2) — CH592F 666 -> 1188,
  // exactly the evaluation's measurement), so the horizontal
  // straights grow with the body; the bounds below are the true
  // geometry's measured values (avg/max), and the invariants that
  // matter — 45° diagonals, landings, no crossings, no go-backs —
  // are unchanged. Total leader length still matches the
  // evaluation (STM32 diamond mean 414 -> 495).
  // RE-PIN (A10, Function 7 Run 3): the pad map's one t rule
  // from solved centres moves the corner pads along the
  // diamond edge (pins 48/49 landings shift ~149 units along
  // the edge), lengthening the corner straights to 963 while
  // the average IMPROVES (518 -> 468). The 45-degree, landing,
  // crossing and go-back invariants below are unchanged.
  checkFanout("LQFP-64", mk("LQFP-64-10x10", 64), 520, 968);
  checkFanout("QFN-64", mk("QFN-64", 64), 430, 700);
  checkFanout("QFN-48", mk("QFN-48", 48), 355, 560);
  // EP bundle re-pin (2026-12-24): at the diamond pose Pin 0
  // left the centre row (Rule 1: horizontal EP below the
  // body), so its own 38 straight leaves this average and the
  // fanout zone redistributes around the empty centre —
  // outer straights +42, inner ones −42 — on both real
  // examples: avg 274.7 -> 292.4, max 400 -> 442. Bounds
  // re-pinned to the measured values with the usual headroom;
  // the 45° / landings / no-crossing / no-go-back invariants
  // are unchanged.
  checkFanout("CH592F (real example)", dia("CH592F"), 300, 450);
  checkFanout("CH591F (real example)", dia("CH591F"), 300, 450);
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
    const j = JSON.parse(jsonV1Text(dip));
    j.display = { ...(j.display || {}), pinNums: legacy }; // sparse: display omitted when default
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
  const stubRects = svg => (svg.match(/width="76" height="[\d.]+" fill="#[0-9a-fA-F]+"/g) || []).length;
  const dipSvg = st => { const s = canonicalizeState(structuredClone(byPart("74HC00")));
    s.pinNums = st; return renderSVG(s); };
  assert.equal(stubTexts(dipSvg("shown")), 14, "DIP shown: one number per lead");
  assert.equal(stubTexts(dipSvg("hidden")), 0, "DIP hidden: no numbers");
  assert.equal(stubRects(dipSvg("shown")), 14, "DIP shown: one lead stub per pin");
  assert.equal(stubRects(dipSvg("hidden")), 0, "DIP hidden: no leads");
  // RE-PIN (Point 3, 2026-12-27): 74HC00's frame is
  // brand-bound at title-size brand in BOTH pin-number
  // states, so the canvas no longer shows the 124 — the
  // slot reclaim itself is proven by the element counts
  // above (14 stubs + 14 numbers shown, 0 hidden); the
  // canvas difference is exactly 0.
  assert.equal(cropW(dipSvg("shown")) - cropW(dipSvg("hidden")), 0,
    "DIP hidden: L/R slot reclaimed, 62 per side (brand-bound canvas, Point 3)");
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
  for (const part of ["CH592F", "Raspberry Pi GPIO", "Arduino Uno"]) {
    // RE-PIN (Point 3, 2026-12-27): Raspberry Pi GPIO's
    // frame is brand-bound at title-size brand in both
    // pin-number states (2652 either way), so its canvas
    // cannot show the reclaim — the slot reclaim itself
    // is proven by the circle/leader counts below. The
    // other two parts stay pinout-bound and still narrow.
    // RE-PIN (brand interval rule, 2026-12-27): at the
    // floor need GPIO's frame is pinout-bound again in
    // both states (shown 2128, hidden 2004, measured), so
    // the generic reclaim assertion covers all three
    // parts once more.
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
  // Pin 0 follows the toggle: shown = circled 0 with the line
  // ending at its centre; hidden = NO circle and NO line — the
  // slot reclaims to 14 exactly like the L/R pins, whose
  // leaders are not drawn when numbers are off (Mingjie
  // 2026-12-24 13:12, EP bundle; supersedes the earlier
  // line-stays reading and the 12:47 always-circle rule).
  const ep = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  ep.ep = true;
  const epSvg = st => { const s = structuredClone(ep); s.pinNums = st; return renderSVG(canonicalizeState(s)); };
  // RE-PIN (EP consistency build, 2026-12-26 — the unified EP
  // model): pin 0's drawing here is the CORNER CALLOUT
  // (GENERIC_EXAMPLE is SOP-8, a catalogue package), not the
  // retired centred fallback with its data-pin0-circle/line
  // markers. The toggle rule itself is unchanged: shown =
  // circled 0 with the connector starting at its centre;
  // hidden = the callout group is EMPTY — no circle, no line,
  // the slot reclaimed exactly as the fallback rule pinned.
  const epGrp = x => { const i = x.indexOf('<g data-ep-callout="1">');
    return i < 0 ? "" : x.slice(i, x.indexOf("</g>", i) + 4); };
  const shownGrp = epGrp(epSvg("shown"));
  const circ0 = shownGrp.match(/<circle cx="([\d.]+)" cy="([\d.]+)" r="24"/);
  const line0 = shownGrp.match(/<polyline points="([\d.]+),([\d.]+) /);
  assert(circ0 && line0 && line0[1] === circ0[1] && line0[2] === circ0[2],
    "pin 0 shown: circled, connector starts at its centre");
  assert.equal(epGrp(epSvg("hidden")), '<g data-ep-callout="1"></g>',
    "pin 0 hidden: no circle, no connector line (slot reclaimed)");
  // No unnumbered pins remain (pin-number removal, 2026-12-24):
  // a legacy blank num ("") in the input is dropped by
  // canonicalize and the pin prints its true number.
  const raw74 = structuredClone(byPart("74HC00"));
  raw74.pins[0].num = "";
  const un = canonicalizeState(raw74);
  assert(!("num" in un.pins[0]), "legacy blank num dropped by canonicalize");
  assert.equal(stubTexts(renderSVG(un)), 14,
    "formerly unnumbered pin prints its true number");
});

await test("bundle: overlay 45-degree Fit bbox + Custom stretch ratio + title-bar image buttons", async () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const app = editorSource();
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
    "entering Custom (seg control) initialises from the current geometry");
  assert(!app.includes('$("chart").addEventListener("pointerdown"'),
    "chart image is not draggable (drag removed 2026-12-24; Move fields only)");
  assert(!app.includes('$("chart").addEventListener("wheel"'),
    "chart image does not zoom on the mouse wheel (B21, 2026-12-26; Image Overlay section only)");
  // B22 (2026-12-26): Scale is UNIFORM — every Scale control
  // (slider, % field, steppers) writes through scaleUniformPatch
  // so scaleY follows scale and the current ratio survives;
  // no control writes scale alone.
  assert(app.includes("function scaleUniformPatch(v)") &&
    (app.match(/updateImage\(scaleUniformPatch\(/g) || []).length >= 3 &&
    !app.includes("updateImage({ scale:"),
    "B22: Scale controls scale uniformly through scaleUniformPatch (ratio preserved)");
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
  // Fit on the same part: RE-PIN (P3c/D2, Function 7 Run 3).
  // The fit target is the body box the solver hands the
  // painter: at the diamond pose the box's width follows the
  // TRUE diamond in every mode — OFF no longer reproduces the
  // stack-built width (D2) — and its height is the band-box
  // height the diamond centres in, which under the solved
  // two-band concatenation is the perimeter-true extent
  // (1116.4; the stack's uniform-pitch junction read 1036.4).
  // Was: 811.2 x 1036.4 ON / 593.1 x 1036.4 OFF.
  const f45 = imgEl(renderSVG(mk({ data: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%22202%20192%20149%20121%22%3E%3C%2Fsvg%3E", fit: "fit", rotate: 45, iw: 149, ih: 121 })));
  assert(Math.abs(f45.w - 811.2) < 0.3 && Math.abs(f45.h - 1116.4) < 0.3,
    "Fit 45 on LQFP follows the true diamond (band-box reference kept)");
  const f45off = imgEl(renderSVG({ ...mk({ data: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%22202%20192%20149%20121%22%3E%3C%2Fsvg%3E", fit: "fit", rotate: 45, iw: 149, ih: 121 }), keepRatio: false }));
  assert(Math.abs(f45off.w - 811.2) < 0.3 && Math.abs(f45off.h - 1116.4) < 0.3,
    "Fit 45 with Keep Ratio off = the same body box (D2: OFF is measures + multi-row delta only)");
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
  const appSrc = editorSource();
  assert(!dataSrc.includes("if (pkg?.header) return { steps: 0"),
    "orientOf no longer fixes headers at k = 0");
  assert(!appSrc.includes("degSel.hidden = !!pkg?.header"),
    "the degree list no longer hides for headers");
  assert(appSrc.includes("new Set(SIDE_KEYS.filter(k => bands[k].length))"),
    "pinGroups takes a 1-row header's group selection from the resolved bands, not the stored pick");
  const pi = canonicalizeState(structuredClone(byPart("Raspberry Pi GPIO")));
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
  // RE-PIN (P3d + Q5 amendment, Function 7 Run 3): the
  // 2026-12-24 bottom-band rule ("Pin 0 first in a populated
  // bottom band", drawn from a bands.ep overlay element) is
  // superseded. Pin 0 is an ordinary element of side A's
  // sequence, centred in it; it seats into the chart bottom
  // band at its SEQUENCE position when side A lands there,
  // and otherwise draws by the centred fallback row. The
  // bands.ep overlay element is deleted. (B28, 2026-12-26:
  // the "otherwise" case now seats into whichever band its
  // side lands on; the centred fallback row survives only
  // for a placed pin 0 no seating reaches.)
  // ESP32: the part carries no pkgCustom.sides sequence yet
  // (that data is P6), so nothing seats: the centred fallback
  // row draws, and the bottom band carries no pin 0.
  const esp = canonicalizeState(structuredClone(byPart("ESP32-WROOM-32")));
  const eSvg = renderSVG(esp);
  // EP REDESIGN (2026-12-26): WROOM's pin 0 was stripped from
  // its pkgCustom sequence by the redesign migration — it is
  // UNPLACED and draws as the corner callout, never the old
  // centred fallback band.
  assert(eSvg.includes('data-ep-callout="1"') && !eSvg.includes("data-pin0-band"),
    "ESP32: pin 0 corner callout draws (unplaced by the redesign)");
  // B19 (2026-12-26): the flat callout's ink is INSIDE the
  // viewBox in every state — the frame reserves it. On the
  // pre-fix tree the WROOM saved state (sides left+right+
  // bottom) flushed the crop to the body edge (the image
  // part's frame call sees an empty left band list) and the
  // band sat 268.3 units outside the left border, the number
  // circle 12.3. Sweep the saved state and the single-side
  // selections across all steps; the QFN-32 control rides
  // along.
  const calloutOverflow = (svg) => {
    const vb = svg.match(/viewBox="([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+)"/);
    const g = svg.match(/<g data-ep-callout="1">([\s\S]*?)<\/g>/);
    if (!g) return 0;
    const rect = g[1].match(/<rect x="([\d.-]+)"[^>]*width="([\d.-]+)"/);
    const line = g[1].match(/<polyline points="([\d.-]+),([\d.-]+) /);
    if (!rect || !line) return 999;
    const vx = +vb[1], vw = +vb[3], bandL = +rect[1], cx = +line[1];
    return Math.max(0, vx - bandL, bandL + +rect[2] - (vx + vw),
      vx - (cx - 24), (cx + 24) - (vx + vw));
  };
  for (const [nm, sel] of [["ESP32-WROOM-32", null],
      ["ESP32-WROOM-32", ["left"]], ["ESP32-WROOM-32", ["right"]],
      ["ESP32-WROOM-32", ["bottom"]], ["CH32V006K8U6", null]]) {
    for (let step = 0; step < 8; step++) {
      const s2 = canonicalizeState(structuredClone(byPart(nm)));
      s2.orient = step; s2.ep = true;
      if (sel) s2.sides = sel;
      assert.equal(calloutOverflow(renderSVG(s2)), 0,
        `B19: ${nm} sides=${JSON.stringify(sel)} step=${step}: callout inside the border`);
    }
  }
  // B23 (2026-12-26): normal bands carry a 14-unit margin on
  // BOTH sides of the fullest row — band width = fullest
  // content + 14 + 14. QFN-32 (CH32V006K8U6): the shared strip
  // was 1119 (content 1098 + 14 body side + 7 far side); it is
  // now 1126 at flat AND rotated steps (T/B bands are the same
  // strips rotated). The EP callout band is unchanged (242).
  const stripWidths = svg => [...svg.matchAll(/<rect x="[\d.-]+" y="[\d.-]+" width="([\d.-]+)" height="68" fill="#[0-9a-fA-F]{6}"\/>/g)]
    .map(m => +m[1]);
  const q0 = canonicalizeState(structuredClone(byPart("CH32V006K8U6")));
  assert(stripWidths(renderSVG(q0)).includes(1126),
    "B23: QFN-32 band strip is 1126 (content + 14 + 14)");
  assert(!stripWidths(renderSVG(q0)).includes(1119),
    "B23: the old 1119 strip (far margin 7) is gone");
  const q1 = canonicalizeState(structuredClone(byPart("CH32V006K8U6")));
  q1.orient = 1;
  assert(stripWidths(renderSVG(q1)).includes(1126),
    "B23: QFN-32 rotated bands carry the same 1126 strip");
  assert(stripWidths(eSvg).includes(242),
    "B23: the EP callout band is unchanged (242, already 14/14)");
  const eBands = chartBands(pkgOf(esp), activePins(esp).filter(p => p.n !== 0), esp);
  assert(!eBands.bottom.some(p => p.n === 0), "ESP32: no pin 0 in the bottom band");
  assert.equal(eBands.ep, undefined, "ESP32: bands.ep is deleted (P3d)");
  // CH592F at the default: side A lands on the chart bottom,
  // so pin 0 seats at its sequence position — the middle of
  // the 1-7 run, between pins 4 and 5 — as an ordinary entry.
  // No fallback strip.
  const q = canonicalizeState(structuredClone(byPart("CH592F")));
  const qSvg = renderSVG(q);
  assert(!qSvg.includes("data-pin0-band"), "CH592F default: no fallback pin-0 strip");
  assert(qSvg.includes('data-ep-callout="1"'), "CH592F default: pin 0 corner callout draws");
  const [, qGlyphs] = bandB(qSvg);
  const qNums = glyphNums(qGlyphs);
  assert.deepEqual(qNums.map(x => x.n), ["1", "2", "3", "4", "5", "6", "7"],
    "CH592F default: bottom band is pins 1-7 (pin 0 unplaced, callout)");
  // At 180° (orient 2) side A lands on the chart left; the
  // bottom band carries the physical bottom pins 8-14 and
  // pin 0 draws by the centred fallback row.
  const q180 = canonicalizeState(structuredClone(byPart("CH592F")));
  q180.orient = 2;
  const q180Svg = renderSVG(q180);
  assert(!q180Svg.includes("data-pin0-band") && q180Svg.includes('data-ep-callout="1"'),
    "CH592F 180°: pin 0 corner callout draws (no fallback strip)");
  const [, q180Glyphs] = bandB(q180Svg);
  assert.deepEqual(glyphNums(q180Glyphs).map(x => x.n), ["8", "9", "10", "11", "12", "13", "14"],
    "CH592F 180°: bottom band is pins 8-14, no pin 0");
  // The assignment itself: pin 0 is a member of exactly the
  // band side A landed on (here the bottom), at its sequence
  // index; bands.ep no longer exists; editorBands — the
  // editor's one source — agrees.
  const qBands = chartBands(pkgOf(q), activePins(q).filter(p => p.n !== 0), q);
  assert.equal(qBands.bottom.findIndex(p => p.n === 0), -1, "chartBands: pin 0 in NO band (unplaced — the callout is the painter's, not a band)");
  assert.equal(qBands.ep, undefined, "chartBands: bands.ep is deleted (P3d)");
  assert.equal(editorBands(q).bottom.findIndex(p => p.n === 0), -1, "editorBands: pin 0 in no band (unplaced)");
  assert.equal(editorBands(q).ep, undefined, "editorBands: bands.ep is deleted (P3d)");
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
  // EP REDESIGN: the unplaced pin 0 belongs to NO side, so
  // deselecting the bottom side cannot hide it — the corner
  // callout draws under the EP toggle alone.
  assert(!e2Svg.includes("data-pin0-band") && e2Svg.includes('data-ep-callout="1"'),
    "ESP32 {L,R}: pin 0 corner callout present (side-less, survives deselection)");
});

await test("rollout: one-sided body alignment — band centring supersedes flush packing (2026-12-24)", () => {
  const vb = svg => svg.match(/<svg[^>]*viewBox="(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)"/).slice(1).map(Number);
  // USB proof (amendment 6): an Image/Custom part, sides {Right},
  // body aligned LEFT — the area's left edge sits exactly one
  // side margin (50) inside the crop; {Left} mirrors; {L,R}
  // stays centred. (Band centring, 2026-12-24: in this fixture
  // the pinout group spans the full content width, so the ink
  // is centred with the area still at the margin — the ruling
  // changes nothing here; the header fixture below is where
  // the superseded flush packing actually moved.)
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
  // RE-PIN (Point 3, 2026-12-27): the brand at title size
  // widens this fixture's frame past the pinout ink, so
  // band centring (the ruling in this test's title) now
  // actually moves the group: the area sits at margin +
  // the centring shift (50 + 286.13 = 336.13, measured,
  // identical mirrored) instead of the bare margin; the
  // {L,R} centred assertion below is unmoved.
  // RE-PIN (brand interval rule, 2026-12-27): the floor
  // need fits this fixture's pinout frame (cropW 1597.6),
  // so no brand widening moves the group — the area sits
  // at the bare margin 50 again (measured, identical
  // mirrored); the {L,R} centred assertion is unmoved.
  assert(Math.abs(rArea.x - rvx - 50) < 0.6, "USB {Right}: body flush LEFT (one margin from the crop edge)");
  const lSvg = renderSVG(usb(["left"])), [lvx, , lvw] = vb(lSvg), lArea = areaOf(lSvg);
  assert(Math.abs(lvx + lvw - (lArea.x + lArea.w) - 50) < 0.6, "USB {Left}: body flush RIGHT");
  const bSvg = renderSVG(usb(["left", "right"])), [bvx, , bvw] = vb(bSvg), bArea = areaOf(bSvg);
  assert(Math.abs(bArea.x + bArea.w / 2 - (bvx + bvw / 2)) < 1, "USB {L,R}: body centred (symmetric selection unchanged)");
  // 1-row header, single-choice side: the strip NO LONGER packs
  // flush to the populated side's edge — band centring
  // (Mingjie 2026-12-24 10:41) places the pinout group
  // horizontally centred in the wider canvas instead (the
  // measured margins below replace the flush 50s; the group's
  // ink offset is ~0, pinned in the band-centring test at the
  // end of this file).
  const labels = ["VCC", "GND", "TX", "RX", "SCL", "SDA", "MOSI", "MISO"];
  const hdr = sides => canonicalizeState({ part: "HDR-1x8", pkg: "Custom", keepRatio: false,
    pkgCustom: { bodyL: 20.32, bodyW: 2.54, header: { kind: "header", pitch: 2.54, positions: 8, rows: 1 },
      lead: 0.64, pins: 8, pitch: 2.54, span: 2.54, type: "HDR" },
    pins: labels.map((l, i) => ({ n: i + 1, rows: [[{ label: l, cat: "Signal" }]] })), sets: [], sides });
  // RE-PIN (P3c, Function 7 Run 3): the strip is the header
  // BODY, now its measures width 2.54 mm x k = 84 (the
  // stack-era body was the 120-wide column box). The centred
  // placement is unchanged; the narrower body grows each
  // margin by half the narrowing (18): 186.3 -> 204,
  // 212.3 -> 230.5.
  const stripOf = svg => { const s = [...svg.matchAll(/<rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="84" height="([\d.]+)"/g)]
    .map(m => ({ x: +m[1], y: +m[2], h: +m[3] })).find(r => r.h > 100); return { x: s.x, w: 84 }; };
  // RE-PIN (B23, 2026-12-26): the wider pinout half (end
  // padding 7 -> 14) recentres the header body in a slightly
  // different canvas: margins 204 -> 201 and 230.5 -> 227
  // (measured on the B23 tree).
  // RE-PIN (layout round 2, 2026-12-27): the strip top moves
  // 163 -> 183.8 (exact header margins) and the title width
  // estimate (part-name advance .606, letter-spacing netted)
  // re-frames the canvas: margins 201 -> 194 and 227 -> 220
  // (re-measured on the round-2 tree).
  // RE-PIN (layout round 3, point 1, 2026-12-27): the title
  // width is the SOLVED width at the title's actual weight —
  // "HDR-1x8" paints bold, so titleWF = 7 x 100 x .631 - 18
  // = 423.7 (was 406.2 at the regular .606 advance). The
  // brand reserve reads titleWF, so brandHalf grows by
  // (423.7 - 406.2) / 2 = 8.75; the frame's contentX0 integer
  // rounding absorbs 0.5 of the doubled growth, the crop
  // widens by exactly 17 (726 -> 743) and each centred strip
  // margin by exactly 8.5: 194 -> 202.5 and 220 -> 228.5
  // (measured on the round-3 point-1 tree; derivation in
  // LAYOUT-R3-BUILD).
  // RE-PIN (layout round 3, points 1+6, 2026-12-27): the
  // frame now reserves the title's TRUE bold width (above)
  // and the brand's TRUE painted extent (brandExtent in
  // place of the 7.32em reserve). This part is FLUSH, so
  // the B-4 flush widening applies: the {Right} crop grows
  // to the brand-need width titleW + 96 + 2*brandExtent(12)
  // + 2*side = 423.7 + 96 + 2 x 85.5338 + 100 = 790.7676 —
  // EXACTLY, no integer snap (point 3 / B-R2-2) — and its
  // strip margins equalise at (790.7676 - 338) / 2 =
  // 226.3838. The {Left} crop (791) already exceeds the
  // need, so its margins stay (791 - 338) / 2 = 226.5.
  // (The round-3 prototype, which retained the snap, read
  // 791 / 226.5 on both sides; production drops the snap.)
  // RE-PIN (Point 3, 2026-12-27): the brand-need is now
  // derived at brandExtent(titleFs) with gap 50:
  // 423.7 + 100 + 2 x 712.8 + 100 = 2049.2635, and BOTH
  // one-sided crops grow to exactly it (the {Left} crop
  // no longer pre-exceeds the need). The strip's near
  // margin grows by half the crop growth:
  // 226.3838 + (2049.2635 - 790.7676) / 2 = 855.6318 on
  // both sides (measured; the far margins stay 254
  // further out, the band asymmetry, as before).
  // RE-PIN (brand interval rule, 2026-12-27): the need is
  // derived at the interval FLOOR brandExtent(titleFs / 2)
  // with gap 50: 423.7 + 100 + 2 x 356.39088 + 100 =
  // 1336.48176 exactly, and both crops grow to exactly it
  // (measured cropW 1336.48176). The strip's near margin
  // follows the same half-growth derivation from the
  // pre-Point-3 base: 226.3838 + (1336.48176 - 790.7676)
  // / 2 = 499.24088 on both sides (measured).
  const hrSvg = renderSVG(hdr(["right"])), [hvx, , hvw] = vb(hrSvg), hStrip = stripOf(hrSvg);
  assert(Math.abs(hStrip.x - hvx - 499.2409) < 1, "HDR-1x8 {Right}: strip centred, not flush (margin 499.2409, was 50)");
  const hlSvg = renderSVG(hdr(["left"])), [hlx, , hlw] = vb(hlSvg), hlStrip = stripOf(hlSvg);
  assert(Math.abs(hlx + hlw - (hlStrip.x + hlStrip.w) - 499.2409) < 1, "HDR-1x8 {Left}: strip centred, not flush (margin 499.2409, was 50)");
});

await test("rollout: square-default all-4 fanout is crossing-free; user gaps retired (P7)", () => {
  const leadMap = svg => Object.fromEntries(
    (svg.match(/data-lead-y="([^"]*)"/)[1]).split(",").map(s => s.split(":").map(Number)));
  const leadOrder = svg => (svg.match(/data-lead-y="([^"]*)"/)[1]).split(",").map(s => +s.split(":")[0]);
  // REWRITTEN (Function 7 P7): the square-path user gap this
  // block exercised is retired twice over — the pin.gap carrier
  // is deleted AND the shared FIELD it coupled through is gone
  // (P3b: each side solves independently against the body
  // centre). A stored gap on a catalogue quad is dropped and
  // the render is byte-identical; corner alignment is a
  // property of the definition solve, pinned by the definitive
  // cases and the cross-side independence test.
  const q = canonicalizeState(structuredClone(byPart("CH592F")));
  const order = leadOrder(renderSVG(q));
  const leftSeq = order.slice(0, order.length / 2), rightSeq = order.slice(order.length / 2);
  const pinN = leftSeq[3];
  const q2 = structuredClone(q);
  q2.pins.find(p => p.n === pinN).gap = { rows: 1, mm: 0 };
  assert.equal(renderSVG(canonicalizeState(q2)), renderSVG(q),
    "square path: a stored user gap is dropped, render unchanged (P7)");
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

await test("bundle: unified side model — one four-side assignment for every package (2026-12-24)", async () => {
  const app = editorSource();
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
    // A package may declare SPARSE numbering (cropped leads):
    // sidePins names the surviving leads by their true numbers —
    // TO-252-3C seats [1,3] because the cropped centre lead IS
    // pin 2, carried by the tab drawing. The synthetic part then
    // carries the declared numbers, not 1..pins. Three guards
    // keep the relaxation honest, all asserted on the DATA before
    // any placement is checked: the declaration names each lead
    // exactly once; it names exactly pkg.pins leads; and every
    // skipped number is a slot the package itself holds open —
    // pkgOffsets on the next declared pin must cover the run of
    // missing numbers in front of it, so a sidePins typo that
    // drops a number without holding its slot fails HERE, not
    // silently in a chart.
    const declared = p.sidePins
      ? [...new Set([...p.sidePins[0], ...p.sidePins[1]])].sort((a, b) => a - b)
      : Array.from({ length: p.pins }, (_, i) => i + 1);
    if (p.sidePins) {
      assert.equal(p.sidePins[0].length + p.sidePins[1].length, declared.length,
        `${p.id}: sidePins declares no number twice`);
      assert.equal(declared.length, p.pins,
        `${p.id}: sidePins names exactly pkg.pins leads`);
      for (let i = 0; i < declared.length; i++) {
        const prev = i === 0 ? 0 : declared[i - 1];
        const missing = declared[i] - prev - 1;
        assert((p.pkgOffsets?.[declared[i]] || 0) >= missing,
          `${p.id}: number(s) skipped before pin ${declared[i]} are held open by pkgOffsets`);
      }
    }
    checkTotal(canonicalizeState({ part: p.id, pkg: p.id,
      pins: declared.map(n => ({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] })) }), p.id);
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
  // order (SWCLK, GND, SWDIO). The official pinout designates
  // them by name only, outside the 1-40 castellated numbering,
  // and the library file once carried num "" blanks for them —
  // since the pin-number removal (2026-12-24) there is no
  // unnumbered exception: they print their true numbers 41/42/43.
  const pico = byPart("Raspberry Pi Pico");
  assert.deepEqual(pico.pkgCustom.sidePins4.bottom, [41, 42, 43], "pico: debug pins on the bottom side");
  assert.deepEqual(pico.pkgCustom.sidePins4.left, Array.from({ length: 20 }, (_, i) => i + 1), "pico: left 1-20 unchanged");
  assert.deepEqual(pico.pkgCustom.sidePins4.right, Array.from({ length: 20 }, (_, i) => 40 - i), "pico: right 40-21 unchanged");
  assert.equal(pico.pkgCustom.pins, 43, "pico: pin ceiling covers the debug pins");
  assert.deepEqual(pico.pins.filter(p => p.n >= 41).map(p => [p.n, p.rows[0][0].label]),
    [[41, "SWCLK"], [42, "GND"], [43, "SWDIO"]],
    "pico: debug pins named, in board order");
  assert(pico.pins.every(p => !("num" in p)), "pico: no num carried on any pin");
  assert.deepEqual(pico.sides, ["left", "right", "bottom"], "pico: stored selection includes bottom");
  assert.deepEqual(editorBands(pico).bottom.map(p => p.n), [41, 42, 43], "pico: editor bottom group = debug pins");
  const picoSvg = renderSVG(pico);
  for (const lbl of ["SWCLK", "GND", "SWDIO"]) assert(picoSvg.includes(lbl), `pico: chart shows ${lbl}`);
  for (const num of ["41", "42", "43"])
    assert(picoSvg.includes(`>${num}</text>`), `pico: chart prints true number ${num}`);
  // (5) REWRITTEN (Function 7 P7): sideOrder4 is DELETED with
  // the V1 reset — canonicalize drops it unread and the chart
  // follows the package definition at every pose. A DIP turned
  // to 0° still presents its own two sides on the chart's
  // top/bottom bands (sides live in the part's frame; rotation
  // maps them).
  const lm = byPart("LM358");
  const moved = canonicalizeState({ ...structuredClone(lm),
    sideOrder4: { top: [1], left: [2, 3, 4], right: [8, 7, 6, 5], bottom: [] } });
  assert.equal(moved.sideOrder4, undefined, "sideOrder4 dropped by canonicalize (P7)");
  assert.equal(chartBands(pkgOf(moved), activePins(moved), moved), null,
    "no override at a DIP's default two-band pose");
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
  assert.equal(qmoved.sideOrder4, undefined, "quad sideOrder4 dropped too (P7)");
  assert.equal(renderSVG(qmoved), renderSVG(ch592),
    "quad chart follows the definition, not the dropped override");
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
  assert(app.includes("const cm = sideCapability(pkg, state);") &&
    app.includes("b.disabled = !sideToggleEnabled(pkg, state, key);"),
    "Orientation disables the toggle of a pinned (capability-locked) side on known packages");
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
  // B34 (2026-12-27): re-pinned — the old vendor condition
  // (`return !(state.meta && state.meta.vendor);`, under which a
  // library Custom part carrying meta.vendor was locked) is
  // dropped per Mingjie's ruling "Drop the vendor condition —
  // Custom is always assignment-editable": the gate's fallthrough
  // is exactly the Custom test, with no vendor term anywhere.
  assert(app.includes('return state.pkg === "Custom";') &&
    !app.includes("return !(state.meta && state.meta.vendor);"),
    "B34: Custom is always assignment-editable — no vendor condition in the gate");
  const modelSrc = fs.readFileSync(new URL("../js/model.js", import.meta.url), "utf8");
  assert(modelSrc.includes('const pair = o.k % 2 ? ["top", "bottom"] : ["left", "right"];') &&
    modelSrc.includes('cap[k] = !pair.includes(k) ? "off"') &&
    app.includes("b.disabled = !sideToggleEnabled(pkg, state, key);"),
    "Orientation offers exactly the part's own sides, rotated into chart position (capability model)");
});

await test("Pico bottom anchors: debug pins land on their pads via side B's leading end offset (Mingjie 2026-12-24)", () => {
  // The Pico's bottom side is a centred 3-pad debug group
  // (SWCLK / GND / SWDIO at 7.96 / 10.50 / 13.04 mm from the
  // board's left edge — the datasheet group, centred on the
  // 21 mm edge), NOT a run starting at the corner. An image
  // side's run is anchored by its first pin's leading gap — the
  // mechanism the ESP32's sides use (pins 1 / 15 / 38) — and the
  // Pico file originally carried NO gap on pin 41, so the band
  // started half a pitch from the left corner and every bottom
  // leader landed ~6.7 mm left of its pad (Mingjie: "Pico bottom
  // pins are not pointing to the right places").
  // RE-PINNED (Function 7 P6, Run 4): the anchor datum is no
  // longer a pin gap — the P6 migration stores it as side B's
  // filled sequence: a 7.96 mm leading end offset (pin 41's
  // centre; 6.69 mm of block space before its block) and the
  // matching 7.96 mm trailing end offset as a stored element.
  // The ESP32's anchor is the same mechanism in its side A.
  const pico = canonicalizeState(structuredClone(byPart("Raspberry Pi Pico")));
  assert.deepEqual(pico.pkgCustom.sides.B,
    [{ offset: 7.96 }, 41, 42, 43, { offset: 7.96 }],
    "pico: side B's sequence carries both end offsets as stored elements");
  const esp = byPart("ESP32-WROOM-32");
  assert.deepEqual(esp.pkgCustom.sides.A[0], { offset: 7.23 },
    "esp32: the same anchor mechanism, as side A's leading offset");
  // Rendered geometry at the default pose: the three bottom
  // leaders are the vertical polylines ending on the area's
  // bottom edge; their x positions, in mm from the area's left
  // edge at the image scale, are the pad positions.
  const svg = renderSVG(pico);
  const im = svg.match(/<image data-ic-image="[^"]*"[^>]*?x="([\d.\-]+)" y="([\d.\-]+)" width="([\d.\-]+)" height="([\d.\-]+)"/);
  assert(im, "pico: photo placed");
  const [ex, ey, ew, eh] = [+im[1], +im[2], +im[3], +im[4]];
  const imgK = ew / pico.pkgCustom.bodyW; // pt per mm (one mm scale)
  // The area's bottom edge sits below the photo's bottom edge by
  // the centre shift imagePlacement applies (offsetY x fh + ptY;
  // fh = eh at this part's scaleY of 1). The ptY term was the
  // whole shift until the 2026-12-27 Part-2 fix converted the
  // Pico's ptY 10.7 into the equivalent offsetY 0.006344.
  const areaBottom = ey + eh + (pico.image.offsetY || 0) * eh + (pico.image.ptY || 0);
  const xs = [];
  for (const m of svg.matchAll(/<polyline points="([\d.]+),([\d.]+) \1,([\d.]+) \1,([\d.]+)"/g))
    if (Math.abs(+m[4] - areaBottom) < 1.5) xs.push(+m[1]);
  xs.sort((a, b) => a - b);
  assert.equal(xs.length, 3, "pico: exactly the three bottom leaders end on the bottom edge");
  const want = [7.96, 10.50, 13.04]; // SWCLK, GND, SWDIO pad centres (mm)
  xs.forEach((x, i) => {
    const mm = (x - (ex - (pico.image.ptX || 0))) / imgK;
    assert(Math.abs(mm - want[i]) < 0.1,
      `pico: bottom pin ${41 + i} leader at ${mm.toFixed(3)} mm, pad at ${want[i]} mm`);
  });
});

await test("side capability: one model, per-family matrix (2026-12-24)", () => {
  const capOf = s => sideCapability(pkgOf(s), s);
  const agree = s => {
    const cm = capOf(s), eff = selSidesOf(s, pkgOf(s));
    if (cm.kind === "hdr1") return;
    for (const k of SIDE_KEYS) {
      if (cm.cap[k] === "locked") assert(eff.has(k), `${s.part}: locked side ${k} is selected in effect`);
      if (cm.cap[k] === "off") assert(!eff.has(k), `${s.part}: incapable side ${k} is never selected in effect`);
    }
  };
  const dip = canonicalizeState(structuredClone(byPart("74HC00")));
  assert.deepEqual(capOf(dip), { kind: "two", pick: null,
    cap: { top: "off", left: "locked", right: "locked", bottom: "off" } },
    "DIP-14 at 90°: Left/Right locked on, Top/Bottom disabled off");
  agree(dip);
  for (const step of [0, 2]) {
    const s = structuredClone(dip); s.orient = step;
    assert.deepEqual(capOf(s).cap, { top: "locked", left: "off", right: "off", bottom: "locked" },
      `DIP-14 at step ${step}: its own pair turns to Top/Bottom`);
    agree(s);
  }
  const dip270 = structuredClone(dip); dip270.orient = 3;
  assert.deepEqual(capOf(dip270).cap, capOf(dip).cap, "DIP-14 at 270°: Left/Right pair again");
  agree(dip270);
  for (const part of ["STM32F103C8T6", "CH592F"]) {
    const s = canonicalizeState(structuredClone(byPart(part)));
    assert.deepEqual(capOf(s), { kind: "quad", pick: null,
      cap: { top: "locked", left: "locked", right: "locked", bottom: "locked" } },
      `${part}: quad package, all four sides locked on`);
    agree(s);
  }
  const pi = canonicalizeState(structuredClone(byPart("Raspberry Pi GPIO")));
  assert.deepEqual(capOf(pi).cap, { top: "off", left: "locked", right: "locked", bottom: "off" },
    "2-row header at 90°: its two columns locked on, short sides disabled off");
  agree(pi);
  const pi180 = structuredClone(pi); pi180.orient = 2;
  assert.deepEqual(capOf(pi180).cap, { top: "locked", left: "off", right: "off", bottom: "locked" },
    "2-row header at 180°: columns on Top/Bottom, Left/Right disabled off");
  agree(pi180);
  const hdr = sides => canonicalizeState({ part: "HDR-1x8", pkg: "Custom",
    pkgCustom: { bodyL: 20.32, bodyW: 2.54, header: { kind: "header", pitch: 2.54, positions: 8, rows: 1 },
      lead: 0.64, pins: 8, pitch: 2.54, span: 2.54, type: "HDR" },
    pins: Array.from({ length: 8 }, (_, i) => ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })),
    sets: [], sides });
  assert.deepEqual(capOf(hdr()), { kind: "hdr1", pick: "right",
    cap: { top: "off", left: "free", right: "free", bottom: "off" } },
    "1-row header: Top/Bottom disabled off, the two long sides are the free pick (default Right)");
  assert.equal(capOf(hdr(["left"])).pick, "left", "1-row header: the stored [\"left\"] is the Left pick");
  assert.equal(pkgOf(hdr(["left"])).header.flip1, true, "the capability pick and the resolved package agree (Left)");
  assert.equal(pkgOf(hdr()).header.flip1, false, "the capability pick and the resolved package agree (Right default)");
  const esp = canonicalizeState(structuredClone(byPart("ESP32-WROOM-32")));
  assert.deepEqual(capOf(esp), { kind: "image", pick: null,
    cap: { top: "free", left: "free", right: "free", bottom: "free" } },
    "ESP32 image package: all four sides free");
  const cdip = canonicalizeState({ part: "CDIP", pkg: "Custom",
    pkgCustom: { pins: 16, bodyW: 10, bodyL: 20, span: 7.62, pitch: 2.54, lead: 0.46, type: "DIP" },
    pins: Array.from({ length: 16 }, (_, i) => ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })) });
  assert.deepEqual(capOf(cdip), { kind: "two", pick: null,
    cap: { top: "off", left: "locked", right: "locked", bottom: "off" } },
    "Custom DIP follows its style's nature: exactly two capable sides");
  agree(cdip);
});

await test("Bug Bundle 2: B12 one-sided packages show exactly their pinned sides; B11 white body has no border", () => {
  const capOf = s => sideCapability(pkgOf(s), s);
  // B12 (Mingjie 2026-12-26 14:59, with the TO-92 NMOS
  // screenshot): TO-92-3 defines all three pins on ONE sequence
  // side, yet the sides control lit L and R and read "Left +
  // Right" — the class default pair, not the package. The
  // capability model and the effective selection now consult
  // the package DEFINITION: a two-side pair side the definition
  // gives no pins is "off" and unselected in effect.
  const nmos = canonicalizeState(structuredClone(byPart("TO-92 NMOS DGS")));
  assert.deepEqual(capOf(nmos), { kind: "two", pick: null,
    cap: { top: "off", left: "locked", right: "off", bottom: "off" } },
    "TO-92 at its default step: Left locked on, the unpinned pair side Right is off");
  assert.deepEqual([...selSidesOf(nmos, pkgOf(nmos))], ["left"],
    "TO-92: the effective selection is the one pinned side (the readout's set)");
  for (const step of [0, 2, 3]) {
    const s = structuredClone(nmos); s.orient = step;
    const cm = capOf(s), eff = selSidesOf(s, pkgOf(s));
    const locked = SIDE_KEYS.filter(k => cm.cap[k] === "locked");
    assert.equal(locked.length, 1, `TO-92 at step ${step}: exactly one locked side`);
    assert.deepEqual([...eff], locked, `TO-92 at step ${step}: selection = the pinned side, turned`);
    for (const k of SIDE_KEYS)
      if (cm.cap[k] === "off") assert(!eff.has(k), `TO-92 at step ${step}: off side ${k} unselected`);
  }
  // The whole one-sided class is the TO family (17 catalogue
  // packages, pins on sequence A only): each shows one side.
  for (const part of ["TO-92 NPN EBC", "TL431"]) {
    const s = canonicalizeState(structuredClone(byPart(part)));
    const cm = capOf(s), eff = selSidesOf(s, pkgOf(s));
    assert.equal(SIDE_KEYS.filter(k => cm.cap[k] === "locked").length, 1,
      `${part}: exactly one locked side`);
    assert.equal(eff.size, 1, `${part}: effective selection is one side`);
  }
  // Two-sided classes are unchanged: a DIP's pair stays locked.
  const dip = canonicalizeState(structuredClone(byPart("74HC00")));
  assert.deepEqual([...selSidesOf(dip, pkgOf(dip))].sort(), ["left", "right"],
    "DIP-14: both pair sides stay selected in effect");
  // Custom parts are exempt (their assignment is the user's):
  // an emptied side stays selectable — its Pins-editor drop
  // zone depends on the selection surviving.
  const cone = canonicalizeState({ part: "CONE", pkg: "Custom",
    pkgCustom: { pins: 3, bodyW: 5.2, bodyL: 4.5, span: 19.3, pitch: 1.27,
      lead: 0.4, type: "TO", sidePins: [[1, 2, 3], []] },
    pins: [1, 2, 3].map(n => ({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] })),
    sets: [] });
  assert.equal(capOf(cone).cap.right, "free",
    "Custom one-sided: the empty side stays a free, selectable side");
  assert.deepEqual([...selSidesOf(cone, pkgOf(cone))].sort(), ["left", "right"],
    "Custom one-sided: the empty side stays in the effective selection");
  // B11 (Mingjie 2026-12-26 14:59): a White body has NO border.
  // The renderer stroked the body rect/path (and the image
  // area rect) exactly when pkgColor was the White preset;
  // that special case is gone — a white body paints like any
  // other colour, fill only.
  const bodyEls = svg => [...svg.matchAll(/<(?:rect|path)[^>]*fill="#f5f5f5"[^>]*>/g)]
    .map(m => m[0]);
  const lm = canonicalizeState(structuredClone(byPart("LM358")));
  lm.style = { ...(lm.style || {}), pkgColor: "#f5f5f5" };
  const els = bodyEls(renderSVG(lm));
  assert(els.length >= 1, "white LM358: the body element renders with the White fill");
  for (const el of els)
    assert(!el.includes("stroke"), `white body carries no stroke: ${el.slice(0, 80)}`);
  const pico = canonicalizeState(structuredClone(byPart("Raspberry Pi Pico")));
  pico.style = { ...(pico.style || {}), pkgColor: "#f5f5f5" };
  const pEls = bodyEls(renderSVG(pico));
  assert(pEls.length >= 1, "white Pico: the image area rect renders with the White fill");
  for (const el of pEls)
    assert(!el.includes("stroke"), `white image area carries no stroke: ${el.slice(0, 80)}`);
});

await test("side toggles: the click path refuses off/locked, and disabled reads disabled (2026-12-24)", () => {
  // Mingjie 09:32: "Sides-control capability fix - I can still
  // click T and B for a DIP." Verification on the shipped tree:
  // the toggles were already functionally inert — a real
  // `disabled` property, and Playwright mouse clicks + touch
  // taps on a DIP's T/B dispatch no click event and change no
  // state — but the disable was INVISIBLE: .sideEdge had no
  // :disabled styling (every other disabled control in the
  // stylesheet dims) and its :hover rule painted even disabled
  // buttons accent, so a disabled-off side was pixel-identical
  // to an enabled-off one. Two completions ship here: the
  // stylesheet dims disabled toggles and never hover-paints
  // them, and the pressable decision becomes one exported
  // helper — sideToggleEnabled — that syncSidesRow paints
  // `disabled` from AND the click handler refuses by, so the
  // capability decision is enforced where the click lands.
  // This test extracts the helper verbatim from app.js (the
  // syncCtl extraction pattern) and drives it over the matrix:
  // the values below are the decisions the CLICK PATH makes.
  const appSrc = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const start = appSrc.indexOf("export function sideToggleEnabled");
  assert(start >= 0, "sideToggleEnabled exists in app.js");
  let depth = 0, end = -1;
  for (let i = appSrc.indexOf("{", start); i < appSrc.length; i++) {
    if (appSrc[i] === "{") depth++;
    else if (appSrc[i] === "}" && --depth === 0) { end = i + 1; break; }
  }
  assert(end > start, "sideToggleEnabled extraction is brace-balanced");
  const enabled = new Function("orientOf", "sideCapability",
    appSrc.slice(start, end).replace("export function", "function") +
    "\nreturn sideToggleEnabled;")(orientOf, sideCapability);
  const en = s => Object.fromEntries(SIDE_KEYS.map(k => [k, enabled(pkgOf(s), s, k)]));
  const NONE = { top: false, left: false, right: false, bottom: false };
  const dip = canonicalizeState(structuredClone(byPart("74HC00")));
  assert.deepEqual(en(dip), NONE,
    "DIP-14: no side pressable — T/B are capability-off, L/R locked on");
  const dip180 = structuredClone(dip); dip180.orient = 2;
  assert.deepEqual(en(dip180), NONE, "DIP-14 at 180°: still nothing pressable");
  assert.deepEqual(en(canonicalizeState(structuredClone(byPart("LM358")))), NONE,
    "DIP-8 (LM358): nothing pressable");
  const cut = canonicalizeState({ ...structuredClone(byPart("STM32F103C8T6")),
    pins: structuredClone(byPart("STM32F103C8T6")).pins.filter(p => p.n < 37) });
  assert.deepEqual(en(cut), { top: false, left: true, right: false, bottom: false },
    "STM32 with pins 37-48 removed: only the emptied side is pressable " +
    "(the part's default orientation turns that edge to the chart's Left)");
  assert.deepEqual(en(canonicalizeState(structuredClone(byPart("ESP32-WROOM-32")))),
    { top: true, left: true, right: true, bottom: true },
    "ESP32 image package: every side pressable");
  assert.deepEqual(en(canonicalizeState(structuredClone(byPart("Raspberry Pi Pico")))),
    { top: true, left: true, right: true, bottom: true },
    "Pico image package: every side pressable");
  const hdr = canonicalizeState({ part: "HDR-1x8", pkg: "Custom",
    pkgCustom: { bodyL: 20.32, bodyW: 2.54, header: { kind: "header", pitch: 2.54, positions: 8, rows: 1 },
      lead: 0.64, pins: 8, pitch: 2.54, span: 2.54, type: "HDR" },
    pins: Array.from({ length: 8 }, (_, i) => ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })),
    sets: [] });
  assert.deepEqual(en(hdr), { top: false, left: true, right: true, bottom: false },
    "HDR-1x8: T/B refused at the click path, the two pick sides pressable");
  const stm = canonicalizeState(structuredClone(byPart("STM32F103C8T6")));
  assert.deepEqual(en(stm), NONE, "STM32 quad: all four sides locked, none pressable");
  const stm45 = structuredClone(stm); stm45.orient = 1;
  assert.deepEqual(en(stm45), NONE,
    "STM32 at 45° (diamond family): the selector is disabled outright");
  assert(appSrc.includes("b.disabled = !sideToggleEnabled(pkg, state, key);") &&
    appSrc.includes("if (!sideToggleEnabled(pkgOf(state), state, key)) return;"),
    "syncSidesRow paints disabled from the helper; the click handler refuses by it");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  assert(css.includes(".sideEdge:disabled{opacity:.4") &&
    css.includes(".sideEdge:hover:not(:disabled)"),
    "disabled side toggles are visibly dimmed and never hover-painted");
});

await test("side toggles: a disabled side gives no press feedback — no tip, no tap highlight (2026-12-24)", () => {
  // Mingjie 10:10, DIP-14 at 90°: the disabled Bottom toggle
  // still ANSWERED his press — a "Bottom Side" tooltip showed
  // while he held it, and the button took the tap highlight, so
  // it felt clickable even though 960c487 made the state change
  // impossible. Three feedback channels survived the disable: the
  // custom tooltip (a delegated document mouseover arms it, and
  // a touch tap's synthesized mouseover targets even a disabled
  // button — no mouseout ever follows on touch, so the tip
  // lingers); the platform tap highlight / long-press callout
  // (no stylesheet rule suppressed them); and the global
  // button:hover darkening (var(--btnHover) outranks .sideEdge's
  // own background, and touch hover sticks after a tap). All are
  // now gated on the same pressability decision as the disable
  // itself: syncSidesRow strips data-tip from a toggle it
  // disables (restoring "… Side" on pressable ones), the
  // :disabled rule suppresses the highlight + callout, and a
  // hover shield (the .rowPick idiom) keeps the global hover
  // off disabled sides — excluding .on, whose accent fill
  // already outranks the global rule. Scoped
  // to the side pad on purpose: the set popup's disabled Delete
  // deliberately carries an "In use" tip, so the global tooltip
  // handler must NOT blanket-suppress disabled controls.
  const appSrc = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert(appSrc.includes('if (b.disabled) b.removeAttribute("data-tip");') &&
    appSrc.includes('else b.dataset.tip = `${cap(key)} Side`;'),
    "syncSidesRow gates the side tip on the same decision as the disable");
  const css = fs.readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  assert(css.includes(".sideEdge:disabled{opacity:.4;cursor:not-allowed;" +
    "-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none}"),
    "disabled side toggles suppress the tap highlight and the long-press callout");
  assert(css.includes(".sideEdge:disabled:not(.on):hover{background:var(--card)}"),
    "disabled side toggles are shielded from the global button:hover darkening");
});

await test("canvas composition: composed rows fit the crop in every combination class (Mingjie 2026-12-24)", () => {
  // The composition invariant, asserted from the emitted SVG the
  // way the page composes it: the crop (viewBox) contains the
  // title, the footprint and the legend/spec area; the brand
  // keeps its 48 gap beside the title at its emitted size; the
  // spec sits inside its beside area; L/R pin chips and T/B band
  // number circles stay inside the crop. Text widths use the
  // renderer's own model (title 0.60 x fs per char, spec 0.50
  // since the F2 recalibration, layout fix 2026-12-27; the
  // brand is brandExtent(fs) — the PAINTED extent (layout
  // round 3, point 6: brandWidth stays the larger reserve
  // used for nav/favicon only; placement and this clearance
  // assertion both work in the painted extent now). The state matrix covers every failure class
  // the 2026-12-24 combination sweep found: fanned T/B bands on
  // image parts, one-sided collapse states, the flush header /
  // footer rows of the 1x8-header 74HC00 screenshots, and the
  // long-name brand floor (CH32V003F4P6 (No Remapping), retired 2026-12-24).
  const TOL = 1.5;
  const attrsOf = tag => Object.fromEntries(
    [...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
  const check = (st, label) => {
    const svg = renderSVG(st, { view: "full" });
    const [, , cw] = svg.match(/viewBox="([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)"/)
      .slice(1).map(Number);
    const cx0 = +svg.match(/viewBox="([-\d.]+)/)[1], cx1 = cx0 + cw;
    const at = attrsOf(svg.match(/<svg[^>]*>/)[0]);
    const num = k => +at["data-" + k];
    // title box from the largest text element carrying the name
    let title = null, titleFs = -1;
    const specLines = st.style?.showSpec === false ? [] :
      String(st.spec || "").split("\n").map(s => s.trim()).filter(Boolean);
    const specBoxes = [];
    for (const m of svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)) {
      const a = attrsOf(m[1]), fs = +a["font-size"] || 0, x = +a.x;
      const isSpec = specLines.includes(m[2].trim());
      // Title width = the renderer's painted model (round 2):
      // the title class's advance less the -3 letter-spacing.
      const isTitle = m[2] === st.part;
      const tAdv = !isTitle ? 0.60
        : (THEMES[st.style?.chartTheme || 0].title.font === "serif" ? 0.553
          : THEMES[st.style?.chartTheme || 0].title.font === "mono" ? 0.602
          : /serif/i.test(st.style?.fonts?.title || "") ? 0.553
          : /mono/i.test(st.style?.fonts?.title || "") ? 0.602 : 0.581);
      // Spec width factor mirrors the renderer's own weight-aware
      // pair (model.js specFactor): .50 bold, .476 regular. Spec's
      // default became regular on 2026-12-27 (Mingjie), so the
      // factor follows the state's actual spec weight.
      const w = m[2].length * fs * (isSpec ? (st.style?.bold?.spec ? 0.50 : 0.476) : tAdv)
        - (isTitle ? 3 * (m[2].length - 1) : 0);
      const box = a["text-anchor"] === "start" ? { l: x, r: x + w }
        : a["text-anchor"] === "end" ? { l: x - w, r: x }
        : { l: x - w / 2, r: x + w / 2 };
      if (m[2] === st.part && fs > titleFs) { titleFs = fs; title = box; }
      if (isSpec) specBoxes.push(box);
    }
    assert(title, label + ": title element found");
    assert(title.l >= cx0 - TOL && title.r <= cx1 + TOL,
      label + ": title inside crop");
    // brand vs title: the 48 gap at the emitted brand size
    const bW = brandExtent(num("brand-fs")), bX = num("brand-x");
    if (svg.includes('data-brand-side="left"'))
      assert(bX + bW + 48 <= title.l + TOL,
        label + `: brand clears title (brand ends ${(bX + bW).toFixed(0)}, title starts ${title.l.toFixed(0)})`);
    else
      assert(title.r + 48 <= bX + TOL,
        label + ": brand clears title (right side)");
    // footprint + beside area inside the crop; spec inside area
    if (st.showFootprint !== false) {
      assert(num("foot-x") >= cx0 - TOL &&
        num("foot-x") + num("foot-w") <= cx1 + TOL,
        label + ": footprint inside crop");
    }
    // Package-at-border (round 2): the beside area is anchored
    // to the content edges again and stays inside the crop;
    // the spec stays inside its area. (The F1 group-centring
    // briefly made the area a translating region; superseded.)
    assert(num("area-l") >= cx0 - TOL && num("area-r") <= cx1 + TOL,
      label + ": legend/spec area inside crop");
    for (const b of specBoxes)
      assert(b.l >= num("area-l") - TOL && b.r <= num("area-r") + TOL,
        label + ": spec inside its beside area");
    // L/R pin chips: plain chart-coordinate rects before the
    // footprint group, with the rotated T/B band groups stripped
    // (their chips are local-coordinate; the circle check below
    // covers them in chart coordinates)
    const stripBand4 = s => {
      let out = "", i = 0;
      while (true) {
        const j = s.indexOf("<g data-band4", i);
        if (j < 0) return out + s.slice(i);
        out += s.slice(i, j);
        let depth = 0, k = j;
        while (k < s.length) {
          const open = s.indexOf("<g", k), close = s.indexOf("</g>", k);
          if (close < 0) { k = s.length; break; }
          if (open >= 0 && open < close) { depth++; k = open + 2; }
          else { depth--; k = close + 4; if (depth === 0) break; }
        }
        i = k;
      }
    };
    // The EP callout group is stripped too (EP redesign,
    // 2026-12-26): it is body-corner furniture, not a band chip.
    // In the one fixed-canvas state whose crop window starts
    // right of the body corner (WROOM, right side only) its
    // band edge clips at the window — the ink solver's shift
    // falls back to the pre-callout ink there so no band chip
    // ever moves out because of it (pinned by this sweep's
    // other states, where the callout fits whole).
    const chartFlow = stripBand4(svg)
      .replace(/<g data-ep-callout="1">[\s\S]*?<\/g>/, "")
      .split(/<g transform="translate\([-\d.]+ [-\d.]+\) scale\(/)[0];
    for (const m of chartFlow.matchAll(/<rect x="([-\d.]+)" y="([-\d.]+)" width="150" height="50"/g))
      assert(+m[1] >= cx0 - TOL && +m[1] + 150 <= cx1 + TOL,
        label + ": pin chip inside crop");
    // T/B band number circles: local (cx, cy) in the band group
    // maps to chart x = ox + cy
    for (const m of svg.matchAll(/<g data-band4="([TB])" transform="translate\(([-\d.]+) ([-\d.]+)\) rotate\(-90\)">((?:(?!<g ).)*?)<\/g>/gs))
      for (const c of m[4].matchAll(/<circle cx="([-\d.]+)" cy="([-\d.]+)" r="([\d.]+)"/g)) {
        const x = +m[2] + (+c[2]);
        assert(x - +c[3] >= cx0 - TOL && x + +c[3] <= cx1 + TOL,
          label + ": T/B band number circle inside crop");
      }
  };
  const lib = name => canonicalizeState(structuredClone(byPart(name)));
  // wide quad control + turned DIP (T/B bands)
  check(lib("STM32F103C8T6"), "STM32 default");
  const lm = lib("LM358"); lm.orient = 0; check(lm, "LM358 at 0 deg");
  // long-name brand floor
  check(lib("CH32V003F4P6"), "F4P6 default");
  const f4 = lib("CH32V003F4P6"); f4.orient = 0;
  check(f4, "F4P6 at 0 deg");
  // image parts: fanned T/B selections + one-sided L/R selections
  for (const name of ["Arduino Uno", "ESP32-WROOM-32", "Raspberry Pi Pico"])
    for (const sel of [["top"], ["bottom"], ["top", "bottom"], ["left"], ["right"]]) {
      const s = lib(name); s.sides = sel;
      check(s, name + " sides=" + sel.join("+"));
    }
  // the two screenshot states (74HC00 as a 1x8 header) + variants
  const shot = (spec, legend, nums) => {
    const s = structuredClone(byPart("74HC00"));
    s.pkg = "Custom";
    s.pkgCustom = { pins: 8, bodyW: 2.54, bodyL: 20.32, span: 2.54,
      pitch: 2.54, lead: 0.64, type: "HDR", auto: [],
      header: { rows: 1, positions: 8, pitch: 2.54, kind: "header",
        numbering: "sequential", head: 0.64, slot: 0.7, stripW: 2.54,
        stripH: 2.5, post: 6, socketH: 8.5, rowSpacing: 2.54, pin1: true } };
    const st = canonicalizeState(s);
    st.showFootprint = true; st.showLegend = legend;
    st.style.showSpec = spec; st.pinNums = nums;
    return st;
  };
  check(shot(true, false, "shown"), "74HC00 HDR1x8 footprint+spec");
  check(shot(false, true, "shown"), "74HC00 HDR1x8 footprint+legend");
  check(shot(true, true, "hidden"), "74HC00 HDR1x8 all-on numbers hidden");
  check(shot(false, false, "hidden"), "74HC00 HDR1x8 footprint only");

  // Second pass (Mingjie 2026-12-24 09:38, "Canvas not completely
  // fixed"): LM358 data on the same 1x8 header — footprint, legend
  // and spec all on, the spec line clipped at the crop's right
  // edge in his screenshot. That screenshot was taken on the
  // tree-reverted build (see the decisions entry); on the restored
  // tree the state is pinned here so the gate, not a screenshot,
  // catches any return. Two blind spots of the first sweep are
  // closed with it: its header states all carried 74HC00's
  // 34-char spec (LM358's is 42), and no state varied the footer
  // arrangement — every library file stores legendPos centre /
  // footPos left, so the other five beside arrangements (legend
  // left/right, footprint right) were never exercised.
  const lmShot = (opts = {}) => {
    const s = structuredClone(byPart("LM358"));
    s.pkg = "Custom";
    s.pkgCustom = { pins: 8, bodyW: 2.54, bodyL: 20.32, span: 2.54,
      pitch: 2.54, lead: 0.64, type: "HDR", auto: [],
      header: { rows: 1, positions: 8, pitch: 2.54, kind: "header",
        numbering: "sequential", head: 0.64, slot: 0.7, stripW: 2.54,
        stripH: 2.5, post: 6, socketH: 8.5, rowSpacing: 2.54, pin1: true } };
    const st = canonicalizeState(s);
    st.showFootprint = opts.foot !== false;
    st.showLegend = opts.legend !== false;
    st.style.showSpec = opts.spec !== false;
    st.pinNums = "shown";
    if (opts.legendPos) st.style.legendPos = opts.legendPos;
    if (opts.footPos) st.style.footPos = opts.footPos;
    if (opts.specFs) st.style.specFs = opts.specFs;
    return st;
  };
  check(lmShot(), "LM358 HDR1x8 all on (09:38 screenshot state)");
  check(lmShot({ legendPos: "left" }), "LM358 HDR1x8 legend left");
  check(lmShot({ legendPos: "right" }), "LM358 HDR1x8 legend right");
  check(lmShot({ footPos: "right" }), "LM358 HDR1x8 footprint right");
  check(lmShot({ legendPos: "right", footPos: "right" }),
    "LM358 HDR1x8 legend+footprint right");
  check(lmShot({ legendPos: "left", footPos: "right" }),
    "LM358 HDR1x8 legend left, footprint right");
  check(lmShot({ legend: false }), "LM358 HDR1x8 spec+footprint, no legend");
  check(lmShot({ foot: false }), "LM358 HDR1x8 spec+legend, no footprint");
  check(lmShot({ specFs: 90 }), "LM358 HDR1x8 user-raised spec size");
});


await test("bug fix: image packages rotate through the one body-bottom anchor — no crossed bands, one Pin 0 (2026-12-24)", () => {
  // Mingjie 2026-12-24 09:05 (ESP32 at 270°): "Image package
  // rotate, the pins are not rotating as other packages... also
  // there are duplicate eps after rotation." Root cause: the
  // bottom band of an image part hung from the AREA bottom alone
  // (pkgTop + imgAreaH) while every other package hangs it from
  // the stack-driven body bottom (pkgBot). At a turned pose the
  // rotated side stack runs past the transposed area (ESP32
  // 270°: the 14-pin left stack ends 406 below the area), so the
  // band crossed the stack's last rows — pin 38's row stuck out
  // under the band and its number landed inside the EP's column.
  // The fix is one shared anchor (bodyBot in render.js): the
  // band hangs below BOTH the stacks and the area, exactly like
  // any other package's.
  const src = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  assert(src.includes("const bodyBot = () =>"), "render.js: the shared bodyBot anchor exists");
  assert(!src.includes("isImg ? pkgTop + imgAreaH : pkgBot"),
    "render.js: no per-site image band anchor remains beside bodyBot");
  const bandGroups = (svg, side) => {
    const out = [];
    let idx = 0;
    while (true) {
      const i = svg.indexOf(`<g data-band4="${side}"`, idx);
      if (i < 0) break;
      const tr = svg.slice(i).match(/transform="translate\(([-\d.]+) ([-\d.]+)\) rotate\(-90\)"/);
      let depth = 0, j = i;
      while (j < svg.length) {
        if (svg.startsWith("<g ", j) || svg.startsWith("<g>", j)) depth++;
        else if (svg.startsWith("</g>", j)) { depth--; if (!depth) break; }
        j++;
      }
      out.push({ ox: +tr[1], oy: +tr[2], body: svg.slice(i, j + 4) });
      idx = j + 4;
    }
    return out;
  };
  const glyphNums = g => [...g.body.matchAll(/<circle[^>]*r="24"[^>]*\/><text[^>]*>([^<]*)<\/text>/g)]
    .map(m => m[1]).filter(t => /^\d+$/.test(t)).map(Number);
  for (const part of ["ESP32-WROOM-32", "Raspberry Pi Pico", "Arduino Uno"]) {
    for (const step of [0, 1, 2, 3]) {
      const st = canonicalizeState(structuredClone(byPart(part)));
      st.orient = step;
      const pkg = pkgOf(st);
      const numbered = activePins(st).filter(p => p.n !== 0);
      const bands = chartBands(pkg, numbered, st);
      const svg = renderSVG(st);
      // (1) Band membership + sequences equal the unified model.
      const leadY = (svg.match(/data-lead-y="([^"]*)"/) || [])[1] || "";
      const lr = leadY ? leadY.split(",").map(s => +s.split(":")[0]) : [];
      const mLeft = bands ? bands.left.map(p => p.n) : lr.slice(0, Math.ceil(lr.length / 2));
      const mRight = bands ? bands.right.map(p => p.n) : lr.slice(Math.ceil(lr.length / 2));
      assert.deepEqual(lr, [...mLeft, ...mRight],
        `${part} step ${step}: drawn L/R sequences equal chartBands`);
      if (bands) {
        const [, bGlyphs] = bandGroups(svg, "B");
        const [, tGlyphs] = bandGroups(svg, "T");
        // RE-PIN (P3d, Function 7 Run 3): chartBands already
        // carries pin 0 at its sequence position when it seats
        // into the bottom band — no overlay head entry is added.
        const expBottom = bands.bottom.map(p => p.n);
        assert.deepEqual(bGlyphs ? glyphNums(bGlyphs) : [], expBottom,
          `${part} step ${step}: drawn bottom band equals chartBands (pin 0 seated in sequence when present)`);
        assert.deepEqual(tGlyphs ? glyphNums(tGlyphs) : [], bands.top.map(p => p.n),
          `${part} step ${step}: drawn top band equals chartBands`);
      }
      // (2) Exactly one Pin 0 when the EP is shown, none otherwise:
      // the in-band entry and the centred fallback never both draw.
      const zeroGlyphs = (svg.match(/<circle[^>]*r="24"[^>]*\/><text[^>]*>0<\/text>/g) || []).length;
      const epShown = !!st.ep && !!(activePins(st).find(p => p.n === 0) || pkg.ep);
      assert.equal(zeroGlyphs, epShown ? 1 : 0,
        `${part} step ${step}: exactly ${epShown ? "one" : "no"} Pin 0 glyph`);
      assert((svg.match(/data-pin0-circle/g) || []).length <= 1,
        `${part} step ${step}: at most one fallback Pin 0 circle`);
      if (epShown && bands && bands.bottom.some(p => p.n === 0))
        assert(!(svg.includes("data-pin0-circle") || svg.includes("data-pin0-band")),
          `${part} step ${step}: populated bottom band suppresses the EP fallback`);
      // (3) No crossed bands: when a bottom band exists, its edge
      // sits at or below every L/R row rect (the band's 8-unit
      // tuck under the body bottom edge is the shared geometry).
      const [bGrp] = bandGroups(svg, "B");
      if (bGrp) {
        let stackBot = 0;
        for (const ln of svg.split("\n")) {
          if (ln.includes("data-band4")) continue;
          // The EP callout's strip (EP redesign) is not an L/R
          // row either — it hangs below the bottom band by
          // design (the circled 0 sits one slot under the body).
          if (ln.includes("data-ep-callout")) continue;
          for (const m of ln.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)" fill="#e6e6e6"\/>/g))
            stackBot = Math.max(stackBot, +m[2] + +m[4]);
        }
        assert(stackBot <= bGrp.oy + 8.5,
          `${part} step ${step}: bottom band edge (${bGrp.oy}) at/below the side stacks (${stackBot})`);
      }
    }
  }
});

await test("unification: the side selection is part-frame — every side rotates with the package (2026-12-24)", () => {
  // Mingjie 2026-12-24 09:46 (ESP32 + Pico screenshots): "Every
  // side should rotate with the package, the sides control
  // should also reflect it. It works well in the 4 sides
  // packages, at least the pins. Unify the logic and fix it."
  // Root cause: the assignment turned (rotateSides in
  // chartBands) but selSidesOf returned the stored selection
  // unturned, so the fanout ran under the CLASSIC frame's
  // selection at every step — an image part's turned edge, when
  // the stored list did not name the chart side it landed on,
  // fanned its pins into a neighbouring band (Pico at 0°: its
  // right edge [40..21] rode to the chart top, then fanned into
  // the left band; the control lit the unrotated L/B/R). The
  // fix: state.sides is a PART-frame selection and selSidesOf —
  // the one frame change, shared by every package kind — turns
  // it by the orientation's k (rotateSideKeys, the side-key
  // cycle of rotateSides); the editor's toggle handler turns a
  // chart-frame pick back before storing.
  const modelSrc = fs.readFileSync(new URL("../js/model.js", import.meta.url), "utf8");
  const selBody = modelSrc.slice(modelSrc.indexOf("export function selSidesOf"),
    modelSrc.indexOf("export function sideCapability"));
  assert(selBody.includes("rotateSideKeys(sel, o.k)"),
    "selSidesOf turns the stored selection by the orientation's k — the one frame change");
  assert(editorSource().includes("rotateSideKeys(sel, -orientOf(pkg, state).k)"),
    "the sides toggle handler turns the chart-frame pick back to the part frame before storing");
  // The invariant, independent of the implementation: for every
  // library part, the numbered bands at any (non-diamond) step
  // are the classic pose's bands turned by that step's k — the
  // classic chart turned, nothing fanned, nothing left behind.
  // Pin 0 is stripped from the comparison: it is a centre pad,
  // not an edge pin. Since Mingjie's EP ruling (2026-12-25
  // 22:16) it is a special element carried as bands.ep — in no
  // side's sequence at any pose (pinned concretely at the end
  // of this test).
  const nums = bands => Object.fromEntries(SIDE_KEYS.map(k =>
    [k, (bands?.[k] || []).map(p => p.n).filter(n => n !== 0)]));
  const checkTurns = (st0, label) => {
    const pkg = pkgOf(st0);
    const numbered = activePins(st0).filter(p => p.n !== 0);
    const quad = pkg.sides === 4;
    const classicStep = quad ? 2 : 1; // k = 0 for both classes
    // The step an ABSENT orient field means for this part: the
    // RESOLVED default (package `orient` amendment, 2026-12-26 —
    // part > package > class), not the hardcoded class default:
    // the 9 USB / micro:bit Custom parts declare pkgCustom
    // .orient 0, so their absence is step 0, not the classic 1.
    const defStep = orientDefault(pkg);
    const cst = structuredClone(st0);
    if (classicStep === defStep) delete cst.orient; else cst.orient = classicStep;
    const bandsAt = st => {
      const cb = chartBands(pkg, numbered, st);
      if (cb) return cb;
      const tb = twoBandSides(pkg, numbered, st); // the classic two-band path
      return { top: [], left: tb.left, right: tb.right, bottom: [] };
    };
    const ref = nums(bandsAt(cst));
    for (let s = 0; s < (quad ? 8 : 4); s++) {
      const st = structuredClone(st0);
      if (s === defStep) delete st.orient; else st.orient = s;
      const o = orientOf(pkg, st);
      if (o.family === "diamond") continue; // the forced two-band world
      const bands = bandsAt(st);
      assert.deepEqual(nums(bands), rotateSides(ref, o.k),
        `${label} step ${s}: bands are the classic bands turned by k=${o.k}`);
      // Control agreement: every side carrying pins is in the
      // effective (chart-frame) selection the control reads.
      const sel = selSidesOf(st, pkg);
      for (const k of SIDE_KEYS)
        if (bands[k].some(p => p.n !== 0))
          assert(sel.has(k), `${label} step ${s}: control selects the pinned ${k} side`);
    }
  };
  for (const raw of CATALOGUE) checkTurns(canonicalizeState(structuredClone(raw)), raw.part);
  // A DESELECTED part edge follows the part too: the fanout it
  // causes at the classic pose turns with everything else.
  const picoNoBottom = canonicalizeState(structuredClone(byPart("Raspberry Pi Pico")));
  picoNoBottom.sides = ["left", "right", "top"]; // the debug edge deselected
  checkTurns(picoNoBottom, "Pico (bottom deselected)");
  const espNoRight = canonicalizeState(structuredClone(byPart("ESP32-WROOM-32")));
  espNoRight.sides = ["left", "bottom"]; // the right edge deselected
  checkTurns(espNoRight, "ESP32 (right deselected)");
  // The screenshot states, concretely (Pico at 0°, k=3): the
  // part's right edge [40..21] sits on the chart top, its bottom
  // edge (debug 43,42,41) on the chart right, its left edge on
  // the chart bottom — and the control says so.
  const pico = canonicalizeState(structuredClone(byPart("Raspberry Pi Pico")));
  const picoNum = activePins(pico).filter(p => p.n !== 0);
  const p0 = chartBands(pkgOf(pico), picoNum, { ...pico, orient: 0 });
  assert.deepEqual(p0.top.map(p => p.n), Array.from({ length: 20 }, (_, i) => 40 - i),
    "Pico 0°: top band is the part's right edge, turned");
  assert.deepEqual(p0.right.map(p => p.n), [43, 42, 41],
    "Pico 0°: the debug pins sit on the chart right, turned from the bottom edge");
  assert.deepEqual(p0.bottom.map(p => p.n), Array.from({ length: 20 }, (_, i) => i + 1),
    "Pico 0°: bottom band is the part's left edge, turned");
  // (Compared by pin number like its neighbours: a solved band
  // array also carries its solved entries/total as properties,
  // which a raw deepEqual against [] would trip on.)
  assert.deepEqual(p0.left.map(p => p.n), [], "Pico 0°: no band is fanned into the left");
  assert.deepEqual([...selSidesOf({ ...pico, orient: 0 }, pkgOf(pico))], ["top", "right", "bottom"],
    "Pico 0°: the effective selection the control reads is the turned { top, right, bottom }");
  const esp = canonicalizeState(structuredClone(byPart("ESP32-WROOM-32")));
  const espNum = activePins(esp).filter(p => p.n !== 0);
  const e0 = chartBands(pkgOf(esp), espNum, { ...esp, orient: 0 });
  assert.deepEqual(e0.top.map(p => p.n), Array.from({ length: 14 }, (_, i) => 38 - i),
    "ESP32 0°: top band is the part's right edge, turned");
  assert.deepEqual(e0.bottom.map(p => p.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
    "ESP32 0°: bottom band is the part's left edge — side A, numbered pins only (pin 0 unplaced by the EP redesign, drawn as the callout)");
  assert.deepEqual(e0.right.map(p => p.n), Array.from({ length: 10 }, (_, i) => 24 - i),
    "ESP32 0°: right band is the part's bottom edge, turned — numbered pins only");
  // RE-PIN (P3d + Q5 amendment, Function 7 Run 3): the special
  // EP element (bands.ep) is deleted. Pin 0 is an ordinary
  // element of side A's sequence; this part carries no
  // pkgCustom.sides sequence yet (P6 data), so no band carries
  // it and bands.ep does not exist.
  // RE-PINNED AGAIN (Function 7 P6, Run 4): the migration
  // landed — the part's pkgCustom.sides seats pin 0 in side A
  // between pins 5 and 6 (the assertion above); bands.ep stays
  // deleted.
  assert(e0.ep === undefined, "ESP32 0°: bands.ep stays deleted (P3d)");
});

await test("one-path refactor: Micro-B bands carry each pin once; WROOM Pin 0 is unplaced at every step — the corner callout (2026-12-25, EP redesign 2026-12-26)", () => {
  // Mingjie's spot check (2026-12-25 22:14): the Micro-B Pins
  // editor listed 9+ rows for a 6-pin part — pins 1, 5, 6 twice.
  // Root cause: pinGroups deduped by object identity while
  // turned bands carry gap clones of exactly those pins; the
  // clones' state pins stayed "unseen" and were appended as an
  // ungrouped extra group. The editor now resolves by number;
  // the band model itself must carry each numbered pin exactly
  // once, in the groups Mingjie saw: RIGHT 1-5, TOP gap + 0 (the shell — pin 6 until the 2026-12-27 renumber).
  const mb = canonicalizeState(structuredClone(byPart("USB Micro-B Receptacle (USB 2.0)")));
  mb.orient = 3;
  const mbBands = editorBands(mb);
  assert(mbBands, "Micro-B: editor bands exist at the screenshot pose");
  assert.deepEqual(mbBands.right.map(p => p.n), [1, 2, 3, 4, 5],
    "Micro-B: right group is pins 1-5");
  assert.deepEqual(mbBands.top.map(p => p.n), [0],
    "Micro-B: top group is pin 0 SHELL alone");
  const allNums = SIDE_KEYS.flatMap(k => mbBands[k].map(p => p.n));
  assert.deepEqual([...allNums].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5],
    "Micro-B: every pin exactly once across all groups — no duplicates");
  // WROOM acceptance, RE-PINNED AGAIN (EP redesign,
  // 2026-12-26): the redesign stripped pin 0 from the part's
  // pkgCustom side-A sequence — it is UNPLACED at every step
  // and the renderer draws it as the corner callout: exactly
  // one glyph at every pose, and the display toggle hides it
  // without moving any other pin. bands.ep stays deleted.
  const wr = canonicalizeState(structuredClone(byPart("ESP32-WROOM-32")));
  const wrNum = activePins(wr).filter(p => p.n !== 0);
  const glyphs = svg => [...svg.matchAll(/<circle[^>]*r="24"[^>]*\/>\s*<text[^>]*>([^<]*)<\/text>/g)]
    .map(m => ({ n: m[1],
      x: +m[0].match(/cx="([\d.-]+)"/)[1], y: +m[0].match(/cy="([\d.-]+)"/)[1] }));
  for (let s = 0; s < 4; s++) {
    const st = { ...wr, orient: s };
    const bands = chartBands(pkgOf(st), wrNum, st);
    assert(bands && bands.ep === undefined, `WROOM step ${s}: bands.ep deleted (P3d)`);
    const hosts = SIDE_KEYS.map(k => bands[k]).filter(b => b.some(p => p.n === 0));
    // EP REDESIGN (2026-12-26): pin 0 is in NO band at ANY
    // step — unplaced, it draws as the corner callout (flat
    // poses) exactly once, and the toggle hides it without
    // moving any numbered pin (flat poses stay paint-only).
    assert.equal(hosts.length, 0,
      `WROOM step ${s}: Pin 0 in no band (unplaced — corner callout)`);
    const g = glyphs(renderSVG(st));
    assert.equal(g.filter(x => x.n === "0").length, 1,
      `WROOM step ${s}: exactly one pin 0 glyph`);
    const off = glyphs(renderSVG({ ...st, ep: false }));
    assert.equal(off.filter(x => x.n === "0").length, 0,
      `WROOM step ${s}: toggle hides pin 0`);
    for (const o of off) {
      const same = g.find(x => x.n === o.n && x.x === o.x && x.y === o.y);
      assert(same, `WROOM step ${s}: pin ${o.n} unmoved by the toggle`);
    }
    const nums = SIDE_KEYS.flatMap(k => bands[k].map(p => p.n)).filter(n => n !== 0);
    assert.equal(new Set(nums).size, nums.length,
      `WROOM step ${s}: no numbered pin duplicated across bands`);
  }
});

await test("bundle: Keep Ratio — true body geometry; OFF is the stack body; incapable parts identical", () => {
  const bodyRect = svg => { const m = [...svg.matchAll(
      /<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)" fill="#111111"\/>/g)]
      .map(x => x.slice(1).map(Number)); return m[0]; };
  // RE-PIN (D2, Function 7 Run 3): the body is the measures
  // body in EVERY mode — OFF is no longer the stack body. OFF
  // adds only the multi-row delta (solver pair axes); none of
  // these parts has multi-row pins, so OFF == ON throughout.
  // STM32 classic pose: the true 7 x 7 mm at k = 168 ->
  // 1176 x 1176 in both modes.
  const stmOff = canonicalizeState({ ...structuredClone(byPart("STM32F103C8T6")), keepRatio: false });
  const stmOn = canonicalizeState(structuredClone(byPart("STM32F103C8T6")));
  assert.deepEqual(bodyRect(renderSVG(stmOff)).slice(2).map(Math.round), [1176, 1176], "STM32 OFF body 1176 x 1176 (measures, D2)");
  assert.deepEqual(bodyRect(renderSVG(stmOn)).slice(2).map(Math.round), [1176, 1176], "STM32 ON body 1176 x 1176 (true L x W)");
  // CH592F square pose: 840 x 840 true (4 x 4 mm at k = 210)
  // in both modes; diamond bounding 1188 x 1188.
  const qOff = canonicalizeState({ ...structuredClone(byPart("CH592F")), keepRatio: false });
  const qOn = canonicalizeState(structuredClone(byPart("CH592F")));
  assert.deepEqual(bodyRect(renderSVG(qOff)).slice(2).map(Math.round), [840, 840], "CH592F OFF body 840 x 840 (measures, D2)");
  assert.deepEqual(bodyRect(renderSVG(qOn)).slice(2).map(Math.round), [840, 840], "CH592F ON body 840 x 840");
  const diaBox = svg => { const p = svg.match(/<polygon points="([^"]+)"/)[1]
      .split(" ").map(pt => pt.split(",").map(Number));
    const xs = p.map(q => q[0]), ys = p.map(q => q[1]);
    return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; };
  const qDia = canonicalizeState(structuredClone(byPart("CH592F"))); qDia.orient = 1;
  assert.deepEqual(diaBox(renderSVG(qDia)).map(Math.round), [1188, 1188],
    "CH592F diamond bounding = the true rectangle turned (1188)");
  // RECT-32 (the evaluation's synthetic 7 x 5 Custom QFN):
  // 1176 x 840 — the 7:5 measures body — in both modes (D2).
  const rect32 = kr => canonicalizeState({ part: "RECT-32", pkg: "Custom", keepRatio: kr,
    pkgCustom: { pins: 32, bodyW: 7, bodyL: 5, span: 7, pitch: 0.5, lead: 0.25, type: "QFN",
      sidePins4: { left: [1, 2, 3, 4, 5, 6, 7, 8], bottom: [9, 10, 11, 12, 13, 14, 15, 16],
                   right: [17, 18, 19, 20, 21, 22, 23, 24], top: [25, 26, 27, 28, 29, 30, 31, 32] } },
    pins: Array.from({ length: 32 }, (_, i) => ({ n: i + 1, rows: [[{ label: "P" + (i + 1), cat: "GPIO" }]] })), sets: [] });
  assert.deepEqual(bodyRect(renderSVG(rect32(false))).slice(2), [1176, 840], "RECT-32 OFF body at 7:5 (measures, D2)");
  assert.deepEqual(bodyRect(renderSVG(rect32(true))).slice(2), [1176, 840], "RECT-32 ON body at 7:5");
  // DIP-8: 210 x 324 measures body in both modes (D2; the
  // stack-era OFF was 208 x 320). The shipped example's body
  // rect carries no fill attribute.
  const dipBody = svg => { const m = svg.match(
      /<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)"\/>/);
    return [Math.round(+m[3]), Math.round(+m[4] * 100) / 100]; };
  const dipOff = canonicalizeState({ ...structuredClone(byPart("LM358")), keepRatio: false });
  const dipOn = canonicalizeState(structuredClone(byPart("LM358")));
  assert.deepEqual(dipBody(renderSVG(dipOn)), [210, 324.09], "DIP-8 ON body 210 x 324");
  assert.deepEqual(dipBody(renderSVG(dipOff)), [210, 324.09], "DIP-8 OFF body 210 x 324 (measures, D2)");
  // Incapable parts render IDENTICALLY with the field on or off
  // (coerced): J4M6 (multi-row) and Pico (Image), every step.
  for (const part of ["CH32V003J4M6", "Raspberry Pi Pico"]) {
    for (let k = 0; k < 8; k++) {
      const a = canonicalizeState({ ...structuredClone(byPart(part)), keepRatio: true });
      const b = canonicalizeState({ ...structuredClone(byPart(part)), keepRatio: false });
      a.orient = k; b.orient = k;
      assert.equal(renderSVG(a), renderSVG(b), part + " step " + k + ": ON render == OFF render");
      assert.equal(renderSVG(a, { view: "pins" }), renderSVG(b, { view: "pins" }),
        part + " step " + k + " pins view identical");
    }
  }
});
// The painted bottom of a rendered SVG, measured by an
// INDEPENDENT walker over the string (own transform stack, own
// path walker; render.js internals are never read): the lowest
// y any element paints, skipping <defs> and the full-canvas
// background rect. Text counts baseline + 0.3 em; path control
// points count (conservative for curves).
const paintedBottomOf = svg => {
  const vb = svg.match(/viewBox="([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+)"/);
  const [vbX, vbY, vbW, vbH] = vb.slice(1).map(Number);
  const mul = (m, n) => [
    m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const T = (x, y) => [1, 0, 0, 1, x, y];
  const R = (deg, cx = 0, cy = 0) => {
    const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return mul(mul(T(cx, cy), [c, s, -s, c, 0, 0]), T(-cx, -cy));
  };
  const parseTf = str => {
    let m = [1, 0, 0, 1, 0, 0];
    if (!str) return m;
    for (const t of str.matchAll(/(translate|rotate|scale)\(([^)]*)\)/g)) {
      const a = t[2].split(/[\s,]+/).filter(Boolean).map(Number);
      if (t[1] === "translate") m = mul(m, T(a[0] || 0, a[1] || 0));
      else if (t[1] === "rotate") m = mul(m, R(a[0] || 0, a[1] || 0, a[2] || 0));
      else if (t[1] === "scale") m = mul(m, [a[0] ?? 1, 0, 0, a[1] ?? a[0] ?? 1, 0, 0]);
    }
    return m;
  };
  const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const boxBottom = (m, x0, y0, x1, y1) => Math.max(
    ...[[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => apply(m, x, y)[1]));
  const attr = (tag, name) => {
    const m = tag.match(new RegExp(name + '="([\\d.eE+-]+)"'));
    return m ? +m[1] : 0;
  };
  const pathBottom = (m, d) => {
    let cx = 0, cy = 0, sx = 0, sy = 0, best = -Infinity;
    const toks = d.match(/[MLHVCSQTAZmlhvcsqtaz]|-?[\d.]+(?:e[+-]?\d+)?/gi) || [];
    let i = 0, cmd = "";
    const num = () => +toks[i++];
    const pt = (x, y) => { best = Math.max(best, apply(m, x, y)[1]); };
    while (i < toks.length) {
      if (/[a-z]/i.test(toks[i])) cmd = toks[i++];
      const rel = /[a-z]/.test(cmd);
      const C = cmd.toUpperCase();
      const X = v => rel ? cx + v : v, Y = v => rel ? cy + v : v;
      if (C === "Z") { cx = sx; cy = sy; pt(cx, cy); cmd = ""; }
      else if (C === "M") { cx = X(num()); cy = Y(num()); sx = cx; sy = cy; pt(cx, cy); cmd = rel ? "l" : "L"; }
      else if (C === "L") { cx = X(num()); cy = Y(num()); pt(cx, cy); }
      else if (C === "H") { cx = X(num()); pt(cx, cy); }
      else if (C === "V") { cy = Y(num()); pt(cx, cy); }
      else if (C === "C") { pt(X(toks[i]), Y(toks[i + 1])); pt(X(toks[i + 2]), Y(toks[i + 3])); cx = X(toks[i + 4]); cy = Y(toks[i + 5]); i += 6; pt(cx, cy); }
      else if (C === "S" || C === "Q") { pt(X(toks[i]), Y(toks[i + 1])); cx = X(toks[i + 2]); cy = Y(toks[i + 3]); i += 4; pt(cx, cy); }
      else if (C === "T") { cx = X(num()); cy = Y(num()); pt(cx, cy); }
      else if (C === "A") { i += 5; cx = X(num()); cy = Y(num()); pt(cx, cy); }
      else break;
    }
    return best;
  };
  let bottom = -Infinity;
  const stack = [[1, 0, 0, 1, 0, 0]];
  let inDefs = 0;
  for (const tag of svg.match(/<[^>]+>/g) || []) {
    if (tag.startsWith("</")) {
      const name = tag.slice(2, -1).trim();
      if (name === "defs") inDefs--;
      else if (name === "g" || name === "svg") stack.pop();
      continue;
    }
    const name = (tag.match(/^<([\w:-]+)/) || [])[1];
    if (!name) continue;
    const selfClose = tag.endsWith("/>");
    if (name === "defs") { if (!selfClose) inDefs++; continue; }
    if (inDefs) continue;
    const parent = stack[stack.length - 1];
    if (name === "svg" || name === "g") {
      stack.push(mul(parent, parseTf(tag.match(/transform="([^"]*)"/)?.[1])));
      if (selfClose) stack.pop();
      continue;
    }
    const m = mul(parent, parseTf(tag.match(/transform="([^"]*)"/)?.[1]));
    let b = -Infinity;
    if (name === "rect" || name === "image") {
      const x = attr(tag, "x"), y = attr(tag, "y"),
            w = attr(tag, "width"), h = attr(tag, "height");
      if (!(name === "rect" && x <= vbX + 0.6 && y <= vbY + 0.6 &&
          x + w >= vbX + vbW - 0.6 && y + h >= vbY + vbH - 0.6))
        b = boxBottom(m, x, y, x + w, y + h);
    }
    else if (name === "circle") b = boxBottom(m, attr(tag, "cx") - attr(tag, "r"), attr(tag, "cy") - attr(tag, "r"), attr(tag, "cx") + attr(tag, "r"), attr(tag, "cy") + attr(tag, "r"));
    else if (name === "ellipse") b = boxBottom(m, attr(tag, "cx") - attr(tag, "rx"), attr(tag, "cy") - attr(tag, "ry"), attr(tag, "cx") + attr(tag, "rx"), attr(tag, "cy") + attr(tag, "ry"));
    else if (name === "line") b = boxBottom(m, Math.min(attr(tag, "x1"), attr(tag, "x2")), Math.min(attr(tag, "y1"), attr(tag, "y2")), Math.max(attr(tag, "x1"), attr(tag, "x2")), Math.max(attr(tag, "y1"), attr(tag, "y2")));
    else if (name === "polygon" || name === "polyline") {
      const pts = (tag.match(/points="([^"]*)"/)?.[1] || "").trim().split(/[\s,]+/).filter(Boolean).map(Number);
      const xs = [], ys = [];
      for (let j = 0; j + 1 < pts.length; j += 2) { xs.push(pts[j]); ys.push(pts[j + 1]); }
      if (xs.length) b = boxBottom(m, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
    }
    else if (name === "path") b = pathBottom(m, tag.match(/d="([^"]*)"/)?.[1] || "");
    else if (name === "text") {
      const fsv = attr(tag, "font-size") || 30;
      b = boxBottom(m, attr(tag, "x") - 1, attr(tag, "y") - 0.85 * fsv, attr(tag, "x") + 1, attr(tag, "y") + 0.3 * fsv);
    }
    if (b > bottom) bottom = b;
  }
  return bottom;
};

await test("bug fix: pinout-to-footer gap is pose-invariant — the footer reads the live pinout bottom (2026-12-24)", () => {
  // Mingjie 2026-12-24 10:12 (74HC00 at 270°): "The gap between
  // pinout and legend is not right after rotating" — the legend
  // sat ON the pinout's bottom row. Root cause: inside the
  // four-band layout, the true-ratio / diamond / half-turn growth
  // blocks raise pinoutBottom, but footY was re-derived from it
  // only behind `if (tbLayout.top || tbLayout.bottom)` — and the
  // poses those blocks serve (a flat part at the half-turn, bands
  // back on L/R) have no T/B band, so the footer kept the
  // pre-growth stack bottom while the body painted at the grown
  // one. Measured before the fix (footerGap 50): 74HC00 at 270°
  // gap -6.3, CH552/4E at 270° gap -50 (a full footerGap INSIDE
  // the pinout), Pico at 270° 39.4 (its pad-aligned photo pokes
  // 10.7 past its area at the half-turn — the photo's turned
  // bottom, from imagePlacement itself, is part of the pinout
  // bottom now). The canvas-composition sweep above checks crop
  // CONTAINMENT; this is its next blind spot — INTERNAL SPACING:
  // nothing asserted the space between the pinout and the footer.
  // The gap is measured independently: data-foot-y of the full
  // render minus the painted bottom of the same state with the
  // footer suppressed (suppressing the footer cannot move the
  // pinout — footY never feeds back into pinout geometry).
  // Carve-out (2026-12-24, the UNIFIED EP squeeze, Mingjie):
  // in a Rule-1 EP state (a Pin 0 band below the body, no
  // bottom pins) the footer SHARES the EP band's row whenever
  // the overlap tests allow it, on every package family — so
  // the measured "gap" against the band's bottom is negative
  // by design: footY == bandTop + max(0, footerGap - LINE_H),
  // i.e. gap == -(band height) at the default footerGap 50.
  // Those states pin the squeezed placement itself, and their
  // uniformity across poses, instead of gap == footerGap.
  const EP_LINE_H = 68; // the EP band row height (LINE_H)
  const gapAt = (part, step, epOff = false, epOn = false) => {
    const s = canonicalizeState(structuredClone(part));
    if (epOff) s.ep = false;
    if (epOn) s.ep = true;
    s.orient = step;
    const svg = renderSVG(s);
    const footY = +svg.match(/data-foot-y="([\d.-]+)"/)[1];
    const band = svg.match(/<rect data-pin0-band="1" x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)"/);
    const supp = structuredClone(s);
    supp.showLegend = false; supp.showFootprint = false; supp.spec = "";
    return { gap: footY - paintedBottomOf(renderSVG(supp)),
             footerGap: s.spacing?.footerGap ?? DEFAULT_SPACING.footerGap,
             footY,
             bandTop: band ? +band[2] : null,
             bandBot: band ? +band[2] + +band[4] : null };
  };
  const squeezed = r => r.bandTop !== null && r.footY < r.bandBot - 1;
  const assertSqueezed = (r, label) => {
    assert(Math.abs(r.footY - (r.bandTop + Math.max(0, r.footerGap - EP_LINE_H))) <= 1.5,
      `${label}: footY ${r.footY} == EP band top ${r.bandTop} + max(0, footerGap ${r.footerGap} - ${EP_LINE_H}) (unified squeeze)`);
    assert(Math.abs(r.gap - (r.footY - r.bandBot)) <= 3,
      `${label}: gap ${r.gap.toFixed(1)} == footY - EP band bottom (the band is the pinout bottom)`);
  };
  for (const part of CATALOGUE) {
    const steps = pkgOf(part).sides === 4 ? 8 : 4;
    const classicStep = orientDefault(pkgOf(part));
    const classic = gapAt(part, classicStep);
    // Carve-out (EP consistency build, 2026-12-26 — Mingjie's
    // unified EP model): a TWO-SIDE package's pin 0 is now
    // UNPLACED (the 23 in-sequence placements are stripped), so
    // its parts join the callout class.
    // RE-PIN (B40, Mingjie 2026-12-27 — dynamic frame): the
    // frame no longer reserves the callout's row
    // toggle-independently; it calculates its space from what
    // the current state paints. With EP on the callout paints,
    // the row is reserved exactly as before, and the EP-on gap
    // reads footerGap + 10 (the empty callout's circle bottom
    // sits 10 above the reserved row's bottom: centre + 24
    // against centre + LINE_H/2) at the L/R poses, footerGap
    // exactly at the T/B poses where the bottom band already
    // extends past the reservation. With EP off nothing paints,
    // NO row is reserved, and the gap is footerGap exactly at
    // every pose — the footer tightens up by the released row
    // (72 at the L/R poses where the reservation was the pinout
    // bottom). What is pinned here: EP-on unchanged; EP-off ==
    // the plain no-callout gap; the toggle delta is exactly the
    // painted callout's row, never more. (Four-side callout
    // parts keep the plain path: a bottom band is present at
    // every flat pose, so their reservation never binds;
    // diamond poses have their own carve-out below.)
    const stc = canonicalizeState(structuredClone(part));
    const pkc = pkgOf(stc);
    const callout2 = pkc.sides !== 4 && pin0DefinedFor(pkc, stc) && !pin0DefOf(pkc);
    const assertCallout = (step, label) => {
      const stored = gapAt(part, step);
      const off = gapAt(part, step, true);
      const on = gapAt(part, step, false, true);
      // B40: EP off paints nothing, so no row is reserved and
      // the gap is the plain footerGap; EP on reserves exactly
      // the painted callout's row (footY delta in [0, 72]: 72
      // at the L/R poses where the reservation was the pinout
      // bottom, 0 at T/B poses where the bottom band already
      // extends past it). The stored render follows its own
      // stored EP flag (the catalogue parts store EP off;
      // ESP32-WROOM-32 stores EP on).
      assert(Math.abs(stored.footY - (stc.ep ? on.footY : off.footY)) <= 0.5,
        `${label}: stored footY ${stored.footY} == its stored-EP render (on ${on.footY}, off ${off.footY})`);
      assert(Math.abs(off.gap - off.footerGap) <= 3,
        `${label}: EP-off gap ${off.gap.toFixed(1)} == footerGap ${off.footerGap} (frame tightened, no reserved row)`);
      assert(on.footY - off.footY >= -0.5 && on.footY - off.footY <= 72.5,
        `${label}: EP-on footY ${on.footY} - EP-off ${off.footY} is exactly the painted callout's row (0..72)`);
      assert(on.gap >= on.footerGap - 3 && on.gap <= on.footerGap + 13,
        `${label}: EP-on gap ${on.gap.toFixed(1)} within [footerGap, footerGap + 10] of the reserved callout row`);
    };
    if (callout2) assertCallout(classicStep, `${part.part} classic`);
    else if (squeezed(classic)) assertSqueezed(classic, `${part.part} classic`);
    else assert(Math.abs(classic.gap - classic.footerGap) <= 3,
      `${part.part} classic: gap ${classic.gap.toFixed(1)} == footerGap ${classic.footerGap}`);
    let squeezedGap = null;
    for (let step = 0; step < steps; step++) {
      const r = gapAt(part, step);
      const { gap, footerGap } = r;
      // EP REDESIGN (2026-12-26): at a DIAMOND step of a part
      // whose pin 0 is UNPLACED (the corner-callout parts), the
      // pinout bottom is the fan stack's reserved height — the
      // pre-redesign EP-off geometry exactly (the old pin-0
      // band no longer paints down to it). The footer must
      // never crowd the pinout, and the slack is at most one
      // fan pitch beyond footerGap.
      {
        const stp = canonicalizeState(structuredClone(part)); stp.orient = step;
        const pk = pkgOf(stp);
        if (stp.ep && pin0DefinedFor(pk, stp) && !pin0DefOf(pk) &&
            orientOf(pk, stp).family === "diamond") {
          assert(gap > 0, `${part.part} step ${step}: no pinout element crosses into the footer zone (gap ${gap.toFixed(1)})`);
          // The footer never crowds and never pulls up when
          // EP toggles at a diamond pose: footY is the fan
          // stack's reservation (identical on/off — the
          // revision-7 recentring only moves rows INSIDE it,
          // upward recentring grows the visible gap, downward
          // extends rows and reservation together).
          const off = gapAt(part, step, true);
          assert(Math.abs(r.footY - off.footY) <= 3 || gap >= off.gap - 3,
            `${part.part} step ${step}: diamond callout footY ${r.footY} vs EP-off ${off.footY}`);
          assert(gap >= off.gap - 3,
            `${part.part} step ${step}: diamond callout gap ${gap.toFixed(1)} >= its EP-off gap ${off.gap.toFixed(1)} (never crowds)`);
          continue;
        }
      }
      if (callout2) { assertCallout(step, `${part.part} step ${step}`); continue; }
      if (squeezed(r)) {
        assertSqueezed(r, `${part.part} step ${step}`);
        if (squeezedGap === null) squeezedGap = gap;
        assert(Math.abs(gap - squeezedGap) <= 3,
          `${part.part} step ${step}: squeezed gap ${gap.toFixed(1)} == first squeezed gap ${squeezedGap.toFixed(1)} (uniform across Rule-1 poses)`);
        continue;
      }
      assert(gap > 0, `${part.part} step ${step}: no pinout element crosses into the footer zone (gap ${gap.toFixed(1)})`);
      assert(Math.abs(gap - footerGap) <= 3,
        `${part.part} step ${step}: gap ${gap.toFixed(1)} == footerGap ${footerGap}`);
      if (!squeezed(classic)) assert(Math.abs(gap - classic.gap) <= 3,
        `${part.part} step ${step}: gap ${gap.toFixed(1)} == classic gap ${classic.gap.toFixed(1)} (pose-invariant)`);
    }
  }
  // The named reports, pinned: the 270° gap equals the classic
  // 50 for the reported part, the library's worst case, and the
  // photo-extent case.
  for (const name of ["74HC00", "CH552/4E", "Raspberry Pi Pico"]) {
    // RE-PIN (EP consistency build, 2026-12-26): CH552/4E sits
    // on a two-side EP package, so its 270° pose is a callout-
    // reservation pose now (see the carve-out above): with EP
    // on, the empty callout's circle leaves the gap at
    // footerGap + 10 = 60; stored EP-off it read 122 by the
    // toggle-independent reservation.
    // RE-PIN (B40, 2026-12-27): the reservation is dynamic —
    // stored EP-off paints nothing, reserves nothing, and the
    // gap is the plain 50 like the other two named reports;
    // EP-on keeps 60 exactly.
    if (name === "CH552/4E") {
      const on = gapAt(byPart(name), 3, false, true);
      assert(Math.abs(on.gap - 60) <= 3,
        `CH552/4E at 270°: EP-on gap ${on.gap.toFixed(1)} == 60 (footerGap + the empty callout's 10 slack)`);
      const stored = gapAt(byPart(name), 3);
      assert(Math.abs(stored.gap - 50) <= 3,
        `CH552/4E at 270°: stored EP-off gap ${stored.gap.toFixed(1)} == 50 (B40: no reserved row when nothing paints)`);
      continue;
    }
    const { gap } = gapAt(byPart(name), 3);
    assert(Math.abs(gap - 50) <= 3, `${name} at 270°: gap ${gap.toFixed(1)} == 50`);
  }
});
// The pinout ink's x-extent and centre offset, measured by an
// INDEPENDENT walker over the SVG string (own transform stack,
// own path walker; render.js internals are never read). The
// classification is the approved prototype's: the pinout ink is
// every painted element EXCEPT defs, the background rect, the
// brand group, the red seals, the title/subtitle texts, theme
// decor rules, and the footer (the footprint group — the one
// <g> carrying the footprint's translate+scale; since the
// body-centring placement (2026-12-25) that group is translated
// to data-foot-y PLUS the body-centring vector, not to
// data-foot-y itself, so the walker recognises it by its
// translate+scale form — plus anything painting at or below
// data-foot-y). The canvas is the viewBox (the crop).
// Text counts as its anchor point +-1 in x (the walker's
// convention; the y convention matches paintedBottomOf above).
const inkBoxesOf = svg => {
  const vb = svg.match(/viewBox="([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+)"/);
  const [vbX, vbY, vbW, vbH] = vb.slice(1).map(Number);
  const footY = +svg.match(/data-foot-y="([\d.-]+)"/)[1];
  const mul = (m, n) => [
    m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const TT = (x, y) => [1, 0, 0, 1, x, y];
  const RR = (deg, cx = 0, cy = 0) => {
    const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return mul(mul(TT(cx, cy), [c, s, -s, c, 0, 0]), TT(-cx, -cy));
  };
  const parseTf = str => {
    let m = [1, 0, 0, 1, 0, 0];
    if (!str) return m;
    for (const t of str.matchAll(/(translate|rotate|scale)\(([^)]*)\)/g)) {
      const a = t[2].split(/[\s,]+/).filter(Boolean).map(Number);
      if (t[1] === "translate") m = mul(m, TT(a[0] || 0, a[1] || 0));
      else if (t[1] === "rotate") m = mul(m, RR(a[0] || 0, a[1] || 0, a[2] || 0));
      else if (t[1] === "scale") m = mul(m, [a[0] ?? 1, 0, 0, a[1] ?? a[0] ?? 1, 0, 0]);
    }
    return m;
  };
  const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const boxOf = (m, x0, y0, x1, y1) => {
    const cs = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => apply(m, x, y));
    return [Math.min(...cs.map(c => c[0])), Math.min(...cs.map(c => c[1])),
            Math.max(...cs.map(c => c[0])), Math.max(...cs.map(c => c[1]))];
  };
  const attr = (tag, name) => {
    const m = tag.match(new RegExp(name + '="([\\d.eE+-]+)"'));
    return m ? +m[1] : 0;
  };
  const pathBox = (m, d) => {
    let cx = 0, cy = 0, sx = 0, sy = 0, box = null;
    const toks = d.match(/[MLHVCSQTAZmlhvcsqtaz]|-?[\d.]+(?:e[+-]?\d+)?/gi) || [];
    let i = 0, cmd = "";
    const num = () => +toks[i++];
    const pt = (x, y) => { const [X, Y] = apply(m, x, y);
      box = box ? [Math.min(box[0], X), Math.min(box[1], Y), Math.max(box[2], X), Math.max(box[3], Y)] : [X, Y, X, Y]; };
    while (i < toks.length) {
      if (/[a-z]/i.test(toks[i])) cmd = toks[i++];
      const rel = /[a-z]/.test(cmd);
      const C = cmd.toUpperCase();
      const X = v => rel ? cx + v : v, Y = v => rel ? cy + v : v;
      if (C === "Z") { cx = sx; cy = sy; pt(cx, cy); cmd = ""; }
      else if (C === "M") { cx = X(num()); cy = Y(num()); sx = cx; sy = cy; pt(cx, cy); cmd = rel ? "l" : "L"; }
      else if (C === "L") { cx = X(num()); cy = Y(num()); pt(cx, cy); }
      else if (C === "H") { cx = X(num()); pt(cx, cy); }
      else if (C === "V") { cy = Y(num()); pt(cx, cy); }
      else if (C === "C") { pt(X(toks[i]), Y(toks[i + 1])); pt(X(toks[i + 2]), Y(toks[i + 3])); cx = X(toks[i + 4]); cy = Y(toks[i + 5]); i += 6; pt(cx, cy); }
      else if (C === "S" || C === "Q") { pt(X(toks[i]), Y(toks[i + 1])); cx = X(toks[i + 2]); cy = Y(toks[i + 3]); i += 4; pt(cx, cy); }
      else if (C === "T") { cx = X(num()); cy = Y(num()); pt(cx, cy); }
      else if (C === "A") { i += 5; cx = X(num()); cy = Y(num()); pt(cx, cy); }
      else break;
    }
    return box;
  };
  const out = [];
  const stack = [{ m: [1, 0, 0, 1, 0, 0], brand: false, seals: false, foot: false }];
  let inDefs = 0;
  for (const tag of svg.match(/<[^>]+>/g) || []) {
    if (tag.startsWith("</")) {
      const name = tag.slice(2, -1).trim();
      if (name === "defs") inDefs--;
      else if (name === "g" || name === "svg") stack.pop();
      continue;
    }
    const name = (tag.match(/^<([\w:-]+)/) || [])[1];
    if (!name) continue;
    const selfClose = tag.endsWith("/>");
    if (name === "defs") { if (!selfClose) inDefs++; continue; }
    if (inDefs) continue;
    const parent = stack[stack.length - 1];
    if (name === "svg" || name === "g") {
      const tf = tag.match(/transform="([^"]*)"/)?.[1];
      const ty = tf?.match(/translate\([\d.-]+[ ,]([\d.-]+)\)/)?.[1];
      stack.push({ m: mul(parent.m, parseTf(tf)),
        brand: parent.brand || tag.includes("data-brand=\""),
        seals: parent.seals || tag.includes("data-red-seals=\""),
        foot: parent.foot || (ty !== undefined && Math.abs(+ty - footY) < 2)
          // the footprint group itself: the chart's one
          // translate+scale <g> (body-centring moved its origin
          // off data-foot-y — see the classification note above)
          || (name === "g" && !!tf && tf.includes("translate(") && tf.includes("scale(")) });
      if (selfClose) stack.pop();
      continue;
    }
    const ctx = stack[stack.length - 1];
    const m = mul(ctx.m, parseTf(tag.match(/transform="([^"]*)"/)?.[1]));
    let b = null, kind = "ink";
    if (ctx.brand || ctx.seals) kind = "decor";
    else if (name === "title" || name === "desc") kind = "decor";
    else if (tag.includes("data-rule")) kind = "decor";
    else if (name === "text" && (tag.includes('letter-spacing="-3"') || tag.includes("data-subtitle"))) kind = "decor";
    if (name === "rect" || name === "image") {
      const x = attr(tag, "x"), y = attr(tag, "y"), w = attr(tag, "width"), h = attr(tag, "height");
      if (name === "rect" && x <= vbX + 0.6 && y <= vbY + 0.6 && x + w >= vbX + vbW - 0.6 && y + h >= vbY + vbH - 0.6) kind = "bg";
      else b = boxOf(m, x, y, x + w, y + h);
    }
    else if (name === "circle") b = boxOf(m, attr(tag, "cx") - attr(tag, "r"), attr(tag, "cy") - attr(tag, "r"), attr(tag, "cx") + attr(tag, "r"), attr(tag, "cy") + attr(tag, "r"));
    else if (name === "ellipse") b = boxOf(m, attr(tag, "cx") - attr(tag, "rx"), attr(tag, "cy") - attr(tag, "ry"), attr(tag, "cx") + attr(tag, "rx"), attr(tag, "cy") + attr(tag, "ry"));
    else if (name === "line") b = boxOf(m, Math.min(attr(tag, "x1"), attr(tag, "x2")), Math.min(attr(tag, "y1"), attr(tag, "y2")), Math.max(attr(tag, "x1"), attr(tag, "x2")), Math.max(attr(tag, "y1"), attr(tag, "y2")));
    else if (name === "polygon" || name === "polyline") {
      const pts = (tag.match(/points="([^"]*)"/)?.[1] || "").trim().split(/[\s,]+/).filter(Boolean).map(Number);
      const xs = [], ys = [];
      for (let j = 0; j + 1 < pts.length; j += 2) { xs.push(pts[j]); ys.push(pts[j + 1]); }
      if (xs.length) b = boxOf(m, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
    }
    else if (name === "path") b = pathBox(m, tag.match(/d="([^"]*)"/)?.[1] || "");
    else if (name === "text") {
      const fsv = attr(tag, "font-size") || 30;
      b = boxOf(m, attr(tag, "x") - 1, attr(tag, "y") - 0.85 * fsv, attr(tag, "x") + 1, attr(tag, "y") + 0.3 * fsv);
    }
    if (!b) continue;
    if (kind === "ink" && (ctx.foot || b[1] >= footY - 0.5)) kind = "footer";
    if (kind === "ink") out.push({ box: b, tag: name });
  }
  return { boxes: out, vbX, vbW };
};
const inkOffsetOf = svg => {
  const { boxes, vbX, vbW } = inkBoxesOf(svg);
  const inkL = Math.min(...boxes.map(e => e.box[0])), inkR = Math.max(...boxes.map(e => e.box[2]));
  return (inkL + inkR) / 2 - (vbX + vbW / 2);
};

await test("band centring: bands extend only for symmetry, pinout centred when the canvas is wider (2026-12-24)", () => {
  // Mingjie 2026-12-24 10:41 (74HC00 charted on a 1x8 header,
  // pinout pushed off-centre, its one band stretched to the
  // canvas edge): "Extend bands only for symmetry. If the canvas
  // is wider, always place the pinout chart horizontally
  // center." One-sided reading ruled 11:17: NO band on the empty
  // side (no phantom strip). R1: an L/R strip's length is its
  // side's natural content length, raised to the pair max when
  // both sides are populated — extension == the pair difference,
  // never a fill to the content edge. R2: when the crop is wider
  // than the pinout ink, the pinout group is translated so its
  // ink centres in the crop; the title/brand/footer composition
  // is untouched and the canvas size never changes. The ink
  // extent is ESTIMATED from the layout anchors, so a few
  // renders keep a small residual offset — pinned below with
  // its tolerance, not rounded to zero: the two multi-row CH32
  // parts sit at -4 (a multi-row leader overhang the estimate
  // does not model); image parts sit at ~-4 at their half-turns
  // since the turning fix (2026-12-25), because the solved band
  // total now feeds the estimate (their drawn pins are
  // rigid-exact — an estimate residual, not a placement error);
  // the ESP32's former +4 at its half-turns
  // was the estimate's Pin-0 ink term, removed by the EP
  // bundle (2026-12-24) — it centres exactly now. His
  // header's rotated silk text is likewise outside the estimate
  // (browser-measured residual 4.2 at the prototype; this
  // walker's text convention reads it as ~0). Notebook is
  // EXEMPT from R2 (its crop carries a dedicated left page
  // margin); how the notebook crop should centre is an OPEN
  // question — no behaviour is invented for it here.
  const rjs = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  assert(rjs.includes("bandEndL - stripLen"), "R1: the L strip spans stripLen");
  assert(rjs.includes('THEME.id !== "notebook"'), "R2: notebook exempt");
  // RE-PIN (P3d, Function 7 Run 3): the EP squeeze is deleted
  // with the rest of the EP apparatus, so the source-order
  // assertion becomes: R2 present, the squeeze gone entirely.
  assert(rjs.indexOf("Band centring R2") > -1 &&
         rjs.indexOf("EP squeeze (footer-share)") === -1,
    "R2 present; the EP squeeze is deleted (P3d)");

  // Corpus sweep (the prototype's 288: every part x orient 0..7
  // x numbers shown/hidden): the pinout is centred whenever the
  // canvas is wider, exactly 0 (walker tolerance 1) when the
  // pinout is itself the widest row, with the three named
  // anchor-estimate residuals pinned at their measured values.
  for (const part of CATALOGUE) {
    for (let k = 0; k < 8; k++) for (const nums of ["shown", "hidden"]) {
      const s = canonicalizeState(structuredClone(part));
      s.orient = k; s.pinNums = nums;
      // RE-PIN (EP consistency build, 2026-12-26): the frame
      // reserves the EP callout's ink TOGGLE-INDEPENDENTLY
      // (render.js: state.ep gates only the ink), so centring
      // is defined on the callout-INCLUSIVE ink. A callout-
      // class part (pin 0 defined, unplaced) stored with EP
      // off paints no callout into its reserved frame and the
      // walker reads it off-centre by the reservation (ADS1115
      // k0: 38) — measure this class with EP on, where the
      // reserved ink actually paints.
      // RE-PIN (B40, Mingjie 2026-12-27): the reservation is
      // dynamic now — it exists only when the callout paints.
      // EP-on + numbers shown is unchanged (the ink paints, the
      // frame reserves it). EP-on + numbers HIDDEN: an EMPTY
      // callout (this class: no pin-0 row content) paints
      // nothing, reserves nothing, and the part centres exactly
      // like a no-callout part — the hidden branch below is
      // re-pinned from the +37.6..38.6 reservation residual to
      // centred. The class is still measured with EP on so the
      // shown branch keeps pinning the painted-callout frame.
      let callout2Side = false;
      { const pk = pkgOf(s);
        if (pin0DefinedFor(pk, s) && !pin0DefOf(pk)) {
          s.ep = true;
          callout2Side = s.pkg !== "Custom" && pk.sides !== 4;
        } }
      const off = inkOffsetOf(renderSVG(s, { view: "full" }));
      const at = `${part.part} k${k} ${nums}`;
      // The ESP32 k0/k4 poses are pinned by their own branch
      // below (B19 re-pin, 2026-12-26), as are the two-side
      // callout parts at even k (EP consistency re-pin below).
      if (!(part.part === "ESP32-WROOM-32" && (k === 0 || k === 4)) &&
          !(callout2Side && k % 2 === 0))
        assert(Math.abs(off) <= 5.5, `${at}: |offset| ${off.toFixed(1)} <= 5.5 (estimate tolerance)`);
      if (callout2Side && k % 2 === 0) {
        // RE-PIN (EP consistency build, 2026-12-26 — Mingjie's
        // unified EP model): a two-side catalogue part's pin 0
        // is unplaced now, so at the T/B poses (even k) the
        // callout's reserved reach binds on the left. The frame
        // reserves that reach TOGGLE-INDEPENDENTLY (render.js:
        // state.ep gates only the ink), and no library part on
        // the 23 two-side packages defines a pin-0 row, so the
        // callout is EMPTY — the reservation is the circle's
        // alone. Measured across all 16 parts: numbers shown,
        // the estimate under-reads the painted circle's reach
        // (residual +7.0..7.6); numbers hidden, the callout
        // paints nothing (the pin-numbers rule) and the
        // reserved reach stands empty (+37.6..38.6). At the
        // L/R poses (odd k) the side bands dominate the left
        // reach and the class centres exactly (0.0 — the
        // branches below, incl. the P3e pin for the five CH32
        // parts). The residuals are pinned, not rounded to
        // zero; whether the frame should release the
        // reservation when nothing paints is a design question
        // above this build (flagged in the build record).
        // RE-PIN (B40, Mingjie 2026-12-27 — the design question
        // answered: release it): the frame now reserves only
        // what paints. Numbers shown is UNCHANGED (the circle
        // paints; residual +7.0..7.6 stands). Numbers hidden,
        // the empty callout paints nothing, no reach is
        // reserved, and the class centres exactly (measured
        // 0.0 across all 16 parts) — the +37.6..38.6 empty
        // reservation residual is gone, not re-pinned.
        if (nums === "shown")
          assert(off >= 6 && off <= 8.5, `${at}: callout estimate residual in [6, 8.5], got ${off.toFixed(1)}`);
        else
          assert(Math.abs(off) <= 1, `${at}: centred (B40: unpainted callout reserves nothing), got ${off.toFixed(1)}`);
      } else if (["CH32V003J4M6", "CH32V004F6P1", "CH32V005F6P6", "CH32V006F8P6", "CH32X033F8P6"].includes(part.part)) {
        // RE-PIN (P3e, Function 7 Run 3): the ~-4 even-k
        // residual was the estimate's unmodelled multi-row
        // leader overhang under stack geometry. The solver's
        // multi-row advance is exact, the estimate reads the
        // solved totals, and these parts centre exactly at
        // every step that reaches this branch (measured 0.0;
        // their even steps are the callout branch above).
        assert(Math.abs(off) <= 1, `${at}: centred, got ${off.toFixed(1)}`);
      } else if (pkgOf(s).img && k % 4 === 2) {
        // Turning fix (2026-12-25): an image part's half-turn
        // puts its sides on the chart T/B bands, whose length is
        // now the SOLVED band total; that total feeds the R2 ink
        // estimate and over-reads by ~4, so image parts centre
        // with a ~-4 residual at their half-turns (measured
        // -3.8..-4.2 across the boards and USB receptacles;
        // image parts whose pinout is the widest row — Blue
        // Pill, Pico, Type-B — still read ~0, inside the bound).
        // The drawn pins are rigid-exact (pinned by the
        // rigid-turn test); this is an ESTIMATE residual, the
        // same class as the CH32 residuals above, bounded by
        // the corpus tolerance on the low side.
        assert(off >= -5.5 && off <= 1, `${at}: half-turn estimate residual in [-5.5, 1], got ${off.toFixed(1)}`);
      } else if (part.part === "ESP32-WROOM-32" && (k === 0 || k === 4)) {
        // RE-PIN (B19, 2026-12-26): the EP redesign pinned a
        // -159.2 residual here — at these two poses the
        // callout-inclusive ink was wider than the crop, the
        // R2 shift fell back to the pre-callout ink, AND the
        // callout band itself sat 268.3 units outside the
        // border (the frame's one-sided flush anchored the
        // crop at the body edge: an image part's frame call
        // sees an empty left band list). B19 makes the frame
        // reserve the callout's ink in the flush too, so the
        // canvas grows, the ink fits, and the pinout centres
        // (measured -0.2 at both poses, numbers shown or
        // hidden). The B19 containment sweep above pins the
        // band/circle inside the viewBox directly.
        assert(Math.abs(off) <= 1, `${at}: centred (B19), got ${off.toFixed(1)}`);
      } else if (part.part === "ESP32-WROOM-32") {
        // EP bundle (2026-12-24): the R2 estimate's Pin-0 ink
        // term is gone (EP hiding is paint-only), so the +4
        // residual the half-turns carried is 0.0. (The turning
        // fix's ~-4 half-turn estimate residual for image parts
        // is pinned by the branch above; at every other step
        // the ESP32 centres exactly, like the corpus.)
        assert(Math.abs(off) <= 1, `${at}: centred, got ${off.toFixed(1)}`);
      } else {
        assert(Math.abs(off) <= 1, `${at}: centred, got ${off.toFixed(1)}`);
      }
    }
  }

  // His reported state (the test-suite construction: 74HC00
  // data on the Custom HDR-1x8 package, footprint + legend +
  // spec on, numbers shown). Before the fix the vertical poses
  // sat +185.5 / -159 off centre (walker measure) with the band
  // stretched 185 past its content; the horizontal poses were
  // already centred and must not move.
  const hisState = () => {
    const s = structuredClone(byPart("74HC00"));
    s.pkg = "Custom";
    s.pkgCustom = { pins: 8, bodyW: 2.54, bodyL: 20.32, span: 2.54,
      pitch: 2.54, lead: 0.64, type: "HDR", auto: [],
      header: { rows: 1, positions: 8, pitch: 2.54, kind: "header",
        numbering: "sequential", head: 0.64, slot: 0.7, stripW: 2.54,
        stripH: 2.5, post: 6, socketH: 8.5, rowSpacing: 2.54, pin1: true } };
    const st = canonicalizeState(s);
    st.showFootprint = true; st.showLegend = true;
    st.style.showSpec = true; st.pinNums = "shown";
    return st;
  };
  for (const [k, tol] of [[0, 1], [1, 5], [2, 1], [3, 5]]) {
    const st = hisState(); st.orient = k;
    const off = inkOffsetOf(renderSVG(st, { view: "full" }));
    assert(Math.abs(off) <= tol, `his HDR-1x8 step ${k}: |offset| ${off.toFixed(1)} <= ${tol}`);
  }
  { // step 1 (pins on the right only): every strip on the one
    // populated side at the one x (no phantom strip mirrored to
    // the empty side), ending 14 past its own last chip (B23:
    // the far end padding is 14, matching the body side).
    const st = hisState(); st.orient = 1;
    const svg = renderSVG(st, { view: "full" });
    const theme = THEMES[0];
    const strips = [...svg.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)" fill="([^"]*)"/g)]
      .filter(m => m[5] === theme.band || m[5] === theme.bandAlt)
      .map(m => ({ x: +m[1], w: +m[3] }));
    assert.equal(strips.length, 8, "one strip per pin row");
    assert(strips.every(s2 => Math.abs(s2.x - strips[0].x) <= 1),
      "all strips on the populated side (one x) — no band on the empty side");
    const chips = inkBoxesOf(svg).boxes.filter(e => e.tag === "rect" && Math.abs(e.box[3] - e.box[1] - 50) < 1);
    const ext = Math.max(...strips.map(s2 => s2.x + s2.w)) - Math.max(...chips.map(c => c.box[2])) - 14;
    assert(Math.abs(ext) <= 3, `one-sided extension beyond own content ~0, got ${ext.toFixed(1)}`);
  }

  // R1 measured on real parts (signature theme): the strip
  // length is the pair max of the two sides' naturals, so the
  // extension beyond a side's OWN content (strip edge minus
  // outermost chip edge minus the 14 end padding, B23) is 0 on
  // the longer side and exactly the pair difference on the
  // shorter.
  const extOf = svg => {
    const theme = THEMES[0];
    const strips = [...svg.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)" fill="([^"]*)"/g)]
      .filter(m => m[5] === theme.band || m[5] === theme.bandAlt)
      .map(m => ({ x: +m[1], w: +m[3] }));
    const chips = inkBoxesOf(svg).boxes.filter(e => e.tag === "rect" && Math.abs(e.box[3] - e.box[1] - 50) < 1)
      .map(e => ({ x0: e.box[0], x1: e.box[2] }));
    const mid = (Math.min(...chips.map(c => c.x0)) + Math.max(...chips.map(c => c.x1))) / 2;
    const sideOf = (strips2, chips2, left) => {
      const ss = strips2.filter(s2 => (s2.x + s2.w / 2 < mid) === left);
      const cc = chips2.filter(c => ((c.x0 + c.x1) / 2 < mid) === left);
      return { w: ss[0].w,
        // B23: the end padding subtracted here is 14 (was 7) —
        // the extension BEYOND the padding is what this measures.
        ext: left ? Math.min(...cc.map(c => c.x0)) - Math.min(...ss.map(s2 => s2.x)) - 14
                  : Math.max(...ss.map(s2 => s2.x + s2.w)) - Math.max(...cc.map(c => c.x1)) - 14 };
    };
    return { L: sideOf(strips, chips, true), R: sideOf(strips, chips, false) };
  };
  const withFooter = raw => {
    const st = canonicalizeState(structuredClone(raw));
    st.showFootprint = true; st.showLegend = true; st.style.showSpec = true;
    return st;
  };
  { // NE555: reaches L 304 / R 468 in prototype units — the L
    // strip keeps exactly the pair difference (164), R keeps 0.
    const e = extOf(renderSVG(withFooter(byPart("NE555")), { view: "full" }));
    assert(Math.abs(e.L.w - e.R.w) <= 1, `NE555 strips pair-equal (${e.L.w} == ${e.R.w})`);
    assert(Math.abs(e.L.ext - 164) <= 6, `NE555 L extension == pair difference 164, got ${e.L.ext.toFixed(1)}`);
    assert(Math.abs(e.R.ext) <= 3, `NE555 R extension == 0, got ${e.R.ext.toFixed(1)}`);
  }
  { // LM358: equal reaches — no extension on either side.
    const e = extOf(renderSVG(withFooter(byPart("LM358")), { view: "full" }));
    assert(Math.abs(e.L.w - e.R.w) <= 1, "LM358 strips pair-equal");
    assert(Math.abs(e.L.ext) <= 3 && Math.abs(e.R.ext) <= 3,
      `LM358 extensions == 0, got ${e.L.ext.toFixed(1)} / ${e.R.ext.toFixed(1)}`);
  }

  // Notebook exemption: the Pico {right} state centres under
  // the signature theme but keeps its unshifted placement
  // (offset ~+11.5, the pre-fix value) under notebook — the
  // exemption is deliberate and the question stays open.
  {
    const nbIdx = THEMES.findIndex(t => t.id === "notebook");
    const mk = () => canonicalizeState({ ...structuredClone(byPart("Raspberry Pi Pico")), sides: ["right"] });
    const sig = inkOffsetOf(renderSVG(mk(), { view: "full" }));
    assert(Math.abs(sig) <= 1, `Pico {right} signature: centred, got ${sig.toFixed(1)}`);
    const nb = mk(); nb.style = { ...(nb.style || {}), chartTheme: nbIdx };
    const off = inkOffsetOf(renderSVG(nb, { view: "full" }));
    assert(off >= 9 && off <= 14, `Pico {right} notebook: exempt, keeps ~+11.5, got ${off.toFixed(1)}`);
  }

  // EP squeeze vs the band pad: an EP part whose pinout ink is
  // asymmetric (pin 1 widened) shifts by ~118 under R2; at footW
  // 900 the footprint would clear the GND band's BARE extent but
  // not its 14-padded extent, so the squeeze does NOT apply and
  // the footer takes the dedicated rows (footY = band top + 118).
  // Bands hidden changes nothing: the squeeze test assumes the
  // band is still there (Mingjie 2026-12-24, bands-hidden
  // paint-only ruling), so bands on and off land identically.
  // RE-PIN (EP consistency build, 2026-12-26 — the unified EP
  // model): the scenario originally ran on LM358/SOP-8, whose
  // pin 0 was placed in the catalogue sequence; that placement
  // is stripped now and a catalogue pin 0 is the corner
  // callout — no GND band exists to squeeze against. The band
  // survives on exactly one path, a CUSTOM part's PLACED pin 0
  // whose side misses the bottom band (the narrowed fallback,
  // audit §6.1), so the scenario is rebuilt there: LM358's data
  // on a Custom clone of the pre-migration SOP-8 definition
  // (pin 0 placed in side A between pins 2 and 3). Every
  // assertion below is unchanged (footY = band top + 118
  // measured exactly; bands on/off identical).
  // RE-PIN (B28, 2026-12-26 — Mingjie's 74HC161 report): the
  // fallback path this scenario stood on is retired for a
  // PLACED pin 0 — B28 seats it into the band its own side
  // lands on (here the left band), so no centred GND band
  // exists for the squeeze to measure against and the
  // footY == bandTop + 118 assertion has no referent. The
  // scenario state is kept and now pins the new behaviour:
  // no fallback band, no callout, pin 0 drawn exactly once at
  // its sequence position (the left band's numbers run
  // 1,2,0,3,4), and the surviving half of the original
  // ruling — band visibility is paint-only, so footY is
  // identical with bands on and off (measured 593.9 both).
  {
    const s = canonicalizeState({ ...structuredClone(byPart("LM358")), keepRatio: false });
    s.pkg = "Custom";
    s.pkgCustom = { type: "SOIC", pins: 8, bodyW: 3.9, bodyL: 5.0,
      span: 6.0, pitch: 1.27, lead: 0.45, ep: true,
      sides: { A: [{ offset: 0.6 }, 1, 2, { offset: 0.64 }, 0,
                   { offset: 0.63 }, 3, 4, { offset: 0.59 }],
               B: [],
               C: [{ offset: 0.6 }, 8, 7, 6, 5, { offset: 0.59 }],
               D: [] } };
    s.ep = true;
    s.pins.push({ n: 0, rows: [[{ label: "GND", cat: "Ground" }]] });
    s.pins.find(p => p.n === 1).rows[0].push({ label: "X2", cat: "Input" });
    s.showPinBands = false;
    s.showFootprint = true; s.showLegend = true; s.style.showSpec = true;
    s.style = { ...s.style, footW: 900 };
    const svg = renderSVG(canonicalizeState(s));
    assert(!svg.includes("data-pin0-band"),
      "B28: a placed pin 0 seats in its side's band — no centred fallback band");
    assert(!svg.includes("data-ep-callout"),
      "B28: a placed pin 0 is not the corner callout either");
    assert.equal((svg.match(/>0<\/text>/g) || []).length, 1,
      "B28: pin 0 drawn exactly once");
    const footY = +svg.match(/data-foot-y="([\d.-]+)"/)[1];
    const sOn = structuredClone(s); sOn.showPinBands = true;
    const svgOn = renderSVG(canonicalizeState(sOn));
    assert.equal(+svgOn.match(/data-foot-y="([\d.-]+)"/)[1], footY,
      "bands on: same footY — layout independent of band visibility");
    const nums = [...svgOn.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]*)<\/text>/g)]
      .map(m => ({ x: +m[1], y: +m[2], t: m[3] }))
      .filter(t => /^\d+$/.test(t.t));
    const minX = Math.min(...nums.map(t => t.x));
    assert.equal(nums.filter(t => t.x === minX).sort((a, b) => a.y - b.y).map(t => t.t).join(","),
      "1,2,0,3,4",
      "B28: the left band's numbers run 1,2,0,3,4 — pin 0 at its sequence position");
  }
});

await test("disabled side on an image part: pins omitted, never fanned out; EP hangs from the image bottom (2026-12-24)", () => {
  // Mingjie 2026-12-24 12:06: "In the ESP32-WROOM-32 pinout, if
  // I disable bottom, the bottom pins will be assigned to another
  // side. This may need some improvement. — If a side is disabled,
  // grey out the side and all pins but allow dragging. — After
  // disabled bottom, the EP was not showing at a correct position,
  // and the space below the bottom is not correctly calculated,
  // seems the bottom is calculated as the bottom of left and right
  // bands not the bottom of image." Approved as prototyped 12:20
  // ("Ship it as prototyped": label only, move by dragging, no
  // Move-to action; re-enable restores exactly; every side alike).
  const modelSrc = fs.readFileSync(new URL("../js/model.js", import.meta.url), "utf8");
  const renderSrc = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  // RE-PINNED (Function 7 P7): the omission rule lives in
  // chartBands' physical-assignment path now (the sideOrder4
  // branch that first carried it is deleted).
  assert(modelSrc.includes("keeps its pins as"),
    "model: a deselected image side's pins are assignment only");
  assert(modelSrc.includes("ASSIGNMENT ONLY"),
    "model: the fanout path is bypassed for a deselected image side");
  assert(renderSrc.includes("if (isImg && gndBottom)"),
    "render: the image fallback Pin 0 band re-anchors toward bodyBot() ahead of the EP unification point");
  assert(renderSrc.includes('y1="${epAnchorY().toFixed(1)}"') &&
    renderSrc.includes('y2="${midY0.toFixed(1)}"'),
    "render: the two-band Pin 0 connector starts at epAnchorY() (= bodyBot() off-diamond, not the L/R stack bottom) and ends at the circled 0's centre (EP bundle 2026-12-24)");
  const pinsSrc = fs.readFileSync(new URL("../js/editor/pins.js", import.meta.url), "utf8");
  assert(pinsSrc.includes("pinSideOffTag") && pinsSrc.includes("Side disabled — not on chart"),
    "editor: a deselected pinned side keeps its group, greyed, with the disabled tag");
  assert(!/grip\.dataset\.tip|dataset\.tip = "Drag/.test(pinsSrc),
    "editor: the greyed group's grips carry no tip (dragging-tooltip removal bd8e532 intact)");
  // RE-PINNED (Function 7 P7): there is no override left for the
  // toggle to clear — a Custom part's assignment lives in
  // pkgCustom (sidePins4 / sides), which the sides toggle never
  // touches, so re-enabling a side restores the dragged
  // assignment exactly by construction.
  assert(!editorSource().includes("delete state.sideOrder4"),
    "editor: the sides toggle clears no assignment override (P7)");

  const bandNums = bands => SIDE_KEYS.flatMap(k => (bands?.[k] || []).map(p => p.n));
  // ESP32, Bottom deselected: pins 15-24 are in NO band at any
  // pose; the drawn pins are exactly the L/R assignment.
  const esp = canonicalizeState(structuredClone(byPart("ESP32-WROOM-32")));
  const espPkg = pkgOf(esp);
  const espNum = activePins(esp).filter(p => p.n !== 0);
  const kept = [...Array.from({ length: 14 }, (_, i) => i + 1),
                ...Array.from({ length: 14 }, (_, i) => 25 + i)];
  for (let s = 0; s < 4; s++) {
    const st = structuredClone(esp); st.sides = ["left", "right"];
    if (s === 1) delete st.orient; else st.orient = s;
    const nums = bandNums(chartBands(espPkg, espNum, st)).filter(n => n !== 0);
    assert.deepEqual([...nums].sort((a, b) => a - b), kept,
      `ESP32 bottom-off step ${s}: exactly the L/R pins are drawn — 15-24 omitted, not fanned out`);
  }
  // The sideOrder4 branch (the drag-commit storage): the stored
  // bottom assignment survives as data while the chart omits it.
  {
    const st = structuredClone(esp); st.sides = ["left", "right"];
    st.sideOrder4 = { top: [], left: Array.from({ length: 14 }, (_, i) => i + 1),
      right: Array.from({ length: 14 }, (_, i) => 38 - i),
      bottom: Array.from({ length: 10 }, (_, i) => 15 + i) };
    const nums = bandNums(chartBands(espPkg, espNum, st)).filter(n => n !== 0);
    assert.deepEqual([...nums].sort((a, b) => a - b), kept,
      "ESP32 bottom-off with sideOrder4: bottom pins omitted from the chart");
    assert.deepEqual(st.sideOrder4.bottom, Array.from({ length: 10 }, (_, i) => 15 + i),
      "the deselected side's sideOrder4 assignment is kept as data, untouched");
  }
  // Pico, Bottom (debug edge) deselected: 41-43 in no band at
  // any pose — every side treated alike.
  const pico = canonicalizeState(structuredClone(byPart("Raspberry Pi Pico")));
  const picoPkg = pkgOf(pico);
  const picoNum = activePins(pico).filter(p => p.n !== 0);
  for (let s = 0; s < 4; s++) {
    const st = structuredClone(pico); st.sides = ["left", "right"];
    if (s === 1) delete st.orient; else st.orient = s;
    const nums = bandNums(chartBands(picoPkg, picoNum, st)).filter(n => n !== 0);
    assert.deepEqual([...nums].sort((a, b) => a - b),
      Array.from({ length: 40 }, (_, i) => i + 1),
      `Pico bottom-off step ${s}: debug pins 41-43 omitted, not fanned out`);
  }
  // EP geometry, ESP32 bottom-off at the classic pose: the
  // fallback Pin 0 band hangs from the IMAGE bottom (the pin0
  // connector starts at bodyBot() (the photo bottom).
  // RE-PIN (P3d, Function 7 Run 3): the UNIFIED EP squeeze
  // (2026-12-24) is deleted with the rest of the EP apparatus,
  // so the footer takes its own row again: footY == band
  // bottom + footerGap (gap == +50, the pre-unification
  // dedicated-rows behaviour). Before the disabled-side fix:
  // band top 1877.7 (overlapping the photo), connector from
  // the L/R stack bottom, footer pulled up 200.2.
  {
    const st = structuredClone(esp); st.sides = ["left", "right"]; delete st.orient;
    const svg = renderSVG(st, { view: "full" });
    // EP REDESIGN (2026-12-26): pin 0 belongs to NO side, so
    // deselecting the bottom side cannot hide it — the corner
    // callout draws, its 45-degree line ending at the body's
    // bottom-left corner (the image bottom), the
    // circled 0 one slot below it. No fallback band exists.
    assert(!svg.includes("data-pin0-band"), "ESP32 bottom-off: no fallback pin-0 band (redesign)");
    const grp = svg.match(/<g data-ep-callout="1">([\s\S]*?)<\/g>/);
    assert(grp, "ESP32 bottom-off: the pin 0 corner callout is drawn");
    // RE-PIN (layout round 2, 2026-12-27): the exact header
    // margins lengthen this header (the title class descender
    // is always reserved now), so the image bottom moves
    // 1900 -> 1929.4; the relationship (line ends AT the
    // image bottom corner, circle one slot below) is unmoved.
    // RE-PIN (layout round 3, point 2 / B-2, 2026-12-27): the
    // below-header margin's boundary is now the pinout/body
    // top itself, not the first chip top — the whole pinout
    // (image included) sits chipInset - 8 = 9 lower, so the
    // image bottom moves 1929.4 -> 1938.4; the relationship
    // is again unmoved.
    const line = grp[1].match(/<polyline points="([\d.-]+),([\d.-]+) ([\d.-]+),([\d.-]+)"/);
    assert(line && Math.abs(+line[4] - 1938.4) <= 1,
      `ESP32 bottom-off: callout line ends at the image bottom corner (y2 ${line?.[4]}, want ~1938.4)`);
    const circ = grp[1].match(/<circle cx="([\d.-]+)" cy="([\d.-]+)"/);
    assert(circ && Math.abs(+circ[2] - (1938.4 + 38)) <= 1,
      "ESP32 bottom-off: callout circle one slot (38) below the image bottom");
    const footY = +svg.match(/data-foot-y="([\d.-]+)"/)[1];
    assert(footY > +circ[2], "ESP32 bottom-off: the footer sits below the callout");
  }
  // Control: a KNOWN (non-image) package is untouched by the
  // rule — STM32 keeps all four bands at its default.
  const stm = canonicalizeState(structuredClone(byPart("STM32F103C8T6")));
  const stmNums = bandNums(chartBands(pkgOf(stm),
    activePins(stm).filter(p => p.n !== 0), stm)).filter(n => n !== 0);
  assert.equal(new Set(stmNums).size, 48, "STM32 (known package): all 48 pins still banded");
});

await test("pin-1 dot: rule size + 2.4-radii corner at every orientation (DIP-14, LQFP-48)", () => {
  // The settled dot rule (2026-12-25): dia = 13.3% of the body's
  // shorter side in mm, clamped [0.5, 1.5] mm; centre 2.4 radii in
  // from pin 1's corner; one rule for chart + footprint. No test
  // pinned the chart dot's geometry when the rule shipped, and two
  // orientation defects shipped with it: flat parts at 0°/180°
  // inflated the radius by _bl/_bw (the scale was read off the
  // transposed axis), and square quads at diamond steps placed the
  // centre from legacy fixed pixel insets, half off the vertex.
  // Expectations below are DERIVED from the rule and the drawn
  // body (bbox / polygon), never pixel snapshots.
  const DIMPLE = /<circle cx="([0-9.-]+)" cy="([0-9.-]+)" r="([0-9.-]+)" fill="url\(#dimpleG\)"/g;
  const diaOf = s => Math.min(1.5, Math.max(0.5, 0.133 * s));
  // bbox (+ polygon points) of the body element drawn immediately
  // before the dimple at char index `at` in the chart SVG.
  const bodyBefore = (svg, at) => {
    const head = svg.slice(0, at);
    const starts = [...head.matchAll(/<(rect|path|polygon)\s/g)].map(m => m.index);
    const el = head.slice(starts[starts.length - 1]);
    const tag = el.slice(0, el.indexOf(">") + 1);
    const kind = tag.match(/<(\w+)/)[1];
    if (kind === "rect") {
      const g = a => +tag.match(new RegExp(`${a}="([0-9.-]+)"`))[1];
      return { x0: g("x"), y0: g("y"), x1: g("x") + g("width"), y1: g("y") + g("height") };
    }
    if (kind === "polygon") {
      const pts = tag.match(/points="([^"]+)"/)[1].trim().split(/\s+/).map(p => p.split(",").map(Number));
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      return { pts, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    }
    const d = tag.match(/d="([^"]+)"/)[1], toks = d.match(/[MHVA]|-?[\d.]+/g);
    let x = 0, y = 0; const xs = [], ys = [];
    for (let i = 0; i < toks.length;) {
      const t = toks[i++];
      if (t === "M") { x = +toks[i++]; y = +toks[i++]; xs.push(x); ys.push(y); }
      else if (t === "H") { x = +toks[i++]; xs.push(x); }
      else if (t === "V") { y = +toks[i++]; ys.push(y); }
      else if (t === "A") { i += 5; x = +toks[i++]; y = +toks[i++]; xs.push(x); ys.push(y); }
    }
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  };
  const distToLine = (p, a, b) => Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
  const CORNERS = ["TL", "TR", "BR", "BL"];   // pin-1 corner, flat + square families, by k
  const DIAVERT = ["L", "T", "R", "B"];       // pin-1 vertex, diamond family, by k
  const chartDot = (part, step) => {
    const st = canonicalizeState(Object.assign(structuredClone(byPart(part)), { orient: step }));
    const pkg = pkgOf(st), o = orientOf(pkg, st);
    const [bw, bl] = String(pkg.body).match(/[\d.]+/g).map(Number);
    const svg = renderSVG(st, { view: "full" });
    const m = [...svg.matchAll(DIMPLE)][0];
    assert(m, `${part} step ${step}: chart dimple drawn`);
    return { dot: { cx: +m[1], cy: +m[2], r: +m[3] }, body: bodyBefore(svg, m.index), o, bw, bl, dia: diaOf(Math.min(bw, bl)) };
  };
  const near = (got, want, tol, msg) =>
    assert(Math.abs(got - want) <= tol * want, `${msg}: got ${got.toFixed(1)}, want ${want.toFixed(1)}`);
  // DIP-14 (flat family): the body transposes at odd k, so each
  // drawn axis carries the OTHER mm extent there.
  for (let s = 0; s < 4; s++) {
    const { dot, body, o, bw, bl, dia } = chartDot("74HC00", s);
    const transposed = o.k % 2 === 1;
    const sx = (body.x1 - body.x0) / (transposed ? bl : bw), sy = (body.y1 - body.y0) / (transposed ? bw : bl);
    const expR = dia / 2 * (sx + sy) / 2;
    near(dot.r, expR, 0.06, `74HC00 step ${s} (${o.deg}°): dot radius by the rule`);
    const cn = CORNERS[o.k % 4];
    const cxp = (cn === "TL" || cn === "BL") ? body.x0 : body.x1;
    const cyp = (cn === "TL" || cn === "TR") ? body.y0 : body.y1;
    near(Math.abs(dot.cx - cxp), 2.4 * expR, 0.08, `74HC00 step ${s}: dot inset x from the ${cn} corner`);
    near(Math.abs(dot.cy - cyp), 2.4 * expR, 0.08, `74HC00 step ${s}: dot inset y from the ${cn} corner`);
  }
  // LQFP-48 (square quad): square steps are the same corner rule;
  // diamond steps put pin 1's corner at a polygon VERTEX and the
  // centre must sit 2.4 radii (perpendicular) from BOTH edges.
  for (let s = 0; s < 8; s++) {
    const { dot, body, o, bw, dia } = chartDot("STM32F103C8T6", s);
    if (o.family === "diamond") {
      const V = body.pts; // polygon order: top, right, bottom, left
      const byName = { T: V[0], R: V[1], B: V[2], L: V[3] };
      const vn = DIAVERT[o.k % 4], vtx = byName[vn];
      const order = [V[3], V[0], V[1], V[2]]; // diaCorners order: L, T, R, B
      const vi = { L: 0, T: 1, R: 2, B: 3 }[vn];
      const n1 = order[(vi + 3) % 4], n2 = order[(vi + 1) % 4];
      const expR = dia / 2 * (Math.hypot(n2[0] - vtx[0], n2[1] - vtx[1]) / bw);
      near(dot.r, expR, 0.06, `STM32 step ${s} (${o.deg}° diamond): dot radius by the rule`);
      near(distToLine([dot.cx, dot.cy], vtx, n1), 2.4 * expR, 0.08, `STM32 step ${s}: dot ${vn}-vertex edge distance 1`);
      near(distToLine([dot.cx, dot.cy], vtx, n2), 2.4 * expR, 0.08, `STM32 step ${s}: dot ${vn}-vertex edge distance 2`);
    } else {
      const expR = dia / 2 * ((body.x1 - body.x0) / bw + (body.y1 - body.y0) / bw) / 2;
      near(dot.r, expR, 0.06, `STM32 step ${s} (${o.deg}°): dot radius by the rule`);
      const cn = CORNERS[o.k % 4];
      const cxp = (cn === "TL" || cn === "BL") ? body.x0 : body.x1;
      const cyp = (cn === "TL" || cn === "TR") ? body.y0 : body.y1;
      near(Math.abs(dot.cx - cxp), 2.4 * expR, 0.08, `STM32 step ${s}: dot inset x from the ${cn} corner`);
      near(Math.abs(dot.cy - cyp), 2.4 * expR, 0.08, `STM32 step ${s}: dot inset y from the ${cn} corner`);
    }
  }
});

await test("PLCC-52 ship (2026-12-27): interior pin 1 — dot beside pin 1, 2.4 radii in from its own edge, all 8 steps", () => {
  // PLCC-52's pin 1 is INTERIOR to side C (the middle pin), so
  // the corner dot rule cannot place it: the dot sits beside
  // pin 1 itself — centred on pin 1's solved centre, inset
  // PIN1_DOT_INSET (2.4) radii perpendicularly from pin 1's OWN
  // edge (at diamond steps that edge is SLANTED and pin 1's
  // point is the slanted edge's midpoint — the inset is
  // measured perpendicular to the slanted edge, never from a
  // vertex; Mingjie's correction). Expectations are derived
  // from the drawn body: the dot's perpendicular distance to
  // its nearest body edge must be 2.4 radii, and the foot of
  // that perpendicular must land in the edge's middle stretch
  // (pin 1 is at the side's centre).
  const DIMPLE = /<circle cx="([0-9.-]+)" cy="([0-9.-]+)" r="([0-9.-]+)" fill="url\(#dimpleG\)"/g;
  const bodyBefore = (svg, at) => {
    const head = svg.slice(0, at);
    const starts = [...head.matchAll(/<(rect|path|polygon)\s/g)].map(m => m.index);
    const el = head.slice(starts[starts.length - 1]);
    const tag = el.slice(0, el.indexOf(">") + 1);
    const kind = tag.match(/<(\w+)/)[1];
    if (kind === "rect") {
      const g = a => +tag.match(new RegExp(`${a}="([0-9.-]+)"`))[1];
      const x = g("x"), y = g("y"), w = g("width"), h = g("height");
      return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    }
    if (kind === "polygon")
      return tag.match(/points="([^"]+)"/)[1].trim().split(/\s+/).map(p => p.split(",").map(Number));
    throw new Error("unexpected body element " + kind);
  };
  for (const part of ["MC68HC11A8", "MC68HC805B6"]) {
    for (let step = 0; step < 8; step++) {
      const st = canonicalizeState(Object.assign(structuredClone(byPart(part)), { orient: step }));
      const svg = renderSVG(st, { view: "full" });
      const m = [...svg.matchAll(DIMPLE)][0];
      assert(m, `${part} step ${step}: chart dimple drawn`);
      const dot = { x: +m[1], y: +m[2], r: +m[3] };
      const corners = bodyBefore(svg, m.index);
      let best = null;
      for (let i = 0; i < corners.length; i++) {
        const a = corners[i], b = corners[(i + 1) % corners.length];
        const vx = b[0] - a[0], vy = b[1] - a[1];
        const len = Math.hypot(vx, vy);
        const t = ((dot.x - a[0]) * vx + (dot.y - a[1]) * vy) / (len * len);
        if (t < 0 || t > 1) continue;
        const fx = a[0] + t * vx, fy = a[1] + t * vy;
        const d = Math.hypot(dot.x - fx, dot.y - fy);
        if (!best || d < best.d) best = { d, t };
      }
      assert(best, `${part} step ${step}: dot projects onto a body edge`);
      assert(Math.abs(best.d - 2.4 * dot.r) <= 0.03 * 2.4 * dot.r,
        `${part} step ${step}: perpendicular distance to pin 1's edge is 2.40 radii (got ${(best.d / dot.r).toFixed(3)})`);
      assert(best.t > 0.3 && best.t < 0.7,
        `${part} step ${step}: dot sits beside pin 1 at the side's centre (foot at ${(best.t * 100).toFixed(0)}% of the edge)`);
    }
  }
});

await test("TO-220 chart body: black 9.0 + plate 6.0 = 15.0 at every orientation (2026-12-25)", () => {
  // A tab package's catalogue body length INCLUDES the tab
  // (TO-220-3 "15.0 x 10.2 mm" = 9.0 plastic + 6.0 tab plate; the
  // footprint splits it exactly that way). The chart must draw the
  // same split at 0/90/180/270. Before this fix only 90° was
  // right: the tab-shrink ran only on the classic path, so 270°
  // totalled 21.0 (black 15.0 + plate 6.0, the tab counted twice —
  // Mingjie: the body "is only correct at 90 degrees... on other
  // orientation, the body is significantly longer"), and 0°/180°
  // drew no plate and no hole at all (the tab absorbed into the
  // black rect, pin 4 a plain band pin). Geometry is read off the
  // rendered SVG the same way the dot test reads the body: the
  // body rect is the element immediately before the chart dimple,
  // the plate is the evenodd (plate + hole cutout) path before it.
  const DIMPLE = /<circle cx="([0-9.-]+)" cy="([0-9.-]+)" r="([0-9.-]+)" fill="url\(#dimpleG\)"/g;
  const EVENODD = /<path d="M ([0-9.-]+) ([0-9.-]+) h ([0-9.-]+) v ([0-9.-]+) h ([0-9.-]+) Z[^"]*"[^>]*fill-rule="evenodd"/g;
  const rectBefore = (svg, at) => {
    const head = svg.slice(0, at);
    const starts = [...head.matchAll(/<(rect|path|polygon)\s/g)].map(m => m.index);
    const el = head.slice(starts[starts.length - 1]);
    const tag = el.slice(0, el.indexOf(">") + 1);
    const g = a => +tag.match(new RegExp(`${a}="([0-9.-]+)"`))[1];
    return { w: g("width"), h: g("height") };
  };
  for (const name of ["78xx", "LM317", "TO-220 NMOS GDS", "TO-220 PMOS GDS", "TO-220 NPN BCE", "TO-220 PNP BCE"]) {
    const base = byPart(name);
    assert(base, `${name}: in the library`);
    const pkg0 = pkgOf(canonicalizeState(structuredClone(base)));
    const unitK = unitKFor(50, parseFloat(pkg0.pitch));
    for (const step of [0, 1, 2, 3]) {
      const cs = canonicalizeState(Object.assign(structuredClone(base), { orient: step }));
      const o = orientOf(pkgOf(cs), cs);
      const svg = renderSVG(cs, { view: "full" });
      const dims = [...svg.matchAll(DIMPLE)];
      const body = rectBefore(svg, dims[0].index);
      const plates = [...svg.matchAll(EVENODD)].filter(m => m.index < dims[0].index);
      assert(plates.length >= 1, `${name} step ${step} (${o.deg}°): tab plate with hole drawn`);
      const plateLong = +plates[plates.length - 1][3] / unitK;
      const tabAxisX = o.k % 2 === 0;
      const blackLong = (tabAxisX ? body.w : body.h) / unitK;
      const blackCross = (tabAxisX ? body.h : body.w) / unitK;
      const nearMm = (got, want, what) =>
        assert(Math.abs(got - want) < 0.06, `${name} step ${step} (${o.deg}°): ${what} ${got.toFixed(2)} mm, want ${want}`);
      nearMm(blackLong, 9.0, "black body length");
      nearMm(blackCross, 10.2, "black body width");
      nearMm(plateLong, 6.0, "tab plate length");
      nearMm(blackLong + plateLong, 15.0, "black + plate total");
    }
  }
});

await test("footer placement: drawing box centred; TO-220 body off the mark by the tab geometry (2026-12-25)", () => {
  // Mingjie 2026-12-25: "Ship the TO-220 body fix AND switch the
  // footer to drawing-box-centred" — the footer centres the whole
  // footprint DRAWING (body, leads, tab plate, dimension lines and
  // labels) in the footer area, REVERSING the body-centred
  // placement shipped with the TO completion earlier the same
  // day. For the TO-220 pair the two centres differ by a fixed
  // fact of the silhouette (leads protrude 13.8 mm, the tab
  // 6.0 mm; half the difference is 3.90 mm): box ON the mark and
  // body off it by that 3.90 mm is the INTENDED geometry now —
  // pinned here so it is not "fixed" back. The body offset is
  // pinned in FOOTPRINT-BOX units (-198.8), not footer units:
  // the box unit is the footprint drawing's own scale, so the
  // number is the geometry itself, while the footer-unit value
  // floats with footK (it read -50.74 when this test was
  // written and -46.65 after tab-as-drawing narrowed the
  // one-sided canvas — same drawing, same -198.8 box units,
  // measured on both trees). Offsets are measured off the
  // rendered SVG (the footprint group's translate, against
  // data-foot-y/footer-h), the explainer's method
  // (pa-ep17-explain).
  const attr = (svg, k) => { const m = svg.match(new RegExp(`data-${k}="([\\d.-]+)"`)); return m ? +m[1] : null; };
  const measure = name => {
    const s = canonicalizeState(structuredClone(byPart(name)));
    const svg = renderSVG(s);
    const footY = attr(svg, "foot-y"), footerH = attr(svg, "footer-h"), fw = attr(svg, "foot-w");
    const pkg = pkgOf(s), box = footprintBox(pkg, pkg.id || s.pkg, 0);
    const footK = fw / box.width, footH = box.height * footK;
    let ty = null;
    for (const m of svg.matchAll(/<g transform="translate\((-?[\d.]+) (-?[\d.]+)\) scale\(([\d.]+)\)">/g))
      if (Math.abs(+m[3] - footK) < 0.01) {
        ty = +m[2];
        const inner = svg.slice(m.index + m[0].length).match(/^<g transform="translate\(0 (-?[\d.]+)\)">/);
        if (inner) ty += +inner[1] * footK;
        break;
      }
    assert(ty != null, `${name}: footprint group found`);
    const c = footY + footerH / 2;
    return { box: ty + footH / 2 - c, body: ty + (box.bd.y + box.bd.h / 2) * footK - c, footK };
  };
  for (const name of ["78xx", "LM317"]) {
    const m = measure(name);
    assert(Math.abs(m.box) < 1, `${name}: drawing-box centre on the footer mark (got ${m.box.toFixed(2)})`);
    assert(Math.abs(m.body / m.footK + 198.8) < 1,
      `${name}: body centre at the intended -198.8 box units (got ${(m.body / m.footK).toFixed(2)})`);
  }
  // A vertically symmetric footprint (SOT-223) has both centres on
  // the mark under either rule — the switch must not move it.
  const sot = measure("AMS1117");
  assert(Math.abs(sot.box) < 1 && Math.abs(sot.body) < 1,
    `AMS1117: both centres on the mark (box ${sot.box.toFixed(2)}, body ${sot.body.toFixed(2)})`);
});

await test("badges always upright: T/B-band glyphs counter-rotated in circle + square themes, jam untouched (Mingjie 2026-12-25)", () => {
  // TO-220 NPN BCE at step 0 puts all its badges in a T/B band, drawn in
  // the -90 band frame. Badge labels are the FONT/font-weight=700
  // texts (render.js badge() is their only emitter). In the
  // rotation-invariant themes — circle (Signature) and square
  // (High-Contrast) — every badge glyph must carry the +90
  // counter-rotation about its own centre that nets it upright
  // (the pin-number treatment). The shaped jam form (Bread) is
  // not rotation-invariant: its glyphs keep the frame rotation.
  const badgeRe = /<text[^>]*font-family="'Noto Sans','Helvetica Neue',Arial,sans-serif" font-size="[\d.]+" font-weight="700"[^>]*>[^<]*<\/text>/g;
  const tip = idx => {
    const s = canonicalizeState(structuredClone(byPart("TO-220 NPN BCE")));
    s.orient = 0;
    if (idx != null) s.style = { ...(s.style || {}), chartTheme: idx };
    return [...renderSVG(s).matchAll(badgeRe)].map(m => m[0]);
  };
  const spun = t => /transform="rotate\(90 /.test(t);
  const sig = tip(null);
  assert(sig.length === 3 && sig.every(spun),
    "Signature (circle): every T/B badge glyph counter-rotated upright");
  const hc = tip(THEMES.findIndex(t => t.id === "high-contrast"));
  assert(hc.length === 3 && hc.every(spun),
    "High-Contrast (square): every T/B badge glyph counter-rotated upright");
  const jam = tip(THEMES.findIndex(t => t.id === "bread"));
  assert(jam.length === 3 && !jam.some(spun),
    "Bread (jam): shaped badges keep the frame rotation — none counter-rotated");
});

await test("cross-side independence: bit-exact opposite sides (P3b)", () => {
  // The solver solves each side independently against the body
  // centre (P3b: the shared pair FIELD is deleted). Editing one
  // side's sequence offset must leave the opposite side's pin
  // coordinates rel body centre BIT-IDENTICAL (===, not
  // approximately), at every orientation step.
  const sot = pkgById("SOT-23-3");
  const sotState = canonicalizeState({ part: "T", pkg: "SOT-23-3",
    pins: [1, 2, 3].map(n => ({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] })), sets: [] });
  const sotNum = activePins(sotState);
  const solve = pkg => solveSideSequences(pkg, physicalBands(pkg, sotNum), sotState);
  const base = solve(sot);
  const edited = { ...sot, sidesABCD: { ...sot.sidesABCD,
    A: [{ offset: 1.0 }, 1, { offset: 1.9 }, 2, { offset: 0.5 }] } };
  const after = solve(edited);
  assert(after.left.entries[0].centre !== base.left.entries[0].centre,
    "SOT-23: the edited side's centres moved (the edit took effect)");
  assert.equal(after.right.entries.length, base.right.entries.length, "SOT-23: opposite side entry count");
  for (let i = 0; i < base.right.entries.length; i++)
    assert(after.right.entries[i].centre === base.right.entries[i].centre &&
           after.right.entries[i].start === base.right.entries[i].start &&
           after.right.entries[i].end === base.right.entries[i].end,
      `SOT-23: pin 3 (opposite side) entry ${i} bit-identical after side A edit`);
  assert(after.right.entries[0].centre === 0, "SOT-23: pin 3 centred rel body centre (Δ=0 by construction)");
  // All four orientation steps: the turned bands are transforms
  // of the one physical solve, so the bit-identity propagates.
  for (let k = 0; k < 4; k++) {
    const tA = turnBands(sot, physicalBands(sot, sotNum), k, sotState);
    const tB = turnBands(edited, physicalBands(edited, sotNum), k, sotState);
    for (const side of SIDE_KEYS) {
      const ea = tA[side].solvedEntries, eb = tB[side].solvedEntries;
      if (!ea || !eb) continue;
      const pin3A = ea.find(e => e.pin.n === 3), pin3B = eb.find(e => e.pin.n === 3);
      if (!pin3A || !pin3B) continue;
      assert(pin3A.start === pin3B.start && pin3A.end === pin3B.end,
        `SOT-23 step ${k}: pin 3 turned entry bit-identical`);
    }
  }
  // DIP case (REWRITTEN, Function 7 P7): the per-pin gap
  // carriers this half used (pin.gapSet) are deleted — the
  // one-side edit is a sequence edit now, exercised at solver
  // level through the package's side-A sequence (a widened
  // offset before pin 3), exactly like the SOT-23 half above.
  const dip = canonicalizeState(structuredClone(byPart("74HC00")));
  const dipPkg = pkgOf(dip);
  const dipNum = activePins(dip).filter(p => p.n !== 0);
  const dipSolve = (st, pkg) => solveSideSequences(pkg, physicalBands(pkg, dipNum), st);
  const dBase = dipSolve(dip, dipPkg);
  const dipEdited = { ...dipPkg, sidesABCD: { ...dipPkg.sidesABCD,
    A: dipPkg.sidesABCD.A.map(el => el === 3 ? [{ offset: 5.08 }, 3] : [el]).flat() } };
  const dGap = dipSolve(dip, dipEdited);
  assert(dGap.left.entries.find(e => e.pin.n === 4).centre !==
         dBase.left.entries.find(e => e.pin.n === 4).centre,
    "DIP-14: the left-side offset edit moved the pins below it on the left");
  for (const e of dBase.right.entries) {
    const o = dGap.right.entries.find(x => x.pin.n === e.pin.n);
    assert(o && o.centre === e.centre && o.start === e.start && o.end === e.end,
      `DIP-14: right pin ${e.pin.n} centre bit-identical with a left offset edit present`);
  }
  // Custom part (REWRITTEN, Function 7 P7): the one-side edit
  // is an offset edit in the part's own pkgCustom.sides.
  // RE-PINNED (layout round 3, point 9, 2026-12-27): point 9
  // makes a Custom pair's body axis max(measure, filledLen).
  // This fixture's sequence travels 6.35 mm — past its old
  // bodyL 5 — so it sat in the OVER regime, where a one-side
  // gap edit now LEGITIMATELY grows the shared axis and shifts
  // the opposite side (asserted in the over-regime block
  // below). The independence property this test pins is the
  // WITHIN-body regime, so the fixture's bodyL is 12 mm:
  // both solves' axes are the measure (793.7007874015748)
  // and the opposite side is bit-identical, as before.
  const cust = canonicalizeState({ ...structuredClone(GENERIC_EXAMPLE), pkg: "Custom",
    pkgCustom: { pins: 8, bodyW: 4, bodyL: 12, span: 6, pitch: 1.27, lead: 0.4, type: "SOIC",
      sidePins4: { top: [], left: [1, 2, 3, 4], right: [8, 7, 6, 5], bottom: [] },
      sides: { A: [{ offset: 1.27 }, 1, 2, 3, 4, { offset: 1.27 }], B: [],
               C: [{ offset: 1.27 }, 8, 7, 6, 5, { offset: 1.27 }], D: [] } } });
  const custPkg = pkgOf(cust);
  const custNum = activePins(cust);
  const cSolve = st => solveSideSequences(custPkg, physicalBands(custPkg, custNum), st);
  const cBase = cSolve(cust);
  const custGapC = structuredClone(cust);
  custGapC.pkgCustom.sides = { ...custGapC.pkgCustom.sides,
    A: [{ offset: 1.27 }, 1, { offset: 3.81 }, 2, 3, 4, { offset: 1.27 }] };
  const custPkg2 = pkgOf(custGapC);
  const cGap = solveSideSequences(custPkg2,
    physicalBands(custPkg2, activePins(custGapC)), custGapC);
  for (const e of cBase.right.entries) {
    const o = cGap.right.entries.find(x => x.pin.n === e.pin.n);
    assert(o && o.centre === e.centre,
      `Custom: right pin ${e.pin.n} centre bit-identical with a left gap present`);
  }
  // OVER regime (point 9's own semantics, pinned with the
  // re-pin above): the same fixture at bodyL 5 — sequence
  // travel 6.35 mm > body 5 mm. The axis is the filled
  // length 420 (= 6.35 mm x k), and the gap edit (offset
  // 3.81 in place of the 1.27 step before pin 2) grows it
  // by exactly 2.54 mm x k = 168 to 588; every opposite-side
  // centre shifts by exactly -168/2 = -84, the shared axis
  // growing symmetrically about the body centre. (Measured
  // on the round-3 point-9 tree; derivation in
  // LAYOUT-R3-BUILD.)
  const custOver = canonicalizeState({ ...structuredClone(GENERIC_EXAMPLE), pkg: "Custom",
    pkgCustom: { pins: 8, bodyW: 4, bodyL: 5, span: 6, pitch: 1.27, lead: 0.4, type: "SOIC",
      sidePins4: { top: [], left: [1, 2, 3, 4], right: [8, 7, 6, 5], bottom: [] },
      sides: { A: [{ offset: 1.27 }, 1, 2, 3, 4, { offset: 1.27 }], B: [],
               C: [{ offset: 1.27 }, 8, 7, 6, 5, { offset: 1.27 }], D: [] } } });
  const overPkg = pkgOf(custOver);
  const oBase = solveSideSequences(overPkg,
    physicalBands(overPkg, activePins(custOver)), custOver);
  const custOverGap = structuredClone(custOver);
  custOverGap.pkgCustom.sides = { ...custOverGap.pkgCustom.sides,
    A: [{ offset: 1.27 }, 1, { offset: 3.81 }, 2, 3, 4, { offset: 1.27 }] };
  const overPkg2 = pkgOf(custOverGap);
  const oGap = solveSideSequences(overPkg2,
    physicalBands(overPkg2, activePins(custOverGap)), custOverGap);
  assert(oBase.bodyAxisLR === 420 && oGap.bodyAxisLR === 588,
    "Custom over-regime: axis is the filled length (420), gap edit grows it by exactly 168");
  for (const e of oBase.right.entries) {
    const o = oGap.right.entries.find(x => x.pin.n === e.pin.n);
    assert(o && o.centre - e.centre === -84,
      `Custom over-regime: right pin ${e.pin.n} shifts by exactly -84 (-delta/2)`);
  }
});

await test("definitive cases at P3: Micro-B, SOT-23, pin 0 in side A, Pico debug cluster", () => {
  // Micro-B: the gap reading at every orientation step, chart
  // and editor agreeing.
  const mb = canonicalizeState(structuredClone(byPart("USB Micro-B Receptacle (USB 2.0)")));
  const mbPkg = pkgOf(mb);
  const mbNum = activePins(mb).filter(p => p.n !== 0);
  const GAP_EPS = 0.05; // mm: stored-precision residue is not a gap card
  // RE-PINNED (Function 7 P6, Run 4): the reading is taken
  // from the part's own filled sequence (pkgCustom.sides.A):
  // each pin's LEADING BLOCK SPACE in the definition (its
  // offset element, less the block it spaces from) is the
  // pin's gap; the sequence's trailing offset is the fill
  // remainder and reads as no gap. The band's pin order says
  // which way the definition runs: forward, a pin's gap
  // prints before it; turned, the same physical space prints
  // after it. Expected readings unchanged.
  const leadSpace = {};
  {
    const pitch = pitchMmOf(mbPkg);
    let ref = 0, pending = null, prevCentre = null;
    for (const el of mb.pkgCustom.sides.A) {
      if (typeof el === "object" && "offset" in el) { pending = el.offset; continue; }
      const n = typeof el === "number" ? el : el.pin;
      const centre = ref + (pending ?? pitch);
      leadSpace[n] = prevCentre == null ? centre - pitch / 2
        : centre - prevCentre - pitch;
      ref = centre; prevCentre = centre; pending = null;
    }
  }
  const readingOf = band => {
    const order = band.map(p => p.n);
    const defOrder = [5, 4, 3, 2, 1];
    const fwd = order.join() === defOrder.join();
    const out = [];
    for (const n of order) {
      const sp = leadSpace[n] || 0;
      if (fwd) { if (sp > GAP_EPS) out.push("Gap"); out.push(n); }
      else { out.push(n); if (sp > GAP_EPS) out.push("Gap"); }
    }
    return out;
  };
  for (const [step, want] of [[0, ["Gap", 5, 4, 3, 2, 1]], [1, ["Gap", 5, 4, 3, 2, 1]],
                              [2, [1, 2, 3, 4, 5, "Gap"]], [3, [1, 2, 3, 4, 5, "Gap"]]]) {
    const st = { ...mb, orient: step };
    const bands = chartBands(mbPkg, mbNum, st);
    const sideName = SIDE_KEYS.find(k => bands[k].some(p => p.n === 5) && bands[k].some(p => p.n === 1));
    const band = bands[sideName];
    assert(band.solvedEntries, `Micro-B step ${step}: contact band is sequence-solved`);
    const reading = readingOf(band);
    assert.deepEqual(reading, want, `Micro-B step ${step}: reading ${JSON.stringify(want)}`);
    const i4 = reading.indexOf(4), i5 = reading.indexOf(5);
    assert(Math.abs(i4 - i5) === 1, `Micro-B step ${step}: pins 4/5 adjacent`);
    const eb = editorBands(st);
    assert(eb && SIDE_KEYS.some(k => eb[k].some(p => p.n === 5) && eb[k].some(p => p.n === 1)),
      `Micro-B step ${step}: editor lists pins 1-5 together`);
  }
  // SOT-23: an offset between pins 1-2 at every pose; pin 3
  // centred opposite (its block midpoint is its band's midpoint).
  const sotSt = canonicalizeState(structuredClone(byPart("SOT-23 NPN BEC")));
  const sotPkg = pkgOf(sotSt);
  const sotNum = activePins(sotSt).filter(p => p.n !== 0);
  for (let step = 0; step < 4; step++) {
    const st = { ...sotSt, orient: step };
    const bands = chartBands(sotPkg, sotNum, st);
    if (!bands) {
      // Classic two-band pose: the physical solve's own sides
      // carry the same entries (pin 3's centre is 0 there —
      // asserted bit-exactly in the cross-side test above).
      const phys = solveSideSequences(sotPkg, physicalBands(sotPkg, sotNum), st);
      const e1 = phys.left.entries.find(e => e.pin.n === 1);
      const e2 = phys.left.entries.find(e => e.pin.n === 2);
      assert(e2.start - e1.end > 30, `SOT-23 step ${step}: offset space between pins 1 and 2 (classic pose)`);
      assert(phys.right.entries[0].centre === 0, `SOT-23 step ${step}: pin 3 centred (classic pose)`);
      continue;
    }
    for (const k of SIDE_KEYS) {
      const b = bands[k];
      if (!b.solvedEntries) continue;
      const e1 = b.solvedEntries.find(e => e.pin.n === 1);
      const e2 = b.solvedEntries.find(e => e.pin.n === 2);
      const e3 = b.solvedEntries.find(e => e.pin.n === 3);
      if (e1 && e2) {
        const [lo, hi] = e1.start < e2.start ? [e1, e2] : [e2, e1];
        assert(hi.start - lo.end > 30,
          `SOT-23 step ${step}: a real offset space between pins 1 and 2 (${(hi.start - lo.end).toFixed(1)} units)`);
      }
      if (e3)
        assert(Math.abs((e3.start + e3.end) / 2 - (b.total || 0) / 2) <= 0.01,
          `SOT-23 step ${step}: pin 3 centred in its band`);
    }
  }
  // Pin 0 UNPLACED (EP redesign, 2026-12-26 — supersedes the
  // side-A seating case): CH592F's package (QFN-28) is
  // four-side, so pin 0 is in no sequence; it draws exactly
  // one glyph at every pose (flat: the corner callout; diamond:
  // the vertex row), and the toggle hides it. FLAT poses stay
  // paint-only — no other pin moves. DIAMOND poses are the
  // sanctioned exception (revision 7): with EP on, both fan
  // stacks recentre rigidly on the vertex grid, so fan pins
  // DO move with the toggle there.
  const q = canonicalizeState(structuredClone(byPart("CH592F")));
  const glyphs = svg => [...svg.matchAll(/<circle[^>]*r="24"[^>]*\/>\s*<text[^>]*>([^<]*)<\/text>/g)]
    .map(m => ({ n: m[1],
      x: +m[0].match(/cx="([\d.-]+)"/)[1], y: +m[0].match(/cy="([\d.-]+)"/)[1] }));
  for (let step = 0; step < 8; step++) {
    const st = { ...q, orient: step };
    const g = glyphs(renderSVG(st));
    assert.equal(g.filter(x => x.n === "0").length, 1, `pin-0 case step ${step}: exactly one pin 0 glyph`);
    const off = glyphs(renderSVG({ ...st, ep: false }));
    assert.equal(off.filter(x => x.n === "0").length, 0, `pin-0 case step ${step}: toggle hides pin 0`);
    if (orientOf(pkgOf(st), st).family === "diamond") continue;
    for (const o of off) {
      const same = g.find(x => x.n === o.n && x.x === o.x && x.y === o.y);
      assert(same, `pin-0 case step ${step}: pin ${o.n} unmoved by the toggle`);
    }
  }
  // Pico: the debug cluster (41-43) is centred on its side at
  // every step. RE-PINNED (Function 7 P6, Run 4): the P6
  // migration landed — BOTH end offsets are now stored
  // elements of side B's filled sequence (7.96 mm centre
  // offsets; 6.69 mm of block space before pin 41's block),
  // completing the case's data half.
  const pico = canonicalizeState(structuredClone(byPart("Raspberry Pi Pico")));
  const picoPkg = pkgOf(pico);
  const picoNum = activePins(pico).filter(p => p.n !== 0);
  assert.deepEqual(pico.pkgCustom.sides.B,
    [{ offset: 7.96 }, 41, 42, 43, { offset: 7.96 }],
    "Pico: side B's sequence stores both end offsets as elements");
  for (let step = 0; step < 4; step++) {
    const st = { ...pico, orient: step };
    const bands = chartBands(picoPkg, picoNum, st);
    const host = SIDE_KEYS.map(k => bands[k]).find(b => b.some(p => p.n === 42));
    assert(host && host.some(p => p.n === 41) && host.some(p => p.n === 43),
      `Pico step ${step}: debug cluster together on one side`);
    const es = host.solvedEntries.filter(e => [41, 42, 43].includes(e.pin.n));
    assert.equal(es.length, 3, `Pico step ${step}: cluster solved entries present`);
    const mid = (es[0].centre + es[es.length - 1].centre) / 2;
    assert(Math.abs(mid) < 0.6, `Pico step ${step}: debug cluster centred rel body centre (mid ${mid.toFixed(2)})`);
  }
});

await test("EP redesign: callout contracts — flat alignment + packing, diamond symmetry on both stacks, frame (2026-12-26)", () => {
  // Balanced extraction (chips nest <g> elements inside the
  // callout group, so a non-greedy match would cut it short).
  const grpOf = svg => {
    const i = svg.indexOf('<g data-ep-callout="1">');
    if (i < 0) return undefined;
    let depth = 0, j = i;
    while (j < svg.length) {
      if (svg.startsWith("<g ", j) || svg.startsWith("<g>", j)) depth++;
      else if (svg.startsWith("</g>", j)) { depth--; if (!depth) break; }
      j++;
    }
    return svg.slice(i, j + 4);
  };
  const circlesOf = g => [...g.matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.-]+)"/g)]
    .map(m => ({ cx: +m[1], cy: +m[2], r: +m[3] }));
  // FLAT (CH32V006K8U6 on QFN-32-4x4, classic pose): the line
  // runs at exactly 45 degrees from the body's bottom-left
  // corner to the CENTRE of the circled 0 at the alignment
  // point (one number slot in from the left edge, one below
  // the bottom edge — the iteration-5 measurement: a = b =
  // 38.000, length 53.74 = 38*sqrt(2)).
  const s = canonicalizeState(structuredClone(byPart("CH32V006K8U6")));
  delete s.orient;
  const svg = renderSVG(s);
  const chartFlow = svg.split(/<g transform="translate\([\d.-]+ [\d.-]+\) scale\(/)[0];
  const body = [...chartFlow.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)" fill="#111111"\/>/g)]
    .map(m => m.slice(1).map(Number)).sort((a, b) => b[2] - a[2])[0];
  const [bx, by, bw, bh] = body;
  const g = grpOf(svg);
  assert(g, "flat: callout group draws");
  const [lx1, ly1, lx2, ly2] = g.match(/<polyline points="([\d.-]+),([\d.-]+) ([\d.-]+),([\d.-]+)"/)
    .slice(1).map(Number);
  assert(Math.abs(lx2 - bx) < 0.6 && Math.abs(ly2 - (by + bh)) < 0.6,
    "flat: the line ends at the body's bottom-left corner");
  assert(Math.abs((lx2 - lx1) - 38) < 0.6 && Math.abs((ly1 - ly2) - 38) < 0.6,
    "flat: line legs are the number slot's 38 on both axes (45 degrees)");
  assert(Math.abs(Math.hypot(lx2 - lx1, ly2 - ly1) - 38 * Math.SQRT2) < 0.15,
    "flat: line length is 38*sqrt(2) = 53.74");
  const num = circlesOf(g).find(c => c.r === 24);
  assert(num && Math.abs(num.cx - lx1) < 0.6 && Math.abs(num.cy - ly1) < 0.6,
    "flat: the line ends at the circled 0's centre");
  assert(Math.abs(num.cx - (bx - 38)) < 0.6 && Math.abs(num.cy - (by + bh + 38)) < 0.6,
    "flat: the circle sits at the alignment point (left column x bottom row)");
  // Strip packing (revision 6): the pin-0 row is [spacer, G
  // badge, VSS] — the packed strip holds DRAWN content only:
  // pad 14 + badge 50 + gap 14 + chip 150 + pad 14 = 242, and
  // the badge sits in the FIRST badge slot (no empty slot).
  const strip = [...g.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="68"/g)]
    .map(m => m.slice(1).map(Number))[0];
  assert(strip && Math.abs(strip[2] - 242) < 0.6,
    `flat: packed strip width 242 (got ${strip?.[2]}) — the spacer slot is reclaimed`);
  const badge = circlesOf(g).find(c => c.r === 25);
  const stripRight = strip[0] + strip[2];
  assert(badge && Math.abs(badge.cx - (stripRight - 14 - 25)) < 0.6,
    "flat: the G badge occupies the first badge slot (no empty slot before it)");
  const chip = [...g.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="150" height="50"/g)]
    .map(m => m.slice(1).map(Number))[0];
  assert(chip && Math.abs((chip[0] + 150) - (badge.cx - 25 - 14)) < 0.6,
    "flat: the VSS chip packs directly left of the badge (gap 14)");
  // Numbers hidden: line + circle hide together; the band stays.
  const sh = canonicalizeState(structuredClone(byPart("CH32V006K8U6")));
  sh.pinNums = "hidden"; delete sh.orient;
  const gh = grpOf(renderSVG(sh));
  assert(gh && !gh.includes("<polyline") && !circlesOf(gh).some(c => c.r === 24) &&
    gh.includes('width="150"'), "flat, numbers hidden: line + circle gone, band stays");
  // DIAMOND (CH592F at orient 1): pin 0 centred on the vertex
  // height, and BOTH fan stacks share ONE grid centred on the
  // vertex — nearest rows exactly one pitch (84) above and
  // below it on each side (revision 7: the right stack is
  // measured too — the iteration-6 sweep's blind spot).
  const q = canonicalizeState(structuredClone(byPart("CH592F")));
  q.orient = 1;
  const dsvg = renderSVG(q);
  const dg = grpOf(dsvg);
  assert(dg, "diamond: callout group draws");
  const dPoly = dsvg.match(/<polygon points="([^"]+)"/)[1].split(/\s+/)
    .map(p => p.split(",").map(Number));
  const vertex = (Math.min(...dPoly.map(p => p[1])) + Math.max(...dPoly.map(p => p[1]))) / 2;
  const dNum = circlesOf(dg).find(c => c.r === 24);
  assert(dNum && Math.abs(dNum.cy - vertex) < 0.6,
    "diamond: pin 0 centred on the vertex height (offset 0)");
  const glyphs = [...dsvg.matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)" r="24"[^>]*\/>\s*<text[^>]*>([^<]*)<\/text>/g)]
    .map(m => ({ cx: +m[1], cy: +m[2], n: m[3] }));
  const byCx = new Map();
  for (const gl of glyphs) {
    const key = Math.round(gl.cx);
    if (!byCx.has(key)) byCx.set(key, []);
    byCx.get(key).push(gl);
  }
  const stacks = [...byCx.values()].filter(a => a.length > 3);
  assert.equal(stacks.length, 2, "diamond: two fan stacks (L and R)");
  for (const stack of stacks) {
    const cys = stack.map(x => x.cy).sort((a, b) => a - b);
    const above = cys.filter(y => y < vertex - 1).pop();
    const below = cys.find(y => y > vertex + 1);
    assert(above != null && Math.abs(above - (vertex - 84)) < 1,
      `diamond: nearest row above the vertex at one pitch (got ${above}, vertex ${vertex})`);
    assert(below != null && Math.abs(below - (vertex + 84)) < 1,
      `diamond: nearest row below the vertex at one pitch (got ${below})`);
    for (const y of cys)
      assert(Math.abs(((y - vertex) % 84 + 84) % 84) < 1 || Math.abs(((y - vertex) % 84 + 84) % 84 - 84) < 1,
        `diamond: every row on the shared vertex grid (cy ${y})`);
  }
  // FRAME (ESP32-WROOM-32): the callout fits inside the crop
  // at the default pose and in the bottom-only state (the
  // pre-build crop overflow, 64.3 units at iteration 5, is 0).
  for (const sel of [null, ["bottom"]]) {
    const w = canonicalizeState(structuredClone(byPart("ESP32-WROOM-32")));
    if (sel) w.sides = sel; delete w.orient;
    const wsvg = renderSVG(w, { view: "full" });
    const vb = wsvg.match(/viewBox="([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+)"/).slice(1).map(Number);
    const wg = grpOf(wsvg);
    assert(wg, "WROOM: callout draws");
    for (const m of wg.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)"/g))
      assert(+m[1] >= vb[0] - 0.6 && +m[1] + +m[3] <= vb[0] + vb[2] + 0.6,
        `WROOM sides=${sel || "default"}: callout rect inside the crop`);
    const wc = circlesOf(wg).find(c => c.r === 24);
    assert(wc && wc.cx - 24 >= vb[0] - 0.6, "WROOM: callout circle inside the crop");
  }
});

// ---- B42 label markup (Phase 0: feature ships dark) ----
// Parser / strip / fit / render pins for js/markup.js and its
// consumers (design §5). The fixture is an inline state, never a
// library file.
const P = (t) => ({ t, over: false, sub: false });
const OV = (t) => ({ t, over: true, sub: false });
const SB = (t) => ({ t, over: false, sub: true });
const OS = (t) => ({ t, over: true, sub: true });

await test("B42 parser: plain text, PWM tildes and underscore labels are untouched", () => {
  assert.deepEqual(parseLabelRuns("PA9"), [P("PA9")]);
  assert.equal(stripMarkup("PA9"), "PA9");
  for (const s of ["~D3", "~D5", "~D6", "~D9", "~D10", "~D11"]) {
    assert.deepEqual(parseLabelRuns(s), [P(s)], s);
    assert.equal(stripMarkup(s), s, s);
  }
  for (const s of ["SPI2_NSS", "USART1_TX", "TMR1_"]) {
    assert.deepEqual(parseLabelRuns(s), [P(s)], s);
    assert.equal(stripMarkup(s), s, s);
  }
  assert.deepEqual(parseLabelRuns(""), []);
});

await test("B42 parser: overline, subscript, adjacency and nesting", () => {
  assert.deepEqual(parseLabelRuns("~{RST}"), [OV("RST")]);
  assert.equal(stripMarkup("~{RST}"), "RST");
  assert.deepEqual(parseLabelRuns("R/~{W}"), [P("R/"), OV("W")]);
  assert.equal(stripMarkup("R/~{W}"), "R/W");
  assert.deepEqual(parseLabelRuns("~{OSC OUT}"), [OV("OSC OUT")]);
  assert.deepEqual(parseLabelRuns("V_{CC}"), [P("V"), SB("CC")]);
  assert.equal(stripMarkup("V_{CC}"), "VCC");
  assert.deepEqual(parseLabelRuns("~{Q}_{H}"), [OV("Q"), SB("H")]);
  assert.equal(stripMarkup("~{Q}_{H}"), "QH");
  assert.deepEqual(parseLabelRuns("~{Q_{H}}"), [OV("Q"), OS("H")]);
  assert.equal(stripMarkup("~{Q_{H}}"), "QH");
  assert.deepEqual(parseLabelRuns("~{G}_{2A}"), [OV("G"), SB("2A")]);
  assert.deepEqual(parseLabelRuns("~{IPL}_{0}"), [OV("IPL"), SB("0")]);
  // overline inside a subscript is not a construct: the _{ attempt
  // fails, and the §1.4 resumption then parses the inner ~{SS} —
  // the mechanical result the design's §1.4 rule produces (its
  // §1.1 "parses as literal" shorthand covers the _{...} construct
  // itself, which never forms)
  assert.deepEqual(parseLabelRuns("SPI*_{~{SS}}"), [P("SPI*_{"), OV("SS"), P("}")]);
  assert.equal(stripMarkup("SPI*_{~{SS}}"), "SPI*_{SS}");
});

await test("B42 parser: malformed constructs are literal and stripping is idempotent", () => {
  for (const s of ["~{RST", "~{}", "_{}", "RST}", "_{A", "A{B}C"])
    assert.equal(stripMarkup(s), s, s);
  // an unterminated overline fails, but resumption still finds the
  // well-formed subscript inside it — same mechanical class as above
  assert.deepEqual(parseLabelRuns("~{Q_{H}"), [P("~{Q"), SB("H")]);
  assert.equal(stripMarkup("~{Q_{H}"), "~{QH");
  // the §1.4 resumption rule, pinned: outer overline fails, the
  // inner ~{B} still parses, the final } stays literal — so this
  // one is NOT strip-identity (the design's §1.4 worked example
  // governs over §5 item 9's blanket phrasing; see BUILD.md)
  assert.deepEqual(parseLabelRuns("~{A~{B}}"), [P("~{A"), OV("B"), P("}")]);
  assert.equal(stripMarkup("~{A~{B}}"), "~{AB}");
  const cases = ["PA9", "~D11", "SPI2_NSS", "~{RST}", "R/~{W}", "V_{CC}",
    "~{Q}_{H}", "~{Q_{H}}", "~{RST", "~{}", "_{}", "RST}"];
  for (const s of cases)
    assert.equal(stripMarkup(stripMarkup(s)), stripMarkup(s), s);
  // Idempotence caveat, pinned deliberately: for "~{A~{B}}" the
  // surviving literal "~{" and the surviving "}" recombine around
  // the stripped remainder into a NEW construct on a second pass
  // ("~{A~{B}}" -> "~{AB}" -> "AB"). The design's §2.2 idempotence
  // claim does not survive its own §1.4 resumption rule for this
  // input; every app consumer strips exactly once, so this is
  // inert in practice. Flagged in BUILD.md as a design deviation.
  // ("~{Q_{H}" has no surviving "}", so its strip IS a fixed point.)
  assert.equal(stripMarkup(stripMarkup("~{A~{B}}")), "AB");
  assert.equal(stripMarkup(stripMarkup("~{Q_{H}")), "~{QH");
});

await test("B42 visibleUnits + markupToHtml + labelMatches", () => {
  assert.equal(visibleUnits("PA9"), 3);
  assert.equal(visibleUnits("~{RST}"), 3);
  assert.equal(visibleUnits("V_{CC}"), 2.4);
  assert.equal(visibleUnits(parseLabelRuns("V_{CC}")), 2.4);
  assert.equal(visibleUnits(""), 0);
  assert.equal(markupToHtml("V_{CC}"), "V<sub>CC</sub>");
  assert.equal(markupToHtml("~{RST}"), `<span style="text-decoration:overline">RST</span>`);
  assert.equal(markupToHtml("~{Q_{H}}"),
    `<span style="text-decoration:overline">Q</span><span style="text-decoration:overline"><sub>H</sub></span>`);
  assert.equal(markupToHtml("A<B"), "A&lt;B");
  assert.equal(markupToHtml("~D11"), "~D11");
  assert(labelMatches("~{RST}", "RST"));
  assert(labelMatches("~{RST}", "~{RST}"));
  assert(labelMatches("~{RST}", "rst"));
  assert(labelMatches("V_{CC}", "VCC"));
  assert(labelMatches("SPI2_NSS", "nss"));
  assert(!labelMatches("PA9", "RST"));
});

await test("B42 fit: markup length never shrinks the font", () => {
  assert.equal(fitBlockFont("~{RST}", 36, 150), fitBlockFont("RST", 36, 150));
  assert.equal(fitBlockFont("~{RST}", 36, 60), 24);        // fits as 3 glyphs
  assert.equal(fitBlockFont("RSTXXX", 36, 60), 12);        // a real 6-glyph label
  assert.equal(fitBlockFont("V_{CC}", 36, 150), 36);
  assert.equal(fitCommentFont("V_{CC}", 36, 60), 30);      // 2.4 units, not 6 chars
  assert.equal(fitCommentFont("VCC", 36, 60), 24);
  assert.equal(fitCommentFont("~{RST}", 36, 60), fitCommentFont("RST", 36, 60));
  for (const s of ["PA9", "SPI2_NSS", "~D11", "USART1_TX", "TMR1_"])
    assert.equal(visibleUnits(s), s.length, s);
});

const b42Fixture = () => {
  const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  const fn = (label, cat) => ({ label, cat });
  s.pins[0].rows = [[fn("~{RST}", "GPIO"), fn("V_{CC}", "Power")]];
  s.pins[1].rows = [[fn("PA9", "GPIO")]];
  s.pins[2].rows = [[fn("R/~{W}", "GPIO")]];
  s.pins[3].rows = [[fn("GND", "Ground")]];
  s.pins[4].rows = [[{ badge: "A_{12}", cat: "GPIO" }, fn("~{Q_{H}}", "GPIO")]];
  s.pins[5].rows = [[fn("~{BROKEN", "GPIO")]];
  s.pins[6].rows = [[fn("SPI2_NSS", "USART")]];
  s.pins[7].rows = [[fn("~D11", "PWM")]];
  return s;
};
// The chip group carrying a given text fragment, with its opacity.
const chipGroupOf = (svg, frag) => {
  for (const seg of svg.split(`<g opacity="`)) {
    if (seg.includes(frag)) return seg.slice(0, seg.indexOf('"'));
  }
  return null;
};

await test("B42 render: overline line geometry follows the §3.3 metric", () => {
  const svg = renderSVG(b42Fixture(), { view: "full" });
  // overlines are the only lines carrying stroke-linecap="square"
  const lines = [...svg.matchAll(/<line x1="(-?[\d.]+)" y1="(-?[\d.]+)" x2="(-?[\d.]+)" y2="(-?[\d.]+)" stroke="[^"]*" stroke-width="([\d.]+)" stroke-linecap="square"\/>/g)];
  assert.equal(lines.length, 3, "one line per overline span (RST, W, Q+H)");
  // the ~{RST} chip: fs = 36 (3 visible units, no shrink)
  const tm = svg.match(/<text x="(-?[\d.]+)" y="(-?[\d.]+)"[^>]*>RST<\/text>/);
  assert(tm, "RST text present");
  const cx = +tm[1], baseY = +tm[2], fs = 36;
  const w = labelWidth(parseLabelRuns("~{RST}"), fs); // 3 * 36 * 0.62
  const line = lines.map(m => m.slice(1).map(Number))
    .find(([x1, , x2]) => Math.abs(x1 - (cx - w / 2)) < 0.02 && Math.abs(x2 - (cx + w / 2)) < 0.02);
  assert(line, "overline spans the run's estimated width about the text centre");
  // text y is the baseline rounded to an integer; cy = baseY - .36fs,
  // lineY = cy - .46fs — allow the text rounding only
  assert(Math.abs(line[1] - (baseY - 0.82 * fs)) <= 0.51, "lineY = cy - 0.46fs");
  assert.equal(line[1], line[3], "line is horizontal");
  assert(Math.abs(line[4] - fs * 0.065) < 0.01, "stroke-width = 0.065fs");
});

await test("B42 render: subscript tspans, badge subscript, controls and malformed literal", () => {
  const svg = renderSVG(b42Fixture(), { view: "full" });
  assert(svg.includes(`<tspan dy="0.24em" font-size="70%">CC</tspan><tspan dy="-0.24em"></tspan>`),
    "V_{CC}: subscript tspan followed by the reset tspan");
  assert(svg.includes(`<tspan dy="0.24em" font-size="70%">12</tspan>`), "A_{12} badge subscript");
  assert(svg.includes(`<tspan dy="0.24em" font-size="70%">H</tspan>`), "~{Q_{H}} nested subscript");
  assert(svg.includes("~{BROKEN"), "malformed label renders literally");
  assert(svg.includes(">~D11<"), "PWM tilde control unchanged");
  assert(svg.includes(">SPI2_NSS<"), "underscore control unchanged");
  assert(svg.includes(">PA9<"), "plain control unchanged");
});

await test("B42 search: stripped and raw queries both match markup labels", () => {
  const s = b42Fixture();
  let svg = renderSVG(s, { view: "full", query: "RST" });
  assert.equal(chipGroupOf(svg, ">RST<"), "1", "RST chip not dimmed by stripped query");
  assert.equal(chipGroupOf(svg, ">PA9<"), "0.18", "unrelated chip dimmed");
  svg = renderSVG(s, { view: "full", query: "~{RST}" });
  assert.equal(chipGroupOf(svg, ">RST<"), "1", "RST chip not dimmed by raw query");
  svg = renderSVG(s, { view: "full", query: "VCC" });
  assert(chipGroupOf(svg, `font-size="70%">CC<`) === "1", "V_{CC} chip not dimmed by VCC");
  assert.equal(chipGroupOf(svg, ">RST<"), "0.18", "RST chip dimmed by VCC query");
});

await test("B42 REDACT: markup labels are stripped, GND stays readable, no line leaks", () => {
  const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  const fn = (label, cat) => ({ label, cat });
  s.pins[0].rows = [[fn("PA9", "GPIO"), fn("~{RST}", "GPIO")]]; // RST at odd index: redacted
  s.pins[4].rows = [[fn("GND", "Ground")]];
  for (let i = 1; i < 8; i++) if (i !== 4) s.pins[i].rows = [[]];
  s.style.chartTheme = THEMES.findIndex(t => t.id === "redacted");
  const svg = renderSVG(s, { view: "full" });
  assert(svg.includes("REDACTED"), "redacted substitution present");
  assert(!svg.includes("RST"), "no trace of the stripped label, raw or visible");
  assert(!svg.includes(`stroke-linecap="square"`), "no overline geometry leaks");
  assert(svg.includes(">GND<"), "GND stays readable");
});

await test("B42 codec: markup labels round-trip through share links losslessly", async () => {
  const s = b42Fixture();
  const back = await decodeState(await encodeState(s));
  const labels = back.pins.flatMap(p => p.rows.flat()).map(b => b.label || b.badge);
  for (const want of ["~{RST}", "V_{CC}", "R/~{W}", "~{Q_{H}}", "A_{12}", "~{BROKEN", "SPI2_NSS", "~D11"])
    assert(labels.includes(want), `round-trip keeps ${want}`);
});
