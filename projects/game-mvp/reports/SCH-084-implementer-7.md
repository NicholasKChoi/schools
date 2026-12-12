# SCH-084 implementer report 7 (re-spec 1)

- Ticket SCH-084, branch `sch-084-reveal-late-joiner-note`, tip `28401b613daadc04047db6461462466517e082c2` (on top of the earlier commit 2ab0835), checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-084-reveal-late-joiner-note`.
- `checkout.sh task` reused the checkout; no `origin/<branch>` ref existed, so no own-commit check applied.

## Files touched
- `src/components/room/reveal-view.tsx`: `joinedLate` also requires `view.round !== null` (null guard) and `round.index < promptCount - 1`; "Waiting for the host" unchanged.
- `src/components/room/round-view.tsx`: the answering note renders only when `round.index < view.promptCount - 1`.
- `src/components/room/reveal-view.test.tsx`: `withLateViewer` takes a `roundIndex`; new last-round test (round before shows note, last round shows no note and still "Waiting for the host").
- `src/components/room/round-view.test.tsx`: new `RoundView late joiner on the last round` test. The existing "mid-round joiner" test is untouched.

## Tests
- `npx vitest run src/components/room`: 15 files, 344 passed. Full `npm test`: 66 files, 2122 passed, 68 skipped (pre-existing skips).
- Invariants encoded: the note shows only for a player outside `round.playerIds`, in `revealed`, before the last round. The last round still shows the waiting line. The answering last-round view keeps the prompt and has no form.
- No acceptance spec added or edited. No pre-existing test edited.

## Doc claims
- The sentence in `reveal-view.tsx`, "You joined after this round started; you play from the next round.", is shown only under `joinedLate`. That requires phase `revealed`, a player viewer, outside `round.playerIds`, and `round.index < promptCount - 1`.
- No comments or docs added.

## Bug regression at base
- Base `43e18e9`: I checked the two source files out at the base inside the mutate scratch and ran both test files there. I did not make a separate `regress-` scratch. The three new tests failed:
  - `reveal-view.test.tsx:329` (no note text rendered)
  - `reveal-view.test.tsx:337`
  - `round-view.test.tsx:422` (note shown on the last round)
- Reset afterwards; the scratch matched HEAD.

## Mutation checks
`at 28401b613daadc04047db6461462466517e082c2 a970140f31e95443` (re-run at the final tip: same hash). The checks ran in the `mutate-SCH-084` scratch, provisioned with `npm ci` through `run.sh`. `tree-record.sh` on the task checkout before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, with an empty status listing. The scratch was removed.

| Item (file:line) | Break | Failing line |
|---|---|---|
| reveal-view.test.tsx:322 test (claim: shows note) | `round !== null` changed to `=== null` in `reveal-view.tsx` joinedLate | reveal-view.test.tsx:329 |
| reveal-view.test.tsx:322 (claim: still shows waiting) | `joinedLate ? null : <p>Waiting...` | reveal-view.test.tsx:330 |
| reveal-view.test.tsx:324 | players list not extended with the late viewer | reveal-view.test.tsx:324 |
| reveal-view.test.tsx:325 | late viewer pushed into `round.playerIds` | reveal-view.test.tsx:325 (326 after the added line) |
| reveal-view.test.tsx:329 | as the first row | reveal-view.test.tsx:329 |
| reveal-view.test.tsx:330 | as the second row | reveal-view.test.tsx:330 |
| reveal-view.test.tsx:333 test (claim: last round shows no note) | `<` changed to `<=` (off-by-one alternative) | reveal-view.test.tsx:342 |
| reveal-view.test.tsx:333 (claim: only waiting on the last round) | waiting line hidden when `round.index === promptCount - 1` | reveal-view.test.tsx:343 |
| reveal-view.test.tsx:333 (claim: round before shows note) | `round === null` in joinedLate | reveal-view.test.tsx:337 |
| reveal-view.test.tsx:335 | fixture `promptCount` 4 | reveal-view.test.tsx:335 |
| reveal-view.test.tsx:337 | as the claim row above | reveal-view.test.tsx:337 |
| reveal-view.test.tsx:342 | `<=` | reveal-view.test.tsx:342 |
| reveal-view.test.tsx:343 | waiting hidden on last round | reveal-view.test.tsx:343 |
| reveal-view.test.tsx:353, row "player in the round" | `includes(...) !== undefined` (note for all) | reveal-view.test.tsx:353 |
| reveal-view.test.tsx:353, row "the host" | role check becomes `role === "player" ? ... : true` | reveal-view.test.tsx:353 |
| reveal-view.test.tsx:353, row "ended" | phase condition dropped | reveal-view.test.tsx:353 |
| round-view.test.tsx:414 test (claim: earlier round shows note) | note guard replaced with `false &&` | round-view.test.tsx:416 |
| round-view.test.tsx:414 (claim: not on last round) | guard replaced with `true &&` (base behavior) | round-view.test.tsx:422 |
| round-view.test.tsx:416 | `false &&` | round-view.test.tsx:416 |
| round-view.test.tsx:421 | prompt heading removed | round-view.test.tsx:421 |
| round-view.test.tsx:422 | `true &&` | round-view.test.tsx:422 |
| round-view.test.tsx:423 | `inRound` forced true on the last round (form renders) | round-view.test.tsx:423 |

## Codegen, build, lint
- No codegen is set.
- `npm run build`: passes.
- `npm run lint && npm run typecheck`: clean.
- Working tree clean after the commit.

## Invariant check
- No answer shown before the reveal, one server-side matching function, and prompts stay hidden are all unchanged. Only a note's visibility changed, and the view payload and server are untouched.

## Unverified assumptions added
none

## Defects fixed in code this ticket changes
- The reveal note and the answering note both showed on the last round, where no next round exists. Both are fixed and tested.

## Out-of-scope findings
none

## Verdict
verdict: needs_review
tip: 28401b613daadc04047db6461462466517e082c2
