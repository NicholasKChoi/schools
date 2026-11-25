# SCH-006 implementer report

- Ticket: SCH-006, Add the RoomStore seam, the memory store, and the store contract suite
- Branch: `sch-006-roomstore-memory-store` (base `origin/main` 93a2e02, which includes SCH-004)
- Tip: `e1820d94b025d7536b76e23a4eb81b60aa0b6e44` (one commit; not pushed)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-006-roomstore-memory-store`
- Status: **needs_review**

## Files touched

- `src/lib/store/types.ts` (new, type-only): the `RoomStore` interface (12 methods, design signatures) and doc comments for its rules.
- `src/lib/store/memory.ts` (new): `createMemoryRoomStore(now = Date.now)`. State lives in per-call maps (rooms, players, answers, close markers, reveals). It checks expiry on every call, copies values with `structuredClone`, and stores answer records with a null prototype.
- `src/lib/store/room-store.contract.ts` (new, not a `.test.ts`): `runRoomStoreContract(makeStore)`. It makes a fresh store per test, uses a unique `room-<uuid>` id per test, and uses real time only.
- `src/lib/store/memory.test.ts` (new, `// @vitest-environment node`): runs the contract against `createMemoryRoomStore()`, plus memory-only rows (fake clock, writes to a room with no doc, `addPlayer` expiresAt ignored, independent instances, default clock).

Business logic: about 232 physical lines (`types.ts` 73, `memory.ts` 159), most of it interface formatting and doc comments. Ticket estimate was 150.

## Tests

- `npx vitest run src/lib/store`: 56 passed, 0 failed (contract 49 under the memory store, memory-only 7).
- `npm test` (full suite): 6 files, 160 passed, 0 failed. `src/components/harness-fixture.test.tsx` is unchanged (`git diff --exit-code origin/main -- src/components/harness-fixture.test.tsx` is clean).
- Invariants the tests encode:
  - Each method is atomic: concurrent `createRoom`, `swapRoom`, `addPlayer`, `submitAnswer`, and `putReveal` calls give exactly one winner.
  - CAS on `version`: false on a mismatch or a missing room, throws on a bad `next.version`, writes nothing when it fails.
  - `putReveal` and first answers are set-once.
  - The close marker blocks new answers and closes only its round.
  - `addPlayer` checks run in order: room_full, then name_taken, then id_taken. A non-ok result writes nothing.
  - Players are listed by joinedAt, then playerId.
  - Stores hand out and take in copies.
  - Expiry is strict `>` and governed only by the `createRoom` `expiresAt`. An expired room drops every data kind.
  - Writes to a room with no doc return their success value and store nothing.
  - Separate stores share nothing.
- No acceptance spec was added or edited (`acceptanceHarness` is empty and no criterion names one).

## Pre-existing tests edited

None.

## Doc claims (each reread against the code)

