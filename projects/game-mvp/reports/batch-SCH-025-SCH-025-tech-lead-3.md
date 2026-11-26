# Tech-lead gate: batch SCH-025-SCH-025

## Decision

No blockers and no untested hotspots, so I opened a stacked draft PR.

| PR | base | kind | head pushed |
|----|------|------|-------------|
| https://github.com/NicholasKChoi/schools/pull/25 (draft) | main | new | d43409f3bfde46ed5ab93b32e6ce010c253a8711 |

`pr.sh create` set the title: `feat: Add the host review core: reviewed reveal, review edits, round drinks`. The body was set with `pr.sh body` ("body #25 rewritten").

### Merge risk (verbatim)

**medium** - adds to the shared game contracts (`RevealEntry` fields, `RoundReview`, `ReviewRequestSchema`) and the client API, all additive and backward-compatible; nothing reads them yet and a revert fully undoes it.

### Review focus (verbatim)

- [`src/lib/game/review.ts:28-50`](https://github.com/NicholasKChoi/schools/pull/25/files#diff-5bd4eb4dc261d60f470c3e6c1ba4afcfa3440c78bf1642f2e345733981b7e5dbR28-R50) - this is the second place that decides who is schooled (and so who drinks); counting a rejected member toward the 2-member threshold, or taking the heading from the wrong member, would school or label the wrong players on every phone - check the `< 2` threshold runs on non-rejected members only and the merged heading comes from the first member in cluster order - pinned by [`src/lib/game/review.test.ts`: unschools a merged pair when one is rejected and restores it on unreject / heads a merged cluster from its first non-rejected member in cluster order, not raw order](https://github.com/NicholasKChoi/schools/pull/25/files#diff-5cfad709270af252b177a92a1d893764f5dc376d1f07e440d0c4cb234d5eb78cR157-R242)
- [`src/lib/game/review.ts:126-138`](https://github.com/NicholasKChoi/schools/pull/25/files#diff-5bd4eb4dc261d60f470c3e6c1ba4afcfa3440c78bf1642f2e345733981b7e5dbR126-R138) - a merge that bridges two existing clusters but keeps only one would leave overlapping clusters, so a group's cluster number would depend on map insertion order and the same edits in a different click order would give a different reveal - check every touched cluster is removed and the union is sorted - pinned by [`src/lib/game/review.test.ts`: merge arithmetic / gives the same review for the same edits in any order](https://github.com/NicholasKChoi/schools/pull/25/files#diff-5cfad709270af252b177a92a1d893764f5dc376d1f07e440d0c4cb234d5eb78cR329-R358)

## What I reviewed

- Range: `ae02fbb..d43409f` (merge-base with origin/main = origin/main tip ae02fbb). Commits: 794d7e5 (feat), ae225c1 (test), d43409f (refactor).
- Files: src/lib/game/review.ts (+196), src/lib/game/types.ts (+36/-9), src/lib/game/schemas.ts (+20/-1), src/lib/client/api.ts (+9). Tests: review.test.ts (+383), api.test.ts (+30), schemas.test.ts (+26), server-only-boundary.test.ts (+12/-1).
- Reviewable LoC: +261/-10 (unit tests excluded).
- Single task, base main, no base-only branch; stack check trivially passes. No existing PR for the branch before this run.

## Flag sweep

- Invariants: "One server-side matching function": the host merge is a second source of sameness, but the design (M2.md) specifies it, it is server-only (`import "server-only"`, now covered by the boundary test), and no client computes sameness. "No answer shown before the reveal", "Prompts stay hidden until played", "Room password gates the room": no change to any served payload or route. The new types, schema, and client call are not wired in yet.
- Correctness: I read `applyReview`, `nextReview`, and `roundDrinks` against the ticket and found no bug. Merge no-op detection (`alreadyOne`, `union.size < 2`), disjoint union, raw-order `rejected`, the stable member sort, and the `merged` flag (judged on the review's merges) all match the spec.
- Irreversibility: none. All type and schema additions are optional or new, nothing is persisted, and the raw reveal is never written.
- Concurrency: none. These are pure functions.
- Security: no secrets, no new endpoint. `reviewRound` posts to a `/review` route that does not exist yet.
- Open questions: "drink scoring rules: how many drinks per schooling" is still open in PROJECT.md, but design/M2.md "Drinks" records the owner's decision (2026-11-25: 1 drink per schooling). The code follows that decision rather than answering the question on its own authority.
- Contracts: `RemovePlayerRequestSchema` now reuses `PlayerIdSchema`. The regex is the same, so behavior does not change.

## Untested hotspots

None. Both Review focus entries have pinning tests whose assertions I read:
- review.test.ts:157-177 asserts the unschooled pair after a reject and the full merged section after unreject.
- review.test.ts:237-242 asserts heading "rome" with a guard on raw order.
- review.test.ts:329-358 asserts exact `merges` arrays, including the two-cluster union, and equality across two edit orders.

## Non-blocking notes

- The PROJECT.md Open question on drink scoring is stale against design/M2.md (owner decision 2026-11-25). The manager may want to mark it resolved.
- `reviewRound` targets `/api/rooms/[roomId]/review`, which is not on main yet. It has no UI caller, so nothing 404s in production until the route ticket lands.
- review.test.ts:110-113 ("never mutates or reorders a frozen raw reveal") only asserts no throw. It relies on deep-freeze making a mutation throw in strict mode, which holds for ESM test files.
- The ticket's On merge items (CONTEXT.md Key surfaces and Design docs, the design/M2.md order amendment) are for the manager.
