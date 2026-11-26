# Suite report: batch SCH-027 (suite-SCH-027 scratch)

Verdict: PASS

- Branch: sch-027-review-and-drinks (task SCH-027), base main
- Tested SHA: 7c05760ff9bf8a0de6192023b52efd770a4e233b
- Scratch checkout: suite-SCH-027, created with checkout.sh scratch at the SHA above (top branch listed)
- Command: `npm test` (commands.unit, from REPO.md), run through run.sh. Full suite, not a subset.
- Log: /tmp/claude-1000/suite-SCH-027/suite-SCH-027.unit.log
- Summary line: Test Files 34 passed (34); Tests 993 passed, 58 skipped (1051); exit 0. Duration 18.91s.
- Dependencies: `npm ci` through run.sh (added 436 packages, 0 vulnerabilities).
- Tree after the run: `git status --porcelain` empty. No codegen configured (commands.codegen empty), so no generated-file step.
- commands.acceptanceSetup is empty; not needed.
- Build and lint were not run: commands.unit is set, so the fallback does not apply. The REPO.md lint command (`npm run lint && npm run typecheck`) is a separate CI step and was not part of this suite.

Environment:
- Runtime: node v24.22.2, npm 11.19.1, on the default PATH.
- Declared runtime: none. package.json has no `engines` field; there is no .nvmrc, .node-version, .python-version, .tool-versions, or go.mod. REPO.md says node v24 is on the default PATH. No mismatch.
- shellSetup is empty, so run.sh loaded nothing extra.

Observations (not failures):
- 58 tests were skipped (of 1051). The suite passes with them skipped. Whether these skips are intended was not checked.

Cleanup: scratch removal is the last step; see the handback for its result.
