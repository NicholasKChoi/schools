# SCH-027 implementer report (5)

- Ticket: SCH-027 "Wire review and drinks into the service" (Feature, risk high)
- Branch: `sch-027-review-and-drinks`, base `origin/main` 1121213 (SCH-025 and SCH-026 are integrated there)
- Tip: `7517fe8c704d8a2e4284144d68f3ec4b9b787cdc` (one commit on top of the base, not pushed)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-027-review-and-drinks`
- The checkout was new, so no own-commit check was needed.
- Status for the manager: **needs_review**

## Files touched

- `src/lib/game/types.ts`: optional `RoomDoc.review` and `RoomDoc.drinks`; required `PlayerView.drinks`; doc comments on `RoomView` and `RoomView.reveal`.
- `src/lib/game/rules.ts`:
  - new `lockDrinks`;
  - `startRound` sets `review: null`;
  - `buildRoomView` fills `drinks` (locked, plus live only in `revealed`);
  - `ViewInput.reveal` doc says the reveal is already reviewed.
- `src/lib/game/service.ts`:
  - new `rawReveal` helper, which throws `internal` when the reveal is missing; `revealInput` now uses it;
  - `buildView` applies the review;
  - `advancedDoc` locks the reviewed drinks before `startRound` or `endGame`;
  - new `reviewRound`.
- `src/app/api/rooms/[roomId]/review/route.ts` (new): `POST`, a copy of the advance route.
- `src/components/room/room-view-fixture.ts`: `makePlayers` adds `drinks: 0`.
- `src/components/room/host-controls.test.tsx`, `reveal-view.test.tsx`, `round-view.test.tsx`: the hand-built `PlayerView`s get `drinks: 0`, which the type now requires.
- `src/lib/game/rules.test.ts`: existing views and docs gain `drinks` and `review: null`; new tests for `lockDrinks`, `startRound` and the `buildRoomView` drinks.
- `src/lib/game/service.test.ts`: lobby view gains `drinks`; new `reviewRound`, `reviewRound swap retries` and `drinks` describe blocks.
- `src/app/api/rooms/api.test.ts`: `review` route type, handler and table rows; new "the review endpoint" block.

## Tests run

Unit tests via `npm test` (vitest): **34 files, 993 passed, 58 skipped (all skips were there before), 0 failed.**

The new and changed tests encode these invariants:

**`lockDrinks` (rules)**
- Adds one drink per schooled entry, no-answer and rejected entries included, on top of the locked drinks.
- A player with no schooled entry, or not in the reveal, keeps their drinks.
- An absent `drinks` field starts from none.
- Skips every id in `removedPlayerIds`.
- Leaves `phase` and `version` unchanged, and does not mutate its input.
- Throws in `answering` or `ended`, and for a reveal of another round.

**`startRound` and `buildRoomView` (rules)**
- `startRound` sets `review` to null and keeps `drinks`.
- `buildRoomView` drinks: locked only in lobby, answering and ended; locked plus live in revealed; an absent field reads as 0.
- `buildRoomView` passes the reveal through as given and does not apply `doc.review` again, either to the reveal or to the live drinks.

**`reviewRound` (service)**
- Stores the edit with exactly one version bump. Host and player views show the same reviewed reveal and the same hand-computed drinks.
- Gives `stale_state` with no write in lobby, answering, ended, and in revealed with a stale round index. A player token gives `not_host` with no write.
- A stale index beats an invalid op (`stale_state`, not `invalid_request`).
- No-op edits make no `swapRoom` call and return the current reviewed view. Three cases: a repeat reject, a split with no review yet, and a merge already in one cluster.
- Invalid ops give `invalid_request` and the stored doc and reveal stay unchanged. Five cases: an unknown group in a merge, an unknown group in a split, an unknown player in a reject, a reject of a player with no answer, and an unknown player in an unreject.
- A round that is due is finalized before the guard.
- Concurrency: two ops issued at once both land (two rejects; a merge and a reject). A swap that always loses gives `stale_state` after 3 `swapRoom` calls. An advance that lands between attempts makes the edit `stale_state`, and the edit is not counted in the drinks.

**Drinks across advances (service)**
- Three rounds with edits, every value computed by hand:
  - round 0: Cy is rejected;
  - round 1: Ann's and Bob's groups are merged;
  - round 2: Bob gives no answer and Ann is rejected.
- The locked drinks after each advance, the live drinks before and after an edit, and the ended view are checked. The ended view does not add the last round twice.
- A late edit after an advance gives `stale_state`.
- The last-round advance locks the drinks and keeps the review in one swap (version +1). The ended view shows the merged and rejected entries, and host and player drinks match.
- The next round has `review` null, keeps `drinks`, and its first reveal is the raw one.
- A missing stored reveal gives `internal` and writes nothing, for an advance to the next round, an advance on the last round, and a review.
- An advance whose first swap is lost adds the round's drinks once.
- A review that lands before the advance's swap is counted.
- A removed player's drinks are never locked, and the removed player is not in `players`.
- A doc stored before this change (no `review`, no `drinks`) works for views, an edit, the next-round advance and the end advance.

**`api.test.ts`**
- `/review`:
  - returns 200 with the edit;
  - a player token gives 403 `not_host`;
  - a stale index gives 409;
  - an invalid group or player gives `invalid_request`.
- Body validation comes before auth and the store.
- 401 for every bad credential, `room_not_found` for a bad or unknown room id, 503 when the store is down, and 500 without leaking the error message.
- `send` checks `Cache-Control: no-store` on every response.

No acceptance spec was added or edited: `acceptanceHarness` is empty and no criterion names one.

## Pre-existing tests edited

All edits are under the Scope rule "Every test that builds or pins a `PlayerView` or a `players` list gets `drinks`", unless noted.

- `rules.test.ts:startRound > starts round 0 from the lobby`: `review: null` added to the expected doc (rule: "Every test that pins the whole doc `startRound` returns gets `review: null`").
- `rules.test.ts:buildRoomView visibility > %s view for %o carries only the listed fields`: `players` moved out of `baseView` into `playersIn(phase)`. It gives `drinks` 1 to Ann and Cy in `revealed`, because the fixture reveal schools them, and 0 in every other phase.
- `rules.test.ts:buildRoomView per phase > lists players by join order, then playerId, with only playerId and name`: `drinks: 0` added. The title became "...with only playerId, name, and drinks" so it stays true.
- `rules.test.ts:buildRoomView per phase > leaves removed players out of players but keeps the round's ids`: `drinks: 1` on Ann and Cy (revealed fixture).
- `service.test.ts:getRoomView in the lobby > lists players in join order and carries the room settings`: `drinks: 0` on both players.
- `api.test.ts`: `Route` and `roomHandlers` gain `review`. `review` rows were added to the "body validation", "password gate", "room id handling" and "failure paths" tables (rule: "`api.test.ts` ... gets a `review` row").
- Fixtures only, no assertion changed: `host-controls.test.tsx` `players()`, `reveal-view.test.tsx` `makeView`, `round-view.test.tsx` `makeView`, `room-view-fixture.ts` `makePlayers`.

