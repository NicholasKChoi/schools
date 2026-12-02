# SCH-075: Add saved-pack schema, phone storage module, and useSavedPacks hook

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M6
- **Priority**: medium
- **Risk**: standard
- **Invariants**: Prompts stay hidden until played; One server-side matching function; Room password gates the room
- **Unverified assumptions**: jsdom `localStorage` is a stand-in for the browser's: a real browser may throw from `getItem` or `setItem` (disabled storage, private mode, quota) and the tests fake that with a throwing method; the `window` `storage` event fires in other tabs only, never in the tab that wrote, so same-tab notification is the module's own; `crypto.getRandomValues` exists in a plain-http page (jsdom and Node supply it, a real phone browser is not exercised)
- **LOC estimate**: 175 (`limits.ts` ~2, `schemas.ts` ~30, `saved-packs.ts` ~110, `use-saved-packs.ts` ~30; tests excluded)
- **Depends on**: none
- **On merge**: none
- **Source**: design/M6.md (Contracts, Behavior rules, Data flow); plans/M6.md outline A; MILESTONES.md M6.1, M6.3, M6.4

## Context

M6 lets a host keep named prompt packs on their own phone. This ticket adds the pieces below the UI: the limits and zod shapes, one client module that owns the `schools:packs` `localStorage` key, and a React hook over it. Nothing renders and no server code changes, so `POST /api/rooms` and the "Prompts stay hidden until played" rule are untouched.

## Scope

All names and rules are those of the M6 design; copy them exactly.

- `src/lib/game/limits.ts`: add `MAX_SAVED_PACKS` (20) and `SAVED_PACK_NAME_MAX_LEN` (30).
- `src/lib/game/schemas.ts` (shared, so no `"use client"`, `server-only`, or `node:*` import):
  - export the private `PromptSchema`; add `PromptListSchema` (`z.array(PromptSchema).min(1).max(MAX_PROMPTS)`) and make `CreateRoomRequestSchema.prompts` use it with the same accepted inputs and the same issue paths (`prompts.<i>...`).
  - add `SavedPackSchema` (`id` 1 to 64 chars, `name` trimmed 1 to `SAVED_PACK_NAME_MAX_LEN`, `savedAt` nonnegative integer, `prompts: PromptListSchema`), `SavedPack` (inferred), `SavedPacksFileSchema` (`{ v: 1, packs: unknown[] }`), and `normalizePackName(raw)` returning `{ name, nameKey } | null`.
  - `normalizePackName` shares the folding of `normalizeName` (trim, collapse whitespace, NFKC, lowercase) through a private helper, with its own max length; do not copy the folding.
- `src/lib/client/saved-packs.ts` (new, no `"use client"`, imports nothing server-only): `SAVED_PACKS_KEY` (`"schools:packs"`), `SavePackResult`, `readSavedPacks`, `savePack`, `deleteSavedPack`, `subscribeSavedPacks`, per the design's Contracts and every Behavior rules row for read, save, delete, and subscribe. Storage errors are swallowed as `src/lib/client/session.ts` does. The stored value is `{"v":1,"packs":[...]}` JSON. Points to restate because tests must pin them:
  - read: absent key, invalid JSON, a non-object, `v` not 1, or a throwing `getItem` gives `[]` and leaves the stored value alone; entries failing `SavedPackSchema` are dropped; two entries with one `nameKey` list the newer `savedAt`; order is `savedAt` descending, ties by name (plain code-unit comparison; the test uses ASCII names); `{ v: 1, packs: <non-array> }` gives `[]` (one row in the read table).
  - save: re-reads the stored list, applies the change, writes the whole value once, then notifies subscribers. The written list holds only valid, de-duplicated entries (so a hand-edited duplicate or bad entry is gone after the next write). A new `nameKey` appends `{ id, name, savedAt: now, prompts }` with `id` 16 bytes from `crypto.getRandomValues` as hex (never `crypto.randomUUID`, which is missing on plain-http LAN pages); a matching `nameKey` replaces `name`, `prompts`, and `savedAt` and keeps `id` (`replaced: true`); a new name at `MAX_SAVED_PACKS` returns `too_many_packs` with nothing written, while a replace at the cap is allowed; a throwing `setItem` returns `storage_failed` with the stored value unchanged; a corrupt or other-version store is written fresh as `{ v: 1, packs: [new] }`. `savePack` re-parses name (`normalizePackName`) and prompts (`PromptListSchema`) and returns `storage_failed` on a parse failure; `now` defaults to `Date.now()`.
  - delete: a present id is removed, written, and notified; an absent id writes nothing and notifies no one; a throwing `setItem` changes nothing and does not throw.
  - subscribe: notified after this tab's own save or delete, and on a `window` `storage` event whose key is `SAVED_PACKS_KEY` or `null`, not for another key; the returned function stops both.
