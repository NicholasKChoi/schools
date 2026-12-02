# SCH-075 review 6

- Branch `sch-075-saved-pack-storage`, tip 453a7b4f0b260da4baf862be3ad719056acaa3e1, base `origin/main` (846ae2c). Full review (first review of this ticket; not delta mode).
- Scratch: `worktrees/review-sch-075-saved-pack-storage` (`npm ci` run there for lint, typecheck, and the unit run).

## Summary

The production code matches the M6 design's Contracts and Behavior rules, and lint and typecheck pass. I found no correctness, invariant, or convention defect. The blocking findings are all in the implementer's mutation record: the `at` hash matches, but one checked item has no row and three rows give a failing line that is not the item's own. The code and tests need no change. The fix is to re-run four breaks and correct the record.

## Blocking findings

1. `src/lib/client/saved-packs.test.ts:156` - test - `mutation-items.sh` lists the assertion `expect(localStorage.getItem(SAVED_PACKS_KEY)).toBeNull();` ("writes nothing" in the invalid-input table), and no row in any implementer report covers it. The "invalid input rows (155)" rows and the "(normalized-null / parse-failure checks dropped)" row all fail at 155 only. - Without a row, nothing shows this assertion can fail. It can: a break that writes before the early return passes 155 and fails 156. - Direction: in the mutate scratch, add `writePacks(readSavedPacks());` at the top of `savePack` (`src/lib/client/saved-packs.ts:77`, before `normalizePackName`). The stored value goes from `null` to `{"v":1,"packs":[]}` while the result is still `storage_failed`. Confirm each of the four rows fails at line 156, and record the rows.
2. `src/lib/client/saved-packs.test.ts:66` - test - The "getItem throws (64)" row gives failing line 64, the `mockImplementation` throw inside the test's setup. The item `mutation-items.sh` prints is the assertion at 66 (`expect(readSavedPacks()).toEqual([])`). - The rule takes a row whose failing line is a setup line, not the item's own, as no record. - Direction: re-run the "readSavedPacks without try/catch" break and record the failure at the item's line, 66 (the test-file frame of the thrown error), in that row.
3. `src/lib/client/saved-packs.test.ts:211` - test - The row "delete with throwing setItem: not throw (212) | ... | call at 212 (mock throw reported at 211)" uses line numbers from the earlier tip b9a3aec. At the final tip, which the record says it uses, the item is the `not.toThrow()` assertion at 211, and line 212 is a different assertion. The mock throw is at line 32 (`throwingSetItem`), not 211. - The row names another assertion's line. - Direction: re-run the "write without try/catch" break in `deleteSavedPack` at the final tip and record the failing line as 211.
4. `src/lib/client/saved-packs.test.ts:212` - test - The row "delete stored unchanged (213) | removeItem before setItem | 212/213 ..., own check 213 under the 146 break" also uses the b9a3aec layout. At the final tip, 213 is the test's closing `});` and the item is the assertion at 212. - The row cannot be matched to the item. - Direction: re-run the `removeItem`-before-`setItem` break inside the `writePacks` try (`src/lib/client/saved-packs.ts:59`) and record the failure at 212.

## Mutation record check

- `mutation-items.sh` over the full range `origin/main..453a7b4` printed `at 453a7b4f0b260da4baf862be3ad719056acaa3e1 c5cf8ef092538c59`. That equals the hash in implementer-5's Mutation checks, so the record is not stale. No acceptance-test report exists for this ticket, so every test in the diff is the implementer's.
- I checked every printed item against the table. All have a row whose failing line is the item's own, except the four in Blocking findings: 156 has no row, and 66, 211, and 212 give the wrong line.
- The "hook no cache at all" row records React's getSnapshot-must-be-cached error inside `renderHook`, with no assertion line. It stands in for the criterion 15 clause "a test fails if the snapshot function builds a new array per call". The dedicated assertion items 44 and 46 have their own rows (46 fails under "cache reset on every render"), so I accept it.

## Acceptance criteria

