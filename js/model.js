// Side/gap model: the unified side resolution (chartSides,
// chartBands, physicalBands), orientation, gaps and pitch math.
// Moved out of data.js (repo-structure Phase 2); data.js keeps
// the catalogue, sets, colours and package helpers.
import { activePins, epPinOf } from "./data.js";
import { brandWidth } from "./brand.js";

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
// ---- Text metrics, marking, brand (Stage 3) ----
// Title / subtitle / spec metrics: font sizes and the
// descender allowance, from the state's strings and style.
// All width math is the historic length x factor estimates
// (.52 title/subtitle, .30 spec cap width, .60 spec ink) —
// there is no real text measurement anywhere in the app,
// and substituting any would change output bytes. `redact`
// and `serifTitle` are theme verdicts the caller passes in.
export function solveTextMetrics(state, { ts = 1, subtitleGap = 0,
    redact = false, serifTitle = false } = {}) {
  const titleFs = Math.round(Math.min(state.style?.titleFs || 100,
    1500 / Math.max(1, String(state.part).length) / .52) * ts);
  const subtitle = redact ? "" : String(state.subtitle || "").trim();
  const subtitleFs = subtitle ? Math.round(Math.min(state.style?.subtitleFs || 42,
    1500 / Math.max(1, subtitle.length) / .52) * ts) : 0;
  const titleDescends = /[gjpqy\/()[\]{}]/.test(String(state.part || "")) ||
    (serifTitle && /[QJ34579]/.test(String(state.part || "")));
  const subtitleExtra = subtitle
    ? (titleDescends ? titleFs * 0.22 : 0) + subtitleGap + subtitleFs * 0.72
    : 0;
  const specLines = state.style?.showSpec === false ? []
    : redact ? ["SPECIFICATION WITHHELD PENDING CLEARANCE"]
    : String(state.spec || "").split("\n").filter(s => s.trim());
  const specFs = Math.round(Math.min(state.style?.specFs || 36,
    1500 / Math.max(1, ...specLines.map(s => s.length), 1) / .30) * ts);
  const specLineH = Math.max(52, Math.ceil(specFs * 1.35));
  const specTotalW = Math.max(0, ...specLines.map(s => s.length)) * specFs * 0.60;
  return { titleFs, subtitle, subtitleFs, titleDescends, subtitleExtra,
           specLines, specFs, specLineH, specTotalW };
}
// Marking (silk) set + size: the lines (part name under
// Redacted; marking lines + the logo line otherwise) and the
// fitted size over the body extents.
export function solveSilkMetrics(state, { pkgW, bodyH, redact = false }) {
  const lines = redact ? [state.part]
    : [...(state.marking || []), ...(state.logo ? [state.logo] : [])].filter(Boolean);
  const rot = state.style?.silkRot ?? 90; // default 90° CW
  const vertical = rot % 180 !== 0;
  const fs = Math.max(16, Math.min(state.style?.silkFs || 54,
    ((vertical ? bodyH : pkgW) - 24) / Math.max(1, ...lines.map(s => s.length)) / 0.58,
    ((vertical ? pkgW : bodyH) - 40) / Math.max(1, lines.length) / 1.25));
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

// Chart brand, phase 1 (reserve): the brand's floor size is
// a content width — the wordmark shrinks to the width beside
// the title but never below fs 12, so the content must always
// hold title + the 48 gap + the floor-size brand. The flush
// (one-sided) form seats the brand's bound on the crop edge;
// which flush formula applies depends on the title alignment
// and which side is empty. Ordering is load-bearing: this
// reserve feeds the frame's contentHalf BEFORE the frame is
// solved; placement (phase 2) runs after the crop exists.
export function solveBrandReserve({ align, titleWF, pkgW, sideMargin,
    oneSide }) {
  const brandHalf = align === "left"
    ? (titleWF + 48 + brandWidth(12)) / 2
    : titleWF / 2 + 48 + brandWidth(12);
  let brandHalfFlush = 0;
  if (oneSide) {
    const bw12 = brandWidth(12);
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
// the size shrinks to the available width beside the title,
// floored at 12; cap-top aligned with the title (the caller
// computes base from titleY).
export function solveBrandPlacement({ leftTitle, contentX, contentW,
    cropLeft, cropRight, titleW, titleCx, titleFs }) {
  const boundL = Math.max(contentX, cropLeft + 24);
  const boundR = Math.min(contentX + contentW, cropRight - 24);
  const avail = leftTitle
    ? boundR - (contentX + titleW + 48)
    : (titleCx - titleW / 2 - 48) - boundL;
  const fs = Math.max(12, Math.min(titleFs * 0.42, avail / brandWidth(1)));
  const x = leftTitle ? boundR - brandWidth(fs) : boundL;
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
export function bodyWidthFor(len, bw, bl, hdr) {
  return hdr
    ? Math.max(120, Math.min(260, len * (bw / Math.max(bl, .1))))
    : Math.max(150, Math.min(300, len * (bw / Math.max(bl, .1))));
}
// Base size: the even-rounded width (QFN seed, header/flat
// width formula, flat-transpose mm width, Image area width),
// centred on the canvas; at a flat odd turn the transposed
// bottom from the true/ratio/stack cross axis. Returns
// pkgBot only for the flatOdd case (null otherwise).
export function solveBodyBase(o) {
  const { W, isImg, imgOdd, imgBodyW, imgBodyL, imgK, isQFN, qfnSd,
          hdr, bw, bl, stackH, flatOdd, useRatio, flatLen,
          lineH, pitchMm, pkgTop, gapK } = o;
  let pkgW = isImg ? (imgOdd ? imgBodyL : imgBodyW) * imgK
    : 2 * Math.round((isQFN ? Math.max(420, qfnSd * 95)
    : hdr ? bodyWidthFor(stackH, bw, bl, hdr)
    : flatOdd ? bl * ((lineH + 16) / pitchMm)
    : bodyWidthFor(stackH, bw, bl, hdr)) / 2);
  // NOT through the even-rounding above: the classic body
  // length is an unrounded stack sum (fractional gap offsets
  // included), and the turned pose must reproduce it exactly.
  // Keep Ratio: the turned pose is the classic TRUE body
  // turned — long axis L x k along the chart's x.
  if (flatOdd && useRatio) pkgW = bl * gapK;
  else if (flatOdd && flatLen > 0) pkgW = flatLen - 16;
  const pkgX = W / 2 - pkgW / 2;
  const pkgBot = flatOdd ? pkgTop + (useRatio ? bw * gapK
    : flatLen > 0
    ? 2 * Math.round(bodyWidthFor(flatLen - 16, bw, bl, hdr) / 2)
    : bw * ((lineH + 16) / pitchMm)) : null;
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
// The Rule-1 EP line's top anchor: the body bottom the line
// must TOUCH. Non-diamond: bodyBot(). Diamond: the drawn
// polygon's lower boundary at the EP's x (W/2) — the bottom
// vertex for a square body.
export function solveEPAnchorY({ quadDiamond, bodyBotY, W, pkgTop, pkgBot, bw, bl, pkgW }) {
  if (!quadDiamond) return bodyBotY;
  const cx = W / 2, V = diaCornersAt(pkgW, bw, bl, cx, (pkgTop + pkgBot) / 2);
  let y = -Infinity;
  for (const [a, b] of [[V[0], V[1]], [V[1], V[2]]]) {
    if (cx < Math.min(a[0], b[0]) - 1e-9 ||
        cx > Math.max(a[0], b[0]) + 1e-9) continue;
    const t = b[0] === a[0] ? 0 : (cx - a[0]) / (b[0] - a[0]);
    y = Math.max(y, a[1] + (b[1] - a[1]) * t);
  }
  return y;
}
// The tab-body shrink (THE BODY RULE): the black body is the
// catalogue length MINUS the tab length on the package's
// declared tab edge, and the plate drawing fills exactly the
// strip the body gave up. Snapshot in/out; returns the rect
// unchanged when the rule does not apply. bodyCxShift is the
// black-body centre offset from the chart centre (the silk
// text recentres on the BLACK body, not the silhouette).
export function solveTabBodyRect(rect, o) {
  const { useRatio, isImg, quadDiamond, plate, edge, flatOdd,
          tabL, gapK } = o;
  if (!useRatio || isImg || quadDiamond) return rect;
  if (!plate) return rect;
  const tabLenU = tabL * gapK;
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
// Keep-Ratio centre step: dy > 0 grows the chart about the
// stack centre (the caller shifts its layout accumulators by
// dy and the rect's bottom by 2dy, top unchanged); dy < 0
// shrinks the body inside the stack box (top -= dy, bottom
// += dy, no layout shift). The diamond containment grow is
// the same shape with its own amount.
export const solveRatioCentreDy = (trueH, height) => (trueH - height) / 2;
export const solveDiamondGrow = (gapK, bw, bl, height) =>
  Math.max(0, gapK * (bw + bl) / (2 * Math.SQRT2) - height / 2);
// A body width resize (quad A2 / flat half-turn): the body
// stays centred — pkgX shifts by half the change and the
// band anchors follow (the caller re-solves them).
export function solveBodyResize(pkgW, need) {
  return need !== pkgW ? { pkgW: need, dx: (need - pkgW) / 2 } : null;
}

// ---- Chart frame + footer (Stage 3) ----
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
    isImg, useRatio, epSlotB, leftLen, rightLen, pkgW,
    brandHalf, brandHalfFlush, tbEmpty, tabEdge, tabReach,
    stubW, besideNeed, legendOrSpec, chipW } = o;
  let W = o.W, pkgX = o.pkgX;
  let bandEndL = o.bandEndL, badge0 = o.badge0, fn0 = fn0In;
  const titleHalf = Math.max(partLen * titleFs * 0.30,
    subtitleLen * subtitleFs * 0.30);
  const specContentNeed = specCount
    ? (showFoot ? (styleFootW ? specTotalW + styleFootW + 40
                               : (specTotalW + 40) * 6 / 5)
                : specTotalW) / 2 : 0;
  const pinoutHalf = W / 2 - (fn0 - (maxExtent - 1) * pitch - 7);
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
        tbBottomLen - epSlotB - pkgW / 2, pkgW / 2 + epSlotB);
  }
  const hasTB = tbTopLen != null || tbBottomLen != null;
  const pinoutHalfH = (hasTB && leftLen === 0 && rightLen === 0)
    ? tbReachHalf : pinoutHalf;
  const contentHalf = Math.max(pinoutHalfH, titleHalf,
    specContentNeed, tbReachHalf, brandHalf, brandHalfFlush);
  const shifts = { collapse: null, widen: 0, tb: [null, null] };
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
  const contentX0 = Math.round(W / 2 - contentHalf);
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
                     : pkgX - (isBottom ? epSlotB : 0) + len) - (W - contentX)
        : len / 2 - (W / 2 - contentX);
      if (over > 0) {
        const shift = Math.ceil(over);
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
    if (hasTB) {
      const bands = [[tbTopLen, false], [tbBottomLen, true]];
      for (const [len, isBottom] of bands) {
        if (len == null) continue;
        const oxB = isQFN ? Math.round(W / 2 - len / 2)
          : useRatio ? pkgX + (pkgW - len) / 2
          : pkgX - (isBottom ? epSlotB : 0);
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
  // crop). Then both crop edges snap to integers, once, here.
  if (cropFlush) {
    if (showFoot || besideNeed) {
      for (let i = 0; i < 6; i++) {
        const cropW2 = cropRight - cropLeft;
        const fw = Math.min(
          Math.max(80, cropW2 - (legendOrSpec ? 40 + chipW : 0)),
          Math.max(80, styleFootW || Math.round(cropW2 / 6)));
        const need = 2 * sideMargin + (showFoot ? fw : 0) +
          (showFoot && besideNeed ? 40 : 0) + besideNeed;
        if (need <= cropW2) break;
        if (oneSide.emptyLeft) cropLeft -= need - cropW2;
        else cropRight += need - cropW2;
      }
    }
    titleCx = (cropLeft + cropRight) / 2;
    cropLeft = Math.round(cropLeft); cropRight = Math.round(cropRight);
    titleCx = (cropLeft + cropRight) / 2;
  }
  return { titleHalf, specContentNeed, pinoutHalf, tbReachHalf,
    pinoutHalfH, contentHalf, baseContentW, shifts, contentX0,
    contentX, contentW, cropLeft, cropRight, cropFlush, titleCx,
    oneSide };
}
// Footer geometry: the footprint width (auto = content width
// / 6, user value overrides, floored at 80 and capped so the
// beside block keeps its 40 + chip), its scale and position —
// in a flush layout the footer spans the asymmetric crop —
// and the legend/spec beside-area metrics the painters read.
export function solveFooter(o) {
  const { contentW, contentX, W, cropFlush, cropLeft, cropRight,
    sideMargin, boxW, boxH, showFoot, footPos, styleFootW,
    legendOrSpec, itemsCount, specCount, specFs, specLineH,
    legendSpecGap, chipW, chipH, gap, pitch } = o;
  const footWAuto = Math.round(contentW / 6);
  const maxFootW = Math.max(80,
    contentW - (legendOrSpec ? 40 + chipW : 0));
  let footW = Math.min(maxFootW,
    Math.max(80, styleFootW || footWAuto));
  let footK = footW / boxW;
  let footH = showFoot ? boxH * footK : 0;
  let footX = footPos === "right" ? W - contentX - footW : contentX;
  if (cropFlush) { // the footer spans the (asymmetric) crop
    const cropW2 = cropRight - cropLeft;
    footW = Math.min(
      Math.max(80, cropW2 - (legendOrSpec ? 40 + chipW : 0)),
      Math.max(80, styleFootW || Math.round(cropW2 / 6)));
    footK = footW / boxW;
    footH = showFoot ? boxH * footK : 0;
    footX = footPos === "right"
      ? cropRight - sideMargin - footW : cropLeft + sideMargin;
  }
  let areaL = showFoot && footPos !== "right"
    ? contentX + footW + 40 : contentX;
  let areaR = showFoot && footPos === "right"
    ? W - contentX - footW - 40 : W - contentX;
  if (cropFlush) {
    areaL = showFoot && footPos !== "right"
      ? footX + footW + 40 : cropLeft + sideMargin;
    areaR = showFoot && footPos === "right"
      ? footX - 40 : cropRight - sideMargin;
  }
  const areaW = Math.max(chipW, areaR - areaL);
  const perRow = Math.max(1, Math.floor((areaW + gap) / pitch));
  const legendRows = itemsCount ? Math.ceil(itemsCount / perRow) : 0;
  const legendH = legendRows
    ? legendRows * chipH + (legendRows - 1) * gap : 0;
  const specBlockH = specCount
    ? specFs + (specCount - 1) * specLineH : 0;
  const legendSpecH = legendH +
    (legendH && specBlockH ? legendSpecGap : 0) + specBlockH;
  const footerH = Math.max(footH, legendSpecH);
  return { footW, footK, footH, footX, areaL, areaR, areaW,
    perRow, legendRows, legendH, specBlockH, legendSpecH, footerH };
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
    isQFN, useRatio, epSlotB, gndBottom, gndCount, pitch, gap,
    isImg, img, imgBodyW, imgBodyL, imgK, orientK,
    cropLeft, cropRight } = o;
  let inkL = pkgX, inkR = pkgX + pkgW;
  if (tabEdge === "left") inkL = Math.min(inkL, pkgX - tabReach);
  if (tabEdge === "right")
    inkR = Math.max(inkR, pkgX + pkgW + tabReach);
  if (leftLen) inkL = Math.min(inkL, bandEndL - stripLen);
  if (rightLen) inkR = Math.max(inkR, W - bandEndL + stripLen);
  for (const [lay, isB] of [[tbTop, false], [tbBottom, true]]) {
    if (!lay) continue;
    const oxB = isQFN ? W / 2 - lay.len / 2
      : useRatio ? pkgX + (pkgW - lay.len) / 2
      : pkgX - (isB ? epSlotB : 0);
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
  const s = ((cropLeft + cropRight) - (inkL + inkR)) / 2;
  return { inkL, inkR, s };
}
// EP squeeze (footer-share), the explicit second footer
// call: when the GND band row can share the footer top row
// without overlap, the footer moves up to the band; the
// legend/spec block is pushed below the band only if its
// actual extent would hit it — and then the footer GROWS by
// twice the deficit so the centred block keeps the
// SP.footerGap clearance (Mingjie 2026-12-24). Returns the
// (possibly unchanged) footY / legendSpecY / footerH and
// footOffY, the footprint's centring offset in a grown footer.
export function solveEPSqueeze(o) {
  const { W, footerH, footH, gndCount, pitch, gap, footerGap,
    lineH, pinoutBottom, showFoot, footX, footW, gndBandTop,
    legendSpecH, footY, legendPos, areaL, areaR, areaW, perRow,
    itemsCount, specCount, specTotalW } = o;
  const gndTotalW = gndCount * pitch - gap;
  const bandPad = 14; // bands-hidden is paint only
  const gL = W / 2 - gndTotalW / 2 - bandPad,
        gR = W / 2 + gndTotalW / 2 + bandPad;
  const candY = gndBandTop + Math.max(0, footerGap - lineH);
  const footHits = showFoot && footX < gR && footX + footW > gL &&
    candY < pinoutBottom && candY + footH > gndBandTop;
  let outFootY = footY, outLegendSpecY = null,
      outFooterH = footerH, footOffY = 0;
  if (!footHits) {
    outFootY = candY;
    outLegendSpecY = outFootY + (footerH - legendSpecH) / 2;
    if (legendSpecH) {
      const rowW = Math.min(perRow, itemsCount) * pitch - gap;
      const legL = legendPos === "left" ? areaL
        : legendPos === "right" ? areaR - rowW
        : areaL + Math.max(0, (areaW - rowW) / 2);
      const specL = legendPos === "left" ? areaL
        : legendPos === "right" ? areaR - specTotalW
        : (areaL + areaR) / 2 - specTotalW / 2;
      const extL = Math.min(itemsCount ? legL : Infinity,
        specCount ? specL : Infinity);
      const extR = Math.max(itemsCount ? legL + rowW : -Infinity,
        specCount ? specL + specTotalW : -Infinity);
      if (extL < gR && extR > gL &&
          outLegendSpecY < pinoutBottom + footerGap) {
        const deficit = pinoutBottom + footerGap - outLegendSpecY;
        outFooterH += 2 * deficit;
        outLegendSpecY = outFootY + (outFooterH - legendSpecH) / 2;
        footOffY = (outFooterH - footH) / 2;
      }
    }
  }
  return { footY: outFootY, legendSpecY: outLegendSpecY,
    footerH: outFooterH, footOffY };
}

// T/B band entry layout (Stage 3): a turned band's entries
// along its axis — each pin's top offset (its leading gap
// first: gap rows x pair pitch + gap points), its lead centre,
// and the band's length and strip extent. The EP overlay
// entry takes NO axis advance: parked before the first
// numbered pin (inside its leading gap when it fits, else
// overhanging the head, top negative) — or, when a reversal
// carried it to the band's end, after the last numbered pin.
// A turned band's length is its SOLVED total (turnBands'
// .total, trailing space included); an unturned band keeps
// the accumulated length exactly. linesOf is injected (it
// lives with the painters' state access).
export function solveBandLayout(band, o) {
  const { pkg, gapK, lineH, isBottom = false, epPin = null,
    linesOf, chipW, gap, pitch, fnDist } = o;
  const leadIdx = lines =>
    Math.max(0, lines.findIndex(l => l.badges.length));
  const entries = [];
  let a = 0, epEntry = null;
  for (const p of band) {
    if (p.n === 0 && (p.__ep || isBottom)) {
      epEntry = { pin: p, top: 0, lines: linesOf(p), lead: 0,
        overlay: true };
      entries.push(epEntry);
      continue;
    }
    const g = effGap(pkg, p, gapK);
    a += g.rows * (lineH + 16) + g.pt;
    const lines = linesOf(p);
    entries.push({ pin: p, top: a, lines,
      lead: a + 8 + leadIdx(lines) * lineH + lineH / 2 });
    a += (lineH + 16) + (lines.length - 1) * lineH;
  }
  if (epPin && !epEntry) {
    // The solved EP element (bands.ep): Pin 0 is not a band
    // member; the overlay entry is built from the element and
    // parked at the band's head.
    epEntry = { pin: epPin, top: 0, lines: linesOf(epPin),
      lead: 0, overlay: true };
    entries.unshift(epEntry);
  }
  if (epEntry) {
    const epH = (lineH + 16) + (epEntry.lines.length - 1) * lineH;
    const numbered = entries.filter(e => e !== epEntry);
    const first = numbered[0];
    if (entries[entries.length - 1] === epEntry && numbered.length) {
      const last = numbered[numbered.length - 1];
      epEntry.top = last.top + (lineH + 16) +
        (last.lines.length - 1) * lineH;
    } else {
      epEntry.top = (first ? first.top : epH) - epH;
    }
    epEntry.lead = epEntry.top + 8 + leadIdx(epEntry.lines) *
      lineH + lineH / 2;
  }
  let m = 1;
  for (const e of entries) {
    if (e === epEntry) continue; // the overlay adds no depth
    for (const ln of e.lines) {
      const cols = ln.fns.reduce((mm, f) => Math.max(mm, f.col + 1), 0);
      const cc = ln.comment
        ? Math.max(1, Math.ceil((chipW + gap) / pitch)) : 0;
      m = Math.max(m, cols + cc);
    }
  }
  return { entries,
    len: band.total !== undefined ? band.total : a,
    ext: fnDist + (m - 1) * pitch + 7 };
}

// ---- Centre-frame solver (one-path refactor, 2026-12-25) ----
// The solver is the single geometry source for side sequences.
// It solves every physical side ONCE in the part's own frame:
// each pin entry carries its leading gap (the space BEFORE it on
// its physical side), its height, its start/end along the side's
// accumulation axis, and its CENTRE measured from the body
// centre (image parts: the mm area's centre; flat parts: the
// pair field's centre, the interval the classic stacks anchor
// to). Pin 0 is NOT solved as a side member: solveEPElement
// returns it as a named special element, and chartBands attaches
// it to the solved bands as .ep — no side's sequence, gaps or
// totals ever include it (Mingjie 2026-12-25 22:16).
export function solveSideSequences(pkg, bands, state, opts = {}) {
  if (!bands) return null;
  const chipH = Math.max(36, Math.min(80, state?.style?.chipH || 50));
  const pitch = pairPitchPt(chipH), lineH = lineHeightPt(chipH);
  const gapK = gapKFor(chipH, pitchMmOf(pkg));
  const dims = pkg?.img && !opts.zeroTrail ? bodyDimsOf(pkg) : null;
  const isLR = s => s === "left" || s === "right";
  const heightOf = p => !p ? pitch : p.__ep ? 0
    : pitch + (((p.rows && p.rows.length) || 1) - 1) * lineH;
  const trailOf = side => opts.zeroTrail ? null
    : side === "left" ? state?.gapEnd?.[0]
    : side === "right" ? state?.gapEnd?.[1] : null;
  const solved = { dims, gapK, pitch, lineH };
  for (const side of SIDE_KEYS) {
    const entries = [];
    let cursor = 0;
    for (const pin of bands[side] || []) {
      const gap = pin && !pin.__ep ? gapMM(pkg, pin) : { rows: 0, mm: 0 };
      const gapUnits = gap.rows * pitch + gap.mm * gapK;
      const height = heightOf(pin);
      const start = cursor + gapUnits, end = start + height;
      entries.push({ pin, n: pin?.n, gap, gapUnits, height,
                     start, end, centre: 0 });
      cursor = end;
    }
    const trail = trailOf(side);
    const trailUnits = trail ? trail.rows * pitch + trail.mm * gapK : 0;
    solved[side] = { side, entries, extent: cursor + trailUnits,
      trail, trailUnits,
      axis: dims ? (isLR(side) ? dims[1] : dims[0]) * gapK : null,
      field: 0, frame: 0 };
  }
  for (const side of SIDE_KEYS) {
    const pair = isLR(side) ? ["left", "right"] : ["top", "bottom"];
    const field = Math.max(solved[pair[0]].extent, solved[pair[1]].extent);
    const seq = solved[side];
    seq.field = field;
    seq.frame = dims ? seq.axis + (isLR(side) ? 8 : 0) : field;
    const centreRef = dims
      ? (isLR(side) ? 8 + seq.axis / 2 : seq.axis / 2) : field / 2;
    for (const e of seq.entries) e.centre = e.start + e.height / 2 - centreRef;
  }
  return solved;
}
// Turn solved sequences by k quarter turns. Orientation is a
// transform of the solved part frame, never a second solution:
// the side map (rotateSideMap, derived from rotateSides) names
// each chart side's source and whether the turn runs it backward;
// a backward side's sequence is mirrored in its frame interval
// [0, frame] — the first pin's new leading gap is the source's
// trailing space plus the frame slack (frame - extent), each
// following pin takes the gap that followed it in the source,
// and the source's leading gap comes back as the band's trailing
// term. In centre terms the mirror is centre' = -centre; the
// gap arithmetic below is that mirror written in the stored
// { rows, mm } totals (Mingjie's gap rule, 2026-12-25 22:09:
// fill in the gap on the right, reverse pins and gaps as a
// whole, remove the gap on the tail). A forward side passes its
// pins through untouched (identity preserved); a reversed side's
// pins are clones carrying the transformed total as gapSet,
// rebuilt on every call and never stored — sequence consumers
// (the Pins editor) resolve them back to the state pins BY
// NUMBER. Turned bands carry their solved frame total as .total
// and the transformed trailing term as .trail.
export function turnSolvedBands(pkg, solved, k, state, opts = {}) {
  if (!solved) return null;
  const plain = {};
  for (const side of SIDE_KEYS)
    plain[side] = (solved[side]?.entries || []).map(e => e.pin);
  const t = ((k % 4) + 4) % 4;
  if (!t) return plain;
  const map = rotateSideMap(t);
  if (!Object.values(map).some(m => m.rev)) return plain;
  const isLR = s => s === "left" || s === "right";
  const dims = opts.zeroTrail ? null : solved.dims;
  // Scope guard (from the Phase 0 turning fix): drawn four-side
  // packages keep the base layoutBand length behaviour; the
  // solved-total contract covers flat and image parts.
  const solvedScope = !(pkg?.sides === 4 && !pkg?.img);
  const out = {};
  for (const side of SIDE_KEYS) {
    const { src, rev } = map[side];
    const seq = solved[src];
    const band = seq.entries.map(e => e.pin);
    if (!rev || !band.length) {
      if (band.length && !opts.zeroTrail && solvedScope &&
          (dims || isLR(src))) {
        const total = dims ? seq.extent : seq.field;
        if (total) { const copy = [...band]; copy.total = total; out[side] = copy; continue; }
      }
      out[side] = band; continue;
    }
    const trailIn = opts.zeroTrail ? { rows: 0, mm: 0 }
      : (seq.trail || { rows: 0, mm: 0 });
    const frame = opts.zeroTrail ? seq.extent
      : dims ? seq.axis + (isLR(src) ? 8 : 0) + (isLR(side) ? 8 : 0)
      : seq.field;
    const slackMm = opts.zeroTrail ? 0 : (frame - seq.extent) / solved.gapK;
    const { gaps, totals, trail } = reverseGapSeq(pkg, band, trailIn, slackMm);
    const list = revList(band).map((p, j) =>
      gapClone(p, gaps[j], totals[band.length - 1 - j]));
    list.trail = trail;
    if (solvedScope) list.total = frame;
    out[side] = list;
  }
  return out;
}
// Pin 0 (EP) as a SPECIAL element: solved on its own, never as
// part of any side. Its chart placement is the EP display rule
// (the overlay at the head of the chart's bottom band when that
// band carries pins; the renderer's centred fallback otherwise),
// applied by the renderer from this element — not a band member,
// no slot, no gap, no share of any side's total.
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
export function fitBlockFont(label, bfs, chipW) {
  let fs = bfs; const total = label.length * fs * .62;
  if (total > chipW - 14) fs = Math.floor(fs * (chipW - 14) / total);
  return fs;
}
// Comment-chip font fit: same estimate, capped at the base size.
export function fitCommentFont(label, bfs, chipW) {
  return Math.min(bfs, Math.floor((chipW - 14) / (label.length * .62)));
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
// caller's classification for ITS split (footprintBox passes
// tabSideAny, footprintGroup its DIP-excluded tabSide — the
// two historic sites differ exactly there).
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
  return { tx: bx + (bw - pkg.tabW * S) / 2,
           ty: tabSide === "top" ? by : by + bh - tabPx,
           tw: pkg.tabW * S, tabPx,
           r: pkg.tabHole * S / 2, cx: bx + bw / 2,
           cy: tabSide === "top" ? by + (pkg.tabHoleQ || pkg.tabL / 2) * S
                                 : by + bh - (pkg.tabHoleQ || pkg.tabL / 2) * S };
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
          shoulderW, shoulderLen, isDIP } = o;
  const groups = [];
  if (pkg.sides === 4) return groups;
  const smd = tabSmdSide ? { x: bx + (bw - pkg.tabW * S) / 2,
    y: tabSmdSide === "top" ? by - stubT : by + bh,
    w: pkg.tabW * S, h: tabSmdSide === "top" ? stubT : stubB } : null;
  for (let k = 0; k < Math.max(topN, botN); k++) {
    const tw = pkg.tabW && topN === 1 ? pkg.tabW : leadW;
    const rects = [];
    if (k === 0 && smd) rects.push(smd);
    if (k < topN && tabSide !== "top" && tabSmdSide !== "top")
      rects.push({ x: grid.leadXt(k) - tw * S / 2, y: by - stubT,
                   w: tw * S, h: stubT });
    if (k < botN && tabSide !== "bottom" && tabSmdSide !== "bottom")
      rects.push({ x: grid.leadXb(k) - leadW * S / 2, y: by + bh,
                   w: leadW * S, h: stubB });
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
// chart's.
export function footprintPin1Dot(fp, bx, by) {
  const dr = pin1DotDiaMm(Math.min(fp.rawW, fp.rawL)) / 2 * fp.S,
        off = PIN1_DOT_INSET * dr;
  return { cx: bx + off, cy: by + fp.bh - off, r: dr };
}
// Package-name marking in the footprint: size off the body,
// centred on the DRAWN body rect (net of a tab strip), so a
// tab package's name sits on the black body's centre.
export function footprintMarking(fp, label, bx, by, tabSide, tabPx) {
  const { bw, bh } = fp;
  const fs = Math.min(84, (bw - 48) / Math.max(1, label.length) / .58, bh * .32);
  const bdY = tabSide === "top" ? by + tabPx : by,
        bdH = tabSide ? bh - tabPx : bh;
  return { fs, x: bx + bw / 2, y: bdY + bdH / 2 + fs * .36 };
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
    const left = DIM_PAD + Math.max(0, dimTextW(lenLabel) / 2 - bw / 2);
    const right = DIM_PAD + sideNeed;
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
  const left = DIM_PAD + Math.max(leftBase, -lo);
  const right = DIM_PAD + Math.max(sideNeed + sideLead, hi - bw);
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
  const tabSideFB = footprintTabSides(fp, topN, botN, false).tabSideAny;
  const { stubT, stubB } = footprintTabSplit(fp, topN, botN, tabSideFB);
  const top = DIM_PAD + stubT + sideNeed, bottom = DIM_PAD + stubB + sideNeed;
  // The BODY rect footprintGroup itself draws, in box
  // coordinates — the full body rect, except a drawn tab side
  // (mirroring footprintGroup's tabSide test, DIP labels excluded)
  // where the black rect is the body minus the tab strip. Callers
  // use it as the footprint's placement reference (body centre).
  const tabDrawn = tabSideFB && !/^DIP/i.test(label) ? tabSideFB : null;
  const tabPxB = tabDrawn ? pkg.tabL * S : 0;
  const bd = { x: left, y: top + (tabDrawn === "top" ? tabPxB : 0), w: bw,
               h: bh - tabPxB };
  return { S, bw, bh, stub, stubT, stubB, leadLen, sameSpan, left, right, top, bottom,
           bd, width: left + bw + right, height: top + bh + bottom };
}
// Perimeter pad map (Stage 3): pin -> the edge it sits on (of
// the ROTATED physical assignment) and its position t along
// that edge's drawing walk (left: top->bottom, bottom:
// left->right, right: bottom->top, top: right->left). Moved
// verbatim from renderSVG; the Keep-Ratio scale is recomputed
// LOCALLY from the style-clamped chipH (the padK rule), NOT
// read from the render's later gapK — the two are equal by
// construction but the local recompute is the historic site
// and stays.
export function solvePadMap(pkg, numbered, state, orient, useRatio) {
  if (pkg.sides !== 4) return null;
  const P = orient.k
    ? turnBands(pkg, physicalBands(pkg, numbered), orient.k, state,
                { zeroTrail: true })
    : physicalBands(pkg, numbered);
  const padMap = new Map();
  const padDims = useRatio ? bodyDimsOf(pkg) : null;
  const padChipH = Math.max(36, Math.min(80, state?.style?.chipH || 50));
  const padK = padDims ? gapKFor(padChipH, pitchMmOf(pkg)) : 0;
  const padPitch = padK ? lineHeightPt(padChipH) + 16 : 0;
  for (const edge of ["left", "bottom", "right", "top"]) {
    const list = P[edge];
    if (padDims) {
      const ei = { left: 0, bottom: 1, right: 2, top: 3 }[edge];
      const edgeLen = ((ei + orient.k) % 2 === 0
        ? padDims[1] : padDims[0]) * padK;
      let total = 0;
      for (const p of list) {
        const g = effGap(pkg, p, padK);
        total += g.rows * padPitch + g.pt + padPitch;
      }
      let cum = (edgeLen - total) / 2;
      list.forEach(p => {
        const g = effGap(pkg, p, padK);
        cum += g.rows * padPitch + g.pt;
        const frac = edgeLen > 0
          ? (cum + padPitch / 2) / edgeLen : .5;
        padMap.set(p.n, { edge, t: edge === "left" || edge === "bottom"
          ? frac : 1 - frac });
        cum += padPitch;
      });
    } else
      list.forEach((p, i) => padMap.set(p.n, {
        edge, t: edge === "left" || edge === "bottom"
          ? (i + .5) / list.length : 1 - (i + .5) / list.length }));
  }
  return padMap;
}
// Interpolate a solved pad over a corner/vertex list V (the
// pad-walk order: left edge start, bottom, right, top).
export function padPointIn(padMap, pin, V) {
  const e = padMap.get(pin.n);
  if (!e) return null;
  const ei = { left: 0, bottom: 1, right: 2, top: 3 }[e.edge];
  const a = V[ei], b = V[(ei + 1) % 4];
  return [a[0] + (b[0] - a[0]) * e.t, a[1] + (b[1] - a[1]) * e.t];
}
// The package TAB as a special element (Stage 3, on the
// solveEPElement pattern): classification + reach + plate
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
export const tabReachOf = (tab, pkg, gapK) =>
  tab.plate ? pkg.tabL * gapK : tab.smd ? 76 : 0;
// Chart tab-plate geometry against the solved body rect
// { x, w, top, bot }: through-hole plate rect + hole centre,
// or the SMD plate rect. LR form is chart-absolute; the TB
// form is the band-frame geometry (the caller wraps it in
// translate(pkgX, edgeY) rotate(-90)).
export function solveTabPlate(pkg, tab, body, gapK) {
  if (tab.plate) {
    const w = pkg.tabL * gapK, h = pkg.tabW * gapK,
          r = pkg.tabHole ? pkg.tabHole * gapK / 2 : 0,
          q = (pkg.tabHoleQ != null ? pkg.tabHoleQ : pkg.tabL / 2) * gapK;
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
    const t = pkg.tabW * gapK, L = 76;
    if (tab.edge === "left" || tab.edge === "right")
      return { kind: "smd-lr", t, L,
               x: tab.edge === "left" ? body.x - L : body.x + body.w,
               cy: (body.top + body.bot) / 2 };
    return { kind: "smd-tb", t, L, cx: body.x + body.w / 2,
             y: tab.edge === "top" ? body.top - L : body.bot };
  }
  return null;
}
export function solveEPElement(pkg, state) {
  const pin = epPinOf(pkg, state);
  return pin ? { kind: "ep", n: 0, pin } : null;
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
  return turnSolvedBands(pkg, solveSideSequences(pkg, bands, state, opts),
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
  // Pin 0 is a SPECIAL element (Mingjie 2026-12-25 22:16): it
  // is not a member of any side, so no band list ever carries
  // it. chartBands attaches the solved EP element to the bands
  // object as .ep; the renderer applies the EP display rules
  // from it (overlay at the head of a populated chart bottom
  // band, centred fallback otherwise), and the Pins editor lists
  // it on top of the side groups from the same element.
  const withEPElement = bands => {
    if (!bands) return bands;
    const ep = solveEPElement(pkg, state);
    if (ep) bands.ep = ep.pin;
    return bands;
  };
  const finishTurn = bands => withEPElement(
    o.k ? turnBands(pkg, bands, o.k, state) : bands);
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
    return withEPElement(bands);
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
