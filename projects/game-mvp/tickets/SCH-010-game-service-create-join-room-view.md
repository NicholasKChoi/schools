# SCH-010: Add the game service: create room, join, room view

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M1
- **Priority**: high
- **Risk**: high
- **Invariants**: Room password gates the room (Paths `src/lib/**`: `joinRoom` and `getRoomView` are where the password check and the host/player token check happen, and the ordering decides who can read state); Prompts stay hidden until played (Paths `src/**`: `createRoom` hands the full prompt list to the store and `getRoomView` must hand clients only what `rules.buildRoomView` builds); One server-side matching function (Paths `src/**`: this ticket compares no answer text; `myAnswer` is passed through from the store unchanged); No answer shown before the reveal (only because Scope names the unchanged `src/components/harness-fixture.test.tsx`; the `answering` view carries answered ids only, never text)
- **Unverified assumptions**: none
- **LOC estimate**: 200 (business logic only: `service.ts` ~200 for `GameDeps`, `AuthInput`, the shared auth step, `createRoom`, `joinRoom`, `getRoomView`; tests excluded)
- **Depends on**: SCH-004, SCH-006, SCH-007
- **On merge**: none
- **Source**: design/M1.md Contracts > Service, Behavior rules (create, join, auth, getRoomView), Contracts > Errors, Caller tables; plans/M1.md outline F1 and design questions 2, 3, 4, 5, 7 (resolved in the design); M1.1, M1.2

## Context

The route handlers and, later, the round operations all go through one server-side game service. This ticket adds the first three operations: create a room, join it, and read its view. At stake is the invariant that a client without the room's password cannot join, read state, or submit, so the order of the id check, room lookup, password check, and token check, and what `getRoomView` puts in the payload, must hold exactly as the design orders them.

## Scope

New `src/lib/game/service.ts`, server-only: it starts with `import "server-only"` (the Vitest alias comes from SCH-004). Use the design's names exactly (design/M1.md Service). Everything it needs comes from the end state of the dependency tickets (none is integrated yet): types, limits, `GameError`, `normalizeName` and the request types from SCH-004 (`types.ts`, `limits.ts`, `errors.ts`, `schemas.ts`); `RoomStore` and `createMemoryRoomStore(now?)` from SCH-006 (`src/lib/store/{types,memory}.ts`); `hashPassword`, `verifyPassword`, `newRoomId`, `newPlayerId`, `newToken`, `hashToken`, `verifyToken` from SCH-007 `auth.ts` and `buildRoomView`/`ViewInput` from SCH-007 `rules.ts`. The service never sees an unparsed body: it takes the parsed request types (design Caller tables).

