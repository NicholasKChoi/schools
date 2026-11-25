# SCH-007 implementer report (5)

- Ticket: SCH-007, Add pure room rules and server auth helpers
- Branch: `sch-007-room-rules-auth-helpers` (base `origin/main` at 93a2e02)
- Tip: `9aeabcc487c867332a1478050bb8c51782dbe633` (one commit)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-007-room-rules-auth-helpers`
- Own-commit check: skipped. The checkout did not exist before the `checkout.sh task` call.

## Files touched

- `src/lib/game/auth.ts` (new, 98 lines): server-only. Holds `hashPassword`/`verifyPassword` (scrypt N=16384 default, 16-byte salt, 32-byte key, `scrypt$<saltB64>$<hashB64>`), `newRoomId`/`newPlayerId` (rejection sampling at byte >= 248), `newToken` (32 bytes base64url), `hashToken`, and `verifyToken`.
- `src/lib/game/rules.ts` (new, 174 lines): server-only and pure. Holds `ViewInput`, `startRound`, `markRevealed`, `endGame`, `shouldCloseRound`, and `buildRoomView`.
- `src/lib/game/auth.test.ts` (new): `// @vitest-environment node`. Partially mocks `node:crypto` (`scrypt`, `timingSafeEqual` wrapped with `vi.fn(actual)`).
- `src/lib/game/rules.test.ts` (new): `// @vitest-environment node`. All inputs are fixed.

Business logic is 272 lines, against the ticket's estimate of 220.

## Tests

- `npx vitest run src/lib/game/auth.test.ts src/lib/game/rules.test.ts`: 84 passed, 0 failed.
- `npm test` (full suite): 7 files, 188 passed, 0 failed.
- Invariants the tests encode:
  - Lifecycle legality: `startRound` from lobby index 0 or revealed `round.index+1 < promptCount`. `markRevealed` only from answering. `endGame` only from the last reveal. Every other call throws.
  - Transitions keep `version` and never mutate the input doc or the players array.
  - Round `playerIds` are in join order with a playerId tiebreak.
  - No accepted answers or previous prompt text reach the doc.
  - `shouldCloseRound` boundaries: `>=` on the count and on `deadline + ROUND_GRACE_MS`. The host is never counted. Phases other than answering always give false.
  - `buildRoomView` visibility: full `toEqual` per phase and per viewer, plus a serialized search for every secret. The fixture doc and round carry extra stored-only fields (`prompts` with accepted answers, `round.answers`), so a spread leaks them.
  - Per-phase `answeredPlayerIds`/`myAnswer`, and the throws for inconsistent input.
  - Password normalization, the trim-then-length guard before scrypt, the salt, the stored format, and malformed stored values.
  - The SHA-256 test vector ("abc"). Token shape and length, plus uniqueness over 100 calls.
  - Id alphabet, length, and pattern. No modulo bias, and the global `getRandomValues` is looked up at call time.
  - `timingSafeEqual` is called with equal-length Buffers and its result is returned. When the decoded length is wrong, it is not called.
- Data preconditions (they assert the fixture, not the code, as common.md Tests asks; no production break can fail them):
  - `rules.test.ts` "takes answered ids from the reveal in round order": `expect(revealOrder).not.toEqual(round().playerIds)`. The ticket requires this one.
  - `auth.test.ts` "verifies a padded password whose trimmed length is the maximum": `expect(password.length).toBeGreaterThan(PASSWORD_MAX_LEN)`.
- No acceptance spec was added or edited (`acceptanceHarness` is empty and no criterion names one).

## Pre-existing tests edited

None.

## Doc claims

