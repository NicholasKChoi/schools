# SCH-023 review 15 (delta)

Verdict: **APPROVE**

Scratch: review-sch-023-fun-phrase-per-schooled-group at a18874f. Delta mode against the tip that review 11 found correct, 6c84668: `git diff 6c84668..a18874f` has one commit and one file, `src/lib/game/match.test.ts` (+7/-6). No production code changed. The other test files on the branch (`phrases.test.ts`, `service.test.ts`, `server-only-boundary.test.ts`, `reveal-view.test.tsx`) are byte-identical to 6c84668, so none was weakened.

## Blocking findings

None.

## Rework 1 Required fixes

| Fix | Met | Evidence |
|---|---|---|
| Record a break that fails "is identical across calls" | yes | implementer-14: `phrases.ts:55` changed to a `Math.random` pick, which failed the `compute()` vs `compute()` toEqual. The test is unchanged since 6c84668, so the break still applies. |
| Two breaks at `match.ts:95` that fail "differs between rooms and between rounds" | yes | The test was rewritten as a two-row `it.each` at `match.test.ts:296-303`. Each row asserts that `entries[0]` (p1, group 0) and `entries[5]` (p6, the no-answer run) each take more than one phrase over 20 values. Recorded breaks: `match.ts:95` with a fixed room id fails the room row; `match.ts:95` with round 0 fails the round row; `match.ts:104` with a fixed room id fails the room row; `match.ts:104` with round 0 fails the round row. That gives one break for each of the 2 rows x 2 assertions. A :95 break can only move `entries[0]` and a :104 break only `entries[5]`, so each failure is on its own assertion. The implementer also reports that the old form did not fail under the :95 breaks, which is why it was rewritten. |
| Remove the throw at `phrases.ts:54` and record the failure | yes | implementer-14: throw deleted, and "rejects an empty list" failed. |
| One break per row and per list in the `phrases.test.ts` list tests, including SCHOOLED K2 and a single-entry SCHOOLED | yes | implementer-14 names the list for each break. "has several entries": single, blank, and duplicate entries for SCHOOLED and for REJECTED, which covers the three assertions per list. "has no entry containing %s": K2, Lhotse, and a:0 for each list, each failing its own row. The line ranges cited (SCHOOLED 4-15, REJECTED 19-26) match `phrases.ts`. |

## Acceptance criteria

The delta re-checks no criteria: the ticket has none tagged `(rework 1)`, and Rework 1 asked only for mutation-record items. Review 11 found every criterion passing at 6c84668, and no production code changed since. Criterion 3 (the pick depends on room, round, and group) is now also covered at the `computeReveal` level by the rewritten test, separately for the group pick and the no-answer pick.

## Invariants

The delta touches only a test, so no invariant is affected. All four listed invariants hold, as review 11 found.

## Lint and tests

- `npm run lint && npm run typecheck` in the scratch: clean.
- `npx vitest run src/lib/game/match.test.ts src/lib/game/phrases.test.ts`: 2 files, 52 tests passed.
- I ran no mutations, as this gate requires.

## Review bot

Skipped: `REPO.md` has no `reviewBot` block.

## Conventions

The row table of `[name, (i) => ...]` tuples with a `%s` title matches the sibling table at `phrases.test.ts:69-73`. The test reuses the describe's `compute` helper. No LESSONS entries, no exemplars, and no REVIEW.md.

## UI inspection

Not run: the delta changes no UI.

## Non-blocking notes

- `match.test.ts:301-302` reads `entries[0]` and `entries[5]` by position. The order is pinned by the first test in the describe (`match.test.ts:281-283`). If the order changed, `entries[5].phrase` could become `undefined` for every run, and the size assertion would then fail loudly rather than pass silently. No change needed.

## Coverage

- Reviewed: the full delta (`match.test.ts`), plus `match.ts:70-113`, `phrases.ts`, and `phrases.test.ts`, read for context and to check the mutation record.
- Read: implementer report 14 and review 11.
- Not run: acceptance and browser tests (no harness, and the delta has no UI).
