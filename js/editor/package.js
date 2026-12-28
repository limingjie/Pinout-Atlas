// Package section: taxonomy, library browser, custom-package
// and header field sync (repo-structure Phase 2, split from app.js).
import { CP_FAMILY, allPackages, blankPart, ensurePackage, pinHasContent, pkgById, pkgPinCount } from "../data.js";
import { CUSTOM_PKG_TYPES, canonicalizeState, deriveSidePins4, fmtNum, headerPreset, parseJsonV1, rederiveSides } from "../format.js";
import { $, bindNumField, colorZoneCtls, confirmReplace, currentEp, pin0Defined, history, load, migrateOrientLW, prevPkg, render, restoring, setPrevPkg, setState, showError, state, syncColorZones, syncCtl, syncEpControls, view } from "../app.js";
import { closePopup, popupEl, showPopup } from "./popups.js";
import { buildPins, caret } from "./pins.js";
import { syncImgFields } from "./image.js";
import { growSpec, growText, syncLayoutChart } from "./layout.js";
import { download } from "./files.js";
import { storeGet, storeSet } from "../storage.js";

export let hdrCustomMode = false; // editor-only: header shows the Custom fields
  // ([1|2] x [N] count) vs the fixed-variant fields (Pitch/Lead only);
  // set by the Package dropdown choice, derived on load from whether
  // rows x positions matches a named HDR variant. Never saved.
function resizePins(count) {
  const gnd = state.pins.find(p => p.n === 0);
  let pins = state.pins.filter(p => p.n !== 0);
  while (pins.length < count) pins.push({ n: pins.length + 1, rows: [[]] });
  // Keep extra pins WITH content greyed out, in case the user
  // reverts to a bigger package; drop beyond-count pins with no
  // content — empty strays must not ghost the editor (the same
  // empty-pin rule canonicalizeState enforces on load/save).
  pins.forEach((p, i) => p.n = i + 1);
  pins = pins.filter(p => p.n <= count || pinHasContent(p));
  state.pins = gnd ? [...pins, gnd] : pins;
}
// CP_FAMILY (the Custom Auto derivation constants) is imported
// from data.js: it is derived there from the catalogue's reference
// part per type (duplication audit #11) — never restate it here.
const snapPins = (n, type) => ["QFN","QFP","PLCC"].includes(type)
  ? Math.max(8, Math.round(n / 4) * 4) : Math.max(4, Math.round(n / 2) * 2);
