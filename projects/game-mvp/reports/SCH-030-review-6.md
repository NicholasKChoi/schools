# SCH-030 review 6

Verdict: **REQUEST CHANGES**

- Branch `sch-030-drink-tally-end-summary`, tip 5f7e604547bf28daec4676ca77992a8359ae241d, base `origin/main`. This is a full first review, not delta mode: there is no earlier review report for this id.
- Scratch: `worktrees/review-sch-030-drink-tally-end-summary`, removed after this report.

The production code meets the contract. Every blocking finding is in the tests.

## Blocking findings

1. `src/components/room/summary-view.test.tsx:28-36` - test - The test "sorts by drinks descending, with ties in the view's order" cannot tell view order from a name or id tie-break.
   - Why: the input names Ann, Bob, Cy, Di, Ed are already in alphabetical order, and their fixture ids `player000000..` follow the same order. A comparator of `b.drinks - a.drinks || a.name.localeCompare(b.name)` therefore gives the same rows, and so does one that breaks ties on `playerId`. The criterion says the test fails if "ties are reordered". Real ids are random, so a by-id tie-break is a realistic wrong implementation. The implementer's tie break ("ties reversed by name") is a reversed order, not the rejected alternative.
   - Direction: make view order differ from both name order and id order. Use `withDrinks(["Ann", "Bob", "Cy", "Di", "Eve"], [0, 3, 1, 3, 1]).reverse()`, so the view order is Eve(1), Di(3), Cy(1), Bob(3), Ann(0) and the ids run in descending order.
     - Expected: `["Di3 drinks", "Bob3 drinks", "Eve1 drink", "Cy1 drink", "Ann0 drinks"]`.
     - Break at `summary-view.tsx:10`: change the comparator to `b.drinks - a.drinks || a.name.localeCompare(b.name)`, or to `... || a.playerId.localeCompare(b.playerId)`. Each gives `["Bob3 drinks", "Di3 drinks", "Cy1 drink", "Eve1 drink", "Ann0 drinks"]` and fails.
     - Pure name order gives Ann, Bob, Cy, Di, Eve. Input order gives Eve, Di, Cy, Bob, Ann. Both still fail.
     - Record the by-name tie-break as the rejected-alternative mutation.

2. `src/components/room/summary-view.test.tsx:58-62` - test - In "renders only the players the view gives", `expect(screen.queryByText("Bob")).toBeNull()` cannot fail.
   - Why: "Bob" is in no input to the render, so no change to `SummaryView` can make it appear. The removed-player half of the criterion ("A player who was removed ... does not appear in the summary") is therefore unchecked. The recorded `.slice(1)` break fails only the length assertion.
   - Direction: give the view a reveal that still holds the removed player's entry, which the design keeps ("Remove keeps the removed player's past reveal entries"). Keep `players` as Ann and Cy, and add `reveal: { roundIndex: 0, entries: [{ playerId: "player000009", name: "Bob", answer: "Ohio", group: 0, schooled: true }] }`.
     - Precondition: before the render, assert that Bob is in `view.reveal.entries` and not in `view.players`.
     - Break at `summary-view.tsx:10`: build the ranking from players plus the reveal entries whose `playerId` is not in `view.players`, with `drinks: 0`.
     - Before the break: no Bob row and 2 rows. After: a "Bob0 drinks" row and 3 rows.

3. `src/components/room/room-screen.test.tsx:309-352` and `src/components/room/summary-view.test.tsx:39-45, 81-92` - test - These items the implementer added have no failing break in the Mutation checks of `SCH-030-implementer-5.md` (the only implementer report).
   - Missing breaks:
     - The three `follows(...)` order assertions in the ended test. The only recorded break, "`SummaryView` removed", fails earlier, on `getByRole("list", { name: "Drinks per player" })`.
     - In the null-reveal test, `queryByText("Schooled!")` and `queryByText("Name an ended state")`. The recorded `reveal-view.tsx:154` break fails on a render throw, not on these assertions. The test's `homeLink(...)` and `queryByRole("button")` assertions have no break either.
     - `rows()[0].textContent` containing "Bob" in "does not mutate view.players".
     - The whole test "shows no player id, token, or password text" in `summary-view.test.tsx`.
   - Why: an assertion with no recorded failing break may be dead.
   - Direction: run each break below in the mutation scratch and record that it fails on that assertion. Delete any assertion its break does not fail.
     - `room-screen.tsx:153-154`: render `<SummaryView>` above the `<h2>Game over`. Should fail `follows(heading, summary)`.
     - `room-screen.tsx:154-155`: swap `<SummaryView>` and `<RevealView>`. Should fail `follows(summary, reveal)`.
     - `room-screen.tsx:155-156`: move the `<Link>` above `<RevealView>`. Should fail `follows(reveal, link)`.
     - `reveal-view.tsx:154`: return `<section><h2>{view.round?.prompt}</h2></section>` instead of `null`. Should fail `queryByText("Name an ended state")`.
     - In the ended branch, render `<HostControls {...props} />`. Should fail `queryByRole("button")`. Removing the `<Link>` should fail `homeLink`.
     - `summary-view.tsx:10`: use `const ranked = [...view.players]`, with no sort. Should fail the `rows()[0]` check.
     - `summary-view.tsx:16`: render `{p.playerId}` in the row. Should fail the no-id test.

## Spec gaps

None.

## Acceptance criteria