- `auth.ts` `UNBIASED_BYTE_LIMIT`: "Bytes at or above this would map onto the first characters more often than the rest." True: 256 % 31 = 8, so bytes 248..255 map onto alphabet indices 0..7. Mutation I4 shows them discarded.
- `rules.ts` `ViewInput`:
  - "After the finalize step." This is a caller contract from design/M1.md "View input".
  - "Non-null iff doc.phase === "answering"." and "Non-null iff doc.phase is "revealed" or "ended"." `buildRoomView` (`rules.ts` `buildRoomView`, `roundAnswers`) throws on either violation.
  - "Becomes serverNow." True: `serverNow: input.now`.
- Commit message: "compares hashes with timingSafeEqual". True: see `verifyPassword` and `verifyToken`.
- Test comments:
  - "Encoded length 44 like a real key, but decodes to fewer bytes". Node skips invalid base64 characters, so 40 valid characters decode to fewer than 32 bytes.
  - "Encoded length 64 like a real digest, but decodes to no bytes". `Buffer.from("zz…", "hex")` has length 0, checked with node.
  - "The largest multiple of 31 not above 256": 248 = 8 × 31.

## Pinned outputs

- `auth.test.ts` "maps in-range bytes onto the alphabet": the byte stream `[0,30,31,61,62,247,100,200,5,36,150,99]` gives `newPlayerId()` = `"a9a9a9hrff5g"`. This is `ALPHABET[b % 31]` computed by hand; `byte % 31` is the mapping the ticket names for in-range bytes.
- `auth.test.ts` "discards bytes that would bias the draw": the stream `248..255` then `0..11` gives `newRoomId()` = `"abcdefghjk"`.

## Bug regression

Not a Bug ticket.

## Mutation checks

