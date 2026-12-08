# Comment draft for NicholasKChoi/code-factory#289 (engine, high; evidence for an open issue, not a new issue)

More evidence from game-mvp's M6 window (2026-12-01 to 12-08, state 9a9c545..66dba35). #289 is still open, so the implementer's handoff still has no script check. Three of the window's five rework sections were mutation-record bookkeeping. Review caught every one, and each cost one review run plus one implementer run. The code needed no change in any of them:

- **SCH-075 Rework 1** (`reports/SCH-075-review-6.md`, all four fixes):
  - `saved-packs.test.ts:156` had no row. That is `missing`.
  - `:66` recorded the mock's throw line `:64` as the failing line. That is `not-own`. `SCH-075-implementer-5.md` says it chose the stack's first frame on purpose: "the stack's first frame is the mock's throw line; the item's own call line is named in that row".
  - `:211` and `:212` cited an earlier tip's line numbers, after a split test moved them. That is `not-own`.
- **SCH-076 Rework 1** (`SCH-076-review-8.md`, one of four fixes): the break for `saved-pack-list.test.tsx:58` recorded only `:59`. That is `not-own`.
- **SCH-078 Rework 2** (`SCH-078-review-10.md`, whole section): the rework inserted an assertion at `create-room-form.test.tsx:1510`, inside a test that already had rows. `SCH-078-implementer-9.md` re-ran `mutation-items.sh` but not the breaks. It reasoned that "every assertion after 1510 moved down one line ... that table's rows stand with line numbers +1 from 1511 on". Review sent it back only to re-run three breaks. `SCH-078-implementer-11.md` reads "no change; mutation rows re-run".
  - The quoted `at` hash matched the tip, so a whole-record `stale` check passes this case. The renumbered rows also match the fresh item lines, so `missing` passes it too.
  - Only a per-entry stamp catches it. The structured record from the comment above would need each entry's `at` to be the test-file state its break ran at. `check` then flags an entry whose test (the enclosing `it`/`test` block) changed after that stamp.

`missing` and `not-own` alone would have stopped SCH-075 R1 and SCH-076's `:58` row at the implementer. The per-entry stamp also stops SCH-078 R2. That rework cost review-10 and implementer-11, and its 20:59 review ended the pass at the context cap (`run-20261201-202810.md`).

Review stayed the largest gate after the manager: 9 runs, $8.07, 29.2% of the window's drive cost.

Confidence: high. This repeats after #215 and 8fca6a7 across three tickets in this window, and the check is mechanical.
