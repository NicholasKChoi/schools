# SCH-035 review 4

- Branch `sch-035-end-summary-column-gutter`, tip `76765d7cc88ddc42064a12fd068d7c685517c2f9`, base `origin/main` (f332635). Full review (first review of this ticket).
- Verdict: **REQUEST CHANGES**

The code change is correct and small. Every blocking finding is about the record or the wording of a test name, not the component's behaviour.

## Blocking findings

1. `src/components/room/summary-view.test.tsx:71` - test - The case name "renders %s in full and lets it shrink and break" claims "in full", and no break in the mutation record (`reports/SCH-035-implementer-3.md`, Mutation checks) covers that claim. All seven recorded breaks hit only the style assertions. The only thing that checks "in full" is `screen.getByText(name)`, an exact full-text match, and the record never shows it failing. Why it matters: a claimed case with no failing break counts as unverified under the mutation rule. Direction: in a `mutate-SCH-035` scratch, change `src/components/room/summary-view.tsx:19` from `{p.name}` to `{p.name.slice(0, 19)}`. The precondition holds because both names are asserted to be exactly 20 characters. Before the break, `getByText(name)` finds the span. After it, both `it.each` rows should fail with "Unable to find an element with the text". Record both rows' failures in the Mutation checks table.

2. `reports/SCH-035-implementer-3.md` "Bug regression at base" - test - This is a Bug ticket, and the report says the regression tests were not run at the base. It offers the `COLUMN_GUTTER = "4px"` mutation instead, and that mutation is not the base: the base has no inline `columnGap` at all. Why it matters: the Bug rule needs a recorded failure at the base, on the assertion that names the bug. Direction: run the new `summary-view.test.tsx` against base `summary-view.tsx` (f332635) and record each failure. For reference, I ran it in the review scratch and got 5 failed and 8 passed:
   - the gutter test: `expected NaN to be greater than or equal to 16`
   - both name rows: `expected 'auto' to be '0px'`
   - the "you" and "100 drinks" rows: `expected 'normal' to be 'nowrap'`

   The record should show the same, including that the gutter assertion reads NaN at the base, not 4.

3. `reports/SCH-035-implementer-3.md` "Real-browser check" - test - Criterion 5 asks for the check "on the preview". The recorded check instead renders `SummaryView` through `renderToStaticMarkup` into a page the implementer built. The report says no preview was reachable, but `commands.preview` (`npm run dev -- --port {port}`) runs locally on the in-memory store. Because of that, the overflow figure leaves out the real page chrome. On the room page, `main` has `py-8` (32px) and the ended branch puts `h2.text-3xl` (36px) plus `gap-4` (16px) above the list (`src/app/r/[roomId]/page.tsx:11`, `src/components/room/room-screen.tsx:160-162`). So the reported "about 29 px" at 375x667 is closer to about 113px on the real page (696 + 84 = 780 against 667). By the same estimate, 390x844 still fits (756). Why it matters: the criterion's "measured overflow and decision" has to describe the screen players will actually screenshot, and the design (M2.md line 277) sets "30 players fit a 390x844 viewport without scrolling" as the bar. Direction: start `commands.preview` with `serve.sh`. Through the HTTP API, create a room, join 30 players (several with 20-character names, one viewer with drinks), and end the game. Then load `/r/<roomId>` as a stored session at 375x667 and 390x844. Record the document scroll height against the viewport, the gap between the columns, and whether any boxes overlap. Restate the decision about the 375x667 overflow using the full-page figure.

4. `src/components/room/summary-view.test.tsx:52` - convention (text) - The test name "separates the two columns by at least 16px, not the base's 4px" mentions "the base", which is process history in a shipped artifact. It is also inaccurate: at the base, jsdom reads no column gap (NaN), not 4px. Replacement: `it("separates the two columns by at least 16px", () => {`. Fact kept: the 16px minimum. Fact dropped (it is the defect): "not the base's 4px".

## Spec gaps

None.

## Acceptance criteria

| Criterion | Verdict | Evidence |
|---|---|---|
| Two-column computed gap is wider than 4px and enough to separate a count from the next name; a unit test reads it and fails at the base; one column unaffected | pass | `columnGap: "1.5rem"` (summary-view.tsx:15) reads as 24px in jsdom, and the test at :52 asserts at least 16px. I ran it at the base and it fails (NaN). With one column, `column-gap` has no visible effect, and the 15/16 column-count test still passes. |
| A 20-char unbroken name and a 20-char spaced name render in full with the label, and the name may shrink and break; the test fails at the base | pass (the record gap is finding 1) | The name span has `minWidth: 0, overflowWrap: "anywhere"` (:18). The `it.each` at :71 asserts length 20, the full text by exact `getByText`, min-width 0px, `overflow-wrap: anywhere`, not nowrap, and not flex-shrink 0. It fails at the base (`'auto'` vs `'0px'`). |
| The drink label and the "you" marker never wrap or shrink; a test checks the label's computed style | pass | Both use `NO_WRAP` (:8, :22, :26). The `it.each` at :81 asserts nowrap and flex-shrink 0 for "you" and "100 drinks", and both break 4 and break 5 fail it. |
| Existing tests pass unchanged | pass | The diff touches no existing test. All 13 tests pass in the scratch. |
| Implementer records a real-browser check on the preview at 375x667 and 390x844 with 30 players | fail | Finding 3: the check ran in a hand-built page rather than the preview, and its overflow figure leaves out the page header. |
| No INVARIANTS.md regressions | pass | See the invariants table below. |