1. `CreateRoomRequestSchema` same inputs and issue paths: **pass**. The `schemas.test.ts` diff only adds imports and new describes; no pre-existing assertion changed. The targeted run is green (9 files, 325 passed).
2. `PromptListSchema` 0 / 1 / MAX / MAX+1, and the alias `|` path: **pass** (`schemas.test.ts:283-305`).
3. `normalizePackName` folding, limits, `NAME_MAX_LEN` gap, and the parity table (padded, multi-space, tab/newline, `ＢＯＢ`, `ﬁsh`): **pass** (`schemas.test.ts:307-337`). `foldName` is shared at `schemas.ts:123`, so the folding is not copied.
4. `SavedPackSchema` and `SavedPacksFileSchema` rejections: **pass** (`schemas.test.ts:339-369`).
5. `readSavedPacks` returns `[]` for each bad store and leaves the stored string byte-identical: **pass** (`saved-packs.test.ts:46-67`).
6. Drops invalid entries, newer duplicate, de-dup persisted on the next save or delete: **pass** (`:69-83`, `:180-185`, `:215-219`).
7. Order by `savedAt` descending, ties by name, from stored input in another order: **pass** (`:85-88`).
8. New-name append: 32-hex id, `randomUUID` stubbed and asserted uncalled, `savedAt` = `now`, `replaced: false`, distinct ids: **pass** (`:92-107`).
9. Replace by `nameKey` keeps the id and leaves one pack: **pass** (`:115-127`).
10. `too_many_packs` at the cap leaves the store unchanged; a replace at the cap is allowed: **pass** (`:129-140`). The check is `>=` (`saved-packs.ts:84`), which is correct.
11. Throwing `setItem` gives `storage_failed` with the store unchanged; invalid name or prompts give `storage_failed` and write nothing: **pass** on the code and the tests. The 156 assertion's record is missing (finding 1).
12. Fresh `{v:1, packs:[new]}` over a corrupt or `v: 2` store, and a re-read before write: **pass** (`:159-178`).
13. Delete: present, absent (no `setItem`, no notify), throwing `setItem`: **pass** on the code and the tests (`:195-213`, `:248-255`); records for 211 and 212 are findings 3 and 4. The clause "listed packs unchanged" has no assertion of its own. `readSavedPacks` derives only from the stored string, which 212 pins, and the module keeps no cache, so that assertion could not fail. The implementer deleted it for that reason, which is correct.
14. Subscribe: notified after the write for own save and delete; `storage` events for the packs key and `null` but not another key; unsubscribe stops both: **pass** (`:227-276`). Listeners run after `setItem` succeeds (`saved-packs.ts:58-65`).
15. `useSavedPacks`: server snapshot `[]`, list after save, drop after delete, same instance across re-renders, fails if a new array is built per call: **pass** (`use-saved-packs.test.tsx`; the record row for the uncached snapshot is described above).
16. Both new modules import with `server-only` throwing: **pass** (`saved-packs.imports.test.ts`).
17. Type check and lint, including the per-file shared-module rules: **pass**. I ran `npm run lint && npm run typecheck` with zero issues; `eslint.config.mjs:14-17` covers `limits.ts` and `schemas.ts`.
18. No INVARIANTS.md regressions: **pass** (below).

## Invariants touched

- **Prompts stay hidden until played** (`src/**`): holds. Saved prompts live only in this phone's `localStorage`. No room payload or server path changes, and `POST /api/rooms` takes `PromptListSchema`, which has the same rules and paths as before (`schemas.test.ts:300`).
- **One server-side matching function** (`src/**`): holds. `normalizePackName` folds pack names, not answers, and no client code compares answers.
- **Room password gates the room** (`src/lib/**`): holds. There is no new route, server action, or room read.
- **No answer shown before the reveal** (`src/app/**`, `src/components/**`): the diff does not touch these paths.

The spec-checklist items all hold. Names match the design's Contracts and Modules exactly (`SAVED_PACKS_KEY`, `SavePackResult`, `readSavedPacks`, `savePack`, `deleteSavedPack`, `subscribeSavedPacks`, `useSavedPacks`, `PromptListSchema`, `SavedPackSchema`, `SavedPacksFileSchema`, `normalizePackName`, `MAX_SAVED_PACKS`, `SAVED_PACK_NAME_MAX_LEN`). Nothing out of scope is implemented (no component, form edit, acceptance spec, or docs). No invented constants: 20, 30, and 64 come from the design. No pre-existing test was edited. The extension seams stay open, because `saved-packs.ts` is the only reader and writer of the key.

