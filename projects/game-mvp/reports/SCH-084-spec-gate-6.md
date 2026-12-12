# SCH-084 spec-gate report 6

Ticket-lint (`--graph`, `--spec`, base `origin/main`) printed no errors or warnings.

Checked against `origin/main`:
- Grounded scope: `RevealView` in `reveal-view.tsx` and `RoundPanel` in `round-view.tsx` exist and match the ticket. `RevealView` renders `<p>Waiting for the host</p>` for every non-host viewer. `RoundPanel` renders "You joined mid-round; you play from the next round." under `!inRound`. `promptCount` and `round.index` are in the view.
- Last-round claim holds: `rules.ts:136` and `host-controls.tsx:35` both treat `index === promptCount - 1` as the last round, and advancing from it ends the game.
- Existing tests are unaffected. In `reveal-view.test.tsx`, `makeView` uses `promptCount` 5 and `roundIndex` 1 by default, and every viewer is in `round.playerIds`. In `round-view.test.tsx`, `makeView` uses `index` 2 of `promptCount` 5. The existing "RoundView mid-round joiner" test is therefore not on the last round, and its assertions stand.
- Docs: grep of `src`, `e2e`, `README.md` and `docs` finds the note text only in `round-view.tsx` and its test. No doc becomes untrue.
- Risk `standard` fits: client-only component change, no criticalPaths or strong-model trigger. Invariants are listed and not contradicted. `On merge: none` is valid. Criteria are test-observable and do not quote function names as expected behavior. No open questions. Size is about 25 LOC.

Notes (non-blocking):
- `view.round` is typed nullable, so the `RevealView` check needs a null guard. The `view.reveal === null` early return does not narrow it.
- The reveal fixture sets `reveal.roundIndex` to 1 regardless of `roundIndex`. A last-round test should set `round.index` through the `roundIndex` argument.

## Verdict
verdict: READY
