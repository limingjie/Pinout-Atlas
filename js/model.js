// Side/gap model: the unified side resolution (chartSides,
// chartBands, physicalBands), orientation, gaps and pitch math.
// Moved out of data.js (repo-structure Phase 2); data.js keeps
// the catalogue, sets, colours and package helpers.
import { activePins, epPinOf } from "./data.js";
import { brandExtent } from "./brand.js";
import { visibleUnits } from "./markup.js";

// ---- Unified side model (2026-12-22 gap bundle) ----
// Every 2-sided package resolves to the same shape: each side is a
// list of pins in chart order (top -> bottom). There is no per-package
// slot/null behaviour any more: an offset pin (SOT-23-3 pin 3 in the
// middle row, SOT-223 tab, ...) is expressed as a built-in gap
// (pkgOffsets = whole rows before that pin, in package data) and user gaps
// (pin.gap {rows, mm}) add on top of it through the same cumulative
// per-side offset in the renderer. Header columns use the same shape.
export function headerColumns(h, pins) {
  const byN = n => pins.find(p => p.n === n) || null;
  const pos = h.positions;
  if (h.rows === 1) {
    // 1-row header: exactly ONE fixed side (design v3) — the
    // user's single choice of Left or Right (pkgOf bakes it into
    // h.flip1 from state.sides; absent = Right, the side today's
    // charts already use).
    const pinsRow = Array.from({ length: pos }, (_, i) => byN(i + 1));
    return h.flip1 ? { left: pinsRow, right: Array(pos).fill(null) }
                   : { left: Array(pos).fill(null), right: pinsRow };
  }
  if (h.numbering === "sequential")
    return { left: Array.from({ length: pos }, (_, i) => byN(i + 1)),
             right: Array.from({ length: pos }, (_, i) => byN(pos + i + 1)) };
  return { left: Array.from({ length: pos }, (_, i) => byN(2 * i + 1)),
           right: Array.from({ length: pos }, (_, i) => byN(2 * i + 2)) };
}
// Perimeter (4-sided) packages in the unified side model: the
// chart's left band carries the top edge then the left edge
// (pins 3s+1..N, then 1..s), the right band carries the bottom
// edge then the right edge (pins 3s..2s+1, then 2s..s+1), with
// s = N/4 — the 45° diamond sequences the renderer has always
// drawn (28-pin: left 22-28, 1-7 · right 21-15, 14-8). The Pins
// editor groups quad parts by these same two sides, so a quad
// part's rows carry grips and drag exactly like a 2-sided part's.
export function quadSides(pkg, numbered) {
  const byN = n => numbered.find(p => p.n === n) || null;
  // Definition sequences govern when present (PLCC-52 prototype,
  // 2026-12-27 — same rule as physicalBands): the two bands are
  // the segments the perimeter derivation below concatenates,
  // read from the sequences instead of the pin numbers: left band
  // = D reversed ++ A, right band = C ++ B reversed. Identical to
  // the derivation for every catalogue quad package except one
  // whose numbering does not start at a corner (PLCC-52).
  if (pkg.sidesABCD) {
    const seg = k => (pkg.sidesABCD[k] || []).flatMap(e =>
      typeof e === "number" ? (e === 0 ? [] : [e])
      : (e && "pin" in e && e.pin !== 0) ? [e.pin] : [])
      .map(byN).filter(Boolean);
    return { left: [...seg("D").reverse(), ...seg("A")],
             right: [...seg("C"), ...seg("B").reverse()] };
  }
  const N = pkg.pins, side = Math.round(N / 4);
  const seq = (a, b) => Array.from({ length: Math.abs(b - a) + 1 },
    (_, i) => byN(a + Math.sign(b - a) * i)).filter(Boolean);
  return { left: [...seq(3 * side + 1, N), ...seq(1, side)],
           right: [...seq(3 * side, 2 * side + 1), ...seq(2 * side, side + 1)] };
}
// "Take pins by number, each at most once" — the ONE
// implementation (duplication audit #6; the pattern used to be
// written out in chartSides' three branches and in
// physicalBands, each with its own byN + seen + take). Resolve
// lists of pin numbers against `numbered`, in list order: the
// first list that claims a pin wins, so corrupt data naming a
// pin on two sides still places it exactly once. Returns the
// resolved lists plus the claim set (read by the
// completeness check). Plain positional lookups (headerColumns,
// quadSides, the perimeter seq in physicalBands) are a
// different operation — they build null-slotted or sequenced
// arrays with no claiming — and keep their own find.
export function takeByNumber(numbered, lists) {
  const byN = n => numbered.find(p => p.n === n) || null;
  const seen = new Set();
  const taken = lists.map(arr => (arr || []).map(byN).filter(p =>
    p && !seen.has(p) && seen.add(p)));
  return { taken, seen };
}
export function chartSides(pkg, numbered) {
  // The two-band assignment, from the package alone (Function 7
  // P7: the state.sideOrder override is deleted with the V1
  // reset — a user's own order lives in pkgCustom.sidePins /
  // sidePins4 / sides for Custom parts, and in state.pins order
  // for default-split parts; catalogue order is the
  // definition's). A pin is placed at most once (takeByNumber's
  // claiming), so corrupt data renders once, never duplicated.
  if (pkg.sides === 4) return quadSides(pkg, numbered);
  if (pkg.header) return headerColumns(pkg.header, numbered);
  if (pkg.sidePins4) {
    // The two-band projection of the four-side assignment: the
    // left/right lists as stored; top/bottom pins are not part
    // of the two-band world (they surface through chartBands).
    const b = pkg.sidePins4;
    const { taken } = takeByNumber(numbered, [b.left, b.right]);
    return { left: taken[0], right: taken[1] };
  }
  if (pkg.sidePins) {
    const { taken } = takeByNumber(numbered,
      [pkg.sidePins[0], pkg.sidePins[1]]);
    return { left: taken[0], right: taken[1] };
  }
  const half = Math.ceil(numbered.length / 2);
  return { left: numbered.slice(0, half),
           right: [...numbered.slice(half)].reverse() };
}
// ---- Side selection + four-side bands (2026-12-23 design v2) ----
// A part may carry a SIDE SELECTION (state.sides): any non-empty
// subset of { top, left, right, bottom }, chosen in the Package
// section. Absent = the class default (defaultSidesOf below):
// { left, right } for most parts — the world every existing
// non-quad part and link lives in, reproduced byte-identically
// because the renderer and editor only leave the two-band path
// when the selection differs from { left, right }.
//
// THE SELECTION'S FRAME (2026-12-24 unification, Mingjie: "Every
// side should rotate with the package, the sides control should
// also reflect it"): state.sides names the PART's edges — the
// same edges the stored sidePins4 assignment names — never chart
// edges. selSidesOf is the ONE place the frame changes: it turns
// the stored selection by the orientation's k (rotateSideKeys,
// the side-key cycle rotateSides applies to the band lists), so
// every consumer downstream — the fanout in chartBands, the
// sides control, the Pins editor's group logic — works in the
// chart frame, in agreement with the turned chart. Before this,
// selSidesOf returned the stored list unturned: the assignment
// rotated but the selection stayed behind, so at a turned step
// an image part's pins fanned off the edges the turn had carried
// them to (the ESP32/Pico screenshots of 2026-12-24 09:46) and
// the control lit the unrotated sides. Known packages masked it
// (their pinned sides are locked on, so the union below rebuilt
// the chart-frame selection either way); image parts, whose
// deselection is real, showed it in full. The 1-row header's
// stored ["left"] is not a selection but the part-frame PICK —
// returned unturned, as before.
//
// Every pin has a PHYSICAL side: for perimeter (quad) packages the
// edge its number falls on; for Custom parts the pkgCustom
// .sidePins4 lists; for sidePins parts the left/right lists; for
// default-split and header parts the chartSides split. A pin is
// drawn on its physical side when that side is selected; when its
// side is DESELECTED the pin FANS OUT to a selected side (below).
// A side that ends up with no pins — deselected, or selected but
// physically pin-less — allocates no band, no strip and no editor
// group: the layout closes up around the content that exists.
export const SIDE_KEYS = ["top", "left", "right", "bottom"];
// The DEFAULT selection — what an absent state.sides means for a
// package, in canonical SIDE_KEYS order, in the PART frame like
// every stored selection (selSidesOf turns it with the rest).
// Mingjie's ruling
// (2026-12-23, on the rollout STM32 screenshot): a four-side part
// presented on two sides "is not 4 sides" — its deselected pins
// fan out through 45° diagonal leaders that cross (240 crossings
// measured on the STM32 default). So a QUAD package in the SQUARE
// family defaults to ALL FOUR sides: the true 4-side pinout,
// every leader straight. The DIAMOND family keeps { left, right }
// (forced there in any case — the classic diamond is a 2-side
// presentation), and every other package keeps the historic
// { left, right } default, so the {L,R}=absence convention for
// non-quads is unchanged. canonicalizeState (format.js) stores a
// selection only when it differs from this default — an explicit
// { left, right } on a square-family quad is therefore a real
// stored selection, honoured as stored.
export function defaultSidesOf(pkg, state) {
  if (pkg?.sides === 4 && orientOf(pkg, state).family === "square")
    return [...SIDE_KEYS];
  return ["left", "right"];
}
// The package DEFINITION's band assignment, part frame: which
// sides the package itself gives pins to, independent of the
// part loaded on it (Bug Bundle 2, B12). Sequence packages
// answer from their ABCD sequences (A = left, B = bottom,
// C = right, D = top — the stored-frame mapping data.js's
// shim documents); every other package answers from
// physicalBands over its full pin count. Entries count as
// written — a sequence's pin 0 entry still marks its side as
// one the definition places a pin on.
export function definitionBands(pkg) {
  if (pkg?.sidesABCD) {
    const pins = seq => (seq || []).filter(e =>
      typeof e === "number" || (e && typeof e === "object" && "pin" in e));
    return { top: pins(pkg.sidesABCD.D), left: pins(pkg.sidesABCD.A),
             right: pins(pkg.sidesABCD.C), bottom: pins(pkg.sidesABCD.B) };
  }
  if (pkg?.pins) {
    const all = Array.from({ length: pkg.pins }, (_, i) => ({ n: i + 1 }));
    return physicalBands(pkg, all);
  }
  return { top: [], left: [], right: [], bottom: [] };
}
export function selSidesOf(state, pkg) {
  const o = orientOf(pkg, state);
  const s = new Set(Array.isArray(state?.sides)
    ? state.sides.filter(k => SIDE_KEYS.includes(k)) : []);
  let sel = s.size ? s : new Set(defaultSidesOf(pkg, state));
  // Part frame -> chart frame (the frame note above): the
  // stored selection turns by the same k as the assignment.
  // The 1-row header's pick is exempt — it is not a selection.
  if (pkg?.header?.rows !== 1) sel = rotateSideKeys(sel, o.k);
  // A two-side style's selection can only ever name its own
  // sides: turned into the chart frame, its part-frame pair
  // { left, right } lands on the chart pair — { left, right }
  // at 90°/270°, { top, bottom } at 0°/180° — and the turned
  // selection is clamped to that pair (never a phantom side).
  // After the turn a well-formed selection already sits inside
  // the pair; the clamp + fallback remain the net for stored
  // lists written before the frame unification, which named
  // chart sides directly. Quad packages and image parts
  // (user-defined sides) are not clamped; a 2-row header's
  // columns are a two-side pair like any other and clamp the
  // same way.
  if (pkg && !(pkg.sides === 4) && !pkg.img && pkg.header?.rows !== 1) {
    const pair = o.k % 2 ? ["top", "bottom"] : ["left", "right"];
    const clamped = new Set([...sel].filter(k => pair.includes(k)));
    sel = clamped.size ? clamped : new Set(pair);
  }
  // A known package cannot turn off a side it has pins on
  // (Mingjie's ruling, 2026-12-24 00:51): for every non-image
  // package the effective selection always includes each chart
  // side carrying pins at the current orientation, so a stored
  // deselection of a pinned side migrates in effect to that
  // side selected — the part never enters the deselected-side
  // diagonal-fanout state. Side DESELECTION is an image-package
  // freedom only: an image part's (turned) selection is returned
  // as stored, pinned sides included or not.
  if (pkg && !pkg.img) {
    const numbered = (state?.pins || []).filter(p => p.n !== 0);
    if (numbered.length) {
      const chart = o.k ? rotateSides(physicalBands(pkg, numbered), o.k)
        : physicalBands(pkg, numbered);
      for (const k of SIDE_KEYS) if (chart[k].length) sel.add(k);
      // The union's mirror (Bug Bundle 2, B12): a two-side
      // package's pair side that carries no pins — neither the
      // loaded part's nor the package definition's — is not
      // selected in effect either. The class default { left,
      // right } alone lit BOTH toggles and read "Left + Right"
      // for the one-sided TO family, whose definition pins a
      // single side. Quad packages keep stored free-side
      // selections, a 1-row header keeps its pick, and Custom
      // parts keep theirs (their assignment is the user's, and
      // an emptied side's editor drop zone depends on its
      // selection). The stored field is untouched — this is
      // the effective selection only, like the union above.
      if (!(pkg.sides === 4) && pkg.header?.rows !== 1 &&
          state?.pkg !== "Custom") {
        const def = o.k ? rotateSides(definitionBands(pkg), o.k)
                        : definitionBands(pkg);
        for (const k of SIDE_KEYS)
          if (!chart[k].length && !def[k].length) sel.delete(k);
      }
    }
  }
  return sel;
}
// The effective selection in the PART frame: the stored (or
// default) selection with the same locked-on union selSidesOf
// applies, read on the unturned assignment — every part edge
// carrying pins is selected, for known packages. chartBands
// runs its fanout under THIS set, in the part frame, and turns
// the finished bands by k: assignment, selection and fanout
// all live in the part's frame and the rotation is applied
// once, to the result — so a turned chart is the classic chart
// turned, fanout included. (selSidesOf above is the same
// effective selection turned into the chart frame, with the
// two-side clamp; the two are kept in step by this shared
// rule, each stated in its own frame.)
export function partSelOf(state, pkg, numbered) {
  const s = new Set(Array.isArray(state?.sides)
    ? state.sides.filter(k => SIDE_KEYS.includes(k)) : []);
  const sel = s.size ? s : new Set(defaultSidesOf(pkg, state));
  if (pkg && !pkg.img && numbered?.length) {
    const phys = physicalBands(pkg, numbered);
    for (const k of SIDE_KEYS) if (phys[k].length) sel.add(k);
    // B12 mirror of selSidesOf's removal, in the part frame
    // (see there): a two-side package's side that neither the
    // part nor the definition pins is not selected in effect.
    if (!(pkg.sides === 4) && pkg.header?.rows !== 1 &&
        state?.pkg !== "Custom") {
      const def = definitionBands(pkg);
      for (const k of SIDE_KEYS)
        if (!phys[k].length && !def[k].length) sel.delete(k);
    }
  }
  return sel;
}
// Side capability (2026-12-24, Mingjie: "Sides control is
// buggy, disable the sides where package does not have pins"):
// the ONE capability model — every side of every package is in
// exactly one of three states, derived from the package's NATURE
// (the same physicalBands assignment the renderer draws from),
// never from a per-package list:
//   "locked" — the side carries pins and the package is a known
//     (non-image) package: selected, and it cannot be turned off
//     (Mingjie's 2026-12-24 00:51 ruling).
//   "off" — the package's nature gives this side no pins and
//     never can: a two-side style's cross pair (a DIP's
//     top/bottom), a 1-row header's top/bottom. Disabled, never
//     selected.
//   "free" — the user decides: every side of an image package
//     (its sides are the user's to define), a capable side that
//     happens to carry no pins, and a 1-row header's two long
//     sides — the pick alternatives, exactly one of which is the
//     pick (returned alongside, from the resolved package's
//     flip1: the stored ["left"], absence = right).
// The sides control (syncSidesRow) reads this model for both the
// toggles' on/off state and their disabled state, so the control,
// the readout, the Pins groups and the chart cannot disagree.
// (The diamond family is not modelled here: it forces
// { left, right } and disables the selector outright, as before.)
export function sideCapability(pkg, state) {
  const all = v => ({ top: v, left: v, right: v, bottom: v });
  if (!pkg || pkg.img) return { kind: "image", pick: null, cap: all("free") };
  if (pkg.header?.rows === 1)
    return { kind: "hdr1", pick: pkg.header.flip1 ? "left" : "right",
             cap: { top: "off", left: "free", right: "free", bottom: "off" } };
  const o = orientOf(pkg, state);
  const numbered = state ? activePins(state).filter(p => p.n !== 0) : [];
  const chart = o.k ? rotateSides(physicalBands(pkg, numbered), o.k)
                    : physicalBands(pkg, numbered);
  const has = k => chart[k].length > 0;
  if (pkg.sides === 4) {
    const cap = {};
    for (const k of SIDE_KEYS) cap[k] = has(k) ? "locked" : "free";
    return { kind: "quad", pick: null, cap };
  }
  const pair = o.k % 2 ? ["top", "bottom"] : ["left", "right"];
  // Bug Bundle 2, B12: a pair side the package DEFINITION gives
  // no pins is not a side of this package at all — the TO
  // family defines its pins on ONE side, so its other pair
  // side is "off", never a selectable "free" the control can
  // light. A pair side the definition DOES pin but the loaded
  // part leaves unused stays "free" (a capable side, exactly
  // as before). Custom parts are exempt: their assignment is
  // the user's, and an emptied side stays selectable there.
  const def = o.k ? rotateSides(definitionBands(pkg), o.k)
                  : definitionBands(pkg);
  const userDefined = state?.pkg === "Custom";
  const cap = {};
  for (const k of SIDE_KEYS)
    cap[k] = !pair.includes(k) ? "off" : has(k) ? "locked"
      : def[k].length || userDefined ? "free" : "off";
  return { kind: "two", pick: null, cap };
}
export const isLRSelection = sel =>
  sel.size === 2 && sel.has("left") && sel.has("right");