// Frozen defaults (2026-12-24, Mingjie: "remove auto and manual
// toggles everywhere, give reasonable defaults"): the values the
// retired Auto derivation would have produced for a type at a pin
// count — CP_FAMILY pitch/lead/bodyW/span, bodyL from the row
// length (per-side pins at pitch + lead, plus the family margin),
// the quad square rule and the QFP span rule — computed ONCE, at
// seed time and at type-switch time, and stored as plain values.
// Nothing derives after that: editing a field or the pin count
// never rewrites another field. IMG has its own defaults (16
// pins, 20.32 x 12.7, lead 0 — CP_FAMILY.IMG verbatim).
// Catalogue-entry seeds (phase (a2)): TO and PLCC customs seed
// from the family's catalogue entry itself — the generic row
// derivation cannot express a TO (its pins sit on ONE side, its
// body length includes the tab) or a PLCC (square quad), so the
// seed IS the reference entry's dimensions at its pin count,
// plus, for TO, its tab geometry and one-sided pin assignment.
export const cpCatalogSeed = type => {
  const ref = pkgById({ TO: "TO-220-3", PLCC: "PLCC-52" }[type]);
  if (!ref) return null;
  const nums = String(ref.body).match(/[\d.]+/g).map(Number);
  const _n = x => parseFloat(String(x).match(/[\d.]+/)?.[0] || 0);
  const seed = { pins: ref.pins, bodyW: nums[0], bodyL: nums[1] || nums[0],
    span: _n(ref.span), pitch: _n(ref.pitch), lead: _n(ref.lead) };
  if (type === "TO") {
    seed.tabW = ref.tabW; seed.tabL = ref.tabL;
    if (ref.tabHole) seed.tabHole = ref.tabHole;
    if (ref.tabHoleQ) seed.tabHoleQ = ref.tabHoleQ;
    seed.tabSide = ref.tabSide || "right";
    if (ref.tabPlastic) seed.tabPlastic = true;
    seed.sidePins4 = { top: [], left: [...ref.sidePins[0]],
      right: [...ref.sidePins[1]], bottom: [] };
  }
  return seed;
};
// Seed from the package in use (Mingjie 2026-12-26, B13:
// "keep reasonable package parameters"): a fresh Custom is an
// editable copy of the geometry the user is looking at — the
// previous package's own measures, parsed with the codebase's
// number pattern, at its own pin count. The family defaults
// (cpDefaults) are only the fallback for a package whose
// measures do not parse to positive values. Returns null then.
function seedFromPkg(p, type) {
  if (!p) return null;
  const n = s => parseFloat(String(s).match(/[\d.]+/)?.[0] || 0);
  const nums = String(p.body || "").match(/[\d.]+/g)?.map(Number) || [];
  const seed = { pins: p.pins, type, bodyW: nums[0],
    bodyL: nums[1] || nums[0], span: n(p.span) || nums[0],
    pitch: n(p.pitch), lead: n(p.lead) };
  if (!(seed.pins >= 2 && seed.bodyW > 0 && seed.bodyL > 0 &&
        seed.span > 0 && seed.pitch > 0 && seed.lead >= 0))
    return null;
  return seed;
}
function cpDefaults(type, pins) {
  if (type === "TO" || type === "PLCC") {
    const seed = cpCatalogSeed(type);
    if (seed) return { ...seed, pins: type === "PLCC" ? pins : seed.pins };
  }
  const f = CP_FAMILY[type || "SOIC"];
  if (!f) return { pins }; // HDR: no family entry, sizes are its own
  if (type === "IMG") return { pins: 16, bodyW: f.bodyW, bodyL: f.bodyL,
    span: f.span, pitch: f.pitch, lead: f.lead };
  const quad = ["QFN", "QFP"].includes(type);
  const per = quad ? Math.ceil(pins / 4) : Math.ceil(pins / 2);
  const rowLen = (per - 1) * f.pitch + f.lead;
  const out = { pins, pitch: f.pitch, lead: f.lead, bodyW: f.bodyW,
    span: f.span, bodyL: Math.round((rowLen + 2 * f.margin) * 10) / 10 };
  if (quad) { out.bodyL = out.bodyW = Math.max(f.bodyW, out.bodyL);
    out.span = type === "QFP" ? out.bodyW + 2 : out.bodyW; }
  return out;
}
// The one warning the Auto sync used to paint: a body shorter
// than its lead row. Kept — it derives nothing, it only reads
// the frozen values.
function cpWarnSync(c) {
  if (!c || c.type === "IMG") { $("cpWarn").textContent = ""; return; }
  const quad = ["QFN", "QFP", "PLCC"].includes(c.type);
  const per = quad ? Math.ceil(c.pins / 4) : Math.ceil(c.pins / 2);
  const rowLen = (per - 1) * c.pitch + c.lead;
  $("cpWarn").textContent = c.bodyL < rowLen
    ? `⚠ Body shorter than lead row (needs ≥ ${rowLen.toFixed(2)} mm)` : "";
}
export function syncCustomPkg() {
  const custom = state.pkg === "Custom";
  // Convert a stale pkgCustom shape BEFORE deciding which field group
  // shows: after leaving a Header custom, pkgCustom.type is still "HDR",
  // and computing isHdr from it hid the standard fields forever and
  // skipped this conversion (the early return below).
  if (custom && state.pkgCustom) {
    // DFN -> QFN shape, deliberately: DFN/WSON presets were typed
    // "QFN" until the 2026-12-23 family split, so a custom seeded
    // from one always took the QFN shape; CUSTOM_PKG_TYPES (the
    // codec vocabulary) has no DFN, so the shape stays QFN.
    const shape = ({DIP:"DIP",QFN:"QFN",DFN:"QFN",SOT:"SOT",LQFP:"QFP",TQFP:"QFP",QSOP:"QSOP",TO:"TO",PLCC:"PLCC",Header:"HDR",Image:"IMG"})[engineType()] || "SOIC";
    if (state.pkgCustom.type !== shape) {
      state.pkgCustom.type = shape;
      // Type switch = re-default (2026-12-24): the new type's
      // frozen defaults at the snapped pin count (IMG: its own
      // 16-pin defaults), stored as plain values — nothing
      // derives from here on.
      state.pkgCustom.pins = snapPins(state.pkgCustom.pins, shape);
      Object.assign(state.pkgCustom, cpDefaults(shape, state.pkgCustom.pins));
      // Leaving the Image shape, a Transparent package colour
      // ("none" — the image body's; the photo is the body) would
      // leave an IC chart body invisible: restore the default
      // body colour (#111111), the mirror of the switch-IN rule
      // further below. The quad-assignment half of the switch
      // cleanup sits with the kind cleanup after the isHdr decision.
      if (shape !== "IMG" && state.style?.pkgColor === "none")
        state.style.pkgColor = "#111111";
      if (shape === "IMG" &&
          (!state.style?.pkgColor || state.style.pkgColor === "#111111")) {
        // Switching TO Image: the body defaults to Transparent
        // ("none", the photo is the body) when no package colour
        // was explicitly picked.
        state.style = state.style || {};
        state.style.pkgColor = "none";
      }
      resizePins(state.pkgCustom.pins);
    }
    // Kind cleanup (2026-12-24, Mingjie: "Always clean up and
    // reload data when changing packages"): kind-specific
    // sub-state belongs to its kind ONLY. The conversion above
    // flips the type and reseeds the numbers, but the old kind's
    // sub-state must not ride along — a surviving `header` was
    // read as "this IS a header" by pkgOf, the spec table and
    // the sides correction, so a SOIC Custom switched from a
    // 1-row header kept the header's spec rows, footprint and
    // single-sided "Right only" pick with only its numbers
    // reseeded. canonicalizeState enforces the same rule on
    // load/save (it rebuilds pkgCustom and attaches `header`
    // only for type HDR); this is the live switch path's half
    // of that one discipline, at the one point every package
    // change passes through.
    if (state.pkgCustom.type !== "HDR") delete state.pkgCustom.header;
  }
  const isHdr = custom && state.pkgCustom?.type === "HDR";
  // Tab cleanup (phase (a2)): tab PLATE geometry belongs to TO
  // only — the same kind discipline as header above; a type
  // switched away from TO must not keep a plate the new shape
  // cannot draw (canonicalizeState rejects geometry fields on
  // other types). F6: the PIN-tab pair (tabW + tabPin — the tab
  // IS a numbered pin, SOT-223-style) is valid on every type
  // and survives; a lone half of the pair is dropped with the
  // geometry.
  if (state.pkgCustom && state.pkgCustom.type !== "TO") {
    for (const k of ["tabL", "tabHole", "tabHoleQ", "tabSide", "tabPlastic"])
      delete state.pkgCustom[k];
    if (!(state.pkgCustom.tabW != null && state.pkgCustom.tabPin != null)) {
      delete state.pkgCustom.tabW;
      delete state.pkgCustom.tabPin;
    }
  }
  // Quad-assignment cleanup (a2-fix): a quad custom (QFN/QFP/
  // PLCC) derives its pin placement from the perimeter, never
  // from a stored assignment — a two-side-only sidePins4
  // (top/bottom empty, e.g. an Arduino Nano IMG board's
  // left/right columns) carried into a PLCC Custom otherwise
  // survives as its physical assignment: two bands only, and
  // pins the quad snap added sit in no side at all. Drop it
  // (canonicalizeState enforces the same rule on load/save);
  // a genuine four-side assignment is kept.
  if (state.pkgCustom && ["QFN", "QFP", "PLCC"].includes(state.pkgCustom.type)) {
    const b = state.pkgCustom.sidePins4;
    if (b && !(b.top?.length || b.bottom?.length)) delete state.pkgCustom.sidePins4;
    delete state.pkgCustom.sidePins;
  }
  syncCtl($("customPkg"), { hidden: !custom || isHdr });
  if (isHdr) return;
  if (custom) {
    if (!state.pkgCustom) { // seed at the previous package's pin count, pin 0 excluded
      const p = pkgById(prevPkg || "SOP-8");
      const seedType = ({DIP:"DIP",QFN:"QFN",DFN:"QFN",SOT:"SOT",LQFP:"QFP",TQFP:"QFP",QSOP:"QSOP",TO:"TO",PLCC:"PLCC",Header:"HDR",Image:"IMG"})[engineType()] || "SOIC";
      if (seedType === "IMG" &&
          (!state.style?.pkgColor || state.style.pkgColor === "#111111")) {
        // Image seed: body Transparent ("none") by default
        // (photo = body).
        state.style = state.style || {};
        state.style.pkgColor = "none";
      }
      if (seedType !== "IMG" && state.style?.pkgColor === "none") {
        // Seeding an IC custom on a part whose colour is the
        // image body's Transparent ("none"): restore the default
        // body colour, as in the type-switch conversion above.
        state.style = state.style || {};
        state.style.pkgColor = "#111111";
      }
      // Seed = an editable copy of the package in use (B13):
      // its own measures at its own pin count (seedFromPkg) —
      // never zeros. The type's frozen defaults (cpDefaults)
      // remain for IMG (its own 16-pin defaults), for TO (the
      // catalogue-entry seed: tab geometry and the one-sided
      // assignment are not measure strings), and as the
      // fallback when the package in use does not parse.
      if (seedType === "HDR") {
        const _n = s => parseFloat(String(s).match(/[\d.]+/)?.[0] || 0);
        const nums = String(p.body).match(/[\d.]+/g).map(Number);
        state.pkgCustom = { pins: p.pins, type: seedType,
          bodyW: nums[0], bodyL: nums[1] || nums[0],
          span: _n(p.span) || nums[0], pitch: _n(p.pitch), lead: _n(p.lead) };
      } else if (seedType === "IMG" || seedType === "TO") {
        state.pkgCustom = { type: seedType, ...cpDefaults(seedType, p.pins) };
      } else {
        state.pkgCustom = seedFromPkg(p, seedType) ||
          { type: seedType, ...cpDefaults(seedType, p.pins) };
      }
      // B16: the seed is a copy of the package in use — its
      // DEFINITION rides with its measures. The ABCD sequences
      // (every offset in them included), the EP flag and the
      // marking rotation are copied from the package being
      // switched away from; before this, the seed carried
      // measures only, the sequences were wiped, and the first
      // offset edit's materialiseSides re-derived uniform-pitch
      // sides that cemented the loss. The count guard keeps a
      // seed whose pin count was snapped or defaulted away from
      // the package's (the cpDefaults fallback) from wearing
      // sequences that name pins it does not have. Tab geometry
      // is copied only for a TO seed (the one shape that carries
      // it — the kind cleanup above and canonicalize both keep
      // tab fields on TO customs only), replacing the catalogue
      // seed's tab with the switched-from package's own.
      if (p?.sidesABCD && state.pkgCustom.pins === p.pins) {
        state.pkgCustom.sides = structuredClone(p.sidesABCD);
        const sp4 = deriveSidePins4(state.pkgCustom.sides, seedType);
        if (sp4) state.pkgCustom.sidePins4 = sp4;
        else delete state.pkgCustom.sidePins4;
        if (p.ep) state.pkgCustom.ep = structuredClone(p.ep);
        if (p.silkRot) state.pkgCustom.silkRot = p.silkRot;
        // F6: a pin-tab package (SOT-223) seeds
        // its tab identity onto a custom of any type — the
        // tab IS one of the pins, so the seed that copies
        // the sequences copies which pin is the tab with
        // them. (The TO block below still replaces the tab
        // wholesale for a TO seed, as before.)
        if (p.tabPin != null) {
          state.pkgCustom.tabW = p.tabW;
          state.pkgCustom.tabPin = p.tabPin;
        }
        if (seedType === "TO")
          for (const k of ["tabW", "tabL", "tabHole", "tabHoleQ", "tabSide", "tabPlastic"])
            if (p[k] !== undefined) state.pkgCustom[k] = p[k];
            else delete state.pkgCustom[k];
      }
    }
    if (state.pins.filter(x => x.n !== 0).length < state.pkgCustom.pins)
      resizePins(state.pkgCustom.pins);
    cpWarnSync(state.pkgCustom);
    // Never rewrite the field the user is typing in: putting the
    // model value back mid-type ate the decimal point ("2." -> "2")
    // and jumped the caret, mangling 2.54 into 254. The focused
    // field keeps the user's text; it is resynced on commit
    // (change) or by any later sync once focus has left —
    // syncCtl's guardFocus facet is that guard, shared by every
    // sync now (it used to be this function's private put()).
    const put = (id, v) => syncCtl($(id),
      { value: v, format: fmtNum, guardFocus: true });
    put("cpPins", state.pkgCustom.pins);
    $("cpPins").step = ["QFN","QFP","PLCC"].includes(state.pkgCustom.type) ? 4 : 2;
    $("cpPins").min = ["QFN","QFP","PLCC"].includes(state.pkgCustom.type) ? 8 : 4;
    put("cpBodyW", state.pkgCustom.bodyW);
    put("cpBodyL", state.pkgCustom.bodyL);
    put("cpSpan", state.pkgCustom.span);
    put("cpPitch", state.pkgCustom.pitch);
    put("cpLead", state.pkgCustom.lead);
    // Tab fields (phase (a2)): shown only for a TO custom — the
    // one custom shape that draws a tab. Values sync like the
    // other custom fields (focus-guarded); the two selects carry
    // the tab's side and material.
    const isTO = state.pkgCustom.type === "TO";
    syncCtl($("cpTabRow"), { hidden: !isTO });
    syncCtl($("cpTabRow2"), { hidden: !isTO });
    if (isTO) {
      put("cpTabW", state.pkgCustom.tabW);
      put("cpTabL", state.pkgCustom.tabL);
      put("cpTabHole", state.pkgCustom.tabHole);
      put("cpTabHoleQ", state.pkgCustom.tabHoleQ);
      syncCtl($("cpTabSide"), { value: state.pkgCustom.tabSide || "right", guardFocus: true });
      syncCtl($("cpTabPlastic"), { value: state.pkgCustom.tabPlastic ? "plastic" : "metal", guardFocus: true });
    }
    syncImgFields(state.pkgCustom.type === "IMG");
    // Switching to Image may have defaulted the package colour to
    // "none" (Transparent) above — refresh the colour zones to match.
    syncColorZones();
  }
}
/* Image type field state: Lead + Span are greyed out (disabled,
   values ignored — there are no leads). Length/Width/Pitch stay
   in mm for every type: for Image they are the board's real
   dimensions, and pitch defines the pin row height (one scale).
   Everything reverses for the IC types. */
