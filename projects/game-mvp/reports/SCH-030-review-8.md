# SCH-030 review 8

Verdict: **REQUEST CHANGES** (one finding, and it only needs a mutation record; no code or test change)

- Branch `sch-030-drink-tally-end-summary`, tip ce04137e912862094afcea80884170ba7e728e75, base `origin/main`.
- This is a full re-review after Rework 1. Review 6 bounced tip 5f7e604. The only change since then is ce04137, in `summary-view.test.tsx`.
- Scratch: `worktrees/review-sch-030-drink-tally-end-summary`, provisioned with `npm ci`, removed after this report.

## Rework 1 required fixes

- [x] **Tie order** (`summary-view.test.tsx:27-37`). The input is `withDrinks(["Ann","Bob","Cy","Di","Eve"],[0,3,1,3,1]).reverse()`, so the view order is Eve, Di, Cy, Bob, Ann and the fixture ids run in descending order.
  - The expected rows are Di, Bob, Eve, Cy, Ann. That matches the rows review 6 gave.
  - A name tie-break would give Bob before Di. A `playerId` tie-break would give Bob (`player000001`) before Di (`player000003`) and Cy before Eve. Both fail.
  - `SCH-030-implementer-7.md` records both breaks, with the name tie-break as the rejected alternative.
- [x] **Removed player** (`summary-view.test.tsx:58-70`, assertions at 68-69). Bob is in `view.reveal.entries` and not in `view.players`, and both preconditions are asserted before the render. The reveal-entries break is recorded as failing `queryByText("Bob")`.
- [x] **Missing breaks**, now recorded in implementer 7:
  - the three `follows(...)` order checks;
  - in the null-reveal test, `Schooled!`, `Name an ended state`, `homeLink` and `queryByRole("button")`;
  - `rows()[0]` contains "Bob";
  - the no-id/token/password test: `playerId`, `view.token` and `view.password`, one break each.
  - Each break fails on the assertion it names, not on a render throw or an earlier lookup.

## Blocking findings

1. `src/components/room/summary-view.test.tsx:69` - test - `expect(rows()).toHaveLength(2)` in "renders only the players the view gives" has no valid failing break on record.
   - Why: the only break that failed this assertion is the `.slice(1)` row in `SCH-030-implementer-5.md`. It was run against the test as it stood at 5f7e604. ce04137 then changed that test (it added the reveal and the preconditions), so under the record rule the old entry no longer counts. Implementer 7's only break for this test, adding reveal entries to the ranking, fails earlier, on `queryByText("Bob")`, and never reaches the length check.
   - Direction: record only; no code or test change is needed. In the mutation scratch, change `summary-view.tsx:10` to `const ranked = [...view.players].sort((a, b) => b.drinks - a.drinks).slice(1);`. Run the test and record that it fails on `toHaveLength(2)`: before the break 2 rows, after it 1 row, and `queryByText("Bob")` still passes. Then reset the file.

## Spec gaps

None.

## Acceptance criteria

- **PlayerList shows each player's own drinks outside the lobby, including 0, and none in the lobby: pass.**
  - Code: `player-list.tsx:9,16`.
  - Test: `player-list.test.tsx` "shows each player's own count in %s" uses the distinct counts 2, 0 and 5.
  - Recorded breaks: `showDrinks = true`, and showing the wrong player's count.
- **PlayerList keeps the view's order and marks the viewer's row: pass.**
  - The test's order (Zed, Amy, Mia) differs from drinks order.
  - Recorded breaks: sorting by drinks, and removing "you".
- **PhaseView shows one list in answering and in revealed, one in the lobby, and none in ended: pass.**
  - Code: `room-screen.tsx:136-150`.
  - Tests: the `room-screen.test.tsx` answering/revealed `it.each`, the lobby one-list test, and the ended test's `queryByRole("list", { name: "Players" })`.
  - Breaks: recorded for each.
- **SummaryView sorts by drinks descending, with ties in the view's order: pass.**
  - Code: `summary-view.tsx:10`. `Array.prototype.sort` is stable.
  - The test now fails under a name or id tie-break, as covered under the rework fixes above.
- **SummaryView does not mutate `view.players`: pass.**
  - The code sorts a copy.
  - Recorded breaks: "sort in place" (implementer 5) and "no sort" for `rows()[0]` (implementer 7).
