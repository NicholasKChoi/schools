# SCH-029 spec gate (report 2)

**Verdict: NEEDS_SPEC** (three small gaps, none needs the owner).

Setup: fetched origin, read origin/main `service.ts`, `rules.ts`, `types.ts` and the test file list. SCH-025, SCH-026 and SCH-027 are not integrated, so I read SCH-027's ticket for its end-state names. `ticket-lint.py` printed no errors or warnings.

## Gaps

1. **Docs (item 11), mechanical.** Scope names only the `types.ts` comments. Two more statements become untrue:
   - `src/lib/game/rules.ts` `ViewInput.reveal`, "Non-null iff doc.phase is "revealed" or "ended"". With this ticket a discarded `ended` doc has a null reveal, and a reveal given for it is an input error.
   - `src/lib/game/types.ts:82`, "Body of every state, answer, and advance success". The skip and end routes also return the host's `RoomView`. SCH-027 edits this line to add review, so Scope should say skip and end are added too.
   An implementer would leave both stale because Scope lists the other comments by name.
   **Fix:** add both sites to the Docs bullet, each stating the discarded case or the two new operations.

2. **Testable criteria (item 2), mechanical. Criterion on `endGameEarly` from `revealed`.** The sentence "The test pins the values the code returns once its inputs are set" has no source. It means the expected drinks come from whatever the code outputs. **Fix:** the rule is that each `players[i].drinks` equals the prior locked drinks plus the per-player `roundDrinks` of the reviewed reveal. The test sets up a rejected entry and a merged cluster so that this differs from the raw reveal's sum. The test computes the expected values from those inputs.

3. **Untested hotspot (item 16), high risk, unmarked.** Close-then-swap is a one-way action that a lost swap does not undo.
   - The failure: `closeRound` runs, then every swap in `SWAP_ATTEMPTS` is lost. For example, a concurrent remove-player write keeps the room `answering` but bumps `version`. `skipPrompt` throws `stale_state` while the round is closed and still `answering`. Players get `round_closed`, and nobody can answer until the deadline plus grace.
   - The Concurrency criterion covers "always loses throws `stale_state`", but it does not say what state the room is left in or that the host can recover.
   - **Fix:** add a criterion for both operations from `answering`. After all swaps are lost, the doc and `version` are unchanged, and the round is closed (an answer gets `round_closed`). A retried call with a store that now swaps succeeds, because `closeRound` is idempotent and the guard still holds. The test fails if the retry is refused or if the doc was partly written.

## Notes (non-blocking)

- `skipPrompt` should not read the next prompt on the last prompt. Scope says to read it "like `advancedDoc` does", and for index = `promptCount - 1` that read would be a missing prompt, which is `internal`. State that the prompt is read only when `round.index` is not the last. The "skip on the last prompt" criterion would catch it.
- Checks that passed:
  - Item 1: the named files and functions exist, or the ticket says they are new.
  - Item 5: the `SkipRequestSchema` and `EndRequestSchema` shapes and the route names match design/M2.md.
  - Items 3 and 8: no open questions, and the Decisions agree.
  - Item 6: the LOC estimate (250) is under the limit.
  - Item 7: the diagrams are present.
  - Item 9: On merge is one `;`-compatible item.
  - Item 10: Risk `high` is right, because the ticket changes the swap-guarded transition path.
  - Item 12: zod is used.
  - Item 13: the criteria tie to the existing tests I checked. `rules.test.ts:129` (the `startRound` row), `rules.test.ts:346` and the `api.test.ts` route tables exist as the ticket describes.
  - Item 14: no overlap with SCH-026, SCH-027 or SCH-032.
  - Item 15: the unverified assumptions are listed.
  - Item 17: the ticket adds no rule exceptions.
- Test dependencies: `api.test.ts` has per-route invalid-body tables near lines 185 and 217, in addition to the `validBodies` table. The Scope rule ("where a table iterates every host or authenticated route") covers them. The client `src/lib/client/api.test.ts` has a per-function table that the criteria already cover.
