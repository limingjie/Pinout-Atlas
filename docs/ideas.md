# Improvement ideas

Investigation 2026-12-21, comparing pinout.xyz, esp32pin.com
(ESP32 Pinout Studio), lou270/pinout-image-generator,
splitbrain/pinoutleaf, STM32CubeMX, KiCad symbol generators and
pin-planner tools. Differentiators to protect: no-storage URL-as-file,
rows-of-blocks builder, user-defined function sets with unified colour,
perfect mirror symmetry, true-proportion package drawing, free for
anybody.

## Quick wins (hours)

- **Pin table view** synced with chart + CSV export (accessibility,
  CubeMX parity).
- **SVG `<title>`/`<desc>`**, aria-labels, focus-visible styles,
  contrast warning when set fg/bg < 4.5:1.
- **Rotate 180° / flip (bottom view)** with a loud "bottom view" label.
- **Validation lint**: duplicate labels, empty pins, unknown set,
  over-long labels, no power/ground — warnings, never blocking.
- **Undo/redo** + optional localStorage draft restore (label clearly
  against the "nothing stored" promise).
- **Copy as Markdown table / C header `#define`s**.
- **Print stylesheet**, PNG at chosen width/DPI, transparent background.
- **SEO basics**: meta/OG card, canonical, sitemap, robots.
- **"Report mistake" link** prefilled with part + share link.
- **Keyboard shortcuts help (?)**, arrow-key block moves.
- **Dark chart theme**, colour-blind-safe preset sets.
- **Link robustness**: CRC + friendly "link truncated" error in a
  future `p3.`; schema-validate decoded payloads, cap size.

## Medium (days)

- **Embed endpoint** `/pinout.svg?p=p2.…` (+PNG) via a stateless
  Cloudflare Worker reusing `render.js`; immutable caching, ETag =
  payload hash, CSP `default-src 'none'`. Biggest distribution lever.
- **Catalogue growth**: finish the WCH nine (F4P6, CH591F, CH592F,
  CH55xG/T), each with provenance (datasheet rev, verified date).
- **QFN four-sided diamond layout** (CH592F style); BGA grid later.
- **Import**: paste datasheet pin table (TSV/CSV/Markdown), KiCad
  `.kicad_sym`, CubeMX CSV — always preview-diff before applying.
- **Export KiCad symbol** + CSV with alternate functions.
- **Self-contained SVG** with embedded subset font (OFL).
- **Prerendered catalogue pages** `/part/CH32V003J4M6/` with inline
  SVG, pin table, per-part meta/OG — fragment links are invisible to
  crawlers, so SEO needs static pages.
- **Package database** from KiCad footprint-generator YAML (curated,
  source + licence fields), search by pin count/pitch.
- **Annotations v2**: inductor, antenna, reset pull-down, voltage
  arrow, crystal load caps; annotation popup like the block popup.
- **Function-set presets/themes**, import/export sets as JSON.
- **Compare two parts/packages** side by side.
- **i18n** (Chinese first — WCH audience).

## Big bets (weeks, decide deliberately)

- **Pin planner with conflict detection**: shared-pad collisions,
  remap-group (AFIO) conflicts, debug-pin loss, strapping/ADC
  constraints; export init code snippets.
- **Silicon-pad / package-mapping / view data model** (many-to-many,
  exposed pad, NC/DNC, per-label provenance) — enables the planner.
- **Datasheet-assisted import** with review UI and confidence marks.
- **Community catalogue via PR** with rendered previews, validation
  CI and golden-image regression. Needs the repo LICENSE decided.
- **Board layer**: dev-board silkscreen names ↔ chip pins, front/back.
- **Package image upload + pin positions** (breaks pure URL model
  unless the image stays local/export-only).

## Suggested order

Link robustness + lint + undo (trust) → pin table + a11y → embed
endpoint → catalogue/QFN → SEO pages → import/export → planner only
after the pad/package data model.

Open decisions unchanged: repo LICENSE (MIT suggested), audience
scope, default labels (UTX vs USART1_TX), custom domain.
