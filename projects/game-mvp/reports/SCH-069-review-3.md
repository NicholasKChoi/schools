# SCH-069 review (3)

Tip reviewed: 7738bbfc03a9a50cbac2286a995422d9b614326e, base origin/main. Full review (no earlier approved tip).

## Blocking findings
None.

## Acceptance criteria
1. Name equals visible text idle and submitting, unit test fails on a restored aria-label: pass. `join-form.test.tsx:105-117` queries by role and name "Dive in" and "Diving in…". The record shows the base behavior (`aria-label="Join"`) failing at line 110 and a fixed "Dive in" label failing at line 113.
2. No button in the form has a name differing from its text, idle and with a field error: pass. `join-form.test.tsx:119-132` checks both states. It asserts the error state holds (line 131) after the idle state has no error (line 128).
3. Every join click uses the visible text: pass. A search of `src` and `e2e` finds no remaining `name: "Join"` query. `exact: true` is kept where it was, and "Dive in" is not a substring of "Diving in…". The focus tests are untouched. The e2e specs were not run by me (not allowed). The implementer ran `voice-pass.spec.ts`, 10 passed.
4. Lint, build, and unit tests: pass per the implementer's record. I reran `npm run lint && npm run typecheck` in the task checkout, and both are clean. I did not rerun build or unit tests, and I ran no e2e tests, because acceptance-test owns them.
5. Invariants: all hold. The diff removes one attribute and edits test queries. No answer, prompt, or password path is touched.

## Mutation record
`mutation-items.sh` over origin/main prints `at 7738bbfc... 78d659d8d90a5d7c`, equal to the newest implementer report's hash. Every printed item has a row, and each row's failing line is the item's own. The rows for lines 124, 128, and 131 were shifted after a dead assertion was deleted, and the text is unchanged. The Bug record holds: the break re-adding the base `aria-label` fails at `join-form.test.tsx:110`.

## Pre-existing test edits
Every edited pre-existing test is a query change allowed by ticket scope rule 2. The two renamed tests (`join-form.test.tsx:105`, `voice-pass.spec.ts:51`) now assert the name follows the visible text, as scope item 2 directs. `look-copy.spec.ts:34` keeps its `toHaveText("Dive in")`.

## Bot reconciliation
REPO.md has no `reviewBot` block, so this section does not apply.

## Non-blocking notes
- `join-form.test.tsx:123` uses `b.textContent ?? ""`. This is harmless, since no button has null text.
- UI inspection was skipped. The diff removes a non-visual attribute and changes no markup, styles, or layout.

## Coverage
Reviewed all 12 changed files and the sibling query style in the specs. REPO.md's Review checklist and `reviewBot` were not separately walked, since the diff is a one-attribute removal plus test queries.

## Verdict
verdict: APPROVE
tip: 7738bbfc03a9a50cbac2286a995422d9b614326e
