# SCH-020 review 5

Verdict: APPROVE
Branch `sch-020-accepted-answers-optional`, tip `78cf8ceb89b670877c274e13bfb8e7fbcb0e0800`, base `origin/main`. Type Chore, risk low. Full re-review after Rework 1.

## Blocking findings
None.

Review 3 findings:
1. `create-room-form.test.tsx:42` restored. The diff no longer touches that line, and `promptTexts` reads `const promptTexts = () => screen.queryAllByLabelText(/^Prompt \d+ text$/);`. Fixed.
2. `sends an empty answers list when left empty`: implementer-4 records two breaks.
   - `create-room-form.tsx:157` sends `[{ text: "none" }]` for an empty field. It fails on the `prompts` `toEqual` assertion. A first attempt that failed earlier on `toHaveBeenCalledTimes` was discarded and not counted.
   - `create-room-form.tsx:110` changes the default answers to `[{ text: "x" }]`. It fails on the `.value` `toBe("")` precondition.

   Each break is distinct, fails on its own assertion, and was reset with a clean `git diff --exit-code`. The tree-record hashes before and after matched. Fixed.

Every other added test item has a break in the implementer record (implementer-2 report, kept from the earlier review). I did not re-run those breaks. Review 3 checked them (the label test, and the `getByText` label lookup with both `/optional/` and `/not used yet/` matches), and the code and tests did not change since.

## Spec gaps
None.

## Acceptance criteria
1. Label names both facts: pass. The label reads "Prompt N accepted answers, one per line (optional, not used yet in this version)". The test matches `/optional/i` and `/not used yet/i`.
2. Empty field sends `answers: []`: pass. The test asserts the sent `prompts` equal `answers: []` and carries a failing break.
3. Typed answers still parsed and over-limit error still shown: pass. The assertions are unchanged and only the lookups changed.
4. Pre-existing tests keep their assertions, edits are label text only: pass. The diff shows only label-lookup substitutions through `answersLabel`, which gives the text one place.
5. No INVARIANTS.md regressions: pass. Only label text changed. The three adjacent invariants are untouched.

Chore check: no owner-visible behavior change beyond the label, and no pre-existing assertion changed. The label is true per the ticket Context. No docs were added.

## Linter
Ran `npm run lint` and `npm run typecheck` in the task checkout at tip 78cf8ce, with a clean tree. Zero issues.

## Bot
`REPO.md` has no `reviewBot` block, so the section was skipped.

## Non-blocking notes
- The JSX label text wraps across two source lines. JSX collapses the newline to a single space, so the rendered text matches `answersLabel`.
- The label test finds the label with `getByText` rather than through the field. Coverage is fine, because other tests find the field by `answersLabel`.

## Coverage
Reviewed the full branch diff (`create-room-form.tsx`, `create-room-form.test.tsx`), the ticket, review 3, and implementer-4. I ran no tests. UI inspection was not run: the change is label text only, so I judged it from the code.
