# SCH-075 review 8

- Branch `sch-075-saved-pack-storage`, tip 453a7b4f0b260da4baf862be3ad719056acaa3e1, base `origin/main` (846ae2c). Full review, as the manager asked. The tip is the same one review-6 bounced; only the mutation record changed (implementer-7).
- Scratch: `worktrees/review-sch-075-saved-pack-storage`. I ran `npm ci` there for lint, typecheck, and the targeted unit run.

## Summary

The code matches the M6 design's Contracts and Behavior rules. Lint and typecheck are clean. The mutation record is now complete: every item `mutation-items.sh` prints has a row whose failing line is the item's own. I found no blocking findings.

## Blocking findings

None.

## Mutation record check

- `mutation-items.sh` over the full range `origin/main..453a7b4` printed `at 453a7b4f0b260da4baf862be3ad719056acaa3e1 c5cf8ef092538c59`. That equals the hash in implementer-7's Mutation checks, the newest implementer report. No acceptance-test report exists for this ticket, so every test in the diff is the implementer's, and the rows of implementer-5 and implementer-7 together make up the record.
- I checked all 95 printed items against the two tables. Each has a row whose failing line is the item's own. Review-6 found four gaps, and implementer-7 closes each one:
  - `saved-packs.test.ts:156`: all four rows fail at 156 under `writePacks(readSavedPacks());` placed at the top of `savePack`.
  - `:66`: fails at 66 with `readSavedPacks` stripped of its try/catch.
  - `:211`: fails at 211 with `writePacks` stripped of its try/catch.
  - `:212`: fails at 212 with `removeItem` placed before `setItem` inside the try.
- The import-test items (`saved-packs.imports.test.ts:11/14/17/20`) are covered by the `import "server-only"` break, which fails each test, and by export renames, which fail at 14 and 20. Every table row is covered by a break that fails its own line:
  - `schemas.test.ts:290`: 4 rows; `:316`: 5 rows; `:335`: 5 rows; `:357`: 13 rows; `:367`: 3 rows.
  - `saved-packs.test.ts:58/59`: 5 rows; `:155/156`: 4 rows; `:166`: 2 rows; `:266`: 3 rows.

## Acceptance criteria

1. `CreateRoomRequestSchema` accepts the same inputs with the same issue paths: **pass**. The `schemas.test.ts` diff only adds imports and new describes, and no pre-existing assertion changed. The targeted run is green (9 files, 325 passed).
2. `PromptListSchema` at 0, 1, MAX, and MAX+1 prompts, plus the alias `|` path: **pass** (`schemas.test.ts:283-305`).
3. `normalizePackName` folding, limits, the `NAME_MAX_LEN` gap, and the parity table (padded, multi-space, tab/newline, `ＢＯＢ`, `ﬁsh`): **pass** (`schemas.test.ts:307-337`). Both functions share `foldName` (`schemas.ts:123`), so the folding is not copied.
4. `SavedPackSchema` and `SavedPacksFileSchema` rejections: **pass** (`schemas.test.ts:339-369`).
5. `readSavedPacks` gives `[]` for each bad store and leaves the stored string byte-identical: **pass** (`saved-packs.test.ts:46-67`).
6. Invalid entries are dropped, the newer duplicate is listed, and the de-duplicated list persists on the next save or delete: **pass** (`:69-83`, `:180-185`, `:215-219`).
7. Order is `savedAt` descending with ties by name, from input stored in another order: **pass** (`:85-88`). Under a stable savedAt-only sort the order would be c, b, a, d, so the test fails without the tie-break.
8. A new name appends a pack with a 32-hex id, `randomUUID` stubbed and asserted uncalled, `savedAt` equal to `now`, `replaced: false`, and distinct ids: **pass** (`:92-107`).
9. A name matching by `nameKey` replaces the pack, keeps the id, and leaves one pack: **pass** (`:115-127`).
10. A new name at the cap returns `too_many_packs` with the store unchanged; a replace at the cap succeeds: **pass** (`:129-140`). The check is `!replaced && packs.length >= MAX_SAVED_PACKS` (`saved-packs.ts:84`), which is correct.
11. A throwing `setItem` gives `storage_failed` with the store unchanged; a blank name or invalid prompts give `storage_failed` and write nothing: **pass** (`:142-157`).
12. A fresh `{v:1, packs:[new]}` is written over a corrupt or `v: 2` store, and save re-reads before writing: **pass** (`:159-178`).
13. Delete with a present id, an absent id (no `setItem`, no notify), and a throwing `setItem`: **pass** (`:195-213`, `:248-255`). The clause "listed packs unchanged" has no separate assertion. `readSavedPacks` derives only from the stored string, which 212 pins, and the module keeps no cache, so no break could fail such an assertion.
14. Subscribe fires after the write for this tab's save and delete, fires on `storage` events for the packs key and for `null`, does not fire for another key, and unsubscribe stops both: **pass** (`:227-276`). Listeners run only after `setItem` succeeds (`saved-packs.ts:58-65`).
15. `useSavedPacks`: `[]` server snapshot, the list after a save, the pack gone after a delete, the same instance across re-renders, and a failure if a new array is built per call: **pass** (`use-saved-packs.test.tsx`).
16. Both new modules import cleanly when `server-only` throws: **pass** (`saved-packs.imports.test.ts`).
17. Typecheck and lint, including the per-file shared-module rules: **pass**. `npm run lint && npm run typecheck` gave zero issues, and `eslint.config.mjs:14-21` lists `limits.ts` and `schemas.ts`.
18. No INVARIANTS.md regressions: **pass** (below).

