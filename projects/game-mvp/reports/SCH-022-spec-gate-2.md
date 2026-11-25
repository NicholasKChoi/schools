# SCH-022 spec gate (report 2)

**Verdict: NEEDS_SPEC**

Read at `origin/main` plus SCH-021's end state, taken from its ticket because it has no branch yet. `ticket-lint.py` printed no errors or warnings.

## Gaps

1. **Invariants / Decisions (item 4, 8) - `owner`.**
   - **What is missing.** The ticket sends the matched accepted answer's text to every player's reveal.
     - INVARIANTS.md, "Prompts stay hidden until played", says: "the prompt list and accepted answers reach only the host".
     - M1 design Decisions says: "The reveal never shows accepted answers or whether an answer was on the list (alternative: mark listed answers)" (M1.md, the line before "Session kept in localStorage").
     - A heading that differs from what players typed also shows that the answer was on the list.
     - The ticket lists the invariant but only says the manager will update the design doc. No PROJECT.md Decision or INVARIANTS.md amendment records the reversal. The Source line says "owner via session", which is not a recorded decision.
   - **Why an implementer would guess.** The criteria contradict a rule the ticket claims not to regress, so review would block on "No INVARIANTS.md regressions".
   - **Proposed fix.**
     - Option A: the owner records a PROJECT.md Decision that the reveal may show the matched accepted answer's text of a schooled group. The same decision amends the INVARIANTS.md entry and M1 Decisions.
     - Option B: use only the first member's display text as the heading, and drop the accepted-answer branch, the `a:` criterion and the leak carve-out.

2. **Risk (item 10).**
   - **What is missing.** Risk is `standard`. Under Option A the ticket changes behavior an invariant guards, which is a `strongModelTriggers` item, so Risk is `high`.
   - **Why an implementer would guess.** Under-rated risk means the wrong model reviews a leak decision.
   - **Proposed fix.** Set `high` under Option A. The item 16 hotspots (heading choice listed vs unlisted, and no other accepted text or key in the payload) are already covered by criteria 1 to 3, which name tests that fail on a break. Add one criterion that a player viewer's `buildRoomView` reveal carries no accepted text other than the heading, so the test runs on what players receive and not only on `computeReveal`.

3. **Contracts (item 5) - unmarked.**
   - **What is missing.** The new contract field has no name, no placement, no optionality and no value for entries outside a schooled answered group.
     - Placement and name are "implementer's choice".
     - The type must also tolerate stored reveals without the field, so the field is optional.
     - But the Scope says every hand-built `RevealEntry` or `RoundReveal` fixture "must satisfy the new type; add the field there". That is only true if the field is required.
   - **Why an implementer would guess.** The criteria cannot name the field, SCH-023 builds on it ("same placement rule"), and the fixture instruction conflicts with the stored-reveal requirement.
   - **Proposed fix.** The ticket fixes one placement and name and says the field is optional. It also says what an unschooled entry, the no-answer run and a stored reveal carry. It drops the fixture-edit sentence, or restricts it to fixtures a required field would force. The design Contracts and CONTEXT.md then get the same name.

4. **Existing tests (item 2) - `mechanical`.**
   - **`room-screen.test.tsx`.** The "phases" tests assert `screen.getAllByText("Schooled!")).toHaveLength(2)` (lines 304 and 314). With the marker once per section this becomes 1. Name these assertions, not only "the reveal fixture around Ann/Bob Ohio". The "Ohio" fixture entries are also rendered by those tests.
   - **`reveal-view.test.tsx`.** The expectations that read `li li` children as name, answer and schooled (lines 59 to 80) are rewritten, and so is the top-of-file fixture comment.
   - **`match.test.ts`.** The ticket says the "listed-answer table rows" get new expected values. The `rows()` helper tuples (id, answer, group, schooled) do not contain the heading, so those rows keep their values unless the helper is extended. State that `rows` does not assert the heading and that heading checks are separate tests.
   - **`service.test.ts` (checked).** `expectedReveal` uses `computeReveal`, and the `toMatchObject` assertions at 506, 815 and 816 do not pin the whole entry, so it needs no change from this ticket. `src/app/api/rooms/api.test.ts` maps only `answer`.

5. **Docs (item 11) - `mechanical`.**
   - **What is missing.** The ticket names only the M1 design statement that accepted answers reach only the host.
   - **Stale statements to list in Scope (manager-updated).**
     - INVARIANTS.md "Prompts stay hidden until played".
     - M1 design Decisions line "The reveal never shows accepted answers or whether an answer was on the list" (and the "never the accepted-answer list" line for the host's screen, if the heading counts).
     - The M1 design `RevealEntry` and `computeReveal` leak rows.
   - **Why an implementer would guess.** Unlisted stale rules get missed.
   - **Proposed fix.** Add these to the Docs bullet, or to `On merge` if the owner wants them updated at merge.

## Notes

- `create-room-form.tsx:272` labels accepted answers "(optional, not used yet in this version)", which is already untrue at the base because matching uses them. SCH-022 makes it more so. Confirm SCH-020 fixes the label, or add it.
- Criterion 7: `strong` is also the "Schooled!" marker element. Prefer requiring a heading-role element (an `h3`, since the prompt is the `h2`) so the test distinguishes the heading from the marker.
- Scope derives the matched text from "the `a:<index>` case of `answerKey`". Cleaner and safer: look the index up from the group's first normalized answer through `AnswerIndex` and read `prompt.answers[index].text`, without parsing a key string. State the behavior, not the key format.
- Items 1, 3, 6, 7, 9, 12 to 15, 17: no gaps. There is no throwaway overlap with SCH-021 or SCH-023, and no rule exceptions are added. The size is about 60 LOC.
