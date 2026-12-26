// Library format converter (format rollout 2026-12-25): re-emit
// every library part file through the current writer and regenerate
// library/index.json. Content-agnostic by construction — each file
// is parsed with the current reader (which accepts the pre-rollout
// object forms) and written with the current sparse pipeline, so a
// conversion changes representation only; the rollout's proofs
// (state-identity over parseJsonV1 before/after) are what certify
// that, and this script is kept as the format-migration tool of
// record for any future conversion of the same shape.
//
// Usage: node scripts/convert-library.mjs [root]   (default: repo root)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(process.argv[2] ||
  path.join(path.dirname(new URL(import.meta.url).pathname), ".."));
const { parseJsonV1, jsonV1Text } =
  await import(pathToFileURL(path.join(root, "js", "format.js")));
const { collectEntries, libraryFiles } =
  await import(pathToFileURL(path.join(root, "scripts", "library-index.mjs")));

const files = libraryFiles(root);
let changed = 0;
for (const rel of files) {
  const f = path.join(root, rel);
  const before = fs.readFileSync(f, "utf8");
  const after = jsonV1Text(parseJsonV1(before));
  if (after !== before) { fs.writeFileSync(f, after); changed++; }
}
const entries = collectEntries(root);
fs.writeFileSync(path.join(root, "library", "index.json"),
  JSON.stringify(entries, null, 2) + "\n");
console.log(`root=${root} files=${files.length} rewritten=${changed} index entries=${entries.length}`);
