# SCH-063 review 6

- Branch `sch-063-report-card`, tip `1be48244d5bb6e4675b3e7b7ac96d3f375684ead`, base `origin/main`. First review, full mode (no earlier review or acceptance-test report of this ticket).
- Scratch: `worktrees/review-sch-063-report-card`. UI inspection served the task checkout.

## Blocking findings

The code meets the contract. Every finding below is a gap in the mutation record. `mutation-items.sh` over `origin/main..HEAD` printed `at 1be48244d5bb6e4675b3e7b7ac96d3f375684ead 38da5932c630afca`, the same as the hash in implementer report 5, so I checked the rows one by one. Six items have no row whose failing line is their own:

1. `src/components/fish/fish-tally.test.tsx:36` - test - the assertion `expect(result.fish).toHaveLength(6)` has no recorded failing break. The row `34-37` records only `:37`, and the `Math.min(count,cap)` to `count` break is recorded against `:30` only. - An assertion with no failing break is unproven (common.md Tests, mutation check per assertion). - Direction: in `fish-tally.tsx:8`, replace `Math.min(count, cap)` with `count` and run the `follows a cut tally` test alone. It should fail at `:36` with 13 against 6. Record the row, or delete the assertion if it does not fail there.
2. `src/components/fish/fish-tally.test.tsx:63` - test - `expect(colorOf(0)).toBe("var(--f1)")` has no row. The recorded break "color fixed 0" leaves `:63` passing and fails only `:64`. - Direction: in `fish-tally.tsx:18`, pass `color={((color + 1) % 5) as FishColor}` to `Fish`. `:63` should fail with `var(--f2)` against `var(--f1)`. Record that row.
3. `src/components/fish/fish-tally.test.tsx:80` - test - `expect(tally(count).root.style.minHeight).toBe(empty)` has no row. The recorded break (remove `minHeight`) fails `:78` first. - Direction: in `fish-tally.tsx:14`, use `style={{ minHeight: drawn === 0 ? LINE_HEIGHT_PX : undefined }}`. `:80` should fail for 7 and 13 with "" against "12px". Record the row.
4. `src/components/room/summary-view.test.tsx:172` - test - `within(rowOf("Bob")).getByText("you")` has no row. The recorded break "pill on every row" fails `:171`. - Direction: in `summary-view.tsx` `SummaryView`, pass `isViewer` as true for the first ranked row only (`ranked.map((p, i) => ... isViewer={i === 0}`). `:171` still sees one pill, but it is on Cy's row (3 drinks, ranked first), not Bob's, so `:172` fails. Record the row.
5. `src/components/room/superlatives.test.ts:19` - test - `expect(result.teachersPet.size).toBe(0)`. The row `12-19` claims `:19`, but neither recorded break can reach it: under MIN_PLAYERS 2 and under "drop equal check", `mostSchooled` is non-empty, so `:18` throws first. - The record claims a failure that cannot happen as described. - Direction: in `superlatives.ts:7`, return `{ mostSchooled: new Set<string>(), teachersPet: new Set(players.map((p) => p.playerId)) }` when below MIN_PLAYERS. The row "two players with different drinks" should fail at `:19` with 2 against 0. Record that row and correct the `12-19` row to the lines its breaks actually fail.
6. `src/components/room/superlatives.test.ts:47` - test - the data guard `expect(mostSchooled.size).toBeGreaterThan(0)` has no row. - Direction: set `MIN_PLAYERS` to 6 in `superlatives.ts:3`. With the 5-player input, `:47` should fail with 0 against > 0. Record the row.

## Acceptance criteria

