# Pinout Atlas

Automate IC/MCU pinout charts: pick a package, fill in pins, share a
link. Free for anybody to use — generated charts carry no attribution
or licence badge.

**Website: https://limingjie.github.io/Pinout-Atlas/** — static site,
vanilla JS, no build step. Run locally with any static server, e.g.
`python3 -m http.server`.

## How it works

- **Five steps**: Part → Package → Function Sets → Pins →
  Display & Share. Chart and editor side by side, draggable splitter.
- **Pins are rows of blocks**, like lines in a text editor: functions,
  badges (row beginning), comments (row end) and spacers for alignment.
  Drag to reorder; one popup edits every block type. Dashed border =
  remap function, hidden in the No Remapping view.
- **Function sets are yours**: define sets and their background/text
  colours; badges take colour from a set too (unified colour). The
  legend is auto-built from sets actually used.
- **Package metadata built in** (SOP/MSOP/TSSOP/DIP/SOT/QFN/LQFP/TQFP…), or a
  custom package with your own dimensions. The footprint dimension
  drawing is drawn in true proportion, toggleable.
- **No persistence**: the whole pinout is encoded in the URL,
  Falstad-style — `#p3.…` (compact tuples + deflate + base64url,
  ~642 chars for CH32V003J4M6). Nothing is stored on a server.
  Export SVG / PNG for embedding, or Download JSON (v1) and reopen
  it later with Open JSON / drag-drop.

## Develop

```sh
./scripts/check.sh   # syntax check + tests (Node >= 18, no deps)
node scripts/build-library.mjs  # dist/: SEO part pages + catalogue
```

Docs: [architecture](docs/architecture.md) ·
[data format](docs/data-format.md) ·
[JSON v1 schema](docs/pinout-atlas-v1.schema.json) ·
[requirements](docs/requirements.md) ·
[user journey](docs/user-journey.md) ·
[ideas](docs/ideas.md)

`library/` holds the curated parts collection the site's Examples
menu and Browse Library read. `archive/prototype/` holds the first
renderer sketches. `reference/` is design source material — the
original WCH charts the design was matched against, not site code.

## License

[MIT](LICENSE) © 2026 Mingjie Li. Generated charts are yours to use
freely — they carry no attribution or licence badge.

Library contributions: see [CONTRIBUTING.md](CONTRIBUTING.md) (CC0 data, PR reviewed).
