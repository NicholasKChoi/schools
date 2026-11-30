# SCH-062 implementer 9 (Rework 2)

- Ticket SCH-062, branch `sch-062-lobby-tank-water-line`, tip `b6d3b998ef27b42d98e9a8dbac2393f2101a5ba4`, checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-062-lobby-tank-water-line`. Base `main`. Corrective pass on the existing branch (checkout reused as-is, tip was ccb4528; no checkout.sh sync was needed, only a one-commit addition).

## Files touched

- `e2e/look-lobby-round.spec.ts:120` - test renamed to exactly "the rotating line advances with no preference and stops advancing once reduced motion is set". Body unchanged. No production file touched.

## Checklist status

- [x] :102 - failing break recorded (below).
- [x] :120 - renamed, rows :129, :132, :134, :138 re-recorded under the new hash.

## Tests run

- `npm run lint && npm run typecheck`: clean.
- `npm test`: 55 files passed, 1798 passed, 63 skipped.
- Acceptance spec `e2e/look-lobby-round.spec.ts` (edited): `npx playwright test e2e/look-lobby-round.spec.ts --reporter=line` via run.sh, 8 passed.
- Build not rerun: no source changed.
- Not a Bug ticket; no base regression run.

## Doc claims

- The new test name only. Each half is pinned: the line advances (:132, :134) and stops once reduced motion is set (:138). It no longer claims the 8 s period or the first line; the unit test pins those.

## Mutation checks

`mutation-items.sh` line: `at b6d3b998ef27b42d98e9a8dbac2393f2101a5ba4 78fa0af882d5f2e7` (same at the final tip; no test file changed after it).

Breaks ran in the `mutate-sch-062` scratch (branch tip, provisioned with `npm ci` and `npx playwright install chromium`; no codegen set), each reset with `git checkout -- .` and `git diff --exit-code`. Rows for the changed lines:

| Item | Break | Failing line |
|------|-------|--------------|
| e2e/look-lobby-round.spec.ts:102 | `src/components/room/lobby-tank.tsx:28` `players.slice(0, MAX_FISH)` -> `players.slice(1, MAX_FISH)` (no fish for a single player) | look-lobby-round.spec.ts:102 |
| e2e/look-lobby-round.spec.ts:120 (test, name claims advance and stop) | same as the :129 break; the `ROTATE_MS` and `prefersReducedMotion` breaks below cover the two claims | :129, :132, :138 |
| e2e/look-lobby-round.spec.ts:129 | `lobby-tank.tsx:74` `useState(0)` -> `useState(1)` | look-lobby-round.spec.ts:129 |
| e2e/look-lobby-round.spec.ts:132 | `lobby-tank.tsx:8` `ROTATE_MS` 8_000 -> 20_000 (rejected alternative: a different period) | look-lobby-round.spec.ts:132 |
| e2e/look-lobby-round.spec.ts:134 | `lobby-tank.tsx:79` `% LINES.length` -> `% 2` (wraps after the second line) | look-lobby-round.spec.ts:134 |
| e2e/look-lobby-round.spec.ts:138 | `lobby-tank.tsx:78` delete the `if (prefersReducedMotion()) return;` check | look-lobby-round.spec.ts:138 |

Every other item `mutation-items.sh` prints (the full list against main) is on a line whose text did not change in this pass; its row stays as recorded in reports 5 and 7 and verified by review 8. Only the :120 line text changed, which is what moved the hash.

Task checkout `tree-record.sh` before and after: status listing empty both times, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match). Scratch removed.

## Codegen, build, lint

No codegen set. Lint and typecheck clean. Build not rerun (no source change).

## Invariant check

No production or payload change; all adjacent invariants upheld as in review 8.

## Unverified assumptions added

None.

## Out-of-scope findings

From review 8: `src/components/room/player-list.tsx:48` breaks "you" as "yo/u" beside a 20-character name at 375 px. Not touched here.

## Verdict
verdict: needs_review
tip: b6d3b998ef27b42d98e9a8dbac2393f2101a5ba4