export let pkgBranch = "ics";   // "ics" | "image" | "connector"
export let connKind = "header"; // "header" | "socket"
export let pkgFamily = "SOIC";  // a PACKAGES preset type
const pkgFamilies = () => [...new Set(allPackages().map(p => p.type))]
  .sort((x, y) => x.localeCompare(y, undefined, { numeric: true }));
export const engineType = () => pkgBranch === "image" ? "Image"
  : pkgBranch === "connector" ? "Header" : pkgFamily;
for (const [label, value] of [["ICs", "ics"], ["Image", "image"], ["Connector", "connector"]])
  $("pkgType").add(new Option(label, value));
export function fillMidSel() {
  const sel = $("hdrKindSel"), lab = $("pkgKindLabel");
  sel.innerHTML = "";
  if (pkgBranch === "image") { sel.hidden = true; lab.hidden = true; }
  else if (pkgBranch === "connector") {
    lab.textContent = "Kind"; lab.hidden = false;
    sel.setAttribute("aria-label", "Kind"); sel.dataset.tip = "Kind";
    sel.hidden = false;
    sel.add(new Option("Pin Header", "header"));
    sel.add(new Option("Pin Socket", "socket"));
    sel.value = connKind;
  } else {
    lab.textContent = "Family"; lab.hidden = false;
    sel.setAttribute("aria-label", "Family"); sel.dataset.tip = "Family";
    sel.hidden = false;
    for (const f of pkgFamilies()) sel.add(new Option(f, f));
    sel.value = pkgFamily;
  }
  $("pkgRow").classList.toggle("connMode", pkgBranch === "connector");
  $("pkgRow").classList.toggle("midOff", pkgBranch === "image");
}
// Named header presets, sorted by rows then positions (Mingjie
// 2026-12-24, approved list): every size fits the header model
// (rows <= 2, positions <= 40); Custom… covers the rest.
const HDR_VARIANTS = [[1,2],[1,3],[1,4],[1,5],[1,6],[1,8],[1,10],[1,12],
  [1,16],[1,20],[1,40],[2,2],[2,3],[2,4],[2,5],[2,6],[2,7],[2,8],
  [2,10],[2,13],[2,17],[2,20],[2,25],[2,40]];