## Invariants touched

- **Prompts stay hidden until played** (`src/**`): holds. Saved prompts live only in this phone's `localStorage`. No room payload or server path changes. `POST /api/rooms` takes `PromptListSchema`, which has the same rules and issue paths as before (`schemas.test.ts:300`).
- **One server-side matching function** (`src/**`): holds. `normalizePackName` folds pack names, not answers, and no client code compares answers.
- **Room password gates the room** (`src/lib/**`): holds. The diff adds no route, server action, or room read.
- **No answer shown before the reveal** (`src/app/**`, `src/components/**`): the diff does not touch these paths.

Spec-checklist:
- Every item holds.
- Names match the design's Contracts and Modules exactly.
- Nothing out of scope is implemented: no component, no form edit, no acceptance spec, no docs.
- No constant is invented: 20, 30, and 64 come from the design.
- No pre-existing test is edited.
- The design's server-store seam stays open, because `saved-packs.ts` is the only reader and writer of the key.

## Bot reconciliation

REPO.md has no `reviewBot` block, so this section does not apply.

## UI inspection

Not run: the diff changes no rendered UI. It adds a storage module, schemas, and a hook.

## Non-blocking notes

- `src/lib/client/saved-packs.ts:20`: the `?? ""` fallback in `nameKeyOf` cannot be reached. The schema's trim and max are at least as strict as `foldName`'s, so every `SavedPackSchema`-valid name normalizes.
- `src/lib/client/saved-packs.ts:76`: `savePack` does not validate a caller-supplied `now`. A negative or fractional value would be written and then dropped on the next read. The only planned caller uses the `Date.now()` default.
- `src/lib/client/saved-packs.ts:17`: `listeners` is a `Set`. If one callback subscribes twice, it is stored once, and the first unsubscribe removes it for both. `useSyncExternalStore` passes a distinct callback for each hook instance, so this does not occur today.
- `src/lib/client/saved-packs.ts:64`: a listener that throws propagates out of `savePack` or `deleteSavedPack` after the write has succeeded. React's store-change callbacks do not throw.

## Coverage

- Reviewed in full:
  - `src/lib/game/limits.ts`
  - `src/lib/game/schemas.ts`
  - `src/lib/game/schemas.test.ts` (diff)
  - `src/lib/client/saved-packs.ts`
  - `src/lib/client/saved-packs.test.ts`
  - `src/lib/client/use-saved-packs.ts`
  - `src/lib/client/use-saved-packs.test.tsx`
  - `src/lib/client/saved-packs.imports.test.ts`
- Compared against siblings:
  - `src/lib/client/session.ts:11-17, 41-47`: try/catch that swallows storage errors, and the `JSON.parse` catch shape.
  - `src/lib/client/session.test.ts:8-14`: `beforeEach` with `localStorage.clear()`, `afterEach` with `restoreAllMocks`, and `it.each` tables.
  - `src/lib/client/use-room-state.imports.test.ts:3-11`: throwing `server-only` mock with the same comment.
  - The new files follow these siblings. The imports test factors its two uses of the mock into a `rejectServerOnly` helper.
- Ran:
  - `npm run lint && npm run typecheck`: clean.
  - Targeted unit tests (`src/lib/client` and `schemas.test.ts`): 9 files, 325 passed.
  - `mutation-items.sh` over the full range.
  - No acceptance or browser tests.
- Review checklist, Every diff: the one `"use client"` file, `use-saved-packs.ts`, imports `react`, a type from `schemas.ts`, and `./saved-packs`, which imports `limits.ts` and `schemas.ts`. None of these is server-only. The diff uses no Next.js API and reads no request data. The App UI section does not apply (no `src/app/**` change), and the Shared code section has no `next.config.ts` change to check.
- LESSONS.md has no entries. CONTEXT.md Key surfaces does not yet list the M6 exports; the M6 design is the authority for those names.
- Commit messages and code hold no ticket ids or factory references.

## Verdict

verdict: APPROVE
tip: 453a7b4f0b260da4baf862be3ad719056acaa3e1
