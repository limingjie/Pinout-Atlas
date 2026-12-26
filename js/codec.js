// Falstad-style URL sharing, no persistence — the link is the file.
// p3 only (2026-12-22 pre-publication cleanup): compact tuple schema
// -> deflate-raw -> base64url (no padding). p0/p1/p2 links are
// rejected with an explicit old-format error, never silently replaced.
// Tuple: [part, pkg, marking, logo, spec, view, style, flags, sets,
//         pkgCustom, pins, pinNumbers?, subtitle?, image?,
//         pinExtras?, imageExt?]
// Slot 16 (appended 2026-12-22 grip/side-order bundle, omitted when
// absent): sideOrder = [[left pin numbers], [right pin numbers]] —
// the user's row-drag order override for package-defined sides.
// Slot 17 (appended 2026-12-22 gap-total bundle, omitted when no
// pin carries one): gapSet extras = [[pinIndex, rows, pt], ...] —
// per-pin TOTAL gap overrides (replace built-in + user gap).
// Slot 18 (appended 2026-12-22 trailing-gap bundle, omitted when
// neither side has one): gapEnd = [[rows, pt], [rows, pt]] — the
// trailing gap at the END of the Left / Right side (a gap below
// the side's last pin; [0, 0] = none on that side).
// Slot 19 (appended 2026-12-23 gap-duplicate simplification,
// omitted when no pin carries one): gapList extras =
// [[pinIndex, [[rows, pt], ...]], ...] — independent extra gap
// rows before a pin (duplicated gap cards; the chart sums them
// with the pin's main gap, see effGap in data.js).
// Slot 21 (appended 2026-12-23 pin number styles, omitted when
// shown so default links stay byte-identical): pin numbers
// shown/hidden. Originally an index into the four-style list
// (0 circled, 1 none, 2 dots, 3 plain); since the one-toggle
// model (2026-12-24) decode maps the index through
// PIN_NUMS_FROM_SLOT — 0/2/3 -> "shown", 1 -> "hidden" — so old
// links keep the visual result they had, and new links only ever
// write 1 (hidden).
// Slot 22 (appended 2026-12-23 right-side order control;
// DECODE-ONLY since the 2026-12-24 side-order bundle): rightOrder
// index — 1 natural, 2 reverse, the retired editor-only display
// preference for the RIGHT Pins group. unpack passes it through
// canonicalizeState, which migrates it to state.sideDir (reverse
// -> { right: "desc" }); pack never writes it any more. It was
// never slot 16 sideOrder, which records the chart side order
// from row drags and drives the renderer.
// Slot 26 (appended 2026-12-24 side-order bundle, omitted when
// nothing is flipped and no marker is owed): per-side editor
// direction (state.sideDir) as a bitmask — top 1, left 2,
// right 4, bottom 8; a set bit means that side's Pins list reads
// descending. Editor/readout display only; the renderer never
// reads it. A state whose package default was Reverse in the
// retired model (Image packages, odd/even headers) writes slot
// 26 = 0 even when nothing is flipped — a new-semantics marker,
// so a link created after the change is never mistaken for a
// legacy one (a legacy link for such a package, carrying neither
// slot 22 nor slot 26, bakes the old descending default on
// decode; see unpack). When slot 26 forces slots 24/25 to
// exist, they are padded with the class defaults (mask 6, or 15
// for a square-family quad; the class-default orientation
// step) — padding slot 25 with 0 would decode a non-quad part
// as rotated to 0°.
// Slot 27 (appended 2026-12-24 Keep Ratio bundle, omitted when
// on so default links stay byte-identical): the Layout → Pinout
// "Keep Ratio" switch (state.keepRatio — the chart body drawn
// at the package's true L×W). Written only when OFF, as 1;
// absent decodes to the default (on). canonicalizeState coerces
// it off for parts the option cannot apply to (a pin stacking
// over multiple rows, or an Image package), so a link naming
// such a part never carries an effective lie either way.
// Slot 23 (appended 2026-12-23 four-side design v2, omitted when
// absent): sideOrder4, the Pins editor's band order under a
// non-{L,R} side selection, as positional [top, left, right,
// bottom] pin-number arrays.
// Slot 24 (appended 2026-12-23 four-side design v2, omitted when
// the selection is the package-class default — {left, right}, or
// all four for a square-family quad): the side selection as a
// bitmask — top 1, left 2, right 4, bottom 8.
// Slot 20 (appended 2026-12-23 gap mm conversion, omitted when
// no gap exists): gapMm = [gapExtras, gapSetExtras, gapEndPair,
// gapListExtras] — the four gap carriers with their fine offset
// in MILLIMETRES: [[pinIndex, rows, mm], ...],
// [[pinIndex, rows, mm], ...], [[rows, mm], [rows, mm]] or 0,
// [[pinIndex, [[rows, mm], ...]], ...]; a sub-list is 0 when
// empty. Slot 20 supersedes the pt payloads of slots 14 (gap
// part), 17, 18 and 19: new links write gaps ONLY here. The pt
// slots remain decode-only for old links — unpack passes their
// {rows, pt} values through and canonicalizeState converts them
// to mm at the file's own pitch scale, so old links render
// identically.
// Slots 14/15 (appended 2026-12-22 image-gap bundle, omitted when
// empty): pinExtras = [[pinIndex, gapRows, gapPt, numOr0], ...]
// (DECODE-ONLY since the 2026-12-24 pin-number removal: pack
// never writes slot 14 any more — the gap part is legacy since
// slot 20, and the num part is retired with pin-number
// customization; unpack still reads old gap payloads and drops
// the num unread, so old links print true numbers); imageExt =
// [ptX, ptY, linkDataOr0] — precise pt offsets plus the optional
// downscaled image copy that rides in the link when it fits.
// imageExt gained an optional 4th element (2026-12-23): flipY (1 =
// flipped vertically); omitted when false, old 3-element payloads
// still decode. Optional 5th/6th elements (2026-12-23): the
// image's natural pixel size iw, ih — only the aspect is used
// (height-driven Fit in the Image area); omitted when unknown or
// when a 4-element payload already carries everything else. The
// image file NAME is not carried in links
// (JSON/draft only, like the full-resolution bytes). An optional
// 7th element (2026-12-25, image.src) carries the linked source —
// an external HTTPS raster URL or app-relative library/... path;
// when present it is the one image source and no link copy rides,
// and a link carrying it opened in an older build degrades to no
// image, never a crash (the 7-element shape is simply unread).
// Image fit indices (2026-12-23 remap): 0 = stretch (unchanged),
// 1 = fit (was "contain" — same rendering when the transform is
// identity, the only legacy case in the repo; a legacy contain
// link carrying a real transform decodes as "fit" and renders
// fitted, its stored transform ignored), 2 = custom (was
// "cover" — legacy cover links decode as custom, meet-fit).
// Style extension slots 15..21 (appended 2026-12-22 bundle, omitted
// when all default so default-state links are byte-identical to
// before): [subtitleFs(0=42), fontSubtitle(""=Sans), italicMask,
// underlineMask(reserved 0, ignored), markingColor(""=Auto),
// subtitleGap, subtitleBold]. Underline removed 2026-12-22; the slot
// stays so earlier p3 links still decode (mask ignored).
// italic mask bits: title 1, subtitle 2, block 4, spec 8,
// silk 16. Subtitle rides as tuple slot 12, omitted when empty.
// Old links (style length 15, tuple length 11-12) decode with the
// new defaults; new-feature links need the current site.
// Style: [chipW, chipH, leadColor, pkgColor, silkRot, titleFs,
//         blockFs, specFs, silkFs(0=auto), [fontTitle, fontBlock,
//         fontSpec, fontSilk], boldMask, [footPos, legendPos,
//         showSpec], spacing6, footW(0=auto), chartTheme]
// spacing6 = [top, bottom, side, titleGap, footerGap, legendSpecGap]
// Flags: 1 hideFootprint, 2 hideLegend, 8 hidePinBands,
//        16 ep (merged EP/Pin 0 option). Bit 32 was hideBrand;
//        brand is always on now (our IP), bit reserved, ignored.
//        Bit 4 was hideGndPad before the 2026-12-22 merge; pack now
//        sets it as !ep so merged-off with Pin 0 data stays off, while
//        earlier p3 links (bit4 clear, Pin 0 shown) keep appearance.
// chartTheme: index into js/themes.js THEMES (0 = Signature); append only.
// DEFAULT_SETS order, package ids, color names and custom-package
// type order are frozen wire vocabulary — append only (see data.js).
import { DEFAULT_SETS, pkgById } from "./data.js";
import { SIDE_KEYS, ratioCapable } from "./model.js";
import { canonicalizeState, DEFAULT_SPACING, STYLE_DEFAULTS, LINK_SPACING_KEYS, CUSTOM_PKG_TYPES, PIN_NUM_STYLES, PIN_NUMS_FROM_SLOT, isQuadPkg, legacyDefaultOrder, SIDE_DIR_KEYS } from "./format.js";
import { THEMES } from "./themes.js";

