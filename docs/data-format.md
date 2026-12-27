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
 pinNumbers,    // 0 if sequential from 1, else [n, …] (Pin 0,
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
 markingColor,                           // "" = default (Auto, null in state)
 subtitleGap, subtitleBold]              // 20 default; 0/1
```

Read-only share link: same fragment with `?view=readonly` before it;
the fragment itself is identical to the editor link.

v1 defaults: blocks 150×50, lead #c0c0c0, package #111111, marking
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

A part file is one JSON object, pretty-printed with 2-space indent,
keys in the writer's stable order. The written grammar below is the
format as of the **2026-12-25 format rollout**; the reader contract
at the end lists the older spellings that stay accepted on read,
permanently.

```json
{
  "format": "pinout-atlas",
  "version": 1,
  "meta": { "license": "CC0-1.0", "family": "esp8266",
            "layer": "Community", "vendor": "espressif" },
  "part": "ESP-01", "subtitle": "ESP8266 Wi-Fi Module", "pkg": "Custom",
  "pkgCustom": { "pins": 8, "body": { "w": 5.08, "l": 10.16 }, "span": 5.08,
                 "pitch": 2.54, "lead": 0.64, "type": "HDR",
                 "header": { "rows": 2, "positions": 4, "pitch": 2.54,
                             "numbering": "sequential" } },
  "spec": ["ESP8266 / Wi-Fi 802.11 b/g/n", "UART / 2 × 4 header / 3.0-3.6V"],
  "display": { "footprint": false },
  "style": { "chipW": 180, "leadColor": "#d4a017",
             "fonts": { "spec": ["Sans", 30, "I"] }, "footW": 297 },
  "sets": [ ["GPIO", "#ffffff", "#1e9bf0"], ["Power", "#ffffff", "#ff0000"] ],
  "pins": [ [1, [ ["b", "G", "Ground"], ["f", "GND", "Ground"] ]],
            [8, [ ["b", "P", "Power"], ["f", "VCC", "Power"], ["c", "3.0-3.6V"] ]] ]
}
```

(This is the real ESP-01 library file, lightly trimmed — its `sets`
and `pins` continue in the same form. Note what is NOT in it: no
`marking`, `logo`, `view`, `ep`, and only one `display` key and four
`style` keys. Everything omitted is at its default — see the sparse
rule.)

### The sparse rule

**A field is present iff it differs from the v1 default for that
part's package context.** The Download JSON writer and every library
file follow it: what a file contains is what the part changes.
Defaults are not a separate table in code — they are what the
pipeline itself produces for a minimal part in the same package
context (`STYLE_DEFAULTS`, `DEFAULT_SPACING`, the display defaults,
the per-package `silkRot`, the Image-package `pkgColor`, the `ep`
rule, the HDR header preset leaves). `format`, `version`, `part`
and `pkg` are never omitted. A field whose value is an object is
stripped leaf by leaf (a `style` carrying only a non-default
`chipW` contains exactly that); arrays (`sets`, `pins`, `spec`,
`marking`) are content and are compared whole, never stripped
inside. Sparse stripping of `style.fonts` is per role: a role is
omitted iff its whole `[family, size, attrs]` triple equals the
default role triple.

The reader fills omitted fields from the same defaults, so a
hand-written submission needs only `format`, `version`, `part`,
`pkg` and `pins`. Download → open → download is byte-identical,
and every part file in `library/` is in the written form (enforced
by tests, which also pin each library part's canonical *state*
against a pre-rollout fixture so a representation change can never
silently change what a file means).

### Fields, in file order

- `format` / `version`: `"pinout-atlas"` / `1`. Never omitted.
- `meta`: renderer-ignored bookkeeping, preserved on round-trip;
  extra keys are allowed inside `meta` only. Known keys: `source`,
  `license`, `notes`, plus the library's `family` / `layer` /
  `vendor`. **`author` is retired**: it was empty in every file and
  is no longer written (it stays an accepted, preserved key on
  read). Library files add `meta.layer` (Verified/Community),
  vendor, family; data CC0-1.0.
- `part` / `subtitle`: the part name and the chart's subtitle line
  (never omitted / omitted when empty).
- `pkg`: a catalogue package id (`SOP-8`, `DIP-14`, …) or
  `"Custom"`.
- `pkgCustom`: an object only when `pkg` is `"Custom"`, else
  absent (sparse form of `null`). Fields: `pins`, `body`
  (`{"w", "l"}` in mm — w is the width, the first body number;
  F3, 2026-12-27), `span`, `pitch`, `lead` (mm), `type`, and per
  type. The pre-F3 flat `bodyW`/`bodyL` pair stays accepted on
  read and migrates to `body` on the next write.
  - Custom types: SOIC/DIP/QFN/SOT/QFP/QSOP/TO/PLCC/HDR/IMG.
  - `type` defaults to `"SOIC"` and is omitted when SOIC.
  - HDR (pin header/socket): `pkgCustom.header` = `{rows (1/2),
    positions, pitch, kind header|socket, numbering
    odd-even|sequential, head/slot/stripW/stripH/post/socketH/
    rowSpacing, pin1}` — the dimension leaves are DERIVED from the
    pitch preset (`headerPreset` in js/format.js) and are omitted
    when they equal the derived value; `rows`, `positions` and
    `pitch` select the derivation and are always written. Pin 1
    marker is always shown (`pin1` omitted when true). Female =
    Pin Socket, slot = opening only; 3+ rows not supported.
  - IMG (image area): `body`'s `w`/`l` and `pitch` are the board's
    real dimensions in mm; the chart scales them by ONE factor k
    (pt per mm) = pair pitch ÷ pitch, so the pitch defines the pin
    row height and the body area is `body.l` × k pt tall ×
    `body.w` × k pt wide with the same k as the rows — `lead`/`span` are ignored
    and no leads are drawn anywhere; only `pitch` derives via Auto;
    the body is transparent by default — an IMG part whose input
    never picked a package colour canonicalizes to
    `pkgColor: "none"`, an explicit colour is respected.
  - TO: a custom may carry a `tab` object — the same object as
    the package files' (F1/F3, 2026-12-27): `{"w", "l", "hole",
    "holeQ", "side", "pin", "plastic"}` with `side` in ABCD —
    the tab is drawing geometry, never a pin. `side` defaults to
    `"C"` (right) when tab geometry is present and is then
    omitted; `plastic` is present only when true; `pin` names the
    numbered pin the tab is (data-only). The pre-F3 flat fields
    (`tabW` / `tabL` / `tabHole` / `tabHoleQ` / `tabSide` /
    `tabPlastic`, word side) stay accepted on read and migrate
    on the next write.
  - Side assignment: there is ONE side model for every package
    (2026-12-24): a four-side pin assignment. Board-style custom
    parts set `pkgCustom.sidePins4` = `{top, left, right, bottom}`
    pin-number arrays in band reading order — the physical
    perimeter assignment the chart rotates and fans out from;
    two-side boards simply leave top/bottom empty. The legacy
    two-side form `pkgCustom.sidePins` = [[left pin numbers in
    chart order], [right pin numbers in chart order]] is still
    accepted on input and canonicalizes to `sidePins4` with
    top/bottom empty — the identical assignment; new files never
    write it. (Catalogue packages carry their definition in
    `packages/<id>.json` — filled side sequences, below; the
    runtime `sidePins` lists and built-in `pkgGap` rows are
    DERIVED from those sequences at load, in js/data.js.) In the
    share-link pkgCustom tuple, `sidePins4` rides after the
    legacy `sidePins` slot, and a TO custom's tab tuple rides in
    slot 11 after it.
  - `sides` (optional): the part's own filled side sequences —
    the definition for a Custom part, in the package grammar
    (docs/package-format.md): `{A, B, C, D}` arrays of pin
    numbers, `{"offset": mm}` centre-offset elements and
    `{"pin": n, "rows": r}` multi-row pins. At 0° A = Bottom,
    B = Right, C = Top, D = Left. Each side's offsets sum to the
    side's body length; an interior offset equal to the pitch is
    omitted (a missing interior offset means exactly one pitch);
    the end offsets are always written. When `sides` is present
    it GOVERNS: `sidePins4` is derived from it (never written
    alongside), and the Pins editor lists the sequences verbatim
    — offsets editable, appended at the side's end. In the
    share-link pkgCustom tuple, `sides` rides in slot 13 (a pin
    as its number, an offset as `[-1, mm]`, a multi-row pin as
    `[n, rows]`); slot 10 is then written 0.
  - `auto` (legacy, accepted and dropped): the retired per-field
    Auto list; new files never write it.
- `marking`: array of the package's printed lines, top to bottom
  (e.g. `["CH32V003", "J4M6"]`). Omitted when empty.
- `logo`: the marking-area logo text. Omitted when empty.
- `spec`: **array of specification lines**, one string per line —
  the same array-of-lines form as `marking` (Mingjie's consistency
  ruling, 2026-12-25). The lines print in the chart footer in
  order. Empty spec is `[]`, and sparse files omit it. (The
  in-app state and share links keep the `\n`-joined string; the
  split/join lives at the file boundary.)
- `view`: `"full"` (default, omitted) or `"no-remap"`.
- `ep`: Show Exposed Pad (EP / Pin 0). Its default is a function
  of the part's own pins (on when a Pin 0 with content exists), so
  the field is written only when the value differs from what the
  pins imply.
- `display`: the Layout switches, each omitted at its default:
  `footprint` (true), `legend` (true), `spec` (true — the footer
  spec block, not the `spec` field), `pinBands` (true),
  `showBadges` (true), `pinNums` (`"shown"`), `keepRatio` (true).
  The whole object is omitted when every switch is default.
  - `display.pinNums` is the pin-number switch, one option for
    every package type: `"shown"` (default) or `"hidden"`. The
    user never picks a style — placement follows the edge's lead:
    the number sits on the lead where the package draws leads, and
    in a circle + leader line where it does not (perimeter fanout,
    headers, Image parts). `"hidden"` draws no numbers or leaders
    and reclaims the number slot in the layout: the QFN/QFP fanout
    zone, the header/Image number column and the top/bottom band
    slot collapse instead of standing empty (on-lead numbers on
    the left/right bands never took extra space, so 2-sided L/R
    layouts do not change). Pin 0 follows the same switch; every
    pin prints its true number (no unnumbered exception). Legacy
    values from the retired four-style control migrate on load:
    `"circled"` / `"dots"` / `"plain"` read as `"shown"`, `"none"`
    as `"hidden"`. Share links carry it in codec slot 21 (omitted
    when `"shown"`; the slot's legacy indices 0/2/3 decode as
    `"shown"`, 1 as `"hidden"`).
  - `display.keepRatio` is the Keep Ratio switch (Layout →
    Pinout): `true` (default) draws the chart body at the
    package's true Length × Width — one mm scale, k = row pitch ÷
    pitch in mm, pin anchors at their physical slots centred per
    side, the exposed pad unchanged, offsets at true size, diamond
    poses the same rectangle rotated. `false` draws the historic
    stack-built body. The option cannot apply where a pin stacks
    over multiple rows (the remapping class — in the library,
    CH32V003F4P6 and CH32V003J4M6) or to an Image package (its body
    is the photo area, already exact): the verdict is computed
    from the part's own data (`ratioCapable` in js/model.js), the
    Layout switch renders disabled for such a part, and a file or
    link carrying `true` for one loads with it coerced to `false`.
    Share links carry it in codec slot 27 (written only when
    `false`, as 1; absent = the default `true`, so earlier links
    load with the ratio applied).
  - Legacy keys `gndPad` (merges into `ep` on load) and `brand`
    (always on, ignored) are accepted on read, never written.
- `style`: the chart style. Every key is omitted at its default;
  the whole object is omitted when the style is entirely default.
  - `chipW` / `chipH`: block width / height in pt (150 / 50).
  - `leadColor` / `pkgColor` / `markingColor`: the paint itself,
    never a name (format rollout Phase 3). A `#rrggbb` hex
    (lowercase), plus one special value per field:
    `leadColor: "url(#leadGrad)"` (Shiny gold, an SVG gradient),
    `pkgColor: "none"` (Transparent — no body fill; the
    Image-package default), `markingColor: null` (Auto — white,
    or black on a White package). Defaults: lead `#c0c0c0`,
    package `#111111`, marking `null`. The pre-rollout palette
    names are accepted on read and mapped in the same funnel
    (see the reader contract); the mapping is:

    | Field | Name → value |
    |---|---|
    | leadColor | Silver `#c0c0c0` · Gold `#d4a017` · Warm silver `#c9bfae` · Copper `#b87333` · Shiny gold `url(#leadGrad)` |
    | pkgColor | Black `#111111` · Charcoal `#2b2b2b` · Dark blue `#1a237e` · Dark green `#1b3a2a` · White `#f5f5f5` · Transparent `"none"` |
    | markingColor | Auto `null` · White `#ffffff` · Grey `#9e9e9e` · Black `#111111` · Gold `#d4a017` |
  - `silkRot`: marking direction in degrees. Resolution:
    the part's own value, else the PACKAGE's declared
    direction (package-file `silkRot`, or `pkgCustom.silkRot`
    for Custom parts), else 0. Package files carry the field
    explicitly — every catalogue package declares
    `"silkRot": 90`, DIP packages included (B32, 2026-12-27:
    DIPs declare 90 like every other package — this reverses
    the 2026-12-26 statement that DIP files omit the field;
    see the amendment entry in docs/decisions.md).
    There is no per-family code fallback (amendment
    2026-12-26).
  - `fonts`: **one combined object** keyed by role (`title`,
    `subtitle`, `block`, `spec`, `silk`). Each role is
    `[family, size, attrs]`: family name; size in pt (silk's size
    is `null` when unset — render falls back to an automatic 54);
    attrs `"B"`, `"I"` or `"BI"`, **omitted when neither** — an
    omitted attrs element is explicit (regular, upright), not
    "unspecified". Defaults: title `["Sans", 100, "B"]`, subtitle
    `["Sans", 42]`, block `["Mono", 36, "B"]`, spec
    `["Sans", 36, "B"]`, silk `["Mono", null]`. The pre-rollout
    separate `fontSizes` / `bold` / `italic` objects are not file
    keys any more (see the reader contract).
  - `footPos`: footer position letter — `"L"` or `"R"` (there is
    no centre; default `"L"`, omitted).
  - `legendPos`: legend position letter — `"L"`, `"C"` (default,
    omitted) or `"R"`.
  - `footW`: footer width in pt; `null` = auto (content width / 6)
    — in sparse files an auto footW is simply omitted.
  - `spacing`: `{top, bottom, side, titleGap, footerGap,
    legendSpecGap, subtitleGap}`, each omitted at its default
    (50/50/50/50/50/25/20).
  - `chartTheme`: index into js/themes.js THEMES (0 = Signature,
    omitted).
  - `underline` (legacy): accepted on read and stripped; never
    written.
