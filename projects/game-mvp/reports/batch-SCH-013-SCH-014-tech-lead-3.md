# Tech-lead: batch SCH-013-SCH-014

## Decision

APPROVED - stacked draft PRs opened. No blockers, no untested hotspots.

## PRs (bottom to top)

### SCH-013 - https://github.com/NicholasKChoi/schools/pull/15
- base: `main`, new, head pushed `0be897cdafa7e68c10661f628759ae34ca11cfc7`

## Merge risk
**high** - new concurrency: concurrent requests race to close a round and advance the room, coordinated by store close flags, a set-once reveal, and compare-and-swap on the room doc.

## Review focus
- [`src/lib/game/service.ts:267-289`](https://github.com/NicholasKChoi/schools/pull/15/files#diff-1969cdbeff6edb4ca39959047cb6deee991ff4d44004353c13c587302ce0362dR267-R289) - if the answers were read before `closeRound`, an answer landing between the read and the close would be accepted but missing from the reveal - check that `closeRound` is awaited before `listAnswers` and that the stored reveal (first writer's) is what gets returned - pinned by [`src/lib/game/service.test.ts`: closes the round before reading answers, so a write right after the read is rejected](https://github.com/NicholasKChoi/schools/pull/15/files#diff-a87cf852718c5c4aad3bb3903fe2079ffbcb5f0b89179862e24acc37b1988163R822-R843)
- [`src/lib/game/service.ts:298-317`](https://github.com/NicholasKChoi/schools/pull/15/files#diff-1969cdbeff6edb4ca39959047cb6deee991ff4d44004353c13c587302ce0362dR298-R317) - a wrong retry loop could swap twice (bumping the version under a concurrent advance) or throw instead of leaving the round for a later request - check the re-read after a lost swap and the no-error return after 3 losses - pinned by [`src/lib/game/service.test.ts`: returns an answering view after 3 lost swaps, and the next view closes the round](https://github.com/NicholasKChoi/schools/pull/15/files#diff-a87cf852718c5c4aad3bb3903fe2079ffbcb5f0b89179862e24acc37b1988163R941-R957)
- [`src/lib/game/service.ts:399-422`](https://github.com/NicholasKChoi/schools/pull/15/files#diff-1969cdbeff6edb4ca39959047cb6deee991ff4d44004353c13c587302ce0362dR399-R422) - a double tap on the host's button could skip a prompt if the second advance did not re-check `from` against the re-read doc - check that `matchesFrom` runs on every attempt - pinned by [`src/lib/game/service.test.ts`: lets one of two concurrent advances with the same from win](https://github.com/NicholasKChoi/schools/pull/15/files#diff-a87cf852718c5c4aad3bb3903fe2079ffbcb5f0b89179862e24acc37b1988163R1203-R1210)

### SCH-014 - https://github.com/NicholasKChoi/schools/pull/16
- base: `sch-013-game-service-rounds`, new, head pushed `101cfda9ce7a475649fd5986660451bc619cefab`

## Merge risk
**low** - new client components only: no page renders them yet, a revert fully undoes it, and unit tests pin the answer hiding, the countdown, and the error handling.

## Review focus
No hotspots: the components are not mounted by any route yet, and the one invariant-sensitive behavior (no other player's answer before the reveal) is pinned by the `RoundView progress` test.

## Reviewed

- Combined range `2562055` (merge-base with origin/main) ... `101cfda`, 6 commits.
- SCH-013: `origin/main...sch-013-game-service-rounds`, src/lib/game/service.ts (+212/-6), service.test.ts (+809 net tests).
- SCH-014: `sch-013-game-service-rounds...sch-014-round-countdown-reveal-views`, 9 files: round-view, host-controls, reveal-view, countdown (+ tests), src/lib/client/use-mounted.ts; +380 non-test LoC.
- Checked against INVARIANTS.md (answer hiding, one server-side matching function, password gate, prompt secrecy), PROJECT.md open questions (timer, normalization, fuzzy, drink scoring: none answered; TIMER_OPTIONS and MIN_PLAYERS_TO_START already on main), M1 Safety and contracts.
- Stack check: each branch diff holds only its own task; SCH-013 tip is an ancestor of SCH-014.

## Non-blocking notes

- `getRoomView` now writes (lazy close). Admitted in the commit message and PR body; no route calls the service yet (HTTP routes are SCH-015).
- `AdvanceRequestSchema` admits only `lobby`/`revealed` as `from`, so `advancedDoc` never sees an `answering` doc; the schema is the guard for that.
- SCH-014 Preview checks are only runnable once the room screen (SCH-016) mounts these views; noted in the checks.
- Each PR body puts the attribution line above the `cf-stack` marker so the stack footer stays the tail of the body.