const b64url = buf => {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) // chunk: spread overflows on big payloads
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const unb64url = s => {
  if (s.length % 4 === 1) throw new Error("bad base64url length");
  return Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")),
    c => c.charCodeAt(0));
};
const pipe = async (bytes, stream) =>
  new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer();

// Compact packing: tuples instead of objects, set names -> indices,
// default function sets omitted entirely. Input is canonicalized on a
// clone first (unknown categories auto-added, stale EP/pkgCustom
// dropped, duplicate set names rejected) — pack never mutates or
// silently corrupts the caller's state.
const headerTuple = h => [h.rows, h.positions, h.pitch,
  h.kind === "socket" ? 1 : 0, h.numbering === "sequential" ? 1 : 0,
  h.head, h.slot, h.stripW, h.stripH, h.post, h.socketH, h.rowSpacing,
  h.pin1 ? 1 : 0];
// Tab tuple (phase (a2), pkgCustom slot 11): the TO custom's tab
// geometry in the catalogue's field order — [tabW, tabL, tabHole
// (0 = none), tabHoleQ (0 = none), tabSide index into SIDE_KEYS,
// tabPlastic 0/1]. Written only when a tab is declared.
const tabTuple = c => [c.tabW, c.tabL, c.tabHole || 0, c.tabHoleQ || 0,
  SIDE_KEYS.indexOf(c.tabSide || "right"), c.tabPlastic ? 1 : 0];
