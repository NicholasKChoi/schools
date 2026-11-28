# SCH-046 spec-gate report 4

Read at origin/main after fetch. ticket-lint printed no errors or warnings.

## Checked

- Both gaps from report 2 are closed. The ticket is typed Bug with a Cause subsection and a `Docs:` line. Scope names the state each view is checked in: lobby, the suggestion line, the stored own answer while the round is open, and the reveal.
- Scope files and symbols exist at base. `globals.css` `body` has no `overflow-wrap`. `round-view.tsx` line 153 is the `aria-live` paragraph with `wrap-anywhere`. Line 64 is the unclassed "Your answer" paragraph. `reveal-view.tsx` name spans carry no wrap class and no nowrap.
- `e2e/answer-correction.spec.ts` has `startedRoom` as described: the browser player joins through the page, the second joins by API, the host starts by API. Its first test shows that a close typo's first Submit shows `<typed> -> <entry>` and the second Submit stores the entry. That matches the ticket's flow.
- `expectNoHorizontalOverflow` is in `e2e/room-page.spec.ts`.
- Criteria are observable. The regression-at-base criterion is met by removing the declaration, which reproduces the base. Every other item (invariants, contracts, size, diagrams, decisions, On merge, risk, docs, input validation, unverified assumptions, and rule exceptions) raises no gap. Risk standard is fair: no `criticalPaths`, and no new boundary input.

## Notes

- A 20-character unbroken name is about 200 px wide, so the lobby and reveal name checks may pass at base. The 80-character answer is what overflows. Criterion 2 needs only one failing state, so this is harmless.
- The criterion 3 `word-break: normal` check already holds at base. It guards only against a later `break-all`.
- `overflow-wrap: anywhere` lowers min-content width for flex and grid items. The ticket already covers this by telling the implementer to fix any element that still overflows.

## Verdict

verdict: READY