- `types.ts` interface doc: "Holds the state of rooms. Each method is atomic on its own: concurrent calls never interleave inside one method." For the memory store: `memory.ts` has no `await` in any method body. Shown by the contract's concurrent rows.
- "Every value handed out or taken in is a copy, so a caller that mutates it does not change what the store holds." `memory.ts` `copy` (`structuredClone`) on create/get/swap/list/add/put/getReveal. `listAnswers` returns a spread and `listAnsweredIds` returns `Object.keys`. Contract "copies" rows.
- "A room and all its data expire together at the `expiresAt` of the doc passed to `createRoom`; an expired room reads as one that never existed." `memory.ts` `live()` + `purge()`; `RoomEntry.expiresAt` is set only in `createRoom`.
- `swapRoom` doc: "Returns `false`, writing nothing, when the stored version is not `expectedVersion` or the room does not exist. Throws a plain `Error`, writing nothing, when `next.version !== expectedVersion + 1`. A swap never changes when the room expires." Source: `memory.ts` `swapRoom` (the throw comes before any write; it writes only `entry.doc`, never `entry.expiresAt`).
- `listPlayers`: "Ordered by `joinedAt`, then `playerId`." `memory.ts` `byJoinOrder`.
- `addPlayer`: "Checks run in this order and the first hit wins: ... room_full; ... name_taken; ... id_taken. Any result other than `ok` writes nothing." `memory.ts` `addPlayer`.
- `submitAnswer`: "The first answer of a player for a round is kept; nothing is written after `closeRound`." `memory.ts` `submitAnswer` (closed check, then `Object.hasOwn`).
- `listAnswers`: "playerId -> answer text." `closeRound`: "Idempotent." (`Set.add`). `putReveal`: "Set-once per `reveal.roundIndex`: stores the reveal only if none is stored for that round, and returns the stored one (the first writer's)." `memory.ts` `putReveal`.
- `memory.ts` function doc: "An in-process `RoomStore`. Every method body runs without awaiting, so each call is atomic. `now` is used only for expiry." `now` appears only in `live()`.
- `memory.ts` comment: "Null-prototype records, so a playerId such as "__proto__" is an ordinary key." Source: `submitAnswer` creates the round record with `Object.create(null)`.
- `memory.test.ts` comment: "An id no other test uses, so an id registry shared by all stores fails only the last check." Shown by M81 below (fails only `memory.test.ts:143`).

## Pinned outputs

None. The ticket pins no engine-returned values.

## Mutation checks

Where and how:
- All breaks ran in the scratch `mutate-SCH-006`, created with `checkout.sh scratch "$PROJECT_DIR" mutate-SCH-006 sch-006-roomstore-memory-store sch-006-roomstore-memory-store` at 5022772. Provisioning was `npm ci`; no codegen or acceptance setup is configured.
- The task checkout was fully committed, so the scratch needed no copied files.
- A driver script (`.mut/run.mjs` in the scratch) did each break in turn:
  - applied one exact-once string replacement to `src/lib/store/memory.ts`;
  - ran `vitest run src/lib/store` with the JSON reporter;
  - printed each failing test with the file:line of its failing assertion;
  - reset with `git checkout -- src/lib/store/memory.ts` and `git diff --exit-code`.
- Every break printed "reset clean", so no breaks stacked.

