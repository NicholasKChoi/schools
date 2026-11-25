# SCH-007: Add pure room rules and server auth helpers

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M1
- **Priority**: high
- **Risk**: high
- **Invariants**: Prompts stay hidden until played (`rules.buildRoomView` is the only code that turns a room into the payload every client receives); Room password gates the room (`auth.ts` holds the password and token checks the service's auth ordering rests on; its `src/lib/**` path matches); No answer shown before the reveal (guards behavior it changes: the `answering` view carries answered ids only, never text; the entry's path globs do not match this ticket's files); One server-side matching function (its `src/**` path matches the new files; this ticket compares no answers, and `rules.ts` never imports `normalize.ts` or `match.ts`)
- **Unverified assumptions**: none
- **LOC estimate**: 220 (business logic only: `rules.ts` ~140 for four transition functions, `shouldCloseRound`, and `buildRoomView`; `auth.ts` ~80 for password hash and verify, id generation, token generation and hash; tests excluded)
- **Depends on**: SCH-004
- **On merge**: none
- **Source**: design/M1.md Modules (`auth.ts`, `rules.ts`), Contracts > Service ("Version on a swap", "View input", the `RoundView` per-phase table) and "Ids and tokens", Behavior rules > Room lifecycle and finalize step; plans/M1.md outline E; M1.3, M1.4, M1.6

## Context

The game service needs pure state-transition and view-building functions and the server's password, token, and id helpers; this ticket adds them with no store, route, or client code. At stake: `buildRoomView` builds the one payload every phone receives, so it must carry only the fields the design lists (never prompts other than the current one, accepted answers, hashes, or other players' answer text before the reveal), and the transition functions encode the only legal room lifecycle.

## Scope

Both new modules are server-only: each starts with `import "server-only"` (the Vitest alias to `src/test/server-only-stub.ts` comes from SCH-004). Use the design's export names exactly. Types and constants come from SCH-004's `src/lib/game/types.ts` and `limits.ts`; `rules.ts` is pure (no I/O, no clock, no randomness, no `node:` import; its tests show this by calling every function with fixed inputs) and `auth.ts` uses only `node:crypto` (imported by that specifier, so a test can partially mock it) and the global `globalThis.crypto.getRandomValues`. Neither imports `normalize.ts`, `match.ts`, `schemas.ts`, `errors.ts`, or the store.

New `src/lib/game/auth.ts`:

- `hashPassword(password: string): Promise<string>` and `verifyPassword(password: string, stored: string): Promise<boolean>` (async: scrypt from `node:crypto` must not block the event loop). The Password rule's `trim().toLowerCase()` is applied inside both functions, so no caller can forget it. The stored form is `scrypt$<saltB64>$<hashB64>` (the `RoomDoc.passwordHash` format); a fresh random salt per hash; scrypt parameters and salt length are the implementer's choice (design "Left to tickets"; scrypt's default `maxmem` accepts the default N=16384, and a larger N needs a `maxmem` option). `verifyPassword` (respec 1): after `trim()`, a password whose length is `0` or above `PASSWORD_MAX_LEN` returns `false` before scrypt runs (the design's Password rule measures length after trim, so a valid password with surrounding whitespace is not over-long; the guard also keeps scrypt off huge inputs). Otherwise it derives the key and compares it with `timingSafeEqual` from `node:crypto`, after checking that the decoded stored hash has the derived key's length (the real `timingSafeEqual` throws `RangeError` on unequal lengths), and returns the comparison's result. It returns `false`, never throws, for wrong case-insensitive text and for a malformed `stored` value (wrong part count, wrong prefix, bad base64, wrong decoded length).
- `newRoomId(): string` (10 chars) and `newPlayerId(): string` (12 chars), each drawn with the global `globalThis.crypto.getRandomValues`, looked up at call time (not captured at import, and not `webcrypto` or `randomFillSync` from `node:crypto`), filling the array it is given (respec 1), from the alphabet `abcdefghjkmnpqrstuvwxyz23456789` with no modulo bias (the alphabet has 31 characters, which does not divide 256, so bytes that would skew the draw are discarded and redrawn).
- `newToken(): string`: base64url (no padding, no `.`) of at least 24 random bytes, used for the host token and player tokens.
- `hashToken(token: string): string`: SHA-256 hex of the token. `verifyToken(token: string, tokenHash: string): boolean`: hashes `token` and compares the digest bytes to the decoded `tokenHash` bytes with `timingSafeEqual` from `node:crypto`, after checking the decoded lengths are equal, and returns the comparison's result (respec 1); returns `false`, never throws, when `tokenHash` has a different length or is not a valid digest.