## Bot reconciliation

REPO.md has no `reviewBot` block, so this section does not apply.

## UI inspection

Not run: the diff changes no rendered UI (storage module, schemas, and a hook only).

## Non-blocking notes

- `src/lib/client/saved-packs.ts:20`: the `?? ""` fallback in `nameKeyOf` cannot be reached. A `SavedPackSchema`-valid name always normalizes, because the schema's trim and max are at least as strict as `foldName`'s.
- `src/lib/client/saved-packs.ts:76`: `savePack` does not validate a caller-supplied `now`. A negative or fractional value would be written and then dropped by the next read. The only planned caller uses the `Date.now()` default.
- `src/lib/client/saved-packs.test.ts:239-276`: four subscribe tests each open with `const onChange = vi.fn(); const unsubscribe = subscribeSavedPacks(onChange);`. That is the unit under test rather than shared fixture setup, and the storage-event cases are already a table, so this is not a convention finding.

## Coverage

- Reviewed in full: `src/lib/game/limits.ts`, `src/lib/game/schemas.ts`, `src/lib/game/schemas.test.ts` (diff), `src/lib/client/saved-packs.ts`, `src/lib/client/saved-packs.test.ts`, `src/lib/client/use-saved-packs.ts`, `src/lib/client/use-saved-packs.test.tsx`, `src/lib/client/saved-packs.imports.test.ts`.
- Compared against siblings `src/lib/client/session.ts` (storage errors swallowed in try/catch, `JSON.parse` catch shape), `src/lib/client/session.test.ts:1-15` (`beforeEach` `localStorage.clear()`, `afterEach` `restoreAllMocks`, `it.each` tables), and `src/lib/client/use-room-state.imports.test.ts:3-11` (throwing `server-only` mock, same comment). The new files follow them.
- Ran: lint and typecheck (clean), and the targeted unit tests (`src/lib/client`, `schemas.test.ts`: 9 files, 325 passed). No acceptance or browser tests were run.
- Review checklist: in Every diff, the `"use client"` file `use-saved-packs.ts` imports `react`, a type from `schemas.ts`, and `./saved-packs` (which imports `limits.ts` and `schemas.ts`), none of them server-only. The diff uses no Next.js API or request data. The App UI section does not apply (no `src/app/**` change). The Shared code section has no `next.config.ts` change.
- LESSONS.md has no entries. CONTEXT.md Key surfaces does not yet list the M6 exports; those names come from the design, which is the authoritative source for this milestone.
- Commit messages and code hold no ticket ids or factory references.

## Required fixes

- [ ] src/lib/client/saved-packs.test.ts:156 - Add a Mutation checks row for this assertion. In the mutate scratch, insert `writePacks(readSavedPacks());` as the first statement of `savePack` (`src/lib/client/saved-packs.ts:77`). The stored value goes from `null` to `{"v":1,"packs":[]}` while 155 still passes. Record the failing line 156 for each of the four rows.
- [ ] src/lib/client/saved-packs.test.ts:66 - Re-run the "readSavedPacks without try/catch" break and record the failing line as the item's own assertion line 66, not the mock's throw line 64.
- [ ] src/lib/client/saved-packs.test.ts:211 - Re-run the "deleteSavedPack write without try/catch" break at the final tip and record the failing line 211 (the `not.toThrow()` assertion). The current row cites the earlier tip's 212 and 211.
- [ ] src/lib/client/saved-packs.test.ts:212 - Re-run the `removeItem`-before-`setItem` break inside the `writePacks` try (`src/lib/client/saved-packs.ts:59`) and record the failing line 212. The current row cites the earlier tip's 212 and 213. Quote the `mutation-items.sh` `at` line again in the new report.

## Verdict

verdict: REQUEST_CHANGES
tip: 453a7b4f0b260da4baf862be3ad719056acaa3e1
text-only: no