// Physical band assignment, in BAND READING ORDER for every side
// (left/right: top -> bottom; top/bottom: left -> right — the
// order the band reads on the chart). THE one side model
// (2026-12-24 unification, Mingjie: side behaviour is the user's
// decision in the editor, never package metadata): EVERY package
// resolves to this four-side assignment — sidePins4 lists when
// the part carries them, the perimeter derivation for quad
// packages, and for two-side data (sidePins lists, header
// columns, the default split) the same assignment with top and
// bottom empty. Never returns null.
export function physicalBands(pkg, numbered) {
  const byN = n => numbered.find(p => p.n === n) || null;
  if (pkg.sidePins4) {
    const b = pkg.sidePins4;
    // Style capability (2026-12-24): a two-side style (DIP /
    // SOIC / SOT — pkg.sides 2, not an image, not a header) has
    // no top/bottom assignment, whatever a stored sidePins4
    // says; canonicalize empties those lists and this is the
    // same guard for in-memory states.
    const twoSideStyle = !(pkg.sides === 4) && !pkg.img && !pkg.header;
    const { taken } = takeByNumber(numbered,
      [twoSideStyle ? [] : b.top, b.left, b.right,
       twoSideStyle ? [] : b.bottom]);
    return { top: taken[0], left: taken[1], right: taken[2],
             bottom: taken[3] };
  }
  if (pkg.sides === 4) {
    // Definition sequences govern when the package carries them
    // (PLCC-52 prototype, 2026-12-27): the ABCD sequences ARE the
    // assignment (A = left, B = bottom, C = right, D = top, the
    // SEQ_OF_SIDE mapping), in sequence order, which for every
    // catalogue quad package equals the number-perimeter
    // derivation below — except a package whose numbering does
    // not start at a corner (PLCC-52: pin 1 mid-side-C), which
    // only the sequences can express.
    if (pkg.sidesABCD) {
      const pinsOf = seq => (seq || []).flatMap(e =>
        typeof e === "number" ? (e === 0 ? [] : [e])
        : (e && "pin" in e && e.pin !== 0) ? [e.pin] : []);
      const { taken } = takeByNumber(numbered,
        [pinsOf(pkg.sidesABCD.D), pinsOf(pkg.sidesABCD.A),
         pinsOf(pkg.sidesABCD.C), pinsOf(pkg.sidesABCD.B)]);
      return { top: taken[0], left: taken[1], right: taken[2],
               bottom: taken[3] };
    }
    // Perimeter edges from the pin numbers (s = N/4): the left
    // edge runs 1..s top -> bottom, the bottom edge s+1..2s
    // left -> right, the right edge 2s+1..3s bottom -> top (band
    // order top -> bottom = descending), the top edge 3s+1..N
    // right -> left (band order left -> right = descending).
    // These are exactly the segments quadSides concatenates:
    // left band = top ++ left, right band = bottom-desc ++ right.
    const N = pkg.pins, s = Math.round(N / 4);
    const seq = (a, b) => Array.from({ length: Math.abs(b - a) + 1 },
      (_, i) => byN(a + Math.sign(b - a) * i)).filter(Boolean);
    return { top: seq(N, 3 * s + 1), left: seq(1, s),
             right: seq(3 * s, 2 * s + 1), bottom: seq(s + 1, 2 * s) };
  }
  if (pkg.sidePins) {
    const { taken } = takeByNumber(numbered,
      [pkg.sidePins[0], pkg.sidePins[1]]);
    return { top: [], left: taken[0], right: taken[1], bottom: [] };
  }
  if (pkg.header) {
    const cols = headerColumns(pkg.header, numbered);
    const { taken } = takeByNumber(numbered,
      [cols.left.map(p => p?.n), cols.right.map(p => p?.n)]);
    return { top: [], left: taken[0], right: taken[1], bottom: [] };
  }
  const half = Math.ceil(numbered.length / 2);
  const { taken } = takeByNumber(numbered,
    [numbered.slice(0, half).map(p => p.n),
     [...numbered.slice(half)].reverse().map(p => p.n)]);
  return { top: [], left: taken[0], right: taken[1], bottom: [] };
}
// Fanout redistribution. The perimeter walk (the direction pin
// numbering travels) is left -> bottom -> right -> top -> left.
// A deselected side's pins travel along the walk to the NEXT
// SELECTED side (cascading through other deselected sides) and
// land at the HEAD of that side's band, as one block per source
// side, nearest-upstream block first. Inside a block the pins are
// ordered by the target band's axis coordinate of their physical
// points — pad Y for the vertical bands, pad X for the rotated
// horizontal bands — which is the slope table below (a segment's
// pad coordinate rises or falls with the walk index w depending
// on which edge the pin sits on and which way the band reads).
// This rule reproduces today's two-band fanout EXACTLY for the
// { left, right } selection (top block ascending into Left,
// bottom block descending into Right — the quadSides sequences),
// and collapses to it: callers only invoke it off that path.
const WALK = ["left", "bottom", "right", "top"];
const AXIS_SLOPE = { // [target][segment] -> sign of axis coord vs w
  left:   { left: 1, bottom: -1, right: -1, top: 1 },
  right:  { left: 1, bottom: -1, right: -1, top: 1 },
  bottom: { left: 1, bottom: 1, right: -1, top: -1 },
  top:    { left: 1, bottom: 1, right: -1, top: -1 },
};
export function fanoutBands(physical, sel) {
  const walkIdx = new Map(); // pin -> walk position w
  { let w = 0;
    for (const seg of WALK) {
      const list = seg === "right" || seg === "top"
        ? [...physical[seg]].reverse() : physical[seg];
      for (const p of list) walkIdx.set(p, w++);
    } }
  const segOf = new Map();
  for (const seg of SIDE_KEYS) for (const p of physical[seg]) segOf.set(p, seg);
  // claimant[seg] = the selected side its pins land on (itself when
  // selected). Walk order is cyclic; every segment claims forward.
  const claimant = {};
  for (let i = 0; i < WALK.length; i++) {
    if (sel.has(WALK[i])) { claimant[WALK[i]] = WALK[i]; continue; }
    for (let j = 1; j <= WALK.length; j++)
      if (sel.has(WALK[(i + j) % WALK.length])) {
        claimant[WALK[i]] = WALK[(i + j) % WALK.length]; break;
      }
  }
  const out = { top: [], left: [], right: [], bottom: [] };
  for (const target of SIDE_KEYS) {
    if (!sel.has(target)) continue;
    // blocks from deselected segments claiming this target,
    // nearest-upstream first (walk distance from segment to target)
    const dist = seg => {
      const d = (WALK.indexOf(target) - WALK.indexOf(seg) +
        WALK.length) % WALK.length;
      return d === 0 ? WALK.length : d;
    };
    const blocks = WALK.filter(seg => seg !== target &&
      claimant[seg] === target && physical[seg].length)
      .sort((a, b) => dist(a) - dist(b));
    const pins = [];
    for (const seg of blocks) {
      const slope = AXIS_SLOPE[target][seg];
      pins.push(...[...physical[seg]].sort((a, b) =>
        slope * (walkIdx.get(a) - walkIdx.get(b))));
    }
    out[target] = [...pins, ...physical[target]];
  }
  return out;
}
// ---- Orientation (2026-12-23 design v3, rollout zero point) ----
// ONE orientation value per part (state.orient): a step index.
// 4-sided ICs step in 45° increments (the square's symmetry makes
// all 8 steps meaningful — the pin assignment rotates with the
// part); every other package steps in 90° increments (a rectangle
// has no 45° symmetry).
//
// THE ZERO POINT (Mingjie's rollout ruling, 2026-12-23): 0° is the
// pose with PIN 1 ON THE BOTTOM edge — the marking reads at the
// bottom. A quad's default is that pose (the axis-aligned SQUARE
// with pin 1 on its bottom side); a 2-side IC's familiar default
// pose (pins left/right, pin 1 top-left) is therefore 90° in this
// numbering, and its render is unchanged. The DEFAULT orientation
// is stored as the field's absence — step 0 for quad parts, step 1
// (90°) for everything else — so every existing file and link
// decodes to the same state as before; only the quad parts'
// default RENDER changes (deliberately, per the ruling).
//
// Parity splits the quad steps into two families: EVEN steps
// (0/90/180/270) draw the package as an axis-aligned SQUARE with
// the side selection live; ODD steps (45/135/225/315) draw the 45°
// DIAMOND with the sides forced to { left, right }. Within a
// family, k counts quarter turns (90° steps) of the part itself
// from the family's unrotated assignment: square k = step/2 + 3,
// diamond k = (step - 1)/2 (mod 4), flat k = step + 3 (mod 4) —
// the +3 is the zero-point shift above (k = 3 turns the physical
// left edge onto the bottom, putting pin 1 there). ONE anchor
// serves both quad families (rotation fix, 2026-12-23): every
// step adds 45° CLOCKWISE from the zero above — the diamond's k
// used to anchor at the historic 135° classic pose instead, so
// its degree labels lagged the square family's by 90° (a diamond
// labelled 45° rendered the pose the square family calls 135°).
// k remaps the physical assignment BEFORE the side-selection /
// fanout machinery runs (rotateSides below): the LRTB selector
// and the editor groups always name CHART edges, so fanout,
// collapse and drag downstream never see the rotation. Headers
// and connectors are flat parts like any other (unification
// completion, 2026-12-24): their columns are the part's two
// part-frame sides, and a 1-row header's single side — chosen in
// the part frame by the stored Left/Right pick (flip1 in
// headerColumns) — turns with the part exactly as a two-side
// package's sides do. Before this, orientOf reported k = 0 for
// headers and the degree list hid for them, the one family the
// rollout had left out.
//
// THE L=W RULE (rotation fix, Mingjie): the 45° steps exist only
// for a SQUARE body — a rectangle has no 45° symmetry. A quad
// part whose stored body has L != W offers only the 4 even steps;
// a stored diamond step on such a part degrades DOWN to the
// preceding square step (45° -> 0°, 135° -> 90°, 225° -> 180°,
// 315° -> 270°), in canonicalizeState on load and in orientOf
// below for states built or edited in memory. ONE rule (P4/A21):
// degradeQuadStep is the single implementation; each layer
// supplies its own body dims (the format layer reads the input,
// the solver reads the resolved package).
export function degradeQuadStep(step, lw) {
  return lw && step % 2 === 1 && lw[0] !== lw[1] ? step - 1 : step;
}
export function orientOf(pkg, state) {
  const raw = Number.isInteger(state?.orient) ? state.orient : null;
  if (pkg?.sides === 4) {
    const s = raw == null ? orientDefault(pkg) : ((raw % 8) + 8) % 8;
    const diamond = s % 2 === 1;
    const o = { steps: s, deg: s * 45, quad: true,
      family: diamond ? "diamond" : "square",
      k: diamond ? (((s - 1) % 8 + 8) % 8) / 2 : (s / 2 + 3) % 4 };
    if (o.family === "diamond") {
      const step = degradeQuadStep(s, bodyDimsOf(pkg));
      if (step !== s) {
        return { steps: step, deg: step * 45, quad: true, family: "square",
          k: (step / 2 + 3) % 4 };
      }
    }
    return o;
  }
  const s = raw == null ? orientDefault(pkg) : ((raw % 4) + 4) % 4;
  return { steps: s, deg: s * 90, family: "flat", k: (s + 3) % 4, quad: false };
}
// Stored body dimensions [W, L] in mm, parsed from the resolved
// package's body string ("7 × 5 mm"); null when the package
// carries no two-number body. The L=W rule above and the
// diamond's true-rectangle corners (render.js) both read it.
export const bodyDimsOf = pkg => {
  const m = typeof pkg?.body === "string" &&
    pkg.body.match(/([\d.]+)\s*×\s*([\d.]+)/);
  return m ? [+m[1], +m[2]] : null;
};
// Keep Ratio capability (2026-12-24, Mingjie's true-L×W
// verdict): the true-L×W body construction can only be imposed
// on a part whose pins sit in physical order, one row each. A
// pin stacking over multiple rows (pin.rows.length > 1 — the
// remapping class: its chart lays pins out in reading order, so
// a true body would point its leads at the wrong rows) keeps
// the stack-built body, and an Image package's body is its
// photo area, already exact — nothing to keep. Decided from the
// part's own data, never a per-part list. format.js (the load
// coercion), render.js (the renderer gate) and the editor (the
// toggle's disabled state) all read this one helper, so the
// three can never disagree about a part.
export function ratioCapable(pkg, pins) {
  if (pkg?.img) return false;
  return !(pins || []).some(p => p.n !== 0 && (p.rows?.length || 0) > 1);
}
// The resolved default step (stored as the field's absence).
// Resolution (package `orient` amendment, 2026-12-26): a package's
// own declared "orient" — a package file's top-level field, or
// pkgCustom.orient carried on the resolved Custom package object —
// beats the class default; orientDefault is ONLY the final
// fallback (quad 0, everything else 1). Part state.orient beats
// both (orientOf reads it first).
export function orientDefault(pkg) {
  const max = pkg?.sides === 4 ? 7 : 3;
  if (Number.isInteger(pkg?.orient) && pkg.orient >= 0 && pkg.orient <= max)
    return pkg.orient;
  return pkg?.sides === 4 ? 0 : 1;
}
// Rotate a physical band assignment { top, left, right, bottom }
// (band reading order on every side) by k quarter turns CLOCKWISE
// — the part itself turns, so its edges cycle top -> right ->
// bottom -> left, and the two edges whose reading direction runs
// against the turn reverse. Verified against the DIP-8: at k = 1
// the left edge [1,2,3,4] becomes the top band [4,3,2,1] (pin 1
// lands on the top-right corner) and the right edge [8,7,6,5]
// becomes the bottom band [5,6,7,8].
const revList = a => [...a].reverse();
// The side-key companion of rotateSides: a side key turned by k
// quarter turns CLOCKWISE names the chart side that edge sits on
// — the same cycle rotateSides applies to the band lists (one
// turn: the top edge's pins land on the right, so top -> right
// -> bottom -> left -> top). selSidesOf turns the stored
// part-frame selection through this; the editor's toggle handler
// turns a chart-frame pick back through it (negative k).
const SIDE_CYCLE = ["top", "right", "bottom", "left"];
export function rotateSideKeys(sel, k) {
  const t = ((k % 4) + 4) % 4;
  const turned = new Set();
  for (const key of sel) {
    const i = SIDE_CYCLE.indexOf(key);
    turned.add(i < 0 ? key : SIDE_CYCLE[(i + t) % 4]);
  }
  // Canonical SIDE_KEYS order, like every other selection set
  // in the model — consumers compare and store by iteration.
  return new Set(SIDE_KEYS.filter(key => turned.has(key)));
}
export function rotateSides(P, k) {
  let out = P;
  for (let i = 0; i < (((k % 4) + 4) % 4); i++)
    out = { top: revList(out.left), right: out.top,
            bottom: revList(out.right), left: out.bottom };
  return out;
}
// ---- Text metrics, marking, brand (Stage 3) ----
// Per-class font metrics (Mingjie 2026-12-27, layout round 2):
// ONE table for every text class the chart paints — advance
// (mean glyph advance / em, measured in headless Chromium over
// the full A-Z a-z 0-9 alphabet: sans .581, serif .553, mono
// .602; the painted title factor over all 200 library titles
// medians .580 for the sans class, letter-spacing excluded),
// cap height and descender depth (the named stacks' published
// metrics: Arial/Helvetica class, Georgia, Menlo class).
// Every width and vertical estimate in the app reads its own
// class row — the pre-round-2 code mixed .52 (title/subtitle
// caps), .30 (spec cap), .60 (title frame width) and .72 (cap
// height for every font), which mis-sized the title against
// the frame, mis-capped the spec size, and left the header
// margins at the mercy of the title string's glyphs.
export const FONT_METRICS = {
  sans:  { adv: 0.581, titleAdv: 0.606, cap: 0.716, desc: 0.212 },
  serif: { adv: 0.553, titleAdv: 0.553, cap: 0.692, desc: 0.238 },
  mono:  { adv: 0.602, titleAdv: 0.602, cap: 0.730, desc: 0.220 },
};
// Per-weight rows (Layout round 3, B-1 hybrid): the SAME
// measurement method as the regular rows (headless Chromium,
// canvas measureText over the mixed alphabet and the title set
// A-Z0-9-), at weight 700 — sans adv .610 / titleAdv .631,
// serif adv .582 / titleAdv .640, mono .602 at both weights
// (uniform by construction, measured identical). Everywhere
// the browser does not supply a real measurement (title / spec
// / brand are measured there — see measure.js), the solver
// reads the row for the text's ACTUAL weight, so a bold toggle
// changes the geometry by the table difference instead of
// painting wider into a reserve sized for the other weight.
export const FONT_METRICS_BOLD = {
  sans:  { adv: 0.610, titleAdv: 0.631 },
  serif: { adv: 0.582, titleAdv: 0.640 },
  mono:  { adv: 0.602, titleAdv: 0.602 },
};
export const metricsFor = (cls, bold) => {
  const base = FONT_METRICS[cls] || FONT_METRICS.sans;
  if (!bold) return base;
  const b = FONT_METRICS_BOLD[cls] || FONT_METRICS_BOLD.sans;
  return { ...base, adv: b.adv, titleAdv: b.titleAdv };
};
// titleAdv is the PART-NAME advance: titles are capitals +
// digits + hyphens, whose raw advance over the 200-part
// library corpus medians .606 for the sans class (measured,
// letter-spacing excluded) — wider than the mixed-alphabet
// .581, which remains the right factor for prose (subtitles).
// Mono is uniform by construction; serif keeps its alphabet
// value (no separate corpus measurement).
export const fontClassOf = name => {
  const n = String(name || "").toLowerCase();
  if (/serif|georgia|times|palatino|book/.test(n)) return "serif";
  if (/mono|menlo|consolas|courier|code/.test(n)) return "mono";
  return "sans";
};
// Title / subtitle / spec metrics. The header's THREE margins
// are separate, exact quantities by construction (Mingjie
// 2026-12-27): the title's CAP TOP sits spacing.top below the
// frame top (the renderer sets titleY = top + titleCapH); the
// subtitle's cap top sits spacing.subtitleGap below the
// title's descender bottom (subtitleExtra below is exactly
// titleDesc + subtitleGap + subCapH, baseline to baseline,
// content-independent — the old rule reserved the descender
// only when the title string happened to contain one, so the
// painted margin changed with the part name); and the first
// chip row sits spacing.titleGap below the header's ink
// bottom (headerH carries the full header extent; the
// renderer anchors gridTop to top + headerH + titleGap).
export function solveTextMetrics(state, { ts = 1, subtitleGap = 0,
    redact = false, titleClass = "sans", subClass = "sans",
    weights = {}, measure = null, families = {} } = {}) {
  // Weight-aware rows (round 3): the title/subtitle advances are
  // read for the weight the painter will emit, so toggling Bold
  // re-derives every width below. `measure` (B-1 hybrid) is the
  // browser's real text measurement — (text, {family, weight,
  // italic, size}) -> width at that size, or null; where it
  // answers, its width REPLACES the table estimate for title,
  // subtitle and spec (the margin-attaining texts); where it
  // does not (node), the per-weight tables answer instead.
  const tm = metricsFor(titleClass, !!weights.title);
  const sm = metricsFor(subClass, !!weights.subtitle);
  const titleFs = Math.round(Math.min(state.style?.titleFs || 100,
    1500 / Math.max(1, String(state.part).length) / tm.titleAdv) * ts);
  const subtitle = redact ? "" : String(state.subtitle || "").trim();
  const subtitleFs = subtitle ? Math.round(Math.min(state.style?.subtitleFs || 42,
    1500 / Math.max(1, subtitle.length) / sm.adv) * ts) : 0;
  const titleCapH = tm.cap * titleFs, titleDesc = tm.desc * titleFs;
  const subCapH = subtitle ? sm.cap * subtitleFs : 0;
  const subDesc = subtitle ? sm.desc * subtitleFs : 0;
  const subtitleExtra = subtitle
    ? titleDesc + subtitleGap + subCapH : 0;
  const headerH = titleCapH + titleDesc +
    (subtitle ? subtitleGap + subCapH + subDesc : 0);
  const specLines = state.style?.showSpec === false ? []
    : redact ? ["SPECIFICATION WITHHELD PENDING CLEARANCE"]
    : String(state.spec || "").split("\n").filter(s => s.trim());
  // Spec: ONE factor for both the size cap and the total width;
  // the old cap divided by .30 while the width multiplied by
  // .50, so the cap and the frame disagreed about the same
  // line by 67%. The factor is weight-aware (round 3): .50 is
  // the corpus factor measured on the library's spec lines AS
  // PAINTED (layout analysis 2026-12-27) — spec then painted
  // BOLD by default, so .50 is the bold factor; the regular
  // factor is derived from it by the measured sans advance
  // ratio, .50 x .581/.610 = .476 (stated, not fitted). Since
  // 2026-12-27 spec's default is regular, so .476 is the
  // default-path factor; .50 still applies to explicit bold.
  const specFactor = weights.spec ? 0.50 : 0.476;
  const specFs = Math.round(Math.min(state.style?.specFs || 36,
    1500 / Math.max(1, ...specLines.map(s => s.length), 1) / specFactor) * ts);
  const specLineH = Math.max(52, Math.ceil(specFs * 1.35));
  // Widths: measured where the browser answers, table otherwise.
  // The title paints with letter-spacing -3 over its gaps, so
  // the measured advance sum is reduced by exactly that.
  const titleText = String(state.part);
  let titleW = titleText.length * titleFs * tm.titleAdv
    - 3 * Math.max(0, titleText.length - 1);
  let subtitleW = subtitle ? subtitle.length * subtitleFs * sm.adv : 0;
  let specTotalW = Math.max(0, ...specLines.map(s => s.length)) * specFs * specFactor;
  if (measure) {
    const mw = (text, fam, bold, italic, fs) => text
      ? measure(text, { family: fam, weight: bold ? 700 : 400,
          italic: !!italic, size: fs }) : null;
    const tM = mw(titleText, families.title, weights.title,
      state.style?.italic?.title, titleFs);
    if (tM != null) titleW = tM - 3 * Math.max(0, titleText.length - 1);
    const sM = mw(subtitle, families.subtitle, weights.subtitle,
      state.style?.italic?.subtitle, subtitleFs);
    if (sM != null) subtitleW = sM;
    let spM = null;
    for (const line of specLines) {
      const w = mw(line, families.spec, weights.spec,
        state.style?.italic?.spec, specFs);
      if (w == null) { spM = null; break; }
      spM = Math.max(spM ?? 0, w);
    }
    if (spM != null) specTotalW = spM;
  }
  return { titleFs, subtitle, subtitleFs, subtitleExtra,
           titleCapH, titleDesc, subCapH, subDesc, headerH,
           titleAdv: tm.titleAdv, subAdv: sm.adv,
           titleW, subtitleW,
           specLines, specFs, specLineH, specTotalW };
}
// The ONE silk auto-fit (F6): every marking on
// every surface — the pinout's part marking and the
// footprint's package name — is fitted by this solver over
// its surface's body extents, with ONE margin standard:
// SILK_MARGIN units inside BOTH extents (the longest line
// against the along-line extent at the caller's advance —
// the pinout passes its marking font's own class advance
// (Layout R3), the footprint its historic 0.58 — the line
// count against the cross extent at the 1.25 line step), the
// caller swapping the extents when its text runs vertical.
// Before F6 the two surfaces fitted by different rules: the
// pinout inset its width extent by 24 and its height extent
// by 40, the footprint inset its width by 48 and capped its
// height at a 0.32 fraction of the body — two margins and a
// fraction, so the same name fitted differently per chart.
// The unified margin is 40: the pinout's cross-extent inset
// (the stacking direction, where comfort is binding) and the
// median of the three historic values {24, 40, 48}.
export const SILK_MARGIN = 40;
export function solveSilkFit(lines, extentW, extentH, cap, adv = 0.58) {
  const maxLen = Math.max(1, ...lines.map(s => String(s).length));
  return Math.min(cap,
    (extentW - SILK_MARGIN) / maxLen / adv,
    (extentH - SILK_MARGIN) / Math.max(1, lines.length) / 1.25);
}
// Marking (silk) set + size: the lines (part name under
// Redacted; marking lines + the logo line otherwise) and the
// fitted size over the body extents.
export function solveSilkMetrics(state, { pkgW, bodyH, redact = false }) {
  const lines = redact ? [state.part]
    : [...(state.marking || []), ...(state.logo ? [state.logo] : [])].filter(Boolean);
  const rot = state.style?.silkRot ?? 0; // canonicalize materialises the resolved package value; 0 is the bare default (silkRot amendment)
  const vertical = rot % 180 !== 0;
  // Width fit reads the marking font's OWN class advance
  // (FONT_METRICS; the default silk face is Mono, .602) — the
  // pre-round-2 flat .58 under-measured mono markings and
  // over-shrank sans ones.
  const adv = metricsFor(fontClassOf(state.style?.fonts?.silk || "Mono"),
    state.style?.bold?.silk ?? false).adv;
  const fs = Math.max(16, solveSilkFit(lines,
    vertical ? bodyH : pkgW, vertical ? pkgW : bodyH,
    state.style?.silkFs || 54, adv));
  return { lines, rot, vertical, fs };
}
// Marking placement — TWO divergent branches, kept divergent
// on purpose (do NOT unify): the normal branch turns the
// marking with the part (silkRot + 90k, diamond -45) about
// the body centre (chart centre + the tab body shift); the
// Image-area branch rotates by the raw silkRot about the
// area centre. Line baselines step fs x 1.25 about the centre.
export function solveSilkPlacement(metrics, mode, ctx) {
  const { lines, rot, fs } = metrics;
  const ys = lines.map((m, i) =>
    ctx.cy + (i - (lines.length - 1) / 2) * fs * 1.25 + fs * .36);
  if (mode === "area")
    return { ang: rot, cx: ctx.cx, cy: ctx.cy, ys };
  const ang = ((rot + 90 * ctx.k - (ctx.quadDiamond ? 45 : 0)) % 360 + 360) % 360;
  return { ang, cx: ctx.cx, cy: ctx.cy, ys };
}