- `sets`: the function sets, in legend order (first = legend
  first). Each set is **positional: `[name, fg, bg]`** — foreground
  then background, both `#rrggbb`. A category the pins use that is
  not in `sets` is auto-added on load (library colours for
  predefined names, grey otherwise); set names are unique.
- `pins`: the pins. **Array order is the sequence at every layer**
  (accepted 2026-12-22; there are no explicit `order`/`priority`
  fields — one source of truth, hand-editing priority means moving
  the element). The writer and canonicalizer never sort `sets`,
  `pins`, `rows` or blocks, and a shuffled file round-trips
  byte-identical (regression-tested):

  | Layer | Sequence means | Direction |
  |---|---|---|
  | `sets[]` | Legend priority | first = legend first |
  | `pins[]` | Physical pin; `n` is identity (0 = EP) | array order irrelevant, preserved as written |
  | a pin's rows | Stacking within the pin | first = top row |
  | blocks in a row | Outward from the IC body | first = nearest the body |
  | badges | Badge column, outward (A before IO) | first = nearest the body; badges are blocks, no separate layer |

  Each pin is **positional: `[n, row, row, …]`** — the pin number
  (0 = the exposed pad, Pin 0 / GND; numbers are unique), then its
  rows in order. An empty pin is `[n, []]`. (A trailing plain
  object is the legacy trailer: its `num` key is accepted and
  dropped, and the retired gap fields are accepted and dropped
  with it — see the gap note under Rules.)
  Each row is an array of blocks; each block is a **tagged array**
  whose first element is its type tag:

  | Tag | Block | Form |
  |---|---|---|
  | `f` | function label | `["f", text, cat]` |
  | `fr` | remap function (dashed, hidden in No Remapping view) | `["fr", text, cat]` |
  | `b` | badge | `["b", text, cat]` |
  | `c` | comment | `["c", text]` |
  | `fs` | spacer | `["fs"]` |
  | `bs` | badge spacer | `["bs"]` |

  `cat` names the block's function set. Badges lead the row, at
  most one comment ends it (the canonicalizer enforces the order).
  Pin spacing is NOT pin data (Function 7, 2026-12-26): the
  per-pin gap fields (`gap`, `gapSet`, `gapList`) are retired —
  accepted on input and dropped, never written. Spacing lives
  only in the definition sequences: a package's `sides` (in its
  package file) or a Custom part's `pkgCustom.sides`. Pin `num`
  (legacy, accepted and dropped): the retired per-pin custom
  display number. Files and links written before its removal
  (2026-12-24) may carry it; the loader ignores it — every pin
  prints its true `n`, even one a package leaves unnumbered,
  and custom text by a pin is a badge block. New files never
  write it, and share links no longer carry it.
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
  default is stored as the field's ABSENCE. Resolution (package
  `orient` amendment, 2026-12-26): part `orient` > package
  `orient` > class default. A package may declare its own default
  step with the same key — a package file's optional top-level
  `orient`, or `pkgCustom.orient` for a Custom part — a STEP
  INDEX with exactly this field's meaning (0–3 two-sided, 0–7
  four-sided; NOT degrees — `silkRot` is the degrees field).
  The field is written only where a package's natural pose
  differs from its class default: the USB connector Custom
  packages and the BBC micro:bit Custom package declare
  `pkgCustom.orient: 0`. Share links carry it
  in codec slot 25; when slot 25 is present without a stored
  selection, slot 24 carries the class-default mask — 15 (all
  four) for a square-family four-side package, 6 (left + right)
  otherwise — which decodes back to the `sides` absence. A slot
  25 forced to exist by a later slot carries the RESOLVED
  default step for the part's package, not the class default.
