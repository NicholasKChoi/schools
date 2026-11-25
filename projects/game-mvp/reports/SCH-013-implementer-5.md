# SCH-013 implementer report 5

- Ticket: SCH-013 (Add game service rounds: finalize step, submit answer, advance, end of game)
- Branch: `sch-013-game-service-rounds`
- Tip: `ffd102d96611809c49adc4674e80b60d9d9296c2` (one commit on top of `origin/main` 2562055)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-013-game-service-rounds`
- Status: **needs_review**

## Starting point

The checkout held uncommitted partial work from an interrupted run, and no commits of its own.
`checkout.sh task ... origin/main` reused it (exit 0, warned about the uncommitted changes). There was no
`origin/sch-013-game-service-rounds` ref before the call, so the own-commit check was skipped per common.md
(pre-call tip `2562055`, post-call tip `2562055`).

What I kept from the partial work:
- `service.ts`: all of it. I checked it line by line against the Scope: the finalize step, `getRoomView`, `submitAnswer`,
  `advanceRoom`, the shared `buildView`, and the module-local `SWAP_ATTEMPTS = 3`. The only change I made was
  to delete a redundant `if (current.phase !== "answering") return ...` after the re-read. The trigger check
  that follows (`roundIsDue` returns false for any phase other than `answering`) already stops the loop and
  returns the re-read doc. A one-line comment now records this.
- `service.test.ts`: the import additions and the rewrite of the SCH-010 test "is read-only, and leaves a round past
  its deadline in answering". I turned that rewrite into a two-row table (see "Pre-existing tests edited").
  All other tests below are new.

## Files touched

- `src/lib/game/service.ts`: adds the finalize step (`roundIsDue`, `storeReveal`, `finalizeRound`), the shared
  view builder (`buildView`, using the existing `answeringInput`/`revealInput`), `loadPrompt`, `submitAnswer`,
  `advanceRoom` (`matchesFrom`, `advancedDoc`), and runs the finalize step in `getRoomView`. Still starts with
  `import "server-only"`.
- `src/lib/game/service.test.ts`: about 60 new test cases for submit, close, reveal, idempotence, auth-before-write,
  advance, prompt secrecy, and store failure; one pre-existing test changed per the ticket's existing-tests rule.

## Tests run

- `npx vitest run src/lib/game/service.test.ts`: 103 passed, 0 failed.
- `npm test` (full suite, `commands.unit`): 21 files, 563 passed, 58 skipped (Redis contract rows, no
  `KV_REST_API_URL`), 0 failed.

Invariants encoded (by describe block):
- `submitAnswer ordering`: each row sets up a later failure as well, so a swapped check returns a different code:
  - auth runs before the phase/round check (wrong round index with no session or a wrong token -> `unauthorized`);
  - room lookup runs before auth (`room_not_found`);
  - `not_in_round` comes before the deadline and empty checks (host session and a mid-round joiner, past
    the deadline with `"?!"`); the room stays `answering`, so no finalize step ran;
  - the phase/round check comes before `not_in_round`;
  - the deadline check comes before the empty check, and that branch leaves the room `revealed`;
  - `round_closed` in `lobby`, `revealed`, and `ended`;
  - `answer_empty` stores nothing and still takes a later answer;
  - `already_answered` keeps the first text;
  - deadline + grace - 1 ms succeeds; deadline + grace exactly gives `round_closed` and the room is `revealed`.
- `submitAnswer results`: the stored, shown, and revealed text is trimmed with inner whitespace collapsed;
  two concurrent submits by one player give one `ok` and one `already_answered`.
- `closing a round`: the last round player's submit closes the round inside that call, without waiting for the
  host or a mid-round joiner. A stray answer stored for `host` or for a mid-round joiner does not count toward
  the trigger, and the stray id has no reveal entry.
- `getRoomView while answering` (changed existing test, 2 rows: host and the unanswered player): nothing
  changes at deadline + grace - 1 ms; the first view at deadline + grace closes the round with exactly `version + 1`;
  the unanswered player's entry has `answer: null`.
- `reveal content`: round 0 has `New York`/`new york`/`Texas`; round 1 has `The Beatles`/`beatles`/`Queen`/`Glasses`.
  Round 1 groups only under the design's normalization. The stored reveal equals `computeReveal` called directly on
  the stored answers, round players, and prompt. The schooled ids are exactly Ann and Bob, and Cy is unschooled.
- `answers after the close`: a store write made right after the finalize step's `listAnswers` read gets
  `round_closed`, which proves `closeRound` runs first. The store's `round_closed` during a service submit
  (a wrapper calls `closeRound` and moves the clock to deadline + grace inside the write) runs the finalize
  step and then throws `round_closed`.
- `finalize step idempotence`:
  - concurrent requests (the views start from inside the last answer's store write, so each meets a due round)
    all succeed, all show the stored reveal, and the doc rises by exactly 1;
  - a swap lost to another writer stops after one swap call and returns the `revealed` view;
  - views after the close change neither the doc nor the reveal, and read no answers hash;
  - exhaustion: 3 swap calls and an `answering` view with no error, and the next view closes the round;
  - a crash right after `putReveal` leaves the room `answering`, and the next view completes the close with
    the `computeReveal` result;
  - the view shows the reveal `putReveal` returns, not the locally computed one.
- `a room gone after a lost swap`: `room_not_found` from both the finalize re-read and the `advanceRoom` re-read.
- `auth and role checks on a round due to close`: six rows (player advance, no-auth and wrong-token view and
  advance, host submit). The doc and the reveal are unchanged after each rejection.
- `answering views from submitAnswer and advanceRoom`: the submit view has no other player's text, the
  submitter's own `myAnswer`, and answered ids in round order (not store order); the advance view lists stored ids.
- `advanceRoom ordering`:
  - `not_host` comes before the `from` comparison, and a player session in the lobby with a matching `from`
    leaves the lobby at version 1;
  - `unauthorized` comes before the comparison; `room_not_found`;
  - four `stale_state` rows (a repeat from the lobby, a repeat from a reveal, the wrong round index, a doc in
    `ended`), each with the doc and the reveal unchanged;
  - the host plus 1 player gives `not_enough_players` and the room stays in the lobby; then the exact round-0
    `RoundState` (startedAt, deadline, playerIds in join order without the host);
  - a full game: the next prompt, a player who joined during the reveal is in the next round, then `ended`
    keeps the last round and reveal, and a later join gives `game_ended`.
- `advanceRoom on a round due to close`: due by answers in round 0 (the advance starts round 1), and due by the
  deadline in the last round (the advance ends the game). The stored reveal equals `computeReveal`. Two
  concurrent advances give one `ok` and one `stale_state`.
- `advanceRoom swap retries`: one lost swap is retried to success (doc `answering`, version 2, view
  `answering`); constant losses give `stale_state` after exactly 3 swap calls.
- `prompt secrecy`: a full two-round game. Every view (from views, advances, and submits; host and players;
  all 4 phases) has no prompt text other than `round.prompt` and no accepted-answer text. A missing prompt in the
  finalize step or in `advanceRoom` gives `internal`.
- `store failures`: a `GameError("store_unavailable")` from `store.submitAnswer`, from `putReveal` in the
  finalize step, or from `swapRoom` in `advanceRoom` surfaces as the same instance, with exactly one call to
  the failing method. The next request repairs the state.

No acceptance spec: `acceptanceHarness` is empty and no criterion names one.

## Pre-existing tests edited

- `src/lib/game/service.test.ts:getRoomView while answering > "is read-only, and leaves a round past its deadline in answering"`
  is now `"is read-only before the deadline plus grace, and %s's view closes the round at it"`, a 2-row table (host, the
  unanswered player Bob).
  - The fake clock moved from deadline + grace + 1 to deadline + grace - 1, and the loop's views are host, Ann, Bob.
  - It still asserts that the doc and answers are unchanged there.
  - It adds: one more ms, the viewer's view gives `revealed`, the doc equals `{ ...before, phase: "revealed",
    version: before.version + 1 }`, and Bob's reveal entry is `{ answer: null, group: null, schooled: false }`.
  - Allowed by the ticket's "Existing tests" rule: a test pinning "`getRoomView` is read-only, and a round whose
    deadline has passed stays in `answering`" changes to the finalize behavior.
- No other SCH-010 test calls `getRoomView` on a due `answering` doc. In `answeringRoom`, 2 of 3 round players
  have answered and the clock is before the deadline, so the trigger does not fire. No other test's assertions
  changed.

## Doc claims (comments added in `service.ts`)

- "Doc swaps one finalize step or one advance tries before it stops." (`SWAP_ATTEMPTS`): `finalizeRound` and
  `advanceRoom` both loop `attempt < SWAP_ATTEMPTS`.
- "`knownReveal`, when given, is the stored reveal of `room.doc`'s round, so it is not read again." (`buildView`):
  `knownReveal ?? (await revealInput(...))`. It is only passed from `finalizeRound`'s swapped result, which is
  `putReveal`'s return value.
- "Closes the round so no answer lands after the read, then stores the reveal once." (`storeReveal`): `closeRound`
  runs before `listAnswers`, and `putReveal` is NX per the store contract (`memory.ts:putReveal` keeps an existing reveal).
- "Another request may have stored its reveal first; that one is the round's reveal." (`storeReveal`): returns
  `putReveal`'s result.
- `finalizeRound` doc: "Moves a due `answering` round to `revealed`. Every write is idempotent, so concurrent or
  interrupted calls converge. After `SWAP_ATTEMPTS` lost swaps it returns the still-`answering` doc without an
  error, and a later request closes the round." True as follows:
  - `closeRound` is idempotent, `putReveal` is NX, and the swap is CAS.
  - The loop's final `return { doc: current, reveal: null }` returns the re-read doc.
  - The exhaustion test shows the next view closing the round.
- "A re-read doc no longer answering fails the trigger check and is returned as is." (`finalizeRound`): `roundIsDue`
  returns false when `doc.phase !== "answering"`, and the loop returns `{ doc: current }`.
- "The doc after the host's advance from `doc`, which is in `lobby` or `revealed`." (`advancedDoc`): it is only
  called after `matchesFrom`, and the schema only allows a `lobby` or `revealed` `from`.
- No comment says `getRoomView` is read-only. No docs change (README covers setup only).

## Pinned outputs

None. Reveal values are compared with `computeReveal` called directly, not restated.

## Mutation checks

All ran in the scratch `mutate-SCH-013`, created with
`checkout.sh scratch "$PROJECT_DIR" mutate-SCH-013 sch-013-game-service-rounds sch-013-game-service-rounds`.
- Provisioning: `npm ci --cache $TMPDIR/npm-cache` (the default `~/.npm` cache is read-only in the sandbox).
  There is no codegen or acceptance setup.
- I committed the test file at each stage. The final scratch commit's file is byte-identical to the task commit.
- Each break was applied with a perl substitution by `/tmp/claude-1000/sch013-mut/mut.sh`, which runs
  `service.test.ts`, then `git checkout -- <file>` and `git diff --exit-code`. Every run printed `RESET OK`, so
  breaks never stacked.
- `tree-record.sh` on the task checkout, before the scratch was created and after it was removed:
  `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, with an empty status listing (clean tree). They match.
