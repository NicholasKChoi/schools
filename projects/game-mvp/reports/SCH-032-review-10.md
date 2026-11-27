# SCH-032 review 10

Verdict: **APPROVE**

Branch `sch-032-host-controls-ui`, tip `c5e39991ca9833d945dfe538ac1067fa552df587`, base `origin/main`. This gate bounced this same tip in review 8, and rework 2 only adds records. So this is the text-only rework check: I confirmed that each Required fix landed and that nothing else changed.

## Tip unchanged

- The scratch (`worktrees/review-sch-032-host-controls-ui`) resolved the branch to `c5e3999`.
- The task checkout's HEAD is also `c5e3999`, and its working tree is clean.
- `git diff --stat origin/main...HEAD` lists the same 14 files that review 8 covered (639 insertions, 75 deletions).
- No code or test changed since review 8.

Review 8 ran lint, typecheck and the 320 unit tests on this exact SHA, and all were clean. I did not rerun them because the tree is byte-identical.

## Rework 2 Required fixes

Each record in `SCH-032-implementer-9.md` checked against the code and the test it names:

1. **`player-list.tsx:12`, drop `stale_state`. Credible.**
   - The `stale_state` row (`player-list.test.tsx:194`) expects `shown=false`, so it asserts `refresh` was called 1 time (`:205`).
   - With the code dropped, the code goes to `setError` instead, so `refresh` is called 0 times.
   - That matches the recorded `expected 1 times, but got 0`. The other rows do not depend on that code, which matches "1 failed, 25 passed".
2. **`player-list.tsx:33`, unconditional `refresh()` when unmounted. Credible.**
   - The failure row (`:212`) asserts `refresh` was called 0 times (`:223`).
   - The break makes it 1, which matches the recorded `+0 ... got 1`.
   - The ok row still expects 1, so only the failure row fails.
3. **`host-controls.tsx:94-95`, `refresh(); setError(...)`. Credible.**
   - The `store_unavailable` row (`host-controls.test.tsx:330`) asserts `refresh` was called 0 times (`:337`), and the break calls it once.
   - The `stale_state` row fails on its alert assertion, and the error-table tests fail on refresh counts. Both match the note that the full-file run had other failures.
4. **Notice moved below `JoinForm` (`room-screen.tsx:71-79`). Credible.**
   - The presence assertions (`:241-242`) still pass.
   - `compareDocumentPosition` then returns PRECEDING, so `position & DOCUMENT_POSITION_FOLLOWING` is 0. That gives the recorded `expected +0 to be truthy` at `:244`.
5. **`removed` kept in separate, never-cleared state, notice rendered outside the switch. Credible.**
   - After the join the gate is `active`, but the outer notice still renders.
   - `expect(notice()).toBeNull()` at `room-screen.test.tsx:252` fails, which matches the recorded line and message. (`notice` is `queryByText(/removed you/i)`, `:228`.)

Every break failed its named item on that item's own assertion. The record rule is now met for every test item the branch adds or changes.

The optional label-table change was declined for a sound reason: the `answering` row uses the `innerHTML` column to assert a non-empty render. A non-blocking note is fine to decline.

## Blocking findings

None.

## Spec gaps

None.

## Acceptance criteria

All criteria pass. The verdicts from review 8 carry forward because the code and tests are unchanged.

| # | Criterion | Verdict |
|---|-----------|---------|
| 1 | Skip, and the End buttons in answering | pass |
| 2 | End confirmation in answering | pass |
| 3 | End-early on a non-last reveal only | pass |
| 4 | Pending, disabled and error handling | pass (record gap closed by break 3) |
| 5 | Late results | pass |
| 6 | PlayerList Remove | pass (record gaps closed by breaks 1 and 2) |
| 7 | Dropped confirmation not inherited | pass |
| 8 | `player_removed` goes to join with the notice | pass (record gaps closed by breaks 4 and 5) |
| 9 | `use-room-state` terminal | pass |
| 10 | Submit `player_removed` calls refresh | pass |
| 11 | No secrets rendered, no answer comparison | pass |
| 12 | Pre-existing tests keep their assertions | pass |
| 13 | No INVARIANTS.md regressions | pass |

## Invariants touched

All hold, with no change since review 8:

- No answer shown before the reveal
- One server-side matching function
- Room password gates the room
- Prompts stay hidden until played

## Bot reconciliation

`REPO.md` has no `reviewBot` block. Skipped.

## Non-blocking notes

These are carried from reviews 6 and 8. None is required:

- `PhaseView` reuses one `PlayerList` from answering into revealed, so an open confirmation or alert carries across.
- Focus drops to `body` after Confirm, Cancel or Escape.
- The `!tooFewPlayers &&` in the advance `onClick` duplicates its `disabled` check.

## UI inspection

Not run: there is no UI delta since review 8. Review 8 also found that Playwright is not installed.

## Coverage

- I read the five named tests and the code they target:
  - `player-list.tsx` and `player-list.test.tsx:193-225`
  - `host-controls.tsx:81-96` and `host-controls.test.tsx:328-339`
  - `room-screen.tsx:48-91` and `room-screen.test.tsx:228-254`
- I confirmed the tip SHA and the clean task checkout. The full-branch review is in `SCH-032-review-8.md`.
- No mutation run (per the record rule), and no lint, typecheck or unit rerun (same SHA as review 8's clean run). No LSP tool was available.
