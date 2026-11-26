# SCH-029 spec gate (report 4)

**Verdict: READY**

Setup: fetched origin and read origin/main `service.ts`, `rules.ts`, `types.ts`, `schemas.ts` and the tests. `ticket-lint.py` printed no errors or warnings. SCH-025, SCH-026 and SCH-027 are not integrated, so the ticket's end-state names come from their tickets and design/M2.md.

The three gaps from report 2 are closed:
- Both stale doc comments (`ViewInput.reveal` in rules.ts, the `RoomView` body comment in types.ts) are named in Scope.
- The end-from-revealed drinks criterion now states a rule (prior locked drinks plus the per-player round drinks of the reviewed reveal, with a rejected entry and a merged cluster in the setup).
- Lost swaps after the close have a recoverability criterion, and the next prompt is not read on the last prompt.

Checks, by item:
- Item 1: the named files and functions exist at origin/main (`startRound`, `endGame`, `buildRoomView`, `roundAnswers`, `revealInput`, `buildView`, `finalizeRound`, `advanceRoom`). New ones are marked new.
- Item 2: no search-over-code criteria. The existing-test rule covers the `api.test.ts` route tables (the `Route` type at line 50, the invalid-body rows near 185 and 217, the host and 503 tables near 261). The client `api.test.ts` has a per-function table covered by the client criterion. Existing rows are unaffected: `rules.test.ts` "no reveal in ended" and the `startRound` row keep their assertions, and no test builds a discarded round.
- Items 3 and 8: Open questions are none. The body matches design/M2.md Behavior rows (skip, end, view of a discarded round).
- Item 4: Invariants field names the four relevant entries, and the criteria agree with them.
- Item 5: the schema shapes and route names match the design's Requests block and HTTP API.
- Item 6: LOC 250, one unit, Depends-on SCH-027 (which covers SCH-025 and SCH-026 transitively).
- Item 7: both diagrams are present.
- Item 9: On merge is one `;`-free single item list, valid.
- Item 10: Risk `high` is right (swap-guarded transition path and its order of operations).
- Item 11: README and AGENTS.md have no skip or end text. The stale doc comments are listed in Scope.
- Item 12: zod is used for the nested end schema.
- Item 13: the quoted comments and errors match the base (`rules.ts:21` ViewInput.reveal, `types.ts:82`, `types.ts:93-95`, "needs its reveal" at `rules.ts:123`, plain `Error` in `endGame`).
- Item 14: no overlap with other open tickets. SCH-032 (UI) consumes this ticket.
- Item 15: the store assumptions are listed.
- Item 16: every hotspot has a failing test:
  - close-before-swap order (call-recording store);
  - stale request must not close a round;
  - re-checked guard on retry;
  - lost swaps after the close leave a recoverable room;
  - finalize race with a stored reveal;
  - drinks locked once on retry, and not for removed players;
  - the discarded view does not read answers or the reveal.
- Item 17: the ticket adds no rule exceptions.

## Notes (non-blocking)

- `room-screen.tsx` renders the `ended` phase from the view's `reveal`, which is null for a discarded round. No UI calls the new routes until SCH-032, and rendering the discarded screen is out of scope here. Keep it in SCH-030 and SCH-032 scope.
