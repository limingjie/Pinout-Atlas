// Package format F1 converter (2026-12-27): group the six flat tab
// fields of a package file (tabW / tabL / tabHole / tabHoleQ /
// tabSide / tabPlastic) into one `tab` object with lowercase keys —
// "tab": {"w": …, "l": …, "hole": …, "holeQ": …, "side": "A".."D",
// "pin": n, "plastic": true} — key order w, l, hole, holeQ, side,
// pin, plastic, absent keys omitted, `plastic` present only when
// true (Mingjie's F1 rulings, 2026-12-27: lowercase keys; side
// stays ABCD; packages only — pkgCustom and the codec are
// untouched; all five existing field combinations stay legal).
// PIN-TAB (Mingjie's scope addition, 2026-12-27 08:45): a package
// carrying tabW with NEITHER tabSide NOR tabL is a pin-tab — its
// tab IS one of the numbered pins, and the object gains "pin": the
// pin that sits alone on its side while every other numbered pin
// shares one other side. The census finds exactly one such
// package (SOT-223, pin 4 alone in side C); the derivation must
// yield exactly one candidate or the script stops. `pin` is
// data-only in F1 — no code reads it until the F6 solver
// unification.
// The object takes the position of the first flat tab field (the
// tab fields sit immediately after `id` in every carrier file).
// Content-agnostic by construction: each file is parsed, the tab
// values are copied verbatim into the object, and the file is
// re-emitted with the catalogue serializer (JSON, one-space indent,
// trailing newline — byte-identical round-trip for untouched files,
// verified before this script was run). A file with no tab fields
// is left byte-identical.
//
// Usage: node scripts/convert-tab-object.mjs [root]   (default: repo root)
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] ||
  path.join(path.dirname(new URL(import.meta.url).pathname), ".."));
const dir = path.join(root, "packages");
const FLAT = ["tabW", "tabL", "tabHole", "tabHoleQ", "tabSide", "tabPlastic"];
const INNER = [["tabW", "w"], ["tabL", "l"], ["tabHole", "hole"],
  ["tabHoleQ", "holeQ"], ["tabSide", "side"], ["tabPlastic", "plastic"]];
// The pin-tab pin: a numbered pin alone on its side while every
// other numbered pin shares one other side. Exactly one candidate
// must exist (SOT-223: pin 4, alone in C; pins 1-3 share A).
const pinTabPin = pkg => {
  const pinsOf = seq => (seq || [])
    .filter(e => typeof e === "number" || (e && typeof e === "object" && "pin" in e))
    .map(e => typeof e === "number" ? e : e.pin).filter(n => n > 0);
  const sides = ["A", "B", "C", "D"].map(k => pinsOf(pkg.sides?.[k])).filter(s => s.length);
  const cands = [];
  for (const s of sides) if (s.length === 1) {
    const rest = sides.filter(o => o !== s).flat();
    if (rest.length && sides.filter(o => o !== s && o.length).length === 1) cands.push(s[0]);
  }
  return cands;
};

let changed = 0;
for (const name of fs.readdirSync(dir).sort()) {
  if (!name.endsWith(".json") || name === "index.json") continue;
  const file = path.join(dir, name);
  const before = fs.readFileSync(file, "utf8");
  const pkg = JSON.parse(before);
  if (!FLAT.some(k => k in pkg)) continue;
  const raw = {};
  for (const [flat, inner] of INNER)
    if (pkg[flat] !== undefined) raw[inner] = pkg[flat];
  if (pkg.tabW !== undefined && pkg.tabSide === undefined && pkg.tabL === undefined) {
    const cands = pinTabPin(pkg);
    if (cands.length !== 1)
      throw new Error(`${name}: pin-tab shape but ${cands.length} pin candidates — stopping, not guessing`);
    raw.pin = cands[0];
  }
  // Canonical key order: w, l, hole, holeQ, side, pin, plastic.
  const tab = {};
  for (const k of ["w", "l", "hole", "holeQ", "side", "pin", "plastic"])
    if (raw[k] !== undefined) tab[k] = raw[k];
  const out = {};
  let placed = false;
  for (const [k, v] of Object.entries(pkg)) {
    if (FLAT.includes(k)) {
      if (!placed) { out.tab = tab; placed = true; }
      continue;
    }
    out[k] = v;
  }
  const after = JSON.stringify(out, null, " ") + "\n";
  if (after !== before) { fs.writeFileSync(file, after); changed++; }
}
console.log(`convert-tab-object: ${changed} package file(s) converted`);