// Chart brand, phase 1 (reserve): the brand's target size is
// a content width — the content must always hold title +
// the brandGap + the target-size brand. The target is fs 12
// by default (the historic floor), was the title's own size
// under Point 3, and is the interval FLOOR titleFs / 2 since
// the brand interval rule (Mingjie 2026-12-27: brand height
// capped at the title's, floored at half the title's, at
// least 50 units between title and brand — the caller
// passes brandTargetFs = titleFs / 2, brandGap = 50). The
// reserve guarantees the floor fits; the placement paints
// the largest size in [floor, titleFs] the solved frame's
// avail admits, so no frame ever widens for more than the
// floor.
// The flush (one-sided) form seats the brand's bound on the
// crop edge; which flush formula applies depends on the
// title alignment and which side is empty. Ordering is
// load-bearing: this reserve feeds the frame's contentHalf
// BEFORE the frame is solved; placement (phase 2) runs
// after the crop exists.
export function solveBrandReserve({ align, titleWF, pkgW, sideMargin,
    oneSide, brandTargetFs = 12, brandGap = 48 }) {
  // The chart brand's width term is its TRUE extent
  // (brandExtent, round 3) — the reserve, the placement cap and
  // the overlay all read the same quantity, so the box the
  // frame reserves is the box the painter paints.
  const brandHalf = align === "left"
    ? (titleWF + brandGap + brandExtent(brandTargetFs)) / 2
    : titleWF / 2 + brandGap + brandExtent(brandTargetFs);
  let brandHalfFlush = 0;
  if (oneSide) {
    const bw12 = brandExtent(brandTargetFs);
    if (align === "left") {
      if (!oneSide.emptyLeft) // empty side is right
        brandHalfFlush = titleWF + pkgW / 2 - sideMargin + 72 + bw12;
    } else if (oneSide.emptyLeft) // empty side is left
      brandHalfFlush = titleWF + 144 + 2 * bw12 - pkgW / 2 - 2 * sideMargin;
    else // empty side is right
      brandHalfFlush = titleWF + 96 + 2 * bw12 - pkgW / 2;
  }
  return { brandHalf, brandHalfFlush };
}
// Chart brand, phase 2 (placement): bounds keep the wordmark
// inside the crop/banner frame and follow the content edge;
// the size is the largest in [titleFs / 2, titleFs] fitting
// the available width beside the title (brand interval
// rule; under Point 3 it was the title's own size, the cap
// a safety); cap-top aligned with the title (the caller
// computes base from titleY).
export function solveBrandPlacement({ leftTitle, contentX, contentW,
    cropLeft, cropRight, titleW, titleCx, titleFs, sideMargin = 24,
    brandGap = 48 }) {
  // Bounds honour the BORDER MARGIN (round 3, point 6): the
  // brand box sits exactly spacing.side inside the crop edges
  // — boundL = cropLeft + sideMargin, boundR = cropRight -
  // sideMargin — never the old hard-coded 24 (which put the
  // brand 26 units inside the default 50 margin, and silently
  // replaced a user's smaller margin). The content-edge terms
  // stay as the second bound, as before. By substitution the
  // brand's box margin to the crop edge is exactly
  // min(sideMargin, content-edge distance) on its side; the
  // census in the build record verifies the crop-edge term is
  // the binding one (or names the exceptions).
  const boundL = Math.max(contentX, cropLeft + sideMargin);
  const boundR = Math.min(contentX + contentW, cropRight - sideMargin);
  const avail = leftTitle
    ? boundR - (contentX + titleW + brandGap)
    : (titleCx - titleW / 2 - brandGap) - boundL;
  // B-4 (option A) as re-ruled by Point 3 and revised by
  // the brand interval rule (Mingjie 2026-12-27): the
  // FRAME widens only until avail >= brandExtent(titleFs
  // / 2) — the interval floor (the reserve, the frame
  // solver's brand widen shift and the flush brand need
  // are all sized at the floor) — so the size below is
  // the operative choice, not a safety: the largest fs in
  // [titleFs / 2, titleFs] whose extent fits the avail the
  // floor-solved frame provides. The floor itself always
  // fits (the needs guarantee avail >= brandExtent(floor)
  // on every path), and the painted title<->brand
  // separation is avail - brandExtent(fs) + brandGap >=
  // brandGap by construction.
  const fs = Math.min(titleFs, avail / brandExtent(1));
  const x = leftTitle ? boundR - brandExtent(fs) : boundL;
  return { boundL, boundR, avail, fs, x };
}

// ---- Chart body rect (Stage 3) ----
// The body rect's mutation chain (base size, flat transpose,
// tab shrink, Keep-Ratio centres, quad width) is order-
// sensitive: byte-identity depends on the mutations applying
// in the historic order. The solvers below are therefore
// pure snapshot-in / snapshot-out steps — each takes the
// current rect and returns the stepped rect (plus the layout
// shift the step carries, where it has one); the renderer
// applies the steps at the historic sites, in the historic
// order, and applies each returned shift to its layout
// accumulators exactly where the inline code did.
// The classic width formula, shared by the unrotated pose
// (on the stack length) and the turned pose (on flatLen):
// each package class's own clamp — a header's [120, 260],
// every other flat part's [150, 300].
// Base size (Function 7 P3c): the body comes from the package
// MEASURES only — the solved pair body axes (measure x k plus the
// axis's multi-row delta) the sequence solver returns. The
// stack-built constructions are DELETED: bodyWidthFor (the
// classic width formula on the stack length, with its clamps),
// the flatLen - 16 turned width, and the mm fallback. A turned
// pose is the same body transposed. Image parts keep their area
// construction (the area IS the body). The diamond's pkgW
// anchors the TRUE L x W rectangle turned 45 degrees (longer
// edge at pkgW / sqrt(2)) in every mode. Returns pkgBot for the
// flatOdd and quadDiamond cases (their vertical extent is not
// the caller's vertical pair axis), null otherwise.
export function solveBodyBase(o) {
  const { W, isImg, imgOdd, imgBodyW, imgBodyL, imgK, quadDiamond,
          flatOdd, bodyAxisLR, bodyAxisTB, pkgTop, unitK, bw, bl } = o;
  let pkgW = isImg ? (imgOdd ? imgBodyL : imgBodyW) * imgK
    : quadDiamond ? Math.SQRT2 * unitK * Math.max(bw, bl)
    : flatOdd ? bodyAxisLR : bodyAxisTB;
  const pkgX = W / 2 - pkgW / 2;
  const pkgBot = flatOdd ? pkgTop + bodyAxisTB
    : quadDiamond ? pkgTop + 2 * solveDiamondHalfH(bw, bl, pkgW)
    : null;
  return { pkgW, pkgX, pkgBot };
}
// Diamond geometry (rotation fix D4): the diamond is the
// part's TRUE L x W rectangle turned 45°. The scale anchors
// the longer stored edge to pkgW/sqrt(2); for a square body
// the corners are exactly the axis points (half-extent
// pkgW/2). Corners come in the pad-walk order padPoint
// interpolates (left edge start, bottom, right, top).
export function solveDiamondHalfH(bw, bl, pkgW) {
  return bw === bl ? pkgW / 2
    : pkgW * (bw + bl) / (4 * Math.max(bw, bl));
}
export function diaCornersAt(pkgW, bw, bl, cx, cy) {
  if (bw === bl)
    return [[cx - pkgW / 2, cy], [cx, cy + pkgW / 2],
            [cx + pkgW / 2, cy], [cx, cy - pkgW / 2]];
  const mx = Math.max(bw, bl);
  const hw = pkgW * bw / (2 * Math.SQRT2 * mx);
  const hl = pkgW * bl / (2 * Math.SQRT2 * mx);
  const a = (hw + hl) / Math.SQRT2, b = (hw - hl) / Math.SQRT2;
  return [[cx - a, cy + b], [cx - b, cy + a],
          [cx + a, cy - b], [cx + b, cy - a]];
}
export function diaPolyAt(pkgW, bw, bl, cx, cy) {
  const V = diaCornersAt(pkgW, bw, bl, cx, cy);
  return `${V[3][0]},${V[3][1]} ${V[2][0]},${V[2][1]} ${V[1][0]},${V[1][1]} ${V[0][0]},${V[0][1]}`;
}
// The tab-body shrink (THE BODY RULE): the black body is the
// catalogue length MINUS the tab length on the package's
// declared tab edge, and the plate drawing fills exactly the
// strip the body gave up. Snapshot in/out; returns the rect
// unchanged when the package carries no tab plate. Applies in
// EVERY mode (Function 7 A26): the old Keep-Ratio gate is gone
// with the stack-built body it selected between. bodyCxShift is the
// black-body centre offset from the chart centre (the silk
// text recentres on the BLACK body, not the silhouette).
export function solveTabBodyRect(rect, o) {
  const { plate, edge, flatOdd, tabL, unitK } = o;
  if (!plate) return rect;
  const tabLenU = tabL * unitK;
  const out = { ...rect };
  if (!flatOdd) {
    const side = edge === "right" ? "R" : edge === "left" ? "L" : null;
    if (!side) return rect;
    if (side === "L") out.pkgX += tabLenU;
    out.pkgW -= tabLenU;
    out.bodyCxShift = (side === "R" ? -tabLenU : tabLenU) / 2;
  } else {
    const side = edge === "top" ? "T" : edge === "bottom" ? "B" : null;
    if (!side) return rect;
    if (side === "T") out.pkgTop += tabLenU; else out.pkgBot -= tabLenU;
  }
  return out;
}
export function solveBodyResize(pkgW, need) {
  return need !== pkgW ? { pkgW: need, dx: (need - pkgW) / 2 } : null;
}

