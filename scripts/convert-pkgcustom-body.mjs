#!/usr/bin/env node
// F3 (2026-12-27) — pkgCustom body object conversion, the tool of
// record. In every library part file whose pkgCustom carries the
// flat bodyW/bodyL pair, the pair becomes one object at bodyW's
// position:  "body": {"w": <bodyW>, "l": <bodyL>}  (w = the FIRST
// body number, the width — the same convention as F2's package
// body). pkgCustom fields only; every other byte of every file is
// preserved (the library serializer — JSON.stringify 2-space +
// "\n" — round-trips all part files byte-identically, proven by
// this script before it writes anything, and each written file's
// diff is asserted to touch only the pkgCustom body lines).
// Tab fields need no conversion: no part file carries any (the
// F3 tab object is code-only — canonicalize + the sparse
// writer). Idempotent: files already carrying "body" are skipped.
// Run: node scripts/convert-pkgcustom-body.mjs [--dry]

import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const dry = process.argv.includes("--dry");
const root = new URL("../library/", import.meta.url).pathname;
const files = [];
const walk = (dir) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith(".json") && e.name !== "index.json") files.push(p);
  }
};
walk(root);
files.sort();

const serialize = (o) => JSON.stringify(o, null, 2) + "\n";
let converted = 0, skipped = 0;
for (const f of files) {
  const raw = readFileSync(f, "utf8");
  const part = JSON.parse(raw);
  if (serialize(part) !== raw) {
    console.error(`STOP: serializer does not round-trip ${f} byte-identically.`);
    process.exit(1);
  }
  const pc = part.pkgCustom;
  if (!pc || (!("bodyW" in pc) && !("bodyL" in pc))) { skipped++; continue; }
  if ("body" in pc) {
    console.error(`STOP: ${f} carries both "body" and the flat pair.`);
    process.exit(1);
  }
  const out = {};
  for (const k of Object.keys(pc)) {
    if (k === "bodyW") {
      const body = {};
      if (pc.bodyW != null) body.w = pc.bodyW;
      if (pc.bodyL != null) body.l = pc.bodyL;
      out.body = body;
    } else if (k !== "bodyL") out[k] = pc[k];
  }
  const next = { ...part, pkgCustom: out };
  const text = serialize(next);
  // Proof the byte diff touches ONLY the pkgCustom body lines:
  // swapping the written body block back to the flat pair must
  // reproduce the original file byte for byte.
  const block = `    "body": {\n      "w": ${pc.bodyW},\n      "l": ${pc.bodyL}\n    },`;
  const flat = `    "bodyW": ${pc.bodyW},\n    "bodyL": ${pc.bodyL},`;
  if (!text.includes(block) || text.replace(block, flat) !== raw) {
    console.error(`STOP: unexpected diff in ${f}.`);
    process.exit(1);
  }
  converted++;
  console.log(`${f.replace(root, "library/")}: bodyW ${pc.bodyW} / bodyL ${pc.bodyL} -> body {"w": ${pc.bodyW}, "l": ${pc.bodyL}}`);
  if (!dry) writeFileSync(f, text);
}
console.log(`convert-pkgcustom-body: ${converted} converted, ${skipped} skipped${dry ? " (dry run)" : ""}.`);
