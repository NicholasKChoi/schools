# SCH-049: Fix the merge-suggestions spec's close-to-a-listed-form setup

- **Type**: Bug
- **Component**: web-app
- **Milestone**: none
- **Priority**: high
- **Risk**: low
- **Invariants**: none
- **Unverified assumptions**: none
- **LOC estimate**: 25 (`playRound` in `e2e/merge-suggestions.spec.ts` and the one test body; test code only, no business logic)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md standalone bug "e2e/merge-suggestions.spec.ts ... fails at :84 with `reveal` null"; `reports/SCH-046-acceptance-test-9.md`, `reports/SCH-047-implementer-2.md`

## Context

The acceptance test "no pair for unrelated answers, and none for an answer close to a listed form" in `e2e/merge-suggestions.spec.ts` fails on main because its setup assumes a typed answer close to a listed form is stored, which the product no longer does. This is the confirmed cause; the product behavior is intended, so the fix is test-only.

### Cause

`playRound` in `e2e/merge-suggestions.spec.ts` creates a prompt with the listed entry `krillion` and has a player submit `krillin`. `submitAnswer` in `src/lib/game/service.ts` calls `suggestEntry` (`src/lib/game/suggest.ts`); `krillin` is not a listed name or alias but `isClose` (`src/lib/game/fuzzy.ts`: shorter key 7 letters, 1 edit allowed, distance 1) to `krillion`, so the call returns `{ suggestion: "krillion" }` with status 200 and stores nothing. That player never counts as answered, the round never reaches `revealed`, `reveal` is null, and `listedView.reveal!.entries` throws. The intended behavior is pinned by `e2e/answer-correction-api.spec.ts` ("a close answer returns only the entry name, stores nothing ...") and by `suggest.test.ts`. `playRound` only asserts status 200 on each answer post, and a suggestion is also 200, so the setup does not fail where the answer is sent but one call later.

### Why the gates missed it

The spec was added in the commit that landed the reveal suggestions, after submit-time correction was already on main, and the "listed" half was written as if every typed answer stores. `playRound` accepts any 200, so the setup cannot tell a stored answer from a suggestion. The failure then showed only in the later SCH-046 and SCH-047 acceptance and implementer runs, each of which classified it as pre-existing.

### Ruled out

- SCH-046 (CSS and a class name only): the spec fails the same with `src` reset to `origin/main`.
- SCH-047's refactor: the same failure occurs with its changes stashed.
- Other tests in the file: the first test and the third and fourth use no listed entries, so no answer is corrected; they pass.
- Other specs with the same pattern: `playRound` in `e2e/merge-suggestions.spec.ts` is the only helper that lists an entry and then submits a close, unlisted answer without handling the suggestion; `e2e/answer-correction-api.spec.ts` and `e2e/answer-correction.spec.ts` expect the suggestion.

A stored answer that is close to a listed form cannot be produced through the API, since any such answer is corrected first. So the spec's "none for an answer close to a listed form" can only mean that the answer a player ends up with after accepting the correction produces no pair. The rule "a listed group never takes part in a pair" is covered at the reveal level by the unit tests of `computeReveal` (`src/lib/game/match.test.ts`).

Docs: none, `Document answer correction and merge suggestions in the README`

## Scope

Test-only; no product code changes.

- `e2e/merge-suggestions.spec.ts` `playRound`: when an answer post returns a body with a `suggestion` (a `SubmitAnswerResult` that is an `AnswerSuggestion`), the helper records it and resubmits the suggested entry name as the same player, as the phone does when the player taps the correction; it then asserts the resubmit stored the answer. It returns the recorded suggestions, keyed so a test can tell which player was corrected to what. Answers that get no suggestion behave as today, including the other three tests of the file.
- The test "no pair for unrelated answers, and none for an answer close to a listed form": the unrelated half stays as is. The listed half keeps the listed entry `krillion` and the typed answers `krillion`, `krillin`, `plankton`, asserts first that `krillin` was corrected to `krillion` (so the test cannot pass without the correction having happened), then asserts the revealed view has no `suggestions` key and that the corrected player and the one who typed `krillion` share one group, while `plankton` is in another. Pin the entry count the engine returns once these inputs are set.
- Keep every other test of the file, and the test titles, unchanged. The spec's intent stays: no pair for unrelated answers, none for an answer close to a listed form.
- Ordering: this fix lands on main first. SCH-047 (`sch-047-shared-e2e-helpers`, `needs_spec`, moves `PASSWORD`, `bearer` and `playRound`'s room setup into `e2e/helpers.ts`) edits the same file; it is re-specced after this merges, against the `playRound` this ticket leaves, and its criterion that the full acceptance run passes then holds. Do not add the shared helper module or edit other specs here.

**Out of scope:** any product code change; submit-time correction behavior; a unit test of `computeReveal` for listed groups (already covered); SCH-047's helper move; documenting correction and suggestions in the README (proposed docs item below).

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `e2e/merge-suggestions.spec.ts` passes in full under `commands.acceptance` run on that file; the test named "no pair for unrelated answers, and none for an answer close to a listed form" fails at the base with `reveal` null and passes after the change.
- [ ] In the listed case the test fails if `krillin` is not corrected to `krillion` (a mutation of the typed answer to one not close to the listed entry, such as `plankton`, makes the correction assertion fail), so the test cannot pass without exercising the correction.
- [ ] In the listed case the revealed host view has no `suggestions` key, and the corrected player and the player who typed `krillion` are in the same group; a mutation of `playRound` that stores the corrected player's answer as typed (so they are not grouped) fails the test.
- [ ] The other tests of the file keep their assertions and titles, and the first test still gets a suggestion pair for `krillion` and `krillin` with no listed entry.
- [ ] No product code changes; `npm run lint`, `npm run typecheck`, and `npm test` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none