## Doc claims

I reread the code behind each sentence.

**`types.ts`**
- `RoomDoc.review`: "The host's review of round.index; null or absent when there is none. Reset to null by startRound."
  - `rules.ts:startRound` returns `review: null`.
  - `service.ts:reviewRound` stores only when `doc.round.index === req.roundIndex`.
- `RoomDoc.drinks`: "Locked drinks per playerId for the rounds already left. Absent key = 0; absent field = none."
  - It is written only by `rules.ts:lockDrinks`, called from `service.ts:advancedDoc` when it leaves `revealed`.
  - It is read as `?? {}` and `?? 0` in `buildRoomView` and `lockDrinks`.
- `PlayerView.drinks`: "Locked drinks, plus this round's while the phase is "revealed". The locked part only ever counts up; a review edit can lower this round's part until the round is locked."
  - `rules.ts:buildRoomView` adds the live part only when `doc.phase === "revealed"`.
  - `lockDrinks` only adds counts of 1 or more.
  - A reject can unschool the other member of a pair: Cy goes from 1 to 0 in the three-round test.
  - **The ticket's wording was "only ever counts up". I narrowed it, because the live part can drop after a split or reject.**
- `RoomView`: "Body of every state, answer, advance, review, and remove success." Every route returns `jsonResponse(view, 200)` with a `RoomView`; the review route is `review/route.ts`.
- `RoomView.reveal`: "Non-null iff phase is "revealed" or "ended"; for round.index, with the host's review applied." `service.ts:buildView` always passes `applyReview(raw, doc.review ?? null, roomId)`.