// ---- Chart frame + footer (Stage 3) ----
// Point 8 (Mingjie 2026-12-27, alpha = 0.25 ruled): the auto
// footprint-preview width is a TARGET percentage of the ENTIRE
// chart width (cropRight - cropLeft), replacing the historic
// contentW/6 fraction that gave every package the same ~15.5%
// share regardless of size. One constant, read by every site
// that derives or reserves the auto width: solveFooter's auto
// width (both branches), the frame's flush composed-row loop,
// and the frame's spec reserve search — whose f is the same
// share stated against a content width C (the chart is the
// content plus both side margins: chartW = C + 2*sideMargin).
const FOOT_PCT = 0.25;
// The frame cascade is sequential: each widening shift is
// computed from the canvas the previous shifts produced. The
// solver simulates the whole cascade on its own copies and
// returns the final frame values PLUS the ordered shift list
// — the renderer applies each shift to its live anchors at
// the historic sites, in the historic order (collapse,
// widen-to-margin, T/B widen), so every intermediate read in
// the renderer sees exactly the historic geometry. All width
// math is the historic length x factor estimates; all
// rounding stays at the historic sites.
export function solveChartFrame(o) {
  const { sideMargin, themeId, titleFs, subtitleFs, partLen,
    subtitleLen, specCount, specTotalW, showFoot, styleFootW,
    pitch, maxExtent, fn0: fn0In, tbTopLen, tbBottomLen, isQFN,
    isImg, useRatio, leftLen, rightLen, pkgW,
    brandHalf, brandHalfFlush, tbEmpty, tabEdge, tabReach,
    stubW, besideNeed, legendOrSpec, chipW,
    titleHalfW = null, brandFlushNeed = 0, besideGap = 50,
    titleAlign = "center" } = o;
  let W = o.W, pkgX = o.pkgX;
  let bandEndL = o.bandEndL, badge0 = o.badge0, fn0 = fn0In;
  // Title half-extent (round 3): the SOLVED title/subtitle
  // width (browser-measured in the app, per-weight table in
  // node) halved — the old partLen x titleFs x 0.30 was a
  // fourth, unrelated title-width formula that disagreed with
  // the painter's titleWF by construction. Fallback keeps the
  // historic estimate for callers that pass no solved width.
  const titleHalf = titleHalfW != null ? titleHalfW
    : Math.max(partLen * titleFs * 0.30,
    subtitleLen * subtitleFs * 0.30);
  // EP callout term (EP build, 2026-12-26): the flat callout's
  // leftmost ink (pkgX + epCalloutRelL, a pkgX-relative term the
  // renderer computes with the painter's own chain arithmetic)
  // counts toward the pinout's half-extent, so the content —
  // and with it the crop — frames WITH the callout instead of
  // clipping it (the WROOM bottom-only crop overflow).
  const calloutHalf = o.epCalloutRelL != null
    ? W / 2 - (pkgX + o.epCalloutRelL) : 0;
  // The beside term is the footerBesideGap spacing field
  // (round 3, point 4; default 50 — Mingjie 2026-12-27 16:00;
  // the hard-coded 40 it replaces was the old literal).
  // blockW fix (2026-12-27, Option A): the auto branch's need is
  // integer-exact — Cmin is the smallest integer C with
  // C - f_share(C) >= specTotalW + besideGap, and the branch value
  // is Cmin + 1 (halved below). The closed form lost up to 1 unit
  // to the two stacked roundings (contentX0 and footWAuto); see
  // BLOCKW-AUDIT.md / BLOCKW-FIX.md. (The fix was derived against
  // the pre-round-3 literal 40; point 4 replaced that literal
  // with the besideGap field — the same constant solveFooter
  // deducts — so T carries besideGap here.) Point 8 generalised
  // the share: f_share(C) was round(C/6) under the historic
  // contentW/6 auto width; under the percentage rule the footer
  // takes round(FOOT_PCT * (C + 2*sideMargin)) of a content
  // width C, and the seed is the same closed form inverted,
  // T / (1 - FOOT_PCT) — the search itself is unchanged, so the
  // need stays integer-exact.
  let specAutoNeed2 = 0;
  if (specCount && showFoot && !styleFootW) {
    const T = specTotalW + besideGap;
    const f = c => c - Math.round(FOOT_PCT * (c + 2 * sideMargin));
    let C = Math.max(0, Math.floor(T / (1 - FOOT_PCT)) - 2);
    while (f(C) < T) C++;
    while (C > 0 && f(C - 1) >= T) C--;
    specAutoNeed2 = C + 1;
  }
  const specContentNeed = specCount
    ? (showFoot ? (styleFootW ? specTotalW + styleFootW + besideGap
                               : specAutoNeed2)
                : specTotalW) / 2 : 0;
  const pinoutHalf = Math.max(
    // B23: the far end padding this estimate mirrors is 14
    // (was 7), so the frame reserves the widened strips.
    W / 2 - (fn0 - (maxExtent - 1) * pitch - 14), calloutHalf);
  // Edge-anchored T/B bands' reach from the chart centre (see
  // the solver-era comment in git history: a long fanned band
  // must widen the content itself; the symmetric widening
  // branch cannot supply it). Centred (QFN) bands keep 0 here.
  let tbReachHalf = 0;
  if ((tbTopLen != null || tbBottomLen != null) && !isQFN) {
    if (tbTopLen != null)
      tbReachHalf = Math.max(tbReachHalf, tbTopLen - pkgW / 2);
    if (tbBottomLen != null)
      tbReachHalf = Math.max(tbReachHalf,
        tbBottomLen - pkgW / 2, pkgW / 2);
  }
  const hasTB = tbTopLen != null || tbBottomLen != null;
  const pinoutHalfH = (hasTB && leftLen === 0 && rightLen === 0)
    ? Math.max(tbReachHalf, calloutHalf) : pinoutHalf;
  const contentHalf = Math.max(pinoutHalfH, titleHalf,
    specContentNeed, tbReachHalf, brandHalf, brandHalfFlush);
  const shifts = { collapse: null, widen: 0, tb: [null, null], brand: 0 };
  // Shift 1 — one-sided collapse: translate the assembly
  // toward the empty side by half the extent difference. The
  // content half-extent is NOT shrunk (the crop cuts the
  // empty side; shrinking pulled the populated band's blocks
  // past the content edge).
  if (tbEmpty && !isQFN && (leftLen === 0) !== (rightLen === 0)) {
    const emptyLeft = leftLen === 0;
    const extentFull = pinoutHalf;
    const emptyReach = (emptyLeft && tabEdge === "left") ||
      (!emptyLeft && tabEdge === "right") ? tabReach : stubW;
    const extentEmpty = emptyLeft
      ? W / 2 - pkgX + emptyReach : pkgX + pkgW + emptyReach - W / 2;
    const shX = (extentFull - extentEmpty) / 2 * (emptyLeft ? -1 : 1);
    shifts.collapse = shX;
    W += 2 * shX; pkgX += shX; bandEndL += shX; badge0 += shX; fn0 += shX;
  }
  // Width independent of footW (pinout/title/spec only): the
  // Package Size slider max derives from this.
  const baseContentW = Math.round(2 * Math.max(pinoutHalf, titleHalf,
    specCount ? specTotalW / 2 : 0));
  let contentX0 = Math.round(W / 2 - contentHalf);
  // Brand floor (Point 3, Mingjie 2026-12-27; target now
  // the interval floor titleFs / 2 under the brand
  // interval rule): contentX0's rounding can leave the
  // realised content half under brandHalf (the pitch-grid
  // canvas quantizes W; at the title-size target the 7
  // retro CPUs lost 0.1 of brand size to it). The
  // placement's avail is exactly realisedHalf -
  // (brandHalf - brandExtent(target)) in both alignments,
  // so avail >= brandExtent(target) iff realisedHalf >=
  // brandHalf: pull contentX0 down to the brand floor
  // when the rounding under-ran it. Only brand-bound
  // frames move, by under a unit; the crop widens by
  // twice the pull, the title centre (W/2) is unmoved,
  // and a flush layout's body anchor (a pkgX distance)
  // is untouched.
  if (W / 2 - contentX0 < brandHalf)
    contentX0 = Math.floor(W / 2 - brandHalf);
  let contentX = contentX0;
  // Shift 2 — widen-to-margin: many columns widen the canvas,
  // margins kept.
  if (contentX < sideMargin + 8) {
    const shift = sideMargin + 8 - contentX;
    shifts.widen = shift;
    W += shift * 2; pkgX += shift; bandEndL += shift;
    badge0 += shift; fn0 += shift; contentX += shift;
  }
  // Shift 3 — T/B bands longer than the content widen the
  // canvas symmetrically, top band first, then bottom.
  if (hasTB) {
    const bands = [[tbTopLen, false], [tbBottomLen, true]];
    for (let i = 0; i < 2; i++) {
      const [len, isBottom] = bands[i];
      if (len == null) continue;
      const over = isImg || !isQFN
        ? (useRatio ? pkgX + (pkgW + len) / 2
                     : pkgX + len) - (W - contentX)
        : len / 2 - (W / 2 - contentX);
      if (over > 0) {
        // Exact widening (round 3, point 3): the historic
        // Math.ceil(over) grew the canvas by up to 1 unit more
        // than the band's overrun, so the margin the shift was
        // protecting landed in [value, value+1) instead of at
        // the value. The shift is the overrun itself; the
        // content edge then sits exactly one sideMargin from
        // the band end by substitution.
        const shift = over;
        shifts.tb[i] = shift;
        W += shift * 2; pkgX += shift; bandEndL += shift;
        badge0 += shift; fn0 += shift; contentX += shift;
      }
    }
  }
  const contentW = W - contentX * 2;
  const pageLeftExtra = themeId === "notebook"
    ? Math.max(0, 250 - sideMargin) : 0;
  let cropLeft = contentX - sideMargin - pageLeftExtra;
  let cropRight = W - (contentX - sideMargin);
  // One-sided body alignment: the crop edge on the empty side
  // is the BODY's edge (tab silhouette included), the title
  // re-centres on the crop. Notebook keeps its page crop.
  const oneSide = (leftLen === 0) !== (rightLen === 0)
    ? { emptyLeft: leftLen === 0 } : null;
  let cropFlush = false, titleCx = W / 2;
  if (oneSide && themeId !== "notebook") {
    cropFlush = true;
    if (oneSide.emptyLeft) cropLeft = pkgX -
      (tabEdge === "left" ? tabReach : 0) - sideMargin;
    else cropRight = pkgX + pkgW +
      (tabEdge === "right" ? tabReach : 0) + sideMargin;
    // EP callout (B19): the flat callout hangs off the body's
    // bottom-left corner, beyond the body edge this flush
    // anchors to — an image part's frame call sees an empty
    // left band list (its bands live in the T/B layout), so the
    // saved ESP32-WROOM-32 state flushed the crop to the body
    // edge and the callout band (268 units of it) sat outside
    // the border. The frame reserves the callout's ink like
    // any other ink: the crop edge extends to the callout's
    // left reach (epCalloutRelL is pkgX-relative, so the
    // frame's own shifts cannot stale it) less the margin —
    // the canvas grows instead of the band clipping.
    if (oneSide.emptyLeft && o.epCalloutRelL != null)
      cropLeft = Math.min(cropLeft,
        pkgX + o.epCalloutRelL - sideMargin);
    if (hasTB) {
      const bands = [[tbTopLen, false], [tbBottomLen, true]];
      for (const [len, isBottom] of bands) {
        if (len == null) continue;
        const oxB = isQFN ? Math.round(W / 2 - len / 2)
          : useRatio ? pkgX + (pkgW - len) / 2
          : pkgX;
        if (oneSide.emptyLeft)
          cropLeft = Math.min(cropLeft, oxB - sideMargin);
        else cropRight = Math.max(cropRight, oxB + len + sideMargin);
      }
    }
    titleCx = (cropLeft + cropRight) / 2;
  }
  // Composed-row fit (flush layouts): the footer row is a
  // composed row of its own; when it is wider than the packed
  // crop, the crop grows on the EMPTY side until the row fits
  // (iterating because the auto footer width grows with the
  // crop).
  if (cropFlush) {
    // B-4 (round 3): widen the flush crop symmetrically
    // (titleCx, the crop centre, is unmoved) until the brand
    // placement's avail reaches the brand need — the frame
    // widening Mingjie's ruling requires, applied to the
    // flush path whose crop is body-anchored and so does not
    // inherit the symmetric contentHalf reserve. The need
    // is sized at the interval floor titleFs / 2 since the
    // brand interval rule (it was brandExtent(12) in round
    // 3, brandExtent(titleFs) under Point 3).
    // Point 3 completion (centred form): the need is
    // derived against boundL - cropLeft == sideMargin, but
    // the placement's bound is max(contentX, cropLeft +
    // sideMargin), so avail == brandExtent(titleFs / 2) iff
    // cropW == need + 2 * (boundOff - sideMargin) with
    // boundOff = max(contentX - cropLeft, sideMargin).
    // A SYMMETRIC grow cannot deliver it on the canvas
    // branch (boundL == contentX): the crop centre and the
    // bound are both fixed, so avail is invariant under it
    // — measured on the corpus: every shortfall render
    // (52, brand 99.70-99.73 against titleFs 100) is a
    // centred emptyRight flush whose free edge is the
    // canvas-formula left edge. The exact mechanisms, by
    // which edge is anchored:
    //   emptyLeft (cropLeft anchored): grow the FREE edge
    //   (cropRight) by the whole deficit — boundL and the
    //   anchor are untouched, titleCx gains deficit / 2,
    //   avail gains deficit / 2, exact.
    //   emptyRight (cropRight anchored): translate the
    //   pinout by the deficit (shift 4, recorded below like
    //   shifts 1-3): pkgX and the anchored cropRight move
    //   together (the flush margin stays exactly
    //   sideMargin), cropLeft/contentX stay on the canvas
    //   formula, titleCx gains deficit / 2, avail gains
    //   deficit / 2, exact.
    // The left form's bound is the crop's own right edge;
    // it keeps the symmetric grow it shipped with (R3).
    if (titleAlign === "left") {
      if (brandFlushNeed > cropRight - cropLeft) {
        const grow = (brandFlushNeed - (cropRight - cropLeft)) / 2;
        cropLeft -= grow; cropRight += grow;
      }
      // Canvas-bound completion (points-build Blocker 2 = A,
      // Mingjie 2026-12-27): the symmetric grow above delivers
      // the CROP-bound form of the need (avail = cropW -
      // titleW - 50 - 2*sideMargin), but the left placement's
      // avail is boundR - (cropLeft + sideMargin) - titleW -
      // 50 with boundR = min(contentX + contentW, cropRight -
      // sideMargin) — when the CANVAS edge binds, the grow
      // cannot raise avail (the canvas edge is fixed and the
      // anchored crop edge moves with its body). Measured on
      // the themed corpus: all 44 shortfall renders are this
      // sub-case (cropW == brandFlushNeed exactly, avail short
      // by up to 303.4). avail >= brandExtent(titleFs / 2)
      // (the interval floor; the identity is target-generic)
      // iff boundR - cropLeft >= brandFlushNeed - sideMargin, so
      // grow the crop's LEFT edge by the exact deficit: it is
      // the unanchored edge when emptyRight, and when
      // emptyLeft growing the anchored edge outward past
      // sideMargin is the composed-row fit's own move below.
      // The title paints at cropLeft + sideMargin and follows
      // the edge, so the painted separation lands exactly on
      // the need identity (gap == 50 at the boundary).
      const boundR = Math.min(contentX + contentW, cropRight - sideMargin);
      const spanDeficit = (brandFlushNeed - sideMargin) - (boundR - cropLeft);
      if (spanDeficit > 0) cropLeft -= spanDeficit;
    } else if (brandFlushNeed > 0) {
      const boundOff = Math.max(contentX - cropLeft, sideMargin);
      const effNeed = brandFlushNeed + 2 * (boundOff - sideMargin);
      const deficit = effNeed - (cropRight - cropLeft);
      if (deficit > 0) {
        if (oneSide.emptyLeft) cropRight += deficit;
        else {
          shifts.brand = deficit;
          pkgX += deficit; cropRight += deficit;
        }
      }
    }
    if (showFoot || besideNeed) {
      for (let i = 0; i < 6; i++) {
        const cropW2 = cropRight - cropLeft;
        const fw = Math.min(
          Math.max(80, cropW2 - (legendOrSpec ? besideGap + chipW : 0)),
          Math.max(80, styleFootW || Math.round(FOOT_PCT * cropW2)));
        const need = 2 * sideMargin + (showFoot ? fw : 0) +
          (showFoot && besideNeed ? besideGap : 0) + besideNeed;
        if (need <= cropW2) break;
        if (oneSide.emptyLeft) cropLeft -= need - cropW2;
        else cropRight += need - cropW2;
      }
    }
    // No integer snap (round 3, point 3 / B-R2-2 = option B,
    // Mingjie 2026-12-27): the historic Math.round of both
    // flush crop edges moved each body-anchored side margin
    // by up to 0.5 from its derived value — a rounding inside
    // the solver, removed under the Math Precision Gate.
    // Flush crop edges stay fractional and exact, like H and
    // the shift-3 widening; the emitted viewBox is fractional
    // (emission rounds only attribute text, as everywhere
    // else in the chart).
    titleCx = (cropLeft + cropRight) / 2;
  }
  return { titleHalf, specContentNeed, pinoutHalf, tbReachHalf,
    pinoutHalfH, contentHalf, baseContentW, shifts, contentX0,
    contentX, contentW, cropLeft, cropRight, cropFlush, titleCx,
    oneSide };
}
// Footer geometry: the footprint width (auto = FOOT_PCT of
// the entire chart width — Point 8; user value overrides,
// floored at 80 and capped so the beside block keeps its
// besideGap + chip), its scale and position —
// in a flush layout the footer spans the asymmetric crop —
// and the legend/spec beside-area metrics the painters read.
export function solveFooter(o) {
  const { contentW, contentX, W, cropFlush, cropLeft, cropRight,
    sideMargin, boxW, boxH, showFoot, footPos, styleFootW,
    legendOrSpec, itemsCount, specCount, specFs, specLineH,
    legendSpecGap, chipW, chipH, gap, pitch,
    specTotalW = 0, legendPos = "centre", besideGap = 50,
    footHCap = Infinity } = o;
  const footWAuto = Math.round(FOOT_PCT * (cropRight - cropLeft));
  const maxFootW = Math.max(80,
    contentW - (legendOrSpec ? besideGap + chipW : 0));
  let footW = Math.min(maxFootW,
    Math.max(80, styleFootW || footWAuto));
  let footK = footW / boxW;
  let footH = showFoot ? boxH * footK : 0;
  let footX = footPos === "right" ? W - contentX - footW : contentX;
  if (cropFlush) { // the footer spans the (asymmetric) crop
    const cropW2 = cropRight - cropLeft;
    footW = Math.min(
      Math.max(80, cropW2 - (legendOrSpec ? besideGap + chipW : 0)),
      Math.max(80, styleFootW || Math.round(FOOT_PCT * cropW2)));
    footK = footW / boxW;
    footH = showFoot ? boxH * footK : 0;
    footX = footPos === "right"
      ? cropRight - sideMargin - footW : cropLeft + sideMargin;
  }
  // Preview height cap (Point 4, Mingjie 2026-12-27): the
  // footprint preview's height is capped at footHCap (the
  // caller passes 0.30 / (1 - 0.30) x (footY + SP.bottom),
  // which implies footH <= 0.30 x H in every branch — see the
  // call site). Enforced as a WIDTH clamp
  // footW = footHCap x boxW / boxH, so footK and footH
  // re-derive and the aspect can never distort (footH is
  // boxH x footK by construction). The cap takes precedence
  // over the 80 width floor. An explicit user footW
  // (styleFootW) is the user's own choice and is not capped.
  // footX re-derives from the clamped width in whichever
  // branch produced it; the beside area below reads the
  // clamped footW, so the painted package<->block gap stays
  // besideGap exactly.
  if (!styleFootW && showFoot && footH > footHCap) {
    footW = footHCap * boxW / boxH;
    footK = footW / boxW;
    footH = boxH * footK;
    footX = cropFlush
      ? (footPos === "right" ? cropRight - sideMargin - footW
                             : cropLeft + sideMargin)
      : (footPos === "right" ? W - contentX - footW : contentX);
  }
  let areaL = showFoot && footPos !== "right"
    ? contentX + footW + besideGap : contentX;
  let areaR = showFoot && footPos === "right"
    ? W - contentX - footW - besideGap : W - contentX;
  if (cropFlush) {
    areaL = showFoot && footPos !== "right"
      ? footX + footW + besideGap : cropLeft + sideMargin;
    areaR = showFoot && footPos === "right"
      ? footX - besideGap : cropRight - sideMargin;
  }
  let areaW = Math.max(chipW, areaR - areaL);
  const specBlockH = specCount
    ? specFs + (specCount - 1) * specLineH : 0;
  // Row metrics as a function of the beside area's width, so
  // the B-R2-1 extension below can re-derive them at the
  // extended width and every returned value stays consistent.
  const rowsFor = w => {
    const perRow = Math.max(1, Math.floor((w + gap) / pitch));
    const legendRows = itemsCount ? Math.ceil(itemsCount / perRow) : 0;
    const legendH = legendRows
      ? legendRows * chipH + (legendRows - 1) * gap : 0;
    const blockW = Math.max(
      itemsCount ? Math.min(perRow, itemsCount) * pitch - gap : 0,
      specCount ? specTotalW : 0);
    return { perRow, legendRows, legendH, blockW };
  };
  let rows = rowsFor(areaW);
  // B-R2-1 option C (Mingjie 2026-12-27): the beside reserve
  // is max(blockW, areaW) BY CONSTRUCTION. When the block is
  // wider than the area the four branches above reserved,
  // the area's FAR edge extends by the overshoot before any
  // placement reads it — the package-side edge never moves,
  // so the painted package<->block gap equals besideGap
  // exactly in every branch (footPos x legendPos x flush),
  // with no case analysis. The re-derivation at the extended
  // width is a proven fixed point: perRow can only grow, and
  // min(perRow, items) x pitch - gap <= areaW + gap - gap =
  // areaW at the new width, while the spec term is already
  // <= blockW — so blockW is unchanged and legendRows can
  // only shrink to its true value. (Measured on the build's
  // full corpus — every part x orientation x footPos x
  // legendPos, 9,456 footer solves: the overshoot is exactly
  // 1.00 wherever it occurs, on 25 parts in some orientation
  // or position, five of them — 74HC161, 74HC283, 74HC595,
  // NE556, PC817 — at the default state itself; everywhere
  // else this is a no-op.)
  if (rows.blockW > areaW) {
    if (footPos === "right") areaL = areaR - rows.blockW;
    else areaR = areaL + rows.blockW;
    areaW = rows.blockW;
    rows = rowsFor(areaW);
  }
  const { perRow, legendRows, legendH, blockW } = rows;
  const legendSpecH = legendH +
    (legendH && specBlockH ? legendSpecGap : 0) + specBlockH;
  const footerH = Math.max(footH, legendSpecH);
  // FOOTER COMPOSITION — the complete rules (Mingjie
  // 2026-12-27, layout round 2; this list is exhaustive —
  // there are no other footer placement rules):
  // 1. The package (footprint) is ALWAYS anchored at the
  //    border: footPos left puts its left edge on the content
  //    left edge (flush: the crop left edge + side margin);
  //    footPos right mirrors it. It never floats — the
  //    group-centring tried earlier the same day (F1) is
  //    superseded by this rule.
  // 2. The beside area is what remains: from the package
  //    edge + besideGap (the footerBesideGap spacing field,
  //    round 3 point 4) to the opposite content edge (flush:
  //    the opposite crop edge − side margin) — extended at
  //    its far edge to max(blockW, areaW) when the block is
  //    wider (B-R2-1 option C, above), so the package-side
  //    gap is besideGap exactly in every branch.
  // 3. The legend/spec block sits in the beside area at its
  //    true width (blockW, derived with the row metrics
  //    above), anchored by legendPos: left → the area's left
  //    edge, right → its right edge, centre → centred in the
  //    area.
  // 4. Frame sizing is unchanged (besideNeed reserve and the
  //    flush composed-row fit in the frame solver).
  return { footW, footK, footH, footX, areaL, areaR, areaW,
    perRow, legendRows, legendH, specBlockH, legendSpecH, footerH,
    blockW, footShift: 0 };
}
// Band centring R2 ink extent: the pinout group's painted
// x-extent estimated from the same anchors the painters use —
// body (+ tab silhouette), the R1 strip (always; bands hidden
// is paint only), the T/B bands' axis extents (+ a Pin 0
// overlay overhang), the Pin 0 band, and an image part's
// turned photo box. The image placement helper is injected
// (it lives with the painters). Returns the extent and the
// centring shift s; the renderer applies s at the R2 site
// (W += 2s, anchors += s) when |s| >= 0.5.
export function solveInkExtent(o, imagePlacement) {
  const { W, pkgX, pkgW, pkgTop, imgAreaH, tabEdge, tabReach,
    leftLen, rightLen, bandEndL, stripLen, tbTop, tbBottom,
    isQFN, useRatio, gndBottom, gndCount, pitch, gap,
    isImg, img, imgBodyW, imgBodyL, imgK, orientK,
    cropLeft, cropRight } = o;
  let inkL = pkgX, inkR = pkgX + pkgW;
  // EP callout (EP build): the flat callout's left reach is ink
  // like any band's — the pinout centres WITH it. Kept apart
  // until the end: when the callout-inclusive ink is WIDER than
  // the crop (a fixed image canvas whose window starts right
  // of the body corner — the WROOM right-side-only state), the
  // centring shift below falls back to the pre-callout ink, so
  // the callout never pushes previously-fitting ink out of the
  // crop; its own band edge clips at the window there, exactly
  // as any body-corner-anchored ink would.
  const inkLCallout = o.epCalloutRelL != null
    ? pkgX + o.epCalloutRelL : null;
  if (tabEdge === "left") inkL = Math.min(inkL, pkgX - tabReach);
  if (tabEdge === "right")
    inkR = Math.max(inkR, pkgX + pkgW + tabReach);
  if (leftLen) inkL = Math.min(inkL, bandEndL - stripLen);
  if (rightLen) inkR = Math.max(inkR, W - bandEndL + stripLen);
  for (const [lay, isB] of [[tbTop, false], [tbBottom, true]]) {
    if (!lay) continue;
    const oxB = isQFN ? W / 2 - lay.len / 2
      : useRatio ? pkgX + (pkgW - lay.len) / 2
      : pkgX;
    inkL = Math.min(inkL, oxB); inkR = Math.max(inkR, oxB + lay.len);
    if (lay.epOvTop != null && lay.epOvTop < 0)
      inkL = Math.min(inkL, oxB + lay.epOvTop + 8);
  }
  if (gndBottom) {
    const tw = gndCount * pitch - gap + 28;
    inkL = Math.min(inkL, W / 2 - tw / 2);
    inkR = Math.max(inkR, W / 2 + tw / 2);
  }
  if (isImg && img) {
    const pfW = imgBodyW * imgK, pfH = imgBodyL * imgK;
    const pl = imagePlacement(img, pkgX, pkgTop, pfW, pfH, true);
    const rot = ((img.rotate || 0) % 360 + 360) % 360;
    let x0 = pl.ex, y0 = pl.ey, x1 = pl.ex + pl.ew, y1 = pl.ey + pl.eh;
    const bcx = pl.ex + pl.ew / 2, bcy = pl.ey + pl.eh / 2;
    if (rot % 180 === 90) {
      x0 = bcx - pl.eh / 2; x1 = bcx + pl.eh / 2;
      y0 = bcy - pl.ew / 2; y1 = bcy + pl.ew / 2;
    } else if (rot % 90 !== 0) {
      const r = rot * Math.PI / 180,
            c = Math.abs(Math.cos(r)), s2 = Math.abs(Math.sin(r)),
            bw = pl.ew * c + pl.eh * s2, bh = pl.ew * s2 + pl.eh * c;
      x0 = bcx - bw / 2; x1 = bcx + bw / 2;
      y0 = bcy - bh / 2; y1 = bcy + bh / 2;
    }
    const pcx = pkgX + pfW / 2, pcy = pkgTop + pfH / 2;
    const ccx = pkgX + pkgW / 2, ccy = pkgTop + imgAreaH / 2,
          k = orientK % 4;
    const turn = (x, y) => { const dx = x - pcx, dy = y - pcy;
      return k === 1 ? [ccx - dy, ccy + dx]
           : k === 2 ? [ccx - dx, ccy - dy]
           : k === 3 ? [ccx + dy, ccy - dx] : [x, y]; };
    const xs = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]
      .map(([x, y]) => turn(x, y)[0]);
    inkL = Math.min(inkL, ...xs); inkR = Math.max(inkR, ...xs);
  }
  const inkLBase = inkL;
  if (inkLCallout != null) inkL = Math.min(inkL, inkLCallout);
  let s = ((cropLeft + cropRight) - (inkL + inkR)) / 2;
  // cL/cR: the extent the shift s actually centres — the
  // callout-inclusive ink normally, the pre-callout ink when
  // the fallback below fires. The Measurements overlay's
  // pinout margins (Point 5) read cL/cR, so the displayed
  // margins measure the same extent the solver centres.
  let cL = inkL;
  // The fallback fires only when the callout-inclusive ink is
  // WIDER than the crop while the pre-callout ink fits it —
  // when everything fits, the pinout centres WITH the callout,
  // as the prototype measured it.
  if (inkLCallout != null && inkL < inkLBase &&
      inkR - inkL > cropRight - cropLeft &&
      inkR - inkLBase <= cropRight - cropLeft) {
    s = ((cropLeft + cropRight) - (inkLBase + inkR)) / 2;
    cL = inkLBase;
  }
  return { inkL, inkR, s, cL, cR: inkR };
}

// T/B band entry layout (Stage 3; Function 7 P3): a band's
// entries along its axis. When the band carries the solver's
// solved entries (turnBands / attachSolvedBands attach them as
// band.solvedEntries), the layout is a pure read: each pin's top
// is its solved start, its lead centre its solved centre plus
// the lead-row offset. Pin 0, when the turn seated it in this
// band, is an ORDINARY entry here — its top centres its drawn
// row on its solved centre (its sequence height is 0: the pad
// consumes no travel, the offsets around it carry its place).
// The EP overlay entry construction is DELETED (P3d). Bands
// without solved entries (fanout products) keep the historic
// gap accumulation. A band's length is its solved total
// (band.total: the body axis it lies on); an unsolved band
// keeps the accumulated length exactly.
export function solveBandLayout(band, o) {
  const { pkg, unitK, lineH, linesOf, chipW, gap, pitch, fnDist } = o;
  const leadIdx = lines =>
    Math.max(0, lines.findIndex(l => l.badges.length));
  const solved = band.solvedEntries &&
    band.solvedEntries.length === band.length ? band.solvedEntries : null;
  const entries = [];
  let a = 0;
  band.forEach((p, i) => {
    const lines = linesOf(p);
    if (solved) {
      const e = solved[i];
      const drawnH = (lineH + 16) + (lines.length - 1) * lineH;
      const top = e.height === 0
        ? (e.start + e.end) / 2 - drawnH / 2 : e.start;
      entries.push({ pin: p, top, lines,
        lead: top + 8 + leadIdx(lines) * lineH + lineH / 2 });
      a = Math.max(a, top + drawnH);
    } else {
      // Unsolved band (fanout product): pins advance by their
      // heights; a package built-in gap still advances its pin
      // (the datum the old effGap read — user gap carriers are
      // deleted, P7).
      a += (pkg?.pkgOffsets?.[p.n] || 0) * (lineH + 16);
      entries.push({ pin: p, top: a, lines,
        lead: a + 8 + leadIdx(lines) * lineH + lineH / 2 });
      a += (lineH + 16) + (lines.length - 1) * lineH;
    }
  });
  let m = 1;
  for (const e of entries) {
    for (const ln of e.lines) {
      const cols = ln.fns.reduce((mm, f) => Math.max(mm, f.col + 1), 0);
      const cc = ln.comment
        ? Math.max(1, Math.ceil((chipW + gap) / pitch)) : 0;
      m = Math.max(m, cols + cc);
    }
  }
  return { entries,
    // F3 (layout fix 2026-12-27): a SOLVED band's length is its
    // solved total (band.total, the body axis); an UNSOLVED
    // band reports its accumulation extent `a` — the painted
    // truth — even when the band carries a total. The frame
    // reserve, the R2 ink estimate and the band origin all
    // read len; reporting the body axis for a band that paints
    // by accumulation left its overhang uncentred (analysis
    // mechanism M3: STM8S103F3 accumulation 1029 vs total 840).
    len: solved && band.total !== undefined ? band.total : a,
    // B23 (2026-12-26): the far end padding is 14, matching the
    // body side — the same rule the L/R strips carry (natStrip
    // in render.js); T/B bands are the same strips rotated.
    ext: fnDist + (m - 1) * pitch + 14 };
}

