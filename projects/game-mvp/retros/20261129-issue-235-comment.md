# Comment draft for NicholasKChoi/code-factory#235 (engine, standard; evidence for an open issue, not a new issue)

The pattern continued in game-mvp's M4 window (2026-11-28 to 2026-11-29), and #235 has not landed. Four more criteria named a case no test could fail, or one the product cannot reach. spec-gate or review caught each one before merge, at one re-spec cycle each:

- SCH-051 Re-spec 1 (`reports/SCH-051-spec-gate-2.md`): the pack secrecy and the client safety of `types.ts`/`schemas.ts` were proven "by a typecheck and build that cannot fail for them". They were replaced by two `server-only-boundary.test.ts` checks.
- SCH-055 Re-spec 1 (`SCH-055-spec-gate-2.md`): the late-draft criterion asked for a form test of a case the UI cannot reach (pack buttons and Confirm are disabled while a draft is pending), and the Enter criterion claimed a jsdom form submit that never happens.
- SCH-055 Re-spec 2 (`SCH-055-review-6.md`, NEEDS_SPEC): "the retried-Enter 403 status assertion in the new spec could not fail on its own line".
- SCH-051 Re-spec 2 (`SCH-051-spec-gate-4.md`): the pack-import source-tree assertion would have flagged its own test file. A criterion that the writer had not run against the base tree.

The proposed Write bullet ("read the base code path its setup reaches ...") would have stopped the two SCH-055 cases, since the disabled state and jsdom's submit behavior are both one read away. For SCH-051 Re-spec 1 it needs the clause "a typecheck or build is not a test of a runtime rule".