- `src/lib/client/use-saved-packs.ts` (new, `"use client"`): `useSavedPacks(): readonly SavedPack[]` over `useSyncExternalStore`; the snapshot is cached by the raw stored string so an unchanged value returns the same array; the server snapshot is one module-level frozen `[]` (a fresh array per call loops `useSyncExternalStore`).
- Tests: existing tests of changed behavior get new expected values; every `CreateRoomRequestSchema` test keeps its assertions (that is the proof the schema change is neutral). Search found none that pin the set of `schemas.ts` or `limits.ts` exports. New tests live in `schemas.test.ts` (rows for the new schemas and `normalizePackName`, beside the `normalizeName` table), new `saved-packs.test.ts`, new `use-saved-packs.test.tsx`, and an imports test for the two new modules in the style of `use-room-state.imports.test.ts`. Follow `session.test.ts` for the `localStorage` setup and `it.each` tables, one table per operation.

**Out of scope:** any component or edit to `create-room-form.tsx`, `prompt-pack-picker.tsx`, or `ConfirmAction`; the acceptance spec; a README or docs section (the form ticket documents the feature once it is visible; no doc names saved packs or `localStorage` packs today); rename; saved timer; server storage; the `PromptPack` types in `src/lib/packs`.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `CreateRoomRequestSchema` accepts and rejects the same inputs as before with the same issue paths: every pre-existing `CreateRoomRequestSchema` test passes with its assertions unchanged
- [ ] `PromptListSchema` rejects 0 prompts and `MAX_PROMPTS + 1` prompts and accepts 1 and `MAX_PROMPTS`; an alias containing `|` fails at the same issue path through `PromptListSchema` as through `CreateRoomRequestSchema`
- [ ] `normalizePackName` folds whitespace and case like `normalizeName` (a padded, mixed-case, multi-space input gives the collapsed `name` and a lowercased `nameKey`), accepts exactly `SAVED_PACK_NAME_MAX_LEN` characters, and returns null for one more and for blank; a name over `NAME_MAX_LEN` but within `SAVED_PACK_NAME_MAX_LEN` is accepted by `normalizePackName` and null from `normalizeName`; parity (respec 1): for every input in a table that includes padded, multi-space, tab, newline, fullwidth (`ＢＯＢ`) and ligature (`ﬁsh`) cases and fits both limits, `normalizePackName(x)` and `normalizeName(x)` return equal `name` and `nameKey`
- [ ] `SavedPackSchema` rejects a blank or over-long name, a negative or non-integer `savedAt`, an empty or over-64-char `id`, and an invalid prompt list; `SavedPacksFileSchema` rejects `v: 2`
- [ ] `readSavedPacks` returns `[]` for an absent key, invalid JSON, a non-object, `v: 2`, `{ v: 1, packs: <non-array> }`, and a throwing `getItem`, and in the three stored cases leaves the stored string byte-identical
- [ ] `readSavedPacks` drops an entry that fails `SavedPackSchema` and lists the rest; given two entries with one `nameKey` it lists only the newer, and the next save or delete persists the de-duplicated list so the older is gone from storage
- [ ] `readSavedPacks` returns `savedAt` descending with ties by name, for input stored in another order
- [ ] `savePack` with a new name appends a pack whose `id` is 32 hex characters, produced with `crypto.randomUUID` unavailable (a test stubs it away and fails if it is called), whose `savedAt` is the `now` passed, and returns `replaced: false`; two saves give different ids
- [ ] `savePack` with a name that matches an existing pack by `nameKey` but differs in case or spacing (`"Friday"` then `" friday "`) replaces that pack's `name`, `prompts`, and `savedAt`, keeps its `id`, returns `replaced: true`, and leaves one pack, not two
- [ ] `savePack` with a new name when `MAX_SAVED_PACKS` packs are stored returns `too_many_packs` and the stored string is unchanged; a replace at `MAX_SAVED_PACKS` succeeds
- [ ] `savePack` with a throwing `setItem` returns `storage_failed` and the stored string is unchanged; with a blank name or an invalid prompt list it returns `storage_failed` and writes nothing
- [ ] `savePack` over a corrupt or `v: 2` store writes `{ v: 1, packs: [new] }`; over a store another tab changed after this tab's last read it keeps that tab's packs (it re-reads before writing)
- [ ] `deleteSavedPack` removes a present id and notifies; an absent id performs no `setItem` call and notifies no subscriber; a throwing `setItem` leaves the stored string and the listed packs unchanged and does not throw
- [ ] `subscribeSavedPacks` calls its callback after this tab's own `savePack` and `deleteSavedPack` (each notified after the write, so a callback that reads sees the new list), and on a `storage` event for `SAVED_PACKS_KEY` and on one with `key === null`, but not on a `storage` event for another key; after the returned function is called none of these reach the callback
- [ ] `useSavedPacks` renders `[]` for the server snapshot, lists packs after a `savePack` without a reload, drops one after `deleteSavedPack`, and returns the same array instance across re-renders while the stored string is unchanged; a test fails if the snapshot function builds a new array per call
- [ ] Both new client modules import cleanly when `server-only` throws on import (the `use-room-state.imports.test.ts` pattern)
- [ ] The type check and lint pass, including the per-file shared-module rules for `schemas.ts` and `limits.ts`
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-01

