// Shared test harness + fixtures for the Pinout Atlas suites.
// tests/run.mjs (the entry point scripts/check.sh runs) imports the
// per-area suites — packages, format, codec, render, editor — and
// each suite registers its tests through the `test` defined here;
// report() prints the summary and sets the exit code. Every helper
// or fixture the suites share lives in this one file.
// (Repo-structure Phase 3: split from the single-file tests/run.mjs;
// the code below moved verbatim.)
import assert from "node:assert";
import fs from "node:fs";
import { DEFAULT_SETS, DEFAULT_SET_COLORS, fallbackSet, blankPart, epOf, pkgById, registerPackages, allPackages, hasPackage, CP_FAMILY, CP_REFERENCE, PLACEHOLDER_PACKAGE, LEAD_COLORS, PKG_COLORS, MARKING_COLORS, activePins, pinHasContent, pin0DefOf, pin0DefinedFor } from "../js/data.js";
import { chartSides, chartBands, physicalBands, rotateSides, rotateSideKeys, twoBandSides, takeByNumber, SIDE_KEYS, defaultRightOrder, effectiveRightOrder, lineHeightPt, pairPitchPt, unitKFor, pitchMmOf, orientOf, orientDefault, selSidesOf, sideCapability, ratioCapable, bodyDimsOf, solveSideSequences, turnBands, fitBlockFont, fitCommentFont } from "../js/model.js";
import { parseLabelRuns, stripMarkup, visibleUnits, markupToHtml, labelMatches, labelWidth } from "../js/markup.js";
import { canonicalizeState, toJsonV1, jsonV1Text, parseJsonV1, fromJsonV1, parseNumText, fmtNum, stepNumText, CUSTOM_AUTO_KEYS, CUSTOM_PKG_TYPES, SPACING_KEYS, DEFAULT_SPACING, STYLE_DEFAULTS, LINK_SPACING_KEYS, legacyDefaultOrder, svgViewBoxSize, FONT_KEYS, VIEW_VALUES, META_KEYS, PIN_NUM_STYLES, RIGHT_ORDERS, SIDE_DIR_KEYS, JSON_TOP_KEYS, JSON_DISPLAY_KEYS, JSON_STYLE_KEYS, JSON_PKG_CUSTOM_KEYS, JSON_HEADER_KEYS, JSON_IMAGE_KEYS, JSON_SET_KEYS, JSON_PIN_KEYS, JSON_BLOCK_KEYS, rederiveSides, epAvailable, deriveSidePins4 } from "../js/format.js";

/* The retired built-in EXAMPLE state, kept as a local fixture (the
   editor no longer ships it — first load lands on the LM358 library
   part, + New is blankPart("SOP-16")). Same content the old
   data.js GENERIC_EXAMPLE carried. */
