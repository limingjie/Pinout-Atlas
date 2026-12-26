// Shared library catalogue shaping: one entry per curated part file
// under library/<category>/<family>/<PART>--<PKG>.json. Used by
// scripts/gen-library-index.mjs (writes the committed library/index.json
// the editor loads locally) and scripts/build-library.mjs (dist
// catalogue.json + part pages), so both always agree.
import fs from "node:fs"; import path from "node:path";
import { parseJsonV1 } from "../js/format.js";

export const slug = s => String(s).replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Every part file under library/, repo-relative with "/" separators,
// sorted. The committed index itself is not a part.
export function libraryFiles(root) {
  const out = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".json") && e.name !== "index.json") out.push(p);
    }
  })(path.join(root, "library"));
  return out.sort().map(p => path.relative(root, p).split(path.sep).join("/"));
}

// Entries in menu order: sorted by part name (natural, case-insensitive
// at the call sites that display them; the index itself sorts plainly).
// Part page: part/<slug>/ — when two files share a part name, the slug
// gains the package so no page overwrites another (existing unique
// names keep their current URLs).
export function collectEntries(root) {
  const raw = libraryFiles(root).map(rel => {
    const state = parseJsonV1(fs.readFileSync(path.join(root, rel), "utf8"));
    // Category is the folder; family is meta (board/ folders are named
    // for the vendor — arduino, raspberry-pi — while the family lives
    // in meta.family: uno, gpio).
    return { state, rel, category: rel.split("/")[1] };
  });
  const bySlug = new Map();
  for (const r of raw) {
    const base = slug(r.state.part);
    if (!bySlug.has(base)) bySlug.set(base, []);
    bySlug.get(base).push(r);
  }
  const entries = raw.map(r => {
    const base = slug(r.state.part);
    const pageSlug = bySlug.get(base).length > 1
      ? slug(`${r.state.part} ${r.state.pkg}`) : base;
    return {
      part: r.state.part, pkg: r.state.pkg,
      layer: r.state.meta?.layer || "Community",
      vendor: r.state.meta?.vendor || "", family: r.state.meta?.family || "",
      category: r.category, url: r.rel, page: `part/${pageSlug}/`,
      // Index entries carry spec as an array of lines, the same
      // form as the part files (format rollout 2026-12-25).
      spec: r.state.spec ? r.state.spec.split("\n") : [],
    };
  });
  entries.sort((a, b) => a.part.localeCompare(b.part, undefined, { numeric: true }));
  return entries;
}
