# IC / MCU Pinout Website — Requirements Analysis

Date: 2026-12-20
Basis: Mingjie Li's WCH-MCU-Pinouts repository (9 charts: CH32V003J4M6 and
CH32V003F4P6, each full + No Remapping; CH591F; CH592F; CH55xE/G/T) and
online pinout references (Pinout.xyz, Arduino/pighixxx posters, Raspberry Pi
Pico, ESP32 and STM32 Blue Pill charts, interactive board pinout sites,
KiCad pinout generators).

## 1. Core insight

A pinout is not a picture. It is three layers that must be modelled
separately, or automation will break on exactly the cases that make
Mingjie's charts good:

1. **Silicon layer** — logical pads (PA1, PD5, P1.4…) with their functions,
   electrical type, reset state and constraints.
2. **Package layer** — mapping of logical pads to physical pins for one
   orderable part. This mapping is many-to-many: on CH32V003J4M6, physical
   pin 8 is three logical pads (PD1 + PD4 + PD5) and pin 1 is two
   (PD6 + PA1). Some pads are not bonded out in small packages. Exposed
   pads, NC and DNC (do-not-connect) pins live here.
3. **View layer** — a filtered presentation of the same data: Full,
   No Remapping, beginner/safe-pins, board-silkscreen names. "No Remapping"
   must be a filter toggle, never a second hand-drawn chart.

A fourth layer (board) can come later: silkscreen label vs GPIO name vs
physical pin, on-board LED/button/USB/flash connections, safe / use-with-care
/ avoid ratings.

## 2. Data model requirements

### 2.1 Part / family
- Vendor, family, part number, aliases, core, clock, Flash, RAM
- Supply voltage range, temperature range, lifecycle status
- Feature availability **per part**: datasheet pin tables are often a
  superset for a whole family (e.g. CH32V003, CH591 vs CH592, CH552 vs
  CH554 USB host). A function existing in the table does not mean this
  part has the peripheral. The schema needs a per-part feature list.
- Source: datasheet name, version, date, URL, page/table for every pin
  table; verification status (datasheet-checked / hardware-checked);
  chart revision and date printed on the chart (currently missing).
- Licence / attribution for data and for rendered images, separately.

### 2.2 Package
- Type (SOP-8, TSSOP-20, MSOP-10, QFN-28-EP…), pin count, body size,
  pitch, lead width, exposed-pad size and connection requirement
- Pin-1 marker style/position, top-view vs bottom-view orientation
- Package marking text (e.g. "CH32V003 J4M6 E49", "552ED42")
- Dimension inset data (body W×L, pitch, lead width) as drawn in the
  current charts

### 2.3 Physical pin
- Number or ball name (BGA), side and index around the package
- Logical pad(s) bonded to it (one, several shared, or none = NC/DNC/EP)
- Type badges as in current charts: IO, A (analog), P, G, 5V (5 V tolerant),
  SWIO/debug, input-only, weak/low-current, open-drain
- Voltage domain and range label (e.g. VDD 2.7–5.5 V, V33 3.0–3.6 V,
  USB pins 3.3 V I/O)
- Reset/default state, boot/strapping role and required level at reset
- Warnings: shared-pad rule (other pads must float), crystal pins stop
  being GPIO, debug pin reuse can lock out programming, ADC unavailable
  while radio on, current limits per pin and per package
- Required external components: decoupling, crystal + load caps, reset
  pull resistor, DC-DC inductor (CH592 VSW), etc.

### 2.4 Function (alternate function of a pad)
- Canonical ID vs display label: datasheet shorthand (UTX, URX, UCK) vs
  expanded name (USART1_TX). Store both; let the view choose.
- Peripheral instance + signal (TIM1 CH2N, I2C1 SDA, ADC A5, OPA0+)
- Category → colour: GPIO, Power, Ground, Debug/SWIO, XTAL, ADC, DAC,
  I2C, SPI, UART/USART, USB, Timer/PWM, OPAMP/comparator, Touch, CAP,
  LCD, Reset, Interrupt, CAN, etc. Category list must be extensible per
  family without recolouring existing categories.
- Kind: main/default, default alternate, remapped (with remap group,
  register field and value, and ideally a code snippet such as
  GPIO_PinRemapConfig(...)), fully muxable (AF number, e.g. STM32),
  or configurable in option bytes (reset pin vs GPIO).
