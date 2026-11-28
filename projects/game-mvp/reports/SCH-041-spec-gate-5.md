# SCH-041 spec gate 5

Ticket: `tickets/SCH-041-submit-time-correction.md` (risk high, M3, depends on SCH-040, no branch yet).
Read at `origin/main` (8f6681c) after `git fetch`, with SCH-040's end state taken from its ticket.
`code-repo.sh` printed `/home/choin/git/schools`. `ticket-lint.py` printed no errors and no warnings.

## Verdict: READY

## Prior gaps (spec-gate-3)

1. The `suggestEntry` "or" row is fixed. The criterion now says `answers: []` gives `null` for any text. It also says an entry without an `aliases` key matches by name only, and alias rules never fire for it. Each case has one expected value.
2. The boundary criterion's reviewer-only clause is gone. Criterion (respec 2) (a)-(c) replaces it with `AnswerForm` tests:
   - a case-only edit and a whitespace-only edit each clear the line, and the next Submit sends the edited text;
   - Submit sends the server's `to` verbatim, even when it differs from `from` only in case or spacing;
   - a mutation that compares `normalizeAnswer(text)` with `normalizeAnswer(from)` must fail case (a).

   Each case is a failing test, not a reading.

## Other re-spec 2 additions

- The unauthenticated close-text criterion is concrete: `unauthorized` and no `suggestion` key.
- The unmount criterion is testable: no `refresh()` call and no state set. At base, `AnswerForm`'s `!mounted.current` branch would call `refresh()` on any `ok` result, so the case can fail.
- The e2e second case uses a fresh room or player. `Your answer: Krillin` exists in `round-view.tsx` line 64, and two players keep the round in `answering` after one answer.
- On merge is a valid `; `-free single item list naming the CONTEXT.md surfaces.

## Full re-check

- **Item 1.** `submitAnswer`, `loadPrompt`, `AnswerForm`, the `send` prop, `api.ts`, `answer/route.ts`, `e2e/room-page.spec.ts` and `server-only-boundary.test.ts` match the ticket's description. At base `AcceptedAnswer` has no `aliases`, which the ticket covers via SCH-040.
- **Item 2.** `e2e/` holds only `room-page.spec.ts`, which does not submit answers, so no e2e depends on this change. The test-impact list matches the earlier search: the `service.test.ts` helpers, the two `@/lib/client/api` mock factories, `api.test.ts` `calls` rows, and `rooms/api.test.ts`. The criteria carry no stale counts. The inputs `Krillin | Kuririn` and `krillion` come from the design's example.
- **Items 3, 8.** No open questions. The ticket agrees with the design.
- **Items 4, 5.** Invariants and contracts match the design Types and Caller tables and SCH-040's end state.
- **Item 6.** 125 LOC. The dependency is stated.
- **Item 7.** The diagram is present and consistent.
- **Item 10.** `high` is right: an invariant exception and a changed API result on an auth-adjacent path. `criticalPaths` is empty.
- **Item 11.** No stale docs.
- **Item 12.** No new input.
- **Item 13.** The quoted names exist.
- **Item 14.** SCH-042 touches `buildView` and `RoundReveal`, which are disjoint from this ticket's hunks.
- **Item 15.** `Unverified assumptions: none` is acceptable, since Playwright exercises the real browser.
- **Item 16.** Every hotspot has a failing-test criterion:
  - a store write or `finalizeRound` on the suggestion path;
  - rule order and tie-breaks;
  - the empty-name target;
  - the prompt loaded before the earlier checks;
  - a leak of other entry names;
  - an unauthenticated suggestion;
  - the second Submit resending the typed text;
  - normalizing in the client.
- **Item 17.** The ticket adds no rule exceptions.

## Notes (non-blocking)

- Focus: a pointer click on Submit moves focus to the button. "The input keeps focus" therefore needs the form to refocus the input after a suggestion, for example through a ref. A test that submits by clicking must assert focus. The e2e can do so in real Chromium.
- Stale PROJECT.md open question about the fuzzy heuristic (M2) is settled by `maxEdits`; the manager can retire the line.
