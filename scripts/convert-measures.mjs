// Package format F2 converter (2026-12-27): package-file measures
// stop being display strings. "body": "W × L mm" becomes an object
// {"w": W, "l": L} of plain numbers (w is the FIRST number — the
// bodyDimsOf [W, L] contract, verified against four code paths in
// the F2 diagnosis), and "span" / "pitch" / "lead" become plain
// numbers, mm implied by the format as offsets already are
// (Mingjie's F2 rulings, 2026-12-27: hard cut — the loader reads
// only the new shape; display strings are composed by
// js/data.js adaptPackage, the one translation point, under the
// decimal rule: minimum 1 decimal place, more when the number
// needs it).
// A DIP package's span is its row spacing: the pre-F2 string
// carried a " rows" qualifier ("7.62 mm rows"); the qualifier is
// NOT stored — adaptPackage derives it from type === "DIP" (the
// 13 "mm rows" carriers are exactly the 13 type-DIP packages,
// census-proven at the build). The converter asserts that
// equivalence rather than assume it.
// PROOF, NOT TRUST: for every field of every package the
// converter composes the display string back from the number
// under the decimal rule and requires it to equal the authored
// string exactly. The single ruled exception is the pitch of
// TO-220-5 / TO-263-5, authored "1.70 mm": a JSON number cannot
// hold the trailing zero and the composed form is "1.7 mm" —
// Mingjie accepted the loss (ruling, 2026-12-27 09:24). Any other
// mismatch stops the script; nothing is converted on a guess.
// packages/index.json is regenerated mechanically in the same
// run: each entry's body is the composed string of its package
// file's numeric body (the index stays a display artifact for
// the picker; it is never hand-edited). Both serializers are
// verified to round-trip byte-identically before anything is
// written. An index entry whose body has drifted from its file
// (a stale entry — the file is the source of truth) is
// corrected by the regeneration and reported, never preserved.
// Serializer: the catalogue serializer (JSON, one-space indent,
// trailing newline) for package files; the index's own
// round-trip is verified the same way before it is rewritten.
//
// Usage: node scripts/convert-measures.mjs [root]   (default: repo root)
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] ||
  path.join(path.dirname(new URL(import.meta.url).pathname), ".."));
const dir = path.join(root, "packages");

// The decimal rule (Mingjie, 2026-12-27): minimum 1 decimal
// place, more when the number needs it — String(n) is the
// shortest exact form; an integer gains ".0".
const fmtMm = n => { const s = String(n); return s.includes(".") ? s : `${s}.0`; };
const composeBody = b => `${fmtMm(b.w)} × ${fmtMm(b.l)} mm`;
const composeSpan = (type, n) => type === "DIP" ? `${fmtMm(n)} mm rows` : `${fmtMm(n)} mm`;
const composeMm = n => `${fmtMm(n)} mm`;

// The ruled exception (Mingjie, 2026-12-27 09:24): these two
// pitches compose to "1.7 mm" and that is accepted.
const RULED_170 = new Set(["TO-220-5", "TO-263-5"]);

const files = fs.readdirSync(dir).sort()
  .filter(n => n.endsWith(".json") && n !== "index.json");

// Pre-pass: parse everything, verify the serializer round-trip
// and the composition proof BEFORE any file is written.
const pkgs = new Map();
for (const name of files) {
  const file = path.join(dir, name);
  const before = fs.readFileSync(file, "utf8");
  const pkg = JSON.parse(before);
  if (JSON.stringify(pkg, null, " ") + "\n" !== before)
    throw new Error(`${name}: serializer round-trip mismatch — stopping`);
  const bm = /^([\d.]+) × ([\d.]+) mm$/.exec(pkg.body);
  if (!bm) throw new Error(`${name}: body not in "W × L mm" form: ${pkg.body}`);
  const body = { w: +bm[1], l: +bm[2] };
  if (composeBody(body) !== pkg.body)
    throw new Error(`${name}: body "${pkg.body}" does not compose back from ${JSON.stringify(body)}`);
  const sm = /^([\d.]+) mm( rows)?$/.exec(pkg.span);
  if (!sm) throw new Error(`${name}: span not in measure form: ${pkg.span}`);
  if (sm[2] && pkg.type !== "DIP")
    throw new Error(`${name}: " rows" span on a non-DIP package (${pkg.type})`);
  if (!sm[2] && pkg.type === "DIP")
    throw new Error(`${name}: DIP span without the " rows" qualifier: ${pkg.span}`);
  const span = +sm[1];
  if (composeSpan(pkg.type, span) !== pkg.span)
    throw new Error(`${name}: span "${pkg.span}" does not compose back from ${span}`);
  const out = { body, span };
  for (const k of ["pitch", "lead"]) {
    const m = /^([\d.]+) mm$/.exec(pkg[k]);
    if (!m) throw new Error(`${name}: ${k} not in measure form: ${pkg[k]}`);
    const n = +m[1];
    if (composeMm(n) !== pkg[k] && !(k === "pitch" && RULED_170.has(pkg.id) && pkg[k] === "1.70 mm"))
      throw new Error(`${name}: ${k} "${pkg[k]}" does not compose back from ${n}`);
    out[k] = n;
  }
  pkgs.set(name, { pkg, out });
}

// Index pre-pass: the index serializer must round-trip
// byte-identically. An entry whose body differs from its file's
// authored body is a STALE entry (the file is the source of
// truth; regeneration below takes the composed body from the
// file, so a stale entry is corrected, and every correction is
// reported in the run output for the build record — at this
// build exactly one exists: DIP-24, whose file body B32
// corrected to 13.8 × 31.75 mm without the index following).
const indexFile = path.join(dir, "index.json");
const indexBefore = fs.readFileSync(indexFile, "utf8");
const index = JSON.parse(indexBefore);
if (JSON.stringify(index, null, " ") + "\n" !== indexBefore)
  throw new Error("index.json: serializer round-trip mismatch — stopping");
const stale = [];
for (const e of index) {
  const rec = pkgs.get(`${e.id}.json`);
  if (!rec) throw new Error(`index: no package file for ${e.id}`);
  if (e.body !== rec.pkg.body) stale.push(`${e.id}: index "${e.body}" -> file "${rec.pkg.body}"`);
}

// Convert the package files: values replaced in place, key
// order untouched.
let changed = 0;
for (const [name, { pkg, out }] of pkgs) {
  const next = {};
  for (const [k, v] of Object.entries(pkg))
    next[k] = k in out ? out[k] : v;
  const after = JSON.stringify(next, null, " ") + "\n";
  const file = path.join(dir, name);
  if (after !== fs.readFileSync(file, "utf8")) { fs.writeFileSync(file, after); changed++; }
}
// Regenerate the index bodies from the numeric sources.
for (const e of index) e.body = composeBody(pkgs.get(`${e.id}.json`).out.body);
const indexAfter = JSON.stringify(index, null, " ") + "\n";
if (indexAfter !== indexBefore) fs.writeFileSync(indexFile, indexAfter);
console.log(`convert-measures: ${changed} package file(s) converted; ` +
  `index.json ${indexAfter === indexBefore ? "byte-identical after regeneration" : "regenerated"}`);
for (const s of stale) console.log(`convert-measures: stale index body corrected — ${s}`);
