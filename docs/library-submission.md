# Submitting a Part to the Library

Anyone can add a part to the Pinout Atlas library. A submission is **one
JSON file** in a GitHub pull request — no account on the site, nothing
uploaded anywhere else. Library data is **CC0-1.0** (public domain);
by submitting you agree to contribute your part data under CC0-1.0.

## 1. Build the pinout in the editor

- Enter the part, package, function sets and pins.
- Work from the datasheet, not from another chart: pin numbers, pin 1,
  power and ground must match the datasheet exactly.
- Pin labels may carry markup (docs/data-format.md, "Label markup"):
  `~{RST}` draws the overline that means **active-low**, `V_{CC}` draws
  a subscript, and badges take the same markup (USB-C's `A_{1}` …
  `B_{12}`). Type it as characters in the editor — the previews show
  it formatted, and the file stores what you typed. Mark a pin
  active-low only after checking its polarity in the datasheet:
  suggestive names are not proof — `CLK INH` (74HC165), `CLR`
  (74HC393), `OE` and `STROBE` (CD4094), `WP` (AT24C256) and the
  `RST` / `SET` pins of CD4013 / CD4027 are all active-**high** and
  stay plain.
- Keep the vendor's own pin names as the datasheet prints them:
  `NRST`, `NJTRST` and `SPI2_NSS` stay as they are — the leading `N`
  is the vendor's own active-low spelling, and a bar is added only
  where a per-pin datasheet check settles the polarity. The one
  settled exception is NSS: write `~{NSS}`, with no `SPI*` prefix.
  A prime is not an overline — 74HC595's `QH'` keeps its apostrophe
  (`Q_{H}'`) — and the Arduino PWM labels (`~D3`, `~D5`, …) are
  literal text, never markup: a bare `~` starts nothing, so leave
  them exactly as written.
- If the part carries a photo or image, say where it came from in
  `meta.notes` (for example: *"Image from the ESP32-WROOM-32E datasheet
  (Espressif)"*, or the photographer and licence for a photo).

## 2. Download the JSON and name it

Use **Share → Download JSON**, then rename the file:

```
<PART>--<PKG>.json
```

Examples: `NE555--DIP-8.json`, `STM32F103C8T6--LQFP-48.json`,
`ESP32-WROOM-32--Custom.json`.

Exception: a Custom part that is a header connector names its
header geometry in the filename instead of `Custom` —
`HDR-<rows>x<positions>`, for example `ESP-01--HDR-2x4.json`,
`Raspberry-Pi-GPIO--HDR-2x20.json`, `HD44780--HDR-1x16.json`.
Its `pkg` field still reads `Custom`.

The downloaded file is in the current JSON v1 written form
(docs/data-format.md): sparse (fields at their default are
omitted — what is in the file is what your part changes),
positional sets `[name, fg, bg]` and pins `[n, row, …]` with
tagged blocks (`["f", …]` function, `["b", …]` badge, `["c", …]`
comment, `["fr", …]` remap, `["fs"]` / `["bs"]` spacers), `spec`
as an array of lines, and one combined `style.fonts` entry per
role (`[family, size, "B"|"I"|"BI"]`). You do not need to write
this form by hand — a file the site can open can be re-downloaded
in the written form — but hand-written files must use it (the
site also still opens the older object spellings).

## 3. Fill in the metadata

In the downloaded JSON's `meta` object:

| Field | What to put |
|---|---|
| `meta.source` | The datasheet URL (required) |
| `meta.license` | `CC0-1.0` |
| `meta.layer` | `Community` (a maintainer may promote it to `Verified` after checking pin 1 / power / ground against the datasheet) |
| `meta.vendor` | The manufacturer key, e.g. `wch`, `st`, `ti`, `espressif` — vendor is a field, never a folder |
| `meta.notes` | Anything a reviewer should know: datasheet revision, image credit, uncertain pins |

## 4. Place the file

```
library/<category>/<family>/<PART>--<PKG>.json
```

- `<category>` is one of the frozen list: `mcu`, `logic`, `analog`,
  `board`. (A new category is a bigger change — it needs an entry in
  `docs/decisions.md` first; open an issue instead.)
- `<family>` groups related parts: `ch32v003`, `74xx`, `opamp`,
  `arduino`, … Match the existing families where one fits.

## 5. Regenerate the library index

`library/index.json` is generated — after adding the file, run:

```
node scripts/gen-library-index.mjs
```

and commit the updated `index.json` with your part. (The test suite
fails while the index is stale. If you can't run Node, say so in the
pull request and a maintainer will regenerate it for you.)

## 6. Open the pull request

The PR template has the submission checklist — the same list as here:

- [ ] One JSON file under `library/<category>/<family>/<PART>--<PKG>.json`
- [ ] Pin 1, power and ground verified against the datasheet
- [ ] Datasheet source added to `meta.source`
- [ ] Data contributed under CC0-1.0 (`meta.license`)
- [ ] Layer is `Community` (maintainer may promote to `Verified`)

## What gets checked

- **CI validation** — the file parses as JSON v1 (schema:
  `docs/pinout-atlas-v1.schema.json`), the pin count matches the
  package, and the chart renders.
- **Human review** — a reviewer reads the pinout against the
  datasheet, especially pin 1, power and ground.
- **Merge is moderation.** A merged part appears in Browse Library
  under its category (and in the vendor view under `meta.vendor`).
  Takedown is delete + rebuild — there is no separate unpublish step.

Your share links and drafts are never published by submitting; only
the file in your pull request is.
