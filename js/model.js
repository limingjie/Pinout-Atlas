// Side/gap model: the unified side resolution (chartSides,
// chartBands, physicalBands), orientation, gaps and pitch math.
// Moved out of data.js (repo-structure Phase 2); data.js keeps
// the catalogue, sets, colours and package helpers.
import { activePins, epPinOf } from "./data.js";

// ---- Unified side model (2026-12-22 gap bundle) ----
// Every 2-sided package resolves to the same shape: each side is a
// list of pins in chart order (top -> bottom). There is no per-package
// slot/null behaviour any more: an offset pin (SOT-23-3 pin 3 in the
// middle row, SOT-223 tab, ...) is expressed as a built-in gap
// (pkgGap = whole rows before that pin, in package data) and user gaps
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
  const N = pkg.pins, side = Math.round(N / 4);
  const seq = (a, b) => Array.from({ length: Math.abs(b - a) + 1 },
    (_, i) => byN(a + Math.sign(b - a) * i)).filter(Boolean);
  return { left: [...seq(3 * side + 1, N), ...seq(1, side)],
           right: [...seq(3 * side, 2 * side + 1), ...seq(2 * side, side + 1)] };
}
// "Take pins by number, each at most once" — the ONE
// implementation (duplication audit #6; the pattern used to be
// written out in chartSides' three branches, in physicalBands
// and in chartBands' sideOrder4 branch, each with its own
// byN + seen + take). Resolve lists of pin numbers against
// `numbered`, in list order: the first list that claims a pin
// wins, so corrupt data naming a pin on two sides still places
// it exactly once. Returns the resolved lists plus the claim
// set (chartSides' override branch reads its size for the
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
export function chartSides(pkg, numbered, sideOrder) {
  // User side-order override (state.sideOrder, created by dragging
  // rows in the Pins editor). For package-defined sides
  // (sidePins / header columns) and for perimeter packages it is
  // the only place a drag order can live. For default-split parts
  // the order normally IS the state.pins order, but a CROSS-SIDE
  // drag can make the split unequal (|Left| != ceil(N/2)), which
  // the flat pins order cannot represent — its re-split would
  // silently move the boundary pin to the other side (Item B,
  // 2026-12-23). So a COMPLETE override (every numbered pin
  // listed exactly once) wins on every package, quad included;
  // an incomplete one falls through to the package default below.
  // A pin is placed at most once: the first side that claims it
  // wins, so corrupt data renders once, never duplicated across
  // both sides.
  if (sideOrder) {
    const { taken, seen } = takeByNumber(numbered,
      [sideOrder[0], sideOrder[1]]);
    if (seen.size === numbered.length)
      return { left: taken[0], right: taken[1] };
  }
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
  const cap = {};
  for (const k of SIDE_KEYS)
    cap[k] = !pair.includes(k) ? "off" : has(k) ? "locked" : "free";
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
// below for states built or edited in memory.
export function orientOf(pkg, state) {
  const raw = Number.isInteger(state?.orient) ? state.orient : null;
  if (pkg?.sides === 4) {
    const s = raw == null ? 0 : ((raw % 8) + 8) % 8;
    const diamond = s % 2 === 1;
    const o = { steps: s, deg: s * 45, quad: true,
      family: diamond ? "diamond" : "square",
      k: diamond ? (((s - 1) % 8 + 8) % 8) / 2 : (s / 2 + 3) % 4 };
    if (o.family === "diamond") {
      const d = bodyDimsOf(pkg);
      if (d && d[0] !== d[1]) {
        const step = s - 1;
        return { steps: step, deg: step * 45, quad: true, family: "square",
          k: (step / 2 + 3) % 4 };
      }
    }
    return o;
  }
  const s = raw == null ? 1 : ((raw % 4) + 4) % 4;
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
// The class-default step (stored as the field's absence).
export function orientDefault(pkg) {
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
// ---- Gap-sequence rotation (pkgGap fix, 2026-12-25) ----
// A gap is a property of the SPACE BETWEEN two pins on a physical
// side, not of a pin: each side, read in its fixed canonical
// direction (top/bottom left -> right, left/right top -> bottom),
// is a sequence [leading space] pin, space, pin, ... pin
// [trailing space], derived from the package dimensions — physical
// truth that never changes when the part turns. Rotation only
// MAPS that sequence onto the chart side it lands on; when the
// mapping runs the sequence backward, the sequence reverses AS A
// WHOLE, spaces included. Before this fix rotateSides reversed
// the pin order but left every pin's gap attached to the pin, so
// at steps 2/3 (k = 1/2) the space that sat between a pair landed
// at the head of the band and the pair's spacing collapsed by one
// pitch (measured: 84 units instead of 168 on SOT-23-3).
//
// turnBands is rotateSides + that sequence transform, the ONE
// place band gaps are re-attached: every band consumer (the L/R
// stacks, layoutBand, flatStackLen, the quad pad map) accumulates
// the gaps the pins carry, so transforming the pins at the turn
// fixes all of them at once, built-in pkgGap and user gaps
// (pin.gap / gapSet / gapList all feed the same gapMM total)
// alike. A reversed side's pins are CLONES carrying the
// transformed total as gapSet (the existing per-pin total
// override); the clones are rebuilt on every call and never
// stored — the editor keeps editing the physical pins (pins.js
// resolves gap cards back to the state pin by number). The
// reversed band's trailing space (the physical side's leading
// gap, which has no pin to ride on) is attached to the band
// array as .trail for the two consumers that read a trailing
// term (the L/R stacks' body bottom, flatTrailOf); non-reversed
// bands are returned untouched — same pin objects, no .trail —
// so every unreversed render path stays byte-identical.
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
// Reverse ONE band's gap sequence: items keep their order (the
// caller reverses the pin list); each item takes the gap that
// FOLLOWED it in the source sequence, the first item takes
// trailIn (+ slackMm of field alignment, folded into mm), and
// the source's leading gap comes back as the new trailing term.
// Gaps move as { rows, mm } totals (gapMM) — no unit conversion
// except the slack, a pt quantity the caller converts at the
// render's own gap scale. Returns { gaps, trail } where gaps[i]
// is the transformed total for band[i] (band in REVERSED order).
function reverseGapSeq(pkg, band, trailIn, slackMm) {
  const n = band.length;
  const totals = band.map(p => p && !p.__ep ? gapMM(pkg, p) : { rows: 0, mm: 0 });
  const gaps = new Array(n);
  for (let j = 0; j < n; j++) {
    const m = n - 1 - j; // source index of the item at band position j
    gaps[j] = j === 0
      ? { rows: trailIn.rows || 0, mm: (trailIn.mm || 0) + slackMm }
      : totals[m + 1];
  }
  return { gaps, totals, trail: n ? totals[0] : { rows: 0, mm: 0 } };
}
// Clone a band pin with its transformed gap total when (and only
// when) the total actually changes — an untouched total keeps the
// original pin object, so symmetric bands pass through with their
// identity intact.
function gapClone(pin, total, cur) {
  if (!pin) return pin;
  if (cur.rows === total.rows && cur.mm === total.mm &&
      !(pin.gapList && pin.gapList.length)) return pin;
  return { ...pin, gapSet: { rows: total.rows || 0, mm: total.mm || 0 },
           gapList: undefined };
}
// rotateSides with the gap-sequence transform. bands is the
// pre-turn assignment { top, left, right, bottom }; state supplies
// gapEnd (the physical L/R trailing gaps) and the block height
// the slack is measured at. opts.zeroTrail (the quad pad map):
// every edge is centred on its own body edge there, so no
// gapEnd and no field slack enter — a pure sequence reversal.
export function turnBands(pkg, bands, k, state, opts = {}) {
  const t = ((k % 4) + 4) % 4;
  if (!t || !bands) return bands;
  const map = rotateSideMap(t);
  if (!Object.values(map).some(m => m.rev)) return bands;
  const chipH = Math.max(36, Math.min(80, state?.style?.chipH || 50));
  const pitch = pairPitchPt(chipH), lineH = lineHeightPt(chipH);
  const gapK = gapKFor(chipH, pitchMmOf(pkg));
  // The turned Pin 0 (chartBands' __ep member) is an overlay,
  // not a slot: it is transparent to the sequence math (no gap,
  // no height), or its 84 of height would shift the reversed
  // band's slack by a full pitch (WROOM step 0: -84 of the -76
  // measured, the rest being the source-frame term below).
  const heightOf = p => !p ? pitch : p.__ep ? 0
    : pitch + (((p.rows && p.rows.length) || 1) - 1) * lineH;
  const trailOf = side => opts.zeroTrail ? null
    : side === "left" ? state?.gapEnd?.[0]
    : side === "right" ? state?.gapEnd?.[1] : null;
  const extentOf = side => {
    let e = 0;
    for (const p of bands[side] || []) {
      const g = p && !p.__ep ? gapMM(pkg, p) : { rows: 0, mm: 0 };
      e += g.rows * pitch + g.mm * gapK + heightOf(p);
    }
    const tr = trailOf(side);
    return e + (tr ? tr.rows * pitch + tr.mm * gapK : 0);
  };
  const fieldOf = side => Math.max(
    extentOf(side === "left" || side === "right" ? "left" : "top"),
    extentOf(side === "left" || side === "right" ? "right" : "bottom"));
  // ---- Phase 0 prototype (turning/placement fix, 2026-12-25) ----
  // Body-frame mirroring for IMAGE parts. A flat part's body is
  // derived from the stack field, so the field mirror above is
  // already body-true there (the two 8-unit insets cancel: body
  // interval [8, 8 + field - 16] in stack coords). An image part's
  // body is the fixed mm AREA, which the field knows nothing
  // about: a reversed band inherited (field - area) as a uniform
  // placement error (Uno -89.4, DevKit -113.5, WROOM bottom side
  // -177.3), plus an origin term per consumer — the L/R stacks
  // accumulate from the stack origin, 8 above the area's top
  // edge, so their mirror interval in stack coords is
  // [8, 8 + area] (constant area + 16); the T/B bands accumulate
  // from the body edge itself, where the classic row interval
  // sits at [A - 8, ...] (constant area + 8). The slack below is
  // therefore computed against (area + 16) for a band landing on
  // a chart L/R side and (area + 8) for one landing on a chart
  // T/B side, the area axis being the SOURCE side's own edge
  // length (L for left/right sources, W for top/bottom).
  const dims = pkg?.img && !opts.zeroTrail ? bodyDimsOf(pkg) : null;
  const areaOf = src => dims
    ? (src === "left" || src === "right" ? dims[1] : dims[0]) * gapK
    : null;
  // Phase 0 scope guard: the solved-total contract is evaluated
  // only for the indicted families (flat parts and image parts).
  // Drawn four-side packages (QFN/QFP/USB-style customs) keep the
  // base layoutBand length behaviour in this prototype; their
  // T/B centring convention is a separate follow-up question.
  const solvedScope = !(pkg?.sides === 4 && !pkg?.img);
  const out = {};
  for (const side of SIDE_KEYS) {
    const { src, rev } = map[side];
    const band = bands[src] || [];
    if (!rev || !band.length) {
      // Solved band total for the T/B placement consumer: the
      // band's full sequence span in its frame (flat: the pair
      // field, alignment slack included; image: its own extent).
      // Unturned assignments (k = 0) never reach here, so classic
      // renders are untouched; consumers read .total only for
      // bands this function produced.
      if (band.length && !opts.zeroTrail && solvedScope &&
          (dims || src === "left" || src === "right")) {
        // (flat parts: only L/R-sourced bands — a band that
        // arrives on a T/B side from an L/R source carries the
        // L/R sequence semantics the T/B centring must respect;
        // quad T/B-sourced bands keep their accumulated length,
        // their own convention, untouched.)
        const total = dims ? extentOf(src) : fieldOf(src);
        if (total) { const copy = [...band]; copy.total = total; out[side] = copy; continue; }
      }
      out[side] = band; continue;
    }
    const trailIn = trailOf(src) || { rows: 0, mm: 0 };
    const area = areaOf(src);
    // The mirror constant depends on BOTH frames: a source
    // side's sequence sits at body offset +8 in its classic
    // accumulation when the source is an L/R side (stack origin
    // 8 above the body edge) and at +0 when it is a T/B side
    // (band origin at the body edge); the target adds the same
    // +8 when it is an L/R side, +0 when T/B. C = src + target:
    // 16 (L/R->L/R), 8 (mixed), 0 (T/B->T/B).
    const lr = s => s === "left" || s === "right";
    const frame = area != null
      ? area + (lr(src) ? 8 : 0) + (lr(side) ? 8 : 0)
      : fieldOf(src);
    const slackMm = opts.zeroTrail ? 0
      : (frame - extentOf(src)) / gapK;
    const { gaps, totals, trail } = reverseGapSeq(pkg, band, trailIn, slackMm);
    const list = revList(band).map((p, j) =>
      gapClone(p, gaps[j], totals[band.length - 1 - j]));
    list.trail = trail;
    if (solvedScope) list.total = frame;
    out[side] = list;
  }
  return out;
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
// left), so the k = 0 path still routes through chartSides,
// which is also where a complete sideOrder override is honoured.
// sideOrder is an orientation-relative override (the editor
// clears it when the orientation changes), so the rotated path
// recomputes from the physical assignment.
// Reverse one band SEGMENT's gap sequence (the diamond two-band
// path concatenates a reversed top/bottom edge into the L/R
// bands): the segment mirrors within its own run — its trailing
// term (trailIn, the band's own .trail when turnBands attached
// one) becomes the reversed segment's leading gap, and its
// leading gap comes back as the segment's new trailing term.
export function reverseBandSegment(pkg, band, trailIn) {
  if (!band.length) return { list: band, trail: undefined };
  const { gaps, totals, trail } = reverseGapSeq(pkg, band,
    trailIn || { rows: 0, mm: 0 }, 0);
  const list = revList(band).map((p, j) =>
    gapClone(p, gaps[j], totals[band.length - 1 - j]));
  return { list, trail };
}
export function twoBandSides(pkg, numbered, state) {
  const o = orientOf(pkg, state);
  if (o.family === "diamond" && o.k) {
    const P = turnBands(pkg, physicalBands(pkg, numbered), o.k, state);
    let left = P.left, right = P.right;
    if (P.top.length) {
      const seg = reverseBandSegment(pkg, P.top, P.top.trail);
      left = [...seg.list, ...P.left];
      if (P.left.trail !== undefined) left.trail = P.left.trail;
    }
    if (P.bottom.length) {
      const seg = reverseBandSegment(pkg, P.bottom, P.bottom.trail);
      right = [...P.right, ...seg.list];
      right.trail = seg.trail;
    }
    return { left, right };
  }
  return chartSides(pkg, numbered, state?.sideOrder);
}
// Effective chart bands for a state: a stored state.sideOrder4
// (the Pins editor's four-band assignment — drags, pin adds and
// removals write it) names chart edges directly, and a numbered
// pin it does not list is UNPLACED (the same rule the physical
// sidePins4 assignment applies). It is honoured wherever the
// band path is in play (see the guard at its use below): sides
// live in the part's own frame and rotation maps them to chart
// sides, so at 0° a DIP's two sides legitimately sit on the
// chart's top/bottom bands — what a two-side style can never
// have is a THIRD side.
// Otherwise the bands are the fanout of the physical assignment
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
  if (!pkg.sidePins4 && !pkg.sidePins && !(pkg.sides === 4)) {
    // Two-band-sourced packages (header columns, default split):
    // a complete state.sideOrder (a two-band drag) repartitions
    // their left/right lists, and the fanout below runs over the
    // user's partition — the pre-unification fallback, kept.
    const cs = chartSides(pkg, numbered, state?.sideOrder);
    physical = { top: [], left: cs.left.filter(Boolean),
                 right: cs.right.filter(Boolean), bottom: [] };
  }
  // The part-frame assignment, kept unturned for the fanout
  // below (the chart-frame copy drives the sideOrder4 guard
  // and the 1-row header branch, which name chart edges).
  const physicalPart = physical;
  if (o.k) physical = turnBands(pkg, physical, o.k, state);
  // Bottom-band rule (Mingjie 2026-12-24): "The EP pad is always
  // placed on bottom, if the IC has bottom pins, place it on the
  // left of the left most one on bottom, the same vertical style.
  // For IC without bottom pin, keep the current style." Pin 0 is
  // a member of the bottom band: when that band carries pins it
  // is prepended as the band's first entry and drawn exactly
  // like its neighbours; when the band is empty nothing changes
  // here and render.js's fallback drawings (QFN centre row,
  // centred band below the chart) run as before.
  const withEP = bands => {
    const ep = epPinOf(pkg, state);
    if (ep && bands.bottom.length && !bands.bottom.some(p => p.n === 0))
      return { ...bands, bottom: [ep, ...bands.bottom] };
    return bands;
  };
  // Phase 0 prototype (turning/placement fix): Pin 0 is a member
  // of its PHYSICAL bottom side — seat it there, flagged __ep,
  // BEFORE the turn, so it turns with its side like any pin
  // (the sequence transform carries it; consumers draw it as the
  // no-slot overlay at whichever end of the turned band it lands
  // on). Before this, withEP seated it on the CHART's bottom band
  // after the turn, so at turned poses it stayed glued to the
  // chart's bottom while its side went elsewhere (WROOM: off by
  // (-1322, +166) at step 0, and at step 3 the chart bottom was
  // the empty physical top, withEP never fired, and Pin 0 fell
  // into the fallback row, losing its badge disc: 96 -> 95
  // circles). Used on the physical-frame return paths only; the
  // sideOrder4 path above names chart edges directly and keeps
  // withEP. A part whose physical bottom band is empty gets no
  // seat here and keeps the renderer's fallback row, as before.
  const withEPPhysical = bands => {
    const ep = epPinOf(pkg, state);
    if (ep && bands.bottom.length && !bands.bottom.some(p => p.n === 0))
      return { ...bands, bottom: [{ ...ep, __ep: true }, ...bands.bottom] };
    return bands;
  };
  // Phase 0 scope guard (matching turnBands' solvedScope):
  // drawn four-side packages keep the base chart-frame EP
  // seating (withEP after the turn) in this prototype; the
  // physical-side seating is evaluated for flat + image parts.
  const physicalEP = !(pkg.sides === 4 && !pkg.img);
  const seatPhysicalEP = bands => physicalEP ? withEPPhysical(bands) : bands;
  const finishTurn = bands =>
    physicalEP ? turnBands(pkg, seatPhysicalEP(bands), o.k, state)
               : withEP(turnBands(pkg, bands, o.k, state));
  // The four-band override is honoured wherever the band path
  // is genuinely in play: quad and image parts always; any part
  // turned from its default pose (k !== 0 — the rotated editor
  // groups ARE the band path there, for a DIP at 0° its two
  // sides sit on the chart's top/bottom); and any part whose
  // stored selection is not the plain { left, right }. At the
  // default two-band pose of a two-side style it is ignored —
  // a DIP has no third side for it to name.
  if (state?.sideOrder4 && (pkg.sides === 4 || pkg.img || o.k !== 0 ||
      !isLRSelection(selSidesOf(state, pkg)))) {
    const { taken } = takeByNumber(numbered,
      [state.sideOrder4.top, state.sideOrder4.left,
       state.sideOrder4.right, state.sideOrder4.bottom]);
    const bands = { top: taken[0], left: taken[1],
      right: taken[2], bottom: taken[3] };
    // Disabled side on an image part (2026-12-24, Mingjie): a
    // DESELECTED side's stored assignment is kept as data but
    // never drawn — its pins are omitted, not fanned out.
    if (pkg.img) {
      const selP = partSelOf(state, pkg, numbered);
      for (const k of SIDE_KEYS) if (!selP.has(k)) bands[k] = [];
    }
    return withEP(bands);
  }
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
// Effective gap before a pin: package built-in rows + user gap.
// Effective gap before a pin: the editor shows ONE total per pin.
// pin.gapSet is a per-pin TOTAL override (replaces built-in + user
// gap for that pin, including 0/0 = built-in suppressed); without
// it, the total is the package built-in gap (pkgGap) plus the
// user's pin.gap. pin.gapList entries are INDEPENDENT extra gap
// rows before the same pin (created only by duplicating a gap
// card, 2026-12-23): each is its own editable card in the editor,
// and the chart simply sums the whole sequence — rendering is
// unchanged from when the same total lived in one entry.
//
// The gap fine offset is stored in MILLIMETRES (2026-12-23 unit
// conversion; page/layout values stay pt, font sizes stay pt).
// gapMM is the total in stored units {rows, mm} — what the editor
// shows and edits. effGap converts to chart pt for the renderer:
// pt = mm x k, with k = pair pitch (pt) / pitch (mm) — the same
// scale the Image area uses (imgK in render.js), so a gap offset
// means the same physical distance at any block height. Legacy
// files/links carrying {rows, pt} are converted to mm on load in
// canonicalizeState (format.js), at the file's own scale.
export const gapMM = (pkg, pin) => {
  const base = pin.gapSet
    ? { rows: pin.gapSet.rows || 0, mm: pin.gapSet.mm || 0 }
    : { rows: (pkg?.pkgGap?.[pin.n] || 0) + (pin.gap?.rows || 0),
        mm: pin.gap?.mm || 0 };
  for (const g of pin.gapList || [])
    { base.rows += g.rows || 0; base.mm += g.mm || 0; }
  return base;
};
export const effGap = (pkg, pin, k = 1) => {
  const g = gapMM(pkg, pin);
  return { rows: g.rows, pt: g.mm * k };
};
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
// blocks); the pair pitch adds 16. gapKFor converts gap millimetres
// to chart points at a part's pitch: pair pitch (pt) / pitch (mm).
// The renderer (render.js LINE_H + gapK), the load-time legacy
// pt -> mm conversion (format.js) and the editor's gap clamp
// (app.js gapKOf) all call these — never restate the arithmetic.
export const lineHeightPt = chipH => Math.max(68, chipH + 14);
export const pairPitchPt = chipH => lineHeightPt(chipH) + 16;
export const gapKFor = (chipH, pitchMm) => pairPitchPt(chipH) / pitchMm;