- PlayerList shows each player's own drinks outside the lobby, including 0, and none in the lobby: **pass**. Evidence: `player-list.tsx:9,16`, and `player-list.test.tsx` "shows each player's own count in %s", with distinct counts 2, 0, 5.
- PlayerList keeps the view's order and marks the viewer's row: **pass**. Evidence: `player-list.test.tsx` "keeps the view's order...". Sorting by drinks would give Mia, Zed, Amy and fail it.
- PhaseView shows one list in answering and revealed, one in the lobby, and none in ended: **pass**. Evidence: `room-screen.tsx:136-150`, the `room-screen.test.tsx` list tests, and the ended test's `queryByRole("list", { name: "Players" })`.
- SummaryView sorts descending with ties in the view's order, and the test catches reordered ties: **fail**. The code is right: `Array.prototype.sort` is stable in ES2019 and later. The test misses a name or id tie-break (finding 1).
- SummaryView does not mutate `view.players`: **pass**. The code sorts a copy (`summary-view.tsx:10`). The order assertion's break is recorded ("sort in place").
- One column at 15, two at 16, all 30 rendered: **pass**. Evidence: the inline `columnCount` at `summary-view.tsx:11,13`, and tests at 15/16 and 30. The recorded breaks at thresholds 15 and 17 each fail.
- Ended screen order, no buttons, and a null reveal: **pass** on the code. `RevealView` returns null for a null reveal (`reveal-view.tsx:154`), so no empty block renders. Three of the added assertions lack recorded breaks (finding 3).
- A removed player is absent from the summary: **fail**. The Bob assertion cannot fail (finding 2). The code renders only `view.players`.
- No player id, token, or password text: **pass** on the code. The SummaryView test has no recorded break (finding 3).
- Shown counts come from `PlayerView.drinks`, not from the reveal: **pass**. Both tests use 7 drinks against 1 schooled entry, and the breaks are recorded.
- Pre-existing tests keep their assertions apart from the Scope rule's edits: **pass**.
  - The only pre-existing test edited is the ended mapping test, under the Scope rule. Its no-button and link assertions are kept.
  - The heading assertion changed from `expect(getByRole).toBeTruthy()` to a `getByRole` const, which still throws when the heading is missing.
- No INVARIANTS.md regressions: **pass** (see below).

## Invariants touched

- **No answer shown before the reveal** (`src/components/**`): holds. In answering, `PlayerList` renders only `name`, the "you" mark, and `drinks`. `RoundView` is unchanged.
- **One server-side matching function**: holds. No client code compares answers or counts schoolings. Counts come only from `p.drinks`.
- **Prompts stay hidden until played**: holds. No payload or prompt rendering changed.
- **Room password gates the room**: not touched. No route or lib change.

Spec checklist:
- Names match Key surfaces (`PlayerView.drinks`).
- Nothing out of scope: no Remove, Skip, or End, and no reveal drink marker.
- No invented constant answers an open question. `TWO_COLUMN_FROM = 16` is set by the ticket.
- Game-rules items hold.

## Lint

`npm run lint` and `npm run typecheck` are clean.

`npx vitest run src/components/room` passed: 9 files, 157 tests. Running these unit tests is not an acceptance run.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so the section was skipped.

## UI inspection

Not run. Playwright is not installed in the repo: there is no `playwright` or `@playwright/test` in the task checkout's `node_modules`, and `commands.acceptance` is empty. The UI was judged from the code (see the first note).

## Non-blocking notes

- `summary-view.tsx:15-18`, possible overlap in two columns (from the code, not observed).
  - The page is `max-w-md px-4` (`src/app/r/[roomId]/page.tsx:11`), so at 375 px each column is about 170 px wide, with a 4 px column gap.
  - The flex row's name span keeps its min-content width, which leaves about 90 px for the name next to "12 drinks". A single-word name of up to `NAME_MAX_LEN` = 20 characters would spill into the next column.
  - Worth adding to the M2.6 390x844 human check. A fix would need a decision between ellipsis and a shorter count label, since a mid-word break is also a defect.
- `summary-view.tsx:13`: `gap-1` on a multi-column block gives no row gap, only a 4 px column gap. The rows sit tighter than `PlayerList`'s `flex flex-col gap-1` (`player-list.tsx:11`), and the two columns sit close together.
- `withDrinks` appears twice: `player-list.test.tsx:42` and `summary-view.test.tsx:9`, with an inline copy at `room-screen.test.tsx:341`. A `drinks` parameter on `makePlayers` in `room-view-fixture.ts` would share it. There are two copies, under the three-copy bar.
- `room-screen.tsx` ended branch: the ticket's "RevealView only when `view.reveal` is non-null" is met by `RevealView`'s own null return. That is behaviorally the same, and the implementer's report explains why the guard was removed.

## Coverage

- Reviewed: `player-list.tsx`, `summary-view.tsx`, `room-screen.tsx`, `player-list.test.tsx`, `summary-view.test.tsx`, and `room-screen.test.tsx`. For context: `reveal-view.tsx:152-172`, `lobby-view.tsx`, `room-view-fixture.ts`, `types.ts` (`PlayerView.drinks`), `page.tsx`, and `limits.ts`.
- `REPO.md` review checklist:
  - No Next.js routing or caching API changed.
  - The new `"use client"` file `summary-view.tsx` imports only types and `./player-list`. Nothing in it is server-only.
  - App UI: drinks are owned by the server (`buildRoomView`) and only rendered on the client. There is no answer matching on the client.
- `LESSONS.md` has no entries, and `exemplars` is empty. The LSP tool is not available; callers of `PlayerList` were found by grep (`lobby-view.tsx`, `room-screen.tsx`).