const _setsNamed = names => structuredClone(names.map(n => DEFAULT_SETS.find(s => s.name === n)));
const _fn = (label, cat, kind) => kind ? { label, cat, kind } : { label, cat };
const _badge = (text, cat) => ({ badge: text, cat });
const GENERIC_EXAMPLE = {
  part: "EXAMPLE", subtitle: "", pkg: "SOP-8", marking: ["EXAMPLE", "SOP-8"], logo: "",
  spec: "Generic example — edit anything, or open an example above",
  sets: _setsNamed(["GPIO","Power","XTAL","Debug","I2C","PWM","USART","ADC","Ground"]),
  pins: [
    { n: 1, rows: [[_badge("IO","GPIO"), _fn("PA0","GPIO"), _fn("ADC0","ADC"), _fn("TX","USART")]] },
    { n: 2, rows: [[_badge("IO","GPIO"), _fn("PA1","GPIO"), _fn("OSCI","XTAL")]] },
    { n: 3, rows: [[_badge("IO","GPIO"), _fn("PA2","GPIO"), _fn("OSCO","XTAL")]] },
    { n: 4, rows: [[_badge("P","Power"), _fn("VDD","Power"), { comment: "3.3V" }]] },
    { n: 5, rows: [[_badge("G","Ground"), _fn("GND","Ground")]] },
    { n: 6, rows: [[_badge("IO","GPIO"), _fn("PB0","GPIO"), _fn("SDA","I2C"), _fn("PWM0","PWM")]] },
    { n: 7, rows: [[_badge("IO","GPIO"), _fn("PB1","GPIO"), _fn("SCL","I2C"), _fn("RX_","USART","r")]] },
    { n: 8, rows: [[_badge("IO","GPIO"), _fn("PB2","GPIO"), _fn("SWIO","Debug")]] },
  ],
};
// Library parts are standalone JSON (the submission format); tests
// load the same committed index + files the site loads, so a broken
// submission fails here.
// Package registry (Function 7 P2): tests register every package
// from disk — packages/index.json + packages/<id>.json — so the
// suite runs with the package FILES as the source of truth, the
// synchronous disk-backed counterpart of the app's lazy fetch.
const PKG_INDEX = JSON.parse(fs.readFileSync(new URL("../packages/index.json", import.meta.url), "utf8"));
{
  const filesById = {};
  for (const e of PKG_INDEX)
    filesById[e.id] = JSON.parse(fs.readFileSync(new URL("../" + e.url, import.meta.url), "utf8"));
  registerPackages(PKG_INDEX, filesById);
}
// The catalogue list the suites assert against (P7: the in-code
// PACKAGES table is deleted; the registered packages, in index
// order, are the same list).
const PACKAGES = allPackages();
const LIBRARY_INDEX = JSON.parse(fs.readFileSync(new URL("../library/index.json", import.meta.url), "utf8"));
const CATALOGUE = LIBRARY_INDEX.map(c =>
  parseJsonV1(fs.readFileSync(new URL("../" + c.url, import.meta.url), "utf8")));
const byPart = part => CATALOGUE.find(p => p.part === part);
// The editor source: js/app.js (entry + shared editor state) plus the
// js/editor/*.js modules it was split into (repo-structure Phase 2).
// Source assertions that used to read app.js alone read the whole
// editor here — the same code and the same counts, at the new file
// boundaries. (File-specific import assertions read their file
// directly instead.)
const EDITOR_FILES = ["app.js", "editor/blockint.js", "editor/files.js",
  "editor/image.js", "editor/layout.js", "editor/package.js",
  "editor/pins.js", "editor/popups.js", "editor/sets.js",
  "editor/colorctl.js",
  "editor/theme-picker.js"];
const editorSource = () => EDITOR_FILES
  .map(f => fs.readFileSync(new URL("../js/" + f, import.meta.url), "utf8")).join("\n");
import { renderSVG, renderPackagePreview, footprintBox, pkgOf, editorSides, editorBands, esc } from "../js/render.js";
import { collectEntries, slug } from "../scripts/library-index.mjs";
import { pack, unpack, encodeState, decodeState } from "../js/codec.js";
import { THEMES, themeSetColor, contrast } from "../js/themes.js";
import { brandGroup, brandStackedGroup, brandStackW, brandStackH, BRAND_PINOUT_EM, BRAND_ATLAS_EM } from "../js/brand.js";

/* B43 Phase 1 (amended plan): fixture loading + render cache.
   The gate's fixture set is loaded from tests/fixtures/: the pinned
   real parts (real-parts.txt), the pinned packages
   (pinned-packages.txt), the synthetic part fixtures (parts/*.json,
   v1 written form, loaded exactly as library files are) and the
   synthetic package fixtures (packages/*.json, pkgCustom forms).
   A3 render-once-assert-many: fixtureRender() renders a fixture
   state once per (part, variant, step, kind) and caches the string;
   every B43 assertion reads the cache. renderCacheStats() exposes
   the miss count so the suite can prove no fixture is re-rendered. */
const _fixtureLines = name => fs.readFileSync(new URL("./fixtures/" + name, import.meta.url), "utf8")
  .split("\n").map(s => s.trim()).filter(s => s && !s.startsWith("#"));
const FIXTURE_PART_PATHS = _fixtureLines("real-parts.txt");
const FIXTURE_PARTS = FIXTURE_PART_PATHS.map(rel =>
  parseJsonV1(fs.readFileSync(new URL("../" + rel, import.meta.url), "utf8")));