- `sideDir` (optional, top level): an object mapping a side name
  (`"top"`, `"left"`, `"right"`, `"bottom"`) to `"desc"` — the
  sides whose Pins-editor group the user flipped to read
  descending. Only flipped sides are listed; absent = every side
  reads ascending. Editor/readout display only: it never changes
  the chart or the pin data. Share links carry it in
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
- `image` (optional): `{mode, data, name, fit, opacity,
  scale, scaleY, offsetX/Y, ptX, ptY, iw, ih, link, rotate, flipX, flipY,
  marking:"over"|"under"|"hidden"}`. Image fields are content: the
  sparse writer never strips `data`/`src`, and strips the other
  leaves only against the defaults of a minimal image carrying the
  same content in the same package context.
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
  left/right rows and the photo is lined up with the side
  sequences' offsets + Scale/Move only — no anchor dots, and NO leads: the Image type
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
  External images (`image.src`, 2026-12-25): an HTTPS raster URL
  or an app-relative `library/…` path may stand in for embedded
  bytes; a present src is the image's one source (bytes cleared,
  link copy forced null, `iw`/`ih` still travel). http:// and
  linked SVGs are refused at the door.
  SVG must be sanitized (whitelist, no
  script/metadata/handlers/href) — one rule at both doors
  (`js/svgsafe.js`): an upload carrying active content (script,
  event handlers, external references) is rejected with the
  construct named, while benign unsupported artwork is removed
  with a warning; imported bytes must already be in the
  sanitizer's output language, in the plain URI-encoded form
  (no base64/charset wrapping).

