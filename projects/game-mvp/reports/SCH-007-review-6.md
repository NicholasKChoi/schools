# SCH-007 review (6)

- Branch: `sch-007-room-rules-auth-helpers`, tip `9aeabcc487c867332a1478050bb8c51782dbe633` (one commit)
- Base: `origin/main` (93a2e02). Full review (first review of this ticket, no delta mode).
- Scratch: `worktrees/review-sch-007-room-rules-auth-helpers`, provisioned with `npm ci`.

## Verdict: REQUEST CHANGES

The code is correct against the contract, and lint, typecheck, build, and the two new test files all pass.
One blocking `test` finding: the implementer's mutation record has no break that fails one assertion.
The fix is a record update. No production code needs to change.

## Blocking findings

1. `src/lib/game/auth.test.ts:187` - test - In the four rows of "$name returns false for $case without calling timingSafeEqual", the assertion `await expect(run(secret, corrupt(stored))).resolves.toBe(false)` has no failing break in the implementer's record. The record's breaks for these rows (A16, A17, K4, K7) all fail on `expect(timingSafeEqual).not.toHaveBeenCalled()` instead. With `timingSafeEqual` mocked to return `false`, none of those breaks can move the `resolves.toBe(false)` value. The assertion is not dead: it carries the criterion's "(and without throwing)" clause. It still needs a recorded break. - why it matters: review rule: every assertion the diff adds needs a break in the record that fails it, and an assertion without one is blocking. - direction: no code change. Run and record two breaks in a `mutate-SCH-007` scratch:
   - (a) `src/lib/game/auth.ts:53`: change `return false` to `throw new RangeError("stored hash has the wrong length")`. This line handles both verifyPassword rows: the short decoded value hits `expected === null`, and the wrong length hits `expected.length !== KEY_BYTES`. Before the break the promise resolves to `false`. After the break it rejects, so `resolves.toBe(false)` fails on both verifyPassword rows. `not.toHaveBeenCalled` still passes, so the failure comes from this assertion alone.
   - (b) `src/lib/game/auth.ts:95`: make the same change. The `zz…` hash decodes to 0 bytes and the 62-char hash decodes to 31, so both verifyToken rows hit this line. `resolves.toBe(false)` fails on both verifyToken rows (before: `false`; after: rejects with RangeError).
   - Record both breaks in the next implementer report.

## Spec gaps

None.

## Acceptance criteria

1. Exports, shapes, typecheck, lint, build, and `server-only`: **pass**.
   - Every listed export exists under its design name with the Scope signatures (`auth.ts`, `rules.ts`).
   - I ran `npm run lint` (eslint): 0 issues.
   - I ran `npm run typecheck` (`next typegen && tsc --noEmit`): clean.
   - I ran `npm run build`: passed.
   - Both files start with `import "server-only"` (auth.ts:1, rules.ts:1). This was checked by review, as the criterion asks.
2. `startRound` table: **pass**.
   - Tests: rules.test.ts:72-133. Lobby index 0 uses timerSeconds 45, so the deadline is 55_000. The next round from a reveal is covered.
   - Unsorted players come out sorted with a joinedAt tie. Version stays 7, and the input doc and players array are not mutated.
   - Six throw rows. The accepted answers and the previous prompt are searched for in the serialized doc.
3. `markRevealed` and `endGame` table: **pass** (rules.test.ts:136-160).
4. `shouldCloseRound` boundaries: **pass**.
   - Tests: rules.test.ts:162-176. Covers one short, all in, exactly deadline+grace, one ms before, and lobby/revealed/ended with closing count and clock.
   - The `>=` operator and the grace term are each pinned by a row.
5. `buildRoomView` visibility: **pass**.
   - Tests: rules.test.ts:216-276. 8 rows (4 phases x host/player), each with a full `toEqual` of the view.
   - The serialized view is searched for each secret. The `leakyDoc` fixture adds `prompts` and `round.answers`, so a spread fails the test.
6. `buildRoomView` per-phase table: **pass**.
   - Tests: rules.test.ts:278-355.
   - The four `myAnswer` cases (own, no answer, no entry, host) run only for `revealed`. `ended` is covered for own answer and host by the visibility rows. See note 2.
7. `hashPassword`/`verifyPassword`: **pass** (auth.test.ts:43-103). The trim-then-length guard is tested with a padded maximum and with scrypt spied.
8. `hashToken`/`verifyToken`/`newToken`: **pass**.
   - Tests: auth.test.ts:105-138.
   - The SHA-256("abc") vector `ba7816bf…15ad` is correct.
9. `newRoomId`/`newPlayerId`: **pass**.
   - Tests: auth.test.ts:192-227.
   - The `vi.spyOn(globalThis.crypto, "getRandomValues")` stub fills the array it is given.
   - The bias test is pinned against `byte % 31`. I recomputed the hand-checked mapping `"a9a9a9hrff5g"`: correct.
10. `timingSafeEqual` partial mock: **pass** as a test. Its mutation record has the gap in finding 1.
11. No INVARIANTS.md regressions: **pass** (below).

## Invariants touched

- **Prompts stay hidden until played**: holds.
  - `startRound` copies only `prompt.text` (rules.ts:60).
  - `buildRoomView` builds every field explicitly (rules.ts:160-173, 141-148), and `players` keeps only `playerId`/`name` (rules.ts:164-167).