- Direction (in / out / bidirectional / analog), active-low marking
- Grouping/pairs: SDA+SCL, USB D+/D−, OSCI+OSCO, TX+RX, complementary
  timer outputs CHx/CHxN, differential pairs. Pairs should highlight
  together and be validated for completeness.
- Conflicts: functions that cannot be active simultaneously, shared
  resources (one ADC, one timer channel routed to several pins).

### 2.5 Example (the hard case, CH32V003J4M6 pin 8)

```yaml
part: CH32V003J4M6
package: { type: SOP-8, body: [3.9, 6.0], pitch: 1.27, lead_width: 0.45 }
pins:
  - number: 8
    pads: [PD1, PD4, PD5]        # three logical pads, one physical pin
    badges: [A, IO]
    note: Shared pin — unused pads must be configured as floating inputs.
pads:
  PD1:
    functions:
      - { id: SWIO,    category: debug, kind: default }
      - { id: AETR2,   category: adc,   kind: alternate }
      - { id: T1CH3N,  category: timer, kind: alternate }
      - { id: SCL_,    category: i2c,   kind: remap, group: I2C1 }
      - { id: URX_,    category: usart, kind: remap, group: USART1 }
  PD4: { functions: [A7, UCK, T2CH1, T2ETR, OPA0, T1CH4_] }
  PD5: { functions: [A5, UTX, T2CH4_, URX_] }
```

## 3. Rendering requirements (preserve Mingjie's design language)

- Package centred, top view, pin-1 dot, real marking text, package name
  above the package. Two-sided (SOP/TSSOP/MSOP/DIP) and four-sided
  (QFN/QFP) layouts; BGA grid later if ever needed.
- Pin rows aligned to physical pins, alternating grey bands; a row
  expands vertically for shared pads and for function overflow
  (already happens on J4M6 pins 1, 5, 6, 8).
- Function chips: rounded, category-coloured, GPIO chip nearest the
  package, then a deterministic category order outward; remapped
  functions get a dashed border and trailing underscore. Chip width
  auto-fits text; canvas auto-sizes; nothing may overlap or clip.
- Rich-text labels: coloured sub-parts already used (yellow instance
  number in T1CH2, yellow P in PD5 / A in A5). Labels need styled
  segments, slashed zero, condensed monospace type, minimum readable
  size when printed.
- Badges (IO / A / 5V / P / G / SWIO) between chips and package;
  voltage-range chip beside power pins.
- Annotations as data, not drawing: crystal symbol bridging OSCI/OSCO
  with frequency range, reset pull-down symbol, "No Remapping" badge.
- Header: PINOUT by Mingjie Li, site URL, large part number, view badge.
  Footer: legend generated from categories actually present, one-line
  spec strip (core / clock / Flash / RAM / peripherals), licence badge,
  plus new: datasheet version + chart revision/date.
- Package dimension inset with body size, pitch, lead width, correctly
  rotated for the package orientation.
- Colour must not be the only encoding: legend text, chip labels and
  dashed remap border already help; add a colourblind-safe palette
  option, light/dark themes, and a grayscale-print check.
- Exports: SVG (real text, font embedded or outlined), PNG at several
  sizes/DPI (current 1200 dpi PNGs are 0.8–2.6 MB — offer web size too),
  print PDF (A4/Letter, fit with margins), Markdown embed snippet,
  stable permalink per part + package + view.

## 4. Interactive website requirements

Lessons from online pinouts that static posters cannot do:

- **Find by function**: search/filter "UART TX", "ADC", "5V tolerant",
  "PWM" → highlight every matching pin (Pinout.xyz, interactive board
  sites). This is the single most useful feature beyond the poster.
- **Pin detail panel**: tap/hover a pin → all pads, functions, type,
  reset state, warnings, source reference, code snippet for remap.
- **View toggles**: Full / No Remapping / beginner-safe; datasheet names
  vs expanded names; chip names vs board silkscreen names.
- **Orientation**: rotate and mirror (bottom view) with a clear warning
  that mirroring flips pin order (Pinout.xyz does this well).
- **Compare**: same die in two packages, or sibling parts (CH591F vs
  CH592F) side by side with differences highlighted.
