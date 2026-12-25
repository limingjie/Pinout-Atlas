# Data formats: share link `#p3.…` and JSON v1

Latest format everywhere (2026-12-22 pre-publication cleanup, user
approved). There is exactly one link format and one file format:

- **Share link** `#p3.…` — the whole pinout in the URL fragment.
- **JSON v1** — Download JSON / Open JSON (file picker or drag-drop),
  and the library submission format in `library/`.

Old `p0.`/`p1.`/`p2.` links and unversioned JSON are **not** opened;
they produce an explicit old-format error instead of silently showing
something else. The only compatibility shim is a one-time migration
of a pre-cleanup browser draft (`localStorage "draft"` → `"draftV3"`)
so work in progress is not lost; it is not a file/link format.

`js/format.js` is the one format layer: `canonicalizeState()` validates
and normalizes editor state, `toJsonV1()`/`fromJsonV1()` convert files,
`js/codec.js` packs/unpacks links. Canonicalization auto-adds a
function set for any category the pins use that is not in `sets`
(library colours for predefined names, grey otherwise), clears a
stale EP flag / stale `pkgCustom`, normalizes colours to lowercase
`#rrggbb`, and rejects duplicate set names, duplicate pin numbers,
unknown packages and other unrecoverable problems with human-readable
errors. Packing never mutates the caller's state.

## Share link (`#p3.…`)

`#p3.` + base64url(deflate-raw(UTF-8(JSON(tuple)))) — no padding.
Deflate-raw is the compression inside zip, without the zip container,
via the browser's built-in `CompressionStream`.

```
[part, pkg, marking, logo, spec,
 view,          // 0 = Full, 1 = No Remapping
 style,         // 15 slots, below
 flags,         // 1 hideFootprint, 2 hideLegend, 4 = !ep (legacy
                // hideGndPad, merged 2026-12-22), 8 hidePinBands,
                // 16 ep (Show Exposed Pad EP/Pin 0), 32 reserved (was hideBrand; brand always on, ignored)
 sets,          // 0 = DEFAULT_SETS, negative = library bitmask,
                // [indices] = library subset in order,
                // [[name, bg, fg], …] = custom (no '#')
 pkgCustom,     // 0, or [pins, bodyW, bodyL, span, pitch, lead,
                // typeIndex, autoMask]
 pins,          // rows of blocks, below
 pinNumbers,    // 0 if sequential from 1, else [n, …] (Pin 0, gaps,
                // greyed beyond-count pins)
 subtitle?]     // chart subtitle, omitted when empty
```

Style slots:

```
[chipW, chipH, leadColor, pkgColor, silkRot,
 titleFs, blockFs, specFs, silkFs,       // 0 = v1 default; silkFs 0 = auto
 [fontTitle, fontBlock, fontSpec, fontSilk],  // "" = v1 default
 boldMask,                               // 1 title, 2 block, 4 spec, 8 silk
 [footPos, legendPos, showSpec],         // footPos 0 left/1 right,
                                         // legendPos 0 centre/1 left/2 right,
                                         // showSpec 0 shown/1 hidden
 spacing6,                               // 0 = defaults, else
                                         // [top, bottom, side, titleGap,
                                         //  footerGap, legendSpecGap]
 footW,                                  // 0 = auto (content width / 6)
 chartTheme,                             // index into js/themes.js THEMES (0 = Signature)
 // extension slots 15-21, omitted when all default:
 subtitleFs, fontSubtitle,               // 0 = 42, "" = Sans
 italicMask, underlineMask(reserved 0),  // italic bits 1 title, 2 subtitle, 4 block, 8 spec, 16 silk; underline removed, slot ignored
 markingColor,                           // "" = Auto
 subtitleGap, subtitleBold]              // 20 default; 0/1
```

Read-only share link: same fragment with `?view=readonly` before it;
the fragment itself is identical to the editor link.

