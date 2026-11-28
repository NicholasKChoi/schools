# SCH-042 spec gate (after re-spec 1)

Verdict: NEEDS_SPEC (two mechanical gaps)

Read at origin/main (8f6681c). SCH-040 is not integrated, so `isClose` and the alias-aware `buildAnswerIndex` were read from its ticket. `ticket-lint.py` reported no errors or warnings.

## Previous gaps (spec-gate-2)

| Gap | Result |
|---|---|
| Stale doc comments (`RoomView.reveal`, `applyReview`) | Folded in. The four quoted comments match origin/main: `ViewInput.reveal` "already reviewed", `RoomView.reveal` "with the host's review applied", `applyReview` "The reveal every phone shows...". `RoundReveal` has no doc comment today, so "gains" should read "gets" (note below). |
| Accessible names, per-round Ignore | Names folded in with a criterion. The per-round criterion is not testable as written (Gap 1). |
| Mount point and `controlButtons` | Folded in. The pattern `/^(Select\|Merge\|Split\|Reject\|Undo)/` at `reveal-view.test.tsx:282` would match a button named `Merge <a> and <b>`. Scope already tells the implementer to narrow it. The helper `merge()` uses the exact name "Merge", so it is safe. |
| Busy behavior | Folded in (only Merge disables). It matches `review-controls.tsx`, where `Review.busy` is set by `HostReview`. |

## Gaps

### Gap 1 (mechanical). Acceptance criterion "(respec 1) A pair ignored in one round is shown again..." cannot fail as written

- **Why it cannot fail.** The criterion says "a test fails if the ignored set is keyed by group pair alone and not by round". But Scope has `MergeSuggestions` take only the list and the `Review` object, which carries no round index. It also mounts it inside `HostReview`, which is keyed by `roundIndex`, so every new round remounts the Ignore state.
- **Why it still passes.** A set keyed by pair alone, held in `MergeSuggestions` state, is still reset on the round change. A test that rerenders `RevealView` with the next round's view passes under that "wrong" implementation, so the stated mutation is impossible. An implementer would either add an unused round prop or guess where the state lives.
- **Fix.** Reword the Scope sentence and the criterion to state the behavior and the owner of the state. The Ignore set is local state of `MergeSuggestions`. It resets when a different round's `HostReview` mounts, so no round key is passed down. The test renders `RevealView` for a round, ignores a pair, then rerenders with the next round's view carrying a suggestion with the same group numbers, and expects the row shown. Replace the "keyed by pair alone" mutation with the realistic wrong implementation: the ignored set kept above `HostReview` (module-level or in the parent). If the manager prefers the design's "keyed by round index" literally, the ticket must say the component takes a round prop, which is a decision.

### Gap 2 (mechanical). The service criterion lacks the case that catches a wrong `rawReveal` wiring (high risk, item 16)

- **Hotspot.** `buildView` passes `raw` as `rawReveal` and the reviewed reveal as `reveal`. Passing the reviewed reveal as `rawReveal` would break the membership rule, because its groups are renumbered.
- **What the tests cover.** Criterion 61 covers renumbering only at the `buildRoomView` unit level, with a hand-built `ViewInput`. The service criterion ("the next host view no longer lists it") passes under the wrong wiring: after a merge of the pair itself, the pair is dropped either way.
- **Fix.** Add to the service criterion a case where the host first merges two other raw groups so the reviewed groups are renumbered. A pair that still refers to different raw groups must then remain in the next host view, with its raw group numbers. A test fails if the reviewed reveal is used for membership.

## Checks that passed

- Items 1, 5, 13: every quoted name and behavior matches the code or the design. `applyReview` returns `raw` as is with no review and builds `{ roundIndex, entries }` otherwise. `computeReveal` keys are `n:` and `a:`. `putReveal` stores the whole JSON. `HostReview` is keyed by `roundIndex` and renders `children(review)` before its own Merge button, so "above the review controls" holds.
- Item 2, existing tests: `rules.test.ts` `viewInput` and `phaseInput` need `rawReveal` (named in Scope). I found no existing service or match test with a close unlisted pair among its answers (Utah/Ohio, Pizza/Tacos, Mango/Kiwi, Paris/Rome). The `controlButtons` helper is the only matching test pattern, and Scope covers it. No other test pins the reveal's key set.
- Items 3, 8: no open questions, and the body agrees with the design. The design's "buttons in DOM order" row has no ticket criterion, which is fine and replaced by the busy and name criteria.
- Item 4: invariants are named, and the filter and strip criteria cover "No answer shown before the reveal" and "One server-side matching function".
- Item 6: 190 LOC with one dependency. Item 7: the diagram is present.
- Item 9: `On merge: none`, which is correct.
- Item 10: `high` is correct, since it changes behavior the matching and reveal invariants guard.
- Item 11: README, `docs/` and `how-to-play.tsx` do not mention reveal or merge, so no stale doc beyond the four comments listed.
- Items 12, 14, 15, 17: no new trust-boundary input (the view is output only), no overlap with another open ticket (SCH-041 touches only `submitAnswer`), no external service, and no exception clauses.
- Item 16, other hotspots: player stripping with no review (criterion 60), non-mutation (62), raw membership at unit level (61), listed groups excluded (58), no sameness decision (59), Merge sends raw groups (64). Each names a test that fails when the logic breaks. Only Gap 2 is missing.

## Notes (non-blocking)

- Scope says the `RoundReveal` doc comment "gains" the meaning, but the type has no doc comment today. The implementer adds one.
- A successful suggestion Merge goes through `HostReview.send`, which also clears the M2 selection. That is acceptable, and the ticket can leave it.
