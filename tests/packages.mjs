import { createHash } from "node:crypto";
// Packages suite — the package catalogue (js/data.js) and the committed library parts.
// One of the per-area suites imported by tests/run.mjs
// (repo-structure Phase 3: tests moved verbatim from the
// single-file suite, in their original relative order).
import { assert, fs, PACKAGES, PLACEHOLDER_PACKAGE, PKG_INDEX, allPackages, hasPackage, DEFAULT_SETS, DEFAULT_SET_COLORS, fallbackSet, blankPart, epOf, pkgById, CP_FAMILY, CP_REFERENCE, takeByNumber, canonicalizeState, jsonV1Text, parseJsonV1, renderSVG, renderPackagePreview, footprintBox, collectEntries, pack, unpack, encodeState, decodeState, GENERIC_EXAMPLE, LIBRARY_INDEX, CATALOGUE, editorSource, test, pitchMmOf, pkgOf, byPart, physicalBands } from "./harness.mjs";

await test("P7: the inline placeholder package equals packages/SOP-16.json verbatim", () => {
  const file = JSON.parse(fs.readFileSync(new URL("../packages/SOP-16.json", import.meta.url), "utf8"));
  assert.deepEqual(PLACEHOLDER_PACKAGE, file);
});

test("library index matches files, sorted, part/pkg/meta agree", () => {
  const files = [];
  (function walk(d, rel) { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const r = rel ? rel + "/" + e.name : e.name;
    e.isDirectory() ? walk(new URL(e.name + "/", d), r)
      : e.name.endsWith(".json") && e.name !== "index.json" && files.push("library/" + r);
  } })(new URL("../library/", import.meta.url), "");
  assert.deepEqual(LIBRARY_INDEX.map(c => c.url).sort(), files.sort(),
    "every library part file indexed, no orphans");
  const parts = LIBRARY_INDEX.map(c => c.part);
  assert.deepEqual(parts, [...parts].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), "index sorted by part (no pinned EXAMPLE — the Examples category is retired)");
  // The committed index must be exactly what the generator produces
  // (run scripts/gen-library-index.mjs after adding/moving a part).
  assert.deepEqual(LIBRARY_INDEX, collectEntries(new URL("..", import.meta.url).pathname),
    "committed library/index.json is fresh");
  LIBRARY_INDEX.forEach((c, i) => {
    assert.equal(CATALOGUE[i].part, c.part, c.url + " part");
    assert.equal(CATALOGUE[i].pkg, c.pkg, c.url + " pkg");
    assert.equal(CATALOGUE[i].meta.vendor, c.vendor, c.url + " vendor");
    assert.equal(CATALOGUE[i].meta.family, c.family, c.url + " family");
    assert.equal(CATALOGUE[i].meta.layer, c.layer, c.url + " layer");
    assert.equal(c.url.split("/")[1], c.category, c.url + " category is first folder");
    assert(["mcu", "logic", "analog", "board", "connector", "driver", "interface", "power", "memory", "cpu"].includes(c.category),
      c.url + " category on the frozen list");
  });
});

await test("library parts are canonical JSON v1; generic + blank are clean rows", () => {
  for (const c of LIBRARY_INDEX) {
    const text = fs.readFileSync(new URL("../" + c.url, import.meta.url), "utf8");
    assert.equal(jsonV1Text(parseJsonV1(text)), text, c.url + " canonical byte-identical");
    assert(!/"kind": null|"col":|"badges":|"setsOrder"|"showNoRemapBadge"|"blockFont"|"showPkgName"/.test(text),
      c.url + " no dead fields");
  }
  for (const s of [canonicalizeState(structuredClone(GENERIC_EXAMPLE)), canonicalizeState(blankPart("SOP-8"))])
    for (const pin of s.pins) assert(Array.isArray(pin.rows), "rows model");
});

