# Architecture

Static site, vanilla JS, no build step. Open `index.html` via any static
server (`python3 -m http.server`). Deployed on GitHub Pages.

## Files

| File | Role |
|---|---|
| `index.html` | Editor panel: 6 accordion steps (Part / Package / Function Sets / Pins / Display / Share), chart left, panel right, draggable splitter |
| `css/style.css` | Layout (14″ laptop side-by-side), chips, popup editor, dropdowns |
| `js/data.js` | Package catalogue, default function sets, lead/package colours, generic example, blank part (rows model only) |
| `js/format.js` | Canonical state + validation, JSON v1 read/write, one-time legacy draft migration |
| `js/render.js` | Pure function `renderSVG(state, {view, query}) -> string`. No DOM. Runs in Node (tests) and browser identically |
| `js/codec.js` | Share-link codec: pack/unpack tuples, deflate-raw, base64url (`p3.` only; old links error explicitly) |
| `js/app.js` | Editor state + UI wiring, pin builder, popup block editor |
| `tests/run.mjs` | Dependency-free test harness: `node tests/run.mjs` |

## Data model

A pin is **rows of blocks**, like lines in a text editor. Block types:

- function `{label, cat, kind?}` — `kind:"r"` = remap, dashed border,
  hidden in No Remapping view
- badge `{badge, cat}` — circle, only at the **beginning** of a row;
  colour comes from its function set (unified colour definition)
- comment `{comment}` — longer text, only at the **end** of a row
- spacer `{spacer:true}` — holds exactly one block slot for alignment

The physical lead aligns with the badge-led row (or first row).
`canonicalizeState` (js/format.js) is the only entry point that
validates/normalizes state — on load, import, download and encode.
There is no legacy pad model; the single compatibility shim migrates
a pre-cleanup browser draft once so work in progress is not lost.

Function sets `{name, bg, fg}` are user-defined; the renderer makes no
assumptions about label meaning or colour. Legend is auto-built from
sets actually used. Block size is uniform for every function (legend
included) and customizable.

## Renderer rules

- Title and package exactly centred; right side is an exact mirror of
  the left about the centre line.
- One gap everywhere: badge↔badge, badge↔function, function↔function,
  function↔comment (14 units at default block size).
- Labels centred with SVG `text-anchor="middle"` (never width estimates).
- Package/footprint drawing: bottom-left, true proportions, dimension
  values in mm with extension lines; pitch and lead width on different
  pins, dimension lines above their size labels.
- No attribution, URL or licence badge on charts: free for anybody.

## Sharing

Nothing is stored on a server. The `#p3.…` editor link and JSON v1
files (Download/Open JSON, drag-drop; examples are JSON v1 too) both
round-trip the whole pinout. SVG/PNG are exports only. See
`docs/data-format.md`.

## Tests

`./scripts/check.sh` — syntax-checks every JS file, renders every
catalogue part in both views, checks row-order invariants, exhaustive
JSON v1 + p3 round-trips, validation/old-link errors, example
canonical form, package metadata sanity and link length. Run before
every push.
