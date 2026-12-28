// Test entry point: node tests/run.mjs  (no dependencies, Node >= 18)
// Thin runner (repo-structure Phase 3): the suites live in the
// per-area modules beside this file and share tests/harness.mjs.
// Importing them runs their tests in area order; report() then
// prints the summary and sets the exit code. scripts/check.sh
// still runs everything through this file.
import { report } from "./harness.mjs";
import "./packages.mjs";
import "./format.mjs";
import "./codec.mjs";
import "./render.mjs";
import "./editor.mjs";
import "./b43.mjs";
import "./f6.mjs";

report();