- **Synchronised table** under the chart: pin, pad, type, functions,
  notes; copy as CSV/JSON; generate a KiCad symbol pin list.
- **Pin planner (phase 2)**: assign required functions (I2C + UART +
  2× PWM…) and check conflicts, shared pads, strapping and debug-pin
  loss automatically. ESP32/STM32 charts show warnings (strapping,
  input-only, ADC2+Wi-Fi, 5 V tolerance, weak PC13) are what users
  actually get wrong — the planner is where that data pays off.
- **Catalogue**: search by part, package, pin count, voltage, function,
  peripheral; static SEO-friendly page per part.

## 5. Authoring / automation requirements

- Source of truth is structured data (YAML/JSON per family + package
  maps) in git — never Inkscape coordinates. Current charts are
  hand-made Inkscape SVGs (200 mm canvas, 1200 dpi PNG export); the
  website replaces that manual step.
- Schema validation in CI: pin count and sequence complete, no duplicate
  pins, every pin accounted for (including NC/EP), shared pads declared,
  known categories only, remap functions have a group, pairs complete
  (SDA without SCL = warning), power/ground present, legend and alt
  text generated, filenames/alt text match the part (the CH55x README
  currently swaps the G/T image alt texts — exactly the class of error
  generation prevents).
- Importers (draft, human-verified): paste datasheet pin table as
  CSV/TSV, KiCad symbol files, vendor pin data (e.g. STM32CubeMX XML).
  AI extraction from a datasheet PDF may draft the data, but every row
  keeps its source page/table and a human confirms before publish.
- Editor: table/form editing of pins and functions with live preview;
  layout hints (row break, annotation placement, hide a function in a
  view) stored as data overrides, not as a forked drawing.
- Visual regression: golden-image tests reproducing the existing 9
  charts from data before any new part is added.
- Contribution flow: pull request with one data file → CI renders
  preview → review against datasheet → publish. Static site
  (e.g. GitHub Pages) is enough; no server or database needed.

## 6. Scope recommendation

- **Phase 1 (MVP)**: data model + renderer reproducing all 9 existing
  charts from data (two-sided + four-sided QFN, shared pads, remap
  toggle), SVG/PNG/PDF export, pin table, function search/filter,
  catalogue pages. Acceptance: visual match with current charts and a
  pin-by-pin audit against the datasheets.
- **Phase 2**: pin planner with conflict/warning checks, remap code
  snippets, package/part comparison, board layer (silkscreen names,
  on-board connections, safe-pin ratings).
- **Phase 3**: importers, community contributions, other vendors.
- **Later / separate models**: plain logic ICs (74HC: multiple gate
  units, active-low bars), analog ICs, connectors and modules. Keep the
  schema extensible (unit grouping, pin type) but do not let them
  complicate the MCU-first MVP.

## 7. Open decisions for Mingjie

1. Audience: personal WCH reference, all-MCU site, or general IC pinouts?
2. Default labels: datasheet shorthand (UTX) or expanded (USART1_TX)?
3. Default view: Full or No Remapping?
4. Licence: keep CC BY-NC-SA for images; what licence for the data?
5. Hosting/name: GitHub Pages under limingjie.github.io (already printed
   on the charts) or a dedicated domain?

## 8. Package metadata database (added 2026-12-20)

Goal: a user creating a new pinout picks a package (e.g. SOP-8,
TSSOP-20, QFN-28 4×4 P0.4) and the site already knows pin count, sides,
numbering, pin-1 position, body size, pitch, lead width and exposed pad.
They only fill in pads/functions per pin. Custom packages = pick the
closest template and override pin count / body / pitch.

### 8.1 Two-level model
- **Family template**: SOP/SOIC, SSOP, TSSOP, MSOP, DIP, QFP/LQFP/TQFP,
  QFN/DFN/SON, SOT, PLCC, BGA… — sides, lead style (gull-wing / J-lead /
  no-lead / through-hole), numbering direction (counter-clockwise from
  pin 1, top view), pin-1 marker style.
- **Variant**: SOP-8 3.9×4.9 P1.27, TSSOP-20 4.4×6.5 P0.65,
  QFN-28-1EP 4×4 P0.4 EP2.7×2.7… — pin count, pins per side, body
  L×W×H (min/nom/max), pitch, lead width/length/span, exposed-pad size.
