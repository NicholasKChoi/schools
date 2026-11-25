# SCH-006 review 4

- Branch: `sch-006-roomstore-memory-store`, tip `e1820d94b025d7536b76e23a4eb81b60aa0b6e44`, base `origin/main` (93a2e02). Full review (first review, not delta mode).
- Scratch: `worktrees/review-sch-006-roomstore-memory-store` (removed after this report).

## Verdict: REQUEST CHANGES

One blocking `test` finding. `memory.ts` reads correctly against the contract. Lint, typecheck, unit tests, and build all pass.

## Blocking findings

1. `src/lib/store/memory.test.ts:53-61` (`expectRoomEmptyOnRecreate`) - test - The "after a fresh createRoom of the same id, every data kind is gone" checks never confirm that the recreated room exists. Every emptiness assertion (`listPlayers` `[]`, `listAnswers` `{}`, `getReveal` null, `submitAnswer` `"ok"`) also passes when there is no room, because each of those reads or writes returns that value for a room with no doc. So a store whose `createRoom` returns `"ok"` over an expired id but writes nothing passes the whole suite. That is the implementer's own M65, recorded as "failed nothing". The report's reason is wrong: it says "no memory path reaches this break", but `memory.test.ts:90` ("drops every data kind of an expired room") reaches it, because `createRoom` is the first call after the clock moves past expiry. I ran the break in my review scratch to confirm: 56/56 pass. Why it matters: criterion 8's "when gone every data kind is gone" and the design's "`createRoom` of the id `ok`" both depend on the recreated room being live, and common.md Tests requires that a data-dependent test first assert that condition. Direction: in `expectRoomEmptyOnRecreate`, keep the doc in a local, `const doc = makeDoc(expiresAt);`, pass it to `createRoom`, and right after the `"ok"` check add `expect(await store.getRoom(roomId)).toEqual(doc);` before the emptiness checks.
   - Production change it fails on: `src/lib/store/memory.ts:67` (`createRoom`). Insert before the `live` check: `const stale = rooms.get(doc.roomId); if (stale && now() > stale.expiresAt) return "ok";`.
   - Precondition: at the call in `memory.test.ts:90`, the stored entry is expired (`clock.now = expiresAt + 1`) and the new doc is live (`expiresAt = clock.now + 1000`).
   - Value: without the break, `getRoom` returns the new doc. With the break, it returns `null`.
   - I checked this in the review scratch. With the break and without the assertion, 56 passed. With the break and the assertion, "drops every data kind of an expired room" failed at the new `getRoom` line. With the assertion and no break, 56 passed. All scratch edits were reverted.
   - The implementer's next report must record this break failing on the new assertion.

## Spec gaps

None.

## Acceptance criteria

1. PASS. Interface shape and types. `types.ts` has the design's twelve methods with matching argument and return types (compared with design/M1.md "Store seam"). `createMemoryRoomStore` is annotated `: RoomStore`, so a missing method or a wrong result type is a type error. `npm run lint`, `npm run typecheck` (`next typegen && tsc --noEmit`), and `npm run build` all pass in the scratch. The build needed `fonts.googleapis.com` allowed.
2. PASS. createRoom rows, contract lines 89-120. The second create uses different doc and prompts, and line 102 and line 103 check that the first doc and first prompt are kept. Concurrent creates are at line 112. Unknown room and out-of-range index are at lines 117-119.
3. PASS. swapRoom rows, lines 124-198. All four named breaks fail (M01, M02, M03, M28 in the record). The throw rows check that `getRoom` is unchanged (line 166). Concurrent swaps check the winner's doc (line 179). The chain is at line 187 and line 190. The expiry-preserving row is at line 197.
4. PASS. addPlayer rows, lines 202-291. The N-first check is at line 230. The equal-joinedAt row adds `bbb` before `aaa`. Different-case name_taken is a table row. The `id_taken` row leaves the nameKey free (line 255). Precedence rows are at lines 258-274. Concurrent rows are at lines 276-291.
5. PASS. Answer rows, lines 295-355.
6. PASS. Reveal rows, lines 359-393.
7. PASS. Copy rows: 10 table rows plus the prompts-passed-in row (lines 396-503). Expiry rows are at lines 507-527.
8. FAIL, see blocking finding 1. The other rows pass:
   - `now() === expiresAt` is readable and +1 ms is gone (lines 64-72).
   - Writes to a room with no doc return their success values (lines 93-117).
   - The `addPlayer` `expiresAt` argument is ignored (lines 119-124).
   - Instances share nothing (lines 136-144).
   - A store with no `now` uses the real clock (lines 126-132).
   The "when gone every data kind is gone, after a fresh createRoom" part does not show that the fresh room exists.