// The pkgCustom tuple: slots 0-7 are the frozen base (dimensions
// + type index + the retired Auto slot, written 0); slot 8 header,
// 9 legacy sidePins, 10 sidePins4, 11 tab — each optional slot is
// present only up to the last one the custom actually carries,
// with 0 filling any gap, so every pre-(a2) link keeps its shape.
const pkgCustomTuple = c => {
  const t = [c.pins, c.bodyW, c.bodyL, c.span, c.pitch, c.lead,
    CUSTOM_PKG_TYPES.indexOf(c.type), 0];
  const extras = [c.header ? headerTuple(c.header) : 0,
    c.sidePins || 0,
    c.sidePins4 ? SIDE_KEYS.map(k => [...c.sidePins4[k]]) : 0,
    c.tabW ? tabTuple(c) : 0];
  let last = extras.length - 1;
  while (last >= 0 && !extras[last]) last--;
  if (last >= 0) t.push(...extras.slice(0, last + 1));
  return t;
};
// Image config tuple (no bytes): [mode, fit, opacity, scale, offsetX,
// offsetY, rotate, flip, marking, scaleY?] — the optional 10th
// element carries the Custom fit Y scale, written only when it
// differs from scale, so shorter links decode with scaleY = scale.
// Legacy tuples (12/13 elements, written before duplication audit
// #12 removed the vestigial image fields) carried the retired
// showNumbers / leaders / anchors values at [9..11], with scaleY
// at [12]; unpack accepts both shapes and drops the dead three.
const imageTuple = im => !im ? 0 : [
  im.mode === "replace" ? 1 : 0,
  { stretch: 0, fit: 1, custom: 2 }[im.fit], im.opacity, im.scale,
  im.offsetX, im.offsetY, im.rotate, im.flipX ? 1 : 0,
  { over: 0, under: 1, hidden: 2 }[im.marking],
  ...((im.scaleY ?? im.scale) !== im.scale ? [im.scaleY] : []),
];
export function pack(input) {
  const state = canonicalizeState(input);
  const sets = state.sets;
  const isDefaultSets = JSON.stringify(sets) === JSON.stringify(DEFAULT_SETS);
  const libIdx = sets.map(s => DEFAULT_SETS.findIndex(d =>
    d.name === s.name && d.bg === s.bg && d.fg === s.fg));
  const isLibrarySubset = libIdx.every(i => i >= 0);
  const ascending = libIdx.every((v, i) => i === 0 || v > libIdx[i - 1]);
  const libMask = ascending ? -libIdx.reduce((m, i) => m | (1 << i), 0) : null;
  const idx = name => sets.findIndex(s => s.name === name); // canonical: always found
  const st = state.style;
  const maskOf = o => (o.title ? 1 : 0) | (o.subtitle ? 2 : 0) |
    (o.block ? 4 : 0) | (o.spec ? 8 : 0) | (o.silk ? 16 : 0);
  const styleExt = [st.subtitleFs === STYLE_DEFAULTS.subtitleFs ? 0 : st.subtitleFs,
    st.fonts.subtitle === STYLE_DEFAULTS.fonts.subtitle ? "" : st.fonts.subtitle,
    maskOf(st.italic), 0,
    st.markingColor === STYLE_DEFAULTS.markingColor ? "" : st.markingColor,
    st.spacing.subtitleGap, st.bold.subtitle ? 1 : 0];
  // 0/"" = the STYLE_DEFAULTS value (format.js) — elided on the wire
  const styleBase = [st.chipW === STYLE_DEFAULTS.chipW ? 0 : st.chipW,
     st.chipH === STYLE_DEFAULTS.chipH ? 0 : st.chipH,
     st.leadColor === STYLE_DEFAULTS.leadColor ? "" : st.leadColor,
     st.pkgColor === STYLE_DEFAULTS.pkgColor ? "" : st.pkgColor, st.silkRot,
     st.titleFs === STYLE_DEFAULTS.titleFs ? 0 : st.titleFs,
     st.blockFs === STYLE_DEFAULTS.blockFs ? 0 : st.blockFs,
     st.specFs === STYLE_DEFAULTS.specFs ? 0 : st.specFs, st.silkFs || 0,
     [st.fonts.title === STYLE_DEFAULTS.fonts.title ? "" : st.fonts.title,
      st.fonts.block === STYLE_DEFAULTS.fonts.block ? "" : st.fonts.block,
      st.fonts.spec === STYLE_DEFAULTS.fonts.spec ? "" : st.fonts.spec,
      st.fonts.silk === STYLE_DEFAULTS.fonts.silk ? "" : st.fonts.silk],
     (st.bold.title ? 1 : 0) | (st.bold.block ? 2 : 0) |
     (st.bold.spec ? 4 : 0) | (st.bold.silk ? 8 : 0),
     [st.footPos === "right" ? 1 : 0,
      { left: 1, centre: 0, right: 2 }[st.legendPos],
      st.showSpec ? 0 : 1],
     LINK_SPACING_KEYS.every(k => st.spacing[k] === DEFAULT_SPACING[k])
       ? 0 : LINK_SPACING_KEYS.map(k => st.spacing[k]),
     st.footW || 0,
     st.chartTheme];
  const extDefault = styleExt[0] === 0 && styleExt[1] === "" &&
    styleExt[2] === 0 && styleExt[3] === 0 && styleExt[4] === "" &&
    styleExt[5] === DEFAULT_SPACING.subtitleGap && styleExt[6] === 0;
  const tuple = [
    state.part, state.pkg, state.marking, state.logo, state.spec,
    state.view === "no-remap" ? 1 : 0,
    extDefault ? styleBase : [...styleBase, ...styleExt],
    (state.showFootprint ? 0 : 1) | (state.showLegend ? 0 : 2) |
    (state.ep ? 0 : 4) | (state.showPinBands ? 0 : 8) |
    (state.ep ? 16 : 0),
    isDefaultSets ? 0 : libMask !== null && isLibrarySubset ? libMask
      : isLibrarySubset ? libIdx
      : sets.map(s => [s.name, s.bg.slice(1), s.fg.slice(1)]),
    state.pkgCustom ? pkgCustomTuple(state.pkgCustom) : 0,
    state.pins.map(pin => pin.rows.map(row => row.map(b =>
      b.badgeSpacer ? ["", -3] : b.spacer ? 0
      : b.badge ? [b.badge, -1, idx(b.cat)]
      : b.comment ? [b.comment, -2]
      : b.kind === "r" ? [b.label, idx(b.cat), 1] : [b.label, idx(b.cat)]))),
    state.pins.some((p, i) => p.n !== i + 1) ? state.pins.map(p => p.n) : 0,
    ...(state.subtitle || state.image
      ? [state.subtitle || "", ...(state.image ? [imageTuple(state.image)] : [])] : []),
  ];
  // Slot 14 (pinExtras) is decode-only since the pin-number
  // removal (2026-12-24): pack never writes it. The empty list
  // stays so the slot-15 padding below keeps its shape when only
  // imageExt is present.
  const pinExtras = [];
  const im = state.image;
  const imageExt = (() => {
    if (!im || !(im.ptX || im.ptY || im.link || im.flipY || im.src ||
        (im.iw > 0 && im.ih > 0))) return null;
    const out = [im.ptX || 0, im.ptY || 0, im.src ? 0 : im.link || 0];
    if (im.flipY || im.src || (im.iw > 0 && im.ih > 0)) out[3] = im.flipY ? 1 : 0;
    if (im.src || (im.iw > 0 && im.ih > 0)) {
      out[4] = im.iw > 0 ? im.iw : 0;
      out[5] = im.ih > 0 ? im.ih : 0;
    }
    if (im.src) out[6] = im.src; // optional 7th element: linked source
    return out;
  })();
  if (pinExtras.length || imageExt) {
    while (tuple.length < 14) tuple.push(tuple.length === 12 ? "" : 0);
    tuple.push(pinExtras.length ? pinExtras : 0);
    if (imageExt) tuple.push(imageExt);
  }
  if (state.sideOrder) {
    while (tuple.length < 16) tuple.push(tuple.length === 12 ? "" : 0);
    tuple.push(state.sideOrder.map(s => [...s]));
  }
  // Slot 20 (see header): ALL gap carriers in one slot, fine
  // offsets in mm. Slots 17/18/19 are no longer written.
  const gapMmExtras = [], gapSetMmExtras = [], gapListMmExtras = [];
  state.pins.forEach((p, i) => {
    if (p.gap) gapMmExtras.push([i, p.gap.rows || 0, p.gap.mm || 0]);
    if (p.gapSet) gapSetMmExtras.push([i, p.gapSet.rows || 0, p.gapSet.mm || 0]);
    if (p.gapList?.length)
      gapListMmExtras.push([i, p.gapList.map(g => [g.rows || 0, g.mm || 0])]);
  });
  const ge = state.gapEnd;
  const gapEndMm = ge && ge.some(t => t && (t.rows || t.mm))
    ? ge.map(t => t ? [t.rows || 0, t.mm || 0] : [0, 0]) : 0;
  if (gapMmExtras.length || gapSetMmExtras.length || gapEndMm ||
      gapListMmExtras.length) {
    while (tuple.length < 20) tuple.push(tuple.length === 12 ? "" : 0);
    tuple.push([gapMmExtras.length ? gapMmExtras : 0,
                gapSetMmExtras.length ? gapSetMmExtras : 0,
                gapEndMm,
                gapListMmExtras.length ? gapListMmExtras : 0]);
  }
  // Slot 21: pin numbers hidden (omitted when shown, the default —
  // index 1 is "hidden" in PIN_NUM_STYLES, the same slot the old
  // four-style list used for "none").
  if (state.pinNums && state.pinNums !== "shown") {
    while (tuple.length < 21) tuple.push(tuple.length === 12 ? "" : 0);
    tuple.push(PIN_NUM_STYLES.indexOf(state.pinNums));
  }
  // Slot 22 is decode-only legacy now (see header): the retired
  // rightOrder pick is never written — per-side direction rides
  // in slot 26 below. Nothing to emit here; the slot stays 0 in
  // any tuple long enough to reach it, which unpack reads as
  // "absent", exactly as the slot-23/24 writers have always
  // zero-padded it.
  // Slot 23: four-band editor override (sideOrder4) as positional
  // [top, left, right, bottom] pin-number arrays. Appended last,
  // so every link written before this slot existed decodes
  // unchanged and links without a 4-band override stay identical.
  if (state.sideOrder4) {
    while (tuple.length < 23) tuple.push(tuple.length === 12 ? "" : 0);
    tuple.push(SIDE_KEYS.map(
      k => [...(state.sideOrder4[k] || [])]));
  }
  // Slot 24: side selection as a bitmask (top 1, left 2, right 4,
  // bottom 8). canonicalizeState stores a selection only when it
  // differs from the class default ({ left, right }, or all four
  // for a square-family quad), so ordinary links never grow.
  if (state.sides) {
    while (tuple.length < 24) tuple.push(tuple.length === 12 ? "" : 0);
    tuple.push(state.sides.reduce(
      (m, k) => m | ({ top: 1, left: 2, right: 4, bottom: 8 })[k], 0));
  }
  // Slot 25: orientation step index (design v3, rollout zero
  // point). canonicalizeState stores it only when it differs from
  // the package class default (quad 0° = step 0, others 90° =
  // step 1), so ordinary links never grow; the step size (45° vs
  // 90°) is the package's, read back by orientOf in data.js.
  if (state.orient != null) {
    while (tuple.length < 24) tuple.push(tuple.length === 12 ? "" : 0);
    // Slot 24 must hold a VALID side bitmask when slot 25 exists:
    // the CLASS-DEFAULT mask — 15 (all four) for a quad in the
    // square family, 6 ({ left, right }) otherwise — which
    // canonicalize reads back as the field's absence. (A quad's
    // explicit { left, right } writes a real 6 via the slot-24
    // branch above and decodes back as a stored selection.)
    if (tuple.length === 24) tuple.push(
      isQuadPkg(state.pkg, state.pkgCustom) && state.orient % 2 === 0
        ? 15 : 6);
    tuple.push(state.orient);
  }
  // Slot 26: per-side editor direction bitmask (see header).
  // Written when any side is flipped, and as a 0 marker for a
  // state whose package default was Reverse in the retired
  // model — such a package's unflipped link must not be read
  // back as a legacy link (which would bake the old descending
  // default). Slots 24/25, when forced to exist, are padded
  // with the class defaults exactly as the slot-25 writer pads
  // slot 24.
  const sdMask = state.sideDir
    ? SIDE_DIR_KEYS.reduce((m, k, i) =>
        m | (state.sideDir[k] === "desc" ? 1 << i : 0), 0) : 0;
  if (sdMask || legacyDefaultOrder(state) === "reverse") {
    while (tuple.length < 24) tuple.push(tuple.length === 12 ? "" : 0);
    if (tuple.length === 24)
      tuple.push(isQuadPkg(state.pkg, state.pkgCustom) ? 15 : 6);
    if (tuple.length === 25)
      tuple.push(isQuadPkg(state.pkg, state.pkgCustom) ? 0 : 1);
    tuple.push(sdMask);
  }
  // Slot 27: Keep Ratio off (see header). Written only when the
  // canonical state carries it off for a part the construction
  // CAN apply to — the default (on) never grows a link, and a
  // part it cannot apply to (multi-row pins, Image packages)
  // carries off only by coercion: that value is derivable from
  // the part's own data at decode, so the link omits it like
  // every other derivable default and such a part's tuple keeps
  // its earlier length. Slots 24/25, when forced to exist, are
  // padded with the class defaults exactly as the slot-25/26
  // writers pad theirs; slot 26, when forced, is padded with
  // 0 — the new-semantics marker, accurate here because this
  // field flips no side.
  if (state.keepRatio === false && ratioCapable(
      state.pkg === "Custom" ? { img: state.pkgCustom?.type === "IMG" }
        : pkgById(state.pkg), state.pins)) {
    while (tuple.length < 24) tuple.push(tuple.length === 12 ? "" : 0);
    if (tuple.length === 24)
      tuple.push(isQuadPkg(state.pkg, state.pkgCustom) ? 15 : 6);
    if (tuple.length === 25)
      tuple.push(isQuadPkg(state.pkg, state.pkgCustom) ? 0 : 1);
    if (tuple.length === 26) tuple.push(0);
    tuple.push(1);
  }
  // Slot 28: Show Badges off. Written only when off (the
  // default, on, never grows a link), with the same slot
  // padding discipline as slot 27: slots 24/25 padded with
  // the class defaults, slot 26 with 0, slot 27 with 0 (badges
  // off says nothing about Keep Ratio, and 0 there reads back
  // as its default, on).
  if (state.showBadges === false) {
    while (tuple.length < 24) tuple.push(tuple.length === 12 ? "" : 0);
    if (tuple.length === 24)
      tuple.push(isQuadPkg(state.pkg, state.pkgCustom) ? 15 : 6);
    if (tuple.length === 25)
      tuple.push(isQuadPkg(state.pkg, state.pkgCustom) ? 0 : 1);
    if (tuple.length === 26) tuple.push(0);
    if (tuple.length === 27) tuple.push(0);
    tuple.push(1);
  }
  return tuple;
}

