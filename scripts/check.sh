#!/bin/sh
# Pre-push harness: build-stamp drift check, syntax-check every JS
# file, then run tests.
# After changing anything under js/ or css/style.css, regenerate the
# stamp first (node scripts/stamp.mjs) — the check below fails on a
# stale stamp, by design (see scripts/stamp.mjs).
set -e
cd "$(dirname "$0")/.."
node scripts/stamp.mjs --check
for f in js/*.js js/editor/*.js tests/*.mjs; do node --check "$f"; done
node tests/run.mjs
