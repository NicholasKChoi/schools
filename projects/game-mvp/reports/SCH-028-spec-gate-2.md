# SCH-028 spec gate 2

Ticket: tickets/SCH-028-reveal-review-controls-and-rejected-section.md (risk standard, M2, Depends on SCH-025).
Read at origin/main plus the SCH-022 task checkout tip (52ae3fe) for its reveal-view and test end state; SCH-023 and SCH-025 read from their ticket files (drafts). No scratch checkout made.
ticket-lint (`--graph --spec origin/main`): clean, no errors or warnings.

## Verdict: NEEDS_SPEC

## Gaps

1. **Existing tests (item 2) - mechanical.** Scope's existing-test list names only the "RevealView role" table and mock factories, and AC "Pre-existing tests keep their assertions except the ones Scope names" forbids other edits. But host-in-`revealed` tests in `src/components/room/reveal-view.test.tsx` (SCH-022 end state, which this ticket builds on) read element text that the new controls change:
   - "renders one section per schooled group..." builds `sectionNames` from `section.querySelectorAll("li")` textContent and expects `["Zoe","Ann"]`, plus `tacos.textContent` not matching `/tacos|Taco/`.
   - "renders an unschooled entry as name and answer..." expects `ol > li` textContent `"MiaPizza"` and `"BobPIZZA"`. The select toggle and Reject button must live in that row, so this cannot pass unedited.
   - The no-answer tests (`sectionNames` on no-answer sections) are unaffected, since no-answer carries no controls.
   An implementer cannot keep these assertions and ship the controls, and would have to guess how to edit them.
   Fix: add these tests to Scope's existing-test list with the rule that they read names and answers the way that ignores control text (the name and answer elements, not whole-row textContent), or run them as a player view, with the expected values unchanged. The AC's "except the ones Scope names" then holds. Also state that SCH-023 may already have rewritten these tests (the rule, not the list).

2. **Acceptance wording (item 2) - mechanical.** AC "Select and Merge" says the toggle "appears on each schooled answered section and each unschooled row and on no-answer or rejected sections". As written it asserts the toggle appears on no-answer and rejected sections, contradicting Scope. Fix: reword to "and on neither the no-answer nor the rejected section".

3. **Dependencies (item 6) - owner.** The controls call `reviewRound`, which posts to `/review`. The route and the service `reviewRound` land in SCH-027 (plan outline C), and until then the view's reveal is never reviewed, so no entry carries `merged` or `rejected`. SCH-028 depends only on SCH-025, so it can merge to `main` (auto-merge, production deploy) while every host Merge, Reject, and Undo tap fails against a missing route. Decide: add SCH-027 to Depends on, or state in the ticket that the controls ship ahead of the route and what the host sees until then. The default fix is to add SCH-027 (SCH-032 already depends on later tickets, so the graph allows it).

## Notes (non-blocking)

- Escape (Scope, AC): the ticket does not say where the keydown is heard. State one rule, for example a document-level listener while the controls are rendered, so the test and the implementation agree on the dispatch target. Without it a test that fires Escape on `document` or on the focused toggle can pass or fail by implementation choice.
- A review control in flight and the "Next prompt" button are separate. A review tap and Next can race. The `stale_state` path covers it, and no change is needed. Say so if the owner wants Next disabled during a review request.
- A merged cluster reduced to one non-rejected member renders as an unschooled row with no `merged`, so Split does not show for it. Recovery is Undo on the rejected name. This is edge behavior and consistent with the design; no ticket change needed.
- Checked and fine: scope files and `sameRun` behavior match origin/main (a rejected entry has a non-null answer and group null, so today it would render in a schooled branch via `run[0].schooled`); `AdvanceButton` and `useMounted` exist as described; `advanceRoom` is the only name in the `@/lib/client/api` mock in `reveal-view.test.tsx`; `room-screen.test.tsx` assertions (`Schooled!` counts, name-matched Next/End button, no buttons in `ended`) stay true; the import test in `reveal-view.test.tsx` covers the new imports; names match SCH-025 and design/M2.md (`ReviewOp`, `reviewRound`, `merged`, `rejected`, Rejected placement, Split on merged only, Undo while revealed); Risk standard is right (UI only, no invariant behavior changed, no schema or state machine change); no rule exceptions added; Unverified assumptions none is right; Diagrams not triggered; On merge none is right; no input validation at a trust boundary.
