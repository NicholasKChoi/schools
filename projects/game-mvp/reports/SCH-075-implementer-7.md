# SCH-075 implementer report 7 (Rework 1)

- Ticket: SCH-075, branch `sch-075-saved-pack-storage`, base `origin/main`
- Tip: 453a7b4f0b260da4baf862be3ad719056acaa3e1 (unchanged; no code or test change, per the Rework)
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-075-saved-pack-storage

## Rework checklist

- [x] saved-packs.test.ts:156 - row added below (fails at 156 for all four rows).
- [x] saved-packs.test.ts:66 - re-run, failing line recorded as 66.
- [x] saved-packs.test.ts:211 - re-run at the final tip, failing line 211.
- [x] saved-packs.test.ts:212 - re-run, failing line 212.

## Files touched

None. The branch tip is unchanged.

## Tests run

No test file changed. The four breaks ran `npx vitest run src/lib/client/saved-packs.test.ts` in the scratch. The unbroken file passed in implementer-5 (9 files, 325 passed) and the tip is the same.

## Doc claims

None added or changed.

## Mutation checks

`mutation-items.sh` at the final tip: `at 453a7b4f0b260da4baf862be3ad719056acaa3e1 c5cf8ef092538c59`. This equals the hash in implementer-5's table and review-6's check, so all other rows of implementer-5's table stand. The four rows below replace or add to it.

Checks ran in the `mutate-SCH-075` scratch (created with `checkout.sh scratch`, provisioned with `npm ci` via run.sh, codegen not set). `tree-record.sh` on the task checkout before and after: empty status listing and hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times; the two match. Each break was reset with `git checkout -- .` and `git diff --exit-code` before the next.

| item | break (file:line, change) | failing line |
|------|---------------------------|--------------|
| saved-packs.test.ts:156 `getItem(...)).toBeNull()`, row "a blank name" | saved-packs.ts:77, `writePacks(readSavedPacks());` as first statement of `savePack` (store goes from null to `{"v":1,"packs":[]}`; the result stays `storage_failed`) | 156 |
| 156, row "a name over the limit" | same break | 156 |
| 156, row "an empty prompt list" | same break | 156 |
| 156, row "an invalid prompt" | same break | 156 |
| saved-packs.test.ts:66 `expect(readSavedPacks()).toEqual([])` ("returns [] when getItem throws") | saved-packs.ts:50-54, `readSavedPacks` without try/catch | 66 (stack: mock throw at 64, then the test frame 66:12; 66 is the item's own call) |
| saved-packs.test.ts:211 `expect(() => deleteSavedPack("id-A")).not.toThrow()` | saved-packs.ts:58-62, `writePacks` `setItem` without try/catch | 211 (211:47) |
| saved-packs.test.ts:212 `expect(getItem(...)).toBe(raw)` | saved-packs.ts:59, `localStorage.removeItem(SAVED_PACKS_KEY)` before `setItem` inside the try | 212 (212:51) |

The 156 break also failed 132, 190, 236 (other items, listed for completeness); the failing-line cell for each 156 row is 156 itself.

## Codegen, build, lint

Not re-run: no source or test file changed since implementer-5 (build passes, lint and typecheck zero issues there).

## Invariant check

Unchanged from implementer-5; no code touched.

## Unverified assumptions added

None.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: 453a7b4f0b260da4baf862be3ad719056acaa3e1