**`rules.ts`**
- `ViewInput.reveal`: "...; already reviewed." The only caller is `service.ts:buildView`, which applies the review first.
- `lockDrinks`: "Adds the round's drinks into `doc.drinks`, skipping removed players; the caller moves the phase on." The body does not change `phase`.

**`service.ts`**
- `SWAP_ATTEMPTS`: "Swap attempts per finalize step, advance, review edit, or removal before giving up." `reviewRound` loops `SWAP_ATTEMPTS` times.
- `rawReveal`: "The stored raw reveal of the doc's round; a missing one is `internal`."
- `buildView`: "`knownReveal`, when given, is the stored raw reveal of `room.doc`'s round, so it is not read again." Its callers pass `finalizeRound`'s `putReveal` result, or `reviewRound`'s `rawReveal`.
- `advancedDoc`: "Leaving `revealed` locks the round's reviewed drinks in the same doc, before `startRound` clears the review."
- `reviewRound`: "Applies one host edit to the review of the revealed round. An edit that changes nothing returns the host's view without a swap; a lost swap re-applies the edit to the fresh review."
- Inline comment: "nextReview returns its starting review itself on a no-op: `current`, or a fresh empty one." This matches `review.ts:nextReview`'s doc and body (`return review` on each no-op path).

**Test comments** (`rules.test.ts`, `service.test.ts`): each describes its fixture data, for example "The fixture reveal schools Cy and Ann, which only a revealed view adds as drinks" and "Merging pizza (group 0) and tacos (group 1) is a real change wherever the guard lets it through".

## Pinned outputs

None. Every drink and review value in the tests is computed by hand from the test inputs, not read back from the engine.

## Mutation checks

**Setup**
- All breaks ran in the scratch `worktrees/mutate-SCH-027`, made with `checkout.sh scratch ... mutate-SCH-027 sch-027-review-and-drinks sch-027-review-and-drinks`.
- Provisioned with `npm ci` there. Codegen and acceptanceSetup are not set.
- Test edits made during the checks were copied into the scratch and committed there with explicit paths.
- Before removal, the final scratch `src` matched the task checkout (`diff -r` showed no difference).
- A driver script (`.mut/mutate.mjs` in the scratch) applied each break, ran the listed test files, then ran `git checkout -- src` and `git diff --exit-code`. Every break printed "reset: clean", so no breaks stacked.

**`tree-record.sh`**
- On the task checkout before the scratch was created: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- After the scratch was removed: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- They match.

**Breaks.** Each break is listed with the file it changes, the items it failed, and the failing check.

`rules.ts`:
- b01, `startRound`, drop `review: null`:
  - "starts round 0 from the lobby": `toEqual` on line 86;
  - "clears the previous round's review": `review` toBeNull;
  - "stores the edit" precondition `before.review` toBeNull;
  - "honors an advance": `doc.review` toBeNull;
  - "starts the next round": final doc `toMatchObject`.
- b02, `startRound`, add `drinks: {}`:
  - "clears ... keeps the locked drinks": drinks toEqual;
  - "starts the next round": view drinks;
  - the three-round, advance-retry, review-before-advance, removed and pre-change locked-drinks checks.
