# B43 fixtures

The fixture set the gate asserts over (PLAN §2): a small set covering
every feature, instead of a whole-corpus sweep. The corpus loops
retire to `tests/audit/` in Phase 2; until then they also remain in
the existing suites — no assertion is deleted by Phase 1.

- `real-parts.txt` — the pinned real library parts (8). Adding a
  line is a deliberate, reviewed act.
- `pinned-packages.txt` — the pinned real packages (10). Registry
  ids: the plan's "SOIC-8" is registry id `SOP-8`, "TO-92" is
  `TO-92-3`.
- `parts/` — synthetic part fixtures (SYN-MAX, SYN-EP, SYN-MARKUP,
  SYN-IMAGE), in v1 written form, generated through the app's own
  canonicalize/serialize code path and verified by round-trip.
- `packages/` — synthetic pkgCustom fixtures (SYN-CUSTOM-QUAD with
  signed offsets crossing zero and a placed EP; SYN-CUSTOM-HDR,
  a 2-row header custom).
- `golden/render-hashes.json` — SHA-256 hashes for the canonical
  set ONLY (amendment A4): synthetic fixtures at step 0, chart +
  footprint preview. Regenerate only for an intended output change:
  `node tests/run.mjs --update-golden`, and name the change in the
  commit.

Coverage: the full feature → fixture → test matrix is §3 of the
B43 plan (`~/workspace/pa-b43/records/PLAN.md` outside the repo;
Phase 5 lands it in the repo with the rest of the test docs).