// ---- Centre-frame solver (one-path refactor; Function 7 P3) ----
// The solver is the single geometry source for side sequences.
// It solves every physical side ONCE in the part's own frame
// from the side's FILLED SEQUENCE — the definition (the package
// file's sidesABCD, or a Custom part's pkgCustom.sides, mapped
// A = left, B = bottom, C = right, D = top, the generation
// translation of PLAN-REVISED §1.3) — when the band handed in IS
// that sequence (same pins, same order, no state gap overrides);
// otherwise the side is solved from the band itself (gap totals
// and label-row heights accumulated in centre terms). Either
// way each side is solved INDEPENDENTLY against the BODY
// CENTRE: a pin's centre is its running position along the side
// (offsets are centre-to-centre distances, §1.4) re-anchored by
// the pair's BODY AXIS — the body measure for the axis x k plus
// the axis's multi-row delta (D2). There is NO pair FIELD: no
// side's total is an input to another side's positions, so an
// offset edit on one side leaves the opposite side's centres
// bit-identical (the P3 cross-side independence gate). Pin 0 is
// an ordinary element of side A's sequence (Q5): solved at its
// sequence position like any pin — the offsets around it carry
// its place, it advances no other pin, and its entry is exposed
// as the side's epEntry, never seated in a band by the solver
// itself (turnSolvedBands seats it, §1.6, into the band its
// side lands on — B28, 2026-12-26: any of the four bands;
// P3d seated only the bottom landing and left the rest to
// the renderer's centred fallback, which is not the unified
// model's "placed = a normal pin").
const SEQ_OF_SIDE = { left: "A", bottom: "B", right: "C", top: "D" };
export function definitionSequence(pkg, side) {
  const seq = pkg?.sidesABCD?.[SEQ_OF_SIDE[side]];
  return Array.isArray(seq) ? seq : null;
}
// Does the definition sequence govern this band? The band must
// BE the sequence: the same numbered pins in the same order,
// and no state-level gap carrier (pin.gap / gapSet / gapList,
// state.gapEnd) overriding the definition on this side.
// The definition sequence solves a side whenever the band IS
// that side: same numbered pins (pin 0 aside) in the same
// order. User gaps do NOT break the match — they are additive
// deltas on the sequence positions (solveSequenceSide), so
// adding or removing a gap moves only the pins at/after it,
// exactly as the old single stack behaved. Fanout / sideOrder
// states whose band no longer equals the side fall back to
// the historic band-derived solve (solveBandSide).
function sequenceMatches(pkg, side, band) {
  const seq = definitionSequence(pkg, side);
  if (!seq || !band) return null;
  const seqPins = [];
  for (const el of seq) {
    if (typeof el === "number") { if (el !== 0) seqPins.push(el); }
    else if (el && typeof el === "object" && "pin" in el)
      seqPins.push(el.pin);
  }
  const pins = band.filter(p => p && !p.__ep);
  if (pins.length !== seqPins.length ||
      pins.some((p, i) => p.n !== seqPins[i])) return null;
  return seq;
}

// Solve one side from its filled sequence (centre semantics,
// §1.4): travel accumulates offset x k; a pin element following
// a pin element with no offset between them reads the omitted
// interior offset as exactly one pitch. A multi-row pin (its
// {"pin","rows"} element rows, else its label-row count — the
// P3e rows source for the 5 remapping parts) advances the pins
// after it by its extra travel (height - pitch) and its own
// centre by half of it — exactly the historic heightOf
// accumulation, so the remapping parts keep today's centres.
// Pin 0 records its entry as the side's epEntry (index = its
// position among the side's entries) and is not a band entry.
function solveSequenceSide(pkg, side, seq, band, state, ctx) {
  const { pitch, lineH, unitK } = ctx;
  const byN = new Map();
  for (const p of band || []) if (p) byN.set(p.n, p);
  const entries = [];
  const items = [];
  const homeSide = SEQ_OF_SIDE[side];
  let travel = 0, adv = 0, pending = 0, prevPin = false, epEntry = null;
  seq.forEach((el, idx) => {
    if (el && typeof el === "object" && "offset" in el) {
      const start = travel + adv;
      travel += el.offset * unitK;
      pending += el.offset * unitK;
      items.push({ kind: "offset", side: homeSide, idx, mm: el.offset,
        start, end: travel + adv, centreFromEdge: start + el.offset * unitK / 2 });
      prevPin = false;
      return;
    }
    const n = typeof el === "number" ? el : el?.pin;
    if (n == null) return;
    if (prevPin) { travel += pitch; pending += pitch; }
    if (n === 0) {
      const pin = byN.get(0) || epPinOf(pkg, state) || { n: 0, rows: [] };
      // B28 (2026-12-26): the ep entry is a FULL pin entry —
      // the same height/span derivation as a numbered pin —
      // so whichever band seating lands it in draws it as an
      // ordinary member. Through solveBandLayout (the T/B
      // bands) the drawn block is identical to the old
      // height-0 centred branch (pairPitchPt = lineHeightPt
      // + 16 makes the two derivations equal); through the
      // classic stack loop (the L/R bands, which have no
      // centred branch) the entry now spans its row like any
      // pin instead of collapsing to its centre point.
      const rows0 = (pin.rows && pin.rows.length) || 1;
      const h0 = pitch + (rows0 - 1) * lineH;
      epEntry = { index: entries.length,
        entry: { pin, n: 0, gap: { rows: 0, mm: 0 }, offsetUnits: pending,
          height: h0, centreFromEdge: travel + adv,
          start: travel + adv - h0 / 2, end: travel + adv + h0 / 2 } };
      items.push({ kind: "pin", side: homeSide, idx, n: 0,
        entry: epEntry.entry, centreFromEdge: epEntry.entry.centreFromEdge });
      pending = 0; prevPin = true;
      return;
    }
    const pin = byN.get(n) || { n, rows: [[]] };
    // The sequence position IS the pin's position (P7: the
    // historic per-pin gap carriers — pin.gap / gapSet /
    // gapList — are deleted as solver inputs; offsets are
    // sequence elements, edited as such). The entry carries
    // the package's built-in gap rows for the pin as its gap
    // datum (the turned-band trail reads it, as the old totals
    // did); the user's offsets live in the sequence itself.
    const total = { rows: pkg?.pkgOffsets?.[n] || 0, mm: 0 };
    const rows = (el && typeof el === "object" && el.rows) ||
      (pin.rows?.length || 1);
    const h = pitch + (rows - 1) * lineH;
    const centreFromEdge = travel + adv + (h - pitch) / 2;
    const entry = { pin, n, gap: total,
      offsetUnits: pending,
      height: h, centreFromEdge, sequence: true,
      start: centreFromEdge - h / 2, end: centreFromEdge + h / 2 };
    entries.push(entry);
    items.push({ kind: "pin", side: homeSide, idx, n, entry,
      centreFromEdge });
    adv += h - pitch;
    pending = 0; prevPin = true;
  });
  // The side's trailing term is the BLOCK SPACE after the last
  // pin: the pending offset is a centre distance (§1.4), so the
  // space past the last pin's block is the offset minus the
  // pin's trailing half height (never negative — a pin whose
  // centre sits closer than half its height to the side's end
  // ends the filled length at its own block end). filledLen is
  // the block-space length on the same terms. The turn reads
  // the trailing term as the reversed band's head gap.
  const lastE = entries.length ? entries[entries.length - 1] : null;
  const tailSpace = lastE
    ? Math.max(0, pending - lastE.height / 2) : pending;
  // No trailing gap datum remains (P7: state.gapEnd deleted):
  // the sequence's own trailing offset is GEOMETRY (accounted
  // in the entries and filledLen), never a gap, and turns read
  // the head entry's space datum from the mirrored geometry.
  return { entries, epEntry, items,
           filledLen: (lastE ? lastE.end : 0) + tailSpace,
           adv, trail: null, trailUnits: 0,
           sequence: true };
}
// Solve one side from the band itself: the historic per-pin
// accumulation, restated in centre terms so both paths emit
// the same entry shape. Pins advance by their heights alone
// (P7: no per-pin gap carriers remain); a package built-in
// gap still shows as the entry's gap datum for the trail
// reads, without moving the pin.
function solveBandSide(pkg, side, band, state, ctx) {
  const { pitch, unitK, heightOf } = ctx;
  const entries = [];
  let cursor = 0, adv = 0;
  for (const pin of band || []) {
    const gap = pin && !pin.__ep
      ? { rows: pkg?.pkgOffsets?.[pin.n] || 0, mm: 0 } : { rows: 0, mm: 0 };
    const h = pin?.__ep ? 0 : heightOf(pin);
    const centreFromEdge = cursor + h / 2;
    entries.push({ pin, n: pin?.n, gap, offsetUnits: 0, height: h,
      centreFromEdge, start: centreFromEdge - h / 2,
      end: centreFromEdge + h / 2 });
    cursor = centreFromEdge + h / 2;
    if (pin && !pin.__ep) adv += h - pitch;
  }
  return { entries, epEntry: null, filledLen: cursor,
           items: entries.map(e => ({ kind: "pin", side: SEQ_OF_SIDE[side],
             idx: null, n: e.n, entry: e, centreFromEdge: e.centreFromEdge })),
           adv, trail: null, trailUnits: 0, sequence: false };
}
export function solveSideSequences(pkg, bands, state) {
  if (!bands) return null;
  const chipH = Math.max(36, Math.min(80, state?.style?.chipH || 50));
  const pitch = pairPitchPt(chipH), lineH = lineHeightPt(chipH);
  const unitK = unitKFor(chipH, pitchMmOf(pkg));
  const dims = pkg?.img ? bodyDimsOf(pkg) : null;
  const isLR = s => s === "left" || s === "right";
  const heightOf = p => !p ? pitch
    : pitch + (((p.rows && p.rows.length) || 1) - 1) * lineH;
  const ctx = { pitch, lineH, unitK, heightOf };
  const raw = {};
  for (const side of SIDE_KEYS) {
    const band = bands[side] || [];
    const seq = sequenceMatches(pkg, side, band);
    raw[side] = seq ? solveSequenceSide(pkg, side, seq, band, state, ctx)
                    : solveBandSide(pkg, side, band, state, ctx);
  }
  // Pair body axes (P3c + D2): body measure for the axis x k,
  // plus the axis's multi-row delta — the taller side's delta
  // when the pair's sides differ (the body is one rect; the
  // delta is rows travel, never an offset total, so offset
  // edits cannot move the body or the opposite side). Image
  // parts anchor on their mm area exactly (the area IS the
  // body; its pins' label rows do not resize it). A measure-
  // less axis falls back to the pair's taller filled length —
  // the only place a pair quantity enters, and it sizes the
  // shared body only, never a side's own positions.
  // Layout round 3, point 9 (Custom only): a Custom side whose
  // sequence travels past the body must lay out on the pins'
  // extent, not the body measure. Both candidates are block-space
  // lengths from the side's starting edge — the measure term
  // (measure x k + the pair's multi-row delta, the settled
  // Keep-Ratio OFF quantity) and the pair's filled length
  // (filledLen accumulates the same adv travel in its entries) —
  // so the axis is their MAX, per pair. Gated to Custom parts:
  // catalogue bodies are datasheet truth and never move here.
  // Image packages are excluded: their area IS the body (above),
  // and their filledLen is label-row travel, not pin travel.
  const pairAxis = (a, b, measure) => {
    if (measure == null)
      return Math.max(raw[a].filledLen, raw[b].filledLen);
    const advPair = pkg?.img ? 0 : Math.max(raw[a].adv, raw[b].adv);
    const byMeasure = measure * unitK + advPair;
    if (state?.pkg !== "Custom" || pkg?.img) return byMeasure;
    const filledPair = Math.max(raw[a].filledLen, raw[b].filledLen);
    // The MAX is decided EXACTLY, in the mm domain, at this
    // comparison site only (the returned axis is the winning
    // candidate's own solver value, unchanged). Cross-multiply
    // by pitchMm > 0 (unitK = pitch / pitchMm):
    //   filledPair > byMeasure
    //   <=>  filledPair x pitchMm
    //        > measure x pitch + advPair x pitchMm.
    // Every mm quantity in the data is an authored decimal
    // with at most 6 decimal places (pitches 2.54 / 1.27,
    // measures like 50.8, offsets like 3.175), so scaling the
    // mm factors by 1e6 and rounding recovers the authored
    // integers EXACTLY — each product's float error is ~1e-6
    // of one scaled unit, five orders of magnitude below the
    // 0.5 recovery bound — and the comparison is then exact
    // integer arithmetic: no tolerance, no epsilon, anywhere.
    // On an exact tie the MEASURE wins: it is the datasheet
    // truth, the candidates are geometrically equal, and the
    // tie case (Raspberry Pi GPIO: 20 x 2.54 mm = 50.8 mm,
    // filledLen 1680 vs measure x k = 1679.9999999999998 in
    // floats) keeps its pre-point-9 value bit-for-bit —
    // 1680 x 2540000 = 50800000 x 84 = 4267200000 in scaled
    // integers, where the float products disagreed by 2e-13.
    const pitchMm = pitchMmOf(pkg);
    const lhs = Math.round(filledPair * pitchMm * 1e6);
    const rhs = Math.round(measure * 1e6) * pitch
      + Math.round(advPair * pitchMm * 1e6);
    return lhs > rhs ? filledPair : byMeasure;
  };
  const bodyDims = bodyDimsOf(pkg);
  const solved = { dims, unitK, pitch, lineH,
    bodyAxisLR: pairAxis("left", "right", bodyDims ? bodyDims[1] : null),
    bodyAxisTB: pairAxis("top", "bottom", bodyDims ? bodyDims[0] : null) };
  for (const side of SIDE_KEYS) {
    const bodyAxis = isLR(side) ? solved.bodyAxisLR : solved.bodyAxisTB;
    const r = raw[side];
    // P3f: the historic -8-unit LR frame inset for image parts
    // is REMOVED — an image side's solved centres anchor on the
    // body centre exactly like every other side's (the inset
    // was a stack-frame artefact, not sequence data).
    const entries = r.entries.map(e => ({ ...e,
      centre: e.centreFromEdge - bodyAxis / 2 }));
    const epEntry = r.epEntry ? { index: r.epEntry.index,
      entry: { ...r.epEntry.entry,
        centre: r.epEntry.entry.centreFromEdge - bodyAxis / 2 } } : null;
    const items = (r.items || []).map(it => it.kind === "pin"
      ? { ...it, entry: { ...it.entry,
          centre: it.entry.centreFromEdge - bodyAxis / 2 },
          centre: it.centreFromEdge - bodyAxis / 2 }
      : { ...it, centre: it.centreFromEdge - bodyAxis / 2 });
    solved[side] = { side, entries, epEntry, items,
      extent: r.filledLen, filledLen: r.filledLen, adv: r.adv,
      bodyAxis, trail: r.trail, trailUnits: r.trailUnits,
      axis: dims ? (isLR(side) ? dims[1] : dims[0]) * unitK : null,
      sequence: r.sequence };
  }
  return solved;
}
// Attach a solved result to band arrays (the consumer contract
// for chart bands built outside turnBands): each band gains
// .solvedEntries (in band order), .total (its body axis) and
// .trailUnits. The { rows, mm } trailing term (.trail) is a
// TURN product, attached only by turnSolvedBands.
export function attachSolvedBands(pkg, bands, state) {
  const solved = solveSideSequences(pkg, bands, state);
  if (!solved) return bands;
  for (const side of SIDE_KEYS) {
    const band = bands[side];
    if (!band) continue;
    band.solvedEntries = solved[side].entries;
    // Pin 0's item rides only when the band itself carries
    // pin 0 (seatChartEP may seat it afterwards and splices
    // its item in there); an unseated pin 0 is no band item.
    band.solvedItems = band.some(p => p && p.n === 0)
      ? solved[side].items
      : solved[side].items.filter(it => it.n !== 0);
    band.homeSide = SEQ_OF_SIDE[side];
    band.homeRev = false;
    band.seqGoverned = !!solved[side].sequence;
    band.unitK = solved.unitK;
    band.pitch = solved.pitch;
    if (band.length) {
      band.total = solved[side].bodyAxis;
      band.trailUnits = solved[side].trailUnits;
    }
  }
  return bands;
}
// Turn solved sequences by k quarter turns. Orientation is a
// TRANSFORM of the solved part frame, never a second solution
// (A2): the side map (rotateSideMap, derived from rotateSides)
// names each chart side's source and whether the turn runs it
// backward; a backward side's entries are MIRRORED in the
// side's frame (start' = frame - end, centre' = -centre) and
// its pins are the SAME objects in reverse order — no clones,
// no gap re-attachment (reverseOffsetSeq is deleted). A filled
// sequence reversed whole is the same sequence read from the
// other end; the reversed band's trailing term is the source
// side's leading space (its first entry's start). Every band
// carries its solved entries and its total (the body axis it
// lies on; image parts keep their filled extent forward and
// the mm frame backward — P3f removes the +8 LR inset terms).
// The solved contract covers quads too (A9: the old quad
// carve-out is deleted).
export function turnSolvedBands(pkg, solved, k, state, opts = {}) {
  if (!solved) return null;
  const t = ((k % 4) + 4) % 4;
  const map = t ? rotateSideMap(t) : null;
  const isLR = s => s === "left" || s === "right";
  const dims = solved.dims;
  const srcOf = side => t ? map[side].src : side;
  const revOf = side => t ? map[side].rev : false;
  // Pin 0 seating (P3d, §1.6; B28, 2026-12-26): a PLACED
  // pin 0 joins the band its own side lands on — ANY of the
  // four chart bands — at its sequence position, an ordinary
  // band member at its solved centre. (P3d seated only the
  // bottom landing; a pin 0 placed in a side that landed on
  // the left, right or top band fell to the renderer's
  // centred fallback and drew at the bottom instead — B28,
  // Mingjie's 74HC161-on-Custom report.) The show/hide
  // toggle stays display-only (epPinOf is null with it off):
  // unseated, no numbered entry moves.
  const canSeatEP = !!(opts.seatEP && epPinOf(pkg, state));
  const out = {};
  for (const side of SIDE_KEYS) {
    const src = srcOf(side), rev = revOf(side);
    const seq = solved[src];
    let entries = seq.entries, band = entries.map(e => e.pin);
    let total = dims ? seq.extent : seq.bodyAxis;
    // A non-reversed turned band keeps its source's trailing
    // term only when that term is user data (a band-derived
    // side's gapEnd); a sequence side's trailing offset is
    // geometry, carried in trailUnits, not a gap card.
    let trail = seq.sequence ? null : seq.trail;
    let trailUnits = seq.sequence ? 0 : seq.trailUnits;
    let trailSeq = false;
    let revFrame = null;
    if (rev) {
      const frame = dims ? seq.axis : seq.bodyAxis;
      revFrame = frame;
      total = dims ? frame : seq.bodyAxis;
      const srcE = entries;
      entries = [...srcE].reverse().map((e, j) => {
        const start = frame - e.end, end = frame - e.start;
        // The turned entry's leading gap, as BLOCK SPACE (the
        // space before its block in the turned frame): for a
        // band-derived source it is the following entry's gap
        // total (the last entry takes the source's trailing
        // term); for a sequence source it is the same space
        // read off the mirrored geometry, in mm.
        const prevEnd = j ? frame - srcE[srcE.length - j].start : 0;
        const offsetUnits = start - prevEnd;
        const follow = srcE[srcE.length - j] || null;
        return { ...e, start, end, centre: -e.centre, offsetUnits,
          gap: follow
            ? (seq.sequence
              ? { rows: 0, mm: offsetUnits / solved.unitK }
              : follow.gap)
            : (seq.trail || { rows: 0, mm: 0 }) };
      });
      band = [...band].reverse();
      // The turned band's trailing term is the SOURCE first
      // entry's GAP TOTAL (the old reverseOffsetSeq trail =
      // totals[0]) — a gap datum, not block space. A sequence
      // entry's gap is {0,0} (its leading offset is geometry,
      // inside the frame), so sequence bands trail 0 and the
      // stack extent ends at the last pin, exactly as the old
      // totals did. The head entry's own gap (above) already
      // carries the source's trailing term as its space.
      trailUnits = srcE.length
        ? (srcE[0].gap.rows || 0) * solved.pitch +
          (srcE[0].gap.mm || 0) * solved.unitK
        : 0;
      trail = srcE[0]?.gap || { rows: 0, mm: 0 };
    }
    if (canSeatEP && seq.epEntry) {
      const epE = rev ? (() => {
        const frame = total;
        const e = seq.epEntry.entry;
        return { ...e, start: frame - e.end, end: frame - e.start,
                 centre: -e.centre };
      })() : seq.epEntry.entry;
      const idx = rev ? entries.length - seq.epEntry.index
                      : seq.epEntry.index;
      entries = [...entries.slice(0, idx), epE, ...entries.slice(idx)];
      band = [...band.slice(0, idx), epE.pin, ...band.slice(idx)];
    }
    band.solvedEntries = entries;
    // B39: the band's ITEM list — offset elements as band items
    // alongside the pins, in band order, each carrying its home
    // (stored) side + stored sequence index from the solver.
    // The Pins editor's one construction consumes this list
    // verbatim; no second mapping re-derives it.
    {
      const entryByN = new Map(entries.map(e => [e.n, e]));
      let its = (seq.items || []).filter(it =>
        it.kind === "offset" || entryByN.has(it.n));
      if (rev) its = [...its].reverse();
      band.solvedItems = its.map(it => {
        if (it.kind === "pin")
          return { ...it, entry: entryByN.get(it.n), rev };
        return rev ? { ...it, start: revFrame - it.end,
          end: revFrame - it.start, centre: -it.centre, rev }
          : { ...it, rev };
      });
      band.homeSide = SEQ_OF_SIDE[src];
      band.homeRev = rev;
      band.seqGoverned = !!seq.sequence;
    }
    band.unitK = solved.unitK;
    band.pitch = solved.pitch;
    if (band.length) {
      band.total = total;
      band.trail = trail;
      band.trailUnits = trailUnits;
      if (trailSeq) band.trailSeq = true;
    }
    out[side] = band;
  }
  return out;
}
// ---- Stage 2 solvers (one-path refactor, 2026-12-25) ----
// The element geometry that used to be re-derived inside the
// drawing consumers now lives here, next to the sequence solver:
// block metrics, pin-line decomposition, pin-number sizing, badge
// anchors, body-detail size rules and the footprint box. The
// renderer calls these and only draws. Every formula is the
// historic one, moved verbatim — the length-based width/font
// estimates (label.length x factor) are part of the geometry
// contract and are NOT replaced by real text measurement.

