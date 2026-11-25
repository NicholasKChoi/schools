# SCH-010 implementer report

- Ticket: SCH-010 (Add the game service: create room, join, room view)
- Branch: `sch-010-game-service-create-join`, base `origin/main` (1d0cc14)
- Tip: `6909c1c67513c604b6bc141b018346b4a94024fa` (one commit, local only)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-010-game-service-create-join`
- Own-commit check: skipped. The checkout did not exist before the `checkout.sh task` call, so there was no pre-call record.
- Status: **needs_review**

## Files touched

- `src/lib/game/service.ts` (new, 215 lines): `GameDeps`, `AuthInput`, `createRoom`, `joinRoom`, `getRoomView`. Internal helpers: `parseRoomId` (lowercase, then pattern check), `loadRoom`, `authenticate` (the shared auth step, returns `{ roomId, doc, players, viewer }` for the round operations to reuse), `answeringInput`, `revealInput`.
- `src/lib/game/service.test.ts` (new, node environment): 42 tests on `createMemoryRoomStore(now)` with the same fake `now` as `GameDeps.now`. A per-test wrapper counts store calls and can override a method.

## Tests

- `npx vitest run src/lib/game/service.test.ts`: 42 passed, 0 failed.
- `npm test` (full suite): 14 files, 392 passed, 0 failed.

Invariants the tests encode:
- Password gate and order of checks: the room id check runs before any store call. `room_not_found` comes before `unauthorized` even when there is no session. `game_ended` beats `wrong_password`, which beats `invalid_request`. A host token is checked only against `hostTokenHash`, and a player token only against that player's `tokenHash` in that room. A session from room A gets nothing from room B.
- Prompts stay hidden: lobby and answering views never contain prompt texts or accepted answers. In answering, the only prompt text is `round.prompt`. Lobby views carry no hash and no nameKey.
- No answer text before the reveal: in `answering`, other players' answer text is in no view (the host's included). `answeredPlayerIds` holds round players only, in `round.playerIds` order. `myAnswer` is the stored text, passed through unchanged (`"  PiZza!! "`), and only for a player who is in the round.
- After a reveal: the view never reads the answers hash (`listAnswers` call count stays at zero). A missing reveal gives `GameError("internal")`.
- Read-only: `getRoomView` leaves the doc (including `version`) and the answers unchanged, even past deadline plus grace.
- The host has no `PlayerRecord`. Retries generate a new id on each attempt and stop after exactly `ROOM_ID_ATTEMPTS` calls.

No acceptance spec was added or edited (`acceptanceHarness` is empty).

## Pre-existing tests edited

None.

## Doc claims

- `service.ts:parseRoomId` doc comment: "Lowercases the raw id; an id failing the pattern is `room_not_found` without a store call." This is true: `parseRoomId` calls `rawRoomId.toLowerCase()`, tests `ROOM_ID_PATTERN`, and throws `roomNotFound()` before `loadRoom` runs in both `joinRoom` and `authenticate`.
- `service.ts:AuthInput` doc comment: "From parseAuthHeader." The design's Caller tables give `auth` as coming from `parseAuthHeader`, and `parseAuthHeader` returns `Session | null` (`auth-header.ts`).
- Test comment in `service.test.ts` (createRoom retry): "Succeeds only when the last allowed attempt is made, so one attempt too few rejects." The wrapper returns `id_taken` while `tried.length < ROOM_ID_ATTEMPTS`. Mutation #14 confirmed the rejection.
- Test comment (join retry): "A failed attempt that claimed the name would make the next attempt name_taken." Mutation #49 confirmed it: the test rejected with `name_taken`.
- Test comment (answering): "The store holds Cy's answer first; round order puts Ann first." The fixture submits Cy's answer before Ann's, and a precondition asserts the round order.
- Commit message: "createRoom, joinRoom, and getRoomView run their checks in a fixed order: room id pattern, room lookup, then the password or session token". This matches `service.ts` lines 124-131 and 69-81.

## Pinned outputs

None.

## Mutation checks

All breaks ran in the scratch checkout `mutate-SCH-010`, created with `checkout.sh scratch ... mutate-SCH-010 sch-010-game-service-create-join sch-010-game-service-create-join` at tip 6909c1c. The scratch needed no copy-in because the task tree was clean and committed. Provisioning: `npm ci` only (no codegen or acceptanceSetup is set). A baseline run passed 42/42.

A driver script (outside both checkouts, in `$TMPDIR/sch010-mut/`) made each break, ran `npx vitest run src/lib/game/service.test.ts`, then ran `git checkout -- <file>` and `git diff --exit-code`. Breaks never stacked, and every run reported 42 tests run. After the last break the scratch showed `git status` empty and `git diff --exit-code` clean. The scratch was then removed.

`tree-record.sh` on the task checkout gave `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` (empty status listing) before the scratch was created and the same value after it was removed. The two match.

Line numbers below are in `src/lib/game/service.ts` unless another file is named. Each entry gives the break, then the item it failed, the failing check, and the line in `service.test.ts` in brackets. L71/72 is the `expectGameError` instance or code check.

1. `:53` drop `toLowerCase`: "joins a room given its id uppercased" rejected with `room_not_found` [L209].
2. `:54` drop the pattern check: "id failing the pattern, without a store call" failed with `{getRoom:1}` != `{}` [L203].
3. `:69-71` auth-null check before the id check and lookup (the rejected order): the getRoomView rows "id failing the pattern", "unknown room", and "expired room" each got `unauthorized` instead of `room_not_found` [L72].
4. `:71` null auth throws `room_not_found`: "gives unauthorized with no session" got the wrong code [L72].
5. `:60` missing room throws `unauthorized`: join "unknown room id" and the getRoomView unknown and expired rows got the wrong code [L72].
6. `:73` host token unchecked: rows "host session with another token" and "room A's host session at room B" resolved instead of rejecting [L71].
7. `:73` host token checked against `passwordHash`: "accepts the host's and a player's own tokens", host line [L379].
8. `:79` player `verifyToken` dropped: rows "player session with a wrong token" and "host token as a player session" [L71].
9. `:78` player looked up by token, not by id (rejected alternative): row "player id not in the room" [L71].
10. `:79-85` missing player allowed, viewer built from the session: rows "player id not in the room" and "room A's player session at room B" [L71].
11. `:72` host branch also taken when the token matches `hostTokenHash`: row "host token as a player session" [L71].
12. `:79` player token checked against `hostTokenHash`: accepts test, player line [L380].
13. `:87` player viewer returned as host: accepts test, player line [L380]; lobby test, Amy row [L400]; answering test, Ann's `myAnswer` [L474]; reveal test, Bob's `myAnswer` [L534].
14. `:109` room id generated once outside the loop (rejected: reusing the same id): create retry, distinct-ids check [L163].
15. `:111` return a fresh id instead of the stored one: create retry, `roomId toBe tried.at(-1)` [L164].
16. `:108` `ROOM_ID_ATTEMPTS - 1` (off by one, fewer): the create retry test rejected (its claimed case) [L161]; create exhaustion count 4 != 5 [L170].
17. `:108` `<=` (off by one, more): create exhaustion count 6 != 5 [L170].
18. `:114` exhaustion code `internal`: create exhaustion code [L72].
19. `:109` `newPlayerId()` as room id: create "stores a lobby doc", `ROOM_ID_PATTERN` check [L118].
20. `:111` empty host token: lobby-doc `hostToken` length check [L119].
21. `:100` TTL in seconds: lobby-doc `toEqual` [L121].
22. `:103` timer hard-coded to 60: lobby-doc `toEqual` [L121]; lobby view `toEqual` [L400].
23. `:102` raw token stored as `hostTokenHash`: lobby-doc `toEqual` [L121].
24. `:101` host token appended to `passwordHash`: lobby-doc "no token in the stored doc" [L133].
25. `:94` plaintext password stored: lobby-doc "`passwordHash` not the plaintext" [L134].
26. `:94` hashing a different password: lobby-doc `verifyPassword("pizza")` [L135].
27. `auth.ts:28` password compared case-sensitively: lobby-doc `verifyPassword("  PiZZa ")` [L136]; "joins with a differently cased, padded password" rejected [L191].
28. `:111` host stored as a player: lobby-doc `listPlayers` [] check [L137].
29. `:111` plus `:148` host stored as a player with cap `MAX_PLAYERS + 1`: MAX test, host-absent check [L272].
30. `:110` accepted answers dropped from the stored prompts: lobby-doc `getPrompt` loop [L139].
31. `:95` constant host token: "distinct host tokens" [L147].
32. `:126-131` password check before the ended check (rejected order): `game_ended` test got `wrong_password` [L72].
33. `:129-135` name check before the password check (rejected order): row "a wrong password beats a bad name" got `invalid_request` [L72].
34. `:129` empty password skips verification: row "an empty password" resolved [L71].
35. `:132` raw-name fallback when `normalizeName` gives null: rows "whitespace-only name" and "name over NAME_MAX_LEN" resolved [L71].
36. `:140` raw name stored: stored record `toEqual` [L237].
37. `:142` `joinedAt` set from `doc.createdAt`: stored record `toEqual` [L237].
38. `:143` hash of a different token: stored record `toEqual` [L237].
39. `:139` `newRoomId()` as player id: `PLAYER_ID_PATTERN` check [L235].
40. `:141` `nameKey` = name (case-sensitive): rows "bob " then "Bob" and "Ann" then "aNN" resolved [L71]; concurrent test got 2 successes [L331].
41. `:141` `nameKey` prefix (rejected: prefix, not whole key): row "Ann" then "Anne" rejected with `name_taken` [L258].
42. `:145-150` `addPlayer` skipped: padded-password join length [L192]; uppercased join length [L210]; "Ann"/"Anne" length [L259]; MAX test, length 50 [L273]; answering and revealed rows, "contains late" [L292].
43. `:148` cap `MAX_PLAYERS + 1`: MAX test, 51st join resolved [L71].
44. `:151` joiner added to the running round (rejected alternative): answering and revealed rows, "not in `round.playerIds`" [L291].
45. `:139` player id generated once outside the loop: join retry, distinct-ids check [L313].
46. `:151` return the first generated id instead of the stored one: join retry, `joined.playerId toBe tried.at(-1)` [L314].
47. `:137` `<=`: join exhaustion count 6 != 5 [L321].
48. `:137` `ROOM_ID_ATTEMPTS - 1`: join retry rejected [L311]; exhaustion count 4 != 5 [L321].
49. `:160` join exhaustion code `internal` [L72].
50. `:153` `name_taken` mapped to `room_full`: name rows [L72]; concurrent test code [L333].
51. `memory.ts:111` store claims the name before the id check: join retry, "claims the name once", rejected with `name_taken` [L311].
52. `:176` answered ids in store order (rejected: store order, not round order): answering test answered check [L473].
53. `:176` non-round answerers kept: answering test answered check [L473].
54. `:177` round-membership check dropped: answering test, late joiner's view contains its own stored text [L471].
55. `:177` `.trim()` on `myAnswer` (rejected: rewritten, not passed through): Ann's `myAnswer` `'PiZza!!'` != `'  PiZza!! '` [L474].
56. `:177` default `""` for an unanswered round player: Bob's `myAnswer` [L474].
57. `:177` plus `rules.ts:147` host given `""`: host `myAnswer` [L474].
58. `:176` answer text joined into the ids: host view contains `PiZza` [L471].
59. `:207` prompt list added to the view: lobby leak test (`Name a fruit`) [L428]; answering serialization [L471]; lobby `toEqual` [L400].
60. `rules.ts:143` blank `round.prompt`: answering `round.prompt` check [L475].
61. `rules.ts:36` players sorted by name (rejected: by name, not join order): lobby `toEqual` [L400].
62. `:212` `serverNow` from `createdAt`: lobby `toEqual` [L400].
63. `rules.ts:164` full player records spread into the view: lobby leak test, `tokenHash` [L428].
64. `rules.ts:160` doc spread into the view: lobby leak test, `passwordHash` [L428].
65. `:209` players dropped: lobby leak precondition, contains "Ann Lee" [L427].
66. `:189` `listAnswers` read in revealed and ended: revealed and ended rows, `listAnswers` count [L536].
67. `:196` reveal answers replaced with answers-hash text: revealed and ended rows, serialization [L531].
68. `rules.ts:172` reveal entries emptied: revealed and ended rows, reveal `toEqual` [L532].
69. `rules.ts:101` no-answer entries counted as answered: revealed and ended rows, answered check [L533].
70. `rules.ts:104` own entry = the first entry: revealed and ended rows, Ann's `myAnswer` [L534].
71. `rules.ts:104` and `:147` host given the first entry's answer: revealed and ended rows, host `myAnswer` [L534].
72. `:190` missing reveal left to `buildRoomView`'s plain `Error`: internal rows (revealed and ended), not a `GameError` [L71].
73. `:204` view bumps `version`: read-only test, doc `toEqual` [L487].
74. `:172` view writes `""` answers past the deadline: read-only test, answers `toEqual` [L488].
75. `:204` view finalizes past the deadline (rejected: finalize in this ticket): read-only test, doc `toEqual` [L487].
76. `:142` `joinedAt` from `doc.createdAt` (same as entry 37): answering precondition, round order Ann then Cy [L459]. This matches that data-condition assertion.

Assertions deleted because no break could fail them on their own:
- create test: room-id distinctness (the store keys by `doc.roomId`) and `storedDoc(roomId).roomId === roomId`.
- both retry tests: the attempt-count `toHaveLength` (a short loop rejects first).
- join ordering table: `listPlayers` [] after an error.
- stored-record test: "token not in records" (the `toEqual` pins every field).
- join retry: the names check (covered by break 51 rejecting the action).
- read-only test: the per-call phase check.

## Codegen, build, lint

- codegen: not set.
- `npm run build`: passes. It fetches Google Fonts, so it ran with `fonts.googleapis.com` and `fonts.gstatic.com` allowed; the first run in the sandbox failed only on the font fetch.
- `npm run lint && npm run typecheck`: 0 issues.
- `npm test`: passes.
- `git diff --stat origin/main`: only the two new files. No tool-made changes to revert.

## Invariant check

- Room password gates the room: upheld. Join needs `verifyPassword` before `addPlayer`. `getRoomView` returns nothing before `getRoom` and the token check both pass (mutations 3-13).
- Prompts stay hidden until played: upheld. `createRoom` passes `req.prompts` only to `store.createRoom`, and `getRoomView` returns only `buildRoomView`'s output (mutations 59, 60).
- One server-side matching function: upheld. `service.ts` imports neither `normalize.ts` nor `match.ts` and compares no answer text. `myAnswer` is the stored string passed through (mutation 55).
- No answer shown before the reveal: upheld at the service. The `answering` input carries ids and the viewer's own text only (mutations 52-58).
- "use client": no `"use client"` module exists in `src` or imports `service.ts`, and `service.ts` starts with `import "server-only"`.

## Unverified assumptions added

None. Tests use the real memory store. Overrides only force `id_taken` returns or make a real collision.

## Out-of-scope findings

- `next build` fetches Geist from Google Fonts (`src/app/layout.tsx`), so a build without network fails. This came with the scaffold and is not from this ticket.

## Status

needs_review