## Invariants touched

| Invariant | Holds | Why |
|---|---|---|
| No answer shown before the reveal | holds | Layout only. The summary renders name and drink count, as it did at the base. |
| One server-side matching function | holds | No comparisons were added. |
| Prompts stay hidden until played | holds | No prompt data is touched. |
| Room password gates the room | n/a | No route or lib change. |

spec-checklist: Contracts, Scope, Naming, and Game rules all hold. No Key surface changed, nothing out of scope was added (no font-size, threshold, or column-count change), and no constant was invented for an open question. `COLUMN_GUTTER` and `NO_WRAP` are named for what they do.

## Bug-type checks

- The fix sits at the cause the ticket names: the `gap-1` class on the `ul`, and the min-content width of the name span.
- Base run: see finding 2. I verified myself that every new test fails at the base on its intended assertion, so the missing piece is the implementer's record, not test strength.

## Mutation-record coverage (implementer's tests)

| Item | Break in the record |
|---|---|
| gutter `>= 16` | break 1 |
| name rows: `toHaveLength(20)` | a data precondition (no production break applies by design) |
| name rows: "in full" (`getByText`) | **none** (finding 1) |
| name rows: `minWidth` | break 2 |
| name rows: `overflowWrap` | break 3 |
| name rows: not nowrap | break 6 (the rejected alternative) |
| name rows: not shrink 0 | break 7 (the rejected alternative) |
| you / 100 drinks: nowrap | break 4 |
| you / 100 drinks: shrink 0 | break 5 |

## Linter

`npm run lint && npm run typecheck`: zero issues. In the scratch, after `npm ci`, `npx vitest run src/components/room/summary-view.test.tsx` passes all 13 tests. LSP is not available. By grep, `SummaryView` has one caller (`room-screen.tsx:163`), which does not change.

## Review bot

REPO.md has no `reviewBot` block, so I skipped this section.

## Conventions

- These are the only inline `style` props in `src/` apart from the base's own `columnCount`. Elsewhere the repo uses Tailwind classes (`min-w-0` and `wrap-anywhere` exist). The inline styles are justified here: the ticket's criteria require computed-style unit tests, and jsdom loads no Tailwind. Spec-gate also noted this.
- Test layout follows the file's own style. The `setup` helper is shared by the four long-name rows, the cases use `it.each` tables, and the file reuses the existing `withDrinks` and `endedView` helpers (summary-view.test.tsx:9-12).
- The new code follows the structure of the sibling `player-list.tsx:49` (an `ml-auto tabular-nums` drink label).

## Correctness

- The name shrinks inside the flex row because of `minWidth: 0` plus `overflow-wrap: anywhere`, while the label keeps its size with `flex-shrink: 0` and `nowrap`. `break-inside-avoid` on `li` is kept. Dropping `gap-1` removes no row spacing: in a multi-column container without column wrapping, `row-gap` has no effect.
- No resources, effects, or error paths were added. The repo checklist's "Every diff" items: no Next.js API use, and the `"use client"` file imports only types and `./player-list` (also client). The "Shared code" item covers only `next.config.ts`, which is not touched. "App UI" paths (`src/app/**`) are not touched.

## UI inspection

Not run. Playwright is not a dependency of the repo: there is no `playwright` or `playwright-core` under the task checkout's `node_modules`, and nothing in `package.json`. The rule says to use the repo's Playwright, so I judged the UI from the code (above) and the implementer's harness record. Finding 3 asks for the real-page check.

## Non-blocking notes

- At 375x667 the worst case (12 of 30 names made of 20 `W`s) scrolls. The ticket allows this as long as the overflow is reported, and the owner may want to see the full-page figure from finding 3 before merge.
- `overflow-wrap: anywhere` needs Safari 15.4 or later. Mobile Safari is still in the ticket's unverified assumptions.
- `Array.from({ length: 16 }, (_, i) => \`P${i}\`)` now appears in the gutter test, the `setup` helper, `columnCount`, and the 30-player test. A small `names(n)` helper would tidy this. Not required.

## Coverage

Reviewed `src/components/room/summary-view.tsx`, `src/components/room/summary-view.test.tsx`, the caller `room-screen.tsx`, the page wrapper `src/app/r/[roomId]/page.tsx`, the sibling `player-list.tsx`, and the reports for the ticket, spec-gate-2, and implementer-3. I ran no acceptance or browser tests. The UI inspection did not run (see above). REVIEW.md does not exist. The milestone is `none`, so I loaded no design doc for the ticket (I read M2.md line 277 for the one-screen bar).
