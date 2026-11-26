# SCH-023 spec gate (report 5, after Re-spec 2)

Verdict: NEEDS_SPEC (two mechanical gaps)

Judged against origin/main plus the end states of SCH-021 and SCH-022 as written in their tickets (neither is merged). `ticket-lint.py` printed no errors or warnings. `code-repo.sh` printed `/home/choin/git/schools`. Read at origin/main: `match.ts`, `match.test.ts`, `service.ts` (`storeReveal`, line 267), `service.test.ts` (`expectedReveal`, line 628), `types.ts`, `reveal-view.tsx` (`groupRuns`), `server-only-boundary.test.ts`, `eslint.config.mjs`, `api.test.ts`. Every file, function, test name and helper the ticket quotes exists as described.

## Gaps

1. Testable criteria (criterion 2, the seed) - `mechanical` - The criterion asserts on "a distinct seed for each triple" and fails "if the seed is built by plain concatenation". A test can see a seed only if the module exposes the seed builder. Comparing picked phrases cannot show a collision: two distinct seeds can map to the same phrase modulo the list length, and a colliding seed gives the same phrase by construction. Scope only says the module has a list and "a pure function that picks ... from a seed built from" the triple, so an implementer could keep the seed private and make the criterion untestable. Fix: add to Scope that the module exports the seed builder (a function of room id, round index, and a group number or the no-answer marker) beside the pick, so the criterion tests the builder's output directly.

2. Testable criteria / Scope consistency (criterion 12, added in Re-spec 2) - `mechanical` - It says "a schooled group whose heading differs from every list entry fails if any phrase contains the heading". Scope says this ticket "does not read or depend on where SCH-022 places the heading field", but the test needs to read the heading, so it is coupled to the SCH-022 contract. Fix: reword the criterion in terms of the group's answers. The fixture's answers differ from every list entry, in raw and readable (normalized-spacing) form, and the test fails if any phrase contains an answer's raw or readable text. The "never built from the heading" property then holds with no reference to the heading field. Also say the fixture answers are not substrings of any list entry, so the check can fail only for a derived phrase.

## Checked and fine

- Grounded scope: all named sites exist. `storeReveal` is the only production caller of `computeReveal`. `expectedReveal` is the one test caller outside `match.test.ts` that needs the room id. `MATCHING_MODULES` exists and the boundary test's two checks (marker, no client importer) cover a new member. The eslint shared-file list is correctly left alone.
- Test impact search: Scope names `match.test.ts`, including the `toEqual` leak test at line 166 and the `rows` helper, `service.test.ts`, the boundary test, and the reveal-view and room-screen tests. The service tests at lines 814, 981, 1000 and 1195 compare stored output with `expectedReveal`, so they follow once it passes the room id. `api.test.ts` and the store and rules fixtures need no change (optional field). No unnamed test depends on the change.
- Open questions: none, and Q23/Q24 no longer appear as undecided points. Decisions: the body agrees with SCH-022's end state (readable heading, no host text).
- Invariants listed and not contradicted. On merge `none` is correct. Unverified assumptions `none` is correct (pure function, no external service). Risk `standard` fits: additive optional field, and the `RevealInput` change is internal. `criticalPaths` is empty.
- Docs: README, AGENTS.md and the repo have no reveal-layout text. The `RevealEntry` comment is added in the ticket, the boundary test names are covered, and the design doc is assigned to the manager.
- Item 14: no throwaway work; the view change adds one line to SCH-022's section markup. Item 17: no exception clauses. Item 16: not applicable (standard). Item 12: no new trust-boundary input.
- Criteria 3 and 7 ("more than one distinct phrase", "differ only by room id") already require the sample to be large enough and the differing-phrase precondition to be asserted first.

## Notes

- The ticket says the no-answer run's heading is the client text "No answer". SCH-022 says only "client text saying the players gave no answer". The phrase does not depend on it, but the wording should agree when SCH-022 is respecced.
- Criterion 13's leak test and `match.test.ts`'s existing leak list (`K2`, `Lhotse`, `a:0`) pass only if no list phrase contains such text. The list author should avoid those substrings.