export const HDR_VARIANT_KEYS = HDR_VARIANTS.map(([r, n]) => `${r}x${n}`);
// TO Custom… dropped (Mingjie 2026-12-25, after the (a2) ship:
// "let's drop this customization as we already covered a lot of
// package"): the TO family offers catalogue packages only. The
// codec vocabulary is untouched — CUSTOM_PKG_TYPES keeps TO at
// index 8 (append-only), so a stored TO custom still decodes and
// renders; the editor lands it on the family's same-count
// catalogue package instead (fillPkgVariants' landing below +
// buildEditor's pkg-change dispatch). PLCC Custom… stays: it is
// a real custom type (index 9), seeded from PLCC-52.
export const NO_CUSTOM_FAMILIES = new Set(["TO"]);
export function fillPkgVariants(keep) {
  const sel = $("pkg");
  sel.innerHTML = "";
  if (pkgBranch === "image") {
    // Image branch: geometry is always user-defined — Custom only.
    sel.disabled = false;
    sel.add(new Option("Custom…", "Custom"));
    return;
  }
  if (pkgBranch === "connector") {
    sel.disabled = false;
    for (const [r, n] of HDR_VARIANTS)
      sel.add(new Option(`HDR-${r}x${n} (${r*n} pins)`, `HDR-${r}x${n}`));
    sel.add(new Option("Custom…", "Custom"));
    if (keep && [...sel.options].some(o => o.value === keep)) sel.value = keep;
    else if (keep) sel.value = "Custom"; // non-variant size = Custom
    return;
  }
  sel.disabled = false;
  const famPkgs = allPackages().filter(p => p.type === pkgFamily)
    .sort((x,y)=>x.id.localeCompare(y.id,undefined,{numeric:true}));
  for (const p of famPkgs)
    sel.add(new Option(`${p.id} (${p.pins} pins)`, p.id));
  if (!NO_CUSTOM_FAMILIES.has(pkgFamily))
    sel.add(new Option("Custom…", "Custom"));
  if (keep && [...sel.options].some(o => o.value === keep)) sel.value = keep;
  else if (state.pkg !== "Custom" || NO_CUSTOM_FAMILIES.has(pkgFamily)) {
    // Same-count landing (2026-12-24, Mingjie: "when switch from
    // one package to another package, try select the package with
    // the same number of pins, such as 74HC00 from DIP 14 to
    // SOIC 14"): a rebuild without a keep (the Family switch, a
    // Type switch landing back on ICs) keeps the current package
    // when the rebuilt list still contains it, else selects the
    // family's package carrying the CURRENT package's pin count —
    // the count reads pkgPinCount, the same PACKAGES pins the
    // option labels above are built from; first in list order
    // when several packages share the count. No match keeps the
    // historic first-preset landing. A Custom selection never
    // lands here: the Family switch passes it as the keep (it
    // stays Custom and syncCustomPkg converts its shape), and
    // any other Custom rebuild keeps today's first-preset
    // landing — this rule never hijacks a Custom into a preset.
    // The one exception is a no-Custom family (TO, above): a
    // stored TO Custom has no Custom… option to keep, so it
    // lands here on the same-count catalogue package, and
    // buildEditor's dispatch makes the state follow the select.
    const same = famPkgs.find(p => p.id === state.pkg) ||
      famPkgs.find(p => p.pins === pkgPinCount(state));
    if (same) sel.value = same.id;
  }
}
$("pkgType").addEventListener("change", e => {
  pkgBranch = e.target.value;
  fillMidSel();
  fillPkgVariants();
  $("pkg").dispatchEvent(new Event("change"));
  // A header seeded by the dispatch defaults to kind "header";
  // apply the remembered connector Kind (Pin Socket) to it.
  if (pkgBranch === "connector" && state.pkgCustom?.header &&
      state.pkgCustom.header.kind !== connKind)
    updateHeader({ kind: connKind });
});
let libraryEntries = [];
export const fetchLibraryPart = async c => {
  const r = await fetch(c.url);
  if (!r.ok) throw new Error(`Could not load ${c.part} (${r.status})`);
  const text = await r.text();
  // Ensure BEFORE parsing (P7 loader fix): canonicalize validates
  // the package id against the catalogue, so the package must be
  // registered first — the raw pkg field is read from the JSON
  // text for the ensure, then the real parse runs.
  let rawPkg = null;
  try { rawPkg = JSON.parse(text)?.pkg; } catch {}
  if (rawPkg) await ensurePackage(rawPkg).catch(() => {});
  return parseJsonV1(text);
};
/* designJson of every state loaded from the library, untouched:
   such a state holds nothing the library cannot give back, so
   confirmReplace (audit #5, in app.js) treats it as "nothing to
   lose" (the role the retired embedded EXAMPLE used to play for
   the landing state). */
export const libraryJsons = new Set();
const loadLibraryEntry = async c => {
  let next;
  try { next = await fetchLibraryPart(c); }
  catch (e) { showError(e.message); return false; }
  /* Fetch first, so a failed load never asks; then the shared
     replace guard (audit #5): an edited draft asks before the pick
     replaces it, an untouched state loads at once. Cancelling
     leaves the chart, the draft and the Undo history untouched —
     the fetched part is simply dropped. */
  confirmReplace({
    title: "Replace current pinout?",
    body: `Your current draft will be replaced by ${c.part}. ` +
      "It can't be brought back with Undo — copy the share link or download " +
      "the JSON first if you want to keep it.",
    confirmLabel: "Replace",
    returnFocus: examplesBtn,
    onConfirm: close => {
      close();
      try {
        load(next);
        try { libraryJsons.add(designJson(state)); } catch {}
      } catch (e) { showError(e.message); }
    }
  });
  return true;
};
/* The library index: the committed library/index.json first, the
   dist build's catalogue.json as fallback only (audit B6). The two
   carry the same entries — scripts/build-library.mjs writes
   catalogue.json from the same collectEntries() that generates
   library/index.json, byte-identical — and the dist build copies
   library/ into dist, so the index exists in every setup, while
   catalogue.json exists only in the Actions dist build. Asking for
   catalogue.json first therefore fired a guaranteed 404 on
   branch-served Pages and in local dev before falling back;
   index-first never requests it where it cannot exist, and the
   catalogue stays as the fallback if the index itself is missing.
   libraryReady resolves with the entries either way ([] when
   both fetches fail) — first load awaits it to land on the LM358.
   Audit B5: the load is a small state machine, not a bare promise.
   The old chain swallowed a total failure into [] and the panel
   read an empty list as "still loading" forever; and nothing
   repainted an already-open panel when the fetch landed. Now the
   state is tracked (loading / ready / failed, with the index
   fetch's error kept), the open panel registers its paint here so
   a finished load repaints it in place, and a failed load can be
   retried — one fetch in flight at a time, however often the
   panel opens. */
let libraryState = "loading", libraryError = null;
let libraryPaint = null; // paint() of the open Library panel, if any
const fetchLibraryIndex = () => fetch("library/index.json")
  .then(r => {
    if (!r.ok) throw new Error(`the index request failed (HTTP ${r.status})`);
    return r.json();
  })
  .catch(indexErr => fetch("catalogue.json")
    .then(r => { if (!r.ok) throw 0; return r.json(); })
    .catch(() => { throw indexErr; }));