v1 defaults: blocks 150×50, lead Silver, package Black, marking
Mono 90° CW auto-size, Title Sans 100 Bold, Block Mono 36 Bold, Spec
Sans 36 Bold, Subtitle Sans 42 regular, marking Auto, spacing 50/50/50/50/50/25 + subtitleGap 20. Bold mask and `silkRot` are
explicit effective values (all-regular and silk 0° survive links).

A pin is an array of rows; a row is an array of blocks (badges first,
at most one comment last):

| Block | Encoding |
|---|---|
| function | `["PD1", setIndex]`; `["URX_", setIndex, 1]` = dashed/remap |
| badge | `["IO", -1, setIndex]` (colour from its set) |
| comment | `["2.7-5.5V", -2]` |
| spacer | `0` |
| badge spacer | `["", -3]` |

Decoding validates the whole tuple (lengths, ranges, set indices,
custom-package type/auto, pin numbers, chartTheme) and rejects
damaged payloads with a "damaged or uses unsupported data" error.
Example: the full CH32V003J4M6 chart is a ~642-character link.

**Frozen wire vocabulary:** `DEFAULT_SETS` order/names/colours,
package ids, lead/package colour names and custom-package type order
(`SOIC, DIP, QFN, SOT`) are encoded by index/mask/name. Append only;
never reorder, rename or recolour. A future breaking change gets a
new prefix (`p4.`) and, pre-publication, may again drop the old one
only with explicit user approval and an explicit old-link error.

Viewer state is never in the link or JSON: highlight query, panel /
Read-Only, editor theme, accordion step, caret, undo history.
`meta` (below) is JSON-only and is not carried by share links.

## JSON v1

```json
{
  "format": "pinout-atlas",
  "version": 1,
  "meta": { "author": "", "source": "", "license": "", "notes": "" },
  "part": "CH32V003J4M6", "subtitle": "", "pkg": "SOP-8", "pkgCustom": null,
  "marking": ["CH32V003", "J4M6"], "logo": "WCH", "spec": "...",
  "view": "full", "ep": false,
  "display": { "footprint": true, "legend": true, "spec": true,
               "pinBands": true, "pinNums": "circled" },
  "style": {
    "chipW": 150, "chipH": 50, "leadColor": "Silver", "pkgColor": "Black",
    "markingColor": "Auto", "silkRot": 90,
    "fonts": { "title": "Sans", "subtitle": "Sans", "block": "Mono", "spec": "Sans", "silk": "Mono" },
    "fontSizes": { "title": 100, "subtitle": 42, "block": 36, "spec": 36, "silk": null },
    "bold": { "title": true, "subtitle": false, "block": true, "spec": true, "silk": false },
    "italic": { "title": false, "subtitle": false, "block": false, "spec": false, "silk": false },
    "footPos": "left", "legendPos": "centre", "footW": null,
    "spacing": { "top": 50, "bottom": 50, "side": 50, "titleGap": 50,
                 "footerGap": 50, "legendSpecGap": 25, "subtitleGap": 20 },
    "chartTheme": 0
  },
  "sets": [ { "name": "GPIO", "bg": "#1e9bf0", "fg": "#ffffff" } ],
  "pins": [ { "n": 1, "rows": [ [ { "badge": "IO", "cat": "GPIO" },
                                  { "label": "PA0", "cat": "GPIO" } ] ] } ]
}
```

Sequence: **array order is the sequence at every layer** (accepted
2026-12-22; there are no explicit `order`/`priority` fields — one
source of truth, hand-editing priority means moving the element).
The writer and canonicalizer never sort `sets`, `pins`, `rows` or
blocks, and a shuffled file round-trips byte-identical
(regression-tested):

| Layer | Sequence means | Direction |
|---|---|---|
| `sets[]` | Legend priority | first = legend first |
| `pins[]` | Physical pin; `n` is identity (0 = EP) | array order irrelevant, preserved as written |
| `pins[].rows[]` | Stacking within the pin | first = top row |
| blocks in a row | Outward from the IC body | first = nearest the body |
| badges | Badge column, outward (A before IO) | first = nearest the body; badges are blocks, no separate layer |