- Criterion on `normalizePackName` required an unobservable "folding is shared" test; replaced with a parity table rule plus separate limit rows. Also pinned the tie-break comparison and a `packs` non-array read row.
- Scope and the other criteria are unchanged; no branch work exists yet.

## Rework 1 - 2026-12-01 (review)

Source: reports/SCH-075-review-6.md; passed tips: none; bounced tip: 453a7b4f0b260da4baf862be3ad719056acaa3e1

Code and tests need no change; the mutation record is inaccurate. Re-run the breaks in a mutate scratch and fix the rows in the implementer report.

### Required fixes

- [ ] src/lib/client/saved-packs.test.ts:156 - Add a Mutation checks row for this assertion. In the mutate scratch, insert `writePacks(readSavedPacks());` as the first statement of `savePack` (`src/lib/client/saved-packs.ts:77`). The stored value goes from `null` to `{"v":1,"packs":[]}` while 155 still passes. Record the failing line 156 for each of the four rows.
- [ ] src/lib/client/saved-packs.test.ts:66 - Re-run the "readSavedPacks without try/catch" break and record the failing line as the item's own assertion line 66, not the mock's throw line 64.
- [ ] src/lib/client/saved-packs.test.ts:211 - Re-run the "deleteSavedPack write without try/catch" break at the final tip and record the failing line 211 (the `not.toThrow()` assertion). The current row cites the earlier tip's 212 and 211.
- [ ] src/lib/client/saved-packs.test.ts:212 - Re-run the `removeItem`-before-`setItem` break inside the `writePacks` try (`src/lib/client/saved-packs.ts:59`) and record the failing line 212. The current row cites the earlier tip's 212 and 213. Quote the `mutation-items.sh` `at` line again in the new report.
