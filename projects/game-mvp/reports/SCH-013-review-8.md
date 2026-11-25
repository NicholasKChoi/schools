# SCH-013 review 8

- Ticket: SCH-013 (game service rounds), Feature, risk high
- Branch: `sch-013-game-service-rounds`, tip `65b82bb5bb50d6454692633e78923675653590da`, base `origin/main`
- Mode: delta review of `ffd102d..65b82bb`. I bounced `ffd102d` in review 6. Rework 1 is mostly text and setup, but one fix (helpers) is a code change, so I reviewed the whole delta and re-checked the branch's test files against the Bar.
- Implementer report: `SCH-013-implementer-7.md` (record), with `SCH-013-implementer-5.md` as the earlier record

## Verdict: APPROVE

## Blocking findings

None.

## Required fixes from review 6

| Fix | Landed | Evidence |
|---|---|---|
| Break for the `expectGameError(call(r), code)` line (old :1040, now :1049) | yes | implementer-7 break A: `not_host` check at `service.ts:407-409` deleted. Only the "a player's advance" row fails, at `:1049`, with "expected null to be an instance of GameError". That is the assertion itself, not the snapshot line. |
| Break for the post-close stored-doc check at :504 | yes | implementer-7 break B: `swapRoom` at `service.ts:309` replaced with `true`. Both rows fail at `:504:48` ("expected { version: 2 } to deeply equal { version: 3 }"). |
| Rename to `"%s gives %s and leaves the doc and the reveal unchanged"` | yes, verbatim | `service.test.ts:1042`. `snapshot` (`:638-641`) returns exactly the doc and the current round's reveal, so the name now matches the assertions. |
| `revealFirstRound(r)` and `playToEnd(r)` helpers used in the 7 blocks, no assertion changed | yes | Helpers are at `:608-620`. They are used at `:704`, `:712`, `:1099`, `:1107`, `:1114`, `:1149`, and `:1184`. `playToEnd` repeats the removed sequence line for line. The diff `ffd102d..HEAD` changes only setup lines, the one test name, and the helper definitions. No `expect` line changed. The only remaining literal `answer(r, r.ann, "a0")` is inside the helper. |

The change touches nothing else: `git diff ffd102d..HEAD` covers `service.test.ts` only (+22/-21). `service.ts` is unchanged since the code I approved in review 6.

## Spec gaps

None.

## Acceptance criteria

The ticket has no criteria tagged `(rework 1)` or `(respec N)` beyond those review 6 already checked. `service.ts` did not change, so every verdict from review 6 still stands (criteria 1-17 pass). Two items were open in review 6:

- Criterion 4: the `:504` item is now recorded (break B). Pass.
- Criterion 10: the `:1049` item is now recorded (break A), and the name no longer overclaims. Pass.

## Invariants touched

`service.ts` is unchanged, so review 6's conclusions still hold:
- One server-side matching function: holds.
- No answer shown before the reveal: holds.
- Prompts stay hidden until played: holds.
- Room password gates the room: holds.

## Mutation-record check (delta)

- New items in the delta: the renamed test (no new assertion) and the two setup helpers (setup only, no assertions).
- Breaks C-L in implementer-7 re-run the recorded breaks against every block that now uses a helper. Each still fails on its own assertion, for example G fails `:718` (`ended` precondition through `playToEnd`) and `:1199`. So moving the setup did not turn any precondition dead.
- Breaks A and B close review 6's two missing items. I ran no mutations.

## Test files across the branch

`git diff origin/main...HEAD` touches one test file, `src/lib/game/service.test.ts`. The delta weakened or deleted no test. Every assertion that review 6 checked against the Bar is unchanged.

## Linter

I ran `npm run lint` and `npm run typecheck` in the review scratch: both clean. I also ran `npx vitest run src/lib/game/service.test.ts`: 103 passed.

## Review bot

Skipped: `REPO.md` has no `reviewBot` block. There is nothing to reconcile.

## Non-blocking notes

- `service.test.ts:620-621`: there is no blank line between the closing brace of `playToEnd` and `const storeAnswer`. The other function helpers in the file have a blank line between them. This is cosmetic, and lint does not flag it.
- The review 6 notes on the `finalizeRound` doc comment (`service.ts:292-296`) and the `SWAP_ATTEMPTS` comment (`:61`) are still open. They are optional.

## UI inspection

Not run: the diff changes no UI.

## Coverage

- Reviewed: the delta `ffd102d..65b82bb` in full, the helper definitions and all 7 call sites, `snapshot`, the `:495-507` and `:1033-1051` tests, ticket Rework 1, implementer-7, and review 6.
- Checklist and lessons: the REPO.md Review checklist has nothing that applies to a test-only delta. LESSONS.md has no entries.
- Not re-reviewed: `service.ts`, which is unchanged since review 6 approved it.
