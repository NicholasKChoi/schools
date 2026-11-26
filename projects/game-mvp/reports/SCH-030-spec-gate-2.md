# SCH-030 spec gate (report 2)

Verdict: NEEDS_SPEC (one mechanical gap)

Lint: `ticket-lint.py` printed no errors or warnings.
Base read at `origin/main`. SCH-027 is not integrated and has no task checkout, so its names were read from its ticket (`PlayerView.drinks: number`, required).

## Gaps

1. Testable criteria (item 2), mechanical. The ninth criterion ends with "no component compares or counts answers or schoolings (the numbers come from `PlayerView.drinks` only)".
   - That is a claim about the absence of code, which only a reader can confirm. No test or typecheck proves it, so an implementer guesses what to check.
   - Fix: replace that clause with a behavior criterion. A test renders `PlayerList`, and `SummaryView` in an `ended` view, where `PlayerView.drinks` differs from the number of `schooled` entries in `view.reveal`. The displayed counts must equal `drinks`, not the schooled count. The existing "no id, token, or password text" clause stays.

## Checked and fine

- **Grounded scope.** `player-list.tsx`, `room-screen.tsx` `PhaseView` and `room-view-fixture.ts` (`makePlayers`) exist. `summary-view.tsx` is stated as new. "Game over" and the "Create a new room" link match the base.
- **Existing tests.** I searched the tests that touch the changed screens.
  - `room-screen.test.tsx` "maps ended..." keeps its no-button and link assertions.
  - The answering and revealed mapping tests use `getByText` on the prompt, "Schooled!" and a list role named "Answers in", so none is ambiguous with the new `Players` list.
  - `lobby-view.test.tsx` and `player-list.test.tsx` use the lobby phase (the `makeRoomView` default), so they are unchanged.
  - The Scope rule covers all of these.
- **Null reveal.** `RevealView` already returns null when `view.reveal` is null, so the ended branch handles a null reveal.
- **Invariants.** Only drinks are rendered, so none is violated.
- **Dependencies and ordering.** SCH-032 comes after this ticket and edits `player-list.tsx` later. No other open ticket replaces this code.
- **Docs.** `git grep` over README, AGENTS.md and CONTEXT.md finds no mention of the end screen or the player list.
- **Other items.** Risk `standard`, no external service, no new trust-boundary input, and `On merge: none` are all consistent with the ticket.

## Notes

- The criterion "A player who was removed does not appear in the list or the summary" already holds at the base for `PlayerList`, because it renders `view.players` as given. The test is still useful for the new `SummaryView`, so keep it scoped there.
- "Rows are compact" cannot be tested. It does no harm because the 390x844 fit check is a human check (M2.6).