- **Vendor override**: same name, slightly different body (JEDEC vs
  JEITA/EIAJ SOP-8 differ). A part may override variant dimensions;
  the chart must show which source the dimensions came from.

Fields per variant: canonical ID (KiCad-style name, see below), aliases
(SOIC-8, SO-8, SOP8, MS-012AA, P-SOP08-03.90x04.90-1.27), JEDEC/JEITA
outline code, dimensions above, source URL, licence, retrieved date.

### 8.2 Sources, ranked
1. **KiCad official footprint libraries** (GitLab, kicad/libraries) —
   best machine-readable source. Footprint names already encode the
   metadata (`SOIC-8_3.9x4.9mm_P1.27mm`,
   `QFN-28-1EP_4x4mm_P0.4mm_EP2.7x2.7mm`), `.kicad_mod` files carry pad
   geometry and a description linking the datasheet/JEDEC outline.
   Licence CC-BY-SA 4.0 with a design exception (designs/generated
   files using the data are not forced share-alike; redistributing the
   library collection itself is). Caveats: footprint ≠ body — parse
   the fab outline and pads, not the courtyard; many vendor variants
   exist, so curate a canonical subset rather than importing all.
2. **kicad-footprint-generator size_definitions YAML** — parametric
   package dimensions (body min/nom/max, lead width/length, EP size,
   pitch, pins per side, `size_source` datasheet link) used to generate
   the KiCad footprints per IPC-7351. This is the cleanest structured
   dimension data; import the YAML, not the generated footprints.
3. **Wikipedia** (List of electronic component packaging types + family
   pages) — good for aliases, full names, family taxonomy and
   cross-checking dimension tables; CC BY-SA. Caveats: HTML tables are
   inconsistent, values are ranges, coverage of QFN/QFP sizes is thin.
   Scrape once into curated JSON with attribution; never fetch live
   at runtime. Wikidata has little structured package-dimension data.
4. **CompuPhase "Packages"** — purpose-built open package repository in
   documented JSON, Apache-2.0, with example standard SMT packages.
   Worth evaluating as a schema reference / seed data.
5. **JEDEC JEP-95 / JEITA outlines** (MS-012, MO-153…) — authoritative
   outline codes, but documents are paywalled/registration-gated.
   Store the code as an identifier; take dimensions from manufacturer
   drawings.
6. **Manufacturer package drawings** (WCH, TI, ST, NXP, Microchip…) —
   authoritative for an exact part's variant; link and cite, do not
   bulk-copy.

Avoid as a core dependency: SnapEDA / Ultra Librarian / Octopart-style
APIs (account/API key, restrictive terms, and a live-service
dependency that contradicts the static, no-backend design).

### 8.3 Creation flow this enables
Pick package variant → pins auto-generated (number, side, position) →
paste or type pad + functions per pin → choose view → share URL (§9).
The package database ships as a static JSON bundle with the site, so
a shared URL only needs the package ID, not its dimensions.

## 9. URL-encoded sharing, no persistence (added 2026-12-20)

Like Falstad/CircuitJS `?ctz=` links (lz-string compressed circuit in
the URL), the whole pinout travels in the link. No account, no
database, no server state; the site is a static page that renders
whatever the URL decodes to. Short links would need persistence and
are explicitly out of scope (optional later).

### 9.1 Format
`https://<site>/#p1.<base64url(deflate-raw(utf8(compact JSON)))>`

- **Fragment (`#`), not query (`?`)**: fragments are not sent to the
  server, so user data stays client-side and any static host works.
- **Version prefix** `p1.` so the schema can evolve; old links keep
  decoding via migration.
- **Compact JSON**: short keys, tuple arrays, one-letter category and
  kind codes, defaults omitted, package referenced by ID (§8) with
  only overrides embedded. Human-readable JSON/YAML remains the
  file export/import format; the URL form is a packed encoding of it.
- **Compression**: native `CompressionStream('deflate-raw')`
  (Chrome 103+, Firefox 113+, Safari 16.4+), with a small bundled
  fallback (fflate/lz-string) for older browsers. Brotli is not yet
  available for compression in Chrome, so deflate-raw it is.
