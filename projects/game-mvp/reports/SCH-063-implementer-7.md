# SCH-063 implementer report 7 (rework 1)

- Ticket SCH-063, branch `sch-063-report-card`, tip `1be48244d5bb6e4675b3e7b7ac96d3f375684ead` (unchanged), checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-063-report-card`.
- `checkout.sh task` reused the checkout at the same tip; the branch has no `origin/<branch>` ref, so the own-commit check is skipped by rule.
- All six Required fixes asked for a recorded failing break, or deletion of the assertion. Each break failed on its own assertion, so no assertion was deleted and no file changed. No new commit.

## Files touched

None. No production or test file changed; the rework is the mutation record below.

## Tests run

Only the targeted vitest runs inside the scratch (listed in the tables). No test, doc, or comment was added or changed, so there are no doc claims, pinned outputs, or pre-existing test edits. Lint, build, and full-suite results from report 5 stand, since the tree is byte-identical (same `tree-record.sh` hash).

## Mutation checks

`mutation-items.sh` at `at 1be48244d5bb6e4675b3e7b7ac96d3f375684ead 38da5932c630afca`, the same hash as report 5 and as the review's run, both before and after. Every other row of report 5's table stands unchanged.

Breaks ran in the `mutate-sch-063` scratch. `tree-record.sh` of the task checkout before and after printed `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` (clean listing both times; they match). Provisioning in the scratch: `npm ci` through run.sh. Each break was reset with `git checkout -- src` and `git diff --exit-code` before the next.

New rows for the six Required fixes:

| Item | Break | Failing line |
|---|---|---|
| fish-tally.test.tsx:36 | fish-tally.tsx:8 `Math.min(count, cap)` replaced by `count` (`Math.max(0, count)`) | fish-tally.test.tsx:36, "expected 13 to have a length of 6" |
| fish-tally.test.tsx:63 | fish-tally.tsx:18 `color={((color + 1) % 5) as FishColor}` | fish-tally.test.tsx:63, `var(--f2)` vs `var(--f1)` |
| fish-tally.test.tsx:80 | fish-tally.tsx:14 `minHeight: drawn === 0 ? LINE_HEIGHT_PX : undefined` | fish-tally.test.tsx:80, "" vs "12px" (both rows 7 and 13; :78 passes) |
| summary-view.test.tsx:172 | summary-view.tsx `ranked.map((p, i)`, `isViewer={myId !== null && i === 0}` | summary-view.test.tsx:172, no "you" in Bob's row (:171 passes, one pill on Cy's row) |
| superlatives.test.ts:19 | superlatives.ts:7 below MIN_PLAYERS return empty `mostSchooled` and every player id in `teachersPet` | superlatives.test.ts:19, 2 vs 0 (the two-players row) |
| superlatives.test.ts:47 | superlatives.ts:3 `MIN_PLAYERS = 6` | superlatives.test.ts:47, 0 vs > 0 |

Corrected `superlatives.test.ts:12-19` row (replaces report 5's "fail :18, :19"):

| Item | Break | Failing line |
|---|---|---|
| superlatives.test.ts:12-18, rows two players, three equal, three on 0 | `MIN_PLAYERS = 2` (two players: mostSchooled size 1) | :18, "expected 1 to be 0" |
| superlatives.test.ts:12-18, rows three equal, three on 0 | drop `if (most === least) return none` (size 3) | :18, "expected 3 to be 0" |
| superlatives.test.ts:19 | the break in the table above | :19 |

## Codegen, build, lint

Not rerun: no file changed since report 5 (build, lint, typecheck passed there at this tip).

## Invariant check

Unchanged from report 5: all adjacent invariants upheld.

## Unverified assumptions

None added.

## Out-of-scope findings

None new. Report 5's note on the load-sensitive `service.test.ts` timeout stands.

## Verdict

verdict: needs_review
tip: 1be48244d5bb6e4675b3e7b7ac96d3f375684ead