// Block metrics: the one derivation of chip size, row height,
// pitch and badge radius from the style. The renderer keeps its
// module-level aliases (CHIP_W / CHIP_H / LINE_H / BADGE_R) as
// paint-time names for these values, assigned from this solver.
export function solveBlockMetrics(style) {
  const chipW = Math.max(60, Math.min(260, style?.chipW || 150));
  const chipH = Math.max(36, Math.min(80, style?.chipH || 50));
  return { chipW, chipH, lineH: lineHeightPt(chipH),
           pitch: chipW + 14, gap: 14,
           badgeR: Math.min(27, chipH / 2) };
}
// Lines for a pin = its rows, decomposed for drawing: badges at
// the beginning of a row, a comment only at the end, functions /
// spacers between, each function carrying its column. The lead
// row is empty of functions: the physical lead aligns with it.
// showBadges is the state's badge visibility (the chart drops the
// discs when off; the reserve below collapses with it).
export function solvePinLines(pin, view, showBadges = true) {
  return pin.rows.map(row => ({
    lead: !!row.lead,
    badges: showBadges === false ? [] : row.filter(b => b.badge || b.badgeSpacer),
    comment: row.find(b => b.comment)?.comment,
    fns: row.filter(b => !b.badge && !b.badgeSpacer && !b.comment)
            .map((b, col) => ({ ...b, col, _src: b }))
            .filter(b => b.spacer || view === "full" || b.kind !== "r"),
  }));
}
// The badge column reserve: the longest badge run anywhere.
// Show Badges off collapses it to 0 at this one definition, so
// the bands narrow by the reserve and every consumer reflows
// through the one value.
export function solveBadgeReserve(pins, showBadges = true) {
  if (showBadges === false) return 0;
  return Math.max(0, ...pins.filter(p => p.n !== 0).flatMap(p =>
    p.rows.map(row => row.filter(b => b.badge || b.badgeSpacer).length)));
}
// The badge / function anchor chain, solved once from the body
// edge: bandEndL (the stub's outer end), badge0 (first badge
// centre) and fn0 (first function block's left edge). Every
// re-basing of the body (ratio width, QFN width) re-solves
// through here — no consumer keeps its own copy of the formula.
export function solveBadgeAnchors({ pkgX, stubW, badgeReserve, badgeR, gap, bp, chipW }) {
  const bandEndL = pkgX - stubW;
  const badge0 = bandEndL - badgeR - gap; // badge-to-stub gap = every other gap
  const fn0 = badgeReserve
    ? badge0 - (badgeReserve - 1) * bp - badgeR - gap - chipW
    : bandEndL - gap - chipW;
  return { bandEndL, badge0, fn0 };
}
// The pin-number slot: ONE standard width (76) for every family
// — the lead stub's length on leaded edges, and the circle +
// leader slot on leadless edges (circle centre 38 from the body
// edge, visible leader 14). Hidden numbers reclaim the slot on
// EVERY family: it collapses to one gap (14).
export function solveNumberSlot(pinShown) {
  return { stubW: pinShown ? 76 : 14, circOff: 38, leader: 14 };
}
// Pin-number glyph size from the label length (1 / 2 / 3+ chars).
export function solveNumberFs(label, base) {
  const s = String(label);
  return s.length <= 1 ? base
    : s.length === 2 ? Math.round(base * .78) : Math.round(base * .55);
}
// Function-block font fit: the length-estimate shrink (factor
// .62), floored — the block itself is a fixed chipW x chipH.
// The length is the label's VISIBLE units (B42 §3.4): markup
// characters are not visible and subscript glyphs count 0.70, so
// a marked-up label fits exactly like its stripped form. For
// markup-free labels visibleUnits === length, bit-identically.
export function fitBlockFont(label, bfs, chipW) {
  let fs = bfs; const total = visibleUnits(label) * fs * .62;
  if (total > chipW - 14) fs = Math.floor(fs * (chipW - 14) / total);
  return fs;
}
// Comment-chip font fit: same estimate, capped at the base size.
// The Math.max guard keeps an empty label from dividing by zero.
export function fitCommentFont(label, bfs, chipW) {
  return Math.min(bfs, Math.floor((chipW - 14) / (Math.max(visibleUnits(label), 1) * .62)));
}
// Pin-1 dot: ONE size rule for every package and BOTH views
// (chart + footprint): diameter = 13.3% of the body's shorter
// side, clamped [0.5, 1.5] mm. The centre sits 2.4 radii in from
// the two edges of pin 1's corner (PIN1_DOT_INSET).
export const pin1DotDiaMm = shorterMm => Math.min(1.5, Math.max(0.5, 0.133 * shorterMm));
// DIP notch: ONE size rule for both views: radius = 10% of the
// body's across-pins width, clamped [0.45, 0.9] mm.
export const dipNotchRMm = bodyWidthMm => Math.min(0.9, Math.max(0.45, 0.10 * bodyWidthMm));
export const PIN1_DOT_INSET = 2.4; // dot-centre distance from each body edge, in dot radii
// Pin N's DEFINITION placement (PLCC-52 prototype, 2026-12-27): scan
// the package's ABCD sequences for pin n and report its side, its
// index among that side's pin elements, the side's pin count, and
// its solved centre in mm from the side's start (centre semantics,
// §1.4: travel accumulates offsets; a pin after a pin with no offset
// between them advances exactly one pitch). Null when no sequence
// places the pin. The pin-1 dot rule (render.js chart + the
// footprint below) reads pin 1 through this ONE helper: an END pin
// (index 0 or count-1) takes the historic corner dot; an INTERIOR
// pin takes a dot beside pin 1 itself, inset from its own side.
export function pinDefOf(pkg, n) {
  const sides = pkg?.sidesABCD;
  if (!sides) return null;
  const pitch = parseFloat(String(pkg.pitch).match(/[\d.]+/)?.[0] || 0);
  for (const k of ["A", "B", "C", "D"]) {
    const seq = sides[k];
    if (!Array.isArray(seq)) continue;
    let index = 0, count = 0, travel = 0, prevPin = false, centre = null;
    for (const el of seq) {
      if (el && typeof el === "object" && "offset" in el) {
        travel += el.offset; prevPin = false; continue;
      }
      const pn = typeof el === "number" ? el
        : el && typeof el === "object" && "pin" in el ? el.pin : undefined;
      if (pn === undefined) continue;
      if (prevPin) travel += pitch;
      if (pn === n) centre = travel;
      if (pn !== 0) { if (pn === n) index = count; count++; }
      prevPin = true;
    }
    if (centre !== null) return { side: k, index, count, centreMm: centre };
  }
  return null;
}
// Footprint dimension constants: the one text-clearance knob set
// for the true-proportion package drawing. A label's ink is
// dimTextW wide and ~0.71 x the font size tall (DIM_INK_H
// carries a small margin); two labels sharing a row keep
// DIM_LABEL_GAP of clear ink between them.
export const DIM_FS = 60.75, DIM_PAD = 8, DIM_ARROW = 30, DIM_TEXT = 36;
export const dimTextW = s => String(s).length * DIM_FS * 0.60;
export const DIM_INK_H = 46, DIM_LABEL_GAP = 12;
// The footprint box: the exact reserved box for the dimension
// drawing (per-side reserves from the dimensions actually drawn,
// label widths included, uniform pad), so preview and chart draw
// inside the same box and the drawn width always equals the
// reserved width. bx,by in footprintGroup are box-relative; S is
// px per mm. At an odd quarter turn (turns) the drawing
// TRANSPOSES — body W and L swap roles, dimension labels swap
// with them. The returned bd is the BODY rect footprintGroup
// itself draws, in box coordinates (a drawn tab side shrinks it
// by the tab strip), used by callers as the placement reference.
// ---- Footprint internals (Stage 3) ----
// footprintBox and footprintGroup used to carry two copies of
// the scale / lead-grid / tab-split arithmetic (the audit's
// DUP flags); both now consume the one solver set below.
// footprintScaleOf: the true-proportion scale — body parse,
// odd-turn transposition, px-per-mm S, body pixel size, lead
// length and the stub rule (PLCC true protrusion; 4-sided
// same-span pad stub 6; else leadLen floored at 14).
export function footprintScaleOf(pkg, turns = 0, S = null) {
  const _n = s => parseFloat(String(s).match(/[\d.]+/)?.[0] || 0);
  const rawW = _n(pkg.body),
        rawL = parseFloat(String(pkg.body).match(/[\d.]+/g)?.[1] || rawW);
  const bodyW = turns % 2 === 1 ? rawL : rawW,
        bodyL = turns % 2 === 1 ? rawW : rawL,
        span = _n(pkg.span) || bodyW,
        pitch = _n(pkg.pitch), leadW = _n(pkg.lead);
  if (S == null) S = 520 / Math.max(bodyL, 1);
  const bw = bodyL * S, bh = bodyW * S;
  const leadLen = Math.max(0, (span - bodyW) / 2) * S;
  const stub = pkg.type === "PLCC" ? leadLen
    : pkg.sides === 4 && span <= bodyW + 0.01 ? 6 : Math.max(leadLen, 14);
  const sameSpan = span <= bodyW + 0.01;
  return { pkg, rawW, rawL, bodyW, bodyL, span, pitch, leadW,
           S, bw, bh, leadLen, stub, sameSpan };
}
// The lead grid over the body: lead centres per side from the
// centred pitch grid over maxPos (the widest leadPos span).
// Coordinates are body-relative (body left = 0); consumers add
// their box origin. leadXp is the per-count grid the DIP
// shoulders ride on.
export function footprintLeadGrid(fp, topN, botN, posT, posB, per, originX = 0) {
  const { bw, pitch, S } = fp;
  const maxPos = Math.max(...(posT || [topN - 1]), ...(posB || [botN - 1]));
  // The origin folds into grid0 itself (not added per lead):
  // the historic sites built grid0 with bx already inside,
  // and float addition order is load-bearing at the last bit.
  const grid0 = originX + bw / 2 - maxPos * pitch * S / 2;
  const leadXt = k => grid0 + (posT ? posT[k] : k) * pitch * S;
  const leadXb = k => grid0 + (posB ? posB[k]
    : botN === 1 && topN > 1 ? .5 : k) * pitch * S;
  const pitchX0 = leadXb(0), pitchX1 = pitchX0 + pitch * S;
  const leadXp = k => originX + bw / 2 - ((per ?? topN) - 1) * pitch * S / 2 + k * pitch * S;
  return { maxPos, grid0, leadXt, leadXb, leadXp, pitchX0, pitchX1,
           lastX: leadXb(botN - 1) };
}
// Which footprint side carries the tab (a side whose single
// pin IS the tab: tabW + tabL in the data), and the SMD plate
// side (tabW + declared tabSide, no tabL). tabSideAny is the
// DIP-inclusive classification footprintBox's stub split
// reads; tabSide excludes DIP labels (a DIP's tabW/tabL data
// is not a drawn tab), which is the side footprintGroup draws
// and footprintBox's bd mirrors.
// DIP identity is DATA (P8/A19): the resolved package's type,
// never a name test. Every caller that needs the DIP exclusion
// or the DIP body shape reads this one predicate.
export const pkgIsDip = pkg => pkg?.type === "DIP";
export function footprintTabSides(fp, topN, botN, isDIP) {
  const { pkg, S } = fp;
  const tabSideAny = pkg.tabW && pkg.tabL && pkg.sides !== 4
    ? (topN === 1 ? "top" : botN === 1 ? "bottom" : null) : null;
  const tabSide = tabSideAny && !isDIP ? tabSideAny : null;
  const tabPx = tabSide ? pkg.tabL * S : 0;
  const tabSmdSide = !tabSide && pkg.tabSide && pkg.tabW && !pkg.tabL &&
      pkg.sides !== 4 && !isDIP
    ? (topN === 1 ? "top" : botN === 1 ? "bottom" : null) : null;
  return { tabSideAny, tabSide, tabPx, tabSmdSide };
}
// One-sided protrusion split: a side with no pins (or the tab
// side) gets no stub; the populated side carries the whole
// (span - body) protrusion, floored at 14. `tabSide` is the
// caller's classification for ITS split — ONE classification
// (P8/A20): both footprintBox and footprintGroup pass the
// DIP-excluded tabSide from footprintTabSides.
export function footprintTabSplit(fp, topN, botN, tabSide) {
  let stubT = fp.stub, stubB = fp.stub;
  const zeroT = topN === 0 || tabSide === "top",
        zeroB = botN === 0 || tabSide === "bottom";
  if (fp.pkg.sides !== 4 && zeroT !== zeroB) {
    const full = Math.max(0, fp.span - fp.bodyW) * fp.S;
    stubT = zeroT ? 0 : Math.max(full, 14);
    stubB = zeroB ? 0 : Math.max(full, 14);
  }
  return { stubT, stubB, zeroT, zeroB };
}
// Dimension-label placement solvers (moved verbatim from
// footprintGroup): sideLabelSlide slides a rotated side label
// along its own axis to clear the label rows it spills into;
// solveBottomRow separates the bottom-row labels in centre
// space inside the box clamps. Both work in estimated ink
// space (dimTextW x DIM_INK_H); when nothing collides they
// return dy 0 / null and the callers emit their historic
// placement byte-identically.
const FP_INK_HALF = DIM_INK_H / 2;
export function sideLabelSlide(cx, cy0, label, botBandTop, topBandBot, botInk, lenInk, boxTop, boxBot) {
  const half = dimTextW(label) / 2, colL = cx - FP_INK_HALF, colR = cx + FP_INK_HALF;
  const hitBot = botInk.some(([l, r]) => colR > l && colL < r);
  const hitTop = colR > lenInk[0] && colL < lenInk[1];
  const spillB = hitBot ? (cy0 + half) - (botBandTop - DIM_LABEL_GAP) : 0;
  const spillT = hitTop ? (topBandBot + DIM_LABEL_GAP) - (cy0 - half) : 0;
  let dy = 0;
  if (spillB > 0 && spillT > 0) dy = spillB <= spillT ? -spillB : spillT;
  else if (spillB > 0) dy = -spillB;
  else if (spillT > 0) dy = spillT;
  dy = Math.max(dy, boxTop + 2 - (cy0 - half));
  dy = Math.min(dy, boxBot - 2 - (cy0 + half));
  const obstacle = hitBot && (cy0 + dy + half) > botBandTop - DIM_LABEL_GAP
    ? [colL - DIM_LABEL_GAP, colR + DIM_LABEL_GAP] : null;
  return { dy, obstacle };
}
export function solveBottomRow(items, obstacles, lo, hi) {
  const ink = items.map(it => [it.c - it.w / 2, it.c + it.w / 2]);
  const clear = (a, b) => a[1] + DIM_LABEL_GAP <= b[0] || b[1] + DIM_LABEL_GAP <= a[0];
  let engaged = items.length === 2 && !clear(ink[0], ink[1]);
  for (let i = 0; i < items.length && !engaged; i++)
    for (const ob of obstacles)
      if (ob && !clear(ink[i], ob)) { engaged = true; break; }
  if (!engaged) return null;
  const cs = items.map(it => it.c);
  const separate = () => {
    if (items.length !== 2) return;
    const deficit = (cs[0] + items[0].w / 2 + DIM_LABEL_GAP) - (cs[1] - items[1].w / 2);
    if (deficit > 0) { cs[0] -= deficit / 2; cs[1] += deficit / 2; }
  };
  separate();
  for (let i = 0; i < items.length; i++) {
    for (const ob of obstacles) {
      if (!ob) continue;
      const l = cs[i] - items[i].w / 2, r = cs[i] + items[i].w / 2;
      if (r > ob[0] && l < ob[1])
        cs[i] = cs[i] <= (ob[0] + ob[1]) / 2 ? ob[0] - items[i].w / 2 : ob[1] + items[i].w / 2;
    }
    cs[i] = Math.min(Math.max(cs[i], lo + items[i].w / 2), hi - items[i].w / 2);
  }
  separate(); // an obstacle push or clamp may have re-closed the pair
  for (let i = 0; i < items.length; i++)
    cs[i] = Math.min(Math.max(cs[i], lo + items[i].w / 2), hi - items[i].w / 2);
  return cs;
}
// Header footprint cells: pitch cells over the body, post /
// slot centred, sized off the smaller of head/slot and the
// cell fractions.
export function footprintHeaderCells(fp, bx, by) {
  const h = fp.pkg.header;
  const cellX = fp.bw / h.positions, stripH = fp.bh / h.rows;
  const sz = Math.min((h.kind === "socket" ? h.slot : h.head) * fp.S,
    cellX * .8, stripH * .8);
  const cells = [];
  for (let r = 0; r < h.positions; r++) for (let c = 0; c < h.rows; c++)
    cells.push({ cx: bx + cellX * (r + .5), cy: by + stripH * (c + .5),
                 kind: h.kind });
  return { cellX, stripH, sz, cells };
}
// Header dimension placements: bottom-row candidates, the
// width side-label slide and the solved row (see the solvers
// above).
export function footprintHeaderDimsOf(fp, bx, by, stub, hc) {
  const { bw, bh, bodyW, bodyL, pitch } = fp;
  const h = fp.pkg.header;
  const dimY = by + bh + DIM_ARROW;
  const p0 = bx + hc.cellX / 2, lastCx = bx + hc.cellX * (h.positions - .5);
  const pitchLblH = pitch + " mm",
        headLblH = (h.kind === "socket" ? h.slot : h.head) + " mm";
  const wpH = dimTextW(pitchLblH), whH = dimTextW(headLblH);
  const pitchC0H = Math.max(p0 + hc.cellX / 2, DIM_PAD + wpH / 2);
  const headC0H = Math.min(lastCx, bx + bw + DIM_ARROW + DIM_TEXT + DIM_FS / 2 - dimTextW("0.64 mm") / 2);
  const sideNeedH = DIM_ARROW + DIM_TEXT + DIM_FS / 2;
  const wSlideH = sideLabelSlide(bx + bw + DIM_ARROW + DIM_TEXT, by + bh / 2, bodyW + " mm",
    dimY + DIM_TEXT - FP_INK_HALF, by - DIM_ARROW - DIM_TEXT + FP_INK_HALF,
    [[pitchC0H - wpH / 2, pitchC0H + wpH / 2], [headC0H - whH / 2, headC0H + whH / 2]],
    [bx + bw / 2 - dimTextW(bodyL + " mm") / 2, bx + bw / 2 + dimTextW(bodyL + " mm") / 2],
    by - (DIM_PAD + stub + sideNeedH), by + bh + (DIM_PAD + stub + sideNeedH));
  const solvedH = solveBottomRow([{ c: pitchC0H, w: wpH }, { c: headC0H, w: whH }],
    [wSlideH.obstacle], DIM_PAD, bx + bw + DIM_ARROW + DIM_TEXT + DIM_FS / 2);
  return { dimY, p0, lastCx, pitchLblH, headLblH, pitchC0H, headC0H,
           wSlideDy: wSlideH.dy, solvedH };
}
// DIP shoulder geometry (wide shoulder at the body, narrow
// leg beyond the bend).
export function footprintDipShoulder(fp, isDIP) {
  return { shoulderW: isDIP ? Math.min(fp.pitch * .72, 1.55) * fp.S : 0,
           shoulderLen: isDIP ? fp.stub * .55 : 0 };
}
// Through-hole tab geometry: the plate rect and the mounting
// hole (a true cutout in the drawing). Null unless a tab side
// is drawn and the package declares a hole.
export function footprintTabHole(fp, bx, by, tabSide, tabPx) {
  const { pkg, bw, bh, S } = fp;
  if (!tabSide || !pkg.tabHole) return null;
  const shape = solveTabShape(pkg);
  return { tx: bx + (bw - shape.wMm * S) / 2,
           ty: tabSide === "top" ? by : by + bh - tabPx,
           tw: shape.wMm * S, tabPx,
           r: shape.holeMm * S / 2, cx: bx + bw / 2,
           cy: tabSide === "top" ? by + (pkg.tabHoleQ || shape.lMm / 2) * S
                                 : by + bh - (pkg.tabHoleQ || shape.lMm / 2) * S };
}
// The footprint lead loop as rect descriptors, one group per
// grid index k in emission order: [SMD plate at k = 0] + top
// lead + bottom lead + [DIP shoulders]. The tab side's single
// pin IS the tab: no lead rect on that side; the SMD plate
// replaces the wide stub the loop used to emit (centred on
// the body edge, one stub long).
export function footprintLeadRects(fp, grid, bx, by, o) {
  const { pkg, bw, bh, S, leadW } = fp;
  const { topN, botN, tabSide, tabSmdSide, stubT, stubB,
          shoulderW, shoulderLen, isDIP, tabLead } = o;
  const groups = [];
  if (pkg.sides === 4) return groups;
  // F6 revision: every width below comes from the ONE pin /
  // tab shape (solvePinShape / solveTabShape) — the ordinary
  // lead's wMm (== fp.leadW), the tab-pin's wMm (== tabW at
  // its solved centre), the plate's wMm (== tabW). The values
  // are the ones this loop always used; the definition is
  // now shared with the chart.
  const leadShape = solvePinShape(pkg, null),
        tabShape = solveTabShape(pkg),
        tabLeadShape = tabLead ? solvePinShape(pkg, pkg.tabPin) : null;
  const smd = tabSmdSide ? { x: bx + (bw - tabShape.wMm * S) / 2,
    y: tabSmdSide === "top" ? by - stubT : by + bh,
    w: tabShape.wMm * S, h: tabSmdSide === "top" ? stubT : stubB } : null;
  for (let k = 0; k < Math.max(topN, botN); k++) {
    const tw = pkg.tabW && topN === 1 ? tabShape.wMm : leadShape.wMm;
    const rects = [];
    if (k === 0 && smd) rects.push(smd);
    // A pin-tab's lead is an ordinary lead of this loop. Its
    // centre is the tab pin's solved centre from its side
    // sequence (pinDefOf, passed in as tabLead.centreMm — the
    // accumulation of the offsets and pins prior to it in the
    // sequence, exactly as for any pin), its width is the
    // pin's shape width (solvePinShape), and its rect is the
    // loop's own centre expression — bx + centreMm x S - w/2,
    // the same value grid.leadXt(k) / grid.leadXb(k) compute
    // from slots for a grid lead, with the rect starting at
    // centre - width/2. No tab-only positioning anywhere: the
    // caller passes the solved centre, never a converted
    // coordinate. Without a solved tab lead the historic form
    // stands — the pitch grid, with tabW on a lone top lead.
    if (k < topN && tabSide !== "top" && tabSmdSide !== "top")
      rects.push(tabLead?.row === "top" && k === tabLead.k
        ? { x: bx + tabLead.centreMm * S - tabLeadShape.wMm * S / 2,
            y: by - stubT, w: tabLeadShape.wMm * S, h: stubT }
        : { x: grid.leadXt(k) - tw * S / 2, y: by - stubT,
            w: tw * S, h: stubT });
    if (k < botN && tabSide !== "bottom" && tabSmdSide !== "bottom")
      rects.push(tabLead?.row === "bottom" && k === tabLead.k
        ? { x: bx + tabLead.centreMm * S - tabLeadShape.wMm * S / 2,
            y: by + bh, w: tabLeadShape.wMm * S, h: stubB }
        : { x: grid.leadXb(k) - leadShape.wMm * S / 2, y: by + bh,
            w: leadShape.wMm * S, h: stubB });
    if (isDIP) {
      rects.push({ x: grid.leadXp(k) - shoulderW / 2, y: by - shoulderLen,
                   w: shoulderW, h: shoulderLen });
      rects.push({ x: grid.leadXp(k) - shoulderW / 2, y: by + bh,
                   w: shoulderW, h: shoulderLen });
    }
    groups.push(rects);
  }
  return groups;
}
// QFN/QFP pads on all four sides, as rect descriptors in
// emission order (top, bottom, left, right per index).
export function footprintPads(fp, bx, by, per) {
  const { pkg, bw, bh, S, pitch, leadW, stub } = fp;
  const side = Math.max(1, Math.round((pkg.pins || per * 2) / 4));
  const rects = [];
  for (let k = 0; k < side; k++) {
    const cx = bx + bw / 2 - (side - 1) * pitch * S / 2 + k * pitch * S;
    const cy = by + bh / 2 - (side - 1) * pitch * S / 2 + k * pitch * S;
    rects.push({ x: cx - leadW * S / 2, y: by - stub, w: leadW * S, h: stub });
    rects.push({ x: cx - leadW * S / 2, y: by + bh, w: leadW * S, h: stub });
    rects.push({ x: bx - stub, y: cy - leadW * S / 2, w: stub, h: leadW * S });
    rects.push({ x: bx + bw, y: cy - leadW * S / 2, w: stub, h: leadW * S });
  }
  return rects;
}
// The footprint body outline: DIP notch path geometry, the
// tab-shrunk body rect, or the plain body rect.
export function footprintBodyOf(fp, bx, by, tabSide, tabPx, isDIP) {
  const { bw, bh } = fp;
  if (isDIP)
    return { kind: "dip", nr: dipNotchRMm(fp.rawW) * fp.S, cy: by + bh / 2,
             rect: { x: bx, y: by, w: bw, h: bh } };
  if (tabSide)
    return { kind: "tab", rect: { x: bx, y: tabSide === "top" ? by + tabPx : by,
             w: bw, h: bh - tabPx } };
  return { kind: "rect", rect: { x: bx, y: by, w: bw, h: bh } };
}
// Pin-1 dimple placement in the footprint: the shared rule
// (pin1DotDiaMm), at pin 1's corner (footprint bottom-left),
// drawn as the shaded dimple — the same physical dot as the
// chart's. PLCC-52 prototype (2026-12-27): when pin 1 is INTERIOR
// to its definition side (pinDefOf), the dot sits beside pin 1
// instead — at pin 1's solved centre along that side, inset from
// the side's edge by the same PIN1_DOT_INSET radii. Footprint
// frame: side A runs along the bottom edge left -> right as
// written, C along the top right -> left as written (the
// footprint's top row is C, its bottom row is A — the lr /
// leadPos derivation), B up the right edge, D down the left.
// An end pin keeps the corner placement, byte-identical.
export function footprintPin1Dot(fp, bx, by) {
  const dr = pin1DotDiaMm(Math.min(fp.rawW, fp.rawL)) / 2 * fp.S,
        off = PIN1_DOT_INSET * dr;
  const def = pinDefOf(fp.pkg, 1);
  if (def && def.index > 0 && def.index < def.count - 1) {
    const c = def.centreMm * fp.S;
    if (def.side === "A") return { cx: bx + c, cy: by + fp.bh - off, r: dr };
    if (def.side === "C") return { cx: bx + fp.bw - c, cy: by + off, r: dr };
    if (def.side === "B") return { cx: bx + fp.bw - off, cy: by + fp.bh - c, r: dr };
    if (def.side === "D") return { cx: bx + off, cy: by + c, r: dr };
  }
  return { cx: bx + off, cy: by + fp.bh - off, r: dr };
}
// Package-name marking in the footprint: size off the body,
// centred on the DRAWN body rect (net of a tab strip), so a
// tab package's name sits on the black body's centre.
// F6: the size comes from the ONE silk fit
// (solveSilkFit, the unified margin) over the drawn body
// rect, and the direction from the PACKAGE's silkRot — the
// footprint renders the package attribute, never the part's
// style.silkRot override (that override is the pinout's,
// resolved by canonicalize). In the footprint frame the
// body length runs horizontal, so a silkRot along the
// length (90/270) reads horizontal (ang 0, the historic
// emission) and a silkRot across it (0/180) reads vertical:
// ang -90 (the footprint's own turn direction, cf.
// footprintPhoto) about the body centre, with the fit
// extents swapped. Every catalogue package carries
// silkRot 90, so the vertical branch is Custom-only today.
export function footprintMarking(fp, label, bx, by, tabSide, tabPx) {
  const { bw, bh } = fp;
  const bdY = tabSide === "top" ? by + tabPx : by,
        bdH = tabSide ? bh - tabPx : bh;
  const vertical = (fp.pkg.silkRot ?? 0) % 180 === 0;
  const fs = solveSilkFit([label],
    vertical ? bdH : bw, vertical ? bw : bdH, 84);
  return { fs, x: bx + bw / 2, y: bdY + bdH / 2 + fs * .36,
           cy: bdY + bdH / 2, ang: vertical ? -90 : 0 };
}
// Main-branch dimension placements: pitch / lead label
// candidate centres, the two side-label slides and the
// solved bottom row.
export function footprintDimsOf(fp, grid, bx, by, o) {
  const { pkg, bw, bh, S, pitch, leadW, span, bodyW, bodyL, stub, sameSpan } = fp;
  const { botN, stubT, stubB } = o;
  const pitchX0 = grid.pitchX0, pitchX1 = grid.pitchX1,
        lastX = grid.lastX;
  const dimY = by + bh + stubB + DIM_ARROW + 5;
  const sideLead = pkg.sides === 4 && !sameSpan ? stub : 0;
  const dimLineY = by + bh + stubB + DIM_ARROW;
  const pitchCx = botN > 1 ? (pitchX0 + pitchX1) / 2 : 0;
  const collide = botN > 1 && Math.abs(lastX - pitchCx) < 120;
  const pitchLabel = pitch.toFixed(2).replace(/0$/, "") + " mm";
  const labelLo = DIM_PAD,
        labelHi = bx + bw + sideLead + DIM_ARROW + DIM_TEXT + DIM_FS / 2;
  const leadLabel = leadW + " mm";
  const wpL = dimTextW(pitchLabel), wlL = dimTextW(leadLabel);
  const pitchC0 = botN > 1 ? (collide
    ? Math.max(pitchX1 - 6, labelLo + wpL) - wpL / 2
    : Math.max(pitchCx, labelLo + wpL / 2)) : null;
  const leadC0 = collide
    ? Math.min(lastX + leadW * S / 2 + 6, labelHi - wlL) + wlL / 2
    : Math.min(lastX, labelHi - wlL / 2);
  const sideNeedG = DIM_ARROW + DIM_TEXT + DIM_FS / 2;
  const botBandTop = dimLineY + DIM_TEXT - FP_INK_HALF;
  const topBandBot = by - stubT - DIM_ARROW - DIM_TEXT + FP_INK_HALF;
  const lenInk = [bx + bw / 2 - dimTextW(bodyL + " mm") / 2,
                  bx + bw / 2 + dimTextW(bodyL + " mm") / 2];
  const botInk = botN > 1 ? [[pitchC0 - wpL / 2, pitchC0 + wpL / 2],
                             [leadC0 - wlL / 2, leadC0 + wlL / 2]]
                          : [[leadC0 - wlL / 2, leadC0 + wlL / 2]];
  const boxTopG = by - stubT - DIM_PAD - sideNeedG,
        boxBotG = by + bh + stubB + DIM_PAD + sideNeedG;
  const wSlide = sideLabelSlide(bx + bw + sideLead + DIM_ARROW + DIM_TEXT,
    by + bh / 2, bodyW + " mm", botBandTop, topBandBot, botInk, lenInk,
    boxTopG, boxBotG);
  const sSlide = !sameSpan ? sideLabelSlide(bx - sideLead - DIM_ARROW - DIM_TEXT,
    (2 * by + bh + stubB - stubT) / 2, span + " mm", botBandTop, topBandBot,
    botInk, lenInk, boxTopG, boxBotG) : { dy: 0, obstacle: null };
  const solved = solveBottomRow(
    botN > 1 ? [{ c: pitchC0, w: wpL }, { c: leadC0, w: wlL }]
             : [{ c: leadC0, w: wlL }],
    [sSlide.obstacle, wSlide.obstacle], labelLo, labelHi);
  return { pitchX0, pitchX1, lastX, dimY, sideLead, dimLineY, pitchCx,
           collide, pitchLabel, leadLabel, labelLo, labelHi,
           wSlide, sSlide, solved };
}
export function footprintBox(pkg, label, turns = 0) {
  // The scale (body parse + odd-turn transposition included)
  // is footprintScaleOf's; the IMG branch below reads the
  // transposed dims from it like every other consumer.
  const _fpDims = footprintScaleOf(pkg, turns);
  const bodyW = _fpDims.bodyW, bodyL = _fpDims.bodyL;
  if (pkg.img) {
    // Image area drawing: the body rectangle only (no leads, no
    // lead dimensions), Length/Width in mm (real board dimensions).
    // Reserves cover the two dimension labels that ARE drawn
    // (length on top, width right).
    const S = 520 / Math.max(bodyL, 1), bw = bodyL * S, bh = bodyW * S;
    const sideNeed = DIM_ARROW + DIM_TEXT + DIM_FS / 2;
    const lenLabel = bodyL + " mm";
    const left0 = DIM_PAD + Math.max(0, dimTextW(lenLabel) / 2 - bw / 2);
    const right = DIM_PAD + sideNeed;
    // Reserve symmetry (skew round 2): the left reserve is
    // balanced up to the right — see the general branch below
    // for the full rationale. (left - right) / 2 == 0 here too.
    const left = Math.max(left0, right);
    const top = DIM_PAD + sideNeed, bottom = top;
    return { S, bw, bh, stub: 0, leadLen: 0, sameSpan: true,
             left, right, top, bottom,
             bd: { x: left, y: top, w: bw, h: bh },
             width: left + bw + right, height: top + bh + bottom };
  }
  // Scale, lead grid and tab split are the shared solvers
  // (footprintScaleOf / footprintLeadGrid / footprintTabSides /
  // footprintTabSplit above) — footprintGroup consumes the
  // same objects, so the box reserves and the drawing can no
  // longer diverge by copy-paste.
  const fp = footprintScaleOf(pkg, turns);
  const { span, pitch, leadW, S, bw, bh, leadLen, stub, sameSpan } = fp;
  const per = Math.max(1, Math.ceil((pkg.pins || 8) / (pkg.sides === 4 ? 4 : 2)));
  const topN = pkg.lr ? pkg.lr[1] : per, botN = pkg.lr ? pkg.lr[0] : per;
  const posB = pkg.leadPos?.[0], posT = pkg.leadPos?.[1];
  const { leadXb, pitchX0, pitchX1, lastX } =
    footprintLeadGrid(fp, topN, botN, posT, posB, per);
  const collide = botN > 1 && Math.abs(lastX - (pitchX0 + pitchX1) / 2) < 120;
  const pitchLabel = pitch.toFixed(2).replace(/0$/, "") + " mm";
  const leadLabel = leadW + " mm", lenLabel = bodyL + " mm";
  // horizontal extents of every label/arrow, relative to body left (bx)
  let lo = Math.min(0, bw / 2 - dimTextW(lenLabel) / 2, leadXb(0) - leadW * S / 2);
  let hi = Math.max(bw, bw / 2 + dimTextW(lenLabel) / 2, lastX + leadW * S / 2);
  if (botN > 1) {
    const pl = collide ? pitchX1 - 6 - dimTextW(pitchLabel)
                       : (pitchX0 + pitchX1) / 2 - dimTextW(pitchLabel) / 2;
    const pr = collide ? pitchX1 - 6
                       : (pitchX0 + pitchX1) / 2 + dimTextW(pitchLabel) / 2;
    lo = Math.min(lo, pl, pitch * S < 34 ? pitchX0 - DIM_ARROW : pitchX0);
    hi = Math.max(hi, pr, pitch * S < 34 ? pitchX1 + DIM_ARROW : pitchX1);
  }
  const ll = collide ? lastX + leadW * S / 2 + 6 : lastX - dimTextW(leadLabel) / 2;
  const lr2 = collide ? ll + dimTextW(leadLabel) : lastX + dimTextW(leadLabel) / 2;
  lo = Math.min(lo, ll, leadW * S < 34 ? lastX - leadW * S / 2 - DIM_ARROW : lastX);
  hi = Math.max(hi, lr2, leadW * S < 34 ? lastX + leadW * S / 2 + DIM_ARROW : lastX);
  const sideNeed = DIM_ARROW + DIM_TEXT + DIM_FS / 2; // arrow line + text centre + half text
  // Left reserve is only what is actually drawn left of the body:
  // span dimension text (span > body), or the left pads of a 4-sided
  // package. A 2-sided no-lead package (DFN/WSON) draws nothing there,
  // so its left reserve is just the pad — no stub, no text reserve.
  // 4-sided leaded (QFP): side leads occupy stub on left/right too,
  // so side dimension lines/text sit outside the lead tips exactly
  // like top/bottom (square box for square packages). QFN sameSpan
  // keeps its 6-unit pad stub reserve.
  const sideLead = pkg.sides === 4 && !sameSpan ? stub : 0;
  const leftBase = sameSpan ? (pkg.sides === 4 ? stub : 0) : sideNeed + sideLead;
  // pitch/lead labels are clamped inward in footprintGroup, so they never
  // widen the box beyond the base reserves
  lo = Math.max(lo, -leftBase);
  hi = Math.min(hi, bw + sideNeed);
  const left0 = DIM_PAD + Math.max(leftBase, -lo);
  const right0 = DIM_PAD + Math.max(sideNeed + sideLead, hi - bw);
  // Reserve symmetry (skew round 2, 2026-12-27): the two
  // horizontal reserves are balanced to their max, so the box
  // centres the body on X by construction:
  //   (bd.x + bd.w / 2) - width / 2 == (left - right) / 2 == 0
  // identically, for every package. The asymmetry this replaces
  // (the right reserve always carries sideNeed; the left
  // carries it only when a span dimension is drawn there, and
  // collapses to the pad or the pad stub for same-span
  // packages) put the body (right - left) / 2 left of the box
  // centre — 48.1875 box units for image boards and headers,
  // 45.1875 for QFN/DFN quads. The panel preview framed around
  // it (the round-1 padL/padR expansion, which now computes
  // 0), but the chart footer cannot: its placement translates
  // the whole group (footBodyDx centres the body in the footer
  // area), so a within-box offset is placement-invariant there
  // and the photo sat that far left of the footprint box the
  // measurements overlay frames. Balancing grows only the
  // short side's reserve to the long side's full extent, so
  // every dimension line and label that fit inside the box
  // still fits; the vertical reserves are untouched (their
  // asymmetry is real one-sided geometry — stubT/stubB — not
  // label policy).
  const left = Math.max(left0, right0), right = left;
  // One-sided protrusion + tab side (generic, data-driven; mirrored
  // in footprintGroup — one geometry source): a side with no pins
  // gets no lead row, and a side whose single pin is a tab (tabW +
  // tabL in the data — a TO-220's thermal tab, package drawing,
  // not a numbered pin) draws the tab inside the body extent, not
  // a stub.
  // Either way that side's stub is 0 and the populated side carries
  // the whole protrusion (span − body), so the drawn incl.-leads
  // extent is the true one-sided total (a TO-220's tab-to-tip).
  // SOT-223's tab carries no tabL: its wide-stub path is untouched.
  // Two-sided and 4-sided packages keep stubT === stubB === stub.
  const tabSideFB = footprintTabSides(fp, topN, botN, pkgIsDip(pkg)).tabSide;
  const { stubT, stubB } = footprintTabSplit(fp, topN, botN, tabSideFB);
  const top = DIM_PAD + stubT + sideNeed, bottom = DIM_PAD + stubB + sideNeed;
  // The BODY rect footprintGroup itself draws, in box
  // coordinates — the full body rect, except a drawn tab side
  // (footprintGroup's tabSide test — the same DIP-excluded
  // classification, P8/A20)
  // where the black rect is the body minus the tab strip. Callers
  // use it as the footprint's placement reference (body centre).
  const tabDrawn = tabSideFB;
  const tabPxB = tabDrawn ? pkg.tabL * S : 0;
  const bd = { x: left, y: top + (tabDrawn === "top" ? tabPxB : 0), w: bw,
               h: bh - tabPxB };
  return { S, bw, bh, stub, stubT, stubB, leadLen, sameSpan, left, right, top, bottom,
           bd, width: left + bw + right, height: top + bh + bottom };
}
// Perimeter pad map (Stage 3; Function 7 P3 A10): pin -> the
// edge it sits on (of the ROTATED physical assignment) and its
// position t along that edge's drawing walk (left: top->
// bottom, bottom: left->right, right: bottom->top, top:
// right->left). ONE t rule for every package and mode, read
// from the SOLVED centres: t is the pin centre's fraction of
// its edge's body axis, flipped on the edges whose walk runs
// against the band order. (The old dual rule — a Keep-Ratio
// mm-centred fraction vs a bare index fraction, selected by
// useRatio, with a zeroTrail solver pass — is deleted.)
export function solvePadMap(pkg, numbered, state, orient) {
  if (pkg.sides !== 4) return null;
  const P = orient.k
    ? turnBands(pkg, physicalBands(pkg, numbered), orient.k, state)
    : physicalBands(pkg, numbered);
  const solved = orient.k ? null : solveSideSequences(pkg, P, state);
  const padMap = new Map();
  for (const edge of ["left", "bottom", "right", "top"]) {
    const list = P[edge];
    const entries = list.solvedEntries || solved?.[edge]?.entries || [];
    const total = list.total ?? solved?.[edge]?.bodyAxis ?? 0;
    list.forEach((p, i) => {
      const e = entries[i];
      const frac = e && total > 0
        ? (e.centre + total / 2) / total : (i + .5) / list.length;
      padMap.set(p.n, { edge, t: edge === "left" || edge === "bottom"
        ? frac : 1 - frac });
    });
  }
  return padMap;
}
export function padPointIn(padMap, pin, V) {
  const e = padMap.get(pin.n);
  if (!e) return null;
  const ei = { left: 0, bottom: 1, right: 2, top: 3 }[e.edge];
  const a = V[ei], b = V[(ei + 1) % 4];
  return [a[0] + (b[0] - a[0]) * e.t, a[1] + (b[1] - a[1]) * e.t];
}
// The PIN-TAB's placement: there is no tab-specific solve
// and no tab-specific coordinate conversion. The tab IS a
// numbered pin (tab {w, pin} — SOT-223's pin 4); its seat is
// its definition placement, read through pinDefOf like every
// other pin's — the centre the side sequence's accumulation
// gives it (the offsets and pins prior to it in the
// sequence), in mm from the side's start. The chart's band
// solve seats the pin from the same travel
// (solveSequenceSide); the footprint's lead loop draws the
// tab's rect from the same centre with its ordinary centre
// expression (footprintLeadRects). An offset edit therefore
// moves both surfaces by the same amount, by construction.
// (The two earlier tab-only forms — a duplicate sequence
// walk, solveTabPin, and a per-side coordinate converter,
// footprintTabLead, whose side-C form seated an off-centre
// tab from the wrong end — are deleted; see REVISION.md §8.)
// The PIN SHAPE (F6 revision, Mingjie 2026-12-27): ONE
// definition of a pin's drawn shape, consumed by both
// surfaces. A pin's shape is a plain sharp-cornered rect
// whose width along its side is the pin's OWN width in mm —
// leadW for an ordinary lead, tabW for the tab-pin — and
// both renderers project that width with their own mm scale
// (the chart's unitK, the footprint's S), so the same pin
// has the same proportions on both charts: on SOT-223 the
// tab is 3.0 / 0.7 = 4.29x the lead width everywhere.
// Before this, the two surfaces held two different ideas of
// a pin: the footprint's lead loop drew true widths (leadW,
// with tabW substituted for the pin-tab), while the chart's
// drawPin drew every pin as a fixed 76 x 40 stub — the pin's
// width never entered it, so the 3.0 mm tab came out 40
// units thick along its side (1.10 mm at SOT-223's unitK),
// squashed to the same sliver as a 0.7 mm lead, while the
// chart's own PLATE tab (solveTabPlate) already drew true
// tabW x tabL. The rect's outward LENGTH stays each
// surface's own lead-length convention (the chart's number
// slot, the footprint's span-derived stub with its floors) —
// exactly as it already differed for ordinary leads; what
// unifies here is the shape's width, centre and identity.
// Returns { pin, tab, wMm } or null without a package.
export function solvePinShape(pkg, pin) {
  if (!pkg) return null;
  const leadW = parseFloat(String(pkg.lead ?? "").match(/[\d.]+/)?.[0] || 0);
  const tab = pin != null && pkg.tabPin != null && pin === pkg.tabPin;
  return { pin, tab, wMm: tab && pkg.tabW ? pkg.tabW : leadW };
}
// The TAB shape (F6 revision): the plate tab's ONE geometry
// definition — width, length, hole, hole position offset,
// plastic variant, declared side, and the pin number when
// the tab IS a pin — read by both surfaces' plate
// constructions (the chart's solveTabPlate, the footprint's
// footprintTabHole and body strip), which previously each
// re-read the raw pkg.tab* fields. The holeQ default (half
// the plate length) stays at the consumers: their historic
// expressions differ in form (nullish vs ||) and agree on
// every catalogue value; the builder carries the raw field.
export function solveTabShape(pkg) {
  if (!pkg?.tabW) return null;
  return { wMm: pkg.tabW, lMm: pkg.tabL ?? null,
           holeMm: pkg.tabHole ?? null, holeQMm: pkg.tabHoleQ ?? null,
           plastic: !!pkg.tabPlastic, side: pkg.tabSide ?? null,
           pin: pkg.tabPin ?? null };
}
// The package TAB as a special element (Stage 3):
// classification + reach + plate
// geometry, solved in model.js; the renderer keeps only the
// two emission forms (direct path vs rotated group) and the
// fill selection. A package declares its tab's physical edge
// in pkg.tabSide next to the tab geometry (tabW / tabL /
// tabHole / tabHoleQ); the edge turns with the orientation
// (rotateSideKeys — the same cycle rotateSides applies to
// the pin bands), so the plate turns with the part. Two
// constructions, told apart by the data: a through-hole tab
// (tabL + tabHole: the body gives up a tabL strip and the
// plate fills it, hole a true cutout) and an SMD tab (tabW
// only: a plate one stub long on the tab edge). SOT-223
// declares tabW but no tabSide: its numbered wide-stub pin
// is a different, industry-numbered model and is untouched.
export function solveTabElement(pkg, orientK) {
  const edge = pkg.tabSide && pkg.sides !== 4
    ? [...rotateSideKeys(new Set([pkg.tabSide]), orientK)][0] : null;
  // A tabL plate draws with or without a hole: TO-251 /
  // TO-262 carry a short hole-less lug (tabW + tabL, no
  // tabHole) — the plate and the body shrink are the tabL
  // construction; only the cutout is the hole's.
  const plate = !!(edge && pkg.tabW && pkg.tabL);
  return { edge, plate, hole: !!(plate && pkg.tabHole),
           smd: !!(edge && pkg.tabW && !pkg.tabL) };
}
// How far the tab DRAWING reaches past the body edge on its
// side: a through-hole plate fills the strip the body gave
// up (tabL at the chart's mm scale — the silhouette edge is
// the unshrunk body edge); an SMD plate stands one stub (76,
// the shown stubW) proud of the body.
export const tabReachOf = (tab, pkg, unitK) =>
  tab.plate ? pkg.tabL * unitK : tab.smd ? 76 : 0;