9. PASS. Imports. `types.ts` and `memory.ts` import only types from `@/lib/game/types` and `./types`. The contract and the test import only `vitest` besides project modules (`crypto.randomUUID` and `structuredClone` are globals). `npm test` passes 6 files and 160 tests. `git diff origin/main...HEAD -- src/components/harness-fixture.test.tsx` is empty.
10. PASS on the named breaks. Every break the ticket names has a failing entry in `SCH-006-implementer-3.md`: M01, M02, M04/M05, M06, M07, M08, M09, M10-M12, M13, M14/M15, M16, M17. Every added test, table row, and assertion maps to at least one failing break in that record. The surviving M65 is covered under finding 1.
11. PASS. No INVARIANTS.md regressions (below).

## Invariants touched

- **Room password gates the room** (`src/lib/**`): holds. The store keeps `passwordHash` and `hostTokenHash` as opaque fields and makes no access decision. No route or action was added.
- **Prompts stay hidden until played** (`src/**`): holds. Prompts are read back only through `getPrompt(roomId, index)`, one at a time. No method returns the list.
- **One server-side matching function** (`src/**`): holds. The store compares only `nameKey` (a name rule) and playerId keys, and never answer text.
- **No answer shown before the reveal** (`src/app/**`, `src/components/**`): not touched. No UI changed.

## spec-checklist

- Contracts: names match design/M1.md "Store seam" exactly. CONTEXT.md Key surfaces does not list the store yet, and the ticket's On merge is `none`.
- Scope: nothing out of scope is implemented (no Redis, no `getRoomStore`, no `server-only`, no SCH-004 file changed). No invented constants.
- Naming: fine.
- Game rules items: there is no route, action, or payload. The store makes no sameness decisions.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## Linter

`npm run lint && npm run typecheck`: clean.

## Conventions

- Test files start with `// @vitest-environment node`, like `src/lib/game/errors.test.ts:1`.
- Tables use `it.each`, and `createdRoom`, `add`, `submit`, and `put` helpers carry the shared setup. Imports use the `@/` alias.
- No departures found.

## Correctness notes (memory.ts)

- Expiry is strict `>` (line 54). `live()` runs first in every method, so expiry is checked on every call.
- No method body awaits, so each call is atomic.
- `swapRoom` throws before any write. It purges an expired room first, as "on every method call, first" requires. Which comes first, the throw or the missing-room `false`, is not pinned.
- `addPlayer` checks in order: `>=` maxPlayers, then nameKey, then playerId.
- Every result other than `ok` writes nothing observable. `room_full` can create an empty players map, which has no observable effect.
- Answer records have a null prototype. `listAnswers` spreads them into a fresh object, which keeps a `__proto__` own key.

## Doc claims

I checked each entry in the implementer's Doc claims list against the code, and also the `memory.ts:38` comment and the `memory.test.ts:139` comment. All hold.

## Review checklist (REPO.md)

- Every diff: no Next.js API use, no `"use client"` file, and no request-data reads.
- Shared code (`src/lib/**`): `next.config.ts` is unchanged.
- App UI: not touched.

## UI inspection

Not run: the diff changes no UI.

## Non-blocking notes

- `memory.test.ts:33` defines its own `makeDoc` next to the contract's unexported one. This is justified by the fixed `roomId` and `createdAt` the fake-clock tests need.
- The implementer's out-of-scope notes (`next/font/google` needs network for the build, and the `vite-tsconfig-paths` warning) are confirmed. They are not in scope for this ticket.

## Coverage

- Reviewed in full: `src/lib/store/types.ts`, `src/lib/store/memory.ts`, `src/lib/store/room-store.contract.ts`, `src/lib/store/memory.test.ts`.
- Context files: `src/lib/game/types.ts`, `eslint.config.mjs`, `vitest.config.mts`, `src/lib/game/errors.test.ts`, design/M1.md Store seam.
- Commands run: `npm ci`, lint, typecheck, `npm test`, and `npm run build`.
- LSP was not available. No callers exist yet: the module is new.
- `LESSONS.md` has no entries, and `exemplars` is empty.
