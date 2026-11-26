# Tech-lead gate: batch SCH-027 - SCH-028

## Decision

PASS. No blockers and no untested hotspots. Opened both PRs as drafts, each based on `main` (the two branches are independent siblings off main 1121213).

## PRs (bottom to top)

### #26 https://github.com/NicholasKChoi/schools/pull/26 - base `main` - new - head 7c05760ff9bf8a0de6192023b52efd770a4e233b (SCH-027, branch sch-027-review-and-drinks)

## Merge risk
**high** - adds a second writer (review edits) that races the swap-guarded advance out of `revealed`, and adds a new host-only route

## Review focus
- [`src/lib/game/service.ts:458-488`](https://github.com/NicholasKChoi/schools/pull/26/files#diff-1969cdbeff6edb4ca39959047cb6deee991ff4d44004353c13c587302ce0362dR458-R488) - if a retry applied the edit to the review read before the lost swap, a second edit made at the same moment would be silently dropped, or an edit would land after the room had moved on - check that each attempt re-checks the phase and round index and recomputes from the doc it just read - pinned by [`src/lib/game/service.test.ts`: reviewRound swap retries](https://github.com/NicholasKChoi/schools/pull/26/files#diff-a87cf852718c5c4aad3bb3903fe2079ffbcb5f0b89179862e24acc37b1988163R1964-R2016)
- [`src/lib/game/service.ts:404-426`](https://github.com/NicholasKChoi/schools/pull/26/files#diff-1969cdbeff6edb4ca39959047cb6deee991ff4d44004353c13c587302ce0362dR404-R426) - if the drinks were locked from a doc read before a competing review swap, or locked again on a retried advance, players' totals would be wrong for the rest of the game, and locked drinks are never recomputed - check that the lock runs on the attempt's fresh doc, before `startRound` clears the review, inside the one swap - pinned by [`src/lib/game/service.test.ts`: adds a round's drinks once when the advance's first swap is lost and retried; counts a review edit that lands before the advance's swap](https://github.com/NicholasKChoi/schools/pull/26/files#diff-a87cf852718c5c4aad3bb3903fe2079ffbcb5f0b89179862e24acc37b1988163R2125-R2156)
- [`src/lib/game/rules.ts:195-209`](https://github.com/NicholasKChoi/schools/pull/26/files#diff-948dd3c43863b4a97002fa4e5fd583cb8757f5e1669bf3f817c386f19c02c143R195-R209) - if the current round's drinks were added in `ended` as well, the final totals would count the last round twice - check that the live part is added only while `revealed` - pinned by [`src/lib/game/rules.test.ts`: drinks: %s](https://github.com/NicholasKChoi/schools/pull/26/files#diff-38f6521fc075581ed938f86c8de4fbdf4175f47c096daeecaef4860a7d13f024R428-R447)

### #27 https://github.com/NicholasKChoi/schools/pull/27 - base `main` - new - head 5f80411be8347272abed198d840b75c282563caf (SCH-028, branch sch-028-reveal-review-controls)

## Merge risk
**low** - client-only UI change, no public surface or stored data, a revert fully undoes it, and the tests pin each control's request and every result path

## Review focus
No hotspots: the change is one client component tree; every request it sends and every result code it handles is pinned by component tests, and the server rejects any edit it cannot apply.

## What I reviewed

- SCH-027: `origin/main...sch-027-review-and-drinks` (1121213..7c05760, 2 commits), 11 files, +730/-47 in total; reviewable (non-test) +137/-21 in `src/lib/game/service.ts`, `src/lib/game/rules.ts`, `src/lib/game/types.ts`, `src/app/api/rooms/[roomId]/review/route.ts`, `src/components/room/room-view-fixture.ts`. I also read `src/lib/game/review.ts` at the tip (SCH-025, already on main) to check the no-op identity contract that `reviewRound` relies on, and the reviewRound, swap-retry and drinks tests in `service.test.ts` and the `buildRoomView` drinks table in `rules.test.ts`.
- SCH-028: `origin/main...sch-028-reveal-review-controls` (1121213..5f80411, 3 commits), 3 files, +706/-61 in total; reviewable +303/-46 in `src/components/room/reveal-view.tsx` and `src/components/room/review-controls.tsx`.
- Invariants checked: the review route goes through `authenticate` plus a host check (room password gate); `answering` views get no reveal; the client sends only server-assigned group numbers and player ids and imports only the `ReviewOp` type (one server-side matching function); no prompt-list or accepted-answer exposure. No open question is answered by this batch. No irreversible change: the new `RoomDoc` fields are optional and older code spreads the doc, so it keeps them on write.
- Stack check: each branch's diff against `origin/main` holds only its own task's commits. `git merge-tree` of the two tips is clean (both touch `reveal-view.test.tsx`, SCH-027 on one fixture line only).

## Non-blocking notes

- Merge order: #26 should merge before #27. #27's controls post to the `/review` route that #26 adds; until then every review tap shows the "not saved" alert, which the SCH-028 ticket accepts by the owner's decision. Each PR is based on `main`, so either order merges cleanly. Once #26 is on main, the second PR should be re-checked with the merged result: `PlayerView.drinks` becomes required, and SCH-028's test `makeView` builds players without `drinks`. The textual merge carries SCH-027's `drinks: 0` line, so the typecheck should pass, but CI on the merged result is the real check.
- `reviewRound` decides a no-op by object identity with what `nextReview` returns. If `nextReview` ever returns an equal copy, the result is an extra version bump and nothing worse.
- Preview checks for #26 use devtools `fetch` calls against the API, because no UI for review or drinks exists on that branch alone.

## Cleanup

Scratch `tech-lead-SCH-027-SCH-028` is removed after this report (status below in the handback).
