# SCH-027 spec gate (run 2)

**Verdict: NEEDS_SPEC** (three gaps, all `mechanical`, no owner gaps)

ticket-lint: no errors, no warnings (run with --graph and --spec against origin/main).

## Gaps

1. **Testable criteria (item 2), mechanical.** The drinks-across-three-rounds criterion ends "The test pins the values the code returns once its inputs are set." That asks the implementer to snapshot the code's output, and a snapshot of `roundDrinks` cannot catch a wrong `roundDrinks`. Fix: state the rule instead. The expected per-round and summed drinks are computed by hand from the test's inputs, with one drink per schooled entry (no-answer and rejected included, per design Drinks), not read back from `roundDrinks` or from the code under test. Drop the quoted sentence.

2. **Testable criteria / hotspots (items 2 and 16), mechanical.** Scope states that a missing raw reveal is `internal` in `reviewRound` and in `advancedDoc` from `revealed`. The advance case is a new failure path: the base advance from `revealed` never read the reveal. No criterion covers either case. Without one, an implementer could lock zero drinks, or fall back to an empty reveal, and no test fails. Fix: add a criterion. In `revealed` with no stored reveal for the round, `advanceRoom` (next round and last round) and `reviewRound` throw `internal`, and nothing is written (stored doc, `version` and `drinks` unchanged).

3. **Docs / On merge (items 9 and 11), mechanical.** On merge names only CONTEXT.md "Key surfaces". Two other statements in CONTEXT.md also go stale and are not listed:
   - "Component model", HTTP API bullet: it lists `src/app/api/rooms/[roomId]/{join,state,answer,advance}/route.ts`, which omits `review`.
   - "Component model", Game service bullet: it lists `createRoom, joinRoom, getRoomView, submitAnswer, advanceRoom`, which omits `reviewRound`.

   Key surfaces also lists the HTTP endpoints; the On merge item already covers that one. Fix: extend the On merge item so it also updates these two Component model bullets, still as `; `-separated items.

## Checks that passed

- **Grounding:** `service.ts` (`buildView`, `revealInput`, `advancedDoc`, `advanceRoom`, `finalizeRound`, `SWAP_ATTEMPTS`), `rules.ts` (`startRound`, `endGame`, `buildRoomView`), `room-view-fixture.ts` (`makePlayers`, `makeRoomView`), `api.test.ts` and the advance route all exist at origin/main. SCH-025 and SCH-026 are the stated sources of the other names. Their tickets agree with this one: SCH-025 explicitly leaves `RoomDoc.review`, `RoomDoc.drinks`, `PlayerView.drinks`, `lockDrinks` and the `buildView` change to this ticket. SCH-026 leaves `lockDrinks` skipping removed players to this ticket.
- **Existing-test dependency search:** the Scope rule (drinks on every `PlayerView` or `players` pin, `review: null` on `startRound` results, `review` rows in `api.test.ts`) covers what I found:
  - `rules.test.ts`: the `view.players` `toEqual` near line 326.
  - `service.test.ts`: the lobby view `toEqual`.
  - `use-room-state.test.tsx`, `round-view.test.tsx` and the component tests through `makePlayers`.
  - `api.test.ts`: the `Route` type, the route map, the `bodies` and `rows` tables.

  No service test advances from `revealed` without a stored reveal, so the new `getReveal` read in advance breaks none. `revealPhaseRoom(.., false)` is view-only. The reveal `toEqual` tests still hold because a null review returns the raw reveal.
- **Open questions:** none. The M2 design says "Nothing is left open", and the PROJECT.md open question about drink scoring is answered by the design (1 drink per schooling, owner 2026-11-25).
- **Risk and hotspots (item 16):** risk `high` is right (state-machine transition, concurrency and order of operations, guarded invariants). Each hotspot has a test criterion that fails when the logic breaks:
  - lock-before-clear order (the `startRound` review reset);
  - lock computed from the attempt's fresh doc (the retry and race criterion);
  - the lock at most once per round;
  - last-round `review` kept;
  - no-op review does not swap;
  - the guard re-checked between attempts;
  - removed players skipped.

  The only uncovered hotspot is the missing-reveal case in gap 2.
- **Contracts and decisions:** names and signatures match design/M2.md (Types, Reviewed reveal, Drinks, HTTP API, Behavior rules, Caller tables).
- **No throwaway work:** SCH-029 builds on `advancedDoc`, `lockDrinks` and `reviewRound` and removes none of them.
- **Other items:** input validation (item 12), exceptions (item 17) and unverified assumptions (item 15) raise no gap. The ticket adds no exception clause against a rule stated elsewhere, and the Unverified assumptions field covers the swap and `getReveal` behavior the tests fake. Size is 250 LOC and within bounds. The diagram triggers are met.

## Notes (non-blocking)

- The `RevealEntry.schooled` doc comment ("True iff the answer is null, or another entry has the same group") becomes untrue once SCH-025 adds rejected and merged entries. It belongs to SCH-025's Scope, not this ticket. Confirm SCH-025 rewrites it.
- "A new `RoomView` never carries the raw reveal" (the criterion before the last two) is loosely worded. It reads better as "every `RoomView` in `revealed` or `ended` has `reveal` equal to the applied review (not the stored raw one) when a review exists".
- SCH-026 and SCH-027 both edit `buildRoomView`, `advancedDoc` and `startRound`'s callers. The dependency order covers this; the implementer should rebase on SCH-026's tip.