let libraryLoad = null;
const loadLibraryIndex = () => {
  if (libraryLoad) return libraryLoad;
  libraryState = "loading"; libraryError = null;
  libraryLoad = fetchLibraryIndex()
    .then(idx => { libraryEntries = idx; libraryState = "ready"; return idx; })
    .catch(e => { libraryState = "failed"; libraryError = e; return []; })
    .then(entries => {
      libraryLoad = null;
      if (libraryPaint && popupEl?._menuKey === "library") libraryPaint();
      return entries;
    });
  return libraryLoad;
};
export const libraryReady = loadLibraryIndex();
const retryLibrary = () => { loadLibraryIndex(); libraryPaint?.(); };
/* Browse Library: ONE library surface, opened from the nav Library
   button — the plan's text tree (2026-12-23 library plan, Phase 2),
   replacing both the flat Examples dropdown and the Share step's
   separate Browse Library popup. Two groupings over the same
   entries, switched by the two-icon toggle in the panel header and
   remembered in localStorage:
   - By category: category > vendor > family > part, the vendor
     level shown ONLY under MCU and Dev Boards.
   - By vendor: vendor > category > family > part.
   The stored vendor value "generic" reads "Generic" inside the
   category hierarchy and "Multi-vendor" in the vendor view, where
   it sorts last (Mingjie's rule #6). Groups are collapsed by
   default and carry part counts; searching filters the tree and
   forces the matching branches open. A part row carries a Verified
   tag iff its layer is "Verified" — Community parts are unmarked. */
const LIB_CAT_LABELS = { mcu: "MCU", logic: "Logic",
  analog: "Analog", board: "Dev Boards", connector: "Connector",
  driver: "Driver", interface: "Interface", power: "Power",
  memory: "Memory", cpu: "CPU" };
const LIB_VENDOR_LABELS = { wch: "WCH", st: "ST", espressif: "Espressif",
  arduino: "Arduino", "raspberry-pi": "Raspberry Pi",
  microchip: "Microchip", silabs: "Silicon Labs", ti: "TI", nxp: "NXP",
  "mos-technology": "MOS Technology", winbond: "Winbond" };
const LIB_FAM_LABELS = { ch32v003: "CH32V003", ch32v203: "CH32V203", ch55x: "CH55x",
  ch32l103: "CH32L103", ch32v002: "CH32V002", ch32v004: "CH32V004",
  ch32v005: "CH32V005", ch32v006: "CH32V006", ch32v103: "CH32V103",
  ch32v208: "CH32V208", ch32v307: "CH32V307", ch32x033: "CH32X033",
  ch32x035: "CH32X035", ch57x: "CH57x", ch58x: "CH58x", ch641: "CH641",
  ch59x: "CH59x", stm32f1: "STM32F1", "74xx": "7400 Series",
  cd4000: "CD4000 Series", opamp: "OpAmp",
  timer: "Timer", comparator: "Comparator", uno: "Uno", gpio: "GPIO",
  pico: "Pico", esp32: "ESP32", usb: "USB", "usb-uart": "USB UART",
  rs232: "RS-232", rs485: "RS-485", i2c: "I²C", adc: "ADC", dac: "DAC",
  rtc: "RTC", eeprom: "EEPROM", atmega: "ATmega", attiny: "ATtiny",
  pic16: "PIC16", regulator: "Voltage Regulator",
  reference: "Voltage Reference", sense: "Power Monitor",
  esp8266: "ESP8266", mcs48: "MCS-48", msp430: "MSP430", stm8: "STM8",
  lpc1100: "LPC1100", tms1000: "TMS1000", pic12: "PIC12", pic18: "PIC18",
  pic24: "PIC24", psoc1: "PSoC 1", efm8: "EFM8", rl78: "RL78",
  "68hc11": "68HC11", "68hc805": "68HC805", rp2040: "RP2040",
  rp2350: "RP2350", nrf52: "nRF52", dspic33: "dsPIC33",
  "8051": "8051", audio: "Audio", darlington: "Darlington",
  display: "Display", flash: "Flash", motor: "Motor",
  optocoupler: "Optocoupler", bjt: "BJT", mosfet: "MOSFET",
  ch32v007: "CH32V007", ch32h417: "CH32H417", ch32h415: "CH32H415",
  ch32h416: "CH32H416", "esp32-s3": "ESP32-S3", xiao: "XIAO",
  microbit: "micro:bit" };
const libLabel = (map, key) => map[key] ||
  key.replace(/(^|-)(\w)/g, (m, sep, ch) => (sep ? " " : "") + ch.toUpperCase());
const libVendorLabel = (key, view) => key === "generic"
  ? (view === "vendor" ? "Multi-vendor" : "Generic")
  : libLabel(LIB_VENDOR_LABELS, key);
const libNat = (a, b) => a.localeCompare(b, undefined,
  { numeric: true, sensitivity: "base" });
let libMode = "category";
{ const m = storeGet("libGroupBy");
  if (m === "vendor" || m === "category") libMode = m; }
const libOpen = new Set(); // open group paths; empty = all collapsed
/* Group entries through a sequence of levels. A level maps an entry
   to {key, label, sortLast?} or null — null skips the level for that
   entry and groups it by the remaining levels at the same depth
   (the vendor level under Logic/Analog, a collapsed board family). */
function libGroup(entries, levels, path) {
  if (!levels.length)
    return entries.map(c => ({ entry: c, label: c.part, count: 1 }))
      .sort((a, b) => libNat(a.label, b.label));
  const [fn, ...rest] = levels;
  const buckets = new Map(); const skipped = [];
  for (const c of entries) {
    const g = fn(c);
    if (!g) { skipped.push(c); continue; }
    if (!buckets.has(g.key))
      buckets.set(g.key, { label: g.label, sortLast: !!g.sortLast, items: [] });
    buckets.get(g.key).items.push(c);
  }
  const nodes = [...buckets.entries()].map(([key, b]) => {
    const kids = libGroup(b.items, rest, `${path}/${key}`);
    return { label: b.label, sortLast: b.sortLast, key: `${path}/${key}`,
      count: kids.reduce((n, k) => n + k.count, 0), children: kids };
  });
  if (skipped.length) nodes.push(...libGroup(skipped, rest, path));
  return nodes.sort((a, b) =>
    (a.sortLast ? 1 : 0) - (b.sortLast ? 1 : 0) || libNat(a.label, b.label));
}
function libTree(entries, mode) {
  // A Dev Boards family holding a single part (within its vendor)
  // collapses: the part lists directly under the family node's
  // parent instead of under a one-item family node.
  const famCount = new Map();
  for (const c of entries) {
    const k = `${c.category}|${c.vendor}|${c.family || ""}`;
    famCount.set(k, (famCount.get(k) || 0) + 1);
  }
  const famLevel = c => (c.category === "board" &&
    famCount.get(`${c.category}|${c.vendor}|${c.family || ""}`) === 1)
    ? null
    : { key: "f:" + (c.family || ""), label: libLabel(LIB_FAM_LABELS, c.family || "") };
  const catLevel = c => ({ key: "c:" + (c.category || ""),
    label: libLabel(LIB_CAT_LABELS, c.category || "") });
  if (mode === "vendor") return libGroup(entries, [
    c => ({ key: "v:" + (c.vendor || ""),
      label: libVendorLabel(c.vendor || "", "vendor"),
      sortLast: (c.vendor || "") === "generic" }),
    catLevel, famLevel,
  ], mode);
  return libGroup(entries, [
    catLevel,
    c => (c.category === "mcu" || c.category === "board")
      ? { key: "v:" + (c.vendor || ""),
          label: libVendorLabel(c.vendor || "", "category") }
      : null,
    famLevel,
  ], mode);
}
const libHay = c => [c.part, c.pkg, c.layer || "", Array.isArray(c.spec) ? c.spec.join(" ") : c.spec || "",
  c.category || "", libLabel(LIB_CAT_LABELS, c.category || ""),
  c.vendor || "", libVendorLabel(c.vendor || "", "category"),
  libVendorLabel(c.vendor || "", "vendor"),
  c.family || "", libLabel(LIB_FAM_LABELS, c.family || "")]
  .join(" ").toLowerCase();