- b03, `buildRoomView`, drop the `drinks` property:
  - every visibility row and the per-phase drinks rows;
  - "lists players ... drinks";
  - service "lists players in join order" (changed pre-existing).
- b04, live part never added:
  - visibility `revealed` rows;
  - "leaves removed players out" (`drinks: 1`);
  - "drinks: revealed adds ...";
  - "passes the reveal through": pc drinks;
  - "stores the edit": players' drinks (line 1845);
  - three-round: merged view.
- b05, live part added in `ended` too:
  - visibility `ended` rows;
  - "drinks: ended shows locked drinks only";
  - "drinks: an absent drinks field";
  - three-round: ended view;
  - last-round test: drinks loop.
  - This is the stated choice "locked only in ended"; the rejected alternative is implemented here.
- b06, locked drinks ignored:
  - "drinks: the lobby shows" and "answering shows" rows;
  - three-round: unreviewed view;
  - "starts the next round": view drinks;
  - removed test: `drinksOf(next)`;
  - pre-change rows: `drinksOf(next)`.
- b07, a missing locked key is not read as 0 (NaN): "drinks: an absent drinks field reads as 0" (plus other rows).
- b08, `buildRoomView` calls `applyReview` on the reveal: "passes the reveal through": `view.reveal` toEqual (line 457).
- b09, `buildRoomView` re-applies the review for live drinks: same test, pc drinks (line 458).
- b10, `lockDrinks` uses `=` instead of `+=`: rows "adds one drink ... on top" and "skips every removed player": `toEqual` on line 211.
- b11, `lockDrinks` returns the doc unchanged when the field is absent: row "starts from none when the drinks field is absent".
- b12, `lockDrinks` does not skip removed players:
  - row "skips every removed player";
  - service "never locks a removed player's drinks": doc drinks.
- b13, `lockDrinks` mutates `doc.drinks`: rows 1 and 3, the `expect(input).toEqual(before)` assertion (line 212).
- b14, `lockDrinks` bumps the version: all three `lockDrinks` rows (line 211).
- b15, no phase check in `lockDrinks`: throws rows "answering" and "ended".
- b16, no round check in `lockDrinks`: throws row "a reveal for another round".
- b39, live drinks count only answered entries: three-round test, the round-2 view with Bob's no-answer (line 2057).
- b53, `doc.drinks` read without `?? {}`: the pre-change rows crash at their first view (and most of the suite).
- b54, removed players kept in `players`: "never locks a removed player's drinks": `idsOf(next)`.

`service.ts`, `buildView`:
- b20, shows the raw reveal:
  - "stores the edit": the `cyEntry` rejected match;
  - last-round test: the `entry(ann)` merged match;
  - three-round: merged view drinks;
  - pre-change "after an edit" row;
  - api "returns 200 ... showing the edit".
- b21, applies the review for the host only:
  - "stores the edit": `seen.reveal` (line 1844);
  - three-round: Bob's view (line 2062 before the deletions);
  - last-round: `annView.reveal`.
  - This is the stated choice "same reveal for host and player"; the rejected alternative is implemented here.
- b22, applies the review only in `revealed`: last-round test, `ended.reveal` toEqual `reviewed.reveal`.
- b37, views apply merges but drop rejects:
  - last-round test: `entry(cy)` rejected;
  - three-round: the edited view.
- b50, review read without `?? null`: both pre-change rows crash in `applyReview` at the revealed view.

`service.ts`, `reviewRound`:
- b23, a no-op always swaps: all three no-op rows, the `swapRoom` count (line 1931). This is the "no-op does no swap" choice.
- b24, no-op detected by identity only: no-op row "a split ... with no review yet" (line 1931).
- b25, the no-op view drops the review: no-op rows "repeat reject" and "merge already in one cluster", the `v.reveal` check (line 1932).
- b26, whole guard removed:
  - stale table rows "in the lobby" and "while answering" give `internal`;
  - "once the game ended" and "in revealed with a stale round index" resolve with no error;
  - "stale index beats invalid op";
  - "honors an advance";
  - three-round: late edit gives `internal`.
