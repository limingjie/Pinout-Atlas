# Pinout Website — User Journey

## People

1. **Creator** (Mingjie, later anyone): has a datasheet, wants a chart
   like the hand-made WCH ones without Inkscape.
2. **Reader**: wiring a chip, opens a shared link or a catalogue page,
   needs "which pin is UART TX / is it 5 V tolerant / can I use it".
3. **Embedder**: writing a README/blog, wants the chart as an image
   that stays correct and links back to the editable design.

## Journey A — Create a new pinout (creator)

1. Land on site → **New pinout**. No account, nothing to install.
2. **Pick a package** from built-in metadata: search "SOP-8", "QFN-28",
   "TSSOP-20"… Each entry shows body size, pitch, pin count, aliases
   (SOIC-8 = SOP-8) and a preview drawing. Not listed? Pick the closest
   family and override pin count / body / pitch.
   → Pins appear immediately, numbered, pin 1 marked, dimension inset
   filled in. The package is never drawn by hand.
3. **Name the part**: part number, marking text, spec strip
   (core / clock / Flash / RAM / peripherals), datasheet link + version.
4. **Fill pins**, fastest first:
   - Paste a datasheet pin table (CSV/TSV or copied text) → rows are
     parsed into pad + functions, categories guessed from names
     (SDA→I2C, TX→USART, AIN→ADC…), user confirms/corrects.
   - Or click a pin and type: pad name, then functions as chips;
     toggle *remap* per function; add badges (IO / A / 5V / P / G).
   - Shared pads: "add pad to this pin" (J4M6 pin 8 = PD1+PD4+PD5)
     creates a stacked sub-row.
   - Live preview after every keystroke; validation inline
     (missing pin, duplicate, SDA without SCL, no ground…).
5. **Choose view**: Full / No Remapping / beginner-safe. One dataset,
   view is a filter — both charts always agree.
6. **Share / export** (one panel, copy buttons):
   - Editor link `/#p1.…` — opens this exact design, editable.
   - SVG embed `![PART pinout](…/pinout.svg?p=p1.…)` for README/blog,
     with `&view=no-remap&theme=dark` variants and a `<picture>`
     light/dark snippet.
   - Download SVG / PNG / PDF / `.pinout.json`.
   The URL updates live while editing, so copy-link is always current.
   No save button, no account — the link *is* the file. UI warns before
   leaving with a link never copied/downloaded.

## Journey B — Read a pinout (reader)

1. Opens editor link, catalogue page (`/CH32V003J4M6`), or clicks the
   embedded SVG in a README → lands on the chart, read-only first.
2. **Find by function**: type "UART TX", filter ADC / PWM / 5V-tolerant
   → matching pins highlight, everything else dims.
3. **Tap a pin** → detail card: pads, all functions, type badges,
   reset state, warnings (shared pad, strapping, debug, weak pin),
   remap code snippet, datasheet source.
4. Toggle Full / No Remapping, rotate / mirror for bottom view
   (with pin-order warning), compare another package of the same chip.
5. **Edit a copy** button → becomes Journey A with data preloaded;
   sharing produces a new link, original untouched.

## Journey C — Embed and keep in sync (embedder)

1. In the share panel, copy the Markdown snippet into a README.
2. GitHub renders the SVG through its image proxy; the chart is
   self-contained (embedded font subset, no external references).
3. Reader clicks the image → editor opens with the design.
4. Fix needed? Edit → new link → update one URL in the README.
   Old link keeps showing the old chart (immutable, cache-safe);
   nothing silently changes under existing pages.
5. Offline copy: the downloaded SVG embeds its source payload in
   `<metadata>`; dropping the file onto the site reopens the design.

## Journey D — Catalogue part (Mingjie publishing)

1. Creator flow, then "Publish to catalogue" = commit the data file
   to the repo (pull request). CI validates schema, renders previews,
   checks against golden images.
2. Site rebuilds statically: clean URL `/PART`, search index,
   pre-rendered SVG/PNG. Same renderer as user links — catalogue and
   user pinouts can never diverge in style.

## Key screens

- Home: search catalogue + New pinout + recent examples.
- Package picker: searchable grid with dimension previews.
- Editor: chart centre, pin table left/below (synced both ways),
  view toggles and share panel top-right.
- Pin detail: popover/card, never a page change.
- Share panel: editor link, SVG embed, PNG, downloads, QR for
  small parts.

## Failure states to design

- Truncated/corrupt link → "link incomplete" (CRC check), offer
  catalogue search instead of a wrong chart.
- Unknown package ID in an old link → render with embedded override
  dimensions, warn metadata may be stale.
- Paste-table parse misses rows → show unparsed lines, never drop
  silently.
- Very large part (100+ pins) → link still works; warn embed URL is
  long, suggest catalogue publish or file download.