const LIB_MODE_ICONS = {
  category: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/></svg>',
  vendor: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3.4 13.4A2 2 0 0 1 3 12V4a1 1 0 0 1 1-1h8a2 2 0 0 1 1.4.6l7.2 7.2a2 2 0 0 1 0 2.6Z"/><circle cx="8" cy="8" r="1.5" fill="currentColor" stroke="none"/></svg>',
};
/* Library panel: built fresh from libraryEntries on every open,
   through the shared popup shell like Download/theme/colour
   (menuKey "library", right-aligned to the button, live anchor,
   repositions on scroll, Esc closes). */
export const examplesBtn = $("examplesBtn");
function openLibraryPanel() {
  // Anchor is the #examples span, not the button: the old Examples
  // menu was positioned from the span, whose right edge is fractional
  // (1293.8px at 1440 wide) — anchoring to the button would shift
  // the panel 0.2px and re-rasterise every entry's text. From the
  // narrow nav overlay the span sits inside that popup, which the
  // shell closes (restoring the span into the hidden header row)
  // before positioning, so fall back to the menu button — the
  // fallback never triggers on wide.
  const anchor = popupEl?.contains($("examples")) ? $("navMenuBtn") : $("examples");
  showPopup(anchor, pop => {
    pop.classList.add("libraryPopup");
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "Browse Library");
    const head = document.createElement("div"); head.className = "libHead";
    const q = document.createElement("input");
    q.type = "search"; q.placeholder = "Search part, package, vendor\u2026";
    q.setAttribute("aria-label", "Search library");
    const modes = document.createElement("div"); modes.className = "libModes";
    modes.setAttribute("role", "group");
    modes.setAttribute("aria-label", "Group library by");
    const modeBtns = {};
    for (const [mode, label] of [["category", "By category"], ["vendor", "By vendor"]]) {
      const b = document.createElement("button"); b.type = "button";
      b.className = "libModeBtn";
      b.innerHTML = LIB_MODE_ICONS[mode];
      b.title = label; b.setAttribute("aria-label", label);
      b.addEventListener("click", () => {
        if (libMode === mode) return;
        libMode = mode;
        storeSet("libGroupBy", mode);
        paint();
      });
      modeBtns[mode] = b; modes.appendChild(b);
    }
    head.append(q, modes);
    const list = document.createElement("div"); list.className = "libBrowse";
    const partBtn = (c, depth) => {
      const b = document.createElement("button"); b.type = "button";
      b.className = "libPart";
      b.style.paddingLeft = (9 + depth * 14) + "px";
      b.textContent = `${c.part} \u00b7 ${c.pkg}` +
        (c.layer === "Verified" ? " \u00b7 Verified" : "");
      b.addEventListener("click", () => { closePopup(); loadLibraryEntry(c); });
      return b;
    };
    const renderNodes = (nodes, depth, forceOpen) => {
      for (const n of nodes) {
        if (n.entry) { list.appendChild(partBtn(n.entry, depth)); continue; }
        const open = forceOpen || libOpen.has(n.key);
        const head2 = document.createElement("button"); head2.type = "button";
        head2.className = "libGroup";
        head2.style.paddingLeft = (9 + depth * 14) + "px";
        head2.setAttribute("aria-expanded", String(open));
        const caret = document.createElement("span");
        caret.textContent = open ? "\u25be " : "\u25b8 ";
        const lab = document.createElement("span"); lab.textContent = n.label;
        const cnt = document.createElement("span");
        cnt.className = "libCount"; cnt.textContent = n.count;
        head2.append(caret, lab, cnt);
        head2.addEventListener("click", () => {
          open ? libOpen.delete(n.key) : libOpen.add(n.key); paint();
        });
        list.appendChild(head2);
        if (open) renderNodes(n.children, depth + 1, forceOpen);
      }
    };
    const paint = () => {
      for (const [mode, b] of Object.entries(modeBtns))
        b.setAttribute("aria-pressed", String(mode === libMode));
      list.innerHTML = "";
      if (libraryState === "failed") {
        const none = document.createElement("div"); none.className = "muted";
        none.textContent = "Library could not be loaded" +
          (libraryError?.message ? ` \u2014 ${libraryError.message}` : "") +
          ". Check your connection and try again.";
        const retry = document.createElement("button"); retry.type = "button";
        retry.className = "libRetry"; retry.textContent = "Retry";
        retry.addEventListener("click", retryLibrary);
        list.append(none, retry); return;
      }
      if (!libraryEntries.length) {
        const none = document.createElement("div"); none.className = "muted";
        none.textContent = libraryState === "ready"
          ? "No matches." : "Library is still loading\u2026";
        list.appendChild(none); return;
      }
      const needle = q.value.trim().toLowerCase();
      const entries = needle
        ? libraryEntries.filter(c => libHay(c).includes(needle))
        : libraryEntries;
      if (!entries.length) {
        const none = document.createElement("div"); none.className = "muted";
        none.textContent = "No matches."; list.appendChild(none); return;
      }
      renderNodes(libTree(entries, libMode), 0, !!needle);
    };
    q.addEventListener("input", paint);
    q.addEventListener("keydown", ev => {
      ev.stopPropagation();
      if (ev.key === "Escape") closePopup();
      if (ev.key === "Enter") list.querySelector("button.libPart")?.click();
    });
    pop.append(head, list);
    libraryPaint = paint; // a load finishing repaints this panel (audit B5)
    paint();
  }, {
    menuKey: "library", align: "right", liveAnchor: true, gap: 6,
    scroll: "move", globalEsc: true,
    isAnchorTarget: t => examplesBtn.contains(t),
    onClose: () => { libraryPaint = null;
      examplesBtn.setAttribute("aria-expanded", "false"); },
  });
  examplesBtn.setAttribute("aria-expanded", "true");
}

/* External URLs always open in a new tab (never lose the editor). */
document.addEventListener("click", e => {
  const a = e.target.closest?.("a[href]");
  if (!a) return;
  try {
    const u = new URL(a.href, location.href);
    if (/^https?:$/.test(u.protocol) && u.origin !== location.origin) {
      a.target = "_blank"; a.rel = "noopener noreferrer";
    }
  } catch {}
}, true);
/* "+ New": start a completely new design from the blank state
   (blankPart("SOP-16") — unnamed, no functions, default sets). The
   replace guard is confirmReplace (audit #5, in app.js), shared
   with Library pick / Import / drag-and-drop: when the current
   draft holds work it asks first with the site modal — load()
   resets the Undo history, so a replaced draft cannot be restored,
   and the modal says so. The untouched blank state — and any
   library part loaded untouched — counts as "nothing to lose" and
   skips the question. */