- **Integrity**: append a short CRC so a link truncated by a chat app
  fails with "link incomplete" instead of rendering wrong data.
- **Safety on decode**: schema-validate everything, cap decompressed
  size (decompression-bomb guard), render all labels as text (a
  crafted link must not inject HTML/JS), unknown category/kind codes
  degrade gracefully.

### 9.2 Measured size (prototype, 2026-12-20)
Encoded with the compact schema sketch in `url-encoding-test.py`:

- CH32V003J4M6 full chart (8 pins, shared pads, all remaps):
  JSON 1,251 B → deflate-raw 489 B → **652-character fragment**.
  Comfortably shareable anywhere.
- Synthetic 20/28/48/64/100-pin parts at 5 functions/pin gave
  536–1,471 characters, but synthetic labels compress unrealistically
  well; expect roughly 1.5–2.5k characters for a real 48-pin part.
  Still fine for browsers and chat; QR codes only for small parts.

### 9.3 Consequences
- Editing updates the URL live (debounced `history.replaceState`), so
  copy-link always shares the current state — the Falstad feel.
- Catalogue parts get clean URLs (`/CH32V003J4M6`) from the static
  data files; user-created pinouts live only in `#p1.…` links and
  exported `.pinout.json` files. Both render through the same code.
- No persistence also means no recovery: the UI must make
  copy-link / download-file obvious, and warn before navigating away
  from unsaved edits.

## 10. Two URL forms: editor link and embeddable SVG (added 2026-12-20)

One payload, two doors:

1. **Editor/viewer link** — `https://<site>/#p1.<payload>`
   Opens the design website with the pinout loaded and editable.
   Fragment form: data never reaches a server; works on any static host.
2. **Embeddable image link** — `https://<site>/pinout.svg?p=p1.<payload>`
   Returns `image/svg+xml`, usable directly in Markdown
   `![CH32V003J4M6 pinout](…/pinout.svg?p=…)`, HTML `<img>`, GitHub
   READMEs, blogs and docs. Query form, because fragments are not sent
   to a server and something must render the SVG.

### 10.1 Why the SVG form needs a stateless renderer
An SVG loaded via `<img>` runs in secure static mode: no scripts, no
external resources (fonts included). So a purely static page cannot
turn a URL into an image for an `<img>` tag. Options:

- **Stateless edge function (recommended)**: a tiny worker
  (e.g. Cloudflare Worker; free tier 100k requests/day) decodes the
  payload, renders SVG with the same layout code as the editor, and
  returns it. Still no persistence, no database, no accounts — the
  URL is the storage. The URL is content-addressed and immutable, so
  responses get `Cache-Control: public, max-age=31536000, immutable`
  and an ETag from the payload hash; CDNs and GitHub's Camo proxy
  cache it like a badge (shields.io model).
- **Download-and-commit**: editor exports `.svg`/`.png` files to commit
  to a repo (today's workflow). Always available as fallback.
- **iframe/script embed**: works on sites the user controls, not in
  GitHub READMEs. Offer as a third snippet, not the main path.
- **data: URI embed**: generated in-browser; huge and stripped by
  GitHub Markdown. Not recommended.

GitHub specifics: external images go through the Camo proxy, which
requires HTTPS and a correct `image/svg+xml` content type, passes
cache headers through, and the SVG must be fully self-contained
(no web fonts — embed a subset font as data URI or convert text to
outlines; no external images).

### 10.2 Render parameters outside the payload
Same data, several renders: `&view=no-remap`, `&theme=dark`,
`&w=1200`. Defaults come from the payload. Also `/pinout.png?p=…`
(same renderer + rasteriser) for places that reject SVG
(social previews, some forums).

### 10.3 The SVG carries its own source
Generated SVG embeds: `<title>`/`<desc>` for accessibility, a link
back to the editor URL (clickable when opened directly or inlined),
and the full payload in `<metadata>`. So an SVG file found anywhere
can be dropped back into the editor to reopen the design — the image
is the project file, like the URL is.

### 10.4 Safety
Renderer validates the payload exactly like the editor (§9.1),
escapes all text, emits no script and no external references, and
serves `Content-Security-Policy: default-src 'none'; sandbox` plus
`X-Content-Type-Options: nosniff`. Payload size caps apply before
decompression.