const FIXTURE_PACKAGE_IDS = _fixtureLines("pinned-packages.txt");
const FIXTURE_PACKAGES = FIXTURE_PACKAGE_IDS.map(id => pkgById(id));
const SYN_PARTS = ["SYN-MAX", "SYN-EP", "SYN-MARKUP", "SYN-IMAGE"].map(name =>
  parseJsonV1(fs.readFileSync(new URL("./fixtures/parts/" + name + ".json", import.meta.url), "utf8")));
const SYN_PACKAGE_FIXTURES = ["SYN-CUSTOM-QUAD", "SYN-CUSTOM-HDR"].map(name =>
  JSON.parse(fs.readFileSync(new URL("./fixtures/packages/" + name + ".json", import.meta.url), "utf8")));
const _renderCache = new Map();
let _renderMisses = 0;
function fixtureRender(state, step, kind, variant = "") {
  const key = state.part + "|" + variant + "|" + step + "|" + kind;
  if (!_renderCache.has(key)) {
    _renderMisses++;
    const st = { ...state, orient: step };
    _renderCache.set(key, kind === "preview" ? renderPackagePreview(st) : renderSVG(st));
  }
  return _renderCache.get(key);
}
const renderCacheStats = () => ({ entries: _renderCache.size, misses: _renderMisses });

let passed = 0, failed = 0;
const test = (name, fn) => Promise.resolve()
  .then(fn).then(() => { passed++; console.log("ok  ", name); })
  .catch(e => { failed++; console.log("FAIL", name, "-", e.message); });
const blocks = s => s.pins.flatMap(p => p.rows.flat());

const canonEq = (a, b, msg) =>
  assert.equal(JSON.stringify(canonicalizeState(a)), JSON.stringify(canonicalizeState(b)), msg);

export { assert, fs, PACKAGES, PLACEHOLDER_PACKAGE, PKG_INDEX, allPackages, hasPackage, DEFAULT_SETS, DEFAULT_SET_COLORS, fallbackSet, blankPart, epOf, pkgById, CP_FAMILY, CP_REFERENCE, LEAD_COLORS, PKG_COLORS, MARKING_COLORS, activePins, pinHasContent, pin0DefOf, pin0DefinedFor, chartSides, chartBands, physicalBands, rotateSides, rotateSideKeys, twoBandSides, takeByNumber, SIDE_KEYS, defaultRightOrder, effectiveRightOrder, lineHeightPt, pairPitchPt, unitKFor, pitchMmOf, orientOf, orientDefault, selSidesOf, sideCapability, ratioCapable, bodyDimsOf, solveSideSequences, turnBands, fitBlockFont, fitCommentFont, parseLabelRuns, stripMarkup, visibleUnits, markupToHtml, labelMatches, labelWidth, rederiveSides, deriveSidePins4, canonicalizeState, toJsonV1, jsonV1Text, parseJsonV1, fromJsonV1, parseNumText, fmtNum, stepNumText, CUSTOM_AUTO_KEYS, CUSTOM_PKG_TYPES, SPACING_KEYS, DEFAULT_SPACING, STYLE_DEFAULTS, LINK_SPACING_KEYS, legacyDefaultOrder, svgViewBoxSize, FONT_KEYS, VIEW_VALUES, META_KEYS, PIN_NUM_STYLES, RIGHT_ORDERS, SIDE_DIR_KEYS, JSON_TOP_KEYS, JSON_DISPLAY_KEYS, JSON_STYLE_KEYS, JSON_PKG_CUSTOM_KEYS, JSON_HEADER_KEYS, JSON_IMAGE_KEYS, JSON_SET_KEYS, JSON_PIN_KEYS, JSON_BLOCK_KEYS, epAvailable, renderSVG, renderPackagePreview, footprintBox, pkgOf, editorSides, editorBands, esc, collectEntries, slug, pack, unpack, encodeState, decodeState, THEMES, themeSetColor, contrast, brandGroup, brandStackedGroup, brandStackW, brandStackH, BRAND_PINOUT_EM, BRAND_ATLAS_EM, GENERIC_EXAMPLE, LIBRARY_INDEX, CATALOGUE, byPart, FIXTURE_PART_PATHS, FIXTURE_PARTS, FIXTURE_PACKAGE_IDS, FIXTURE_PACKAGES, SYN_PARTS, SYN_PACKAGE_FIXTURES, fixtureRender, renderCacheStats, EDITOR_FILES, editorSource, test, blocks, canonEq };
export function report() {
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