await test("library states identical to the pre-rollout states (format rollout fixture)", () => {
  // State-identity fixture, generated at the 2026-12-25 format
  // rollout conversion from the pre-conversion library (main
  // 3dbea4e): sha256 of each part's canonical state, serialised
  // with recursively sorted object keys. The rollout changed the
  // files' representation only — if a future change alters what a
  // library file MEANS, this test fails and the fixture must be
  // regenerated deliberately (parse the pre-change library, hash
  // the same way), never silently. Regenerated once, deliberately,
  // at Phase 3 (C3): the legacy colour map applied to the captured
  // pre-rollout states — the rollout's one sanctioned state
  // change (colour names became paint values). Regenerated again,
  // deliberately, for the regulator recategorisation (Mingjie
  // 2026-12-25: "Three pins, use different sets."): only the five
  // regulator entries (78xx, 79xx, LM317, LM337, AMS1117) were
  // re-hashed from their recategorised states — INPUT/VIN pins now
  // wear Input, OUTPUT/VOUT pins wear Output, P badges dropped;
  // every other entry is untouched. Regenerated again, deliberately,
  // for the ESP32-WROOM-32 RTC_GPIOx addition (Mingjie 2026-12-25,
  // decision delegated to a datasheet check): only the WROOM-32
  // entry was re-hashed from its new state — the 16 RTC_GPIOx blocks
  // from ESP32-WROOM-32 Datasheet v3.8 Table 2, wearing a new RTC
  // set; every other entry is untouched. Regenerated again,
  // deliberately, for the NodeMCU V2 original drawing (Mingjie
  // 2026-12-26, "do it" on the decision pack's Option A): only
  // the NodeMCU entry was re-hashed from its new state — the
  // part gains its board image (original illustration drawn for
  // Pinout Atlas, embedded WebP, ESP32-S3 DevKitC-1 precedent),
  // span corrected 25.4 -> 22.86 and {rows: 2, mm: 0} gaps on
  // pins 1 and 16 encoding the 6.35 mm first centres; every
  // other entry is untouched. Regenerated again, deliberately,
  // for the NodeMCU V2 image CORRECTION (Mingjie 2026-12-26):
  // the drawing above was a misread of his approval — the part's
  // image is now the board graphic he supplied (Wikimedia
  // Commons File:Nodemcu_pins.png by 1840362vignesh, CC BY-SA
  // 4.0, cropped to the board, rotate 180, framed bodyL 49.75,
  // gap mm 1.43 on pins 1 and 16, credit spec line and
  // meta.source/meta.license per the image-credit convention);
  // only the NodeMCU entry was re-hashed from its corrected
  // state; every other entry is untouched. Regenerated again,
  // deliberately, for the silkRot amendment (Mingjie
  // 2026-12-26): the 24 Custom IMG/HDR library parts whose
  // pkgCustom now DECLARES its marking direction
  // (pkgCustom.silkRot: 90 — the value the retired per-family
  // code fallback used to supply) were re-hashed from their
  // new states; their canonical style.silkRot is 90 before
  // and after, so the change is representation only; every
  // other entry is untouched.
  // Regenerated again, deliberately, for the package `orient`
  // amendment (Mingjie 2026-12-26): the 9 Custom parts that stored
  // a part-level "orient": 0 (the 8 USB connector files plus BBC
  // micro:bit) now declare it as their package's default
  // (pkgCustom.orient: 0) and the part field is dropped; their
  // canonical states resolve step 0 before and after —
  // representation only; every other entry is untouched.
  // Regenerated again, deliberately, for Function 7 P6 (Run 4,
  // Mingjie's fix-first decision 2026-12-26): the 21 Custom
  // library parts migrated to the filled-sequence definition —
  // pkgCustom.sides carries each side's sequence (the per-pin
  // {"gap": ...} trailers are gone; their totals live in the
  // sequences' offset elements), and the stored sidePins4 is
  // dropped (canonicalize derives the identical assignment from
  // the sequences). Only those 21 entries were re-hashed, from
  // their migrated states; the golden sweep proves their
  // renders unchanged beyond the named stored-precision /
  // float-order / pin-0-seating classes; every other entry is
  // untouched.
  // Regenerated again, deliberately, for the EP redesign
  // (Mingjie 2026-12-26): the ESP32-WROOM-32 entry only — its
  // pkgCustom side-A sequence no longer carries pin 0 (the
  // redesign strips it: pin 0 is UNPLACED and renders as the
  // corner callout); the neighbouring offsets merged by
  // exactly one pitch (0.44 + 0.83 = 1.27), so every numbered
  // centre is unchanged (proven by the build's centre-identity
  // probe); every other entry is untouched.
  // Regenerated again, deliberately, for B32 (package data
  // corrections, Mingjie 2026-12-27): the 95 entries whose
  // canonical style.silkRot changes — the 92 library parts on
  // DIP packages (DIP packages now DECLARE silkRot 90, reversing
  // the 2026-12-26 omission = 0, so those parts resolve 90) and
  // the 3 parts whose stored style.silkRot: 0 override B32
  // removed (W25Q32, STM8S103F3, CY8C29466 — they now resolve
  // their packages' 90). Only those 95 entries were re-hashed,
  // from their new states; every other entry is untouched.
  // Regenerated again, deliberately, for B24 (dummy offsets,
  // Mingjie 2026-12-26): the ESP32-WROOM-32 entry only — the
  // merged inter-pin offset the EP redesign left in its pkgCustom
  // side A (0.44 + 0.83 = 1.27, exactly one pitch) is removed:
  // the solver reads an omitted interior offset as exactly one
  // pitch, so the element was dead data (decisions.md, B24
  // entry). Every numbered centre and every render is unchanged
  // (proven by the build's centre-identity probe: 4,565 centres
  // bit-exact, 1,012 renders byte-identical); every other entry
  // is untouched.
  // Regenerated again, deliberately, for B41 (library audit
  // fixes, staged 2026-12-27, pending Mingjie's push decision):
  // only the entries for the parts the audit changed were
  // re-hashed from their corrected states — verified datasheet /
  // source / spec / marking corrections, LM358 + split-supply
  // op-amp badge fixes, stale-note and image-credit updates, and
  // the removal of sets no pin references (state-identical
  // renders; the golden sweep is the proof). The ATmega328P
  // DIP-28 entry moved to its DIP-28N key with the file rename.
  // Every other entry is untouched.
  // Regenerated again, deliberately, for the USB shell
  // renumber (Mingjie 2026-12-27: "shell use 0 and keep their
  // current sides"): the six USB connector entries only — each
  // SHELL pin renumbered from its sequential number to pin 0
  // in the pin row and its side-B seat; offsets, sides and
  // every other field unchanged, no ep field added (pin 0 is
  // derived from the seat). Every other entry is untouched.
  // Regenerated again, deliberately, for the negative-rail
  // badge corrective (Mingjie 2026-12-27, "Why V- still get
  // G badge???"): only the five entries whose pins carried a
  // negative rail in the Ground set were re-hashed — LM358
  // pin 4 and LM324 pin 11 (TI SLOS068AB Table 4-1 /
  // SLOS066AE Table 5-1 name them V– / VCC–, "Negative
  // (lowest) supply or ground") and CD4051/CD4052/CD4053
  // pin 7 VEE (TI SCHS047O Tables 4-1..4-3: "Negative power
  // input") now wear the Power set with badge N, per the
  // P/N scheme; labels unchanged. Every other entry is
  // untouched.
  // Regenerated again, deliberately, for the Part-2 geometry
  // fixes (Mingjie 2026-12-27, "Fix"): only the Blue-Pill and
  // Raspberry Pi Pico entries were re-hashed from their new
  // states — the Blue-Pill image placement re-solved from the
  // board outline measured in its WebP (scaleY 1.106132 ->
  // 1.10575, offsetY -0.035142 -> -0.034234; the notes'
  // overhang figures corrected to the measured values), and the
  // Pico's image ptY 10.7 (raw chart points, scale-dependent)
  // converted to the equivalent fractional offsetY 0.006344
  // (ptY removed); every other entry is untouched.
  // Regenerated again, deliberately, for the USB shell spec
  // lines (Mingjie 2026-12-27, follow-up to the shell renumber
  // 9603559): only the six USB connector entries were
  // re-hashed — their spec text now cites the shell as pin 0
  // ("shell (pin 0)"), matching the renumbered pin data; the
  // surrounding wording of each line is unchanged and no pin
  // data changed. Every other entry is untouched.
  // Regenerated again, deliberately, for the image migration
  // (Mingjie 2026-12-27: part images move to sibling files):
  // only the 17 migrated entries were re-hashed from their new
  // states — each part's embedded WebP bytes moved to a sibling
  // <JSON-stem>.webp in the same folder (byte-identical, SHA-256
  // proven per part in the build record) and the image now
  // carries src "library/<same path>.webp" with data cleared;
  // Raspberry Pi Pico stays embedded this run as the precedence-
  // fix verification holdout and LM358 stays embedded as always,
  // so their entries are untouched. Every other entry is
  // untouched.
  // Regenerated again, deliberately, for the Blue-Pill body
  // dimension fix (Mingjie 2026-12-27, Option A): only the
  // Blue-Pill entry was re-hashed from its new state — the
  // body length now reads the full physical extent 57.704 mm
  // (53 + 0.670 USB + 4.034 SWD), the side A/C head and tail
  // offsets shifted by exactly those overhangs so every pin
  // centre is unchanged, the image scaleY/offsetY re-derived
  // (1.10575 -> 1.01561, -0.034234 -> -0.002295) so the photo
  // registration is preserved, and the notes now state both
  // the PCB size (23 x 53 mm) and the overall size
  // (23 x 57.704 mm). Every other entry is untouched.
  // Regenerated again, deliberately, for the BBC micro:bit
  // corrected edge-connector sequence (Mingjie 2026-12-27:
  // Q1 A rings at pad geometric centres, Q2 A grid centred in
  // the stored 52 mm side, Q3 accept, territory (a) Function
  // applies): only the micro:bit entry was re-hashed from its
  // new state — side A offsets are now the exact 1.27 mm grid
  // values (1.235 mm ends, 3.175 mm across each ring pad) per
  // the Foundation's 40-position edge connector, and one
  // meta.notes sentence updated to match; every other entry
  // is untouched.
  // Regenerated again, deliberately, for B42 migration batch
  // M1 (74xx label markup, Mingjie 2026-12-27): only the 13
  // M1 entries (74HC74, 74HC125, 74HC138, 74HC154, 74HC157,
  // 74HC161, 74HC164, 74HC165, 74HC245, 74HC273, 74HC373,
  // 74HC374, 74HC595) were re-hashed from their migrated
  // states — 78 pin labels gained ~{...} overlines / _{...}
  // subscripts per the B42 pin list; every other entry is
  // untouched.
  // Regenerated again, deliberately, for B42 migration batch
  // M2 (CD4000 label markup, Mingjie 2026-12-27): only the 6
  // M2 entries (CD4013, CD4021, CD4027, CD4029, CD4060,
  // CD4511) were re-hashed from their migrated states — 11
  // pin labels gained ~{...} overlines / _{...} subscripts
  // per the B42 pin list (the 12th M2 row, CD4094 pin 10
  // Q'S, was NOT migrated: its prime is a delayed output,
  // not a complement — see the B42-M2 record); every other
  // entry is untouched.
  // Regenerated again, deliberately, for B42 migration batch
  // M3 (retro CPU label markup, Mingjie 2026-12-27): only the
  // 10 M3 entries (6502, 6809, 8080, 8085, 8086, 8088,
  // MC68000, Z80, MC68HC805B6, MC68HC11A8) were re-hashed
  // from their migrated states — 69 pin labels gained
  // ~{...} overlines / _{...} subscripts per the B42 pin
  // list; every other entry is untouched.
  // Regenerated again, deliberately, for B42 migration batch
  // M4 (analog/interface label markup, Mingjie 2026-12-27):
  // only the 8 M4 entries (NE555, NE556, ADS1115, DS3231,
  // PCF8574, MAX485, CP2102, W25Q32) were re-hashed from
  // their migrated states — 16 pin labels gained ~{...}
  // overlines per the B42 pin list; every other entry is
  // untouched.
  // Regenerated again, deliberately, for B42 migration batch
  // M5 (MCU/board settled label markup, Mingjie 2026-12-27):
  // only the 26 M5 entries (CH573F, CH573X, CH582F, CH582M,
  // CH583M, PIC12C508A, PIC16C84, PIC16F628A, PIC16F84A,
  // PIC18F4550, PIC24FJ64GA002, RP2040, RP2350, Raspberry Pi
  // Pico, AT89S52, P8048AH, ATmega328P (both packages),
  // ATmega32A, ATmega32U4, ATmega8A, ATtiny85, Arduino Nano,
  // Arduino Uno, nRF52832, LPC1114FN28) were re-hashed from
  // their migrated states — 40 pin labels gained ~{...}
  // overlines per the B42 pin list; every other entry is
  // untouched. (M5-Q2 vendor names are a separate batch.)
  // Regenerated again, deliberately, for B42 migration batch
  // M5-Q2 (vendor pin names, bar only after per-pin datasheet
  // validation, Mingjie 2026-12-27): only the 33 M5-Q2 entries
  // (Blue Pill, CH32H415REU6, CH32H416RDU6, CH32H417MEU6,
  // CH32H417QEU6, CH32H417WEU6, CH32L103C8T6, CH32L103G8R6,
  // CH32L103K8U6, CH32V002F4P6, CH32V003F4P6, CH32V003J4M6,
  // CH32V004F6P1, CH32V005F6P6, CH32V006E8R6, CH32V006F8P6,
  // CH32V006K8U6, CH32V007E8R6, CH32V007K8U6, CH32V103C8T6,
  // CH32V203C8T6, CH32V203G8R6, CH32V203K8U7, CH32V208GBU6,
  // CH32V208WBU6, CH32V307RCT6, CH32V307WCU6, CH32X033F8P6,
  // CH32X035C8T6, CH32X035G8R6, STM32F100C4T6B,
  // STM32F103C8T6, STM8S103F3) were re-hashed from their
  // migrated states — 106 pin labels migrated per the B42
  // pin list (90 ~{NSS}, 14 ~{NRST}, 2 ~{NJTRST}; the
  // STM32F103C8T6 pin 40 entry includes the JNTRST ->
  // NJTRST data fix, Discrepancy 1); every other entry is
  // untouched.
  // Regenerated again, deliberately, for B42 migration batch
  // M6 (badges, Mingjie 2026-12-27): only the 1 M6 entry
  // (USB Type-C Receptacle (Full-Featured)) was re-hashed
  // from its migrated state — its 24 contact badges gained
  // _{...} subscripts per the B42 pin list (A_{1}…A_{12},
  // B_{12}…B_{1}); the other 8 M6 rows (CH591F / CH592F
  // pins 8–11, badge 5V -> 5V_{T}) were already applied in
  // B41, so those two entries are unchanged; every other
  // entry is untouched.
  // Regenerated again, deliberately, for B42 migration batch
  // M7 (subscript polish pass, Mingjie 2026-12-27): only the
  // 160 M7 entries (
  // 6502, 6809, 74HC00, 74HC02, 74HC04, 74HC08, 74HC125,
  // 74HC138, 74HC14, 74HC154, 74HC157, 74HC161, 74HC164,
  // 74HC165, 74HC245, 74HC27, 74HC273, 74HC283, 74HC32,
  // 74HC373, 74HC374, 74HC393, 74HC595, 74HC74, 74HC85,
  // 74HC86, 8080, 8085, 8086, 8088, ADS1115, AMS1117, Arduino
  // Nano, AT24C256, AT89S52, ATmega328P (DIP-28N), ATmega328P
  // (QFN-28-4x4-045), ATmega32A, ATmega32U4, ATmega8A,
  // ATtiny85, Blue Pill, CD4001, CD40106, CD4011, CD4013,
  // CD4015, CD4017, CD4021, CD4027, CD4029, CD4040, CD4046,
  // CD4049, CD4051, CD4052, CD4053, CD4060, CD4066, CD4069,
  // CD4070, CD4071, CD4081, CD4093, CD4094, CD4511,
  // CH32H415REU6, CH32H416RDU6, CH32H417MEU6, CH32H417QEU6,
  // CH32H417WEU6, CH32L103C8T6, CH32L103G8R6, CH32L103K8U6,
  // CH32V002D4U6, CH32V002F4P6, CH32V003F4P6, CH32V003J4M6,
  // CH32V004F6P1, CH32V005D6U6, CH32V005F6P6, CH32V006E8R6,
  // CH32V006F8P6, CH32V006K8U6, CH32V007E8R6, CH32V007K8U6,
  // CH32V103C8T6, CH32V203C8T6, CH32V203G8R6, CH32V203K8U7,
  // CH32V208GBU6, CH32V208WBU6, CH32V307RCT6, CH32V307WCU6,
  // CH32X033F8P6, CH32X035C8T6, CH32X035D8U6, CH32X035G8R6,
  // CH340C, CH340G, CH552/4E, CH552/4G, CH552/4T, CH573X,
  // CH591F, CH592F, CH641D, CP2102, CY8C29466, DS3231,
  // EFM8BB10F2G, ESP-01, HD44780, L293D, LM339, LM393,
  // LPC1114FN28, MAX232, MAX485, MC68000, MC68HC11A8,
  // MC68HC805B6, MCP4725, NE555, NE556, NodeMCU V2, nRF52832,
  // P8048AH, P8X32A, PCF8574, PIC12C508A, PIC16C84,
  // PIC16F628A, PIC16F84A, PIC18F4550, PIC24FJ64GA002,
  // R5F100GGAFB, Raspberry Pi Pico, RP2040, RP2350, SparkFun
  // Pro Micro, STM32F100C4T6B, STM32F103C8T6, STM8S103F3,
  // Teensy 4.0, TMS1000, USB Micro-B Receptacle (USB 2.0), USB
  // Micro-B Receptacle (USB 3.0), USB Mini-B Receptacle (USB
  // 2.0), USB Type-A Receptacle (USB 2.0), USB Type-A
  // Receptacle (USB 3.0), USB Type-B Receptacle (USB 2.0), USB
  // Type-B Receptacle (USB 3.0), USB Type-C Receptacle (Full-
  // Featured), W25Q32, Z80, Z86E08, INA219, LM741, MAX7219
  // ) were re-hashed from their migrated states — 578 pin
  // labels gained _{...} subscripts per the B42 pin list
  // (M7a power rails 323, M7b logic/analog subscripts 255;
  // no overline is introduced by this batch and no MCU port
  // label is in scope); every other entry is untouched.
  // Regenerated again, deliberately, for the B42 CD4094
  // pin 10 one-row follow-up (Mingjie 2026-12-27, override
  // ruling): only the 1 CD4094 entry was re-hashed from its
  // new state — pin 10 Q'S migrated to ~{Q_{S}} per the B42
  // pin list, applied under Mingjie's override of the M2
  // record's datasheet finding (the prime denotes a delayed
  // output, not a complement); pin 9 QS has no listed row
  // and is unchanged; every other entry is untouched.
  // Regenerated again, deliberately, for the CH32 source-URL
  // rider (Mingjie 2026-12-27, option A — WCH official URLs):
  // only the 2 rider entries (CH32V002F4P6, CH32V004F6P1)
  // were re-hashed from their new states — meta.source only,
  // the dead raw.githubusercontent.com datasheet URLs (HTTP
  // 404) replaced by the content-verified WCH official
  // download URLs (wch-ic.com/download/file?id=397 / id=398,
  // CH32V002DS0 V1.7 / CH32V004DS0 V1.9); no pin data
  // changed; every other entry is untouched.
  // Regenerated again, deliberately, for the B42 CH591/592
  // 5VT set step (Mingjie 2026-12-27, Q2 ruling A): only the
  // 2 entries (CH591F, CH592F) were re-hashed from their new
  // states — both files gained a dedicated 5VT function set
  // (white on #7a5c00, after GPIO in legend order) and the
  // pins 8–11 badge 5V_{T} moved from the Power set to 5VT
  // (PB12–PB15 are I/O pins with a 5VT attribute per
  // CH592DS1, not power pins); badge text unchanged; every
  // other entry is untouched.
  // Regenerated again, deliberately, for layout round 3
  // point 4 (footerBesideGap, Mingjie 2026-12-27; default 50
  // per his 16:00 ruling): ALL 200 entries re-hashed — every
  // canonical state gains style.spacing.footerBesideGap at
  // its default 50. Representation only, proven in the build
  // record: deleting the new key from each parsed state
  // reproduces all 200 previous hashes exactly.
  // Regenerated again, deliberately, for the spec font
  // default change (Mingjie 2026-12-27: "Set the spec font
  // default to normal text, without bold or italic"): 197
  // entries re-hashed — their canonical states' only change
  // is style.bold.spec true -> false (the canonicalize
  // default), proven in the build record: forcing bold.spec
  // back to true in each parsed state reproduces all 197
  // previous hashes exactly. The remaining 3 entries
  // (ESP-01, HD44780, Raspberry Pi GPIO) are byte-unchanged:
  // their files carry the combined font form, whose omitted
  // attrs element already made bold.spec explicitly false.
  // Regenerated again, deliberately, for the 24 stocking-list
  // additions (Mingjie 2026-12-28: the 74HC/CD4000 buying list
  // from 2026-12-10 — every type on it now has a pinout): only
  // the 24 new entries were added, hashed from their new
  // states; all 200 existing entries verified unchanged.
  // Regenerated again, deliberately, for Mingjie's own-MCU
  // additions (2026-12-28): only the 5 new entries were added
  // (CH32X035F7P6, STC8H2K12U, LGT8F328P, CH32V307VCT6,
  // ESP32-WROOM-32E); all 224 existing entries verified
  // unchanged.
  const hashes = JSON.parse(fs.readFileSync(
    new URL("./fixtures/pre-rollout-state-hashes.json", import.meta.url), "utf8"));
  const stable = v => JSON.stringify(v, (k, val) =>
    val && typeof val === "object" && !Array.isArray(val)
      ? Object.fromEntries(Object.entries(val).sort(([a], [b]) => a < b ? -1 : 1)) : val);
  assert.equal(Object.keys(hashes).length, LIBRARY_INDEX.length, "fixture covers the library");
  for (const c of LIBRARY_INDEX) {
    const text = fs.readFileSync(new URL("../" + c.url, import.meta.url), "utf8");
    const h = createHash("sha256").update(stable(parseJsonV1(text))).digest("hex");
    assert.equal(h, hashes[c.url], c.url + " canonical state unchanged by the format rollout");
  }
});