Call it **rows** (`pins[].rows`); "funcs" would blur row vs function
block. The same order rule holds inside share links (sets, rows and
blocks are packed in array order).

Rules:

- `version` pins the defaults table above. Changing a default bumps
  the version or migrates the in-repo examples in the same change.
- Sparse files are accepted on import (omitted = v1 default, e.g. a
  hand-written submission needs only `format`, `version`, `part`,
  `pkg`, `pins`). The Download JSON writer always emits the full
  canonical form with stable key order, so download → open → download
  is byte-identical, and every part file in `library/` is already
  canonical (enforced by tests).
- `meta` is optional, renderer-ignored and preserved on round-trip;
  extra keys are allowed inside `meta` only. Unknown fields anywhere
  else are rejected as likely typos.
- `display.pinNums` is the pin-number switch, one option for
  every package type: `"shown"` (default) or `"hidden"`. The user
  never picks a style — placement follows the edge's lead: the
  number sits on the lead where the package draws leads, and in
  a circle + leader line where it does not (perimeter fanout,
  headers, Image parts). `"hidden"` draws no numbers or leaders
  and reclaims the number slot in the layout: the QFN/QFP fanout
  zone, the header/Image number column and the top/bottom band
  slot collapse instead of standing empty (on-lead numbers on
  the left/right bands never took extra space, so 2-sided L/R
  layouts do not change). Pin 0 follows the same switch;
  every pin prints its true number (no unnumbered exception).
  Legacy values
  from the retired four-style control migrate on load:
  `"circled"` / `"dots"` / `"plain"` read as `"shown"`, `"none"`
  as `"hidden"`. Share links carry it in codec slot 21 (omitted
  when `"shown"`; the slot's legacy indices 0/2/3 decode as
  `"shown"`, 1 as `"hidden"`).
- `display.keepRatio` is the Keep Ratio switch (Layout → Pinout):
  `true` (default) draws the chart body at the package's true
  Length × Width — one mm scale, k = row pitch ÷ pitch in mm,
  pin anchors at their physical slots centred per side, the
  exposed pad unchanged, gaps at true size, diamond poses the
  same rectangle rotated. `false` draws the historic stack-built
  body. The option cannot apply where a pin stacks over multiple
  rows (the remapping class — in the library, CH32V003F4P6 and
  CH32V003J4M6) or to an Image package (its body is the photo
  area, already exact): the verdict is computed from the part's
  own data (`ratioCapable` in js/model.js), the Layout switch
  renders disabled for such a part, and a file or link carrying
  `true` for one loads with it coerced to `false`. Share links
  carry it in codec slot 27 (written only when `false`, as 1;
  absent = the default `true`, so earlier links load with the
  ratio applied).
