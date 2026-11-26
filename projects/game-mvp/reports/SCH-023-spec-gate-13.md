# SCH-023 spec gate (report 13, after Re-spec 5)

Verdict: READY

`ticket-lint.py --graph --spec origin/main` printed no errors or warnings. Graph row is M2, depends on SCH-022 (integrated).

## Checks

- Grounded scope: at origin/main, `RevealInput` and `computeReveal` in `match.ts`, `storeReveal` in `service.ts` (calls `computeReveal` at line 281), `RevealEntry.heading` in `types.ts`, `groupRuns` in `reveal-view.tsx`, and `MATCHING_MODULES` (two entries) in `server-only-boundary.test.ts` all exist as described. The new phrase module is stated as new; no `phrase` code exists on main yet.
- Tests that depend on the change: named in Scope (`match.test.ts`, `service.test.ts`, `server-only-boundary.test.ts`, `reveal-view.test.tsx`, `room-screen.test.tsx`) with a rule for existing tests; store and rules fixtures are stored data and covered by the optional field. The leak test in `match.test.ts` (line 183) searches `a:0`, `n:kilimanjaro`, `mounteverest`, `Lhotse`, `K2`.
- Type is now Feature, which routes it through acceptance-test; the ticket changes a pinned `toEqual` and adds owner-visible UI, so this is correct.
- Criteria are testable, hold no stale counts, and none searches code. Open questions: none. Decisions, contracts (`phraseSeed`, `pickPhrase`, `SCHOOLED_PHRASES`, `REJECTED_PHRASES` per design/M2.md), invariants, size (~60 LOC), On merge `none`, standard risk (`criticalPaths` empty), no input validation, no external services, no throwaway overlap with SCH-025/SCH-028 all unchanged from report 9 and still hold.

## Gaps

none

## Notes

- Same as report 9: the list rule names `K2`, `Lhotse`, `a:0` but the leak test also searches `n:kilimanjaro` and `mounteverest`; optionally widen to "every string that leak test searches for".
- The "(respec N)" tags in criteria are cosmetic.
- The branch already exists at 6c84668 and review 11 found it correct; this re-spec changes only Type and the SCH-022 wording, so no rework is expected.
