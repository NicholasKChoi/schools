# SCH-023 spec gate (report 9, after Re-spec 4)

Verdict: READY

`ticket-lint.py --graph --spec origin/main` printed no errors or warnings. The graph row already says M2.

## Checks

- Grounded scope: `match.ts` (`RevealInput`, `computeReveal`), `service.ts` `storeReveal` (has `roomId`, single production caller), `types.ts` `RevealEntry`, `reveal-view.tsx` (`groupRuns`, section markup), `server-only-boundary.test.ts` (`MATCHING_MODULES` is a two-item list), and the `eslint.config.mjs` shared-file list all exist as described. SCH-022's tip (`52ae3fe`) adds an optional `heading` beside where `phrase` goes, with no conflict. The ticket does not depend on its placement.
- Tests that depend on the change, searched: `match.test.ts` ("returns the round index and only RevealEntry fields" pins whole entries with `toEqual`; the `rows` helper), `service.test.ts` (`expectedReveal` calls `computeReveal`; the `toMatchObject` and stored-view fixtures are unaffected), `server-only-boundary.test.ts`, `reveal-view.test.tsx`, `room-screen.test.tsx` (hand-built reveal fixtures, optional field). All are named in Scope or covered by its rule. Store and rules fixtures are stored data, so the optional field leaves them alone.
- Contracts: the export names match `design/M2.md` (`phraseSeed`, `pickPhrase`, `SCHOOLED_PHRASES`, `REJECTED_PHRASES`). The design allows one list for answered groups and the no-answer run. The design's M2.1 and M2.2 phrase rules agree with the ticket.
- Invariants: the four listed are the ones whose `Paths:` apply. No criterion contradicts them.
- Risk standard is correct (`criticalPaths` empty, no strong-model trigger). Size is about 60 LOC. On merge `none`, no exceptions clauses, no input validation, no external services, no overlap with later tickets (SCH-025 builds on this one and removes nothing).
- Docs: the README, AGENTS.md and eslint config say nothing stale. There is no `docs/` directory. The M1 design doc update is assigned to the manager.
- Criteria hold no stale counts and no search-over-code criteria.

## Gaps

none

## Notes

- The leak test in `match.test.ts` searches the reveal JSON for `a:0`, `n:kilimanjaro`, `mounteverest`, `Lhotse` and `K2`. The ticket's list rule names only three of them. A phrase containing the other two is implausible, so this is not blocking. Optionally widen the rule to "avoids every string that leak test searches for".
- The "(respec N)" tags in the criteria are cosmetic.
- SCH-022 is `needs_spec`. If its heading contract changes, only the Scope paragraph restating its end state needs updating; no criterion depends on the heading field.
