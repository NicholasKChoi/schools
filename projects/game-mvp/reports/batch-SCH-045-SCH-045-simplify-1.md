# Simplify pass: sch-045-draft-button-per-card (tip 01b2efe)

Ran /simplify with its four review angles (reuse, simplification, efficiency, altitude) over `git diff 6eb2456...HEAD`. No file changed and no commit was made. Nothing was pushed.

simplify-proof: sch-045-draft-button-per-card no-change /simplify ran its four review agents on the branch diff and changed nothing, because every finding was either e2e-only and unverifiable here, a behavior-changing redesign, or low value.

## Findings skipped
- e2e/draft-card-button.spec.ts duplicates about 35 lines of helpers from e2e/draft-answers-form.spec.ts (stub shapes, `holdDrafts`, `fillPrompts`, card selectors). The two copies differ in signatures: `success` and the top-button name. Extracting a shared module would touch both specs, and e2e tests may not be run in this pass. Worth a follow-up chore.
- The fixed `waitForTimeout(300)` in the removed-in-flight e2e test, and a redundant `goto` in the first test. Swapping them for state-based waits can't be checked without running e2e.
- `pending: "queue" | "card"` and the card button skipping the queue (altitude). This is deliberate: the button must start at once when the queue is full. The test names pin it.
- Merging `draft: "failed"` and `redraftFailed` into one status. It would touch many test fixtures for about 10 lines saved.
- Exporting the rate-limit and redraft message constants for the tests. Low value.
- Overlap between a few of the new e2e tests and the existing ones in draft-answers-form.spec.ts. Merging them needs e2e runs.

Unit tests were not rerun, since nothing changed.
