#!/bin/sh
# Pre-push harness: syntax-check every JS file, then run tests.
set -e
cd "$(dirname "$0")/.."
for f in js/*.js js/editor/*.js tests/*.mjs; do node --check "$f"; done
node tests/run.mjs
