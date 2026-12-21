# Pinout Atlas

Automate IC/MCU pinout charts: pick a package, fill in pins, share a
link — or embed the chart as SVG anywhere.

**Website: https://limingjie.github.io/Pinout-Atlas/** — static site,
vanilla JS, no build step (`index.html` + `css/` + `js/`). Run locally with
any static server, e.g. `python3 -m http.server`.

![CH32V003J4M6 pinout](examples/CH32V003J4M6_full_v2.png)

*Prototype render from structured data — same dataset, filtered view:*

![CH32V003J4M6 pinout, no remapping](examples/CH32V003J4M6_no-remapping_v2.png)

## Idea

- **Package metadata built in** — common packages (SOP, TSSOP, MSOP,
  QFN, LQFP, DIP…) with body size, pitch, pin count and aliases,
  sourced from KiCad's footprint libraries / footprint-generator data,
  cross-checked with Wikipedia; JEDEC/JEITA outline codes as IDs.
  Creating a pinout starts from the package, never from a blank drawing.
- **No persistence** — a pinout is encoded in its URL, Falstad-style:
  `/#p1.<compressed data>` opens the editor with the design loaded.
  No account, no database.
- **Embeddable SVG** — `/pinout.svg?p=p1.…` returns the chart as an
  image for READMEs and blogs, rendered statelessly from the URL.
  The SVG embeds its own source data, so it can be reopened in the
  editor.
- **One dataset, many views** — Full / No Remapping / beginner-safe
  are filters, not separate drawings. Shared pads (e.g. CH32V003J4M6
  pin 8 = PD1+PD4+PD5) are modelled properly.

## Status

Design phase. Requirements and user journey are in `docs/`;
`prototype/` holds the first renderer sketch and the URL-encoding
size test (full CH32V003J4M6 chart = 652-character link);
`examples/` are its SVG outputs.

## Docs

- [Requirements](docs/requirements.md)
- [User journey](docs/user-journey.md)

## Open decisions

- Scope: WCH first, all MCUs, or general ICs?
- Labels: datasheet shorthand (UTX) or expanded (USART1_TX)?
- Default view: Full or No Remapping?
- Licence for code, data and generated charts
  (existing WCH-MCU-Pinouts charts are CC BY-NC-SA 4.0).
- Hosting: static editor + stateless SVG renderer (e.g. Cloudflare
  Workers) vs GitHub Pages only.