- `pkgCustom` is an object only when `pkg` is `"Custom"`, else `null`.
  Custom types: SOIC/DIP/QFN/SOT/QFP/QSOP/TO/PLCC/HDR (pin header/socket: `pkgCustom.header` rows 1/2, positions, pitch, kind header|socket, numbering odd-even|sequential, head/slot/strip dimensions; female = Pin Socket, slot = opening only; 3+ rows not supported) and IMG (image area: `bodyW`/`bodyL`/`pitch` are the board's real dimensions in mm; the chart scales them by ONE factor k (pt per mm) = pair pitch ÷ pitch, so the pitch defines the pin row height and the body area is `bodyL` × k pt tall × `bodyW` × k pt wide with the same k as the rows — `lead`/`span` are ignored and no leads are drawn anywhere; only `pitch` derives via Auto; the body is transparent by default — an IMG part whose input never picked a package colour canonicalizes to `pkgColor: "Transparent"`, an explicit colour is respected); `auto` may list pitch/lead/bodyW/bodyL/span (per-field Auto, custom only). There is ONE side model for every package (2026-12-24): a four-side pin assignment. Board-style custom parts set `pkgCustom.sidePins4` = `{top, left, right, bottom}` pin-number arrays in band reading order — the physical perimeter assignment the chart rotates and fans out from; two-side boards simply leave top/bottom empty. The legacy two-side form `pkgCustom.sidePins` = [[left pin numbers in chart order], [right pin numbers in chart order]] is still accepted on input and canonicalizes to `sidePins4` with top/bottom empty — the identical assignment; new files never write it. (Catalogue asymmetric packages carry `sidePins` + built-in `pkgGap` rows in js/data.js as their package definition, which the same model reads; offsets always come from pin gaps.) In the share-link pkgCustom tuple, `sidePins4` rides after the legacy `sidePins` slot, and a TO custom's tab tuple rides in slot 11 after it. A TO custom may carry the catalogue's tab fields (`tabW`/`tabL`/`tabHole`/`tabHoleQ`/`tabSide`/`tabPlastic`) — the tab is drawing geometry, never a pin; PLCC customs are four-side packages like QFN/QFP. Library files add `meta.layer` (Verified/Community), vendor, family; data CC0-1.0.
  `footW: null` and `fontSizes.silk: null` mean auto.
- Blocks are exactly one of function `{label, cat, kind?}` (`kind:"r"`
  = remapping), badge `{badge, cat}`, comment `{comment}`, spacer
  `{spacer:true}`, badge spacer `{badgeSpacer:true}`. Pin `n: 0` is
  the exposed pad (Pin 0 / GND); pin numbers are unique, gaps and
  greyed beyond-count pins are kept.
- Schema: [pinout-atlas-v1.schema.json](pinout-atlas-v1.schema.json).
  The site validator is stricter than the schema in places (duplicate
  names/pins, unknown package/fields).

- `image` (optional): `{mode, data, name, fit, opacity,
  scale, scaleY, offsetX/Y, ptX, ptY, iw, ih, link, rotate, flipX, flipY,
  marking:"over"|"under"|"hidden"}`.
  `scaleY` is the Custom fit's independent Y scale (the Stretch Y
  control); it is optional and defaults to `scale` when absent, so
  older files render unchanged. In share links it rides as the
  image tuple's optional 10th element, written only when it
  differs from `scale` (9-element links decode with scaleY =
  scale); legacy 12/13-element tuples still decode, with scaleY
  read from the 13th position.
  The mode is IMPLICIT — there is no mode field to choose: on an
  IC package the image is an overlay clipped inside the drawn body
  (transparent artwork: own marking / internal structure); on
  the Image package type (`pkgCustom.type:"IMG"`) it renders in
  the defined image area. A stored `mode` is accepted but ignored
  (the canonical value is derived from the package). `fit` is
  `"fit"` (default, ratio kept, scale/offsets ignored: on an IC
  body, largest size inside the body; in the Image area,
  HEIGHT-DRIVEN — displayed height = area height exactly, width
  from the image aspect, so the displayed pitch equals the row
  pitch by construction), `"stretch"` (fill the area on both
  axes) or `"custom"` (the user's scale (X) / scaleY (Y) /
  offsets apply; the image fills the scaled box exactly, so
  entering Custom from Fit or Stretch — which initialises
  scale/scaleY from the current mode's effective geometry, Move
  0 — reproduces the displayed geometry with no jump). Rotation
  is applied in the image's local frame (scale first, then
  rotate about the box centre); at diagonal angles Fit also
  shrinks by the exact rotated-bounding-box factor so the
  rotated image fits entirely inside the body/area, while
  Stretch and Custom keep their local-frame geometry at every
  angle and cardinal angles are unchanged. `iw`/`ih` are the stored bytes' natural
  pixel size (only the aspect is used; set at upload, backfilled
  by the editor for older files; omitted when unknown — the
  Image-area Fit then falls back to contain; for SVG bytes the
  viewBox supplies the aspect at render time). In share links
  they ride as imageExt's optional 5th/6th elements. Legacy `contain`/`cover` migrate:
  contain → fit, or custom when a real transform is stored;
  cover → custom. On an Image part the pins stay in the normal
  left/right rows and the photo is lined up with pin `gap`s +
  Scale/Move only — no anchor dots, and NO leads: the Image type
  draws no lead stubs; its pin numbers use the QFP fanout style
  (number in a circle at the band edge, leader line to the pin's
  row position on the area edge), and Lead/Span are ignored.
  `anchors`, `showNumbers` and `leaders` (the retired
  follow-anchors design) are accepted on input for old files and
  links, ignored, and never emitted. `ptX`/`ptY` are a precise move in chart
  units (pt) in MATH coordinates — +X right, +Y up (the renderer
  converts to SVG's y-down); the coarse fraction offsets
  `offsetX`/`offsetY` follow the same convention. `name` is the
  loaded file's name (editor display; JSON/draft only, not in
  share links). Full image bytes live in JSON/draft only; `link`
  is a downscaled copy the editor embeds in share links while
  the whole link stays ≤ 16,000 characters — without a copy the
  link carries the config only and the chart simply shows no
  image (there is no "image missing" placeholder or error).
  SVG must be sanitized (whitelist, no
  script/metadata/handlers/href) — one rule at both doors
  (`js/svgsafe.js`): an upload carrying active content (script,
  event handlers, external references) is rejected with the
  construct named, while benign unsupported artwork is removed
  with a warning; imported bytes must already be in the
  sanitizer's output language, in the plain URI-encoded form
  (no base64/charset wrapping).
