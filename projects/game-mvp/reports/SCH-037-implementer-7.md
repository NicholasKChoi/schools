# SCH-037 implementer report 7

- Ticket: SCH-037 (Finalize a due round before each player-removal swap), Bug, risk high
- Branch: `sch-037-remove-player-never-lands-on-a-due-round`
- Tip: `6b14313d7232c2a3ca44c1025f250d6bfe564b06` (one commit on `origin/main` 9a0bb4c)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-037-remove-player-never-lands-on-a-due-round`
- The checkout did not exist before `checkout.sh task`, so the own-commit check was skipped, as common.md allows.

## Files touched

- `src/lib/game/service.ts`: `removePlayer` runs `finalizeRound` at the start of each attempt, then checks `roundIsDue`. If the round is still due, it goes to the next attempt with no removal swap. When the attempts run out it throws the existing `staleState()`.
- `src/lib/game/service.test.ts`: three regression tests and their helpers (`setupLosingLogged`, `dueWithBobUnanswered`, `removalsWhileAnswering`, `entryOf`) in `describe("removePlayer swap retries")`.

## Implementation choice

The ticket left the approach open. I chose "finalize inside each attempt": `doc = (await finalizeRound(deps, roomId, doc)).doc; if (await roundIsDue(deps, roomId, doc)) continue;`. When finalize gives up, the doc it returns is the one reloaded after its last lost swap. So `continue` retries on a fresh doc without another `loadRoom`.

## Tests run

- `npx vitest run src/lib/game/service.test.ts`: 218 passed.
- `npm test` (full suite): 36 files, 1208 passed, 58 skipped (the existing skips), 0 failed.
- New tests and the invariants they encode:
  1. "on a due round whose finalize loses all its swaps, closes the round before any removal lands" (criteria 1 and 2). The round is due because the deadline plus grace passed, and Bob is the only round player who has not answered. The store loses the first 3 swaps (`SWAP_ATTEMPTS`) and lets later ones win. The test asserts:
     - If the call rejected, the code is `stale_state`.
     - No doc written by a winning swap since arming is `answering` with Bob in `removedPlayerIds`.
     - After a later host view, the stored reveal has Bob's entry `{ answer: null, schooled: true }`.
     - A repeat removal leaves the stored doc `revealed` with `removedPlayerIds: [bob]`.
  2. "on a due round where every swap is lost, gives stale_state without offering the removal while answering" (criterion 3). It asserts the call rejects with `stale_state`, at least one swap was offered, and no doc offered to `swapRoom` is `answering` with Bob removed.
  3. "finalizes a round that turned due during a lost swap before retrying the removal" (criterion 4). Uses `setupInterleaved`. The round has Ann, Bob and Cy, and only Ann has answered, so it is not due. The hook removes Cy, which bumps the version, then sets the clock past the deadline plus grace. The test asserts:
     - The hook ran.
     - The stored doc is `revealed` with `removedPlayerIds: [cy, bob]`.
     - The stored reveal has Bob's no-answer entry.
- Criteria 5 and 6: the "removePlayer while answering" tests, the "round already due" rows, and every other pre-existing test pass unchanged.
- No acceptance spec was added (`acceptanceHarness` is empty and no criterion names one).

### One way criterion 3 is worded differently

Criterion 3 says "no stored doc has the removed player in `removedPlayerIds`". When the store loses every swap, the service cannot store any doc, so an assertion on the stored doc cannot fail under any code change. Per the Tests rule, I asserted it on every doc the call offered to `swapRoom` instead. That set contains everything that could have been stored. This form fails at the base and under mutations M1 and M2. Review may want to confirm this reading.

## Pre-existing tests edited

None.

## Doc claims

- Comment in `src/lib/game/service.ts` `removePlayer`: "Finalize before each removal swap: a round found due must close with this player still in it."
  - True because of `removePlayer`: `finalizeRound` runs at the start of each attempt, and `if (await roundIsDue(...)) continue;` skips the swap while the round is due.
  - It says "found due", so it does not claim to cover the residual window.
- Comment in the same place: "A round that turns due without a version bump after this check is not caught by the swap."
  - True because `swapRoom` compares only `version`, and `submitAnswer` does not bump the version (it writes through `store.submitAnswer`).
  - This is the ticket's accepted residual window.
- Test helper doc: "Once armed, loses the next `losses` swaps; logs the doc of every swap offered and won since arming." True because of `setupLosingLogged`: `arm` sets `state.left` and clears both logs.
- Test helper doc: "Round 0 is due because the deadline plus grace passed, with Bob its only player not answered." True because of `dueWithBobUnanswered`: it stores Ann's answer, calls `pastGrace`, and asserts the round players are `[ann, bob]`.

## Pinned outputs

None.

## Bug regression at base

- Base: `origin/main` 9a0bb4cb309e752a2643f59c4e0a3607f9b05603, in scratch `regress-SCH-037`.
- Command: `npx vitest run src/lib/game/service.test.ts -t 'removePlayer swap retries'`, with the branch's test file copied in. Result: 3 failed, 6 passed.
- Failures at base:
  - Test 1: `expect(removalsWhileAnswering(won, bob)).toEqual([])`. It received one `answering` doc (version 3) with Bob removed.
  - Test 2: `expect(removalsWhileAnswering(offered, bob)).toEqual([])`. It received 3 such docs.
  - Test 3: `expect(after.doc).toMatchObject({ phase: "revealed", ... })`. The stored doc (version 4) was still `answering`.
- These runs used the first commit (de3c565). Its test file differed only in `arm` not clearing the logs. The base replay in mutation M1, run on the final test file, gives the same three failures at lines 1721, 1736 and 1753.
- The scratch was removed.

## Mutation checks

All breaks ran in scratch `mutate-SCH-037`, created from the task branch. Each was reset with `git checkout -- src/lib/game/service.ts && git diff --exit-code` (printed RESET every time).

- Provisioning in the scratch: `npm ci`. There is no codegen and no acceptance setup.
- Mid-run I changed `arm` to clear the logs, because M6 exposed `offered.length > 0` passing on the setup's own advance swap. I amended the task commit to 6b14313, copied the file into the scratch, and committed it there. `diff -r src` showed the scratch and task checkout identical.
- `tree-record.sh` on the task checkout:
  - Before scratch creation (and again after the amend): empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
  - After the scratch was removed: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. The records match.
- Line numbers below are in the final test file.

| # | Break (`service.ts`) | Item checked | Failing assertion |
|---|---|---|---|
| M1 | `removePlayer` back to the base code: `finalizeRound` once before the loop, no per-attempt finalize or due check. This is the base behaviour. | T1 won-docs check; T2 offered-docs check; T3 doc check | 1721 `toEqual([])`; 1736 `toEqual([])`; 1753 `toMatchObject({phase:"revealed"})` |
| M2 | `removePlayer:518`: drop `if (await roundIsDue(...)) continue;`, so it finalizes but never checks due after a give-up | T1 won-docs check; T2 offered-docs check | 1721; 1736 |
| M3 | `removePlayer:518`: `continue` becomes `throw new GameError("round_closed", …)` | T1 conditional `stale_state` check; T2 `stale_state` code | 1720 (via `expectGameError`) `'round_closed'` vs `'stale_state'`; 1733 the same |
| M4 | `removePlayer:518`: `continue` becomes `return buildView(...)` | T2 "rejects, does not return a view" | 1733 `expected null to be an instance of GameError` |
| M5 | `removePlayer:535`: the final `throw staleState()` becomes `throw new GameError("internal", …)` | T2 `stale_state` after attempts are used up | 1733 `'internal'` vs `'stale_state'` |
| M6 | `removePlayer:517-518`: swap the order to due check first, then finalize (the rejected "check due before finalize") | T2 `offered.length > 0` | 1735 `expected 0 to be greater than 0` |
| M7 | `storeReveal:308`: the players filter also keeps only `round.playerIds[0]` | T1 Bob's reveal entry; T3 Bob's reveal entry | 1723 and 1754 `expected undefined to match object { answer: null, schooled: true }` |
| M8 | `removePlayer:526`: repeat guard becomes `false && …` | T1 repeat-removal doc check | 1725 `toMatchObject({ phase: "revealed", removedPlayerIds: [bob] })` (received `[bob, bob]`) |
| M9 | `removePlayer:526`: repeat guard becomes `true \|\| …` (returns early, never swaps) | T3 `hook.before` is null | 1751 `expected [AsyncFunction] to be null` |
| M10 | `advancedDoc:436`: `startRound(from, active.slice(0, 1), …)` | `dueWithBobUnanswered` round-players check (used by T1 and T2) | 1705 `expected [ann] to deeply equal [ann, bob]` |

- Every item has a matching break: T1 has 4 assertions, T2 has 3, T3 has 3, plus the helper's assertion.
- M3, M4 and M5 ran before the `arm` change. They target code-check assertions that did not change; only their line numbers moved by 5.
- M1 and M2 were re-run after the change and the results above are from that run. M6 through M10 also ran on the final file.

## Codegen, build, lint

- codegen: not set.
- `npm run build`: passed. It ran on the first commit; the amend changed only the test file.
- `npm run lint && npm run typecheck`: 0 issues, on the final tree.
- `npm test`: passed (counts above).
- `git diff --stat origin/main` lists only the two files above. There were no tool-made changes to revert.
- Runtime: node v24 is on PATH. The repo declares no engines or `.nvmrc`.

## Invariant check

- Room password gates the room: upheld. `authenticate` and the host-role check still run before the loop.
- One server-side matching function: upheld. The reveal is still built only by `storeReveal` through `computeReveal`.
- Prompts stay hidden until played: upheld. Views still go through `buildView`, and no new payload was added.
- Other `removePlayer` behaviour is kept:
  - Guard order is unchanged: ended, then not found, then already removed.
  - A repeat removal still returns with no swap.
  - The guards are re-checked on every attempt.
  - On a revealed room, the existing "as many lost swaps as advance" test still passes, because `finalizeRound` and `roundIsDue` return without swapping.
- Other callers (`advanceRoom`, `reviewRound`, `skipPrompt`, `endGameEarly`) were checked and not changed. None of them removes an id from `round.playerIds` of an answering round:
  - advance starts a new round.
  - review and end-from-revealed act on a revealed round.
  - skip and end-from-answering discard the round with no reveal.

## Unverified assumptions added

None. The tests use the real in-memory store; the only fakes are swap-loss wrappers around it.

## Out-of-scope findings

None.

## Status

`needs_review`