- **One column at 15, two at 16, and all 30 players rendered: pass.**
  - Code: the inline `columnCount` at `summary-view.tsx:11,13`.
  - Recorded breaks: threshold 15 and threshold 17 each fail, and so does `.slice(0,20)`.
- **The ended screen shows its parts in order with no buttons, and handles a null reveal without throwing: pass.**
  - Code: `room-screen.tsx:150-160`. `RevealView` returns null for a null reveal (`reveal-view.tsx:154`).
  - Every assertion now has a recorded break.
- **A removed player is absent from the summary: pass on the code and on the `queryByText` check.**
  - Code: it renders only `view.players`.
  - Exception: the test's length assertion still needs its break record (finding 1).
- **Neither component renders a player id, token, or password text: pass.**
  - The code renders only `name`, "you" and `drinkLabel(drinks)`.
  - Both tests have their breaks recorded.
- **The shown counts come from `PlayerView.drinks`, not from the reveal: pass.**
  - Both tests use 7 drinks against 1 schooled entry.
  - Recorded break: deriving the count from the reveal's schooled entries.
- **Pre-existing tests keep their assertions apart from the Scope rule's edits: pass.**
  - The only pre-existing test edited is the ended mapping test, which the Scope rule allows. It keeps its no-button and link assertions.
  - The Rework 1 commit edits no pre-existing test.
- **No INVARIANTS.md regressions: pass.**

## Invariants touched

- **No answer shown before the reveal** (`src/components/**`): holds. In answering, `PlayerList` renders only the name, "you" and the drinks count. `RoundView` is unchanged.
- **One server-side matching function**: holds. No client code compares answers or counts schoolings. Counts come only from `p.drinks`.
- **Prompts stay hidden until played**: holds. No payload or prompt rendering changed.
- **Room password gates the room**: not touched. No route, action or lib file changed.

Spec checklist:
- Names match Key surfaces (`PlayerView.drinks`).
- Nothing out of scope is implemented.
- No open question is answered with an invented constant: the ticket sets `TWO_COLUMN_FROM = 16`.
- The game-rules items hold.

## Lint

`npm run lint` and `npm run typecheck` are clean in the scratch.

`npx vitest run src/components/room`: 9 files, 157 tests passed. These are unit tests, not an acceptance run.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## UI inspection

Not run.
- Playwright is not installed: there is no playwright entry in the task checkout's `node_modules` or `node_modules/.bin`.
- The Rework 1 delta changes no UI.
- The UI was judged from the code in review 6. Those notes stand below.

## Non-blocking notes

- `summary-view.tsx:15-18`: a long single-word name might overlap the next column in two-column mode at 375 px. This comes from the code (review 6); it was not observed. Add it to the M2.6 390x844 human check.
- `summary-view.tsx:13`: `gap-1` on a multi-column block only sets a 4 px column gap. It gives no row gap.
- `summary-view.test.tsx:89-100` "shows no player id, token, or password text" has no positive check that "Ann" renders. `player-list.test.tsx:31` has that check. Without it, a `SummaryView` that renders nothing would also pass. Each `not.toContain` still has a recorded break, so this is not blocking. Adding `expect(container.textContent).toContain("Ann")` would match the sibling test.
- `withDrinks` appears in `player-list.test.tsx:42` and `summary-view.test.tsx:9`, with an inline copy at `room-screen.test.tsx:341`. That is under the three-copy bar. A `drinks` parameter on `makePlayers` would share it.

## Coverage

- Reviewed:
  - the full diff `origin/main...HEAD` in `player-list.tsx`, `summary-view.tsx` and `room-screen.tsx`, and in their tests;
  - the delta `5f7e604..HEAD`;
  - the mutation records in `SCH-030-implementer-5.md` and `SCH-030-implementer-7.md`, checked item by item against the tests at the tip;
  - for context: `room-view-fixture.ts` and `types.ts` (`PlayerView`, `RoomView`).
- `REPO.md` review checklist:
  - No Next.js routing or caching API changed.
  - `summary-view.tsx` (`"use client"`) imports only a type and `./player-list`.
  - App UI: the server owns drinks, and the client does no answer matching.
- `LESSONS.md` has no entries, and `exemplars` is empty. The LSP tool is not available.
