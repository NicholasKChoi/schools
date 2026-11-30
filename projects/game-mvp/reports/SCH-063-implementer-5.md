# SCH-063 implementer report 5

- Ticket: SCH-063, branch `sch-063-report-card`, tip `1be48244d5bb6e4675b3e7b7ac96d3f375684ead`
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-063-report-card`
- Resumed pass: the earlier run's two commits (`92faea6` feature, `0c43d64` test pruning) were already in place and checked against every acceptance criterion. New work on top: one commit (`1be4824`) trimming the e2e spec's setup assertions, which no break of this ticket's code could fail. `checkout.sh task` reused the checkout; the branch had no `origin/<branch>` ref, so the own-commit check is skipped by rule.

## Files touched (vs origin/main)

- `src/components/fish/fish-tally.tsx` (new): `FishTally`, `min(count, cap)` sm fish in fives, red slash on full groups, `+N` overflow, `aria-hidden`, fixed `minHeight` so an empty tally keeps the row height.
- `src/components/fish/fish-tally.test.tsx` (new)
- `src/components/room/superlatives.ts` (new): `superlatives(players)`.
- `src/components/room/superlatives.test.ts` (new)
- `src/components/room/summary-view.tsx`: report-card rows (name, you pill, label, `drinkLabel`, `FishTally` in `playerColor`); compact rows and cap 6 from 16 players, cap 10 below; same sort and column threshold and gutter.
- `src/components/room/summary-view.test.tsx`: new rows plus changed `rowTexts` expectations.
- `src/components/room/room-screen.tsx`: `ended` branch is one `<section>` named "Report card" (heading, "Class dismissed.", list, "Water is also a beverage.", "Start a new term" link), `RevealView` after it.
- `src/components/room/room-screen.test.tsx`: edited as below.
- `e2e/look-report-card.spec.ts` (new): 30-player fit spec and the MAX_PLAYERS long-name spec.

## Tests

- `npm test`: 59 files; the first full run had 1 failure (a `service.test.ts` MAX_PLAYERS test that timed out, a file this branch does not touch). The rerun had no failures.
- Unit invariants encoded: tally fish count and cap, `+count-cap`, slash on exactly the full groups, color from `color`, `aria-hidden`, same line height empty and non-empty; superlatives thresholds, ties, zero as a minimum, disjoint sets; summary rank order and no mutation, labels only on the right rows, pill on the viewer only, cap and columns switch at 16, per-player color; ended screen order and region membership.
- Acceptance spec `e2e/look-report-card.spec.ts`, added by this ticket. Single-file command (run after `npx playwright install chromium` through run.sh): `npx playwright test e2e/look-report-card.spec.ts`. Result: 2 passed (also 2 passed in the scratch breaks' baseline). The 30-player test asserts 30 rows, 2 columns, a slash, `+N`, both labels and the pill on screen, card bottom at or below 667 px in light and dark, no internal scroll, then `expectFitsBothThemes` and `expectStillUnderReducedMotion`. The long-name test asserts MAX_PLAYERS rows, each name in full, the viewer's pill and count on one line.

### Pre-existing tests edited

- `room-screen.test.tsx:` lobby test and revealed test: `queryByText("Game over")` became `queryByRole("heading", { name: "Report card" })` (ticket item 5).
- `room-screen.test.tsx:` the ended test: renamed; heading, link `/new room/i`, and order check changed to "Report card", "Start a new term", and the new document order, plus region membership (item 5).
- `room-screen.test.tsx:` the null-reveal ended test: renamed, asserts the "Report card" heading and the "Start a new term" link (item 5).
- `summary-view.test.tsx`: the `rowTexts` rows now include the label text ("Di", "Bob" gain "Most schooled"; "Ann" gains "Teacher's pet"), and a tied-pair view also gains labels; threshold and gutter rows kept (item 5).

## Doc claims

Added comments: none in production code. No doc changes (ticket item 7).

## Pinned outputs

None pinned from an engine.

## Mutation checks

`mutation-items.sh` at `at 1be48244d5bb6e4675b3e7b7ac96d3f375684ead 38da5932c630afca` (final tip; the same hash was taken again at the end). The run before the spec trim printed `at 0c43d64910288bb72560a849a90351581dcf3ae6 a925651832cbb56f`; the e2e setup assertions it listed (lines 39, 51, 61, 66) were removed in `1be4824` because no break of this ticket's code reaches them. Setup-step failures surface at the line 54 region assertion anyway.

All breaks ran in the `mutate-sch-063` scratch. `tree-record.sh` of the task checkout before (clean tree, empty listing) printed `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` and after printed the same hash (clean, empty listing). Provisioning in the scratch: `npm ci`, `npx playwright install chromium` through run.sh (no codegen set). Each break was reset with `git checkout -- <file>`.

Unit breaks (production file, change, the test line that failed):

| Item | Break | Failing line |
|---|---|---|
| fish-tally.test.tsx:22-31 rows 0/5/10/11/13 | fish-tally.tsx `count > cap` to `>=`; `Math.min(count,cap)` to `count`; to `cap-1`; default cap 9 | :31 (`+0` at 10), :30 (length 11/13/9) |
| fish-tally.test.tsx:34-37 | overflow text `+{count}` instead of `+{count - cap}` (the rejected alternative) | :37 `+13` vs `+7` |
| fish-tally.test.tsx:40-41 | `>=` | :41 |
| fish-tally.test.tsx:44-53 rows | `size >= 4` slash; never slash; always slash; GROUP_SIZE 4 | :53 (slash counts), :52 (group sizes) |
| fish-tally.test.tsx:56-58 | slash `var(--ink)` | :58 |
| fish-tally.test.tsx:61-64 | color fixed 0 | :64 |
| fish-tally.test.tsx:67-69 | size `md` | :69 |
| fish-tally.test.tsx:72-73 | remove `aria-hidden` | :73 |
| fish-tally.test.tsx:76-80 | remove `minHeight` | :78 |
| superlatives.test.ts:12-19 rows | MIN_PLAYERS 2; drop equal check | :18, :19 |
| superlatives.test.ts:22-24 | MIN_PLAYERS 4 | :24 |
| superlatives.test.ts:27-29 | ties keep first only | :29 |
| superlatives.test.ts:35-37 | zero gets no label | :37 |
| superlatives.test.ts:40-42 | MIN_PLAYERS 4 | :42 |
| superlatives.test.ts:45-48 | teachersPet also holds the maximum | :48 |
| summary-view.test.tsx:31 sort | ascending; mutating sort; ties broken by id (rejected alternative: unstable by id) | :31, "does not mutate" :40s, ties :31 |
| summary-view.test.tsx:148-153 labels | labels swapped; superlatives dropped | :153 |
| summary-view.test.tsx:162-164 two players | MIN_PLAYERS 2 | :164 |
| summary-view.test.tsx:167-172 pill | pill on every row | :171 |
| summary-view.test.tsx:175-180 rows 15/16 | threshold 15 and 17; caps 7 and 9 | :180 |
| summary-view.test.tsx:183-188 colors | color fixed 0 | :188 |
| room-screen.test.tsx:338, :355 | `<h2>Report card</h2>` added beside the lobby view, and beside the revealed view | :338, :355 |
| room-screen.test.tsx:370 | link text/href changed | :370 |
| room-screen.test.tsx:372 | `<p>Create a new room</p>` added | :372 |
| room-screen.test.tsx:377 | reveal moved before the card | :377 |
| room-screen.test.tsx:378 | link moved outside the section | :378 |
| room-screen.test.tsx:379 | reveal moved inside the section | :379 |
| room-screen.test.tsx:385 | heading hidden when reveal is null | :385 |
| room-screen.test.tsx:386 | list hidden when reveal is null | :386 |
| room-screen.test.tsx:389 | link hidden when reveal is null | :389 |

The earlier "survived" break (ties broken by descending id, which matches the fixture's input order) was replaced by ascending id, which fails at :31. The two "heading beside the view" breaks replaced an earlier break that failed the line-337 button assertion instead of 338/355.

E2E breaks (single-file command above, `-g` per test):

| Item | Break | Failing line |
|---|---|---|
| spec:54 | heading renamed so the region loses its name | :54 |
| spec:73 | drop first row (`slice(1)`) | :73 (29 vs 30) |
| spec:74 | two-column threshold 31 | :74 ("1" vs "2") |
| spec:75 | slash never drawn | :75 |
| spec:76 | two-column cap 99 | :76 |
| spec:77 | Most schooled label dropped | :77 |
| spec:78 | Teacher's pet label dropped | :78 |
| spec:79 | pill never shown | :79 |
| spec:85 | compact row padding `py-3` | :85 (bottom 985 vs 667) |
| spec:90 | a 900 px flex item (`flexShrink: 0`) inside the card; separately a child with a negative bottom margin for the vertical check | :90 both |
| spec:107 | drop first row | :107 (49 vs 50) |
| spec:113 | name `visibility: hidden` | :113 |
| spec:114 | name clipped (`overflow: hidden`, nowrap) | :114 |
| spec:118 | pill on every row | :118 (50 vs 1) |
| spec:124 | count span forced to `2ch` wrapping | :124 (4 lines vs < 1.5) |

A first attempt at the line-90 break (an inline-block span that flex-shrank to 0) survived; the stronger break above replaced it.

## Build, lint, codegen

- codegen: not set. `npm run build`: passes. `npm run lint` (eslint) and `npm run typecheck`: zero issues, re-run after the spec change. `npm test`: see Tests.
- `git diff --stat origin/main` shows only the nine files listed; no lockfile or tool-made changes.

## Invariant check

- No answer shown before the reveal: the card shows names, drinks, and color only after phase `ended`, and `superlatives` compares drink counts only.
- One server-side matching function: untouched.
- Prompts stay hidden until played: untouched.

## Unverified assumptions

None added; the ticket's existing one (Chromium 375x667 layout with the loaded font stack) is what the e2e spec measures, and the spec passes on the branch.

## Out-of-scope findings

- `src/lib/game/service.test.ts` "accepts MAX_PLAYERS players and gives the next one room_full" timed out once in the first full `npm test` run (passed on rerun). Likely a load-sensitive timeout, not related to this change.

## Verdict

verdict: needs_review
tip: 1be48244d5bb6e4675b3e7b7ac96d3f375684ead
