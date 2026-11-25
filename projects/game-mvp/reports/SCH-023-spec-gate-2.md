# SCH-023 spec gate (report 2)

Verdict: NEEDS_SPEC

Judged against origin/main plus the end states of SCH-021 and SCH-022 as written in their tickets (neither is merged). ticket-lint printed no errors or warnings. `code-repo.sh` printed `/home/choin/git/schools`. Spot-checked `match.ts`, `service.ts` (`storeReveal`), `types.ts`, `reveal-view.tsx`, `match.test.ts`, `service.test.ts` (`expectedReveal`), `server-only-boundary.test.ts` and `eslint.config.mjs`. The names the ticket quotes exist. The caller sites it lists are right: `storeReveal` is the only production caller of `computeReveal`, and `service.test.ts` `expectedReveal` is a second caller that needs the room id.

## Gaps

1. Contracts / Grounded scope - the placement of the phrase in the reveal contract is undefined for the no-answer run - why an implementer would guess: Scope says to put the phrase "next to SCH-022's heading ... same placement rule as the heading". SCH-022 computes a heading only "for every answered group of 2+". The no-answer run's heading is the client-side text "No answer" and is not in the contract. SCH-022 also leaves the heading's placement to the implementer ("`RevealEntry` or `RoundReveal`"). So the no-answer run has no group number and no existing heading field to sit beside. `RevealView` has no stated way to find "the section's phrase". The tests in criteria 3, 6, 7 and 8 all depend on this shape, so each implementer would pick differently. Proposed fix: state the shape. For example, an optional `phrase` on `RevealEntry`, with the same value on every member of a schooled group (including each no-answer entry) and absent on an unschooled entry. Or an optional list on `RoundReveal` where the no-answer run is addressed explicitly. Also state what "one value per group, not per player" means under the chosen shape. If the phrase is on the entry, the same value repeats per member and the criterion must say "the same value for every member" instead. Unmarked (shape decision).

2. Testable criteria - the last clause of the leak criterion, "the phrase list holds no accepted answer text", cannot be tested. Accepted answers are host-defined per room, so no fixed list can be checked against them. Scope's "none containing an answer or a player name" has the same problem. An implementer cannot satisfy it or prove it. Proposed fix: drop the clause. Keep the testable part, which is that the serialized reveal for a prompt with unmatched accepted answers contains none of their text and no group key. (Optionally add: no phrase equals an accepted answer in the test fixtures.) `mechanical` (wording): reword the criterion to the serialized-payload test and delete the list clause and the matching Scope wording.

3. Invariants / Tests - "The client never picks, hashes, or randomizes a phrase" and "the one place that decides the phrase" have no test. The new module's server-only status is unspecified. `match.ts` is `import "server-only"` and is listed in `MATCHING_MODULES` in `src/lib/game/server-only-boundary.test.ts`. A new phrase module under `src/lib/game/` that does not import `server-only` could be imported by `reveal-view.tsx` without anything failing. The eslint shared-file list does not cover it either. Proposed fix: add to Scope that the phrase module starts with `import "server-only"` and is added to `MATCHING_MODULES` in `server-only-boundary.test.ts`. Add a criterion that this boundary test fails when the marker is dropped. `mechanical` (adds a site to Scope and a criterion for a case Scope already states).

4. Testable criteria - the seed criterion does not say how the seed is built. A seed made by plain concatenation gives `("r1", 2, 3)` and `("r12", 3)` style collisions and would pass the "includes all three" test. Proposed fix: state the property "distinct (room id, round index, group) triples do not produce the same seed string", or require an unambiguous separator, with a test over triples that would collide under bare concatenation. This is not blocking on its own, so it can be folded into the fix for gap 1.

## Checked and fine

- The Depends-on chain is stated (SCH-022, which depends on SCH-021). Size is about 60 lines.
- Risk `standard` is acceptable. The phrase field is optional and additive. `RevealInput` gaining a required room id is an internal signature and not a public contract change.
- Invariants are listed. The criteria do not contradict them.
- Open questions: none. The change adds no Decisions-rule, command or design doc, so `On merge: none` is correct. Unverified assumptions: none is correct, since the pick is pure and no external service is involved.
- Docs: `README.md` and `AGENTS.md` have no mention of the reveal layout (grepped). The design doc is in the state dir and the ticket assigns it to the manager.
- Test impact search: `match.test.ts` (8 table rows, the order test, the `toEqual` leak test), `service.test.ts` `expectedReveal`, and the `reveal-view`/`room-screen` fixtures are all covered by Scope's "tests that pin the old output" rule. The store and rules fixtures are stored data and the field is optional. The boundary test is the one site not mentioned (gap 3).
- Item 14: no overlap. The ticket extends SCH-022's output and does not rewrite it.
- Item 17: no exception clauses.

## Notes

- Criteria 2 and 5 ("more than one distinct phrase over a sample", "two rooms that differ only by room id") depend on the sampled inputs landing on different phrases. The implementer should choose a sample large enough, or ids that are known to differ, and first assert that the pick differs. The ticket could say so.
- Criterion 6 reads the room view twice. After the reveal is stored, `getRoomView` returns the stored reveal and does not recompute it, so the test holds. The criterion that really protects the property is the stored-once behavior, not the hash.
