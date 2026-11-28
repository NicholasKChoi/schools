# SCH-041 spec gate 8

**Verdict: READY**

Checked against origin/main 1ad9933. ticket-lint printed no errors or warnings.

## Re-spec 3 changes, verified
- `e2e/answer-aliases.spec.ts` "alias matching in a played round":
  - `playRound` posts each typed text and expects 200, then `revealed`.
  - Tests 1 and 2 send the exact alias `nyc` for `New York | NYC`. They now get a suggestion and never reach `revealed` without the resend step. The Scope rule is right.
  - Test 3 (`A | NY`, `Z`, `NY`) sends `A`, `NY`, `Z`. `NY` equals entry 3's name, so rule 1 gives null and nobody is offered a name. The ticket's claim holds.
  - Test 1's `Ohio` and test 2's `Ohio` and `Iowa` are not close to `New York` or `nyc`, because `maxEdits` is 0 below 4 characters and these are far apart.
- Other tests:
  - `service.test.ts` uses the `New York`, `California` and `Mango` prompts. Its answers (`Utah`, `Ohio`, `Texas`, `new york`, `a0`, `?!` and others) are exact names or not close.
  - `rooms/api.test.ts` uses the `New York`, `California`, `Mango` and `Papaya` prompts. Its texts (`Idaho`, `Ohio`, `Pizza`, `Quokka Vermont`) are not close.
  - `e2e/room-page.spec.ts` submits no answers.
  - No further existing test is affected.
- The `RoomView` doc comment at `types.ts:138` ("Body of every state, answer, advance, ... success") becomes untrue, and Scope fixes it. Grep found no other stale claim in `src/` or the README.
- The `answer` route returns `jsonResponse(view, 200)`. The `view` variable carries the service result as is, as the ticket says.
- `submitAnswer` order matches the ticket (auth, round_closed, not_in_round, deadline, `answer_empty`). `loadPrompt(deps, roomId, index)` exists and throws `internal` on a missing prompt.
- `fuzzy.ts` exports `editDistance`, `maxEdits` and `isClose` as stated.
- Design M3 Submit correction, Answer form and Caller rules match the ticket.
- Invariants, risk (`high`; `criticalPaths` is empty), the LOC estimate, the diagram, On merge, Unverified assumptions, Open questions (none) and input validation (no new input) are fine.
- Item 16: every hotspot has a failing-test criterion (no store write or finalize on a suggestion, rule order and tie-breaks, the empty-name target, the prompt loaded after the earlier checks, no leak of other entry names, an unauthenticated request, the second Submit sending `to`, an edit clearing the line, an unmount).
- Item 17: the ticket adds no rule exceptions.

## Gaps
None.

## Notes (non-blocking)
- Focus: a click on Submit moves focus to the button. "The input keeps focus" therefore needs `AnswerForm` to refocus the input after a suggestion, for example through a ref. A click-driven test must assert focus.
- The implementer must record the e2e runs for `answer-correction.spec.ts` and `answer-aliases.spec.ts`, as the criteria say.