- b27, phase check removed: stale rows "while answering" and "once the game ended".
- b28, round check removed:
  - stale row "in revealed with a stale round index";
  - "stale index beats invalid op";
  - api "a stale round index gives stale_state".
- b29, host check removed: stale row "a player's token", and api "a player's token gives not_host".
- b30, the op is validated before the round check: "gives stale_state, not invalid_request ..." (the rejected ordering).
- b31, a write happens before an invalid op throws: all five invalid rows, the "writes nothing" `roomState` toEqual (line 1955).
- b32, no finalize step: "closes a round that is due before the guard".
- b33, the edit is computed once and swapped stale on retry: both concurrent rows, the `review` toEqual (line 1991).
- b34, 2 attempts instead of `SWAP_ATTEMPTS`: "gives stale_state after SWAP_ATTEMPTS lost swaps", swap count.
- b35, the guard is checked once instead of per attempt: "honors an advance that lands between attempts" gets `internal` instead of `stale_state`.
- b36, the swap does not store the review: "stores the edit": `after` toEqual (line 1835).
- b45, an empty reveal is used when the reveal is missing: missing-reveal row "a review edit" gets `invalid_request` instead of `internal`.
- b52, `current` read without `?? null`: pre-change row "after an edit" crashes in `nextReview`.
- b72, the host role is checked before the room lookup: api room-id rows for `review` give 403 instead of 404, and the 5 player-credential rows of the password gate give 403.
- b73, no `authenticate`:
  - all 6 `review` password-gate rows give 409 instead of 401;
  - api not_host row.
- b81, the guard runs only after the swap lands: stale rows "once the game ended" and "in revealed with a stale round index", the "writes nothing" `roomState` toEqual (line 1905).
- b82, the host check runs only after the swap lands: stale row "a player's token", "writes nothing" (line 1905).

`service.ts`, advance:
- b38, the lock ignores merges: three-round, the locked drinks after round 1.
- b40, drinks locked from the raw reveal:
  - three-round: locked drinks after round 0 (line 2040);
  - last-round: `after` toMatchObject;
  - "counts a review edit that lands before";
  - the pre-change edit row.
  - This is the stated choice "reviewed, not raw".
- b41, `endGame` from the unlocked doc:
  - three-round: final locked drinks;
  - last-round: `after` toMatchObject;
  - pre-change end row.
- b42, the end clears the review: last-round test, `after` toMatchObject `review`.
- b43, `startRound` from the unlocked doc:
  - "honors an advance": doc drinks;
  - "adds once when the first swap is lost";
  - removed test: doc drinks;
  - pre-change next row.
- b44, an empty reveal is used when the reveal is missing:
  - missing-reveal row "advance to the next round" succeeds instead of failing;
  - row "advance on the last round": "writes nothing" `storedDoc` toEqual (line 2137).
- b46, the lock uses the review read before the loop: "counts a review edit that lands before the advance's swap". This is the stated "not from a stale review" choice.
- b47, a lost attempt's locked drinks carry into the retry: "adds a round's drinks once when the advance's first swap is lost and retried", drinks toEqual. It also fails "counts a review edit".
- b48, drinks locked in a separate swap:
  - last-round test: `after.version` +1 (line 2089);
  - "adds once": swap count is 3, expected 2.
  - It also fails the pre-existing "plays each prompt in order" version check.
  - This is the stated "one swap" choice.
- b51, advance reads the review without `?? null`: pre-change row "to the next round, with no edit" crashes in `applyReview`.

`review.ts` (SCH-025 code that the invalid rows reach):
- b60, any group accepted:
  - invalid rows "a merge with a group that is no raw group" and "a split ...";
  - api "a group that is no raw group".