export const designJson = s => {
  const c = canonicalizeState(structuredClone(s)); delete c.view;
  /* A5 remainder (2026-12-25): image.link is a manufactured
     share-link copy, not design data — refreshLinkImage writes it
     into the live state after a library load, which made an
     untouched embedded-image part compare as "edited" and raise
     a false Replace? dialog. The comparison excludes it on both
     sides (the recorded library JSON and the live state pass
     through this same function). */
  if (c.image) c.image.link = null;
  return JSON.stringify(c);
};
function startNew() {
  load(blankPart("SOP-16"));
  const step = $("part").closest("details.step");
  if (step) step.open = true;
  $("part").focus();
}
$("newBtn").addEventListener("click", () => {
  confirmReplace({
    title: "Start a new pinout?",
    body: "Your current draft will be replaced by a blank design. " +
      "It can't be brought back with Undo — copy the share link or download " +
      "the JSON first if you want to keep it.",
    confirmLabel: "Start New",
    returnFocus: $("newBtn"),
    onConfirm: close => { close(); startNew(); }
  });
});
examplesBtn.addEventListener("click", e => {
  e.stopPropagation();
  if (popupEl?._menuKey === "library") closePopup();
  else openLibraryPanel();
});
$("part").addEventListener("input", e => { state.part = e.target.value; render(); });
$("subtitle").addEventListener("input", e => {
  state.subtitle = e.target.value; syncLayoutChart(); render(); });
export function growMarking() { growText($("marking")); }
$("silkRotate").addEventListener("click", () => {
  const rot = ((state.style?.silkRot ?? 0) + 90) % 360;
  state.style = { ...(state.style || {}), silkRot: rot };
  $("silkRotate").setAttribute("aria-label", `Rotate marking text (${rot}°)`);
  $("silkRotate").querySelector("svg").style.transform = `rotate(${rot}deg)`;
  render();
});
$("marking").addEventListener("input", e => {
  growMarking();
  state.marking = e.target.value.split(/[\n/]/).map(s => s.trim()).filter(Boolean);
  state.logo = ""; render(); });
$("spec").addEventListener("input", e => { growSpec(); state.spec = e.target.value; render(); });
$("pkg").addEventListener("change", e => {
  setPrevPkg(state.pkg);
  const hdrMatch = /^HDR-([12])x(\d+)$/.exec(e.target.value);
  if (hdrMatch || (engineType() === "Header" && e.target.value === "Custom")) {
    hdrCustomMode = !hdrMatch; // named variant = fixed fields, Custom = count fields
    const rows = hdrMatch ? +hdrMatch[1] : state.pkgCustom?.header?.rows || 2;
    const positions = hdrMatch ? +hdrMatch[2] : state.pkgCustom?.header?.positions || 8;
    const pitch = state.pkgCustom?.header?.pitch || 2.54;
    state.pkg = "Custom";
    state.pkgCustom = { pins: rows * positions, type: "HDR", auto: [],
      bodyW: rows * pitch, bodyL: positions * pitch, span: rows * pitch,
      pitch, lead: headerPreset(pitch).head,
      header: { ...(state.pkgCustom?.header || {}), rows, positions, pitch } };
    state.ep = false;
    setState(canonicalizeState(state)); // fills header preset dimensions
    resizePins(rows * positions);
    syncCustomPkg(); syncHeaderCfg(); syncEpControls(); buildPins(); render();
    return;
  }
  state.pkg = e.target.value;
  // B16 (Mingjie 2026-12-26): switching INTO Custom from a
  // non-Custom package ALWAYS seeds fresh from the package in
  // use (the seed branch in syncCustomPkg below) — a pkgCustom
  // left over from an earlier Custom session on this part must
  // never be restored by the switch. It otherwise survives
  // every non-Custom switch inertly, and syncCustomPkg's
  // `if (!state.pkgCustom)` seed branch then never runs: the
  // user got the OLD Custom's parameters back instead of a copy
  // of the package on screen. A switch whose previous package
  // IS Custom (the family-switch conversion) keeps its
  // pkgCustom — that path converts the live Custom, it does
  // not seed.
  if (state.pkg === "Custom" && prevPkg !== "Custom")
    delete state.pkgCustom;
  // The switch tail, run once the picked package is readable:
  // EP flag, pin resize, the Custom seed/convert, the side
  // re-derivation and the editor rebuild.
  const finishSwitch = () => {
    // Switching to a package with no EP and no Pin 0 data clears the
    // flag; canonicalizeState enforces the same on save/share.
    if (state.ep && !pin0Defined()) state.ep = false;
    if (state.pkg !== "Custom") resizePins(pkgById(state.pkg).pins);
    syncCustomPkg();
    // The side selection is re-derived for the NEW package's
    // nature in the same edit (2026-12-24 capability rule): a
    // selection stored under the old package — a quad's four
    // sides, a rotated pair — must not survive into a package
    // that does not offer those sides. syncCustomPkg runs first
    // because it settles the new package's shape (seed/convert),
    // which is the nature the correction reads. (The header
    // branch above gets the same correction from its
    // canonicalizeState call.)
    rederiveSides(state);
    syncHeaderCfg(); syncEpControls(); buildPins(); render();
  };
  // Q11 lazy load: fetch the package file on first use. A pick
  // whose file has not landed yet has no registry entry to size
  // or seed from — the old handler read pkgById(...).pins
  // unconditionally and threw, aborting the switch mid-handler
  // (the chart caught up on the fetch's render, the editor
  // rebuild never ran). Now the tail defers to the fetch: when
  // the file lands and the pick is still current, finishSwitch
  // completes the switch whole. "Custom" needs no file.
  if (state.pkg === "Custom" || pkgById(state.pkg)) finishSwitch();
  else ensurePackage(state.pkg)
    .then(() => { if (state.pkg === e.target.value) finishSwitch(); })
    .catch(() => {});
});
export function classifyPkg() {
  // Package taxonomy (2026-12-23): classify the loaded state into
  // a branch — IMG custom -> Image; HDR custom -> Connector (Kind
  // from the saved header kind); anything else -> ICs with the
  // preset's family (a Custom keeps the family its shape came
  // from: the QFP shape serves both QFP families, filed under
  // LQFP — the shape, not the family, drives its geometry).
  if (state.pkg === "Custom" && state.pkgCustom?.type === "IMG") pkgBranch = "image";
  else if (state.pkg === "Custom" && state.pkgCustom?.type === "HDR") {
    pkgBranch = "connector";
    connKind = state.pkgCustom.header?.kind === "socket" ? "socket" : "header";
  } else {
    pkgBranch = "ics";
    pkgFamily = state.pkg !== "Custom" ? pkgById(state.pkg).type
      : ({ SOIC: "SOIC", DIP: "DIP", QFN: "QFN", SOT: "SOT", QFP: "LQFP", QSOP: "QSOP", TO: "TO", PLCC: "PLCC" })[state.pkgCustom?.type] || "SOIC";
  }
  if (state.pkgCustom?.header)
    hdrCustomMode = !HDR_VARIANT_KEYS.includes(
      `${state.pkgCustom.header.rows}x${state.pkgCustom.header.positions}`);
}
export function syncHeaderCfg() {
  const h = state.pkgCustom?.header;
  syncCtl($("headerCfg"), { hidden:
    !(state.pkg === "Custom" && state.pkgCustom?.type === "HDR" && h) });
  const hdrFamily = pkgBranch === "connector";
  // The live header's kind is authoritative for the Kind select.
  if (hdrFamily && h) {
    connKind = h.kind;
    syncCtl($("hdrKindSel"), { value: connKind });
  }
  // Marking colour greys out for the header family (no body to
  // print on) — the shared colour control's off gate.
  colorZoneCtls.markingColor?.setOff(hdrFamily);
  syncCtl($("marking"), { disabled: hdrFamily });
  syncCtl($("silkRotate"), { disabled: hdrFamily });
  if (!h) return;
  document.querySelectorAll("[data-hdr-rows]").forEach(b =>
    syncCtl(b, { on: +b.dataset.hdrRows === h.rows }));
  syncCtl($("hdrCountCell"), { hidden: !hdrCustomMode });
  syncCtl($("hdrCountLabel"), { hidden: !hdrCustomMode });
  syncCtl($("hdrPinsSeg"), { on: !hdrCustomMode, cls: "fixed" });
  syncCtl($("hdrPinsLabels"), { on: !hdrCustomMode, cls: "fixed" });
  if (hdrCustomMode)
    syncCtl($("hdrPerRow"), { value: h.positions, guardFocus: true });
  syncCtl($("hdrPitchMm"), { value: h.pitch, guardFocus: true });
  syncCtl($("hdrLead"),
    { value: h.kind === "socket" ? h.slot : h.head, guardFocus: true });
  document.querySelectorAll("[data-hdr-numbering]").forEach(b =>
    syncCtl(b, { on: b.dataset.hdrNumbering === h.numbering }));
  syncCtl($("hdrDerived"), { text: "Derived from pitch — " +
    `Strip ${h.stripW} × ${h.stripH} mm · ` +
    (h.kind === "socket" ? `Socket height ${h.socketH} mm` : `Post ${h.post} mm`) });
}
function updateHeader(patch, refillDims = false) {
  const c = state.pkgCustom; if (!c?.header) return;
  Object.assign(c.header, patch);
  if (refillDims) Object.assign(c.header, headerPreset(c.header.pitch),
    { stripW: c.header.pitch });
  // canonicalize derives body/span/lead/pins from the header config
  setState(canonicalizeState(state));
  resizePins(state.pkgCustom.pins);
  syncHeaderCfg(); buildPins(); render();
}
document.querySelectorAll("[data-hdr-rows]").forEach(b =>
  b.addEventListener("click", () => updateHeader({ rows: +b.dataset.hdrRows })));