const bad = msg => { throw new Error(`This share link is damaged or uses unsupported data (${msg}).`); };
const isNum = v => typeof v === "number" && Number.isFinite(v);

export function unpack(a) {
  if (!Array.isArray(a) || a.length < 11 || a.length > 29) bad("tuple length");
  const [part, pkg, marking, logo, spec, view, style, flags, setsRaw, pkgCustomRaw, pinsRaw, pinNumbers, subtitle, imageRaw, pinExtras, imageExt, sideOrderRaw, gapSetRaw, gapEndRaw, gapListRaw, gapMmRaw, pinNumsRaw, rightOrderRaw, sideOrder4Raw, sidesRaw, orientRaw, sideDirRaw, keepRatioRaw, showBadgesRaw] = a;
  if (pinNumsRaw != null && ![0, 1, 2, 3].includes(pinNumsRaw)) bad("pin number style");
  // Slot 22 may be 0 in a slot-23/24 link: the writers zero-pad up
  // to their slot when no rightOrder was stored. Old links never
  // carry 0 here (slot 22 was only ever written with 1/2), so
  // reading 0 as "absent" changes no old link's meaning.
  if (rightOrderRaw != null && rightOrderRaw !== 0 && ![1, 2].includes(rightOrderRaw)) bad("right order");
  // Slot 26: per-side direction bitmask; 0 is the new-semantics
  // marker (present, nothing flipped) — distinct from absent.
  if (sideDirRaw != null && (!Number.isInteger(sideDirRaw) ||
      sideDirRaw < 0 || sideDirRaw > 15)) bad("side direction");
  // Slot 27: Keep Ratio — 1 = off; absent (or a future writer's
  // 0 padding) = the default, on.
  if (keepRatioRaw != null && ![0, 1].includes(keepRatioRaw)) bad("keep ratio");
  if (showBadgesRaw != null && ![0, 1].includes(showBadgesRaw)) bad("show badges");
  const sideDirFromSlot = sideDirRaw
    ? Object.fromEntries(SIDE_DIR_KEYS.filter((_, i) => sideDirRaw & (1 << i))
        .map(k => [k, "desc"]))
    : undefined;
  if (sidesRaw != null && (!Number.isInteger(sidesRaw) || sidesRaw < 1 || sidesRaw > 15))
    bad("side selection");
  if (orientRaw != null && (!Number.isInteger(orientRaw) || orientRaw < 0 || orientRaw > 7))
    bad("orientation");
  if (subtitle != null && typeof subtitle !== "string") bad("subtitle");
  if (typeof part !== "string" || typeof pkg !== "string" ||
      !Array.isArray(marking) || marking.some(x => typeof x !== "string") ||
      typeof logo !== "string" || typeof spec !== "string") bad("part fields");
  if (view !== 0 && view !== 1) bad("view");
  if (!Number.isInteger(flags) || flags < 0 || flags > 63) bad("flags");
  if (!Array.isArray(style) || ![15, 22].includes(style.length)) bad("style");
  const [chipW, chipH, leadColor, pkgColor, silkRot, titleFs, blockFs, specFs,
    silkFs, fonts, boldMask, layout, spacing6, footW, chartTheme,
    subtitleFs, fontSubtitle, italicMask, underlineMask, markingColor,
    subtitleGap, subtitleBold] = style;
  if (style.length === 22 &&
      (!isNum(subtitleFs) || typeof fontSubtitle !== "string" ||
       !Number.isInteger(italicMask) || italicMask < 0 || italicMask > 31 ||
       !Number.isInteger(underlineMask) || underlineMask < 0 || underlineMask > 31 ||
       typeof markingColor !== "string" ||
       !isNum(subtitleGap) || subtitleGap < 0 ||
       ![0, 1].includes(subtitleBold))) bad("style extension");
  if (![chipW, chipH, silkRot, titleFs, blockFs, specFs, silkFs, footW].every(isNum) ||
      typeof leadColor !== "string" || typeof pkgColor !== "string") bad("style values");
  if (!Array.isArray(fonts) || fonts.length !== 4 || fonts.some(f => typeof f !== "string"))
    bad("fonts");
  if (!Number.isInteger(boldMask) || boldMask < 0 || boldMask > 15) bad("bold mask");
  if (!Array.isArray(layout) || layout.length !== 3 ||
      ![0, 1].includes(layout[0]) || ![0, 1, 2].includes(layout[1]) ||
      ![0, 1].includes(layout[2])) bad("layout");
  if (spacing6 !== 0 && (!Array.isArray(spacing6) || spacing6.length !== 6 ||
      spacing6.some(v => !isNum(v) || v < 0))) bad("spacing");
  if (!Number.isInteger(chartTheme) || chartTheme < 0 || chartTheme >= THEMES.length)
    bad(`chart theme ${chartTheme} is not supported`);

  let sets;
  if (setsRaw === 0) sets = structuredClone(DEFAULT_SETS);
  else if (typeof setsRaw === "number") {
    if (!Number.isInteger(setsRaw) || setsRaw >= 0 ||
        (-setsRaw) >= (1 << DEFAULT_SETS.length)) bad("set mask");
    sets = DEFAULT_SETS.filter((_, i) => (-setsRaw) & (1 << i)).map(s => structuredClone(s));
  } else if (Array.isArray(setsRaw) && setsRaw.length && setsRaw.every(x => Number.isInteger(x))) {
    if (setsRaw.some(i => i < 0 || i >= DEFAULT_SETS.length)) bad("set index out of range");
    if (new Set(setsRaw).size !== setsRaw.length) bad("duplicate set index");
    sets = setsRaw.map(i => structuredClone(DEFAULT_SETS[i]));
  } else if (Array.isArray(setsRaw) && setsRaw.length &&
             setsRaw.every(x => Array.isArray(x) && x.length === 3)) {
    sets = setsRaw.map(([name, bg, fg]) => {
      if (typeof name !== "string" || !name ||
          !/^[0-9a-f]{6}$/i.test(bg) || !/^[0-9a-f]{6}$/i.test(fg)) bad("custom set");
      return { name, bg: "#" + bg.toLowerCase(), fg: "#" + fg.toLowerCase() };
    });
  } else bad("sets");

  let pkgCustom;
  if (pkgCustomRaw !== 0) {
    if (!Array.isArray(pkgCustomRaw) || ![8, 9, 10, 11, 12].includes(pkgCustomRaw.length) ||
        pkgCustomRaw.slice(0, 6).some((v, i) => !isNum(v) ||
          // Slot 5 (lead) may be 0 for IMG only — no leads there.
          (i === 5 && CUSTOM_PKG_TYPES[pkgCustomRaw[6]] === "IMG" ? v < 0 : v <= 0)) ||
        !Number.isInteger(pkgCustomRaw[6]) || pkgCustomRaw[6] < 0 ||
        pkgCustomRaw[6] >= CUSTOM_PKG_TYPES.length ||
        !Number.isInteger(pkgCustomRaw[7]) || pkgCustomRaw[7] < 0 || pkgCustomRaw[7] > 31)
      bad("custom package");
    // Slot 7 (the old Auto bitmask) is validated above and then
    // dropped — the field is retired, links carrying it still load.
    pkgCustom = { pins: pkgCustomRaw[0], bodyW: pkgCustomRaw[1], bodyL: pkgCustomRaw[2],
      span: pkgCustomRaw[3], pitch: pkgCustomRaw[4], lead: pkgCustomRaw[5],
      type: CUSTOM_PKG_TYPES[pkgCustomRaw[6]] };
    if (pkgCustomRaw[9] != null && pkgCustomRaw[9] !== 0) {
      // Legacy two-side form (links written before the unified
      // side model): canonicalizeState converts it to sidePins4
      // with top/bottom empty — the identical assignment.
      const sp = pkgCustomRaw[9];
      if (!Array.isArray(sp) || sp.length !== 2 ||
          sp.some(s => !Array.isArray(s) || s.some(n => !Number.isInteger(n) || n < 1)))
        bad("sidePins");
      pkgCustom.sidePins = sp;
    }
    if (pkgCustomRaw[10] != null) {
      const b = pkgCustomRaw[10];
      if (!Array.isArray(b) || b.length !== 4 ||
          b.some(s => !Array.isArray(s) || s.some(n => !Number.isInteger(n) || n < 1)) ||
          new Set(b.flat()).size !== b.flat().length)
        bad("sidePins4");
      pkgCustom.sidePins4 = { top: b[0], left: b[1], right: b[2], bottom: b[3] };
    }
    if (pkgCustomRaw[11] != null && pkgCustomRaw[11] !== 0) {
      // Tab tuple (phase (a2)): [tabW, tabL, tabHole, tabHoleQ,
      // tabSide index, tabPlastic] — canonicalizeState validates
      // the values and applies the TO-only rule.
      const t = pkgCustomRaw[11];
      if (!Array.isArray(t) || t.length !== 6 ||
          t.slice(0, 4).some(v => !isNum(v) || v < 0) ||
          !Number.isInteger(t[4]) || t[4] < 0 || t[4] > 3 ||
          (t[5] !== 0 && t[5] !== 1))
        bad("tab");
      pkgCustom.tabW = t[0]; pkgCustom.tabL = t[1];
      if (t[2]) pkgCustom.tabHole = t[2];
      if (t[3]) pkgCustom.tabHoleQ = t[3];
      pkgCustom.tabSide = SIDE_KEYS[t[4]];
      if (t[5]) pkgCustom.tabPlastic = true;
    }
    if (pkgCustomRaw[8]) {
      const h = pkgCustomRaw[8];
      if (!Array.isArray(h) || h.length !== 13 || h.some(v => !isNum(v))) bad("header");
      pkgCustom.header = { rows: h[0], positions: h[1], pitch: h[2],
        kind: h[3] ? "socket" : "header",
        numbering: h[4] ? "sequential" : "odd-even",
        head: h[5], slot: h[6], stripW: h[7], stripH: h[8], post: h[9],
        socketH: h[10], rowSpacing: h[11], pin1: !!h[12] };
    }
  }

  if (!Array.isArray(pinsRaw) || !pinsRaw.length) bad("pins");
  if (pinNumbers !== 0 && pinNumbers != null &&
      (!Array.isArray(pinNumbers) || pinNumbers.length !== pinsRaw.length ||
       pinNumbers.some(n => !Number.isInteger(n) || n < 0))) bad("pin numbers");
  const setName = i => {
    if (!Number.isInteger(i) || i < 0 || i >= sets.length) bad("block set index out of range");
    return sets[i].name;
  };
  const pins = pinsRaw.map((rowsRaw, pi) => {
    if (!Array.isArray(rowsRaw)) bad("pin rows");
    return { n: pinNumbers ? pinNumbers[pi] : pi + 1,
      rows: rowsRaw.map(rowRaw => {
        if (!Array.isArray(rowRaw)) bad("row");
        return rowRaw.map(b => {
          if (b === 0) return { spacer: true };
          if (!Array.isArray(b) || typeof b[0] !== "string" || !Number.isInteger(b[1]))
            bad("block");
          if (b[1] === -3) return { badgeSpacer: true };
          if (b[1] === -1) return { badge: b[0], cat: setName(b[2]) };
          if (b[1] === -2) return { comment: b[0] };
          if (b[1] < 0) bad("block type");
          if (b[2] != null && b[2] !== 1) bad("block kind");
          return b[2] ? { label: b[0], cat: setName(b[1]), kind: "r" }
                      : { label: b[0], cat: setName(b[1]) };
        });
      }) };
  });

  // Slots 14/15: per-pin gap extras (legacy) + image pt offsets/
  // link copy. The entry's 4th element was the custom display
  // number — still shape-validated, but dropped unread since the
  // pin-number removal (2026-12-24): old links print true numbers.
  if (pinExtras != null && pinExtras !== 0) {
    if (!Array.isArray(pinExtras)) bad("pin extras");
    for (const e of pinExtras) {
      if (!Array.isArray(e) || e.length !== 4 || !Number.isInteger(e[0]) ||
          e[0] < 0 || e[0] >= pins.length ||
          !Number.isInteger(e[1]) || e[1] < 0 || e[1] > 99 ||
          !isNum(e[2]) || Math.abs(e[2]) > 400 ||
          !(e[3] === 0 || (typeof e[3] === "string" && e[3].length <= 3)))
        bad("pin extras");
      if (e[1] || e[2]) pins[e[0]].gap = { rows: e[1], pt: e[2] };
    }
  }
  // Slot 17: per-pin total gap overrides (kept even at 0/0 — zero
  // suppresses a package built-in gap for that pin).
  if (gapSetRaw != null && gapSetRaw !== 0) {
    if (!Array.isArray(gapSetRaw)) bad("gap set extras");
    for (const e of gapSetRaw) {
      if (!Array.isArray(e) || e.length !== 3 || !Number.isInteger(e[0]) ||
          e[0] < 0 || e[0] >= pins.length ||
          !Number.isInteger(e[1]) || e[1] < 0 || e[1] > 99 ||
          !isNum(e[2]) || Math.abs(e[2]) > 400)
        bad("gap set extras");
      pins[e[0]].gapSet = { rows: e[1], pt: e[2] };
    }
  }
  // Slot 18: trailing gaps at the end of the Left / Right side.
  let gapEnd;
  if (gapEndRaw != null && gapEndRaw !== 0) {
    if (!Array.isArray(gapEndRaw) || gapEndRaw.length !== 2 ||
        gapEndRaw.some(t => !Array.isArray(t) || t.length !== 2 ||
          !Number.isInteger(t[0]) || t[0] < 0 || t[0] > 99 ||
          !isNum(t[1]) || Math.abs(t[1]) > 400))
      bad("gap end");
    gapEnd = gapEndRaw.map(t => (t[0] || t[1]) ? { rows: t[0], pt: t[1] } : null);
    if (!gapEnd.some(Boolean)) gapEnd = undefined;
  }
  // Slot 19: independent extra gap rows before a pin (duplicated
  // gap cards), each entry its own {rows, pt}; zero entries drop.
  if (gapListRaw != null && gapListRaw !== 0) {
    if (!Array.isArray(gapListRaw)) bad("gap list extras");
    for (const e of gapListRaw) {
      if (!Array.isArray(e) || e.length !== 2 || !Number.isInteger(e[0]) ||
          e[0] < 0 || e[0] >= pins.length || !Array.isArray(e[1]) ||
          e[1].some(g => !Array.isArray(g) || g.length !== 2 ||
            !Number.isInteger(g[0]) || g[0] < 0 || g[0] > 99 ||
            !isNum(g[1]) || Math.abs(g[1]) > 400))
        bad("gap list extras");
      const list = e[1].filter(g => g[0] || g[1])
        .map(g => ({ rows: g[0], pt: g[1] }));
      if (list.length) pins[e[0]].gapList = list;
    }
  }
  // Slot 20: ALL gap carriers with mm fine offsets (see header).
  // Applied after the legacy pt slots, so it supersedes them when
  // a payload somehow carries both; canonicalizeState validates
  // the mm magnitudes against the part's pitch scale.
  if (gapMmRaw != null && gapMmRaw !== 0) {
    if (!Array.isArray(gapMmRaw) || gapMmRaw.length !== 4) bad("gap mm extras");
    const [gGap, gSet, gEnd, gList] = gapMmRaw;
    const pair = e => Array.isArray(e) && e.length === 2 &&
      Number.isInteger(e[0]) && e[0] >= 0 && e[0] <= 99 &&
      isNum(e[1]) && Math.abs(e[1]) <= 400;
    const ext = x => x === 0 || (Array.isArray(x) && x.every(e =>
      Array.isArray(e) && e.length === 3 && Number.isInteger(e[0]) &&
      e[0] >= 0 && e[0] < pins.length && pair([e[1], e[2]])));
    if (!ext(gGap) || !ext(gSet) ||
        !(gEnd === 0 || (Array.isArray(gEnd) && gEnd.length === 2 &&
          gEnd.every(pair))) ||
        !(gList === 0 || (Array.isArray(gList) && gList.every(e =>
          Array.isArray(e) && e.length === 2 && Number.isInteger(e[0]) &&
          e[0] >= 0 && e[0] < pins.length && Array.isArray(e[1]) &&
          e[1].every(pair)))))
      bad("gap mm extras");
    if (gGap) for (const e of gGap)
      if (e[1] || e[2]) pins[e[0]].gap = { rows: e[1], mm: e[2] };
    if (gSet) for (const e of gSet)
      pins[e[0]].gapSet = { rows: e[1], mm: e[2] };
    if (gEnd) {
      const m = gEnd.map(t => (t[0] || t[1]) ? { rows: t[0], mm: t[1] } : null);
      if (m.some(Boolean)) gapEnd = m;
    }
    if (gList) for (const e of gList) {
      const list = e[1].filter(g => g[0] || g[1])
        .map(g => ({ rows: g[0], mm: g[1] }));
      if (list.length) pins[e[0]].gapList = list;
    }
  }
  // Slot 16: user side-order override for package-defined sides.
  let sideOrder;
  if (sideOrderRaw != null && sideOrderRaw !== 0) {
    if (!Array.isArray(sideOrderRaw) || sideOrderRaw.length !== 2 ||
        sideOrderRaw.some(s => !Array.isArray(s) ||
          s.some(n => !Number.isInteger(n) || n < 1)) ||
        new Set([...sideOrderRaw[0], ...sideOrderRaw[1]]).size !==
          sideOrderRaw[0].length + sideOrderRaw[1].length)
      bad("side order");
    sideOrder = sideOrderRaw;
  }
  // Slot 23: four-band override, positional [top, left, right,
  // bottom] on the wire, keyed object in state (canonicalizeState
  // re-validates the shape).
  let sideOrder4;
  if (sideOrder4Raw != null && sideOrder4Raw !== 0) {
    if (!Array.isArray(sideOrder4Raw) || sideOrder4Raw.length !== 4 ||
        sideOrder4Raw.some(s => !Array.isArray(s) ||
          s.some(n => !Number.isInteger(n) || n < 1)) ||
        new Set(sideOrder4Raw.flat()).size !==
          sideOrder4Raw.reduce((a, s) => a + s.length, 0))
      bad("side order 4");
    sideOrder4 = { top: sideOrder4Raw[0], left: sideOrder4Raw[1],
                   right: sideOrder4Raw[2], bottom: sideOrder4Raw[3] };
  }
  // Slot 24: side selection bitmask (validated above); the
  // class-default mask (6 = { left, right }, or 15 = all four for
  // a square-family quad) decodes to "absent" in
  // canonicalizeState, exactly like a pre-slot-24 link. Any other
  // mask is a stored selection, honoured as stored — including 6
  // on a square-family quad, where it is an explicit { left,
  // right } the user chose.
  const sides = sidesRaw
    ? SIDE_KEYS.filter(
        k => sidesRaw & ({ top: 1, left: 2, right: 4, bottom: 8 })[k])
    : undefined;
  let imgPt = { ptX: 0, ptY: 0 }, imgLink = null, imgFlipY = false,
      imgDims = { iw: 0, ih: 0 }, imgSrc = "";
  if (imageExt != null && imageExt !== 0) {
    if (!Array.isArray(imageExt) || ![3, 4, 6, 7].includes(imageExt.length) ||
        !isNum(imageExt[0]) || !isNum(imageExt[1]) ||
        !(imageExt[2] === 0 || typeof imageExt[2] === "string") ||
        (imageExt[3] != null && ![0, 1].includes(imageExt[3])) ||
        (imageExt.length === 6 &&
          !(isNum(imageExt[4]) && imageExt[4] > 0 &&
            isNum(imageExt[5]) && imageExt[5] > 0)) ||
        (imageExt.length === 7 &&
          !(isNum(imageExt[4]) && imageExt[4] >= 0 &&
            isNum(imageExt[5]) && imageExt[5] >= 0 &&
            typeof imageExt[6] === "string" && imageExt[6])))
      bad("image extension");
    imgPt = { ptX: imageExt[0], ptY: imageExt[1] };
    imgLink = imageExt[2] || null;
    imgFlipY = !!imageExt[3];
    if (imageExt.length === 6) imgDims = { iw: imageExt[4], ih: imageExt[5] };
    if (imageExt.length === 7) {
      if (imageExt[4] > 0 && imageExt[5] > 0)
        imgDims = { iw: imageExt[4], ih: imageExt[5] };
      imgSrc = imageExt[6];
      imgLink = null; // src is the one source; no embedded copy rides
    }
  }

  let image = null;
  if (imageRaw != null && imageRaw !== 0) {
    const im = imageRaw;
    if (!Array.isArray(im) || ![9, 10, 12, 13].includes(im.length) ||
        ![0, 1].includes(im[0]) || ![0, 1, 2].includes(im[1]) ||
        im.slice(2, 7).some(v => !isNum(v)) ||
        ![0, 1].includes(im[7]) || ![0, 1, 2].includes(im[8]) ||
        (im.length === 10 && !isNum(im[9])) ||
        (im.length === 13 && !isNum(im[12]))) bad("image");
    // Legacy lengths (12/13): elements [9..11] are the retired
    // showNumbers / leaders / anchors values — accepted and
    // dropped unread (duplication audit #12); scaleY sits at
    // [12] there, at [9] in the current 10-element shape.
    // Full-resolution bytes never travel in the link. A small copy
    // may ride in slot 15 (image.link): the recipient's chart shows
    // it; with no copy, data stays empty and the chart simply shows
    // no image (there is no missing placeholder). The stored mode
    // is ignored by canonicalizeState — mode is derived from the
    // package (Image type = area, anything else = overlay).
    image = { mode: im[0] ? "replace" : "overlay",
      fit: ["stretch", "fit", "custom"][im[1]], opacity: im[2],
      scale: im[3], scaleY: im.length === 13 ? im[12]
        : im.length === 10 ? im[9] : im[3],
      offsetX: im[4], offsetY: im[5], rotate: im[6],
      flipX: !!im[7], flipY: imgFlipY,
      marking: ["over", "under", "hidden"][im[8]],
      ptX: imgPt.ptX, ptY: imgPt.ptY, link: imgLink,
      iw: imgDims.iw, ih: imgDims.ih, src: imgSrc || undefined,
      data: imgSrc ? "" : imgLink || "" };
  } else if (imgLink || imgSrc || imgPt.ptX || imgPt.ptY || imgDims.iw) bad("image extension without image");
  const maskObj = m => ({ title: !!(m & 1), subtitle: !!(m & 2),
    block: !!(m & 4), spec: !!(m & 8), silk: !!(m & 16) });
  const out = canonicalizeState({
    part, subtitle: subtitle || "", pkg, marking, logo, spec, view: view ? "no-remap" : "full",
    style: { chipW: chipW || STYLE_DEFAULTS.chipW, chipH: chipH || STYLE_DEFAULTS.chipH,
      leadColor: leadColor || STYLE_DEFAULTS.leadColor, pkgColor: pkgColor || STYLE_DEFAULTS.pkgColor,
      markingColor: markingColor || STYLE_DEFAULTS.markingColor, silkRot,
      titleFs: titleFs || STYLE_DEFAULTS.titleFs, subtitleFs: subtitleFs || STYLE_DEFAULTS.subtitleFs,
      blockFs: blockFs || STYLE_DEFAULTS.blockFs, specFs: specFs || STYLE_DEFAULTS.specFs,
      silkFs: silkFs || undefined,
      fonts: { title: fonts[0] || STYLE_DEFAULTS.fonts.title, subtitle: fontSubtitle || STYLE_DEFAULTS.fonts.subtitle,
               block: fonts[1] || STYLE_DEFAULTS.fonts.block,
               spec: fonts[2] || STYLE_DEFAULTS.fonts.spec, silk: fonts[3] || STYLE_DEFAULTS.fonts.silk },
      bold: { title: !!(boldMask & 1), subtitle: !!subtitleBold,
              block: !!(boldMask & 2),
              spec: !!(boldMask & 4), silk: !!(boldMask & 8) },
      italic: maskObj(italicMask || 0), // underlineMask ignored (removed)
      footPos: layout[0] ? "right" : "left",
      legendPos: ["centre", "left", "right"][layout[1]],
      showSpec: !layout[2],
      spacing: spacing6 === 0 && subtitleGap == null ? undefined
        : { ...(spacing6 === 0 ? {} :
              Object.fromEntries(LINK_SPACING_KEYS.map((k, i) => [k, spacing6[i]]))),
            ...(subtitleGap != null ? { subtitleGap } : {}) },
      footW: footW || undefined, chartTheme },
    showFootprint: !(flags & 1), showLegend: !(flags & 2),
    // legacy bit 4 (hideGndPad) merges into ep via canonicalizeState
    showGndPad: !(flags & 4), showPinBands: !(flags & 8),
    ep: !!(flags & 16), // bit 32 (old hideBrand) ignored: brand always on
    pinNums: PIN_NUMS_FROM_SLOT[pinNumsRaw || 0],
    keepRatio: keepRatioRaw ? false : undefined,
    showBadges: showBadgesRaw ? false : undefined,
    rightOrder: rightOrderRaw ? ["natural", "reverse"][rightOrderRaw - 1] : undefined,
    sideDir: sideDirFromSlot,
    sets, pkgCustom, pins, image, sideOrder, sideOrder4, sides,
    orient: orientRaw ?? undefined, gapEnd,
  });
  // Legacy link (no slot 26) with NO explicit slot 22, for a
  // package whose retired-model default was Reverse (Image
  // packages, odd/even headers): the old site opened such a
  // link with the RIGHT group descending, so bake that side —
  // the link opens with the editor order it was created with.
  // An explicit slot 22 was already migrated by
  // canonicalizeState above, and a current link for such a
  // package always carries the slot-26 marker, so neither
  // reaches this branch. (JSON files deliberately never bake:
  // canonicalizeState alone handles them.)
  if (sideDirRaw == null && !rightOrderRaw && !out.sideDir &&
      legacyDefaultOrder(out) === "reverse")
    out.sideDir = { right: "desc" };
  return out;
}

export async function encodeState(state) {
  if (typeof CompressionStream === "undefined")
    throw new Error("This browser cannot create share links (no CompressionStream). Download the JSON instead.");
  const json = new TextEncoder().encode(JSON.stringify(pack(state)));
  const packed = await pipe(json, new CompressionStream("deflate-raw"));
  return "p3." + b64url(packed);
}
export async function decodeState(fragment) {
  const text = String(fragment).trim();
  const old = /^#?(p[012])\./.exec(text);
  if (old)
    throw new Error(`This link uses the old ${old[1]} format from before the ` +
      "format cleanup and can't be opened. Ask for a new link or the JSON file.");
  const m = /^#?p3\.([A-Za-z0-9\-_]+)$/.exec(text);
  if (!m) throw new Error("That link is not a Pinout Atlas share link.");
  let data;
  try {
    const raw = await pipe(unb64url(m[1]), new DecompressionStream("deflate-raw"));
    data = JSON.parse(new TextDecoder().decode(raw));
  } catch { bad("payload does not decode"); }
  return unpack(data);
}
