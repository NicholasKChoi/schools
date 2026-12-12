# Tech-lead report: batch SCH-079-SCH-079

Decision: no blockers, no untested hotspots. Draft PR opened.

## PR

- https://github.com/NicholasKChoi/schools/pull/76, base `main`, new, head 563928b23948c2d70dde7cc7673325e8a11e4e40 (branch `sch-079-short-answer-typo-suggestion`).

Merge risk (verbatim from body):

**low** - a revert fully undoes it, no API, schema, CLI, or config changes, there are no `criticalPaths` entries, and tests pin the changed pairs at both boundaries.

Review focus (verbatim):

No hotspots: the change is one allowance input in `isClose`, and the table tests in `fuzzy.test.ts`, `suggest.test.ts`, and `match.test.ts` pin each boundary (typed 4 keyed 3, typed 8 keyed 7, typed 3 against typed 4, article and punctuation not counted).

## Reviewed

`origin/main...563928b`, 9 files, +193/-38 (non-test source and README +56/-26): `src/lib/game/{fuzzy,normalize,suggest,match}.ts`, their tests, `README.md`, `e2e/short-answer-typo-api.spec.ts`.

- Invariants: matching stays one server-side function (`isClose` shared by `suggestEntry` and `closePairs`); `normalizeAnswer` output unchanged, so grouping and listed matching are unchanged; suggestion still returns one entry name; no read or auth path changed.
- Irreversibility, security, concurrency, contract: none. `maxEdits`/`isClose` signature changed, but both are internal and every call site is updated in the diff.
- The pinned boundary tests assert results (true/false and suggested names), not just execution.

## Notes (non-blocking)

- The M3 design doc Fuzzy section ("All three functions take `normalizeAnswer` keys", allowance by `min(a.length, b.length)`) is now out of date; the ticket leaves it for the designer. CONTEXT.md `fuzzy.ts` line is updated under On merge.

## Verdict

verdict: OPENED
pr: SCH-079 76 563928b23948c2d70dde7cc7673325e8a11e4e40 new