New `src/lib/game/rules.ts` (types `RoomDoc`, `PlayerRecord`, `Prompt`, `RoundReveal`, `Viewer`, `RoomView` from `types.ts`):

- `startRound(doc: RoomDoc, players: PlayerRecord[], prompt: Prompt, index: number, now: number): RoomDoc`. Here `index` is the round index (the 0-based number, not an answer index). Returns a new doc, phase `answering`, `round = { index, prompt: prompt.text, startedAt: now, deadline: now + doc.timerSeconds * 1000, playerIds }` where `playerIds` are all of `players` in join order (`joinedAt`, then `playerId`, whatever order the caller passes them in) and never the host. Only the prompt's text reaches the doc: `prompt.answers` is not copied anywhere. Legal only from `lobby` with `index` 0, or from `revealed` with `index === round.index + 1` and `index < promptCount`; any other call throws a plain `Error` (a caller bug that surfaces as 500 `internal`, as design/M1.md gives for `swapRoom`'s bad `next.version`). The minimum-player check stays in the service (`not_enough_players`), not here.
- `markRevealed(doc: RoomDoc): RoomDoc`: `answering` to `revealed`, `round` kept; any other phase throws a plain `Error`.
- `endGame(doc: RoomDoc): RoomDoc`: `revealed` with `round.index === promptCount - 1` to `ended`, `round` kept (the last round stays); any other state throws a plain `Error`.
- None of the three transition functions changes `version` (the service sets `version + 1` right before `swapRoom`; design "Version on a swap"), and none mutates its input.
- `shouldCloseRound(doc: RoomDoc, answeredCount: number, now: number): boolean`: `true` iff `doc.phase === "answering"` and (`answeredCount >= round.playerIds.length` or `now >= round.deadline + ROUND_GRACE_MS`). Any other phase gives `false`.
- `ViewInput` (exported type, shape as design/M1.md "View input") and `buildRoomView(input: ViewInput): RoomView`, built field by field (no object spread of `doc`, a `PlayerRecord`, or a `RoundState`): `roomId`, `serverNow` = `input.now`, `viewer` = `input.viewer`, `players` = `{ playerId, name }` only, in join order (`joinedAt`, then `playerId`) regardless of input order, `promptCount`, `timerSeconds`, `phase`, `round`, `reveal`. `round` is `null` in `lobby`; otherwise a `RoundView` of `index`, `prompt`, `deadline`, `playerIds` (copied from `doc.round`), `answeredPlayerIds`, `myAnswer` per design/M1.md's per-phase table: in `answering` from `input.answering` (and `myAnswer` forced to `null` for a host viewer even if the input carries one); in `revealed` and `ended` from `input.reveal` (`answeredPlayerIds` = playerIds of entries with `answer !== null`, in `round.playerIds` order, not reveal order; `myAnswer` = the player viewer's own entry `answer`, else `null`, always `null` for the host). `reveal` is `input.reveal` in `revealed`/`ended`, else `null`. An input inconsistent with `doc` throws a plain `Error` instead of building a view: a non-lobby phase with `doc.round` null; `answering` without `input.answering`; `input.answering` outside `answering`; `input.reveal` missing in `revealed`/`ended`, present in another phase, or with a `roundIndex` different from `round.index`.
- Docs: none become untrue (the README covers setup only; the design is the contract reference).
- Existing tests: the search for tests this change alters found only `src/components/harness-fixture.test.tsx`, which does not depend on it; no existing test needs a new expected value.

Colocated tests `src/lib/game/{auth,rules}.test.ts`, each starting with `// @vitest-environment node`.

**Out of scope:** `service.ts`, `deps.ts`, `normalize.ts`, `match.ts`, the store, route handlers, client code and UI; deciding `not_host`, `stale_state`, `not_enough_players`, auth ordering, or any `GameError` (the service owns them, so these functions throw plain `Error` only); the finalize step's store calls; changing `types.ts`, `limits.ts`, or `vitest.config.mts` (SCH-004's); editing `REPO.md` or `BACKLOG.md`.

## Diagrams

`rules.ts` implements the room lifecycle state machine; its transitions are:

