# SCH-042 spec gate (after re-spec 2)

Verdict: READY

Read at origin/main (8f6681c). SCH-040 is not integrated, so `isClose` and the alias-aware `buildAnswerIndex` were taken from its ticket. `ticket-lint.py` reported no errors or warnings.

## Previous gaps (spec-gate-4)

| Gap | Result |
|---|---|
| 1. Ignore-reset test could not fail | Folded in. Scope now says the Ignore set is local state of `MergeSuggestions` and is reset because `HostReview` remounts per `roundIndex`. This matches `review-controls.tsx:39` (`<ReviewState key={props.roundIndex} ...>`) and `reveal-view.tsx:162`. The criterion has a `RevealView` rerender test with the next round's same-numbered pair. The mutation is the realistic one, hoisting the set above `HostReview`. No round prop is added. |
| 2. Service case for a wrong `rawReveal` wiring | Folded in. The service criterion adds a case where the host first merges two other raw groups. A pair that still refers to different raw groups must stay, with its raw numbers. `buildView` today passes only the reviewed reveal (service.ts:255-265), so the case fails if the reviewed reveal is passed as `rawReveal`. |

The `RoundReveal` "gains" wording is also fixed: the Docs bullet says it gets a comment.

## Full check

- Items 1, 13: every quoted name matches the base. `ViewInput.reveal` says "already reviewed". `applyReview` has the quoted doc comment (review.ts:52). `buildView` holds `raw`. `buildRoomView` is the sole view builder and has no `rawReveal` yet.
- Item 2: the existing-test rule is stated, with examples. The `controlButtons` pattern is covered. The criteria have observable outcomes, and there are no stale counts or guessed messages.
- Items 3, 8: Open questions is `none`, and the body agrees with the design.
- Item 4: the four invariants are named. The strip and filter criteria (60, 62) and the no-closeness-merge criterion (59) guard them.
- Item 5: names follow the design Contracts. The only dependency surface is `isClose`.
- Items 6, 7, 9: 190 LOC with one dependency. The diagram is present. `On merge` is `none`.
- Item 10: `high` is right, since the change touches the reveal and the matching invariants. `criticalPaths` is empty.
- Item 11: four stale comments are listed (`ViewInput.reveal`, `RoundReveal`, `RoomView.reveal`, `applyReview`). The README and `docs/` do not describe the reveal.
- Items 12, 14, 15, 17: no new trust-boundary input, no overlap with another open ticket (SCH-041 touches only `submitAnswer`, and Scope leaves it alone), no external service, and no exception clauses.
- Item 16 hotspots, each with a failing test named:
  - player and no-review stripping (criterion 60);
  - raw-versus-reviewed membership, at unit level (61) and at the service level (63);
  - the non-mutation rule (62);
  - listed groups never paired (58);
  - no sameness decision (59);
  - Merge sends raw group numbers (64);
  - the Ignore set's scope (67).

## Notes (non-blocking)

- A successful suggestion Merge goes through `HostReview.send`, which also clears the M2 selection. This is acceptable.
- SCH-042 is blocked only on SCH-040 integration, as its Depends-on says.
