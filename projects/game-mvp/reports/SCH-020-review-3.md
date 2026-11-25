# SCH-020 review 3

Verdict: REQUEST CHANGES
Branch `sch-020-accepted-answers-optional`, tip `aef92c9288c8d62e0c19508dd81ea42f7d40992e`, base `origin/main`. Type Chore, risk low.

## Blocking findings

1. `src/components/create-room-form.test.tsx:42` - convention - the diff edits the unrelated `promptTexts` line and breaks its formatting (`const promptTexts =() => ...`, space before `=` is missing; the base line was `const promptTexts = () => ...`). The ticket calls for no change to this line, and the neighbouring helpers use `= (`. Direction: restore it exactly as `const promptTexts = () => screen.queryAllByLabelText(/^Prompt \d+ text$/);`.

2. `src/components/create-room-form.test.tsx:111-120` (`sends an empty answers list when left empty`) - test - the mutation record has no failing break for two assertions this test adds:
   - `expect(createRoomMock.mock.calls[0][0].prompts).toEqual([{ text: "Name a US state", answers: [] }])`. The only break recorded (early return in `handleSubmit`) failed on `toHaveBeenCalledTimes(1)`, so it never reached this assertion.
   - `expect(field(answersLabel(1)).value).toBe("")`, the precondition.

   Direction: add breaks to the implementer record, each run in a `mutate-` scratch and failing on its own assertion. For the `toEqual`, make the submit path send a non-empty list for an empty field (for example, in the code that builds the payload from `parseAnswerLines`, substitute `["x"]` when the parsed list is empty) and show it fails on `answers`. For the precondition, break it (for example, pre-fill the textarea's initial value) and show it fails on `.toBe("")`. Or delete the precondition assertion if no break can fail it.

## Spec gaps
None.

## Acceptance criteria
1. Label names both facts: pass. The label reads "Prompt N accepted answers, one per line (optional, not used yet in this version)". The test reads the label text and matches `/optional/i` and `/not used yet/i`, and both breaks fail it. It finds the label with `getByText`, not through the field. This is a note, not blocking.
2. Empty field sends `answers: []`: the code behavior passes, but the test is blocked by finding 2 (the assertion on the list has no failing break).
3. Typed answers still parsed and over-limit error still shown: pass. The pre-existing tests keep their assertions, and only the label lookups changed.
4. Pre-existing tests keep their assertions, edits are label text only: pass for assertions. The stray `promptTexts` formatting edit is finding 1.
5. No INVARIANTS.md regressions: pass. Only label text changed, so none of the three adjacent invariants (no answer shown before reveal, one server-side matching function, prompts hidden until played) is affected.

Chore check: no owner-visible behavior change beyond the label, and no pre-existing assertion changed. Pass. The label text is true per the ticket Context (matching ignores the list), and the implementer's Doc claim holds.

## Linter
Ran `npm run lint && npm run typecheck` in the task checkout (same tip, clean tree). Zero issues.

## Bot
`REPO.md` has no `reviewBot` block, so the section was skipped.

## Non-blocking notes
- The JSX label text wraps across two source lines. JSX collapses the newline to one space, so the rendered text matches `answersLabel`, and the existing tests pass on it per the implementer's run. The ticket's optional helper line was not added, which is allowed.
- Criterion 1's test could also look the field up via `field(answersLabel(1))`. It already does so in other tests, so coverage is fine.

## Coverage
Reviewed the full diff (`create-room-form.tsx`, `create-room-form.test.tsx`), the ticket, implementer-2 report, REPO.md checklist, and spec-checklist. I ran no tests. UI inspection was not run: the change is label text only, and the scratch checkout has no installed dependencies. I judged it from the code.
