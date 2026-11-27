# SCH-037: Finalize a due round before each player-removal swap

- **Type**: Bug
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: high
- **Invariants**: Room password gates the room; One server-side matching function; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 20 (`removePlayer` in `src/lib/game/service.ts`: a due-round finalize or check before each removal swap)
- **Depends on**: none
- **On merge**: none
- **Source**: reports/SCH-026-review-8.md row 4 and Coverage note; reports/SCH-026-spec-gate-2.md item 16

## Context

`removePlayer` in `src/lib/game/service.ts` calls `finalizeRound` once before its swap loop. `finalizeRound` gives up silently after `SWAP_ATTEMPTS` lost swaps and returns the still-`answering` doc, and a lost removal swap makes the loop re-read the doc with `loadRoom` and swap again with no due check; either way `removeFromRoom` can be applied to an `answering` round that is already due. `removeFromRoom` (`src/lib/game/rules.ts`) drops the id from `round.playerIds`, and `storeReveal` builds the reveal only from players in `round.playerIds`, so the next reveal omits the removed player's no-answer entry (which the design says stays in the current reveal). It is rare: it needs lost swaps from concurrent writes. The existing "round already due" tests never lose a swap, and the "removePlayer swap retries" tests never reload a due `answering` doc, so none reaches it.

Docs: none, `Document that a removal finalizes a due round before it applies`

## Scope

- `src/lib/game/service.ts` `removePlayer`: before each removal swap attempt, the doc the attempt holds (the first doc, and every doc `loadRoom` returns after a lost swap) has gone through a due check: a due `answering` round (`roundIsDue`, via `finalizeRound`) is finalized first, and the removal then proceeds on the `revealed` doc as today. When the finalize gives up with the round still due, the attempt does not swap the removal onto that doc; with attempts used up, the call fails with the existing retryable `stale_state` and writes no removal, the same outcome as the loop running out of attempts today. Which of "finalize inside each attempt" or "check due after finalize" implements this is the implementer's choice.
- Accepted residual window: a round can become due with no room-doc version change (an answer, which does not bump the version, or the clock passing the deadline plus grace) between the attempt's last due check and its winning swap. The removal then lands on that due `answering` doc and the reveal omits the removed player's entry. The compare-and-swap cannot see that change, and closing it would need a version bump on every answer or a lock; that is not part of this ticket. No criterion, comment, or doc may claim the removal is never applied to a due round.
- Keep every other behavior of `removePlayer` (guard order: ended, not found, already removed; repeat removal without swap; guard re-check on each attempt).
- Other callers of the same finalize-once-then-loop pattern (`advanceRoom`, `reviewRound`, `skipPrompt`, `endGameEarly`) are checked, not changed: none of them drops a player from a round, so a due round does not lose reveal content there.
- Docs and comments: `README.md` has no removal text, so no README statement becomes untrue. The `removePlayer` comment ("Finalize before removing: a round already due must close with this player still in it") must stay true after the change and must not claim the guarantee covers the residual window above.
- Existing tests: the "removePlayer swap retries" tests (for example "gives stale_state after as many lost swaps as advance", which counts swaps on a `revealed` room) and the two "round already due" rows in `src/lib/game/service.test.ts` keep their assertions; they are examples, not a closed list. Any test that pins the swap count of `removePlayer` on an `answering` due round gets the value the new code produces.

**Out of scope:** the residual no-version-change window above, changing `finalizeRound`'s give-up behavior for other callers, the other host actions, `SWAP_ATTEMPTS`, the UI, and the design doc.

## Diagrams

```mermaid
stateDiagram-v2
    [*] --> Attempt: removePlayer (host)
    Attempt --> DueCheck: doc held (first read or reloaded after a lost swap)
    DueCheck --> Finalize: answering and due
    DueCheck --> Guards: not due, or revealed
    Finalize --> Guards: finalized, doc revealed
    Finalize --> NextAttempt: finalize gave up, round still due (no removal swap)
    Guards --> SwapRemoval: guards pass
    SwapRemoval --> Removed: swap won
    SwapRemoval --> NextAttempt: swap lost, loadRoom
    NextAttempt --> DueCheck: attempts left
    NextAttempt --> StaleState: attempts used up, no removal written
    Removed --> [*]
    StaleState --> [*]
```