- I re-ran it after each of my in-between commits; it was the same each time.

| # | Break (file: symbol) | Item it fails, on its own assertion |
|---|---|---|
| 1 | `rules.ts:shouldCloseRound` drops `+ ROUND_GRACE_MS` (grace dropped) | changed test rows host and Bob ("expected version 3 to equal 2" on the read-only check); "-1 ms" boundary row (phase) |
| 2 | `service.ts:roundIsDue` passes `deps.now() - ROUND_GRACE_MS` (grace applied twice) | changed test rows ("answering" vs "revealed"); "0 ms" boundary row; "empty text past the deadline" row phaseAfter |
| 3 | `service.ts:getRoomView` skips `finalizeRound` (read-only again) | changed test rows; concurrency test phase; "closes the round before reading answers" view-phase line; lost-swap count; exhaustion count; crash `rejects`; finalize null re-read; finalize missing prompt; store-failure finalize row |
| 4 | `roundIsDue` uses `answeredCount - 1` (waits for one more, the host) | "closes on the last round player's submit" (`last.phase`) |
| 5 | `roundIsDue` counts every answered id | stray rows host and mid-round joiner (`answering` expected before the deadline) |
| 6 | `storeReveal` passes unfiltered `listPlayers` | "closes on the last..." entries; stray mid-round-joiner row `not.toContain`; reveal content `toEqual(expectedReveal)`; crash `recovered.reveal`; due-round row "every round player answered" reveal |
| 7 | Stated choice. Rejected alternative: `storeReveal` uses `lowerReveal`, a working grouping by `trim().toLowerCase()` with the same entry ordering, instead of `computeReveal` | reveal content: round 0 passes, round 1 fails `toEqual(expectedReveal)` (roundIndex 1) |
| 8 | `storeReveal` reads `listAnswers` before `closeRound` (order swapped) | "closes the round before reading answers" (`late.result` "ok" vs "round_closed") |
| 9 | `submitAnswer` store `round_closed` branch without the finalize step | "runs the finalize step when the store reports..." (doc phase `answering`) |
| 10 | that branch runs the finalize step and returns a view instead of throwing | same test, `expectGameError` |
| 11 | `finalizeRound` returns the pre-swap doc on a lost swap (no re-read) | concurrency phase; lost-swap phase; exhaustion count (1); finalize null re-read |
| 12 | `finalizeRound` throws `stale_state` on a lost swap | concurrency `status fulfilled`; also the lost-swap, exhaustion, and null re-read tests |
| 13 | `finalizeRound` loser re-swaps the re-read doc once more (double write) | concurrency final doc (version 4 vs 3); lost-swap count (2 vs 1); exhaustion count (6) |
| 14 | `SWAP_ATTEMPTS = 4` | exhaustion count (4 vs 3); advance "3 lost swaps" count |
| 15 | `SWAP_ATTEMPTS = 1` | exhaustion count; advance "succeeds on the retry" (throws `stale_state`); advance "3 lost swaps" count |
| 16 | `finalizeRound` throws after exhaustion when still answering | exhaustion first assertion (rejects with GameError) |
| 17 | `finalizeRound` skips when a reveal already exists at entry | exhaustion last assertion (next view still `answering`); crash `recovered.phase` |
| 18 | `storeReveal` keeps its local reveal (ignores `putReveal`'s return) | "shows the reveal putReveal returns" |
| 19 | swap before `putReveal` (`storeReveal` returns local; `putReveal` after the swap) | crash "room still answering" assertion; store-failure finalize row repair line ("revealed but has no reveal") |
| 20 | `getRoomView` swallows a finalize error (`.catch` -> pre-finalize doc) | crash `rejects.toThrow` |
| 21 | `answeringInput` reads `listAnswers` in every phase | "changes nothing and reads no answers" listAnswers count (9 vs 6) |
| 22 | Ungated finalize step (trigger ignores phase; swap writes `{...current, phase: "revealed"}`): one break, three lines in `roundIsDue`/`finalizeRound` | "changes nothing" snapshot (version 6 vs 3) |
| 23 | `rules.ts:buildRoomView` returns `reveal: null` | concurrency reveal equality; lost-swap `reveal.roundIndex`; "changes nothing" reveal equality; crash reveal; putReveal-returned |
| 24 | `authenticate` runs `finalizeRound` right after `loadRoom` (finalize before auth) | all 6 auth-before-write rows (snapshot version 3 vs 2) |
| 25 | `advanceRoom` runs finalize before the role check | auth-before-write player-advance row |
| 26 | `submitAnswer` runs finalize before the `not_in_round` check | auth-before-write host-submit row; ordering rows host and mid-round joiner (phaseAfter `revealed` vs `answering`) |
| 27 | `submitAnswer` checks phase/round from a pre-read before auth | ordering rows "no session..." and "a wrong token..." (`round_closed` vs `unauthorized`) |
| 28 | `authenticate` checks `auth === null` before `loadRoom` | ordering row "unknown room" (submit); advance row "unknown room"; also SCH-010 rows |
| 29 | deadline check moved before `not_in_round` | ordering rows host and mid-round joiner (`round_closed`) |
| 30 | empty check moved before the deadline check | ordering row "empty text past the deadline" (`answer_empty`) |
| 31 | `not_in_round` moved before the phase/round check | ordering row "mid-round joiner with another round index" (`not_in_round`) |
| 32 | phase condition dropped from the phase/round check | phases rows `revealed`, `ended` (`answer_empty`) |
| 33 | whole phase/round check removed | phases row `lobby` (TypeError, not GameError) |
| 34 | deadline branch without the finalize step | ordering row "empty text past the deadline" phaseAfter; "0 ms" boundary row phase |
| 35 | empty check removed | answer_empty test, first assertion |
| 36 | store write moved before the empty check | answer_empty test, "stores nothing" assertion |
| 37 | empty-answer rejection also calls `closeRound` | answer_empty test, "still takes an answer" assertion (`round_closed` thrown there) |
| 38 | `already_answered` result falls through to success | already_answered test code; concurrent submits (`['ok','ok']`) |
| 39 | `memory.ts:submitAnswer` overwrites and returns `already_answered` | already_answered test "keeps the first text" |
| 40 | deadline check `>` instead of `>=` | "0 ms" boundary row (no error); also "empty text past the deadline" row |
| 41 | deadline check fires at `deadline + grace - 1` | "-1 ms" boundary row (`round_closed` thrown) |
| 42 | `submitAnswer` stores `req.text` raw | trimmed test, `listAnswers` equality |
| 43 | `answeringInput` `myAnswer: null` | trimmed test `myAnswer`; submit-view test `myAnswer` |
| 44 | `answeringInput` `answeredPlayerIds: []` | trimmed test ids; submit-view ids; advance-view ids |
| 45 | `match.ts:displayText` uppercases | trimmed test reveal answer ("DEEP DISH"); reveal content Cy entry |
| 46 | `match.ts` schooled needs a group of 3 | reveal content schooled ids |
| 47 | `answeringInput` `myAnswer` = first stored answer | submit-view `not.toContain("cy-secret-answer")` |
| 48 | `answeringInput` ids in store order | submit-view ids order |
| 49 | `roundClosed()` code changed to `already_answered` | "closes the round before reading answers" last assertion; "runs the finalize step..." code |
| 50 | `advanceRoom` re-read uses raw `getRoom` (no null check) | "room_not_found from advanceRoom" |
| 51 | role check moved after the `from` comparison | advance row "player session with a stale from" (`stale_state`) |
| 52 | role check moved after the swap | advance row "player session from the lobby" (doc version 2, not lobby) |
| 53 | role check removed | both `not_host` rows (no error / `stale_state`) |
| 54 | `from` compared on a pre-read before auth | advance row "no session with a stale from"; both due-round rows (pre-finalize comparison) |
| 55 | `from` comparison removed | advance row "revealed from in the lobby"; all 4 stale rows; concurrent advances |
| 56 | `from` comparison after the swap | lobby row "revealed from in the lobby" (lobby assertion); stale row "wrong round index" snapshot |
| 57 | `not_enough_players` counts the host (`length + 1`) | MIN test first assertion |
| 58 | `not_enough_players` checked after the swap | MIN test "stays lobby" (version 2) |
| 59 | `startRound` given `doc.createdAt` as now | MIN test `doc.round` toEqual |
| 60 | `rules.ts:buildRoundView` `prompt: ""` | MIN test `started.round.prompt` |
| 61 | advance writes a second swap after success | walk `doc.version` (6 vs 5); retry doc version (3 vs 2) |
| 62 | `advancedDoc` always loads prompt 0 | walk `next.round` prompt |
| 63 | `advancedDoc` starts the next round with previous round players only | walk playerIds (Mid missing) |
| 64 | `rules.ts:endGame` sets `revealed` | walk `ended` toMatchObject; due-round row "last round" phase (`revealed` vs `ended`) |
| 65 | `joinRoom` `game_ended` check removed | walk last assertion |
| 66 | `advanceRoom` compares `from` with `room.doc` (pre-finalize doc) | both due-round rows (`stale_state` thrown at the advance) |
| 67 | `advanceRoom` ignores the swap result | concurrent advances (`['ok','ok']`); retry doc (version 1); "3 lost swaps" code |
| 68 | advance view built from the pre-retry doc on a retry | retry test `started.phase` (`lobby`) |
| 69 | store call errors rewrapped in a new `GameError` (submit, `putReveal`, advance swap) | store-failure rows submit, finalize, advance (`toBe(failure)`) |
| 70 | store calls retried once on failure (same three sites) | store-failure rows (count 2 vs 1) |
| 71 | `rules.ts:startRound` copies the whole `Prompt` | prompt secrecy (other prompt text in the view) |
| 72 | `rules.ts:startRound` shows the accepted answers as the prompt | prompt secrecy accepted-answer check ("New York") |
| 73 | `loadPrompt` without the null check | missing-prompt rows finalize and advanceRoom (TypeError, not GameError) |
| 74 | `storeReveal` passes only players who answered | changed-test rows host and Bob (`bobEntry` undefined); due-round row "last round" reveal |

Items I deleted or merged because no single break could fail them on their own:
- `last.reveal` equal to the stored reveal.
- The reveal-content entry-set check (covered by `toEqual(expectedReveal)` over filtered players).
- Bob's `null` reveal entry in both "answers after the close" tests (the store rejects his write either way).
- The stored-reveal check in the putReveal test, which the wrapper made true by construction.
- `answeredPlayerIds`/`myAnswer` in "changes nothing" (the pre-existing reveal-phase test covers them).
- The `toEqual(getReveal)` in the lost-swap test.
- The advance view's host `myAnswer`/`not.toContain`: the service and the rules both null it, so two breaks
  would be needed.
- The `version` checks that only the store contract enforces.
- `swapRoom` count 2 in the retry-success test.
- The `lobby` phase in "3 lost swaps".
- The final `version + 3` check in the full-game test.
- `round.index` and `reveal` in the `ended` view are merged into one `toMatchObject`.

Shared assertion lines: in a few tables, one assertion line is failed by a break in some rows and not others.
Each row still fails on its own check under at least one break:
- the advance-ordering "leaves the lobby" check: rows 2 and 5;
- the stray `not.toContain` check: the mid-round-joiner row (the host row fails on its trigger check);
- the due-round `phase` check: the last-round row;
- the store-failure repair line: the finalize row.

Fix found by mutation: the concurrency test first started the views and the submit together in one
`Promise.all`. Break 27 (an extra await in `submitAnswer`) made views read the answered count before the write
landed, so the test depended on interleaving. Now the views start from inside the last answer's store write,
so every view meets a due round whatever the await count.

## Codegen, build, lint

- codegen: not set.
- `npm run lint && npm run typecheck` (`commands.lint`): clean (eslint no output; `next typegen && tsc --noEmit` passed).
- `npm run build`: passed. The first attempt failed in the sandbox because `next/font/google` fetches Geist Mono from
  `fonts.googleapis.com`. The re-run with that host allowed passed (routes `/`, `/_not-found`). This is not
  related to this ticket; SCH-018 removes the dependency.
- `git diff --stat origin/main`: only `src/lib/game/service.ts` and `src/lib/game/service.test.ts`. No tool-made
  changes to revert.

## Invariant check

- One server-side matching function: `computeReveal` is called only in `storeReveal` (the finalize step).
  `normalizeAnswer` is called only in `submitAnswer`'s empty check. No other comparison of answer texts exists;
  `displayText` in `submitAnswer` only trims and collapses whitespace for storage.
- No answer shown before the reveal: the `answering` view comes from `answeringInput`, which gives ids of round
  players plus the viewer's own text. It is shared by all three operations through `buildView`.
- Prompts stay hidden until played: `advanceRoom` reads one prompt with `getPrompt` (via `loadPrompt`), and
  `startRound` copies only its text into the doc. No operation reads the prompt list.
- Room password gates the room: `submitAnswer` and `advanceRoom` call `authenticate` before any other store read
  or write. The `not_host` and `not_in_round` rejections come before the finalize step, which the
  auth-before-write table tests.

## Unverified assumptions added

None. Test store wrappers stand in for timing only: another writer's swap or `putReveal`, a crash, a store failure.
The behaviors they produce (`false` from `swapRoom`, NX `putReveal`, a `round_closed` result) are the
`RoomStore` contract from SCH-006, which the store contract suite checks.

## Out-of-scope findings

- `npm run build` needs network access to Google Fonts (`src/app/layout.tsx` uses `next/font/google`). SCH-018 already covers it.
- In the sandbox, `npm ci` needs `--cache` pointed at a writable directory, because `~/.npm/_cacache` is read-only
  there. This is an environment note, not a repo bug.

## Processes

None left running. The scratch checkout `mutate-SCH-013` is removed.
