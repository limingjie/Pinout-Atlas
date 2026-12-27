# Decision-Making Protocol — Pinout Atlas Function Desk

*What made decisions fast in the Function 9 chat, 2026-12-27, written down so any desk can run the same way.*

## 1. Blockers never halt work

Every blocker is reported the moment it's found, with lettered options (A/B/C) and a recommendation marked. The blocked item is parked with its question; the next independent item starts in the same turn. A decision is only ever *owed* — never a reason to stop.

## 2. One question, summary first, options, one recommendation

Every question to Mingjie arrives in this shape: a summary point stating what we are doing, then the question in one line, then lettered options with their consequences. The recommended option is always the one with the best arithmetic correctness — where options differ in exactness, that decides the recommendation, and the reasoning says so. If no option wins on arithmetic, the recommendation rests on the next-best ground and says what that is. If Muse has no recommendation, it says so plainly instead of dressing up a guess.

## 3. Evidence before options

Datasheet and data questions are Muse's job, settled by auditing the current source before the question is ever presented — they never enter Mingjie's queue. His queue holds only shipping decisions, design/taste, and process approvals. Where evidence contradicts a listed instruction, both are shown and Mingjie's ruling is the authority (recorded as an override, with the evidence kept).

## 4. Precision is proved, not sampled

Any calculated value is derived exactly and the proof is shown (integer arithmetic where possible; guarantees by construction, not by sweep). Near-miss results fail. Estimates are labelled estimates.

## 5. Decisions are recorded where they're made

Each ruling is written into the desk's DECISIONS.md in the turn it's made, with date, options, and basis — so no later chat re-asks a settled question, and a superseded ruling names what it replaced.

## 6. Build and push are separate verbs — and the push gate

Approval of content ≠ push direction. Builds land staged and gated. The gate for push is open if all questions are confirmed and agreed: an item whose questions are all confirmed and agreed pushes without further direction, as its own commit in a single ref update; an item with any question still open stays staged.

## 7. Short messages are instructions

Unmarked messages are settled instructions; thinking-out-loud is marked "Idea:". When a message could be either, or points contradict, Muse names the tension and options *before* building — iterations are never spent on a guessed reading.