// Chart tab-plate geometry against the solved body rect
// { x, w, top, bot }: through-hole plate rect + hole centre,
// or the SMD plate rect. LR form is chart-absolute; the TB
// form is the band-frame geometry (the caller wraps it in
// translate(pkgX, edgeY) rotate(-90)).
export function solveTabPlate(pkg, tab, body, unitK) {
  const shape = solveTabShape(pkg);
  if (tab.plate) {
    const w = shape.lMm * unitK, h = shape.wMm * unitK,
          r = shape.holeMm ? shape.holeMm * unitK / 2 : 0,
          q = (pkg.tabHoleQ != null ? pkg.tabHoleQ : shape.lMm / 2) * unitK;
    if (tab.edge === "left" || tab.edge === "right") {
      const plateX = tab.edge === "left" ? body.x - w : body.x + body.w;
      return { kind: "lr", w, h, r, plateX,
               holeCx: tab.edge === "left" ? plateX + q : plateX + w - q,
               cy: (body.top + body.bot) / 2 };
    }
    return { kind: "tb", w, h, r,
             edgeY: tab.edge === "top" ? body.top : body.bot,
             x0: tab.edge === "top" ? 0 : -w,
             holeX: (tab.edge === "top" ? 1 : -1) * (w - q),
             y0: body.w / 2 - h / 2, cy: body.w / 2 };
  }
  if (tab.smd) {
    const t = shape.wMm * unitK, L = 76;
    if (tab.edge === "left" || tab.edge === "right")
      return { kind: "smd-lr", t, L,
               x: tab.edge === "left" ? body.x - L : body.x + body.w,
               cy: (body.top + body.bot) / 2 };
    return { kind: "smd-tb", t, L, cx: body.x + body.w / 2,
             y: tab.edge === "top" ? body.top - L : body.bot };
  }
  return null;
}


