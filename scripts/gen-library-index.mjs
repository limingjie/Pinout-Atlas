// Regenerate the committed library/index.json from the part files
// under library/. The editor loads this index first in every setup
// (the dist build copies library/ into dist; the dist-only
// catalogue.json, generated from the same entries, is only the
// fallback — audit B6), so it must be re-run and committed
// whenever a part is added, moved or renamed. Tests fail while
// the committed copy is stale.
import fs from "node:fs"; import path from "node:path";
import { collectEntries } from "./library-index.mjs";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const entries = collectEntries(root);
fs.writeFileSync(path.join(root, "library", "index.json"),
  JSON.stringify(entries, null, 2) + "\n");
console.log(`wrote library/index.json (${entries.length} parts)`);
