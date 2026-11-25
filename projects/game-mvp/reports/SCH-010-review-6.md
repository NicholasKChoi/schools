# SCH-010 review 6

- Ticket: SCH-010 (risk high, Type Feature), branch `sch-010-game-service-create-join`, tip `6909c1c`
- Base: `origin/main` (1d0cc14, merge-base). Mode: full review. Diff: `src/lib/game/service.ts` (new, 215 lines), `src/lib/game/service.test.ts` (new, 547 lines).
- Scratch: `worktrees/review-sch-010-game-service-create-join`, `npm ci` there.

## Verdict: REQUEST CHANGES

## Blocking findings

1. `src/lib/game/service.test.ts:202` - test - The `room_not_found` assertion in "gives room_not_found for an id failing the pattern, without a store call" has no failing break in the mutation record of `SCH-010-implementer-5.md`. Break 2 (drop the pattern check) fails only the store-call check at L203: with the check gone, the memory store's `getRoom("abcdefghj!")` returns null and `loadRoom` still throws `room_not_found`, so L202 passes. Breaks 3 and 5 hit the getRoomView rows and the join unknown-id row, not this one. The criterion names this result ("`room_not_found` (the first two, with no store call for the pattern failure)"). An assertion with no recorded failing break is unproven, so this blocks. - Direction: in the mutate scratch, change `src/lib/game/service.ts:54` from `throw roomNotFound()` to `throw new GameError("invalid_request", "That room id is not valid.")`. That is the realistic wrong choice: a malformed id treated as a bad request, not a missing room. Precondition: `"abcdefghj!"` fails `ROOM_ID_PATTERN` after lowercasing, so `parseRoomId` throws before any store call. The error code moves from `room_not_found` to `invalid_request`. Record that the test fails at L72 (the `expectGameError` code check, reached from L202). If it does not fail, delete the assertion.

2. Commit `6909c1c` message, first body sentence - contract (text) - "createRoom, joinRoom, and getRoomView run their checks in a fixed order: room id pattern, room lookup, then the password or session token, so a client without the room's password cannot join or read state." `createRoom` (`service.ts:90-117`) does no room id pattern check, no room lookup, and no password or token check. It hashes a new password and generates ids. The implementer's Doc claims entry cites `service.ts` 124-131 and 69-81, which are `joinRoom` and `authenticate` only. - Direction: amend the commit message so that sentence reads exactly: "joinRoom and getRoomView run their checks in a fixed order: room id pattern, room lookup, then the password or session token, so a client without the room's password cannot join or read state." Facts kept: the order is fixed; the steps are room id pattern, room lookup, then password or session token; the consequence is that a client without the password cannot join or read state. Only the defect, `createRoom` as a subject, is removed. Leave the rest of the message unchanged.

## Spec gaps

None.

## Acceptance criteria

1. Exports, `server-only`, and commands: **pass**. `service.ts:1` is `import "server-only"`. `GameDeps`, `AuthInput`, `createRoom(deps, req)`, `joinRoom(deps, roomId, req)`, and `getRoomView(deps, roomId, auth)` match design/M1.md Service. I ran these in the scratch: `npm run lint && npm run typecheck` (which runs `next typegen && tsc --noEmit`) passes with 0 issues; `npm test` passes 14 files and 392 tests; `npm run build` passes (with the Google Fonts hosts allowed).
2. createRoom tests: **pass**. The stored doc's `toEqual` covers version, phase, round, promptCount, timerSeconds (45, not the default), createdAt, expiresAt, and hostTokenHash. Also covered: no host token in the doc, the plaintext is absent, `verifyPassword` accepts the plain and the cased, padded password, `listPlayers` is `[]`, prompts are read back in order, host tokens are distinct, the retry uses a new id and returns the id stored at the last attempt, and exhaustion makes 5 calls and gives `store_unavailable`. Distinct room ids across two creates have no direct assertion; see Notes.
3. joinRoom ordering: **pass** on behavior. Covered rows: unknown id, pattern failure with no store call, uppercased id, `game_ended` over `wrong_password`, `wrong_password` over a bad name, empty password, whitespace-only name, name over the max, and a cased, padded password. One assertion lacks a mutation record: finding 1.
4. joinRoom results: **pass**. Covered: the normalized record `toEqual` (`Bob Smith` / `bob smith`, `joinedAt`, `tokenHash`), the name-collision table (including the `Anne` prefix row), 50 joins with the host absent checked before the 51st gives `room_full`, joins in answering and revealed outside `round.playerIds`, the id retry through a real store collision (the name is claimed once), 5 calls at exhaustion, and the concurrent same-name join.
5. getRoomView auth: **pass**. room_not_found for the pattern, unknown, and expired rows with null auth (one clock is shared by the store and deps). Also: null auth gives unauthorized; the six unauthorized rows; host and player accept.
6. getRoomView views: **pass**. Lobby: exact `toEqual` for host and player viewers, with join order Zed then Amy. The leak test covers the hashes, nameKey, prompts, and answers. Answering: answered ids in round order (the store order differs), other players' text is hidden, myAnswer is null for the host, the unanswered player, and the late joiner, and no other prompt appears. Revealed and ended: the stored reveal, ids and myAnswer from the reveal, no `listAnswers` call, and a missing reveal gives `internal`.
7. Read-only: **pass**. With the clock past deadline plus grace, three views leave the doc (including `version`) and the answers unchanged.
8. (respec 1): **pass**. `grep` finds no `"use client"` module under `src` (only a test fixture string). `myAnswer` equals `"  PiZza!! "` exactly (L474, mutation 55).
9. No INVARIANTS.md regressions: **pass** (below).