$("hdrKindSel").addEventListener("change", e => {
  if (pkgBranch === "ics") {
    // Family: the Package list narrows to the family's presets.
    // A Custom selection rides the switch as the keep: it stays
    // Custom and the dispatched change lets syncCustomPkg convert
    // its shape to the new family (the a6a6878 cleanup + reload
    // discipline) — the same-count landing in fillPkgVariants is
    // for catalogue selections only, never a Custom.
    pkgFamily = e.target.value;
    fillPkgVariants(state.pkg === "Custom" ? "Custom" : undefined);
    $("pkg").dispatchEvent(new Event("change"));
    return;
  }
  // Connector Kind.
  connKind = e.target.value;
  if (state.pkg === "Custom" && state.pkgCustom?.header) {
    const h = state.pkgCustom.header;
    fillPkgVariants(`HDR-${h.rows}x${h.positions}`);
    updateHeader({ kind: connKind }); // re-kind the live header in place
    syncCustomPkg();
  } else {
    fillPkgVariants();
    $("pkg").dispatchEvent(new Event("change"));
    if (state.pkgCustom?.header && state.pkgCustom.header.kind !== connKind)
      updateHeader({ kind: connKind });
  }
});
export function initPackageFields() {
/* Custom-package fields, all through the one number-field
   helper: complete numbers apply live (chart follows the typing),
   intermediate text ("", "-", "2.") HOLDS the model — never 0 —
   and syncCustomPkg's focus guard keeps the typed text intact.
   Commit (change: blur / Enter / stepper) resyncs the fields from
   the model, so invalid or cleared text reverts cleanly instead
   of sticking. cpPins is the integer count: its set() body is the
   old handler verbatim, now fed only complete numbers. */
bindNumField($("cpPins"), { unit: "",
  get: () => state.pkgCustom?.pins,
  set: v => {
    state.pkgCustom.pins = v;
    state.pkgCustom.pins = snapPins(state.pkgCustom.pins, state.pkgCustom.type);
    resizePins(state.pkgCustom.pins); buildPins();
    syncCustomPkg(); render();
  },
  commit: () => { syncCustomPkg(); render(); } });
for (const [id, key] of [["cpBodyW","bodyW"],["cpBodyL","bodyL"],
                         ["cpSpan","span"],["cpPitch","pitch"],["cpLead","lead"]])
  bindNumField($(id), { unit: "mm",
    get: () => state.pkgCustom?.[key],
    set: v => {
      state.pkgCustom[key] = v;
      syncCustomPkg(); migrateOrientLW(); render();
    },
    commit: () => { syncCustomPkg(); migrateOrientLW(); render(); } });
for (const [id, key] of [["cpTabW","tabW"],["cpTabL","tabL"],
                         ["cpTabHole","tabHole"],["cpTabHoleQ","tabHoleQ"]])
  bindNumField($(id), { unit: "mm",
    get: () => state.pkgCustom?.[key],
    set: v => {
      state.pkgCustom[key] = v;
      syncCustomPkg(); render();
    },
    commit: () => { syncCustomPkg(); render(); } });
$("cpTabSide").addEventListener("change", e => {
  if (state.pkgCustom?.type === "TO") {
    state.pkgCustom.tabSide = e.target.value;
    syncCustomPkg(); render();
  }
});
$("cpTabPlastic").addEventListener("change", e => {
  if (state.pkgCustom?.type === "TO") {
    if (e.target.value === "plastic") state.pkgCustom.tabPlastic = true;
    else delete state.pkgCustom.tabPlastic;
    syncCustomPkg(); render();
  }
});

bindNumField($("hdrPerRow"), { unit: "",
  get: () => state.pkgCustom?.header?.positions,
  set: v => updateHeader({ positions: Math.max(2, Math.min(40, v)) }),
  commit: () => syncHeaderCfg() });
bindNumField($("hdrPitchMm"), { unit: "mm",
  get: () => state.pkgCustom?.header?.pitch,
  // Pitch is the one driver: editing it re-derives every preset
  // dimension (head/slot/strip/post/socket height), as the old
  // pitch preset dropdown did. Complete numbers only (the helper
  // holds intermediate text like "2." instead of re-deriving
  // from a half-typed 2).
  set: v => { if (v > 0) updateHeader({ pitch: v }, true); },
  // Commit resync: a cleared/invalid field refills from the model
  // (syncHeaderCfg already skips the focused field while typing).
  commit: () => syncHeaderCfg() });
bindNumField($("hdrLead"), { unit: "mm",
  get: () => state.pkgCustom?.header?.kind === "socket"
    ? state.pkgCustom?.header?.slot : state.pkgCustom?.header?.head,
  set: v => { if (v > 0)
    updateHeader(state.pkgCustom.header.kind === "socket" ? { slot: v } : { head: v }); },
  commit: () => syncHeaderCfg() });
document.querySelectorAll("[data-hdr-numbering]").forEach(b =>
  b.addEventListener("click", () => updateHeader({ numbering: b.dataset.hdrNumbering })));

/* Image mode is implicit (2026-12-23): no Mode control. An image
   on an IC package renders as an overlay clipped inside the body;
   on the Image package type it renders in the defined area. No
   image bytes (e.g. a link without a copy) simply shows no image —
   there is no missing/error state anywhere. */
}