1. FishTally counts, `+N`, and cap: pass (`fish-tally.test.tsx:22-41`, with rows 0/5/10/11/13, cap 6 at count 13 giving `+7`, and none at exactly the cap).
2. Slash on full groups only: pass (`:44-53` table: 5, 10, 4, 7, and 9 at cap 6).
3. Color, `aria-hidden`, and equal empty line height: pass (`:61-80`, which checks `minHeight` 12px on both). The record gaps are in findings 2 and 3.
4. superlatives: pass (`superlatives.test.ts`: two players, equal drinks, ties at max and min, 0 as Teacher's pet, exactly three players, disjoint sets). The record gaps are in findings 5 and 6.
5. Rank order and no mutation: pass (`summary-view.test.tsx` `rowTexts` with unsorted input and ties, plus the existing no-mutation test; the code keeps the stable `sort` on a copy).
6. Row content, pill, and labels: pass (`:148-172`). The record gap is in finding 4.
7. Cap and columns switch at 16, per-player color: pass (`:175-188` plus the existing threshold rows; `playerColor` keeps its fallback).
8. Ended screen order, old texts gone, null reveal, no button: pass (`room-screen.test.tsx:358-391`).
9. Named region contains card, not reveal: pass (`:378-379`).
10. e2e fit at 30 players: pass on reading (`look-report-card.spec.ts:69-94`). It asserts 30 rows, 2 columns, slash, `+N`, both labels, and the pill, then bottom ≤ 667, no internal scroll in light and dark, and no horizontal overflow. The data has two players on 7, a tie, and four on 0. The implementer ran it with 2 passed. My inspection measured the card bottom at 652 px at 375x667.
11. MAX_PLAYERS long names: pass on reading (`:96-125`).
12. Reduced motion: pass (`:93`, `:109`).
13. Existing e2e specs still pass: unverified. The review runs no e2e; acceptance-test owns that run. No existing spec is edited.
14. lint, typecheck, test, e2e: lint and typecheck are clean (I ran them). The four changed unit files pass, 111 tests across 6 files. I did not run the full `npm test` or `test:e2e`; the implementer reports both green, with one unrelated flaky timeout on rerun.
15. No INVARIANTS.md regressions: pass (below).

## Invariants touched

- No answer shown before the reveal: holds. The card renders only in phase `ended` and reads names, drinks, and color.
- One server-side matching function: holds. `superlatives` compares drink counts only and no answers.
- Prompts stay hidden until played: holds. No payload change.
- Room password gates the room: not touched (no route or lib change).

## Contract, scope, and checklist

- The names match design M5 Contracts: `FishTally` props `{count, color, cap?}` with cap default 10, and the `superlatives` signature. `SummaryView` props are unchanged.
- Scope: no doodle fish, no play-again, no `PlayerView` or API change. The levers used are inside the card only: a smaller `text-xl` heading, a `gap-1` card, compact `py-px text-sm leading-4` rows, and labels on the tally line in two-column mode. `main` padding is untouched.
- No invented constants. Cap 10/6, the 16-player threshold, and MIN_PLAYERS 3 all come from the design.
- Pre-existing test edits (the `room-screen.test.tsx` lobby, revealed, and ended tests, and the `summary-view.test.tsx` `rowTexts`) are all covered by ticket item 5.
- The heading inherits `font-body font-bold` from the `globals.css:135-136` h2 base, which is the body-bold style.
- The Next.js checklist does not apply: there is no new Next API. `summary-view.tsx` ("use client") imports only client-safe modules (`fish-tally`, `fish-color`, `superlatives`, `player-list`).
- Doc claims: no comments or docs added.

## UI inspection

- I served the task checkout with `npm run dev` on port 3217 (in-memory store) and loaded ended rooms built through the API, with the viewer joining through the page. Rooms: 30 players with the spec's data, 5 players (one column), and 50 players with 20-character names. Each was loaded at 375x667 and 1280x800, in light and dark.
- Overflow with clipping: none in any of the 12 loads.
- Sibling overlap (card children, list items, and row children): none.
- Mid-word wraps: only the unbroken 20-character names (`NNNN…00`), which the ticket requires to wrap rather than clip. No other text broke mid-word.
- Card bottom at 30 players: 652 px at 375 wide in both schemes. The document scroll width equals the viewport width everywhere.
- Label color in light and dark: `rgb(255, 157, 146)` (`--red`).
- Screenshots read: `30p-375-light.png`, `5p-375-dark.png`, `50long-375-light.png`. The 30-player card fits above the fold with the labels, `+1`, slashes, and pill visible. The one-column card matches the mockup's row look. No visible defect.
- I stopped the server. `serve.sh stop` printed a port-busy warning, but `serve.sh status 3217` reports stopped and no `next` process remains.

## Linter

`npm run lint` and `npm run typecheck` report no issues.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so there is nothing to reconcile.

## Non-blocking notes

- `look-report-card.spec.ts:75` counts `[data-slash]` in the DOM rather than asserting that one is visible. The card-bottom check at `:85` puts the whole card on screen, so this holds in practice.
- The implementer's row "fish-tally.test.tsx:22-31" groups five table rows under one break list. On reading, the "to cap-1" break (constant 9 fish) fails rows 0 and 5, and the other breaks cover 10, 11, and 13, so I accepted it.

## Coverage

- Files reviewed: all nine in the diff. Siblings compared: `reveal-view.tsx:161` and `lobby-view.tsx:22` (headings), `prompt-pack-picker.tsx:81` (static heading id), the mockup report-card CSS (`discovery/flair-2026-11-28-1.mockup.html:152-166`), and the exemplars `room-view-fixture.ts` and `e2e/helpers.ts`. Both are reused by the new tests.
- `REPO.md` Review checklist: the Every diff and Shared code sections were applied. App UI does not apply (no `src/app/**` change).
- No LESSONS.md entries exist.
- Not run: the full unit suite and any e2e (owned by acceptance-test).

## Required fixes

- [ ] src/components/fish/fish-tally.test.tsx:36 - Record a break that fails at :36 (`fish-tally.tsx:8` `Math.min(count, cap)` to `count`: 13 fish vs 6), or delete the assertion.
- [ ] src/components/fish/fish-tally.test.tsx:63 - Record a break that fails at :63 (pass `((color + 1) % 5)` to `Fish` in `fish-tally.tsx:18`: `var(--f2)` vs `var(--f1)`), or delete the assertion.
- [ ] src/components/fish/fish-tally.test.tsx:80 - Record a break that fails at :80 (`minHeight` only when `drawn === 0` in `fish-tally.tsx:14`: "" vs "12px"), or delete the assertion.
- [ ] src/components/room/summary-view.test.tsx:172 - Record a break that fails at :172 (in `SummaryView`, the pill on the first ranked row only, `isViewer={i === 0}`: the pill lands on Cy's row, not Bob's), or delete the assertion.
- [ ] src/components/room/superlatives.test.ts:19 - Record a break that fails at :19 (below MIN_PLAYERS return an empty `mostSchooled` and every player in `teachersPet`: size 2 vs 0), and correct the `12-19` row to the lines its breaks actually fail (both fail :18).
- [ ] src/components/room/superlatives.test.ts:47 - Record a break that fails at :47 (`MIN_PLAYERS` 6 in `superlatives.ts:3`: size 0 with the 5-player input), or delete the assertion.

## Verdict

verdict: REQUEST_CHANGES
tip: 1be48244d5bb6e4675b3e7b7ac96d3f375684ead
text-only: no