## Invariants touched

- Room password gates the room: **holds**. `joinRoom` runs `verifyPassword` (`service.ts:129`) before `normalizeName` and `addPlayer`. `authenticate` returns nothing until `getRoom` and the host or player token check pass (`:69-87`). A host token is checked only against `hostTokenHash`, and a player token only against the `tokenHash` of the record with that `playerId` in this room.
- Prompts stay hidden until played: **holds**. `req.prompts` goes only to `store.createRoom` (`:110`). `getRoomView` returns only `buildRoomView`'s output, which carries `round.prompt` alone.
- One server-side matching function: **holds**. The service compares no answer text. `myAnswer` is the stored string (`:177`).
- No answer shown before the reveal: **holds**. The `answering` input carries ids and the viewer's own text only. The host gets `null` (`inRound` is false).

## Spec checklist

- Names match Key surfaces and the design Service contract: yes.
- Scope: no finalize, submit, advance, deps, routes, or UI. No file from SCH-004, -006, or -007 changed.
- No invented constants: the timer comes from the request, and the attempts, TTL, and max players come from `limits.ts`.
- Naming: fine.
- Game rules items: render, matching, password, and payload all hold, as above.

## Mutation record check

Every item the diff adds has a failing break in `SCH-010-implementer-5.md` except `service.test.ts:202` (finding 1). Data-precondition assertions (`:95` swap result, `:286`, `:449`, `:450`, `:514` phase and round setup) are excluded: common.md Tests requires them and they guard setup. Breaks in `auth.ts`, `rules.ts`, and `memory.ts` (27, 51, 57, 60, 61, 63, 64, 68-71) are real production changes that fail their items, so they count.

## Bot reconciliation

No `reviewBot` block in REPO.md; section skipped. No REVIEW.md at the repo root.

## Lint

`npm run lint && npm run typecheck`: 0 issues.

## Conventions

Compared against `src/lib/game/rules.ts` and `auth.ts` (`import "server-only"` first, small private helpers, `GameError` vs plain `Error`) and `src/lib/game/rules.test.ts` (`it.each` tuple tables, `// @vitest-environment node`). Tables are used where cases differ only in input (join ordering, name collisions, unauthorized rows, room_not_found rows, revealed/ended). No duplicated setup past the `setup`, `newRoom`, `join`, `answeringRoom`, and `revealPhaseRoom` helpers. No trust-boundary input: the service takes schema-parsed request types. No departures found.

## Correctness

- Retry loops: `attempt < ROOM_ID_ATTEMPTS` gives exactly 5 calls, and the id is regenerated inside the loop on both paths. Join reuses one token across attempts, which is harmless because only the stored attempt's hash persists.
- No swallowed errors: store errors propagate. Nothing to clean up, no locks, no timers.
- The `"ended"` check is before the password check, as specified.
- REPO.md Review checklist, Every diff: no Next.js API is used, no component reads request data, and there is no `"use client"` file in the diff. Shared code: no `next.config.ts` change. The App UI section is not touched.

## Non-blocking notes

- Criterion 2 names "two creates return distinct room ids". No assertion checks it, though the combination of the memory store's uniqueness and L164 (the returned id is the stored id) implies it. If you add `expect(a.roomId).not.toBe(b.roomId)` to the distinct-tokens test, its break would be `service.ts:111` returning a constant pattern-valid id (`"abcdefghjk"`). That break also fails L164, so record it against the new line.
- `service.ts:191-194`: the `internal` message includes the room id and phase. `errorResponse` sends a `GameError` message to the client verbatim. The id is already known to that client, so nothing leaks, but the other messages in this file are user-facing sentences.

## UI inspection

Not run: the diff changes no UI.

## Coverage

I read both changed files in full, plus every module they import (`auth.ts`, `rules.ts`, `limits.ts`, `errors.ts`, `schemas.ts`, `types.ts`, `store/types.ts`, the head of `store/memory.ts`), `server-only-boundary.test.ts`, `eslint.config.mjs`, design/M1.md (Errors, HTTP API, Service, Caller tables, Behavior rules), and the implementer report. Nothing was left unreviewed.