`tree-record.sh` on the task checkout:
- Before the scratch: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` (empty status listing).
- After `checkout.sh remove`: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. The two match.
- The doc-only amend to e1820d9 came after this record and changes only a `types.ts` doc comment.

Line numbers below are assertion lines in the final test files: C = `room-store.contract.ts`, T = `memory.test.ts`. Breaks are in `src/lib/store/memory.ts`, given by method.

**Ticket-named breaks**

| Break (memory.ts) | Failed on its own check |
|---|---|
| M01 `swapRoom` writes when the version differs | C145 (behind, ahead rows): getRoom not the earlier doc; C179 concurrent swap: stored doc not the winner's |
| M02 `swapRoom` returns `false` instead of throwing | C165 (both rows): "promise resolved false instead of rejecting" |
| M03 `swapRoom` writes before the version check (write anyway) | C166 (both rows): getRoom not the earlier doc |
| M04 `putReveal` overwrites (returns new) | C371 second put not the first; C381 concurrent `a` vs `b` |
| M05 `putReveal` overwrites (returns first) | C372 getReveal unchanged; C382 concurrent getReveal |
| M06 `addPlayer` skips room_full | C231 4th add `ok` not `room_full`; C263 precedence; C290 concurrent at max 2 |
| M07 `addPlayer` skips name_taken | C242 (both rows); C271 name before id; C282 concurrent name |
| M08 `submitAnswer` overwrites an existing answer | C306 stored text; C317 concurrent winner's text |
| M09 `submitAnswer` ignores the close marker | C333 `round_closed`; T84 |
| M10 `createRoom` overwrites a live room (returns ok) | C99 `id_taken`; C112 concurrent creates |
| M11 `createRoom` overwrites the doc (returns id_taken) | C102 getRoom is the first doc |
| M12 `createRoom` overwrites prompts only | C103 getPrompt is the first prompt |
| M13 `listPlayers` in insertion order | C214 joinedAt order; C222 equal joinedAt |
| M14 `copy` returns the internal reference | C494, each of 9 copy rows (doc from getRoom, doc passed to createRoom, doc passed to swapRoom, prompt from getPrompt, player from listPlayers, player passed to addPlayer, reveal from putReveal, reveal from getReveal, reveal passed to putReveal); C502 prompts passed to createRoom |
| M15 `listAnswers` returns the internal record | C494 answers-record row |
| M16 `now() >= expiresAt` (rejected alternative to `>`) | T69 room readable at `now === expiresAt` |
| M17 expiry check skipped on `getRoom` | T71 null at +1 ms; C515; T131 |

**Concurrency: an `await Promise.resolve()` between check and write**

| Break (memory.ts) | Failed on its own check |
|---|---|
| M18 `createRoom` | C112 |
| M19 `swapRoom` | C178 |
| M20 `addPlayer` | C282, C290 |
| M21 `submitAnswer` | C315 |
| M22 `putReveal` | C381 |

**Remaining assertions**

| Break (memory.ts) | Failed on its own check |
|---|---|
| M23 `getRoom` returns undefined for an unknown room | C117; C154; T142 |
| M24 `getPrompt` returns undefined for an unknown room | C118 |
| M25 `getPrompt` clamps the index | C119 out-of-range |
| M26 swap on a missing room creates it, returns false | C154 |
| M27 swap on a missing room returns true | C153 |
| M28 swap ignores the stored version | C142 (both rows) |
| M29 swap writes only the version | C128; C190 chain final doc |
| M30 swap drops the write | C187 chain all succeed |
| M31 swap takes `next.expiresAt` as the room expiry | C197 room still readable |
| M32 swap success returns undefined | C127; C196; C424 |
| M33 `listPlayers` null for a room with no players | C204 |
| M34 `listPlayers` null for an unknown room | C205 |
| M35 equal `joinedAt` ignores playerId (rejected alternative: joinedAt only) | C222 |
| M36 name check on display `name` instead of `nameKey` (rejected alternative) | C242, different-case row |
| M37 `addPlayer` writes on name_taken | C245 (both rows) |
| M38 skip id_taken | C252 |
| M39 id_taken overwrites the player (claims the name) | C255 new nameKey stays free |
| M40 name check before room_full | C263 |
| M41 id check before name | C271 |
| M42 `addPlayer` does not store | C230 (asserts N first); T87 |
| M43 `addPlayer` writes on room_full | C232 still N |
| M44 `addPlayer` success returns undefined | C213, C221 (loop add preconditions), C228, C241, C251, C260, C270, C444, C453, T78, T122 |
| M45 `listAnsweredIds` always `[]` | C299 |
| M46 `submitAnswer` does not store | C298 |
| M47 skip already_answered | C305 |
| M48 answers keyed by room only (round ignored) | C324 |
| M49 `listAnswers` reads round 0 | C326 |
| M50 submit replaces the round record | C325 |
| M51 `closeRound` clears answers | C334 earlier answers remain |
| M52 `closeRound` throws when already closed | C342 |
| M53 `listAnsweredIds` null when none | C347 |
| M54 `listAnswers` null when none | C348; T56 |
| M55 a close marker closes every round | C354 |
| M56 `getReveal` undefined when none | C362; T57 |
| M57 first `putReveal` returns null | C363, C370, C389; T83 |
| M58 `putReveal` does not store | C364, C391 |
| M59 `putReveal` keyed by room only | C390 |
| M60 `getReveal` reads round 0 | C392 |
| M61 `getReveal` returns last stored | C391 getReveal(0) |
| M62 `createRoom` refuses an already-expired doc | C514, C521 (past-expiry create `ok`); T128 |
| M63 `createRoom` skips the expiry check | T54 recreate in "drops every data kind" |
| M64 `addPlayer` writes to a room with no doc | C525 listPlayers `[]` after recreate; T55 (never created, expired) |
| M66 / M67 / M68 / M69 expiry purge keeps players / answers / close markers / reveals | T55 / T56 / T60 / T57 in "drops every data kind" |
| M70 expiry one ms late (`> expiresAt + 1`) | T71; T54 expired-row recreate |
| M71 / M72 / M73 / M74: no-doc `addPlayer` returns room_full, `submitAnswer` returns round_closed, `closeRound` throws, `putReveal` returns null | T108 / T111 / T112 / T113 (both rows) |
| M75 / M76 / M77: no-doc `submitAnswer` / `closeRound` / `putReveal` writes | T56 / T60 / T57 (both rows) |
| M78 `addPlayer` takes its `expiresAt` as the room expiry | T123 |
| M79 default clock `() => 0` instead of `Date.now` | T131; C524 |
| M80 `rooms` map at module level | T142 (`b.getRoom` null) |
| M81 `createRoom` checks a module-level id registry | T143 (`b.createRoom` ok) |
| M82 `createRoom` success returns undefined | C77 (`createdRoom` helper, every test that uses it); C501; T67, T77, T98, T121, T141 |
| M83 `submitAnswer` success returns undefined | C297, C304, C322, C331, C354, C461; T81 (the T79-81 expect), T60 (expired row) |
| M84 `getRoom` always null | C91 |
| M85 `getPrompt` ignores the index | C93 |
| M86 prompts stored reversed | C92; C526 new room's prompt 0 |
| M87 already_answered when anyone answered the round (rejected alternative: per-round instead of per-player) | C323 |

Break that failed nothing:
- M65 (`createRoom` returns `ok` over an expired id without writing). In the contract's recreate row, the `addPlayer` call before the second `createRoom` already evicts the expired room. So no memory path reaches this break. The assertion it aimed at (C526) is covered by M86.

Test changes made because of the mutation run, before the final run:
- The contract's `id_taken` row dropped a `listPlayers` assertion. With names derived from stored players, no break could fail it separately from the "nameKey stays free" check.
- The contract's equal-joinedAt row folded its two adds into one looped assertion, like the joinedAt row.
- The memory share-nothing test uses its own room id, so M81 fails only the last check.

## Codegen, build, lint

- codegen: not configured.
- `npm run lint` (eslint, then `next typegen && tsc --noEmit`): clean.
- `npm run build`: passes. It needs `fonts.googleapis.com` for `next/font/google` in `src/app/layout.tsx`. The first sandboxed attempt failed on that fetch; it passed with the host allowed.
- No stage was skipped.

## Invariant check

- **Room password gates the room**: upheld. The store holds `passwordHash` and `hostTokenHash` as given and makes no access decision. No route or read path was added.
- **Prompts stay hidden until played**: upheld. Prompts are read back only one at a time through `getPrompt(roomId, index)`; no method returns the list.
- **One server-side matching function**: upheld. The store keeps and returns answer text verbatim; it never normalizes or compares text, only playerId keys and nameKey equality (a name rule, not answer matching).
- **No answer shown before the reveal**: no UI touched; `harness-fixture.test.tsx` unchanged.
- No new module imports `server-only`, `node:*`, or `next`. The tests and the suite import only `vitest` besides the project. `structuredClone` and `crypto.randomUUID` are globals.

## Unverified assumptions added

None. The tests fake no external behavior: the memory store is the system under test, and the contract uses real time.

## Out-of-scope findings

- `src/app/layout.tsx` uses `next/font/google`, so `npm run build` needs network access to `fonts.googleapis.com`. Offline or sandboxed builds fail. Not a store issue; noted for whoever owns CI or the sandbox notes in REPO.md.
- Vitest warns that `vite-tsconfig-paths` is redundant, since Vite now supports `resolve.tsconfigPaths` (`vitest.config.mts`). It is harmless and could go in a backlog item.

## Status

`needs_review`.
