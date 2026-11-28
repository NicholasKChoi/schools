# SCH-042 spec gate (report 2)

Read at `origin/main` (fetched). The ticket depends on SCH-040, a draft with no branch, so I read its ticket for the end state of the code it changes. `ticket-lint.py` printed no errors and no warnings.

## Verdict: NEEDS_SPEC

The design is sound. The invariants hold: pairs are computed server-side by `isClose`, listed groups are excluded, and the view always strips or sets `suggestions`. The size, risk, diagram, On merge, Unverified assumptions and open-questions fields are right. Four small gaps remain, three of them mechanical. None needs an owner.

## Gaps

1. **Docs (item 11), mechanical.** The ticket's Docs bullet names only the `ViewInput.reveal` comment and the `RoundReveal` doc comment. A search of `origin/main` finds two more comments the change makes untrue:
   - `src/lib/game/types.ts` `RoomView.reveal` doc (lines 151-154: "for round.index, with the host's review applied"). It must also say that `suggestions` is present only for the host in `revealed`.
   - `src/lib/game/review.ts:52`, the `applyReview` doc ("The reveal every phone shows: the stored raw reveal with the host's review applied"). With no review it returns the raw reveal, now carrying `suggestions` that no phone may see, and the design says it does not copy `suggestions`. The comment must state that, and that `buildRoomView` sets them.

   Fix: add both sites to the Docs bullet and to Scope.
   No README or `docs/` file mentions the reveal shape (searched `README.md` and `src/`, as the ticket says).

2. **Testable criteria (item 2), mechanical.** Scope requires each Merge and Ignore button to have "an accessible name that names both answers". No criterion tests it, so a bare "Merge" label would pass. Fix: add a criterion that each row's Merge and Ignore buttons have accessible names containing both answers of that pair. State the rule, not the exact wording.

3. **Testable criteria (item 2), mechanical.** Scope says Ignore "resets for another round", but criterion 8 only covers a re-render within the same round. Group numbers restart each round, so a pair `[0,1]` ignored in round 0 can recur as `[0,1]` in round 1. An implementation that keys the ignore set by group pair alone, without the round, passes every listed criterion. Fix: add a criterion that a pair ignored in one round is shown again for a same-numbered pair in another round. The view's `round.index` is the source of the round.

4. **Testable criteria (item 2), unmarked.** Scope says "buttons are disabled while `review.busy`" (plural). Criterion 9 says only "Merge is disabled while a review request is in flight". Ignore sends nothing, so whether it disables while busy is a guess. Fix: state which buttons disable while busy, and make the criterion match. I would say Merge only.

## Checks that passed

- **Item 1, grounded scope.** `computeReveal`, `buildAnswerIndex`, `rules.ts` `ViewInput` and `buildRoomView`, `service.ts` `buildView` (already holds `raw`), `review-controls.tsx` (`Review` type, `send`) and `reveal-view.tsx` all exist. `redis.ts` and `memory.ts` store the reveal as whole JSON, so the new field round-trips. `isClose` and the alias-aware `buildAnswerIndex` come from SCH-040, as stated.
- **Item 2, existing tests.** I searched the existing tests for closeness, using the normalizer's singularizing. No test builds a close unlisted pair through `computeReveal`:
  - `match.test.ts` answers: Pizza, Sushi, Tacos, NYC, Taco/tacos (same key).
  - `service.test.ts` answers: Utah, Ohio, Pizza, Tacos, Mango, Kiwi, Fig, r0, r1, a0, b0, and the two secret-answer strings.
  - `api.test.ts`: "Quokka Vermont" and "Narwhal Idaho", and player ids as text.
  - `e2e/room-page.spec.ts` submits no answers.

  So the `toEqual` comparisons of a view's reveal with the stored reveal keep their values. These are `service.test.ts` lines 561, 951, 987, 1473, 1923 and 2161. The only required edit is that `rules.test.ts` `viewInput` (line 345) and `phaseInput` (line 355) supply `rawReveal`, and Scope already says so. The only other `buildRoomView` caller is `service.ts`.
- **Item 4, invariants.** All four relevant entries are listed. No criterion contradicts one.
- **Item 5, contracts.** The ticket matches the design Types, Behavior rules and Caller tables.
- **Items 6 to 10.** Size is 190 LOC. The diagram is present. The Decisions agree. `On merge: none` is valid. Risk `high` is correct because the change guards the "One server-side matching function" and "No answer shown before the reveal" invariants.
- **Item 12, input validation.** No new input crosses a trust boundary.
- **Item 13, correct as written.** `applyReview` does return the raw reveal unchanged when there is no review or the review is for another round. When a review applies, it builds a fresh `{ roundIndex, entries }` that drops `suggestions`. So the ticket's "always set or remove" rule is needed.
- **Item 14, no throwaway work.** SCH-041 touches only `submitAnswer` in `service.ts`. No other open ticket replaces what this one changes.
- **Item 15, unverified assumptions.** No external service is involved.
- **Item 16, hotspots.** Each has a failing-test criterion:
  - The pass-through leak when there is no review (criterion 5).
  - Group membership read from the raw reveal, not the renumbered one (criterion 6).
  - Merge sends raw group numbers (criterion 8).
  - A listed `a:` key never enters a pair (criterion 3).
  - Mutation of the input reveal (criterion 7).
  - Host in `ended` (criterion 5).
- **Item 17, rule exceptions.** The ticket adds no exception clause against a rule stated elsewhere.

## Notes (non-blocking)

- Scope never says `MergeSuggestions` is rendered inside the `HostReview` children render prop. The `review` object is available only there, and the per-round key on `HostReview` is what resets Ignore. Saying so would remove a guess.
- `reveal-view.test.tsx` `controlButtons` uses the regex `/^(Select|Merge|Split|Reject|Undo)/`. New rows that include suggestions will also match "Merge <answers>" buttons. The exact-name `merge()` helper is unaffected, because the suggestion buttons' names differ from "Merge".
- Criterion 9 pins "Merge and Ignore are in DOM order". The order has a source only in the design's wording ("a Merge button, and an Ignore button"). Say "Merge precedes Ignore" if the order matters.
- `PROJECT.md` Open questions still carries the TODO "fuzzy-match heuristic and threshold (M2)", which M3 answers. This is outside the ticket.