- **Room password gates the room**: holds.
  - `verifyPassword` applies the trim/length guard before scrypt (auth.ts:46-47).
  - The stored value is decoded strictly with a round-trip check (auth.ts:31-34). The decoded length is checked before `timingSafeEqual` (auth.ts:53, 95).
  - On malformed input both functions return `false` and never throw. I confirmed the decode behavior by running `node`: a `!!!!`-prefixed 44-char key decodes to 29 bytes, `zz…` hex decodes to 0 bytes, and a trailing `zz` decodes to 32 bytes, which the hex round-trip check then rejects.
- **No answer shown before the reveal**: holds. The answering view carries the input's answered ids and the viewer's own text. The host is forced to `null` (rules.ts:147).
- **One server-side matching function**: holds. Neither file imports `normalize.ts`/`match.ts`, and no answer texts are compared. The `answer !== null` filter is a presence check, not a sameness check.

## spec-checklist.md

- Contracts, Scope, and Naming: names match the design Modules table, CONTEXT.md, and the `ViewInput` contract exactly.
- Nothing listed as out of scope is implemented.
- scrypt parameters, salt length, and token bytes are design "Left to tickets", not open questions.
- Game rules items:
  - The `src/app/**`/`src/components/**` items do not apply.
  - Password check: no route or action is added.
  - The payload omits unplayed prompts and accepted answers. This is verified by the code and by the visibility test.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## Non-blocking notes

1. The `markRevealed`/`endGame` throw rows use `toThrow(Error)` (rules.test.ts:158), which also accepts a `TypeError`. The ticket says "plain Error". The `startRound` rows match on `/^startRound:/` and the `buildRoomView` rows match on messages. Matching on `/^markRevealed:|^endGame:/` would pin the throw to the guard rather than to a crash.
2. Per-phase `myAnswer` for a no-answer player and a no-entry player is tested only for `revealed`. The `ended` path runs the same code (rules.ts:111-131), so no realistic break separates the two phases.
3. `viewer: input.viewer` and `reveal: input.reveal` are passed by reference (rules.ts:163, 172), as the ticket specifies. A host `Session` (`{ role, token }`) can be assigned to `Viewer` (`{ role: "host" }`) without a type error. So if a service passed the session as the viewer, `token` would be echoed in the view. The only reader would be the host, who already holds the token, so nothing leaks to others. Building `viewer` field by field would close this off. This is for the service ticket to watch.
4. The two data-precondition assertions (rules.test.ts:305, auth.test.ts:60) have no break, by design: common.md Tests requires them, and no production change can move them. I did not count them as missing record entries.
5. Record timing in the implementer report: the scratch was created at 81dd02f, and the amended tip's files were then copied into it. The report says the scratch then matched the tip, but it does not say outright that every break was run after that copy. I accepted the record as run against the tip.
6. Out of scope (the implementer already reported these): `npm run build` needs `fonts.googleapis.com`/`fonts.gstatic.com`; Vitest warns that `vite-tsconfig-paths` is redundant.

## Conventions

- Test layout matches `src/lib/game/auth-header.test.ts:9-35` and `schemas.test.ts:20-50`: `// @vitest-environment node`, `it.each` tuple tables with a leading name, small builder helpers, and relative imports within `src/lib/game`.
- The module style matches `auth-header.ts:1-22`: module constants, small named functions, no logging.
- No table or helper violations: repeated cases are rows, and shared setup lives in builders (`doc`, `round`, `player`, `viewInput`, `phaseInput`, `stubBytes`, `replacePart`).
- No trust-boundary input is added.
- Comments:
  - Checked against the code and true: `UNBIASED_BYTE_LIMIT`, the `ViewInput` field docs, `FIRST_BIASED_BYTE`, the base64/hex decode comments (verified with node), and the fixture comments at rules.test.ts:39, 178, and 217.
  - No factory ids or process history appear in code or in the commit message.

## Correctness

Checked with no defect found:

- startRound legality: the lobby requires index 0; revealed requires a non-null round and `index === round.index + 1`; and `index < promptCount` in both cases.
- endGame uses `round?.index !== promptCount - 1`.
- shouldCloseRound uses `>=` on both terms, and an answering doc with a null round returns `false`.
- Rejection sampling: `256 - 256 % 31 = 248`, `>=` discards, and `getRandomValues` is looked up at call time with `this` bound.
- The stored format and strict base64 round-trip; no swallowed errors.
- No resources, timers, or concurrency.

`REPO.md` Review checklist:

- Every diff:
  - The diff uses no Next.js APIs.
  - It reads no request data.
  - It adds no `"use client"` files.
- Shared code: `next.config.ts` is untouched.
- App UI: not touched.

## UI inspection

Not run: the diff changes no UI.

## Coverage

- Files reviewed in full: `src/lib/game/auth.ts`, `src/lib/game/rules.ts`, `src/lib/game/auth.test.ts`, `src/lib/game/rules.test.ts`.
- Context read: `types` contract (design/M1.md), `auth-header.ts`, `auth-header.test.ts`, `schemas.test.ts`, `eslint.config.mjs`, `vitest.config.mts`, `tsconfig.json`, `src/test/server-only-*`.
- Commands run in the scratch:
  - `npm run lint`, `npm run typecheck`, and `npm run build`: all pass.
  - `npx vitest run` on the two new files: 84/84 pass.
- No acceptance or browser tests were run, and none exist. The LSP tool was not available; there are no callers yet, since these are new modules.
- `LESSONS.md` has no entries. `REVIEW.md` does not exist at the repo root.