- b61, any player accepted:
  - invalid rows "a reject of a player not in the reveal", "a reject of a player with no answer" and "an unreject ...";
  - api "a player not in the reveal".
- b62, a reject of a player with no answer is accepted: invalid row "a reject of a player with no answer".
- b80, a previous round's review carries over: `startRound` keeps the review and `applyReview` ignores the round. It fails "starts the next round ...": `first.reveal` toEqual raw (line 2105). This is a two-line break: the carry-over needs both halves.

`review/route.ts`:
- b70, the body is not parsed with the schema: 3 `review` body-validation rows, and "review validates the body before touching the store".
- b71, the route returns 201: api "returns 200 with the host's view showing the edit".
- b74, `getGameDeps()` is called before `parseBody`: "review validates the body before touching the store".
- b75, `getGameDeps()` is called outside the try: "review returns 503 when the store is unavailable".
- b76, the error message leaks: "review returns 500 internal without the error's message", the text check.

**Assertions deleted because no break could fail them on their own**
- "keeps the raw reveal" (`getReveal` equals before). The memory store clones on `getReveal`, `putReveal` is set-once, and `RoomStore` has no other reveal write.
- "shows the raw reveal while there is no review". The pre-existing "getRoomView after a reveal" already covers it.
- The `roomState` check in the SWAP_ATTEMPTS test (the always-losing swap cannot write).
- The `roomState` check in the no-op test (the swap count catches any write).
- The version +2 check in the concurrent test.
- The lobby row of the `lockDrinks` throws table. With no round, the round check already throws.
- In the three-round test: the drinks re-check after the stale edit, `ended.phase`, and Ann's ended view.
- `phase` in "honors an advance".
- `viewer` in the api success test.

The stale-table columns were reordered so the test title names the error code.

**Preconditions kept**
- `expect(hook.before).toBeNull()` in the race tests: the interleave happened.
- The `swapRoom` count of 2 in "adds once": also failed by b48.
- `before.phase` and `Object.hasOwn` checks: they state the data the test depends on.

## Codegen, build, lint

- codegen: not set.
- build (`npm run build`): passes, and the route list includes `/api/rooms/[roomId]/review`.
- lint (`npm run lint && npm run typecheck`): 0 issues, test files included.
- Every stage ran; none was skipped.
- No acceptance spec, so there is no acceptance blocker.

## Invariant check

- **Room password gate**: upheld. `reviewRound` starts with `authenticate`. The api password-gate rows for `review` (6 credentials) give 401, and b73 shows they fail without auth.
- **No answer shown before the reveal**: upheld.
  - `reviewRound` acts only in `revealed`, and the answering views are unchanged (no `reveal`, `rules.ts` throws on a reveal outside `revealed`/`ended`).
  - The existing leak tests pass: service "prompt secrecy", api "a whole game through the handlers", rules visibility.
- **One server-side matching function**: upheld. Sameness still comes from `computeReveal`. Review edits are applied on the server by `applyReview`; no client code was added.
- **Prompts stay hidden until played**: upheld. No view field was added apart from `drinks`, and the prompt-secrecy tests pass.

## Unverified assumptions added

None. The tests use the real memory store. They fake only `swapRoom` outcomes (lost swaps, interleaved writes), which the ticket's existing assumption about `swapRoom` covers.

## Out-of-scope findings

- **`createRoom` does not write `review`/`drinks`.** `design/M2.md` (Types) says "A doc written by M2 code always writes all three". `service.ts:createRoom` writes none of `review`, `drinks` or `removedPlayerIds`. The ticket allows this, and every reader handles the absent fields. It is a design-text mismatch, not a bug.
- **`rawReveal` message for a doc with no round.** If `rawReveal` ever ran on a revealed doc with `round === null`, its `internal` message would read "round undefined". No path reaches that today: `revealInput` returns null first, and `reviewRound`/`advancedDoc` run only in `revealed`, which always has a round.