await test("library Custom parts: pkgCustom.sides fill their axes and keep every centre inside the body (Q7, Function 7 P6)", () => {
  // The Q7 gate for the Custom-package form of the filled
  // sequences: every library part that carries pkgCustom.sides
  // must fill each side's axis (an omitted interior offset reads
  // as exactly one pitch, §2.2), keep every pin centre inside
  // the body range (Q10), and seat a side-A pin 0 at that
  // side's centre (Q5). Canonicalize already enforces the
  // grammar and the one-side-per-pin rule; this test enforces
  // the geometry, the same properties the package-file suite
  // enforces for catalogue packages.
  const EPS = 0.0051; // stored 2dp half-up precision (§2.3)
  let checked = 0;
  for (const c of LIBRARY_INDEX) {
    const text = fs.readFileSync(new URL("../" + c.url, import.meta.url), "utf8");
    const st = parseJsonV1(text);
    const pc = st.pkgCustom;
    if (!pc?.sides) continue;
    checked++;
    const axisOf = k => (k === "A" || k === "C") ? pc.bodyL : pc.bodyW;
    for (const k of ["A", "B", "C", "D"]) {
      const seq = pc.sides[k], axis = axisOf(k);
      if (!seq.some(el => typeof el === "number" || "pin" in el)) continue; // a pin-less side fills vacuously
      let ref = 0, pending = null;
      const centres = [];
      for (const el of seq) {
        if (typeof el === "number" || "pin" in el) {
          const centre = ref + (pending ?? pc.pitch);
          centres.push([typeof el === "number" ? el : el.pin, centre]);
          ref = centre; pending = null;
        } else pending = el.offset;
      }
      const filled = ref + (pending ?? pc.pitch);
      assert(Math.abs(filled - axis) <= EPS,
        `${c.part} side ${k}: fills its axis (Σ ${filled.toFixed(3)} vs ${axis})`);
      for (const [n, centre] of centres) {
        assert(centre >= -EPS && centre <= axis + EPS,
          `${c.part} side ${k}: pin ${n} centre ${centre.toFixed(2)} inside the body`);
        if (n === 0 && k === "A") {
          // A pin 0 seated in side A is the EP-style seat and
          // rides at that side's centre (Q5). A pin 0 seated in
          // another side is a placed Custom pin (Mingjie
          // 2026-12-27: the USB connector shells keep their
          // side-B seats as pin 0; Custom pin 0 is placeable on
          // any side) — it is checked like every other pin
          // above: fills its axis, centre inside the body.
          assert(Math.abs(centre - axis / 2) <= 0.01,
            `${c.part}: pin 0 centred in side A (${centre.toFixed(2)} vs ${(axis / 2).toFixed(2)})`);
        }
      }
    }
  }
  assert.equal(checked, 22, "the 22 migrated Custom parts carry pkgCustom.sides");
});

