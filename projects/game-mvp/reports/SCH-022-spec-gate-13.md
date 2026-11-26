# SCH-022 spec gate (report 13)

**Verdict: READY**

Re-spec 5 check (header moved to Milestone M2, Source names M2.1). Read at `origin/main` (ccac500, SCH-021 integrated). `ticket-lint.py` printed no errors or warnings.

## Checked, no gap

- Grounded scope: `normalizeAnswer`, `computeReveal`, `displayText`, `groupRuns`/`sameRun` and `RevealEntry` exist at `origin/main` as the ticket describes. The no-answer entries are `schooled: true` with `group: null`, and the entry order matches. `readableAnswer` and `heading` are new, as stated.
- Contracts: M2 design lists `readableAnswer` (normalize.ts), `RevealEntry.heading?` and the heading fallback to the run's first `answer` for stored reveals. These match the ticket. M2.2 later builds on this heading rule and does not replace it, so there is no throwaway work. SCH-023 depends on SCH-022.
- Dependency SCH-021 is integrated. Open questions: none. PROJECT.md has no open question that decides this behavior.
- Criteria are rules or properties. None pins a count, line number or closed list. The test-impact search finds the same sites Scope names: `match.test.ts`, `reveal-view.test.tsx` and `room-screen.test.tsx`. `round-view.test.tsx`, service and store tests do not depend on the change. The existing-test rule covers them.
- Risk `standard` is right: `criticalPaths` is empty and matching output is unchanged. On merge `none` is right. There is no trust-boundary input and no new rule exception.
- Docs: README.md and AGENTS.md do not mention the reveal layout. The code-repo comment on `RevealEntry` is in Scope. The M1 design-doc updates are assigned to the manager.

## Notes

- Fixtures need both shapes: one carrying `heading` for the primary path, and one lacking it for the stored-reveal fallback.
- The branch (52ae3fe) stands. The Re-spec 4 rework items (leak test setup, `heading` doc comment fallback, per-assertion mutation record) are still to do.