All breaks ran in the scratch checkout `/home/choin/git/schools/.claude/code-factory/worktrees/mutate-SCH-007`.
- It was created with `checkout.sh scratch … mutate-SCH-007 sch-007-room-rules-auth-helpers sch-007-room-rules-auth-helpers`.
- It was provisioned with `npm ci` through run.sh. There is no codegen or acceptanceSetup.
- The scratch was created at the first commit, 81dd02f. The task tip was then amended to 9aeabcc with test fixes. The three changed files were copied into the scratch and committed there; `git diff FETCH_HEAD HEAD` against the fetched task branch was empty.
- A script applied each break in turn and ran the test file under `timeout 300 npx vitest run <file> --reporter=json`. After each break it ran `git checkout -- <file>` and then `git diff --exit-code`. Every reset passed (the script prints "reset ok" after the last one).
- `tree-record.sh` on the task checkout:
  - Before the scratch was created: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` (empty status listing).
  - Re-taken after the amend: identical.
  - After the scratch was removed: see the end of this report.

Each line below gives the break, the test or row it targets, and the assertion that failed on that item's own check.

### rules.ts

- R1 `startRound` deadline `now + 60*1000` (the default-timer alternative). Target: "starts round 0 from the lobby" (timerSeconds 45). Failed: `toEqual` of the next doc.
- R2 `startedAt: doc.createdAt`. Target: "starts the next round from a reveal". Failed: `next.round` `toEqual`.
- R3 `prompt: doc.round?.prompt ?? prompt.text`. Target: "starts the next round…". Failed: `not.toContain('previous-prompt-secret')`.
- R4 adds `answers: prompt.answers` to the round. Target: "starts round 0…". Failed: `not.toContain('accepted-secret-red')`.
- R5 `index: doc.round?.index ?? 0`. Target: "starts the next round…". Failed: round `toEqual` (index 0 vs 1).
- R6 no sort. Target: "puts round players in join order, then playerId…". Failed: `[pd,pc,pa,pb]`.
- R6b `byJoinOrder` by joinedAt only (the rejected alternative to "then playerId"). Targets: the same test (`[pa,pc,pb,pd]`) and buildRoomView "lists players by join order, then playerId…".
- R7 `version: doc.version + 1`. Target: "starts round 0…". Failed: `expect(next.version).toBe(7)` (got 8).
- R8 `Object.assign(doc, {phase})`. Target: "starts round 0…". Failed: `expect(input).toEqual(before)` (rules.test.ts:95).
- R9 `players.sort(byJoinOrder)` in place. Target: "starts round 0…". Failed: `expect(players).toEqual([bob, ann])`.
- R16 `phase` kept unless lobby. Target: "starts the next round…". Failed: `expect(next.phase).toBe("answering")`.
- R10 lobby `index >= 0`. Target row: "index 1 from the lobby". Failed: `toThrow`.
- R11 `index > round.index`. Target row: "a skipped index from a reveal". Failed: `toThrow`.
- R12 `index >= round.index && index <= round.index+1`. Target row: "a repeated index from a reveal". Failed: `toThrow`.
- R13 `index > promptCount`. Target row: "index equal to promptCount". Failed: `toThrow`.
- R14 `doc.phase !== "lobby"` in place of `=== "revealed"`. Target row: "the next index from answering". Failed: `toThrow`.
- R15 ended treated like lobby (restart from round 0). Target row: "index 0 from ended". Failed: `toThrow`.
- M1 markRevealed phase check removed. Target rows: lobby, revealed, ended. Each row failed its `toThrow`.
- M2 `round: null`, and M2b `version + 1`. Target row: "markRevealed from answering". Failed: `toEqual`.
- M3 mutates `doc.phase`. Target row: "markRevealed from answering". Failed: `expect(input).toEqual(before)` (line 146).
- E1 last-round check removed. Target row: "endGame from a reveal that is not the last". Failed: `toThrow`.
- E2 phase check removed. Target rows: "from answering on the last round" and "from ended". Each failed `toThrow`.
- E3 the working alternative that rejects only answering, ended, and a non-last reveal. Target row: "endGame from lobby". Failed: `toThrow`.
- E4 `round: null`. Target row: "endGame from the last reveal". Failed: `toEqual`.
- E5 mutates `doc.phase`. Target row: the same. Failed: input `toEqual` (line 146).
- S1 `answeredCount + 1 >=`. Target row: "one answer short…". Failed: true vs false.
- S2 `answeredCount >`, and S2b `>= length + 1` (the host counted). Target row: "every round player answered… (the host is never counted)". Failed: false vs true.
- S3 `now >`. Target row: "deadline plus grace exactly". Failed.
- S4 no grace. Target row: "one ms before deadline plus grace". Failed.
- S5 phase check removed. Target rows: revealed, ended. Both failed.
- S6 the working alternative that treats a missing round as empty and rejects only revealed and ended. Target row: "lobby". Failed.
- B1 `...doc` spread into the view. Target: all 8 visibility rows. Failed: `not.toContain('passwordhash-secret')`.
- B2 `...round` spread into the RoundView. Target: the 6 non-lobby visibility rows. Failed: `not.toContain('accepted-secret')`.
- B3 `...p` spread into PlayerView. Targets: the 8 visibility rows (`not.toContain('tokenhash-secret')`) and the players test (`toEqual`).
- B4 `serverNow: doc.createdAt`. Targets: the 8 visibility rows (full-view `toEqual`) and "stamps serverNow…" (1000 vs 999999).
- B5 lobby returns an empty RoundView. Target: "gives a lobby no round and no reveal". Failed: `view.round` `toBeNull`.
- B6b `reveal ?? {roundIndex:0, entries:[]}`. Target: the same test. Failed: `view.reveal` `toBeNull`.
- B6a `reveal ?? (doc.round && {…})`. Target: "takes answered ids and the player's own answer from the answering input". Failed: `view.reveal` `toBeNull`.
- B7 answering ids taken from `round.playerIds`. Target: the same test. Failed: `answeredPlayerIds`.
- B8 answering `myAnswer: null`. Target: the same test. Failed: `myAnswer` ("kiwi").
- B9 host override removed. Target: "gives the host no answer while answering…". Failed: `toBeNull`.
- B10 answered ids in reveal order (the rejected alternative). Target rows: revealed and ended "…in round order, not reveal order". Failed: `[pc,pa]`.
- B11 null answers kept. Target rows: the same. Failed: `[pa,pb,pc]`.
- B12 reveal entries replaced. Target rows: the same. Failed: `view.reveal` `toEqual(reveal)`.
- B13 ended gives `round: null` (the "ended keeps the last round" claim). Target row: ended. Failed: `answeredPlayerIds` undefined.
- B14 `myAnswer: null`. Target row: "a player with an answer". Failed: null vs "Apple".
- B15 a null answer becomes `""`. Target row: "a player with no answer". Failed.
- B16 no entry falls back to the first entry. Target row: "a player with no entry (joined mid-round)". Failed: "apple" vs null.
- B17 the host's lookup uses the first entry, and the host override is removed. Target row: "the host". Failed: "apple" vs null.
- T1 answering-input check removed. Target row: "answering without answering input". Failed: `toThrow(/needs its answering input/)` (a TypeError was thrown instead).
- T2 check removed. Target rows: "answering input in the lobby" and "…in revealed". Both failed `toThrow`.
- T3 check removed. Target rows: no reveal in revealed and in ended. Both failed `toThrow(/needs its reveal/)`.
- T4 check removed. Target rows: a reveal in the lobby and in answering. Both failed `toThrow`.
- T5 check removed. Target row: "a reveal for another round". Failed.
- T6 check removed. Target rows: answering and revealed with no round. Both failed `toThrow(/has no round/)`.

### auth.ts

- A1 `!timingSafeEqual`. Targets: "verifies a password against its own hash", "salts each hash, and both hashes verify" (the verify assertions), and the timingSafeEqual test's `expect(result).toBe(true)`.
- A2 verify without `passwordKey`. Target row: "case and surrounding whitespace at verify". Failed.
- A3 hash without `passwordKey`. Target row: "…at hash". Failed.
- A4 removes all whitespace (the rejected alternative to whole-text trim). Target row: "different inner text". Failed.
- A5 length guard on the untrimmed password (the rejected alternative). Target: "verifies a padded password whose trimmed length is the maximum". Failed.
- A6 empty check removed. Target rows: empty and whitespace-only. Both failed: `resolves.toBe(false)`.
- A7 max check removed. Target row: "over-long after trim". Failed.
- A8 guard moved after scrypt. Target: all 3 rows. Failed: `expect(scrypt).not.toHaveBeenCalled()`.
- A9 fixed salt. Target: "salts each hash…". Failed: `not.toBe`.
- A10 `join(":")`. Target: "stores scrypt$<saltB64>$<hashB64>". Failed: `toMatch`.
- A11 part-count check removed. Target row: "an extra part". Failed.
- A12 prefix check removed. Target row: "a wrong prefix". Failed.
- A13 lenient salt decode. Target row: "a non-base64 character in the salt". Failed: true vs false.
- A15 lenient hash decode. Target row: "a non-base64 character in the hash". Failed.
- A16 decoded-length check removed. Target row: verifyPassword "a wrong decoded length". Failed: `timingSafeEqual` `not.toHaveBeenCalled`.
- A17 length checked on the encoded string (44) with lenient decode (the rejected alternative). Target row: verifyPassword "a short decoded value". Failed: `not.toHaveBeenCalled`.
- A18 `key.equals` (the rejected alternative). Target: verifyPassword timingSafeEqual test. Failed: `toHaveBeenCalledTimes(1)`.
- A19 result ignored. Target: the same test. Failed: the `mockReturnValueOnce(false)` assertion.
- A20 Uint8Array arguments. Target: the same test. Failed: the `Buffer.isBuffer` assertion.
- A21 unequal lengths. Target: the same test. Failed: the length assertion (33 vs 32).
- K1 uppercase hex. Target: "hashes to the SHA-256 hex digest". Failed: `toMatch(/^[0-9a-f]{64}$/)`.
- K2 extra update. Target: the same test. Failed: the test-vector `toBe`.
- K3 negated. Target: "accepts a token…". Failed: `toBe(true)`.
- K3b compares lengths only. Target: the same test. Failed: "rejects another token" `toBe(false)`.
- K4 length check removed. Targets: row "is one byte short" (a RangeError) and "a wrong decoded length" (`not.toHaveBeenCalled`).
- K5 hex round-trip removed. Target row: "has trailing non-hex text". Failed: true vs false.
- K7 length checked on the encoded string (64) with no strictness (the rejected alternative). Targets: row "is not hex" (a RangeError) and "a short decoded value" (`not.toHaveBeenCalled`).
- K8, K9, K10, K11 are the same four breaks as A18–A21, applied to verifyToken. They failed the same four assertions of the verifyToken timingSafeEqual test.
- N1 base64 with padding. Target: the newToken test. Failed: `not.toMatch(/[.=]/)`.
- N2 base64 without padding. Target: the same test. Failed: `toMatch(/^[A-Za-z0-9_-]+$/)`.
- N3 16 bytes. Target: the same test. Failed: `>= 24`.
- N4 constant bytes. Target: the same test. Failed: distinct set size 1 vs 100.
- I1 `o` in the alphabet. Target: both id rows. Failed: `not.toMatch(/[ilo01]/)`.
- I2 and I2b lengths 11 and 13. Target: the respective rows. Failed: `toHaveLength`.
- I3 `A` in the alphabet. Target: both rows. Failed: the pattern `toMatch`.
- I4 no discard (`byte % 31`, the rejected alternative). Target: "discards bytes that would bias the draw". Failed: "abcdefghab".
- I5 `getRandomValues` captured at import (the rejected alternative). Targets: the bias test and the mapping test. Both failed.
- I6 scaled mapping (`floor(b*31/248)`). Target: "maps in-range bytes onto the alphabet". Failed.

### Items removed instead of matched

- verifyPassword's empty-salt guard and its row: no break could fail the row, because an empty salt still derives a different key. Both were deleted.
- The `view.round?.index` assertion in the revealed/ended test: no break could fail it on its own check, so it was deleted.

## Codegen, build, lint

- Codegen: not set.
- `npm run build`: passed. It needs `fonts.googleapis.com` (next/font Google in `layout.tsx`); the sandbox denied that host on the first try, and the build passed once the host was allowed.
- `npm run lint && npm run typecheck` (`next typegen && tsc --noEmit`): zero issues.
- `git diff --stat origin/main` shows only the 4 new files. The build left no stray changes.

## Invariant check

- **Prompts stay hidden until played**: upheld. `buildRoomView` builds the view field by field. Only `round.prompt` reaches the view, and `startRound` copies only `prompt.text`. Mutations B1, B2, R3, and R4 cover this.
- **Room password gates the room**: upheld. `verifyPassword` and `verifyToken` return false and never throw on malformed input, and they compare in constant time.
- **No answer shown before the reveal**: upheld. The answering view carries the answered ids from the input plus the viewer's own text only, and the host always gets null.
- **One server-side matching function**: upheld. Neither file imports `normalize.ts` or `match.ts`, and no answers are compared.
- Both files start with `import "server-only"`. This is the review-only check.

## Unverified assumptions added

None. The node:crypto mock wraps the real implementations, so Node's real behavior is exercised. The `getRandomValues` stub only replaces randomness.

## Out-of-scope findings

- `npm run build` needs network access to Google Fonts (`src/app/layout.tsx`, `next/font/google` Geist). It fails in a network-restricted sandbox.
- Vitest warns that `vite-tsconfig-paths` is redundant ("Vite now supports tsconfig paths resolution natively") in `vitest.config.mts`.

## Scratch removal and final tree record

- `checkout.sh remove … mutate-SCH-007`: removed.
- `tree-record.sh` on the task checkout afterwards: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` with an empty status listing. This is identical to the record taken before the scratch was created.
- Nothing started during the run is still running.

## Status

`needs_review`
