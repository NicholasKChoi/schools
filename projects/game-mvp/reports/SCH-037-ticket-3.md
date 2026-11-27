# SCH-037 ticket re-spec (report 3)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-037-remove-player-never-lands-on-a-due-round.md

## Summary

"Finalize a due round before each player-removal swap" (Bug, web-app, Milestone none, Risk high, about 20 LOC in `removePlayer`, `src/lib/game/service.ts`; no dependencies). Re-spec 1 folds in spec-gate-2's gap:

- **Criterion 3 rewritten.** The setup is now one that tells the base from the fix. The round is not due at the first check. A hook before the removal's first swap bumps the room-doc version (for example another player's removal) and makes the round due (for example deadline plus grace). The removal's swap is lost and `loadRoom` returns a due `answering` doc. The retry must finalize before any removal swap. The stored doc ends `revealed` with the removed player in `removedPlayerIds`, and the reveal holds that player's no-answer entry. At the base the retry swaps the removal onto the due `answering` doc. I checked this path against `setupInterleaved`, `finalizeRound`, `roundIsDue` and `shouldCloseRound` at origin/main.
- **Accepted residual added to Scope and Out of scope.** A round can become due with no version change (an answer, or the clock) between the last due check and a winning swap. That window is accepted. No criterion, comment or doc may claim "never".
- **"Never" wording dropped** from the title, Scope and the Docs line.

I also found and fixed the same root cause in criterion 1, beyond the named gap. It said "every swap is lost for the finalize and the removal". At the base the removal's swaps then also lose and the call throws `stale_state` with no removal written, so the test could not fail at the base. Criterion 1 now loses only the up-front finalize's swaps and lets later swaps win. It records every doc a winning swap writes and asserts none is `answering` with the removed player in `removedPlayerIds`. The base fails that check because its first removal swap wins on the due doc. The assertion holds for either implementation choice. Criterion 2 now follows on from that test and covers both outcomes.

Criteria covered: the lost-finalize regression, the reveal keeping the removed player's no-answer entry, the retry-path regression, the not-due removal staying unchanged, existing tests keeping their assertions, and invariants.

## Diagrams

A state diagram, updated to show the due check on every attempt and the `NextAttempt` / `StaleState` transitions.

## Searches

- **Tests:** in `src/lib/game/service.test.ts`, the "removePlayer swap retries" tests, the two "round already due" rows and "removePlayer while answering" keep their assertions. The swap-count test runs on a `revealed` room. Scope states the rule.
- **Docs:** `README.md` has no removal text. The `removePlayer` comment is in Scope.
- **Rule exceptions:** none.

## Lint

ticket-lint with `--graph` and `--spec` at origin/main: no errors, no warnings. As a `high` ticket it skips the self-check; spec-gate runs it.

## Open questions

none

## Overlap

None with other tickets.

## For the manager (graph)

- The TASK-GRAPH row for SCH-037 has an empty `component`. It should be `web-app` to match the ticket.
- The row's title "removePlayer never lands on a due round" uses the dropped "never" wording. The ticket title is now "Finalize a due round before each player-removal swap".
- I kept the ticket filename and slug so the row's ticket link stays valid.

## Proposed docs item

- **Title:** Document that a removal finalizes a due round before it applies
- **Code:** `src/lib/game/service.ts:removePlayer`, `src/lib/game/service.ts:finalizeRound`
- **Claim:** removing a player from a round that is already due first closes that round with the player in it, so its reveal keeps the player's no-answer entry. A round that becomes due with no room-doc change in the instant before the removal is written can still lose that entry.