await test("blankPart SOP-16: + New blank start (no sample content)", () => {
  const s = canonicalizeState(blankPart("SOP-16"));
  assert.equal(s.part, "", "part name cleared");
  assert.equal(s.pkg, "SOP-16", "blank package");
  assert.deepEqual(s.marking, [], "no silkscreen sample");
  assert.equal(s.spec, "", "no spec sample line");
  assert.equal(s.pins.length, 16, "SOP-16 pin count");
  for (const p of s.pins) assert.deepEqual(p.rows, [[]], "every pin row empty");
  assert.deepEqual(s.sets.map(x => x.name), ["GPIO", "Power", "Ground", "Default"],
    "default function sets");
  for (const view of ["full", "no-remap"]) {
    const svg = renderSVG(s, { view });
    assert(svg.startsWith("<svg"), "svg root");
    assert(!svg.includes("PA0") && !svg.includes("SWIO"), "no sample pin content");
    assert(!svg.replace(/data:image\/[^"]+/g, "").includes("NaN") && !svg.includes("undefined"), "no NaN/undefined");
  }
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert(html.indexOf('id="newBtn"') > -1, "nav New button exists");
  assert(html.indexOf('id="newBtn"') < html.indexOf('id="examplesBtn"'),
    "New button sits before Library in the nav");
  const app = editorSource();
  assert(app.includes('load(blankPart("SOP-16"))'), "New loads the blank state");
  assert(app.includes("Start a new pinout?"), "New confirm modal present");
  assert(app.includes("can't be brought back with Undo"), "modal states Undo cannot restore");
});

await test("packages have sane metadata", () => {
  assert.equal(PACKAGES.length, 107, "107 packages (DIP-4, SOP-16W, SOT-23-8, TO-220-3, TO-92-3 added 2026-12-24; DIP-28N added by the package-dimension audit fixes; QFN-28-5x5 appended for the Claude-review fixes; QFN-28-4x4-045 appended for the ATmega328P 28M1 VQFN; QFN-56, QFN-60, QFN-48-6x6 and PLCC-52 appended for the Tier 2 famous-MCU blockers; QFN-32-4x4, QFN-48-5x5, QFN-12, QFN-68, QFN-60-6x6, QFN-88, QFN-128, QSOP-24 and QSOP-28 appended for the ch32fun typicals blockers; 15 TO entries added inside the TO block by the phase (a1) expansion 2026-12-25; DIP-64 added in the DIP block for the MC68000, 2026-12-25)");
  const ssop36 = pkgById("SSOP-36");
  assert.equal(ssop36.pins, 36); assert.equal(ssop36.body, "7.6 × 10.3 mm");
  assert.equal(ssop36.pitch, "0.5 mm"); assert.equal(ssop36.span, "10.4 mm");
  // Package-dimension audit fixes F1-F5 (PACKAGE_AUDIT.md §5, approved
  // by Mingjie 2026-12-24): datasheet values, pinned so a stale edit
  // cannot silently restore the wrong dimensions.
  const dip28n = pkgById("DIP-28N");
  assert(dip28n, "F1: DIP-28N exists (Atmel 28P3 skinny DIP-28)");
  assert.equal(dip28n.type, "DIP"); assert.equal(dip28n.pins, 28);
  assert.equal(dip28n.sides, 2);
  assert.equal(dip28n.body, "7.3 × 34.7 mm"); assert.equal(dip28n.span, "7.62 mm rows");
  assert.equal(dip28n.pitch, "2.54 mm"); assert.equal(dip28n.lead, "0.5 mm");
  // DIP-28N geometry: 14 pins/side span 13 x 2.54 = 33.02 mm of pin
  // centres inside the 34.7 mm body; shoulders (span) wider than body.
  const [nW, nL] = dip28n.body.replace(" mm", "").split(" × ").map(Number);
  assert((dip28n.pins / 2 - 1) * parseFloat(dip28n.pitch) < nL, "DIP-28N pin span fits its body length");
  assert(parseFloat(dip28n.span) > nW, "DIP-28N span (shoulders) wider than body");
  assert.equal(pkgById("DIP-40").body, "13.7 × 52.3 mm", "F2: DIP-40 body (Atmel 40P6)");
  assert.equal(pkgById("DIP-24").body, "13.8 × 31.75 mm", "F3 width (E1, not the row spacing); length 31.75 per B32 (2026-12-27): TI 4040053 / JEDEC MS-011 nominal 1.250 in — the F3-era 30.5 matched no drawing");
  assert.equal(pkgById("DIP-28").body, "13.8 × 35.6 mm", "F3: DIP-28 (wide) body width is E1, not the row spacing");
  // DIP-64: Motorola Case 754-01 (P suffix) from the M68000 User's
  // Manual, Section 11, Figure 11-10 — A 81.16-81.91 (nom 81.5),
  // B 20.17-20.57 (nom 20.4), G 2.54 BSC, L 22.86 BSC. Added for
  // the MC68000 library part (Mingjie, 2026-12-25).
  const dip64 = pkgById("DIP-64");
  assert(dip64, "DIP-64 exists (Motorola MC68000, Case 754-01)");
  assert.equal(dip64.type, "DIP"); assert.equal(dip64.pins, 64);
  assert.equal(dip64.sides, 2);
  assert.equal(dip64.body, "20.4 × 81.5 mm"); assert.equal(dip64.span, "22.86 mm rows");
  assert.equal(dip64.pitch, "2.54 mm"); assert.equal(dip64.lead, "0.5 mm");
  const [w64, l64] = dip64.body.replace(" mm", "").split(" × ").map(Number);
  assert((dip64.pins / 2 - 1) * parseFloat(dip64.pitch) < l64, "DIP-64 pin span fits its body length");
  assert(parseFloat(dip64.span) > w64, "DIP-64 span (shoulders) wider than body");
  // TO family (Mingjie 2026-12-24: TO is its own family, not SOT;
  // longer pins as in reality; the pinout keeps the real component
  // ratio on pin position; the TO-220-3 thermal tab is package
  // drawing, not a pin — declared via the file's tab object
  // (tab.side; Mingjie 2026-12-25; it was pin 4, SOT-223 style,
  // until then).
  // Supersedes the F4 body/span pins that stood
  // here: body is now written in the model's convention
  // [protrusion axis × row axis] and span is the true one-sided
  // total. TO-220-3: JEDEC TO-220AB (Microchip C04-00034 Rev D) —
  // body 15.0 overall (9.0 plastic + 6.0 exposed tab) × 10.2, the
  // leads protrude 13.8 on one side, so span is the 28.8 tab-to-
  // tip; tab E1 nom 7.9 wide, hole P Ø 3.7 at Q nom 2.79.
  const to220 = pkgById("TO-220-3");
  assert(to220, "TO-220-3 exists");
  assert.equal(to220.type, "TO"); assert.equal(to220.pins, 3);
  assert.equal(to220.sides, 2); assert.equal(epOf(to220), null, "TO-220-3 has no EP");
  assert.deepEqual(to220.lr, [3, 1]);
  assert.deepEqual(to220.sidePins, [[1, 2, 3], []]);
  assert.deepEqual(to220.leadPos, [[0, 1, 2], [1]]);
  assert.equal(to220.body, "15.0 × 10.2 mm"); assert.equal(to220.span, "28.8 mm");
  assert.equal(to220.pitch, "2.54 mm"); assert.equal(to220.lead, "0.8 mm");
  assert.equal(to220.tabW, 7.9); assert.equal(to220.tabL, 6.0);
  assert.equal(to220.tabHole, 3.7); assert.equal(to220.tabHoleQ, 2.79);
  assert.equal(to220.tabSide, "right",
    "TO-220-3: the tab's physical edge, part frame (tab-as-drawing)");
  assert.equal(to220.pkgOffsets, undefined,
    "TO-220-3: no pkgOffsets (the SOT-23-3 inheritance broke true pin spacing)");
  // TO-220-3 geometry: 3 leads at 2.54 pitch span 5.08 mm of pin
  // centres inside the 10.2 mm row axis; span − body axis = the
  // 13.8 mm lead protrusion, drawn whole on the lead side.
  const [tAxis, tRow] = to220.body.replace(" mm", "").split(" × ").map(Number);
  assert((3 - 1) * parseFloat(to220.pitch) < tRow, "TO-220-3 pin span fits its body row axis");
  assert(Math.abs(parseFloat(to220.span) - tAxis - 13.8) < 0.001,
    "TO-220-3 span = body + one-sided lead protrusion");
  // TO-92-3: Microchip DS00049W (Case 29-11) — body 5.2 × 4.5,
  // the leads protrude 14.1 on one side, so span is 19.3.
  const to92 = pkgById("TO-92-3");
  assert(to92, "TO-92-3 exists");
  assert.equal(to92.type, "TO"); assert.equal(to92.pins, 3);
  assert.equal(to92.sides, 2); assert.equal(epOf(to92), null, "TO-92-3 has no EP");
  assert.deepEqual(to92.lr, [3, 0]);
  assert.deepEqual(to92.sidePins, [[1, 2, 3], []]);
  assert.deepEqual(to92.leadPos, [[0, 1, 2], []]);
  assert.equal(to92.body, "5.2 × 4.5 mm"); assert.equal(to92.span, "19.3 mm");
  assert.equal(to92.pitch, "1.27 mm"); assert.equal(to92.lead, "0.4 mm");
  assert.equal(to92.pkgOffsets, undefined, "TO-92-3: no pkgOffsets");
  assert(Math.abs(parseFloat(to92.span) - parseFloat(to92.body) - 14.1) < 0.001,
    "TO-92-3 span = body + one-sided lead protrusion");
  // Phase (a1) TO expansion (Mingjie 2026-12-25: common variants
  // only; TO-252-5 + TO-218 ruled in; values settled from
  // manufacturer drawings — SETTLED.md in the (a1) workspace).
  // pins = leads only everywhere; the tab is a drawing declared
  // via the file's tab object (w/l/hole/holeQ/side, + plastic on
  // the full-packs), never a pin.
  assert.deepEqual(PACKAGES.filter(p => p.type === "TO").map(p => p.id),
    ["TO-220-3", "TO-220-2", "TO-220-5", "TO-220F-3", "TO-220F-2",
     "TO-252-3", "TO-252-3C", "TO-252-5", "TO-263-3", "TO-263-3C",
     "TO-263-5", "TO-126", "TO-218-3", "TO-247-3", "TO-251-3",
     "TO-262-3", "TO-92-3"], "TO family membership (a1): 17 entries");
  const to220_2 = pkgById("TO-220-2");
  assert.deepEqual(to220_2.sidePins, [[1, 2], []], "TO-220-2: leads at the outer slots");
  assert.deepEqual(to220_2.leadPos, [[0, 2], [1]]); assert.deepEqual(to220_2.pkgOffsets, { 2: 1 },
    "TO-220-2: pkgOffsets holds the centre slot open");
  assert.equal(to220_2.tabHole, 3.7); assert.equal(to220_2.aliases[0], "TO-220AC");
  const to220_5 = pkgById("TO-220-5");
  assert.equal(to220_5.pins, 5); assert.deepEqual(to220_5.sidePins, [[1, 2, 3, 4, 5], []],
    "TO-220-5: straight-lead form (TI KC0005A); the staggered/offset form (onsemi CASE 314B) is a leadform of the same 1.70 grid, not catalogued");
  assert.equal(to220_5.pitch, "1.7 mm",
    "TO-220-5: e = 1.70 BSC — TI KC0005A (LM2576, SNVS107G: 4x 1.7), onsemi CASE 314A-03 G 1.702 BSC, Micrel 5-Lead TO-220 0.067in; the (a1) 2.54 put the outer lead edges 0.38 mm past the 10.2 body each side (Mingjie's falling-off catch, 2026-12-25). F2 (2026-12-27): the file stores the number 1.7 and adaptPackage composes \"1.7 mm\" under the decimal rule — Mingjie accepted the trailing-zero loss (ruling, 2026-12-27 09:24); the BSC provenance above is unchanged");
  assert.equal(to220_5.lead, "0.8 mm",
    "TO-220-5: lead width — onsemi CASE 314A D 0.635-0.965 (mid 0.80), Micrel 0.81 nom");
  assert.deepEqual(to220_5.leadPos, [[0, 1, 2, 3, 4], [1]],
    "TO-220-5: five lead positions on the row (the footprint reads leadPos by lead index)");
  // TO-220F full-packs: onsemi TO220M03REV5 + ST TO-220FP 7012510.
  const to220f = pkgById("TO-220F-3");
  assert.equal(to220f.tabPlastic, true, "TO-220F-3: tabPlastic — the tab is moulded over");
  assert.equal(to220f.body, "15.9 × 10.2 mm"); assert.equal(to220f.span, "29.6 mm");
  assert.equal(to220f.tabW, 10.2); assert.equal(to220f.tabL, 6.7);
  assert.equal(to220f.tabHole, 3.2); assert.equal(to220f.tabHoleQ, 3.3,
    "TO-220F-3: hole centre 3.3 from the tab edge (lettered 3.40/3.20; the audit's 7.0 was the support-hole reference dim)");
  const to220f2 = pkgById("TO-220F-2");
  assert.equal(to220f2.tabPlastic, true); assert.equal(to220f2.pins, 2);
  assert.deepEqual(to220f2.pkgOffsets, { 2: 1 }, "TO-220F-2 mirrors TO-220-2 on the F moulding");
  // DPAK: audited body 6.1 × 6.5 (Vishay 95016 / onsemi 369C /
  // Infineon PG-TO252-3) — the draft's 8.3 length was the
  // tab-tip-to-body-front silhouette (Mingjie's catch).
  const to252 = pkgById("TO-252-3");
  assert.equal(to252.body, "6.1 × 6.5 mm"); assert.equal(to252.span, "9.9 mm");
  assert.equal(to252.pitch, "2.29 mm"); assert.equal(to252.tabW, 5.2);
  assert.equal(to252.tabL, undefined, "TO-252-3: SMD plate — tabW only, no tabL");
  const to252c = pkgById("TO-252-3C");
  assert.deepEqual(to252c.sidePins, [[1, 3], []], "TO-252-3C: cropped centre lead — sparse [1,3]");
  assert.deepEqual(to252c.pkgOffsets, { 3: 1 }, "TO-252-3C: pkgOffsets holds pin 2's slot");
  assert.equal(to252c.pins, 2);
  assert.deepEqual(to252c.aliases, ["DPAK"], "TO-252-3C: DPAK alias (Mingjie 2026-12-25)");
  const to252_5 = pkgById("TO-252-5");
  assert.equal(to252_5.pins, 5); assert.equal(to252_5.pitch, "1.27 mm");
  assert.deepEqual(to252_5.aliases, ["DPAK"], "TO-252-5: DPAK alias (Mingjie 2026-12-25)");
  assert.equal(to252_5.tabW, 5.3); assert.equal(to252_5.lead, "0.5 mm",
    "TO-252-5: onsemi CASE 369AE (e 1.27 BSC, b 0.40–0.60, tab b2 5.14–5.54)");
  // D2PAK: audited body 9.1 × 10.2 (JEDEC MO-169 TO-263AB;
  // Vishay 96683 / ST 0079457 / onsemi 418B-04 / Nexperia SOT404B-1).
  const to263 = pkgById("TO-263-3");
  assert.equal(to263.body, "9.1 × 10.2 mm"); assert.equal(to263.span, "15.3 mm");
  assert.equal(to263.tabW, 8.4); assert.equal(to263.aliases[0], "D2PAK");
  const to263c = pkgById("TO-263-3C");
  assert.deepEqual(to263c.sidePins, [[1, 3], []]); assert.deepEqual(to263c.pkgOffsets, { 3: 1 });
  assert.equal(to263c.aliases[0], "D2PAK 2L", "TO-263-3C: the industry name (Vishay 96683)");
  assert.ok(to263c.aliases.includes("D2PAK"), "TO-263-3C: DPAK-family alias D2PAK also carried (Mingjie 2026-12-25)");
  const to263_5 = pkgById("TO-263-5");
  assert.deepEqual(to263_5.aliases, ["D2PAK"], "TO-263-5: D2PAK alias (Mingjie 2026-12-25)");
  assert.equal(to263_5.pins, 5); assert.equal(to263_5.pitch, "1.7 mm",
    "TO-263-5: onsemi CASE 418AH, e 1.70 BSC. F2 (2026-12-27): the file stores the number 1.7 and the composed string is \"1.7 mm\" — Mingjie accepted the trailing-zero loss (ruling, 2026-12-27 09:24); the BSC provenance is unchanged");
  // TO-126 (SOT32): Philips/NXP drawing — e1 2.29 BSC (the
  // circulating 2.54 is an error); tabL 5.3 = hole centre 3.75 +
  // hole radius 1.55, the smallest strip containing the hole.
  const to126 = pkgById("TO-126");
  assert.equal(to126.body, "10.8 × 7.5 mm"); assert.equal(to126.pitch, "2.29 mm");
  assert.equal(to126.tabW, 7.5); assert.equal(to126.tabL, 5.3);
  assert.equal(to126.tabHole, 3.1); assert.equal(to126.tabHoleQ, 3.75);
  assert.equal(to126.span, "26.7 mm"); assert.equal(to126.aliases[0], "SOT-32");
  // TO-218 (SOT-93): onsemi CASE 340D-02 re-verified in full;
  // tabL 6.0 by the hole-tangent rule (hole centre 4.0 + radius
  // 2.03) — the audit's 4.2 subtracted a hole-to-bottom dim.
  const to218 = pkgById("TO-218-3");
  assert.equal(to218.body, "20.3 × 15.0 mm"); assert.equal(to218.span, "31.0 mm");
  assert.equal(to218.pitch, "5.45 mm"); assert.equal(to218.lead, "0.65 mm");
  assert.equal(to218.tabW, 11.0); assert.equal(to218.tabL, 6.0);
  assert.equal(to218.tabHole, 4.05); assert.equal(to218.tabHoleQ, 4.0);
  // TO-247AC: tabHoleQ 5.5 is the two-maker production consensus
  // (IR 5.50, Vishay 5.31–5.69) against onsemi CASE 340L's
  // 6.15 BSC — conflict called in SETTLED.md; tabL 7.3 by the
  // hole-tangent rule (5.5 + 3.6/2).
  const to247 = pkgById("TO-247-3");
  assert.equal(to247.body, "21.0 × 15.9 mm"); assert.equal(to247.span, "33.9 mm");
  assert.equal(to247.pitch, "5.45 mm"); assert.equal(to247.lead, "1.2 mm");
  assert.equal(to247.tabW, 14.5); assert.equal(to247.tabL, 7.3);
  assert.equal(to247.tabHole, 3.6); assert.equal(to247.tabHoleQ, 5.5);
  // Hole-less lugs: tabW + tabL, NO tabHole — the tabPlateDraw
  // construction (plate + shrink key on tabL; only the cutout
  // keys on tabHole).
  const to251 = pkgById("TO-251-3");
  assert.equal(to251.tabL, 1.1); assert.equal(to251.tabHole, undefined,
    "TO-251-3: hole-less lug (Vishay 91362 L2 0.89–1.27)");
  assert.equal(to251.body, "7.2 × 6.5 mm"); assert.equal(to251.span, "16.5 mm");
  assert.equal(to251.aliases[0], "IPAK");
  const to262 = pkgById("TO-262-3");
  assert.equal(to262.tabW, 10.1,
    "TO-262-3: the chart draws the front lug — full body width (Infineon PG-TO262-3), not the TO-263 back paddle");
  assert.equal(to262.tabL, 1.65); assert.equal(to262.tabHole, undefined,
    "TO-262-3: hole-less lug (Vishay 91367 L1 max 1.65)");
  assert.deepEqual(to262.sidePins, [[1, 2, 3], []]);
  assert.equal(to262.body, "10.7 × 10.2 mm"); assert.equal(to262.span, "24.5 mm");
  assert.equal(pkgById("DIP-14").body, "6.35 × 19.05 mm", "F5: DIP-14 nominal length");
  assert.equal(pkgById("DIP-16").body, "6.35 × 19.05 mm", "F5: DIP-16 nominal length");
  // Claude-review package fixes (verified against primary sources,
  // 2026-12-24): values pinned so a stale edit cannot silently
  // restore the wrong dimensions.
  const qfn5 = pkgById("QFN-28-5x5");
  assert(qfn5, "C1: QFN-28-5x5 exists (SiLabs CP2102: 28-pin QFN 5x5, 0.5 pitch)");
  assert.equal(PACKAGES[PACKAGES.length - 15].id, "QFN-28-5x5", "C1: appended at the end in its bundle (append-only catalogue; QFN-28-4x4-045, the Tier 2 entries and the ch32fun entries appended after it)");
  assert.equal(qfn5.type, "QFN"); assert.equal(qfn5.pins, 28);
  assert.equal(qfn5.sides, 4);
  assert.equal(qfn5.body, "5.0 × 5.0 mm"); assert.equal(qfn5.span, "5.0 mm");
  assert.equal(qfn5.pitch, "0.5 mm"); assert.equal(qfn5.lead, "0.25 mm");
  assert(epOf(qfn5) === true, "C1: QFN-28-5x5 EP defined (boolean presence — the unified EP model stores no size)");
  // C1 guard: the original QFN-28 (WCH 4x4, 0.4 pitch) is untouched.
  const qfn28 = pkgById("QFN-28");
  assert.equal(qfn28.body, "4.0 × 4.0 mm", "C1: QFN-28 body unchanged");
  assert.equal(qfn28.pitch, "0.4 mm", "C1: QFN-28 pitch unchanged");
  assert.equal(pkgById("DIP-24N").body, "6.35 × 31.75 mm",
    "C3: DIP-24N length is the ADI N-24-1 drawing nominal 31.75 (31.24/31.75/32.51), not the review's 31.8 estimate");
  assert.equal(pkgById("DIP-4").body, "6.5 × 4.6 mm",
    "C4: DIP-4 body (Sharp PC817X outline: 6.5 across the rows, 4.58 along)");
  // QFN-28-4x4-045: the ATmega328P 28M1 VQFN (Microchip DS40002061A) —
  // same 4x4 body as QFN-28 but 0.45 mm pitch; appended at the end in
  // its bundle, QFN-28 (CH591F/CH592F, 0.4 mm) is untouched (guarded
  // by the C1 pins above).
  const vqfn28 = pkgById("QFN-28-4x4-045");
  assert(vqfn28, "QFN-28-4x4-045 exists (ATmega328P 28M1 VQFN-28)");
  assert.equal(PACKAGES[PACKAGES.length - 14].id, "QFN-28-4x4-045", "QFN-28-4x4-045 appended at the end in its bundle (append-only catalogue; Tier 2 and ch32fun entries appended after it)");
  assert.equal(vqfn28.type, "QFN"); assert.equal(vqfn28.pins, 28);
  assert.equal(vqfn28.sides, 4); assert(epOf(vqfn28) === true, "QFN-28-4x4-045 EP defined (boolean presence — the unified EP model stores no size)");
  assert.equal(vqfn28.body, "4.0 × 4.0 mm"); assert.equal(vqfn28.span, "4.0 mm");
  assert.equal(vqfn28.pitch, "0.45 mm"); assert.equal(vqfn28.lead, "0.22 mm");
  // Tier 2 famous-MCU blockers (Library desk request, 2026-12-24):
  // datasheet values, pinned so a stale edit cannot silently restore
  // the wrong dimensions. Lead follows the catalogue's 0.4-pitch QFN
  // pattern (0.2, as QFN-20/QFN-28/QFN-40).
  const qfn56 = pkgById("QFN-56");
  assert(qfn56, "QFN-56 exists (Raspberry Pi RP2040, datasheet §5.1: 7x7, 0.4 pitch, EP 3.1)");
  assert.equal(qfn56.type, "QFN"); assert.equal(qfn56.pins, 56);
  assert.equal(qfn56.sides, 4); assert(epOf(qfn56) === true, "QFN-56 EP defined (boolean presence — the unified EP model stores no size)");
  assert.equal(qfn56.body, "7.0 × 7.0 mm"); assert.equal(qfn56.span, "7.0 mm");
  assert.equal(qfn56.pitch, "0.4 mm"); assert.equal(qfn56.lead, "0.2 mm");
  const qfn60 = pkgById("QFN-60");
  assert(qfn60, "QFN-60 exists (Raspberry Pi RP2350, datasheet §14.1: 7x7, 0.4 pitch, EP 3.4)");
  assert.equal(qfn60.type, "QFN"); assert.equal(qfn60.pins, 60);
  assert.equal(qfn60.sides, 4); assert(epOf(qfn60) === true, "QFN-60 EP defined (boolean presence — the unified EP model stores no size)");
  assert.equal(qfn60.body, "7.0 × 7.0 mm"); assert.equal(qfn60.span, "7.0 mm");
  assert.equal(qfn60.pitch, "0.4 mm"); assert.equal(qfn60.lead, "0.2 mm");
  const qfn486 = pkgById("QFN-48-6x6");
  assert(qfn486, "QFN-48-6x6 exists (Nordic nRF52832 PS: QFN-48 6x6, 0.4 pitch, EP 4.6)");
  assert.equal(qfn486.type, "QFN"); assert.equal(qfn486.pins, 48);
  assert.equal(qfn486.sides, 4); assert(epOf(qfn486) === true, "QFN-48-6x6 EP defined (boolean presence — the unified EP model stores no size)");
  assert.equal(qfn486.body, "6.0 × 6.0 mm"); assert.equal(qfn486.span, "6.0 mm");
  assert.equal(qfn486.pitch, "0.4 mm"); assert.equal(qfn486.lead, "0.2 mm");
  // Guard: the existing QFN-48 (7x7, 0.5 pitch) is untouched — the
  // nRF52832 differs in body AND pitch, so it gets its own entry.
  const qfn48 = pkgById("QFN-48");
  assert.equal(qfn48.body, "7.0 × 7.0 mm", "QFN-48 body unchanged");
  assert.equal(qfn48.pitch, "0.5 mm", "QFN-48 pitch unchanged");
  // PLCC-52: its own family (Mingjie 2026-12-24: "PLCC requires a
  // separate family") — JEDEC MS-018 square PLCC (Amkor DS293):
  // body 0.752" = 19.1, span across the J-lead outer faces 20.07,
  // pitch 1.27, lead width 0.43. No EP. Appended LAST.
  const plcc52 = pkgById("PLCC-52");
  assert(plcc52, "PLCC-52 exists (Motorola 68HC11 / MC68HC805B6, JEDEC MS-018)");
  assert.equal(PACKAGES[PACKAGES.length - 10].id, "PLCC-52", "PLCC-52 appended at the end in its bundle (append-only catalogue; the ch32fun entries appended after it)");
  assert.equal(plcc52.type, "PLCC"); assert.equal(plcc52.pins, 52);
  assert.equal(plcc52.sides, 4); assert.equal(epOf(plcc52), null, "PLCC-52 has no EP");
  assert.equal(plcc52.body, "19.1 × 19.1 mm"); assert.equal(plcc52.span, "20.07 mm");
  assert.equal(plcc52.pitch, "1.27 mm"); assert.equal(plcc52.lead, "0.43 mm");
  // PLCC-52 geometry: 13 pins/side at 1.27 pitch span 15.24 mm of pin
  // centres inside the 19.1 mm body; J-lead protrusion (span - body)/2
  // is under 0.5 mm per side — the leads curl under, they do not
  // stick out like QFP feet.
  const [pW] = plcc52.body.replace(" mm", "").split(" × ").map(Number);
  assert((plcc52.pins / 4 - 1) * parseFloat(plcc52.pitch) < pW, "PLCC-52 pin span fits its body");
  assert((parseFloat(plcc52.span) - pW) / 2 < 0.5, "PLCC-52 J-lead protrusion under 0.5 mm per side");
  // ch32fun typicals blockers (Library desk request, 2026-12-24):
  // WCH datasheet package chapters, pinned against stale edits.
  // QFN-32-4x4: CH32V006DS0 V1.8 Ch.4 (QFN32 4*4mm, 0.4mm) — the
  // plain QFN-32 is the 5x5/0.5 form, hence the suffixed id.
  const qfn324 = pkgById("QFN-32-4x4");
  assert(qfn324, "QFN-32-4x4 exists (CH32V006K8U6 / CH32L103K8U6 / CH573X / CH32V007)");
  assert.equal(qfn324.type, "QFN"); assert.equal(qfn324.pins, 32);
  assert.equal(qfn324.sides, 4); assert(epOf(qfn324) === true, "QFN-32-4x4 EP defined (boolean presence — the unified EP model stores no size)");
  assert.equal(qfn324.body, "4.0 × 4.0 mm"); assert.equal(qfn324.span, "4.0 mm");
  assert.equal(qfn324.pitch, "0.4 mm"); assert.equal(qfn324.lead, "0.2 mm");
  const qfn32 = pkgById("QFN-32");
  assert.equal(qfn32.body, "5.0 × 5.0 mm", "QFN-32 body unchanged");
  assert.equal(qfn32.pitch, "0.5 mm", "QFN-32 pitch unchanged");
  // QFN-48-5x5: CH583DS1 V1.8 Ch.21 (QFN48 5*5mm, 0.35mm) for
  // CH582M/CH583M; the plain QFN-48 (7x7, 0.5) is untouched.
  const qfn485 = pkgById("QFN-48-5x5");
  assert(qfn485, "QFN-48-5x5 exists (CH582M / CH583M)");
  assert.equal(qfn485.type, "QFN"); assert.equal(qfn485.pins, 48);
  assert.equal(qfn485.sides, 4); assert(epOf(qfn485) === true, "QFN-48-5x5 EP defined (boolean presence — the unified EP model stores no size)");
  assert.equal(qfn485.body, "5.0 × 5.0 mm"); assert.equal(qfn485.span, "5.0 mm");
  assert.equal(qfn485.pitch, "0.35 mm"); assert.equal(qfn485.lead, "0.18 mm");
  // QFN-12: CH32V006DS0 V1.8 Ch.4 (QFN12 2*2mm, 0.4mm — the pitch
  // is 0.4, not the 0.5 the request estimated).
  const qfn12 = pkgById("QFN-12");
  assert(qfn12, "QFN-12 exists (CH32V002D4U6 / CH32X035D8U6 / CH32V005 D-suffix)");
  assert.equal(qfn12.type, "QFN"); assert.equal(qfn12.pins, 12);
  assert.equal(qfn12.sides, 4); assert(epOf(qfn12) === true, "QFN-12 EP defined (boolean presence — the unified EP model stores no size)");
  assert.equal(qfn12.body, "2.0 × 2.0 mm"); assert.equal(qfn12.span, "2.0 mm");
  assert.equal(qfn12.pitch, "0.4 mm"); assert.equal(qfn12.lead, "0.2 mm");
  // CH32H417DS0 V1.9 Ch.4 packages table: QFN68 8x8/0.4, QFN88
  // 10x10/0.4, QFN128 12.3x12.3/0.35 (as printed — not a typo),
  // QFN60x6 6x6/0.35.
  const qfn68 = pkgById("QFN-68");
  assert(qfn68, "QFN-68 exists (CH32V307WCU6 / CH32V208WBU6 / CH32H417WEU6)");
  assert.equal(qfn68.type, "QFN"); assert.equal(qfn68.pins, 68);
  assert.equal(qfn68.sides, 4); assert(epOf(qfn68) === true, "QFN-68 EP defined (boolean presence — the unified EP model stores no size)");
  assert.equal(qfn68.body, "8.0 × 8.0 mm"); assert.equal(qfn68.span, "8.0 mm");
  assert.equal(qfn68.pitch, "0.4 mm"); assert.equal(qfn68.lead, "0.2 mm");
  const qfn606 = pkgById("QFN-60-6x6");
  assert(qfn606, "QFN-60-6x6 exists (CH32H416RDU6 / CH32H415REU6, WCH form QFN60x6)");
  assert.equal(PACKAGES[PACKAGES.length - 5].id, "QFN-60-6x6", "QFN-60-6x6 in the appended ch32fun block");
  assert.equal(qfn606.type, "QFN"); assert.equal(qfn606.pins, 60);
  assert.equal(qfn606.sides, 4); assert(epOf(qfn606) === true, "QFN-60-6x6 EP defined (boolean presence — the unified EP model stores no size)");
  assert.equal(qfn606.body, "6.0 × 6.0 mm"); assert.equal(qfn606.span, "6.0 mm");
  assert.equal(qfn606.pitch, "0.35 mm"); assert.equal(qfn606.lead, "0.18 mm");
  // Guard: the plain QFN-60 stays the RP2350 7x7/0.4 entry — the
  // two 60-pin bodies are disambiguated by the suffixed id.
  assert.equal(qfn60.body, "7.0 × 7.0 mm", "QFN-60 (RP2350) body unchanged");
  assert.equal(qfn60.pitch, "0.4 mm", "QFN-60 (RP2350) pitch unchanged");
  const qfn88 = pkgById("QFN-88");
  assert(qfn88, "QFN-88 exists (CH32H417MEU6)");
  assert.equal(qfn88.type, "QFN"); assert.equal(qfn88.pins, 88);
  assert.equal(qfn88.sides, 4); assert(epOf(qfn88) === true, "QFN-88 EP defined (boolean presence — the unified EP model stores no size)");
  assert.equal(qfn88.body, "10.0 × 10.0 mm"); assert.equal(qfn88.span, "10.0 mm");
  assert.equal(qfn88.pitch, "0.4 mm"); assert.equal(qfn88.lead, "0.2 mm");
  const qfn128 = pkgById("QFN-128");
  assert(qfn128, "QFN-128 exists (CH32H417QEU6)");
  assert.equal(PACKAGES[PACKAGES.length - 3].id, "QFN-128", "QFN-128 in the appended ch32fun block");
  assert.equal(qfn128.type, "QFN"); assert.equal(qfn128.pins, 128);
  assert.equal(qfn128.sides, 4); assert(epOf(qfn128) === true, "QFN-128 EP defined (boolean presence — the unified EP model stores no size)");
  assert.equal(qfn128.body, "12.3 × 12.3 mm"); assert.equal(qfn128.span, "12.3 mm");
  assert.equal(qfn128.pitch, "0.35 mm"); assert.equal(qfn128.lead, "0.18 mm");
  // QSOP-24/-28: true QSOP bodies (JEDEC MO-137 form), their own
  // type since 2026-12-25 (they rode SSOP before; MO-137 3.9 body /
  // 0.635 pitch / 6.0 span vs SSOP MO-150 5.3 / 0.65 / 7.8 — the
  // split changed no dimension).
  // QSOP24 3.9*8.7mm 0.635mm (CH32V006DS0 V1.8 Ch.4); QSOP28
  // 3.9*9.9mm 0.635mm (CH32V203DS0 V3.0 Ch.5); span 6.0 (MO-137).
  const qsop24 = pkgById("QSOP-24");
  assert(qsop24, "QSOP-24 exists (CH32V006E8R6 / CH32V007 QSOP / CH32V005E6R6)");
  assert.equal(qsop24.type, "QSOP"); assert.equal(qsop24.pins, 24);
  assert.equal(qsop24.sides, 2); assert.equal(epOf(qsop24), null, "QSOP-24 has no EP");
  assert.equal(qsop24.body, "3.9 × 8.7 mm"); assert.equal(qsop24.span, "6.0 mm");
  assert.equal(qsop24.pitch, "0.635 mm"); assert.equal(qsop24.lead, "0.3 mm");
  const qsop28 = pkgById("QSOP-28");
  assert(qsop28, "QSOP-28 exists (CH32V203G8R6 / CH32X035G8R6 / CH32L103G8R6)");
  assert.equal(PACKAGES[PACKAGES.length - 1].id, "QSOP-28", "QSOP-28 appended LAST (append-only catalogue)");
  assert.equal(qsop28.type, "QSOP"); assert.equal(qsop28.pins, 28);
  assert.equal(qsop28.sides, 2); assert.equal(epOf(qsop28), null, "QSOP-28 has no EP");
  assert.equal(qsop28.body, "3.9 × 9.9 mm"); assert.equal(qsop28.span, "6.0 mm");
  assert.equal(qsop28.pitch, "0.635 mm"); assert.equal(qsop28.lead, "0.3 mm");
  for (const p of PACKAGES) {
    // >= 2 since the phase (a1) TO expansion (2026-12-25): the
    // 2-lead tab packages (TO-220-2, TO-220F-2, TO-252-3C,
    // TO-263-3C) carry pins = leads only — the tab is a drawing.
    assert(p.pins >= 2, p.id + " pin count");
    assert(parseFloat(p.pitch) > 0 && parseFloat(p.lead) > 0, p.id + " pitch/lead");
  }
});

await test("EP: boolean property on existing packages, codec flag, callout-only catalogue Pin 0, footprint clean", async () => {
  const optional = ["SOP-8","SOP-14","SOP-16","SOP-20W","SOP-24W","SOP-28W","SSOP-36",
    "TSSOP-8","TSSOP-14","TSSOP-16",
    "TSSOP-20","TSSOP-24","TSSOP-28","TSSOP-38","MSOP-8","MSOP-10","VSSOP-8","VSSOP-10"];
  for (const id of optional) {
    const ep = epOf(pkgById(id));
    assert(ep, id + " EP defined (boolean presence — was: optional/varies or sized object)");
  }
  assert.equal(epOf(pkgById("SOP-8")), true, "SOP-8 EP is boolean true (was the sized object {2.3, 2.3})");
  assert.equal(epOf(pkgById("TSSOP-16")), true, "TSSOP-16 EP is boolean true (was the sized object {3, 3})");
  for (const id of ["DFN-6","DFN-8","DFN-10","WSON-8","QFN-16","QFN-28","QFN-64"])
    assert(epOf(pkgById(id)) === true, id + " EP defined (boolean presence — no size stored)");
  for (const id of ["SSOP-16","SSOP-20","SSOP-24","SSOP-28","DIP-8","SOT-223"])
    assert.equal(epOf(pkgById(id)), null, id + " no EP checkbox");
  // EP on, no Pin 0 data (RE-PIN, EP consistency build — the
  // unified EP model): the EMPTY corner callout — line + circled
  // 0, no band, NO synthesised GND (the bottom-centre synthesis
  // is retired for catalogue parts); codec bit 16 round-trips.
  const s = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  assert(!renderSVG(s).includes("data-pin0-band") && !renderSVG(s).includes("data-ep-callout"),
    "EP default off: no Pin 0");
  s.ep = true;
  const svg = renderSVG(s);
  const grp = (svg.match(/<g data-ep-callout="1">[\s\S]*?<\/g>/) || [""])[0];
  assert(grp && !grp.includes("<rect"), "EP on, no Pin 0 data: empty callout (no band, no synthesised GND)");
  assert(!svg.includes("data-pin0-band"), "EP on: no bottom-centre fallback band (retired for catalogue)");
  assert(pack(s)[7] & 16, "codec EP bit 16 in p3");
  const back = await decodeState(await encodeState(s));
  assert.equal(back.ep, true, "EP survives link");
  const off = await decodeState(await encodeState(canonicalizeState(structuredClone(GENERIC_EXAMPLE))));
  assert.equal(off.ep, false, "EP off survives link");
  // SSOP with imported Pin 0 data: merged option shown (data
  // exists); unplaced data renders the CALLOUT (RE-PIN — was the
  // bottom-centre style; the unified model has no third drawing).
  const ssop = canonicalizeState(structuredClone(GENERIC_EXAMPLE));
  ssop.pkg = "SSOP-16"; ssop.ep = true;
  for (let n = 9; n <= 16; n++) ssop.pins.push({ n, rows: [[{ label: "P" + n, cat: "GPIO" }]] });
  ssop.pins.push({ n: 0, rows: [[{ label: "GND", cat: "Ground" }]] });
  const ssopSvg = renderSVG(ssop);
  assert(ssopSvg.includes("data-ep-callout") && !ssopSvg.includes("data-pin0-band"),
    "SSOP imported Pin 0: corner callout, not the bottom-centre band");
  // DFN inherent with Pin 0 data: callout; without data: no row
  const dfn = canonicalizeState(structuredClone(GENERIC_EXAMPLE)); dfn.pkg = "DFN-8";
  assert(!renderSVG(dfn).includes("data-pin0-band") && !renderSVG(dfn).includes("data-ep-callout"),
    "DFN no Pin 0 data, EP off: no row");
  dfn.ep = true;
  dfn.pins.push({ n: 0, rows: [[{ label: "GND", cat: "Ground" }]] });
  const dfnSvg = renderSVG(dfn);
  assert(dfnSvg.includes("data-ep-callout") && !dfnSvg.includes("data-pin0-band"),
    "DFN EP on with Pin 0 data: corner callout");
  // EP never drawn in footprint preview
  const prev = renderPackagePreview(s);
  assert(!/EP|GND/.test(prev), "footprint preview has no EP/GND");
  // multi-function EP widens the CALLOUT band (RE-PIN — was the
  // narrow bottom band; the callout band packs its chips the
  // same way: chips + 14 between and at both ends)
  const one = structuredClone(s);
  one.pins.push({ n: 0, rows: [[{ label: "GND", cat: "Ground" }]] });
  const bw = x => +((renderSVG(x).match(/<g data-ep-callout="1">[\s\S]*?<rect x="[\d.-]+" y="[\d.-]+" width="([\d.]+)" height="68"/) || [])[1]);
  assert.equal(bw(one), 150 + 28, "one-chip callout band = chip + 14 each side");
  const multi = structuredClone(s);
  multi.pins.push({ n: 0, rows: [[{ label: "GND", cat: "Ground" }, { label: "AGND", cat: "Ground" }]] });
  assert.equal(bw(multi), 2 * 150 + 3 * 14, "multi-chip callout band widens (packed)");
});

await test("take pins by number, once: one shared helper (audit #6)", () => {
  const numbered = [1, 2, 3, 4, 5, 6].map(n => ({ n, rows: [[]] }));
  // first claim wins across lists; unknown numbers drop out;
  // a missing list is empty; the claim set reports coverage.
  const { taken, seen } = takeByNumber(numbered, [[1, 2, 3], [3, 4, 99], null, [5, 6]]);
  assert.deepEqual(taken.map(l => l.map(p => p.n)), [[1, 2, 3], [4], [], [5, 6]]);
  assert.equal(seen.size, 6);
  assert.equal(takeByNumber(numbered, [[1], [2]]).seen.size, 2,
    "partial coverage stays visible to the completeness check");
  // the pattern lives in exactly one place in model.js, and
  // pinGroups' object-level guard is written once in app.js.
  const data = fs.readFileSync(new URL("../js/model.js", import.meta.url), "utf8");
  assert.equal(data.split("seen.add(p)").length - 1, 1,
    "the byN + seen + take block exists only inside takeByNumber");
  assert(data.includes("export function takeByNumber"), "helper exported from model.js");
  const app = editorSource();
  assert.equal(app.split("const once = (pins, seqSink) =>").length - 1, 1,
    "pinGroups' dedupe guard is hoisted to one definition");
});

await test("unknown-set fallback: one factory in data.js (audit #9)", () => {
  // Factory semantics: same shape, a FRESH object per call. The
  // auto-added copy lands in state.sets, whose entries the editor
  // recolours in place — a shared singleton would recolour every
  // other unknown set along with the edited one.
  const a = fallbackSet("Nope"), b = fallbackSet("Nope");
  assert.deepEqual(a, { name: "Nope", bg: "#78909c", fg: "#ffffff" });
  assert.notEqual(a, b, "each call returns a fresh object");
  a.bg = "#000000";
  assert.equal(fallbackSet("Nope").bg, "#78909c",
    "mutating one fallback leaves the next untouched");
  assert.deepEqual(DEFAULT_SET_COLORS, { bg: "#78909c", fg: "#ffffff" });
  assert.deepEqual(DEFAULT_SETS.find(s => s.name === "Default"),
    { name: "Default", ...DEFAULT_SET_COLORS },
    "the DEFAULT_SETS Default entry is the fallback colours");
  // canonicalize auto-adds a fallback set per unknown category, and
  // each auto-added set is independently editable.
  const raw = blankPart("SOP-8"); raw.sets = [];
  raw.pins[0].rows = [[{ label: "A", cat: "Ghost" }]];
  raw.pins[1].rows = [[{ label: "B", cat: "Phantom" }]];
  const s = canonicalizeState(raw);
  const ghost = s.sets.find(x => x.name === "Ghost");
  const phantom = s.sets.find(x => x.name === "Phantom");
  assert.deepEqual(ghost, fallbackSet("Ghost"));
  assert.deepEqual(phantom, fallbackSet("Phantom"));
  assert.notEqual(ghost, phantom, "auto-added sets are distinct objects");
  ghost.bg = "#111111";
  assert.equal(phantom.bg, "#78909c", "recolouring one leaves the other");
  // The colour literal lives in data.js only; every former copy site
  // routes through the factory / the colours constant. (app.js keeps
  // one palette swatch pair — a colour-picker entry, not a fallback.)
  const render = fs.readFileSync(new URL("../js/render.js", import.meta.url), "utf8");
  const app = editorSource();
  const format = fs.readFileSync(new URL("../js/format.js", import.meta.url), "utf8");
  assert(!render.includes("#78909c"), "render.js holds no fallback-colour literal");
  assert(!format.includes("#78909c"), "format.js holds no fallback-colour literal");
  assert(!/bg:\s*"#78909c"/.test(app), "app.js holds no fallback object literal");
  assert(render.includes("|| fallbackSet(name)") && app.includes("|| fallbackSet(name)"),
    "both setOf copies fall back through the factory");
  assert(format.includes("fallbackSet(b.cat)") && format.includes("DEFAULT_SET_COLORS.bg"),
    "format.js auto-add + per-field fallback route through data.js");
});

await test("Custom Auto geometry: derived from the catalogue, once (audit #11)", () => {
  // The values the derivation must reproduce — the constants the
  // editor carried as literals before the consolidation. Any drift
  // between the catalogue's reference parts and these numbers fails
  // here, loudly, instead of silently changing Custom Auto values.
  assert.deepEqual(CP_FAMILY, {
    SOIC: { bodyW: 3.9, span: 6, margin: 0.3, pitch: 1.27, lead: 0.45 },
    DIP: { bodyW: 6.35, span: 7.62, margin: 1.2, pitch: 2.54, lead: 0.5 },
    QFN: { bodyW: 4, span: 4, margin: 0.6, pitch: 0.4, lead: 0.2 },
    SOT: { bodyW: 1.6, span: 2.8, margin: 0.5, pitch: 0.95, lead: 0.4 },
    QFP: { bodyW: 10, span: 12, margin: 0.3, pitch: 0.5, lead: 0.22 },
    QSOP: { bodyW: 3.9, span: 6, margin: 0.7, pitch: 0.635, lead: 0.3 },
    TO: { bodyW: 15, span: 28.8, margin: 0.5, pitch: 2.54, lead: 0.8 },
    PLCC: { bodyW: 19.1, span: 20.07, margin: 1.7, pitch: 1.27, lead: 0.43 },
    IMG: { bodyW: 12.7, bodyL: 20.32, span: 12.7, margin: 2.5, pitch: 2.54, lead: 0 },
  }, "CP_FAMILY equals the historic constants, derived not restated");
  // Each catalogue-backed entry IS its reference part's parsed
  // geometry (first-number parse, the codebase's pattern): bodyW is
  // the body string's first number, the rest are the plain fields.
  const n1 = s => parseFloat(String(s).match(/[\d.]+/)?.[0] || 0);
  for (const [type, id] of Object.entries(CP_REFERENCE)) {
    const p = pkgById(id), f = CP_FAMILY[type];
    assert.equal(p.id, id, `${type}: reference part ${id} exists in the catalogue`);
    assert.deepEqual({ bodyW: f.bodyW, span: f.span, pitch: f.pitch, lead: f.lead },
      { bodyW: n1(p.body), span: n1(p.span), pitch: n1(p.pitch), lead: n1(p.lead) },
      `${type}: family geometry is ${id}'s catalogue geometry`);
  }
  assert.deepEqual(CP_REFERENCE, { SOIC: "SOP-8", DIP: "DIP-8", QFN: "QFN-28",
    SOT: "SOT-23-6", QFP: "LQFP-64-10x10", QSOP: "QSOP-24",
    TO: "TO-220-3", PLCC: "PLCC-52" },
    "the reference part per type is pinned (QSOP added 2026-12-25; TO/PLCC added by phase (a2))");
  // One source: the editor imports the family; no literal copy of
  // the geometry survives in app.js.
  const app = editorSource();
  const data = fs.readFileSync(new URL("../js/data.js", import.meta.url), "utf8");
  assert(app.includes("CP_FAMILY,") || app.includes("CP_FAMILY }") ||
    app.includes("CP_FAMILY,"), "app.js imports CP_FAMILY from data.js");
  assert(!app.includes("const CP_FAMILY"), "app.js holds no CP_FAMILY definition");
  for (const lit of ["bodyW:3.9,span:6.0", "bodyW:6.35,span:7.62", "bodyW:4,span:4",
      "bodyW:1.6,span:2.8", "bodyW:10,span:12"])
    assert(!app.includes(lit), `app.js no longer restates the geometry (${lit})`);
  assert(data.includes("export const CP_FAMILY"), "CP_FAMILY is exported from data.js");
});

await test("bundle: LQFP/TQFP, custom defaults (Auto removed), SEO library layers", () => {
  const qfp = PACKAGES.filter(p => ["LQFP","TQFP"].includes(p.type));
  assert.equal(qfp.length, 19, "19 LQFP/TQFP entries");
  for (const p of qfp) {
    assert.equal(p.sides, 4, p.id + " 4-sided");
    assert.equal(parseFloat(p.span), parseFloat(p.body) + 2, p.id + " span body+2");
    const box = footprintBox(p, p.id);
    assert(box.stub > 6, p.id + " true lead stub, not QFN 6");
    assert(renderPackagePreview({ pkg:p.id, pins:[], sets:[] }).includes("<svg"), p.id + " preview");
  }
  assert.equal(footprintBox(pkgById("QFN-28"), "QFN-28").stub, 6, "QFN stub stays 6");
  const custom = canonicalizeState({ part:"X", pkg:"Custom",
    pkgCustom:{ pins:64, bodyW:10, bodyL:10, span:12, pitch:.5, lead:.22,
      type:"QFP", auto:["pitch","lead","bodyW","bodyL","span"] },
    pins:Array.from({length:64},(_,i)=>({n:i+1,rows:[[]]})), sets:[] });
  assert(!("auto" in custom.pkgCustom),
    "canonical pkgCustom drops the retired auto field (accept-and-drop)");
  assert.deepEqual(unpack(pack(custom)).pkgCustom, custom.pkgCustom, "QFP custom round-trip");
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const js = editorSource();
  assert(html.includes('id="prepareSubmission"') && !html.includes('id="cpResetAuto"') &&
    !html.includes("autoSw") && !js.includes("cpAutoValues") && !js.includes("Auto would be") &&
    js.includes('fetch("catalogue.json")'), "no Auto controls remain + submission + catalogue menu");
  const build = fs.readFileSync(new URL("../scripts/build-library.mjs", import.meta.url), "utf8");
  assert(build.includes("sitemap.xml") && build.includes("catalogue.json") &&
    build.includes("Pin Table"), "SEO static build");
  const pagesUrl = new URL("../.github/workflows/pages.yml", import.meta.url);
  if (fs.existsSync(pagesUrl)) { const pages = fs.readFileSync(pagesUrl, "utf8");
    assert(pages.includes("upload-pages-artifact") && pages.includes("deploy-pages"),
      "Pages Actions workflow"); }
  const lib = [];
  (function walk(d){ for (const e of fs.readdirSync(d,{withFileTypes:true}))
    e.isDirectory() ? walk(new URL(e.name+"/",d)) :
      e.name.endsWith(".json") && e.name !== "index.json" && lib.push(new URL(e.name,d)); })(new URL("../library/",import.meta.url));
  assert.equal(lib.length, 229, "229 curated library files");
  assert(build.includes("collectEntries") && build.includes('"library"') &&
    !build.includes('"examples"'), "build copies library only, entries carry category");
  assert(js.includes('fetch("library/index.json")') && !js.includes("examples/index.json"),
    "editor falls back to the committed library index");
  for (const u of lib) { const s = parseJsonV1(fs.readFileSync(u,"utf8"));
    assert(["Verified","Community"].includes(s.meta.layer), "layer");
    assert(["CC0-1.0","CC BY-SA 4.0 (photo)"].includes(s.meta.license), "CC0 data / CC photo"); }
});

/* Function 7 Q7: fill + schema validation for the package FILES.
   Runs inside the suite, so check.sh fails on a non-filling or
   schema-invalid package (PLAN-REVISED §1.9). The structural checks
   mirror docs/package-v1.schema.json; the fill checks are the ones a
   schema cannot state: per populated side, Σ offsets (an omitted
   interior offset reads as exactly one pitch) = the side's length
   within 0.005 mm at stored precision; every pin centre inside its
   side; pin numbers unique with count == pins; pin 0 at most once,
   in side A, centred; no negative offsets. */
await test("package files: schema shape + fill + inside-body (Q7)", () => {
  const idx = JSON.parse(fs.readFileSync(new URL("../packages/index.json", import.meta.url), "utf8"));
  assert.equal(idx.length, 107, "107 packages in the index");
  assert.deepEqual(idx.map(e => e.id), PACKAGES.map(p => p.id),
    "index order = the catalogue order (append-only)");
  for (const e of idx) {
    const f = JSON.parse(fs.readFileSync(new URL("../" + e.url, import.meta.url), "utf8"));
    assert.equal(f.id, e.id, e.id + " file id matches index + filename");
    assert.equal(f.type, e.type, e.id + " type");
    assert.equal(f.pins, e.pins, e.id + " pins");
    for (const k of ["aliases", "body", "span", "pitch", "lead"])
      assert(f[k] !== undefined, `${e.id}: required field ${k}`);
    // Measures (F2, 2026-12-27): the file stores numbers, not
    // display strings — body an {w, l} object (w = the first
    // number of the pre-F2 "W × L mm" string, the bodyDimsOf
    // [W, L] contract), span/pitch/lead plain positive numbers,
    // mm implied. Display strings are composed by adaptPackage
    // and never stored. Mirrors the schema's measure properties.
    assert(f.body && typeof f.body === "object" && !Array.isArray(f.body),
      `${e.id}: body is an {w, l} object (F2)`);
    assert.deepEqual(Object.keys(f.body).sort(), ["l", "w"],
      `${e.id}: body carries exactly {w, l}`);
    for (const k of ["w", "l"])
      assert(typeof f.body[k] === "number" && f.body[k] > 0,
        `${e.id}: body.${k} is a positive number`);
    for (const k of ["span", "pitch", "lead"])
      assert(typeof f[k] === "number" && f[k] > 0,
        `${e.id}: ${k} is a positive number (F2)`);
    // silkRot (amendment, 2026-12-26; REVERSED for DIP by B32,
    // 2026-12-27): the schema's enum field. The generator rule:
    // every package declares its effective marking direction
    // explicitly (90) — DIP packages included, since B32 reversed
    // the 2026-12-26 choice that DIP files omit the field
    // (real DIPs are marked along their length; decisions.md,
    // B32 amendment entry). No other value ships in the
    // catalogue — an exception is a deliberate data edit to one
    // file, which this assertion then flags for a matching
    // test update.
    assert([0, 90, 180, 270].includes(f.silkRot), `${e.id}: silkRot in the schema enum`);
    assert.equal(f.silkRot, 90, `${e.id}: packages declare silkRot 90 (DIP included, B32)`);
    // orient (amendment 2, 2026-12-26): optional STEP INDEX,
    // range-checked against the package's side structure (Q7) —
    // 0-3 two-sided, 0-7 four-sided. Absent = class default.
    if ("orient" in f) {
      assert(Number.isInteger(f.orient), `${e.id}: orient is an integer step`);
      assert(f.orient >= 0 && f.orient <= (e.sides === 4 ? 7 : 3),
        `${e.id}: orient in range for its side structure`);
    }
    // tab (F1, 2026-12-27): the six flat tab fields are grouped
    // into one object with lowercase keys — mirrors the schema's
    // `tab` property. w required; l/hole/holeQ/side optional (all
    // five pre-F1 combinations stay legal); side speaks ABCD;
    // plastic present only when true. No flat tab* field survives
    // at the top level. The pin-tab exception (Mingjie's scope
    // addition, 2026-12-27 08:45): a tabW carrier with neither
    // side nor l is a pin-tab and must declare "pin" — the census
    // finds exactly one (SOT-223, pin 4, pinned below); any other
    // package growing that shape fails here until its pin is
    // ruled, and a pin-tab shape WITHOUT pin fails outright.
    const isPinTabShape = "tab" in f && !("side" in f.tab) && !("l" in f.tab);
    if (isPinTabShape) assert("pin" in f.tab, `${e.id}: pin-tab shape must declare tab.pin`);
    if ("tab" in f && "pin" in f.tab) {
      assert.equal(e.id, "SOT-223", `${e.id}: tab.pin is SOT-223-only until another pin-tab is ruled`);
      assert.equal(f.tab.pin, 4, "SOT-223: the tab is pin 4 (alone in side C)");
      assert.equal(f.tab.w, 3, "SOT-223: tab width 3 mm");
    }
    for (const k of ["tabW", "tabL", "tabHole", "tabHoleQ", "tabSide", "tabPlastic"])
      assert(!(k in f), `${e.id}: flat ${k} retired by F1 — the tab object carries it`);
    if ("tab" in f) {
      const t = f.tab;
      assert(t && typeof t === "object" && !Array.isArray(t), `${e.id}: tab is an object`);
      assert.deepEqual(Object.keys(t).filter(k => !["w", "l", "hole", "holeQ", "side", "pin", "plastic"].includes(k)), [],
        `${e.id}: tab carries only the F1 keys`);
      assert(typeof t.w === "number" && t.w > 0, `${e.id}: tab.w is a positive number (required)`);
      for (const k of ["l", "hole", "holeQ"])
        if (k in t) assert(typeof t[k] === "number" && t[k] > 0, `${e.id}: tab.${k} is a positive number`);
      if ("side" in t) assert(["A", "B", "C", "D"].includes(t.side), `${e.id}: tab.side speaks ABCD`);
      if ("pin" in t) assert(Number.isInteger(t.pin) && t.pin >= 1,
        `${e.id}: tab.pin is a positive integer (pin-tab, data-only until F6)`);
      if ("plastic" in t) assert.equal(t.plastic, true, `${e.id}: tab.plastic is sparse-true`);
    }
    assert(Array.isArray(f.aliases), e.id + " aliases is an array");
    const [W, L] = [f.body.w, f.body.l], pitch = f.pitch;
    const sideLen = { A: L, C: L, B: W, D: W }; // §1.2: A/C along L, B/D along W
    assert.deepEqual(Object.keys(f.sides).sort(), ["A", "B", "C", "D"], e.id + " ABCD sides");
    const seen = new Map(); let pin0 = null;
    for (const s of ["A", "B", "C", "D"]) {
      const seq = f.sides[s]; assert(Array.isArray(seq), `${e.id}/${s} sequence is an array`);
      let acc = 0; const centres = [];
      seq.forEach((el, i) => {
        if (el && typeof el === "object" && "offset" in el) {
          assert.deepEqual(Object.keys(el), ["offset"], `${e.id}/${s} offset element shape`);
          assert(typeof el.offset === "number" && el.offset >= 0, `${e.id}/${s} offset >= 0`);
          acc += el.offset; return;
        }
        const n = typeof el === "number" ? el : el?.pin;
        assert(Number.isInteger(n) && n >= 0, `${e.id}/${s} pin element is a pin number or {pin,rows}`);
        if (el && typeof el === "object") assert(Number.isInteger(el.rows) && el.rows >= 1, `${e.id}/${s} rows >= 1`);
        const prev = seq[i - 1];
        if (i > 0 && (typeof prev === "number" || (prev && "pin" in prev))) acc += pitch; // omitted interior = pitch
        centres.push([n, acc]); seen.set(n, (seen.get(n) || 0) + 1);
        if (n === 0) pin0 = { side: s, centre: acc };
      });
      if (!centres.length) continue;
      assert(Math.abs(acc - sideLen[s]) <= 0.0051,
        `${e.id}/${s} fills: Σ offsets ${acc.toFixed(4)} vs side length ${sideLen[s]}`);
      for (const [n, c] of centres)
        assert(c >= 0 && c <= sideLen[s], `${e.id}/${s} pin ${n} centre ${c} inside body`);
    }
    const numbered = [...seen.keys()].filter(n => n !== 0);
    assert.equal(numbered.length, f.pins, `${e.id}: sequence carries exactly pins numbered pins`);
    for (const [n, c] of seen) assert.equal(c, 1, `${e.id}: pin ${n} appears exactly once`);
    if (f.ep) {
      // EP CONSISTENCY (2026-12-26, Mingjie's unified EP model —
      // supersedes the EP redesign's four-side-only strip and
      // Q5's two-side placement): NO catalogue package carries
      // pin 0 in any sequence, two-side included. A defined EP
      // is UNPLACED; the renderer draws the corner callout.
      assert(!pin0, `${e.id}: EP package carries NO pin 0 in any sequence (unified model: callout)`);
    } else assert(!pin0, `${e.id}: no pin 0 without an EP`);
  }
});

await test("package registry serves the files as source of truth (P2)", () => {
  assert.equal(allPackages().length, 107, "registry holds all 107 packages");
  for (const p of PACKAGES) {
    const r = pkgById(p.id);
    assert(r.sidesABCD, p.id + " registry entry carries sidesABCD");
    for (const k of Object.keys(p))
      assert.deepEqual(r[k], p[k], `${p.id}: registry field ${k} matches the file-derived value`);
  }
  assert(hasPackage("SOT-23-3") && !hasPackage("NOPE-1"), "hasPackage");
  assert.deepEqual(pkgById("SOT-23-3").sidesABCD.A,
    [{ offset: 0.5 }, 1, { offset: 1.9 }, 2, { offset: 0.5 }], "SOT-23-3 side A per PLAN §2.2");
});

await test("B24/B32: no dummy offsets — an inter-pin offset within ±0.02 of one pitch is not stored", () => {
  // The solver reads an omitted interior offset as exactly one
  // pitch (solveSequenceSide), so a stored {"offset": pitch}
  // between two pin elements is dead data: it changes no centre,
  // and the format does not keep it (decisions.md, B24 entry).
  // B32 (2026-12-27) WIDENS the guard from exact-pitch to
  // ±0.02 mm of pitch: the EP-consistency merges also left
  // near-pitch residue (1.26 at pitch 1.27, 0.64 at 0.65,
  // 0.34 at 0.35) that is the same defect class — residue of a
  // removed slot, not an authored position — and §1 of the B32
  // corrections deleted those. The reviewed census proves no
  // intentional interior offset sits within the band (the
  // do-not-remove packages TO-220-2, TO-220F-2, TO-252-3C,
  // TO-263-3C, SOT-223, SOT-23-3, SOT-23-5, SC-70-5, SOT-89
  // all clear it). Leading/trailing offsets anchor the row's
  // ends and are never dummies, whatever their value; runs of
  // consecutive offsets are judged as data, not by this rule.
  // SCOPE OF THE BAND (B32 build note): the ±0.02 band applies
  // to catalogue PACKAGES — the population the census covered.
  // Library pkgCustom sequences keep the original exact-pitch
  // rule: they are authored part data, and BBC micro:bit's
  // pkgCustom carries interior offsets of 1.28 against a
  // nominal 1.27 pitch throughout side A — a consistent real
  // spacing, not residue — so a ±0.02 band over pkgCustom
  // would false-positive on it. Flagged in the B32 record for
  // Mingjie; micro:bit's data is NOT changed by B32.
  const isPin = el => typeof el === "number" ||
    (el && typeof el === "object" && "pin" in el);
  const offenders = [];
  const walk = (owner, pkg, band) => {
    const pitch = pitchMmOf(pkg);
    for (const key of ["A", "B", "C", "D"]) {
      const seq = pkg?.sidesABCD?.[key];
      if (!Array.isArray(seq)) continue;
      for (let i = 1; i + 1 < seq.length; i++) {
        const el = seq[i];
        if (el && typeof el === "object" && "offset" in el &&
            isPin(seq[i - 1]) && isPin(seq[i + 1]) &&
            Math.abs(el.offset - pitch) <= band)
          offenders.push(`${owner} side ${key}: {"offset": ${el.offset}} ` +
            `between pins ${seq[i - 1]?.pin ?? seq[i - 1]} and ${seq[i + 1]?.pin ?? seq[i + 1]}`);
      }
    }
  };
  for (const e of PKG_INDEX) walk(e.id, pkgById(e.id), 0.02);
  for (const c of LIBRARY_INDEX) {
    const st = byPart(c.part);
    if (st.pkgCustom?.sides) walk(c.part, pkgOf(st), 0);
  }
  assert.deepEqual(offenders, [], "dummy / near-pitch residue offsets are not stored");
});

await test("B32: every populated package side's total travel == its body side length, exactly", () => {
  // The QSOP defect class (B32, 2026-12-27): QSOP-24/QSOP-28's
  // stored ends summed to a total travel 0.005 mm OVER the body
  // — invisible to an uneven-ends census (QSOP-24's ends were
  // equal) and inside the Q7 fill test's 0.0051 tolerance. This
  // test is EXACT: all quantities are scaled to integer units
  // of 0.0001 mm (offsets carry at most 4dp after B32; pitch and
  // body measures parse exactly at that scale), omitted interior
  // offsets read as one pitch, and a populated side's total
  // travel must equal its side length with zero remainder.
  const u = v => Math.round(v * 10000);
  for (const e of PKG_INDEX) {
    const f = JSON.parse(fs.readFileSync(new URL("../" + e.url, import.meta.url), "utf8"));
    const [W, L] = [f.body.w, f.body.l], pitch = f.pitch;
    const sideLen = { A: L, C: L, B: W, D: W }; // §1.2: A/C along L, B/D along W
    for (const s of ["A", "B", "C", "D"]) {
      const seq = f.sides[s];
      let acc = 0, pins = 0;
      seq.forEach((el, i) => {
        if (el && typeof el === "object" && "offset" in el) { acc += u(el.offset); return; }
        pins++;
        const prev = seq[i - 1];
        if (i > 0 && (typeof prev === "number" || (prev && "pin" in prev)))
          acc += u(pitch); // omitted interior = pitch
      });
      if (!pins) continue;
      assert.equal(acc, u(sideLen[s]),
        `${e.id}/${s}: total travel ${(acc / 10000)} == side length ${sideLen[s]} exactly`);
    }
  }
});

await test("PLCC-52 ship (2026-12-27): pin 1 is the middle pin of side C", () => {
  // Mingjie approved the prototype ("Ship it.", 2026-12-27
  // 00:19): PLCC numbering does not start at a corner — pin 1
  // is the middle pin (7th of 13) of side C and numbering runs
  // counter-clockwise from it. The sequences below are the
  // definition; offsets unchanged from the corner-numbered form.
  const p = pkgById("PLCC-52");
  const off = v => ({ offset: v });
  assert.deepEqual(p.sidesABCD.A,
    [off(1.93), 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, off(1.93)], "side A");
  assert.deepEqual(p.sidesABCD.B,
    [off(1.93), 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, off(1.93)], "side B");
  assert.deepEqual(p.sidesABCD.C,
    [off(1.93), 7, 6, 5, 4, 3, 2, 1, 52, 51, 50, 49, 48, 47, off(1.93)], "side C (pin 1 interior)");
  assert.deepEqual(p.sidesABCD.D,
    [off(1.93), 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, off(1.93)], "side D");
});

await test("PLCC-52 ship (2026-12-27): a quad package's physicalBands equal its stored sequences", () => {
  // Quad assignment reads the definition sequences
  // (physicalBands: sidesABCD authoritative when present —
  // A = left, B = bottom, C = right, D = top); the
  // number-perimeter derivation is only the fallback for a
  // quad package carrying no sequences. For every catalogue
  // quad package the bands' pin lists must equal the stored
  // sequences' pin lists, side for side.
  const pinsOf = seq => (seq || []).flatMap(e =>
    typeof e === "number" ? (e === 0 ? [] : [e])
    : (e && "pin" in e && e.pin !== 0) ? [e.pin] : []);
  for (const e of PKG_INDEX) {
    const pkg = pkgById(e.id);
    if (pkg.sides !== 4 || !pkg.sidesABCD) continue;
    const numbered = Array.from({ length: pkg.pins + 1 }, (_, n) => ({ n }));
    const bands = physicalBands(pkg, numbered);
    const nums = list => list.map(p => p.n);
    assert.deepEqual(nums(bands.left), pinsOf(pkg.sidesABCD.A), `${e.id}: left band == side A sequence`);
    assert.deepEqual(nums(bands.bottom), pinsOf(pkg.sidesABCD.B), `${e.id}: bottom band == side B sequence`);
    assert.deepEqual(nums(bands.right), pinsOf(pkg.sidesABCD.C), `${e.id}: right band == side C sequence`);
    assert.deepEqual(nums(bands.top), pinsOf(pkg.sidesABCD.D), `${e.id}: top band == side D sequence`);
  }
});
