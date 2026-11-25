# SCH-020: Mark the create-room accepted-answers field as optional and not used yet

- **Type**: Chore
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played (adjacent by path only: a label change on a create-room form field touches none of them)
- **Unverified assumptions**: none
- **LOC estimate**: 5 (`src/components/create-room-form.tsx`: the accepted-answers label text and a short helper line; business logic only, tests excluded)
- **Depends on**: none
- **On merge**: none
- **Source**: owner via session, 2026-11-24 (standalone chore backlog item)

## Context

In the create-room form each prompt asks the host for "accepted answers, one per line", but in this version the list has no effect on matching: `buildAnswerIndex` and `answerKey` in `src/lib/game/match.ts` key a listed answer by its list index and an unlisted one by its normalized text, so two answers group the same with or without the list, and `CreateRoomRequestSchema` already accepts an empty list. Hosts should not be asked to do work that does nothing, so the field is marked optional and not used yet and stays in place (hiding it would drop a field the later fuzzy-match work needs).

## Scope

This Chore changes no behavior the owner sees beyond the field's label and helper text; the payload, validation, and matching are unchanged.

- `src/components/create-room-form.tsx`, the per-prompt `<label htmlFor={answersKey}>` for the accepted-answers textarea: reword the label so it says the list is optional and not used yet in this version. Optionally add one short helper line under the textarea saying the same; the implementer chooses the wording. The `<textarea>` stays, keeps its `id` (`promptAnswersField`), placeholder, parsing through `parseAnswerLines`, and its field-error handling in `describeIssue`; the "At most N accepted answers" and "Each accepted answer must be at most N characters" messages stay, since the field still accepts and validates input.
- `src/components/create-room-form.test.tsx`: the tests look the textarea up by its exact label text (`"Prompt 1 accepted answers, one per line"`, and the `Prompt 2` equivalent, used in the payload, reset, error-table, preserved-on-failure, and `initialPrompts` tests). Update those lookups to the new label; give the new text one place (a constant or helper in the test file) instead of repeating it. Every assertion other than the label text stays as it is. Other tests that read the field by label, if any appear, get the same treatment.
- Search at the base found no other site that shows or describes the field's label: `README.md`, `src/app/page.test.tsx`, `src/components/harness-fixture.tsx`, and `docs/` (none exists) do not name it; the other "accepted answer" hits are error messages in this form and game-library code and tests, which do not change.

**Out of scope:** hiding or removing the field, changing `CreateRoomRequestSchema`, `parseAnswerLines`, `match.ts`, limits, or the error messages; the later fuzzy-match work that will make the list matter.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] Each prompt's accepted-answers field is labeled so a host reads that it is optional and not used yet in this version (a test finds the field by its new label text and asserts the text names both facts: optional, and not used yet).
- [ ] A test submits a valid form with the accepted-answers field left empty and the request sent carries an empty `answers` list for that prompt (pre-existing behavior stays: a test fails if the field becomes required).
- [ ] Typed accepted answers are still parsed per line and sent, and over-limit input still shows its field error; the pre-existing tests for both keep their assertions, changing only how they look the field up.
- [ ] Pre-existing tests keep their assertions; the only edits are the label text the field is found by.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Rework 1 - 2026-11-24 (review)

Gate bounced: review (REQUEST CHANGES) at tip aef92c9288c8d62e0c19508dd81ea42f7d40992e. No earlier gate had passed it.

Findings:
- `src/components/create-room-form.test.tsx:42`: the diff edits the unrelated `promptTexts` line and breaks its formatting.
- `src/components/create-room-form.test.tsx:111-120` (`sends an empty answers list when left empty`): no recorded break fails on the `prompts` `toEqual([{ ..., answers: [] }])` assertion or on the `.value` `toBe("")` precondition.

### Required fixes

- [ ] Restore line 42 exactly as `const promptTexts = () => screen.queryAllByLabelText(/^Prompt \d+ text$/);`.
- [ ] For each of the two assertions named above, run a break that fails on that assertion alone and record it in the report; delete the `.value` precondition if no break can fail it.
