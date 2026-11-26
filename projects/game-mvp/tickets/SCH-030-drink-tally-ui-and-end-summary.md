# SCH-030: Show the drink tally in the player list and add the end-of-game summary

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M2
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 120 (`player-list.tsx` drinks, new `summary-view.tsx`, `room-screen.tsx` `PhaseView`; UI logic only, tests excluded)
- **Depends on**: SCH-027
- **On merge**: none
- **Source**: M2 criterion M2.3; design/M2.md (UI table, "Drinks", Criteria map M2.3, Caller table row "`RoomView.reveal` null in ended"); plans/M2.md outline F, design question 3 settled as proposed

## Context

Drinks are now computed and locked server-side and arrive in every view as `PlayerView.drinks` (SCH-027, required field, locked drinks plus the current round's while `revealed`), but no screen shows them. This ticket shows the running tally in the player list during play and replaces the end screen's raw reveal with a per-player summary a host can screenshot. It only renders the server's numbers: the client never counts schoolings or compares answers.

## Scope

Names from SCH-027 (not integrated yet) are its end state: `PlayerView.drinks: number`; `RoomView.players` already excludes removed players (SCH-026); `RoomView.reveal` is the reviewed reveal and is null in `ended` when the last round was discarded (design contract, set by a later ticket; this ticket only has to render a null `reveal` in `ended`).

- `src/components/room/player-list.tsx` (`PlayerList`): each row also shows that player's `drinks`, after the name, in every phase except `lobby` (in the lobby every count is 0 and the rows stay name-only). A player with 0 drinks shows 0 outside the lobby. Rows stay in the order the view gives. The row's first element stays the name, so tests that read it keep working. Wording ("drinks", "1 drink") is left to the implementer; singular and plural must both read correctly.
- New `src/components/room/summary-view.tsx` (`SummaryView`, takes the `RoomView`): lists every player in `view.players` with their `drinks`, sorted by `drinks` descending, ties in the order the view gives (join order); it does not mutate `view.players`. One column up to 15 players and two columns above 15 (16 and more), so 30 players fit a 390x844 phone; the column count is set where a test can read it from computed style (for example an inline `columnCount` style, since jsdom has no Tailwind stylesheet). No player id, token, or password text is rendered. Marks the viewer's own row like `PlayerList` does ("you") when the viewer is a player.
- `src/components/room/room-screen.tsx` `PhaseView`:
  - `answering` and `revealed`: render `PlayerList` below the phase view (`RoundView` / `RevealView`), so the tally is live on every phone. `lobby` keeps its own `PlayerList` and `PhaseView` does not add a second one.
  - `ended`: after the "Game over" heading render `SummaryView`, then `RevealView` only when `view.reveal` is non-null (a discarded last round has `reveal` null: the summary alone, no empty reveal block), then the "Create a new room" link. `PlayerList` is not rendered in `ended`.
- `src/components/room/room-view-fixture.ts`: no change expected (SCH-027 adds `drinks` to `makePlayers`); tests here set specific `drinks` values by overriding it.
- Existing tests that depend on the change (rule, not a closed list): a test of the changed behavior gets the new expected value; any other test keeps its assertions. Examples the search found: `room-screen.test.tsx` "maps ended to Game over, the last reveal, and a link home with no host controls" (the ended screen now also shows the summary; keeps its no-button and link assertions) and the `answering` / `revealed` mapping tests (player names now appear in the list as well as in the round or reveal, so a `getByText` of a name there may become ambiguous); `player-list.test.tsx` rows are name-first so `rowNames` style reads of `textContent` need updating where drinks now share the row; `lobby-view.test.tsx` reads `firstChild` of each row and stays valid because the lobby shows no counts. `round-view.test.tsx` and `reveal-view.test.tsx` render their views directly and are unaffected.
- Docs and comments: `README.md` and `AGENTS.md` do not describe the screens (searched); no doc becomes untrue.

**Out of scope:** computing, locking or reviewing drinks (SCH-025, SCH-027); the drink marker on the reveal sections and the review controls (SCH-028); Remove, Skip and End buttons and the removed-player notice (a later host-controls ticket, which edits `player-list.tsx` after this one); the discarded-round view itself (server-side, a later ticket); the 390x844 fit check, which jsdom cannot measure (M2.6 human check).

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] Outside the lobby, `PlayerList` shows each player's `drinks` next to their name, including 0; the same view with `phase: "lobby"` shows no counts. A test sets non-zero, distinct values for two players and fails if the list shows a count for the wrong player or shows counts in the lobby.
- [ ] `PlayerList` keeps the view's order (not sorted by drinks) and still marks the viewer's own row; a test with an order that differs from the drinks order fails if the list is sorted.
- [ ] `PhaseView` shows the player list with drinks in `answering` and in `revealed`, once per screen (a test fails if the list appears twice in the lobby, or is missing in either phase), and shows no player list in `ended`.
- [ ] `SummaryView` lists every player with their drinks sorted by drinks descending, with ties in the view's order; a test uses unsorted input with at least one tie and fails if the order is by name, by input order only, or ties are reordered.
- [ ] `SummaryView` does not mutate `view.players` (a test compares the input array's order before and after render).
- [ ] `SummaryView` is one column at 15 players and two columns at 16 players, read from computed style, and fails if the threshold moves by one in either direction; at 30 players every player is rendered.
- [ ] The ended screen shows "Game over", the summary, the reviewed last reveal when `reveal` is non-null, and the link to create a new room, in that order, with no buttons; with `reveal` null in `ended` it shows the summary and the link and no reveal section and does not throw. (`room-screen.test.tsx`)
- [ ] A player who was removed (absent from `view.players`) does not appear in the summary; `SummaryView` renders only the players the view gives. (respec 1)
- [ ] Neither component renders a player id, token, or password text.
- [ ] The displayed counts come from `PlayerView.drinks`, not from the reveal: a test renders `PlayerList` (in `answering` or `revealed`) and `SummaryView` (in an `ended` view) with a `drinks` value for a player that differs from the number of that player's `schooled` entries in `view.reveal`, and asserts the shown count equals `drinks`; it fails if either component derives the count from the reveal. (respec 1)
- [ ] Pre-existing tests keep their assertions apart from the edits the Scope rule lists.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-26

- Underspecified: the criterion "no component compares or counts answers or schoolings" claimed absence of code that no test proves.
- Changed: it is now a behavior criterion (shown count equals `PlayerView.drinks` even when it differs from the reveal's schooled count); the removed-player criterion is scoped to `SummaryView`; the untestable "Rows are compact" is dropped from Scope.
- Existing branch work: none yet; Scope and the remaining criteria stand.

## Rework 1 - 2026-11-26 (review)

Findings (reports/SCH-030-review-6.md; tip 5f7e604547bf28daec4676ca77992a8359ae241d). Production code is fine; tests only:
- summary-view.test.tsx:28-36: the tie-order test cannot catch a tie-break by name or player id (inputs already alphabetical, ids in the same order).
- summary-view.test.tsx:58-62: queryByText("Bob") cannot fail since Bob is in no input.
- room-screen.test.tsx:309-352 and summary-view.test.tsx:39-45, 81-92: added assertions with no failing break recorded.

Required fixes:
- [ ] Reverse the tie-order test input per the review report's exact rows so a by-name or by-id comparator fails.
- [ ] Put Bob in view.reveal but not view.players, so a summary built from reveal entries fails.
- [ ] Run and record a failing break for each unbroken assertion the review names (the three ended-screen order checks, the null-reveal test's no-reveal/link/no-button checks, the rows()[0] check in the no-mutation test, the no-id/token/password test); fix or drop any assertion no break can fail.

## Rework 2 - 2026-11-26 (review, text)

Findings (reports/SCH-030-review-8.md; tip ce04137e912862094afcea80884170ba7e728e75): summary-view.test.tsx:69 `expect(rows()).toHaveLength(2)` has no valid failing break on record. No code or test change needed. (text)

Required fixes:
- [ ] In the mutation scratch append `.slice(1)` to the sort at summary-view.tsx:10; run the test, confirm it fails on toHaveLength(2) (1 row instead of 2, queryByText("Bob") still passing); record it in the report; reset the scratch. Change no tracked file.
