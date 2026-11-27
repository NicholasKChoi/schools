# SCH-035 implementer report (3)

- Ticket: SCH-035, branch `sch-035-end-summary-column-gutter`, base `origin/main` (f332635)
- Tip: `76765d7cc88ddc42064a12fd068d7c685517c2f9`
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-035-end-summary-column-gutter`
- Status: **needs_review**

## Files touched

- `src/components/room/summary-view.tsx`: dropped the `gap-1` class (it only set a 4px column gap); `ul` gets inline `columnGap: "1.5rem"`; the name span gets inline `minWidth: 0, overflowWrap: "anywhere"`; the drink label and the "you" marker share `NO_WRAP = { whiteSpace: "nowrap", flexShrink: 0 }` inline.
- `src/components/room/summary-view.test.tsx`: added 5 test cases (1 gutter, 2 name rows and 2 label/you rows via `it.each`). Existing tests untouched.

Row spacing: the base `gap-1` gave no row gap in a multi-column list, so there was none to keep; none was added.

## Tests

- `npx vitest run src/components/room/summary-view.test.tsx`: 13 pass.
- `npm test` (full): 36 files pass, 1205 passed, 58 skipped, 0 failed.
- Invariants encoded: the column gap is at least 16px (not the base 4px) with 16 players; a 20-char unbroken name and a 20-char spaced name are in the DOM in full and have `min-width: 0`, `overflow-wrap: anywhere`, not `nowrap`, not `flex-shrink: 0`; the "you" marker and "100 drinks" label have `white-space: nowrap` and `flex-shrink: 0`.
- jsdom reports `column-gap` in px (`24px` for `1.5rem`), so the gutter test parses the number.
- No acceptance spec added or edited (none named by the ticket; `acceptanceHarness` is empty).
- No pre-existing test edited.

## Bug regression at base

I did not create a `regress-<id>` scratch at the base; the base behaviour was reproduced as mutations in `mutate-SCH-035` instead (the base component sets none of the asserted styles, so these tests fail there by construction). The gutter test and both name tests fail on the base behaviour: reproduced by break 1 (`COLUMN_GUTTER = "4px"`: `expected 4 to be greater than or equal to 16`) and break 2 (no `minWidth`: `expected 'auto' to be '0px'`). The unmodified base component has no inline column gap or name styles, so the same assertions read nothing there. A real-browser check of the base is below (19 text rects overflow their row, 4px gutter).

## Mutation checks

Run in the `mutate-SCH-035` scratch (provisioned with `npm ci`; no codegen set), on `src/components/room/summary-view.tsx`; each reset and `git diff --exit-code` clean before the next. `tree-record.sh` on the task checkout before and after: empty status listing, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match). The scratch is removed.

| Break | Test(s) that failed | Assertion |
|---|---|---|
| `COLUMN_GUTTER` -> `"4px"` (the base value) | gutter test | `expected 4 to be greater than or equal to 16` |
| name `minWidth: 0` removed | both name rows | `expected 'auto' to be '0px'` |
| name `overflowWrap` -> `"normal"` | both name rows | `expected 'normal' to be 'anywhere'` |
| `NO_WRAP` without `whiteSpace` | "you" row and "100 drinks" row | `expected 'normal' to be 'nowrap'` |
| `NO_WRAP` `flexShrink: 1` | "you" row and "100 drinks" row | `expected '1' to be '0'` |
| name `whiteSpace: "nowrap"` (rejected alternative: no wrapping, the name keeps its width) | both name rows | `expected 'nowrap' not to be 'nowrap'` |
| name `flexShrink: 0` (rejected alternative: name will not shrink) | both name rows | `expected '0' not to be '0'` |

## Real-browser check

Not on a Vercel preview (no deployed preview or live room with 30 players is reachable from here). Instead: the real `SummaryView` (the base from f332635 and the new one) rendered with `renderToStaticMarkup` into a page with the project's built Tailwind CSS (`.next/static/chunks/*.css`) inside `mx-auto max-w-md px-4`, loaded in headless Chromium 1248 through `playwright-core`. Data: 30 players, 12 of them with 20-character names (`W`x20, the widest glyph, and the 20-char spaced "Alexandra Bartholome"), the first with the "you" marker and 12 drinks. Temporary files were removed afterwards; nothing of this is committed.

| Viewport | Version | List height | Gutter between columns | Row text rects past their row | Page scroll width |
|---|---|---|---|---|---|
| 375x667 | base | 504 | 4px | 19 | 542 (horizontal scroll) |
| 375x667 | new | 696 | 24px | 0 | 375 |
| 390x844 | base | 504 | 4px | 19 | 550 |
| 390x844 | new | 672 | 24px | 0 | 390 |
| 430x932 | base | 504 | 4px | 19 | 570 |
| 430x932 | new | 624 | 24px | 0 | 430 |

I read the 375 screenshot of the new version: gutter visible, every drink label right-aligned in its own column, long names wrap inside their column, no overlap.

One screen: at 390x844 and 430x932 all 30 rows fit. At 375x667 the list is 696 px tall, about 29 px more than the viewport before any page header, so it scrolls a little. This is the worst case I built (12 of 30 names are 20 characters, and `W` breaks into 3 to 4 lines at 375). Decision: no font-size change (out of scope); wrapping is kept. Realistic mixed names with narrower glyphs wrap less.

## Clean

- codegen: not set. `npm run lint && npm run typecheck`: zero issues. `npm run build`: passes.
- `git status` clean after the commit; no lockfile or unrelated changes.

## Doc claims

None added (no comments or docs written).

## Invariant check

Layout only; no answer, matching, or prompt data touched. No regressions.

## Unverified assumptions added

None. jsdom reads inline styles only; the real-browser check above covers CSS multi-column gap and flex wrapping in Chromium (not mobile Safari, which stays in the ticket's list).

## Out-of-scope findings

None.