// The side map a turn applies: for each chart side, which source
// side it carries and whether the turn reversed it. Derived by
// simulating rotateSides on tagged sides, never restated.
function rotateSideMap(k) {
  let map = { top: { src: "top", rev: false },
              right: { src: "right", rev: false },
              bottom: { src: "bottom", rev: false },
              left: { src: "left", rev: false } };
  for (let i = 0; i < (((k % 4) + 4) % 4); i++)
    map = { top: { src: map.left.src, rev: !map.left.rev },
            right: map.top,
            bottom: { src: map.right.src, rev: !map.right.rev },
            left: map.bottom };
  return map;
}
// rotateSides with the solved-band turn: solve the physical
// bands ONCE in the part frame, then transform the solved
// result (A2). opts are accepted for signature compatibility
// with retired call sites; seatEP forwards to turnSolvedBands.
export function turnBands(pkg, bands, k, state, opts = {}) {
  const t = ((k % 4) + 4) % 4;
  if (!t || !bands) return bands;
  return turnSolvedBands(pkg, solveSideSequences(pkg, bands, state),
                         k, state, opts);
}
// The two-band assignment (chart left/right lists) for the state:
// chartSides as always, EXCEPT a quad part in the diamond family
// at k > 0, whose bands are the rotated physical edges fanned
// into the two bands by the ONE diamond construction (rotation
// fix D2): left = reversed(top) ++ left, right = right ++
// reversed(bottom), over P = rotateSides(physical, k). The left
// band runs from the diamond's top vertex down its upper-left
// edge — the turned layout's top edge read END FIRST — then down
// the left edge; the old construction read that segment forward
// (top ++ left), which reversed one segment of the left band at
// every non-classic diamond step (measured: 66 inversions on the
// STM32's left band). At k = 0 the formula reproduces the
// quadSides sequences exactly (reversed physical top ++ physical
// left), so the k = 0 path still routes through chartSides; the
// rotated path recomputes from the physical assignment.
// Reverse one band SEGMENT (the diamond two-band path
// concatenates a reversed top/bottom edge into the L/R bands):
// a coordinate transform of the segment's SOLVED entries — each
// entry mirrors within the segment's own frame (its solved
// total), the pins are the same objects in reverse order, and
// the segment's leading space comes back as its trailing term.
// Segment entries carry band-frame centres (start + height/2):
// the two-band consumers read starts, never centres. No clones,
// no gap re-attachment (A2; reverseOffsetSeq/gapClone are deleted).
export function reverseBandSegment(pkg, band, trailIn, unitK) {
  if (!band.length) return { list: band, trail: undefined, trailUnits: 0 };
  const entries = band.solvedEntries &&
    band.solvedEntries.length === band.length ? band.solvedEntries : null;
  const k = unitK || band.unitK || 1;
  // The segment's trailing term is its first entry's GAP TOTAL
  // (the old reverseOffsetSeq trail = totals[0]): a gap datum, not
  // the entry's block space — a sequence entry's gap is {0,0}
  // (its leading space is geometry, inside the segment frame),
  // so a sequence segment trails 0 exactly as the old totals
  // did. trailUnits is that total in chart units.
  const leadOffset = entries && entries.length
    ? entries[0].gap : { rows: 0, mm: 0 };
  const leadOffsetUnits = (leadOffset.rows || 0) * (band.pitch || 0) +
    (leadOffset.mm || 0) * k;
  const frame = band.total !== undefined ? band.total
    : entries && entries.length ? entries[entries.length - 1].end : 0;
  const list = revList(band);
  if (entries) {
    list.solvedEntries = revList(entries).map(e => {
      const start = frame - e.end, end = frame - e.start;
      return { ...e, start, end, centre: start + (end - start) / 2 };
    });
    if (band.solvedItems) {
      const eByN = new Map(list.solvedEntries.map(e => [e.n, e]));
      // Mirror each item within the segment frame; offset
      // centres recompute from their mirrored start/end.
      list.solvedItems = [...band.solvedItems].reverse().map(it =>
        it.kind === "pin" ? { ...it, entry: eByN.get(it.n), rev: !it.rev }
          : { ...it, start: frame - it.end, end: frame - it.start,
              centre: (frame - it.end) + ((frame - it.start) - (frame - it.end)) / 2,
              rev: !it.rev });
      list.homeRev = !band.homeRev;
    }
    list.total = frame;
    list.unitK = band.unitK;
    list.pitch = band.pitch;
  }
  return { list, trail: leadOffset, trailUnits: leadOffsetUnits };
}
// Concatenate two solved bands (the diamond two-band fan-in):
// the second segment's entries shift by the first segment's
// total, so the joined band's entries stay in one band frame.
function concatSolvedBands(a, b) {
  const list = [...a, ...b];
  const ea = a.solvedEntries, eb = b.solvedEntries;
  if (ea && eb && ea.length === a.length && eb.length === b.length &&
      ea.length) {
    const off = a.total !== undefined ? a.total : ea[ea.length - 1].end;
    list.solvedEntries = [...ea, ...eb.map(e => ({ ...e,
      start: e.start + off, end: e.end + off,
      centre: e.centre !== undefined ? e.centre + off : e.centre }))];
    if (a.solvedItems && b.solvedItems) {
      const eByN = new Map(list.solvedEntries.map(e => [e.n, e]));
      list.solvedItems = [...a.solvedItems,
        ...b.solvedItems.map(it => it.kind === "pin"
          ? { ...it, entry: eByN.get(it.n) }
          : { ...it, start: it.start + off, end: it.end + off,
              centre: it.centre !== undefined ? it.centre + off : it.centre })];
    }
    list.total = off + (b.total !== undefined ? b.total
      : eb.length ? eb[eb.length - 1].end : 0);
    list.unitK = a.unitK || b.unitK;
  }
  return list;
}
export function twoBandSides(pkg, numbered, state) {
  const o = orientOf(pkg, state);
  if (o.family === "diamond" && o.k) {
    const P = turnBands(pkg, physicalBands(pkg, numbered), o.k, state);
    let left = P.left, right = P.right;
    if (P.top.length) {
      const seg = reverseBandSegment(pkg, P.top, P.top.trail, P.top.unitK);
      left = concatSolvedBands(seg.list, P.left);
      if (P.left.trail !== undefined) {
        left.trail = P.left.trail;
        left.trailUnits = P.left.trailUnits;
      }
    }
    if (P.bottom.length) {
      const seg = reverseBandSegment(pkg, P.bottom, P.bottom.trail,
                                     P.bottom.unitK);
      right = concatSolvedBands(P.right, seg.list);
      right.trail = seg.trail;
      right.trailUnits = seg.trailUnits;
    }
    return { left, right };
  }
  return chartSides(pkg, numbered);
}
// Seat a PLACED pin 0 into a chart-frame band at k = 0 when a
// stored four-band assignment landed its side's pins there:
// pin 0's solved entry comes from the physical solve, seated
// at its sequence index with the solver's own start/end (the
// solver gives pin 0 full pitch steps; B36, 2026-12-27 — the
// earlier junction-of-neighbours derivation displaced a head
// or tail pin 0 by half a pitch), spanned by its own entry height
// so every band path draws the same block solveBandLayout's
// old centred branch drew for the bottom band. No-op when
// pin 0 is hidden or already seated. (P3d seated only the
// bottom band and only side A; B28, 2026-12-26, tries every
// chart band for every physical side carrying an epEntry. A
// side carrying ONLY pin 0 — USB Type-B's SHELL side — has
// no numbered anchor to match a fanned band against and is
// deliberately not seated here: its band is its own side,
// which turnSolvedBands seats at turned poses.)
function seatChartEP(pkg, bands, state, physical) {
  if (!bands || !epPinOf(pkg, state)) return;
  const solved = solveSideSequences(pkg, physical, state);
  if (!solved) return;
  for (const s of SIDE_KEYS) {
    const epE = solved[s]?.epEntry;
    if (!epE) continue;
    const seqPins = solved[s].entries.map(e => e.n);
    if (!seqPins.length) continue;
    for (const c of SIDE_KEYS) {
      const band = bands[c];
      if (!band?.length) continue;
      if (band.some(p => p && p.n === 0)) continue;
      const bandPins = band.filter(Boolean).map(p => p.n);
      if (bandPins.length !== seqPins.length ||
          bandPins.some((n, i) => n !== seqPins[i])) continue;
      const entries = band.solvedEntries;
      let at = band.length;
      if (entries && epE.index != null) at = Math.min(epE.index, at);
      band.splice(at, 0, epE.entry.pin);
      if (entries) {
        // B36 (2026-12-27): splice the solver's own epEntry —
        // its start/end already ARE centre ∓ h/2 in this band's
        // frame (solveSequenceSide gives pin 0 full pitch steps,
        // exactly like a numbered pin). The old code derived the
        // position from the neighbours' junction and used it as
        // the centre: correct only for an interior pin 0, where
        // the junction of two pitch-spaced neighbours IS the
        // centre. At a band head/tail the junction is pin 0's
        // block EDGE, displacing it by h/2 = pitch/2 toward its
        // single neighbour (measured 0.50 pitch at both ends).
        // Only centre is re-anchored to this band's total, the
        // same conversion attachSolvedBands applies to entries.
        entries.splice(at, 0, { ...epE.entry,
          centre: (epE.entry.start + epE.entry.end) / 2
            - (band.total || 0) / 2 });
        if (band.solvedItems) {
          const seq0 = definitionSequence(pkg, s);
          const sidx = seq0 ? seq0.findIndex(el =>
            el === 0 || (el && typeof el === "object" && el.pin === 0)) : -1;
          if (sidx >= 0)
            band.solvedItems.splice(Math.min(sidx, band.solvedItems.length), 0,
              { kind: "pin", side: { left: "A", bottom: "B", right: "C", top: "D" }[s],
                idx: sidx, n: 0, entry: entries[at], rev: false });
        }
      }
    }
  }
}
// Effective chart bands for a state: the bands are the fanout
// of the physical assignment (pkgCustom.sidePins4 / sides for
// Custom parts, the package definition otherwise — Function 7
// P7 deleted the state.sideOrder4 chart-frame override). Sides
// live in the part's own frame and rotation maps them to chart
// sides, so at 0° a DIP's two sides legitimately sit on the
// chart's top/bottom bands — what a two-side style can never
// have is a THIRD side.
// under the state's side selection. Returns
// { top, left, right, bottom } or null when the caller should use
// the two-band path. The two-band path is left only when nothing
// four-side is in play: selection { left, right } at the default
// orientation of a non-quad part. A quad part in the SQUARE family
// and any part at k > 0 always resolve here (their pins may sit
// on any chart edge); a quad in the DIAMOND family never does
// (its sides are forced to { left, right } — twoBandSides above).
// Parts with no stored selection and no four-side assignment of
// their own (normal ICs, two-side Custom parts) fan out under
// "every chart edge" — at k = 0 their top/bottom are physically
// empty, so that is exactly the { left, right } world; at k > 0
// the rotated pins stay on their rotated edges instead of being
// dragged back. Once the user stores a selection (the Sides row
// exists for every package now), the selection rules.
export function chartBands(pkg, numbered, state) {
  const o = orientOf(pkg, state);
  if (o.family === "diamond") return null;
  let physical = physicalBands(pkg, numbered);
  // The part-frame assignment, kept unturned for the fanout
  // below (the 1-row header branch names chart edges).
  const physicalPart = physical;
  if (o.k) physical = turnBands(pkg, physical, o.k, state);
  // Pin 0 is an ordinary element of side A's sequence (Q5
  // amendment): the solver solves it in place and exposes it as
  // its side's epEntry; finishTurn seats it into the band its
  // side lands on — any chart band (B28, 2026-12-26; P3d
  // seated only the bottom landing) — when the display toggle
  // shows it. Unseated (a fanout the sequence no longer
  // governs), it draws by the renderer's centred fallback.
  // The toggle stays display-only: with it off, no band carries
  // pin 0 and no numbered pin moves.
  const finishTurn = bands => {
    if (!bands) return bands;
    if (o.k) return turnBands(pkg, bands, o.k, state,
                              { seatEP: true });
    const solved = attachSolvedBands(pkg, bands, state);
    seatChartEP(pkg, solved, state, physicalPart);
    return solved;
  };
  // 1-row header: exactly one side, living in the part frame —
  // the stored Left/Right pick chose the physical edge (flip1 in
  // headerColumns, baked by pkgOf), and the rotation above has
  // already mapped that edge to its chart side. The fanout under
  // that side is the identity on the assignment, at every step.
  // (Before headers took orientation this read the stored pick
  // directly — the same side at k = 0, where every legacy state
  // lives; a stored pick naming a side the part does not have,
  // e.g. ["top"] from a hand-written file, now resolves to the
  // physical side instead of fanning the row onto it.)
  if (pkg.header?.rows === 1) {
    const side = SIDE_KEYS.find(k => physical[k].length) || "right";
    return fanoutBands(physical, new Set([side]));
  }
  const sel = selSidesOf(state, pkg);
  const stored = Array.isArray(state?.sides) && state.sides.length > 0;
  const capable = pkg.sides === 4 || !!pkg.sidePins4;
  // Disabled side (2026-12-24, Mingjie): on an image
  // part, a side the selection leaves out keeps its pins as
  // ASSIGNMENT ONLY — the chart draws no band for them and they
  // do NOT fan out to a selected side (fanoutBands' claimant
  // walk is bypassed). The Pins editor shows the side greyed
  // with its pins still draggable (editor/pins.js). This path
  // also fires at the classic pose, where the fanout world
  // otherwise collapses to the two-band path and the deselected
  // side's pins vanish from the editor's groups entirely.
  if (pkg.img) {
    const selP = partSelOf(state, pkg, numbered);
    const dropped = SIDE_KEYS.filter(k =>
      physicalPart[k].length && !selP.has(k));
    if (dropped.length) {
      const kept = { top: [], left: [], right: [], bottom: [] };
      for (const k of SIDE_KEYS)
        if (selP.has(k)) kept[k] = physicalPart[k];
      return finishTurn(kept);
    }
  }
  // The fanout runs in the PART frame, under the part-frame
  // effective selection (partSelOf — selSidesOf's union rule in
  // its own frame), and the finished bands are turned by k:
  // one rotation, applied once, to the result. Running the
  // fanout on the turned assignment instead put a fanned block
  // at the head of its band in the turned pose where the
  // classic chart turned carries it to the band's tail (the
  // block rule reads band order, and a quarter turn reverses
  // some bands' reading direction) — the same class of
  // incoherence as the unturned selection, one level down.
  const fanSel = stored || capable ? partSelOf(state, pkg, numbered)
    : new Set(SIDE_KEYS);
  const forced = o.family === "square" || o.k > 0;
  if (!forced && isLRSelection(sel)) return null;
  return finishTurn(fanoutBands(physicalPart, fanSel));
}
// (P7: gapMM / effGap and the per-pin gap carriers they read —
// pin.gap / gapSet / gapList, state.gapEnd — are DELETED. Gaps
// are sequence offset elements: the package's built-in rows are
// derived from the definition (pkgOffsets in data.js) and a user's
// offsets are elements of a Custom part's pkgCustom.sides,
// edited as sequence elements in the Pins editor.)
// Numeric pitch (mm) of an effective package object: pkgOf always
// exposes pitch as a "N.NN mm" string (catalogue data, custom dims
// and header pitch alike). Falls back to 2.54 when unparseable.
// Right-side editor order (2026-12-23, Item A; RETIRED as a state
// field by the 2026-12-24 side-order bundle): the Pins editor's
// RIGHT group could list pins in Natural order (pin numbers
// ascending top-to-bottom) or Reverse order (descending), with a
// package-derived default — Natural for normal packages, Reverse
// for Image packages and for Header packages with odd/even
// numbering. The per-side direction model (state.sideDir) replaced
// it: every side reads ascending by default, flipped sides are
// stored per side. These helpers remain ONLY as migration
// vocabulary — format.js/codec.js use the package default to
// migrate legacy rightOrder picks and legacy links (see
// legacyDefaultOrder in format.js). Nothing in the editor or the
// renderer reads them any more.
export const RIGHT_ORDERS = ["natural", "reverse"];
export function defaultRightOrder(pkg) {
  if (pkg?.img) return "reverse";
  if (pkg?.header && pkg.header.numbering !== "sequential") return "reverse";
  return "natural";
}
export function effectiveRightOrder(pkg, stored) {
  return RIGHT_ORDERS.includes(stored) ? stored : defaultRightOrder(pkg);
}
export const pitchMmOf = pkg => {
  const v = parseFloat(String(pkg?.pitch ?? "").match(/[\d.]+/)?.[0]);
  return v > 0 ? v : 2.54;
};
// Row-pitch scale (duplication-audit #4): the ONE definition of the
// gap scale every layer shares. A pin-pair row is lineHeightPt tall
// (block height + 14, floored at 68 so rows never overlap tall
// blocks); the pair pitch adds 16. unitKFor converts gap millimetres
// to chart points at a part's pitch: pair pitch (pt) / pitch (mm).
// The renderer (render.js LINE_H + unitK), the load-time legacy
// pt -> mm conversion (format.js) and the editor's gap clamp
// (app.js unitKOf) all call these — never restate the arithmetic.
export const lineHeightPt = chipH => Math.max(68, chipH + 14);
export const pairPitchPt = chipH => lineHeightPt(chipH) + 16;
export const unitKFor = (chipH, pitchMm) => pairPitchPt(chipH) / pitchMm;