## Acceptance criteria

- [ ] A regression test in `src/lib/game/service.test.ts` that fails at the base, with the removed player the round's only non-answerer and the round due at the call (one of the existing "round already due" setups): the store wrapper loses the first `SWAP_ATTEMPTS` swaps and lets later swaps win. Every doc a winning swap writes is recorded, and no recorded doc is `answering` with the removed player in `removedPlayerIds`; if the call rejected, it rejected with `stale_state`. At the base the first removal swap wins on the due `answering` doc and this test fails.
- [ ] After the call in that test, once a later request closes the round if it is still open, the round's reveal contains the removed player's no-answer entry, and a repeat of the host's removal leaves the removed player in `removedPlayerIds` on the `revealed` doc. A test fails if the id was dropped from the round before the reveal.
- [ ] On a due `answering` round (one of the existing "round already due" setups) where every swap is lost, the call rejects with `stale_state`, and no stored doc has the removed player in `removedPlayerIds`. A test fails if the call returns a view, rejects with another code, or writes the removal onto the due `answering` doc.
- [ ] A regression test that fails at the base covers the retry path: the round is not due at the removal's first due check; a hook run before the removal's first swap (as `setupInterleaved` does) both bumps the room-doc version (for example another player's removal) and makes the round due (for example the deadline plus grace passes), so the removal's first swap is lost and `loadRoom` returns a due `answering` doc. The retry finalizes that doc before any removal swap: the call succeeds, the stored doc is `revealed` with the removed player in `removedPlayerIds`, and the reveal contains the removed player's no-answer entry. At the base the retry swaps the removal onto the due `answering` doc and this test fails.
- [ ] A removal on a round that is not due still drops the id from `round.playerIds` and from the answered ids, and the round closes once the rest answer; the existing "removePlayer while answering" tests keep their assertions.
- [ ] Pre-existing tests keep their assertions, apart from a swap-count value the change legitimately moves.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-27

- Underspecified: the round-due-between-attempts criterion named a hook (an answer or another call's finalize) that either cannot be stopped by any due check or already works at the base; the first criterion lost every swap, so the base also failed with `stale_state` and the test could not fail; Scope and title claimed "never" over a window a compare-and-swap cannot see.
- Changed: criterion 3 now needs a hook that bumps the version and makes the round due, with the retry finalizing before any removal swap; criterion 1 loses only the up-front finalize's swaps and asserts no winning swap writes the removal onto an `answering` doc; Scope states the no-version-change window as an accepted residual (also Out of scope); "never" wording dropped from title, Scope, and Docs line.
- No branch work exists yet.

## Re-spec 2 - 2026-11-27

- Underspecified: the exhausted case (finalize gives up, every swap lost) had no criterion; criterion 1's setup named the up-front finalize only.
- Changed: added the all-swaps-lost `stale_state` criterion; criterion 1 now loses the first `SWAP_ATTEMPTS` swaps; process tags dropped; Docs line is plain `none`.
- No branch work exists yet.

## Rework 1 - 2026-11-27 (review)

Review (reports/SCH-037-review-8.md) bounced tip 6b14313; no other gate had passed it.

### Findings

- `src/lib/game/service.test.ts:1739-1749`: test "finalizes a round that turned due during a lost swap before retrying the removal" never checks the round is not due when the removal starts, which criterion 4 and the test name depend on. A change making the round due beforehand would still pass the test, and the base code would too.

### Required fixes

- [x] In that test, after line 1743 and before `hook.before = ...`, add `expect((await view(r, r.host)).phase).toBe("answering");` (same pattern as line 1483).
- [x] Record a failing break for the new assertion (for example service.ts:291 always returning true turns "answering" into "revealed"), then restore.