```mermaid
stateDiagram-v2
  [*] --> lobby: created (service)
  lobby --> answering: startRound(index 0)
  answering --> revealed: markRevealed, after shouldCloseRound is true
  revealed --> answering: startRound(index + 1), index < promptCount
  revealed --> ended: endGame, round.index === promptCount - 1
```

Every other (phase, call) pair throws a plain `Error`.

## Acceptance criteria

- [ ] Every export design/M1.md lists for `auth.ts` and `rules.ts` (`hashPassword`, `verifyPassword`, `newRoomId`, `newPlayerId`, `newToken`, `hashToken`, `verifyToken`; `startRound`, `endGame`, `markRevealed`, `shouldCloseRound`, `buildRoomView`, `ViewInput`) exists under that name with the shapes in Scope; `npx next typegen && npx tsc --noEmit`, `npm run lint`, and `npm run build` pass. (respec 1) Both files start with `import "server-only"`: this is the ticket's one review-only check, because under the Vitest alias to an empty stub no test can fail when the import is missing. `rules.ts` purity is shown by the `rules.ts` tests below (fixed inputs, deep-equal results, input not mutated).
- [ ] (respec 1) A `startRound` table covers: from `lobby` with index 0 gives phase `answering` and `round` with the passed `index`, `startedAt` = `now`, `deadline` = `now + timerSeconds * 1000` for a `timerSeconds` other than the default 60, and `prompt` equal to the prompt's text; from `revealed` with `round.index + 1` starts the next round; `playerIds` equal exactly the passed players' ids sorted into join order when the caller passes them out of order; `version` is unchanged and the input doc is not mutated; illegal calls throw (index 1 from `lobby`, a skipped or repeated index from `revealed`, `index === promptCount`, any call from `answering` and from `ended`). A test fails if the accepted answers or any prompt other than `prompt.text` appear anywhere in the returned doc (the fixture prompt carries accepted answers, and the returned doc is serialized and searched for them).
- [ ] A `markRevealed` and `endGame` table covers: `markRevealed` from `answering` gives `revealed` with `round` kept and `version` unchanged, and throws from `lobby`, `revealed`, and `ended`; `endGame` from `revealed` on the last round gives `ended` with the last `round` kept, and throws from `revealed` on a non-last round and from `lobby`, `answering`, and `ended`; neither mutates its input.
- [ ] A `shouldCloseRound` table covers each boundary: `answeredCount` one below `round.playerIds.length` with `now` below the deadline plus grace gives `false`; `answeredCount` equal to the player count gives `true` with `now` before the deadline; `now` exactly `deadline + ROUND_GRACE_MS` gives `true` and one millisecond earlier gives `false` with no answers; a round whose answers are all in does not wait for the host (the count is compared with `round.playerIds.length`, which never includes the host); every phase other than `answering` (including `lobby`, where `round` is `null`) gives `false` even when the count and clock would close a round. The table fails if the grace is not added to the deadline or if `>=` becomes `>`.
- [ ] A `buildRoomView` visibility test builds views for a host viewer and a player viewer in every phase and, for each, asserts the whole view (`toEqual` of the full object, so an added or spread field fails it) and that the serialized view contains none of the `passwordHash`, `hostTokenHash`, any player's `tokenHash` or `nameKey`, `joinedAt`, any accepted-answer text, or any prompt text other than `round.prompt` (the fixture gives each a unique string). It fails if `doc`, a `PlayerRecord`, or a `RoundState` is spread into the view.
- [ ] A `buildRoomView` per-phase table covers: `lobby` has `round: null` and `reveal: null`; `answering` with `input.answering` gives `answeredPlayerIds` and `myAnswer` from it, a host viewer gets `myAnswer: null` even when the input carries a text, and `reveal` is `null`; `revealed` and `ended` give `reveal` as passed, `answeredPlayerIds` equal to the playerIds of entries with `answer !== null` in `round.playerIds` order where the reveal's entry order differs from that order and one entry has `answer: null` (the test first asserts the two orders differ), `myAnswer` equal to a player viewer's own entry answer, `null` for a player with no answer, `null` for a player with no entry (joined mid-round), and `null` for the host; `ended` keeps the last round; `players` is in join order for unsorted input and holds only `playerId` and `name`; `serverNow` is `input.now`. Inconsistent inputs each throw: `answering` without `input.answering`, `input.answering` in another phase, `reveal` missing in `revealed` and in `ended`, `reveal` present in `lobby` or `answering`, a `reveal` for another round, and a non-lobby doc with `round: null`.
- [ ] `hashPassword`/`verifyPassword` tests cover: the password verifies against its own hash; a password differing only by case or surrounding whitespace verifies (`"  Pizza "` against the hash of `"pizza"`), and one that differs in inner text does not; (respec 1) a password whose trimmed length is exactly `PASSWORD_MAX_LEN` and which has surrounding whitespace verifies against its own hash (fails if the raw, untrimmed length is checked); `""`, a whitespace-only string, and a string whose trimmed length is above `PASSWORD_MAX_LEN` return `false`, do not throw, and do not run scrypt (the partially mocked `scrypt` from `node:crypto` is not called); two hashes of the same password differ (random salt) and both verify; the stored value has the three-part `scrypt$<salt>$<hash>` form; a malformed `stored` value (wrong part count, wrong prefix, non-base64 part) returns `false` without throwing. A test fails if the `trim().toLowerCase()` is dropped from either function.
- [ ] `hashToken`/`verifyToken`/`newToken` tests cover: `hashToken` returns 64 lowercase hex chars equal to the standard SHA-256 digest of the input (a published test vector); `verifyToken` accepts a token against its own hash, rejects another token, and returns `false` without throwing for a hash of the wrong length and for a non-hex string; `newToken` decodes (base64url) to at least 24 bytes, contains no `.` and no padding, and 100 calls give distinct values.
- [ ] `newRoomId`/`newPlayerId` tests cover: lengths 10 and 12, every output matches `ROOM_ID_PATTERN` and `PLAYER_ID_PATTERN` over many draws, and no output contains `i`, `l`, `o`, `0`, or `1`; (respec 1) a test that stubs the global with `vi.spyOn(globalThis.crypto, "getRandomValues")`, the stub filling the array it is passed (so the number of bytes requested per call stays the implementer's choice) with bytes at and above the largest multiple of 31 below 256 first and valid bytes after shows those bytes never become characters (fails under `byte % 31` mapping, the realistic wrong implementation), and that one stubbed draw of known bytes in range maps to the expected characters of the alphabet.
- [ ] (respec 1) A test partially mocks `node:crypto` (`vi.mock` with `importActual`, so every other export stays real) to make `timingSafeEqual` observable, and asserts for both `verifyPassword` and `verifyToken`: on a matching input it is called with two buffers of equal length; the function returns the mock's result, so when the mock returns `false` for a matching input the function returns `false`; a `stored` or `tokenHash` whose decoded length is wrong returns `false` without calling it (and without throwing). The test fails if `timingSafeEqual` is replaced by `===` or `Buffer.equals`, or if the length check is dropped or made on the encoded strings instead of the decoded buffers.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-22

- Underspecified: the constant-time compare in `verifyPassword`/`verifyToken` was a review-only hotspot; the `getRandomValues` stub target and lookup time were unstated; the password length guard did not say it measures after trim or runs before scrypt; two criteria were code searches (`server-only`, no `node:` import in `rules.ts`).
- Changed: Scope pins the trim-then-length guard before scrypt, the decoded-length check before `timingSafeEqual` from `node:crypto`, and the call-time `globalThis.crypto.getRandomValues`; a new criterion partially mocks `node:crypto` to test `timingSafeEqual` use, the length check, and that scrypt is skipped for empty or over-long input; the bias test stubs via `vi.spyOn(globalThis.crypto, "getRandomValues")`; `server-only` is the one justified review-only check and the `node:` search is dropped; the `startRound` "never a host id" clause, which could not fail, is replaced by the sorted-ids equality.
- No branch work exists yet (SCH-004 is not integrated and this task has no branch), so nothing is lost.

## Rework 1 - 2026-11-24 (review)

Gate bounced: review (REQUEST CHANGES) at tip 9aeabcc487c867332a1478050bb8c51782dbe633. Report reports/SCH-007-review-6.md.

### Findings

- `src/lib/game/auth.test.ts:187`: the `resolves.toBe(false)` assertion in the four rows of "$name returns false for $case without calling timingSafeEqual" has no failing break in the record (A16, A17, K4, K7 fail on `not.toHaveBeenCalled` instead).

### Required fixes

- [ ] Run and record: `auth.ts:53` change `return false` to `throw new RangeError(...)`; both verifyPassword rows must reject.
- [ ] Run and record: `auth.ts:95` the same change; both verifyToken rows must reject. If a break cannot fail the assertion, delete the assertion.