### Label markup

The text of a function block (`f` / `fr`), a badge block (`b`)
and a comment block (`c`) may carry two braced constructs,
parsed by `js/markup.js`:

| Written | Renders as |
|---|---|
| `~{RST}` | `RST` with an overline (the active-low bar) |
| `V_{CC}` | `V` with subscript `CC` |
| `~{Q}_{H}` | overlined `Q`, then subscript `H` |
| `~{Q_{H}}` | `Q` and its subscript `H`, both under the line |
| `~{E_{1}}` | `E` and its subscript `1`, both under the line (74HC154's enables) |

Constructs may start or end anywhere in the text and may abut
plain text (`R/~{W}`, `SH/~{LD}`, `1~{CLR}`); overline content
may contain spaces (`~{OSC OUT}`). The one allowed nesting is a
subscript inside an overline. There is no overline inside a
subscript, no overline inside an overline and no subscript
inside a subscript, and content is never empty (`~{}` and `_{}`
are not constructs). Content may contain any character except
`{` and `}` — other than the one nested `_{...}`.

Nothing else is ever parsed: part names, subtitles, spec lines,
silk/marking text, set names and pin numbers carry no markup.
Markup is plain ASCII inside the existing string fields, so
files and share links carry it with no format, schema or codec
change, and links written before the feature decode identically.

**Bare `~` and `_` are literal, forever.** A tilde is markup
only as the two characters `~{`, an underscore only as `_{`.
The Arduino PWM labels `~D3`, `~D5`, `~D6`, `~D9`, `~D10`,
`~D11` and underscore names like `SPI2_NSS` are plain text and
render exactly as written. `#`, `'`, `<`, `>`, `*`, `[`, `]`
are never markup under any spelling — the prime in `Q_{H}'` is
an apostrophe, not an overline.

**Malformed markup renders literally.** A construct is
recognised only when it is complete and legal; otherwise its
opener's first character is plain text and scanning resumes one
character later, so the text shows exactly what was typed and
no character is ever eaten: `~{RST` stays `~{RST}`, `~{}` stays
`~{}`, a stray `}` is just a `}`. In `~{A~{B}}` the outer
construct is malformed (overlines do not nest), so `~{A` stays
literal — but the inner `~{B}` is complete and legal by the
time scanning reaches it and renders overlined, followed by a
literal `}`. The parser never throws, and the format validator
does not reject braces: a typo'd label is a data-review matter,
and the literal fallback makes it harmless.

**There are no escapes.** A backslash is an ordinary literal
character everywhere. The strings `~{` and `_{` are reserved:
there is no way to write them as literal adjacent characters in
a label, badge or comment.

**Visible text.** Stripping the markup (`stripMarkup` in
`js/markup.js`) concatenates the visible glyphs: `~{RST}` →
`RST`, `V_{CC}` → `VCC`, `~{Q}_{H}` and `~{Q_{H}}` → `QH`.
Search matches a label when its stripped form contains the
stripped query or its raw form contains the raw query
(`labelMatches`), so `RST` finds `~{RST}` and `VCC` finds
`V_{CC}`. Font fit measures visible glyphs only — markup
characters cost nothing, and a subscript glyph counts at 0.70
of a plain glyph — so `~{RST}` fits exactly like `RST`. The
REDACT theme substitutes its plain constants before any
parsing, and its keep-readable test compares the stripped
text, so a label whose visible text is `GND` stays readable
and no markup leaks into a redacted export. In exported SVG
the overline is drawn geometry and a subscript is a smaller,
lowered run of the same text element; in HTML surfaces (the
static library pin tables, the editor previews) the same text
serialises as `<sub>` and a CSS-overline `<span>`
(`markupToHtml`).

**In the editor**, text inputs always hold the raw markup —
you type `~{RST}` as characters and committing stores it
verbatim; nothing validates, rewrites or auto-completes it.
Only previews are formatted: the block popup's samples, the
pin-list chips and the library pin tables render the overlines
and subscripts, and a pin-list chip's accessible name reads the
stripped text.

### Rules

- `version` pins the defaults above. Changing a default bumps
  the version or migrates the in-repo examples in the same change.
- Unknown fields anywhere except inside `meta` are rejected as
  likely typos. Positional forms are validated positionally (tag,
  arity, element types) — an unknown block tag is an error, never
  a guess.
- Schema: [pinout-atlas-v1.schema.json](pinout-atlas-v1.schema.json).
  The site validator is stricter than the schema in places
  (duplicate names/pins, unknown package/fields).
- Gap carriers retired (Function 7, 2026-12-26): the per-pin
  gap fields (`gap` / `gapSet` / `gapList` on a pin, in either
  `{rows, mm}` or legacy `{rows, pt}` form), the top-level
  `gapEnd`, the order overrides `sideOrder` / `sideOrder4`, and
  codec slots 14/16/17/18/19/20/23 are deleted with the V1
  format reset. They are accepted on input and dropped — never
  converted, never written. Pin spacing is definition data:
  the `{offset}` elements of a package's or a Custom part's
  side sequences.

### Reader contract (what a reader must accept)

The written form above is the only form the writer emits, but the
reader accepts the pre-rollout spellings **permanently** — no user
file, download, saved state or link ever becomes unreadable:

- object sets `{name, bg, fg}`; object pins `{n, rows, …}`; object
  blocks `{label, cat, kind?}` / `{badge, cat}` / `{comment}` /
  `{spacer: true}` / `{badgeSpacer: true}`;
- `spec` as a plain string (the join is the identity);
- separate `fontSizes` / `bold` / `italic` style objects (folded
  into the combined roles with their partial-map semantics: an
  unmentioned role keeps its default), and per-role font names as
  plain strings;
- position words `"left"` / `"centre"` / `"right"` (and `"center"`)
  alongside the letters;
- legacy colour names (mapped to their paint values in the same
  funnel — see the table under `style`);
- the legacy keys named above (`meta.author`, `display.gndPad` /
  `brand`, `style.underline`, pin `num`, `pkgCustom.auto` /
  `sidePins`); the retired gap keys and order overrides named
  in the Rules are likewise accepted and dropped (not converted).

Every entry path — file load, editor state, localStorage, link
decode — funnels through `canonicalizeState` in js/format.js,
which is where all of these normalisations live.
