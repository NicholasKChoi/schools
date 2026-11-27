# SCH-035 review 6 (delta, text-only rework of my bounce)

- Branch `sch-035-end-summary-column-gutter`, tip `0df7252f72b4ae0f1ffe1a90acf4a82e5de0e612`, bounced tip `76765d7`, base `origin/main` (f332635).
- Mode: I bounced the previous tip, so this check covers only two things. First, whether each Required fix landed verbatim. Second, whether the change touches anything else.
- Verdict: **APPROVE**

## Blocking findings

None.

## Required fixes (ticket "Rework 1")

| Fix | Landed | Evidence |
|---|---|---|
| (test) Run the `{p.name}` to `{p.name.slice(0, 19)}` mutation at `summary-view.tsx:19` and record both "renders %s in full" rows failing on `getByText` | yes | `reports/SCH-035-implementer-5.md` Mutation checks: 2 failed, 11 passed. Both rows failed with `Unable to find an element with the text: ...`, which is the `getByText` assertion. The mutation was reverted, and `git diff --exit-code` was clean afterwards. The tree-record hashes match before and after. |
| (test) Record a Bug regression check at base in a `regress-SCH-035` scratch | yes | The implementer-5 table shows 5 failed and 8 passed. Each failure is on its intended assertion: the gutter reads NaN against the 16 minimum, both name rows show `'auto'` against `'0px'`, and the "you" and "100 drinks" rows show `'normal'` against `'nowrap'`. This matches my own base run in review-4. |
| (test) Re-measure on the running app at `/r/<id>` with 30 players (12 with 20-character names) at 375x667 and 390x844, using the full-page height, and restate the decision | yes | The implementer ran `npm run dev` on the in-memory store, set up the room over the HTTP API, and loaded `/r/<roomId>` as a stored session. Figures: 84px of header chrome, which matches my estimate. At 390x844 the list ends at 780, inside 844. At 375x667 the list ends at 828, 161px past 667. Column gap is 24px, with no overlaps and no horizontal scroll. The 375x667 overflow is reported with the decision to keep wrapping and not change the font size. The ticket allows this when it is reported. The figure is larger than my ~113px estimate because the implementer used a wider "12 drinks" label on every row. |
| (text) Rename the test at `summary-view.test.tsx:52` to `it("separates the two columns by at least 16px", () => {` | yes, verbatim | `git diff 76765d7..0df7252` is exactly this one-line title change. The kept fact (the 16px minimum) is still there. The dropped fact ("not the base's 4px") is gone. |

## Scope of the change

- `git diff 76765d7..0df7252` touches 1 file with 1 line changed: the test title only.
- `src/components/room/summary-view.tsx` is byte-identical to the bounced tip (`git diff --quiet 76765d7 HEAD -- <file>`), so the component did not change.
- Test files across the whole branch (`git diff f332635...HEAD`): only `summary-view.test.tsx`. Its assertions are unchanged since review-4, which checked them all against the Bar. No test was deleted or weakened.

## Acceptance criteria

| Criterion | Verdict | Evidence |
|---|---|---|
| 1. Gutter wider than 4px, checked by a unit test that fails at base | pass | Unchanged since review-4. The base failure (NaN) is now recorded. |
| 2. 20-character names render in full and may shrink and break, and the test fails at base | pass | Unchanged since review-4. The "in full" break is now recorded (2 rows on `getByText`), and the base failure is recorded. |
| 3. The label and "you" never wrap or shrink | pass | Unchanged since review-4. |
| 4. Existing tests pass unchanged | pass | No pre-existing test was edited. The implementer reports 1205 passed and 0 failed. |
| 5. Real-browser check on the preview at 375x667 and 390x844 with 30 players | pass | See the re-measure row above. The 375x667 overflow (161px full-page) is reported, as the ticket allows. |
| 6. No INVARIANTS.md regressions | pass | Layout and a test title only, as in review-4. |

## Invariants touched

Unchanged since review-4. All of them hold: no answer before the reveal, one matching function, prompts hidden until played. The room password invariant is n/a.

## Bot reconciliation

REPO.md has no `reviewBot` block, so this section was skipped.

## Non-blocking notes

- At 375x667 the worst case scrolls 161px past the viewport. This is reported and allowed, and the owner may want to know before merge.
- Implementer out-of-scope note: the Next dev server does not hydrate pages loaded as `127.0.0.1`, so a browser check on `commands.preview` must use `localhost`. Worth recording for future UI inspections.

## Coverage

Delta check only:
- the diff from 76765d7 to 0df7252;
- confirmation that the component is unchanged;
- the branch-wide test-file diff;
- `reports/SCH-035-implementer-5.md` against the four Required fixes.

I ran no lint, tests, or UI inspection. The delta is a single string-literal change in a test title, and the implementer reports lint and typecheck clean. I used no scratch checkout: every check was read-only git in the task checkout, which I left unmodified.