- Pin `gap` (optional): `{rows, mm}` — a gap BEFORE this pin in the
  standard two-sided arrangement: whole rows (one row = one pair
  pitch) plus an mm trim, cumulative down its side only; sides are
  independent. The mm trim is a physical distance: the renderer
  converts it at the part's own pitch scale, k = pair pitch (pt) ÷
  pitch (mm) — the same k as the Image area — so it means the same
  thing on every package type (2-sided, perimeter, header) and at
  any block height. Bands split at ≥ 1 row or ≥ ½ pitch. Applies
  through the one side model to every package type; only the QFN
  diamond keeps its own geometry and ignores user gaps. (Legacy
  `{rows, pt}` values in old files/links are converted to mm on
  load at the file's own scale — see the migration note below.)
  Pin `gapList` (optional):
  `[{rows, mm}, ...]` — independent EXTRA gap rows before the same
  pin, created only by duplicating a gap card in the editor; each
  entry is its own editable card and the chart sums them with
  `gap`/`gapSet` (codec slot 20). Pin `num` (legacy, accepted
  and dropped): the retired per-pin custom display number. Files
  and links written before its removal (2026-12-24) may carry
  it; the loader ignores it — every pin prints its true `n`,
  even one a package leaves unnumbered, and custom text by a
  pin is a badge block. New files never write it, and share
  links no longer carry it (codec slot 14 is decode-only).
- `sideOrder` (optional, top level): `[[left pin numbers in chart
  order], [right pin numbers in chart order]]` — the user's
  row-drag order override for packages whose sides are
  package-defined (`sidePins` / header columns). Created by
  dragging a pin or gap row in the Pins editor; the package
  default order is unchanged for new parts. Default-split packages
  ignore it (their order is the `pins` array order). Each pin may
  appear at most once across both sides. Share links carry it in
  codec slot 16.
- `sideOrder4` (optional, top level): `{top, left, right, bottom}`
  pin-number arrays — the user's four-side assignment override,
  on any package whose assignment is theirs to edit (Image
  packages and their own Custom parts): a stored `sideOrder4` IS
  the assignment — numbered pins it does not list are unplaced.
  Written by the Pins editor's band drags and side-group pin
  adds; changing the side selection or the orientation clears
  it. Share links carry it in codec slot 23 as positional
  [top, left, right, bottom] arrays.
- `sides` (optional, top level): the selected chart sides, a
  subset of `["top", "left", "right", "bottom"]` in that canonical
  order. Pins on a deselected side fan out into the next selected
  band (walk Left → Bottom → Right → Top). The class default is
  stored as the field's ABSENCE: `["left", "right"]` for most
  packages, but ALL FOUR sides for a four-side package in the
  square orientation family (Mingjie's ruling, 2026-12-23: a
  four-side part shown on two sides fans its remaining pins out
  through 45° diagonals — that is not a 4-side pinout). An
  explicit `["left", "right"]` on a square-family four-side
  package is therefore a real stored selection, honoured as
  stored. A 1-row header stores exactly one of `"left"` /
  `"right"`. Share links carry it in codec slot 24 as a bitmask
  (top 1, left 2, right 4, bottom 8).
- `orient` (optional, top level): the orientation step index,
  picked from the degree list in the Package section. Four-side
  packages: 0–7, degrees = step × 45 — even steps are the SQUARE
  family (side selection live), odd steps the DIAMOND family
  (sides forced to left + right). All other packages: 0–3,
  degrees = step × 90. The zero point is the physical pose with
  pin 1 on the BOTTOM edge: a four-side package's default is
  step 0 (0°, square, pin 1 on the bottom, marking upright); a
  2-side IC's unchanged classic pose is step 1 (90°). The class
  default is stored as the field's ABSENCE. Share links carry it
  in codec slot 25; when slot 25 is present without a stored
  selection, slot 24 carries the class-default mask — 15 (all
  four) for a square-family four-side package, 6 (left + right)
  otherwise — which decodes back to the `sides` absence.
- `sideDir` (optional, top level): an object mapping a side name
  (`"top"`, `"left"`, `"right"`, `"bottom"`) to `"desc"` — the
  sides whose Pins-editor group the user flipped to read
  descending. Only flipped sides are listed; absent = every side
  reads ascending. Editor/readout display only: it never changes
  the chart, the pin data or `sideOrder`. Share links carry it in
  codec slot 26 (a bitmask: top 1, left 2, right 4, bottom 8;
  omitted when no side is flipped — except that a state whose
  retired-model default was Reverse writes the slot as 0, a
  new-semantics marker, see below).
- `rightOrder` (RETIRED, decode-only): `"natural"` or `"reverse"`
  — the pre-2026-12-24 model's order pick for the editor's RIGHT
  group, carried in codec slot 22 (1 = natural, 2 = reverse).
  Loading migrates it losslessly: `"reverse"` becomes
  `sideDir: { right: "desc" }`, `"natural"` becomes no `sideDir`,
  and the field itself is dropped. A legacy share link with
  neither slot 22 nor slot 26 for a package whose retired default
  was Reverse (Image packages, odd/even headers) decodes with
  `sideDir: { right: "desc" }` baked in, reproducing the editor
  order the old site showed for it; JSON files never bake (the
  file format carries no such default).
- `gapEnd` (optional, top level): `[{rows, mm} | null, {rows, mm} | null]`
  — the trailing gap at the END of the Left / Right side: a gap
  BELOW the side's last pin (created by Shift+Enter on the side's
  last row, or by dragging a gap row to the end of its group). It
  extends that side's chart height by rows × pitch + mm × k. Share
  links carry it in codec slot 20.
- Gap unit migration (2026-12-23): the gap fine offset was pt
  before this date and is mm now — the ONLY unit that changed
  (page/layout values stay pt, font sizes stay pt). Canonical
  files/links carry `{rows, mm}` only (codec slot 20 holds all
  four gap carriers in mm; slots 14/17/18/19 no longer carry gap
  payloads when writing). On load, a legacy `{rows, pt}` value —
  in a JSON file or in an old link's pt slots — is converted with
  mm = pt ÷ k at the FILE's own scale (its pitch and its block
  height), and the renderer converts back with the same k, so a
  migrated chart renders byte-identically at its own settings.
  mm keeps full precision internally; editor fields display 2
  decimals. The offset bound is unchanged in effect: |mm × k| ≤
  400 pt at the file's scale.