- Exports `GameDeps = { store: RoomStore; now: () => number }`, `AuthInput = Session | null`, and the functions `createRoom(deps, req)`, `joinRoom(deps, roomId, req)`, `getRoomView(deps, roomId, auth)` with the signatures in design/M1.md Service. `deps.ts` and `getGameDeps` are not part of this ticket.
- Room id handling shared by `joinRoom` and `getRoomView`: the raw `roomId` is lowercased and tested against `ROOM_ID_PATTERN` inside the service; a failing id is `room_not_found` with no store call.
- `createRoom` ordering (design Behavior rules, create): hash the password (`hashPassword`; the Password rule's trim and lowercase are inside it), `newToken()` as the host token, build the `RoomDoc` (`version` 1, `createdAt` = `deps.now()`, `expiresAt` = `createdAt + ROOM_TTL_SECONDS * 1000`, phase `lobby`, `round` null, `promptCount` = number of prompts, `timerSeconds` from the request, `hostTokenHash` = `hashToken(hostToken)`, `passwordHash`), generate a room id with `newRoomId()`, and call `store.createRoom(doc, prompts)` with the request's prompts. On `"id_taken"` regenerate the id, rebuild the doc with that new `roomId`, and retry; `ROOM_ID_ATTEMPTS` calls in total, the last miss throws `GameError("store_unavailable", ...)`. Returns `{ roomId, hostToken }`. The host gets no `PlayerRecord`; the token exists only in the return value (the doc holds its hash).
- Shared auth step, used by `getRoomView` and written so the round operations of the next service ticket reuse it (internal to the new service module; its name is the implementer's): after the id check, `getRoom` (null -> `room_not_found`), then `auth` null -> `unauthorized`; a host session passes only when `verifyToken(token, doc.hostTokenHash)`; a player session needs a player with that `playerId` in `listPlayers` (missing -> `unauthorized`) and `verifyToken(token, player.tokenHash)` (else `unauthorized`). It returns the doc, the players list, and the viewer (`{ role: "host" }` or `{ role: "player", playerId, name }`).
- `joinRoom` ordering (design Behavior rules, join), in this order and stopping at the first failure: id check -> `getRoom` (null -> `room_not_found`) -> phase `ended` -> `game_ended` -> `verifyPassword(req.password, doc.passwordHash)` false -> `wrong_password` -> `normalizeName(req.name)` null -> `invalid_request` -> `store.addPlayer(roomId, record, MAX_PLAYERS, doc.expiresAt)`. The record is `{ playerId: newPlayerId(), name, nameKey, joinedAt: deps.now(), tokenHash: hashToken(token) }` with `token = newToken()`. Results: `"ok"` -> `{ playerId, token }`; `"name_taken"` -> `name_taken`; `"room_full"` -> `room_full`; `"id_taken"` -> regenerate the playerId and call `addPlayer` again, `ROOM_ID_ATTEMPTS` calls in total, the last `id_taken` throws `GameError("store_unavailable", ...)`. Joining is allowed in `lobby`, `answering`, and `revealed`. A joiner's password is checked before the name, so `wrong_password` wins over a bad name, and `game_ended` wins over `wrong_password`.
- `getRoomView` ordering: the shared auth step, then, by the doc's phase: `answering` -> `store.listAnswers(round.index)` once, giving `answering = { answeredPlayerIds, myAnswer }` where `answeredPlayerIds` are the ids in `round.playerIds` that have an entry, in `round.playerIds` order, and `myAnswer` is the stored text for a player viewer in `round.playerIds`, else `null` (host, mid-round joiner, not yet answered); `revealed` and `ended` -> `store.getReveal(round.index)` (a missing reveal there cannot occur: throw `GameError("internal", ...)`); `lobby` reads neither. Then `buildRoomView({ doc, players, viewer, answering, reveal, now: deps.now() })`. The answers map itself never reaches `buildRoomView`. There is no finalize step in this ticket (the round operations ticket adds it and extends `getRoomView`); `getRoomView` here is read-only.
- Colocated `src/lib/game/service.test.ts` starting with `// @vitest-environment node`, using `createMemoryRoomStore(now)` with the same fake `now` as `GameDeps.now` (design Caller tables) and the design's test fixture shape. Phases the service cannot yet enter (`answering`, `revealed`, `ended`) are reached by writing a doc through the store (`swapRoom`, using `rules.startRound`, `markRevealed`, `endGame` from SCH-007 and `store.submitAnswer`/`putReveal`), since no service operation produces them yet. Each such `swapRoom` follows the design's Version-on-a-swap rule: the rules functions leave `version` unchanged, so the test passes `{ ...next, version: doc.version + 1 }` with `doc.version` as the expected version, or the store throws. Reaching `ended` takes `startRound`, `markRevealed` with `putReveal`, for every round, then `endGame`.
- Existing tests: no existing test depends on this change; the service is new and nothing imports it. Docs: none becomes untrue (`README.md` covers setup only; the design is the contract reference).

**Out of scope:** the finalize step, `submitAnswer`, `advanceRoom`, `normalize.ts`, `match.ts`, `deps.ts`, `getRoomStore`, route handlers, client code and UI; changing any file of SCH-004, SCH-006, or SCH-007; any retry of a failed store call or of a lost `swapRoom` (this ticket never swaps); editing `REPO.md` or `BACKLOG.md`.

## Diagrams

`getRoomView` is a read path and `joinRoom` an ordered check chain; the ordering is the contract:

```mermaid
flowchart TD
  A[roomId lowercased, ROOM_ID_PATTERN] -->|fails| NF[room_not_found]
  A --> B[store.getRoom]
  B -->|null| NF
  B --> J{operation}
  J -->|join| E{phase ended?}
  E -->|yes| GE[game_ended]
  E --> PW{verifyPassword}
  PW -->|false| WP[wrong_password]
  PW --> NM{normalizeName}
  NM -->|null| IR[invalid_request]
  NM --> AP[store.addPlayer: room_full, name_taken, id_taken retry x5]
  J -->|view| AU{auth header present?}
  AU -->|no| UN[unauthorized]
  AU --> TK{host hash or player lookup + token hash}
  TK -->|mismatch or unknown| UN
  TK --> RD[read answers or reveal by phase]
  RD --> V[rules.buildRoomView]
```

## Acceptance criteria

- [ ] `service.ts` exports `GameDeps`, `AuthInput`, `createRoom`, `joinRoom`, and `getRoomView` with the design's signatures, starts with `import "server-only"`, and `npx next typegen && npx tsc --noEmit`, `npm run lint`, `npm run build`, and `npm test` pass.
- [ ] `createRoom` tests cover: it returns a `hostToken` and a `roomId` matching `ROOM_ID_PATTERN`; the stored doc has `version` 1, phase `lobby`, `round` null, `promptCount` equal to the request's prompt count, the request's `timerSeconds`, `createdAt` equal to the fake `now`, and `expiresAt` that many `ROOM_TTL_SECONDS` later; its `hostTokenHash` equals `hashToken(hostToken)` and no token appears in the stored doc; `verifyPassword` accepts the password (and a differently cased, padded one) against the stored `passwordHash`, which is not the plaintext; `listPlayers` is `[]` (the host has no record); every prompt is readable through `getPrompt(i)` in order, with its accepted answers; two creates return distinct room ids and host tokens; when the store reports `"id_taken"` for the first calls the service retries with a different id and succeeds, and when it reports `"id_taken"` on every call, `ROOM_ID_ATTEMPTS` calls are made and the result is a `GameError` with code `store_unavailable`. A test fails if the host is stored as a player, if the retry reuses the same id, or if the attempt count is off by one.
- [ ] `joinRoom` ordering tests, one case per rule, each failing when the order changes: an unknown room id, an id failing `ROOM_ID_PATTERN`, and an uppercased id of an existing room (which joins) give, respectively, `room_not_found` (the first two, with no store call for the pattern failure) and success; a room in `ended` with a wrong password gives `game_ended` (not `wrong_password`); a wrong password with a name that fails `normalizeName` gives `wrong_password` (not `invalid_request`); an empty password (`""`) gives `wrong_password`; the right password with a whitespace-only name and with a name over `NAME_MAX_LEN` gives `invalid_request`; a differently cased or padded password joins.
- [ ] `joinRoom` result tests: success returns `{ playerId, token }` with `playerId` matching `PLAYER_ID_PATTERN`; `listPlayers` then holds one record whose `name` and `nameKey` are those `normalizeName` gives (`"  Bob   Smith "` stores `Bob Smith` / `bob smith`), whose `tokenHash` equals `hashToken(token)`, and whose `joinedAt` is the fake `now` (the token itself is not stored); joining `"Bob"` after `"bob "` gives `name_taken`; a name differing in case only from an existing one is taken, and a different name is free; 50 joins succeed, `listPlayers` has `MAX_PLAYERS` entries and does not contain the host (asserted before the next step), and the 51st gives `room_full`; joining is accepted when the doc is in `answering` and in `revealed` (the new player is not in the round's `playerIds`); when the store reports `"id_taken"` for the first calls the service retries with a new `playerId` and succeeds without having claimed the name twice, and when it reports `"id_taken"` on every call, `ROOM_ID_ATTEMPTS` `addPlayer` calls are made and the result is `store_unavailable`; two concurrent joins (`Promise.all`) with the same name give one success and one `name_taken`.
- [ ] `getRoomView` auth tests, one case per rule, each failing when the order or check changes: an id failing the pattern, an unknown room, and an expired room (fake clock past `expiresAt`, passed to both the store and `GameDeps`) give `room_not_found` even when `auth` is null; `auth` null on an existing room gives `unauthorized`; a host session with the right token succeeds and one with another token gives `unauthorized`; a player session succeeds with its token and gives `unauthorized` for a wrong token, for a `playerId` that is not in the room, and for a host token presented as a player session; a session for room A presented to room B gives `unauthorized`. The tests fail if `getRoomView` returns any state before both the room lookup and the token check pass.
- [ ] `getRoomView` view tests: in `lobby` a host session gives `viewer` `{ role: "host" }` and a player session gives `{ role: "player", playerId, name }`, `players` lists the players in join order (a player that joined later with an earlier-sorting name still comes after, and the host is absent), `round` and `reveal` are null, and `promptCount`, `timerSeconds`, `roomId`, and `serverNow` (the fake `now`) are set; serializing the host's and a player's lobby view finds none of `passwordHash`, `hostTokenHash`, any `tokenHash`, `nameKey`, any prompt text, or any accepted answer (the fixture gives each a unique string); in `answering`, with some players having answered, `answeredPlayerIds` holds only the ids of `round.playerIds` that answered, in `round.playerIds` order, the answer texts appear nowhere in another player's view or the host's view, a player viewer's `myAnswer` is their own stored text, and `myAnswer` is `null` for the host, for a player who has not answered, and for a player who joined after the round started; in `revealed` and `ended`, `reveal` is the stored reveal, `answeredPlayerIds` and `myAnswer` follow `buildRoomView`'s rules for a reveal, and `getRoomView` reads no answers hash (a store wrapper counting `listAnswers` calls sees none); a `revealed` or `ended` doc whose reveal is missing gives a `GameError` with code `internal`. The `answering` and `revealed` cases fail if `listAnswers` text reaches the view or if a prompt other than `round.prompt` is present.
- [ ] `getRoomView` is read-only in this ticket: calling it repeatedly leaves the stored doc (including `version`) and the answers unchanged, and a round whose deadline has passed stays in `answering` (the finalize step is the next service ticket's).
- [ ] (respec 1) No module with `"use client"` imports `service.ts` (the typecheck and `import "server-only"` guard it). The service compares no answer text: a test stores an answer with mixed case, padding, and punctuation (for example `"  PiZza!! "`) and a player viewer's `myAnswer` in `answering` equals that stored text exactly; the test fails if the service normalizes, trims, or otherwise rewrites the answer.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-22

- Underspecified: a criterion asked review to confirm by reading the diff that `service.ts` imports neither `normalize.ts` nor `match.ts`, a search over code no test can fail.
- Changed: that clause is replaced by a behavior criterion (`myAnswer` passes the stored text through unchanged, pinned by a test); Scope now says the `createRoom` retry rebuilds the doc with the new id, states the Version-on-a-swap rule for test setup, and gives the existing-tests rule in rule form.
- No branch work exists yet; nothing to keep or discard.

## Rework 1 - 2026-11-24 (review)

Findings (reports/SCH-010-review-6.md; tip 6909c1c; code correct):
- `src/lib/game/service.test.ts:202`: the `room_not_found` check for a join with a pattern-failing room id has no failing break (break 2 fails only the no-store-call check at L203).
- Commit 6909c1c message sentence "createRoom, joinRoom, and getRoomView run their checks in a fixed order..." is wrong for createRoom (contract).

### Required fixes
- [x] In a scratch mutation, change `service.ts:54` to throw `GameError("invalid_request", ...)`; record that the test fails at L72. If it does not fail, delete the L202 assertion.
- [x] Amend the commit message sentence to start "joinRoom and getRoomView run their checks in a fixed order: ..."; the rest is unchanged.
