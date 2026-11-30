# SCH-063: Turn the ended screen into a report card with a fish tally and the class superlatives

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M5
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played (their `Paths:` match `src/**` and `src/components/**`; the change reads only `PlayerView` names, drinks, and color, compares drink counts and never answers, and shows nothing before the game has ended)
- **Unverified assumptions**: Chromium at 375x667 lays the 30-player two-column card out within 667 px with whatever font stack is loaded when this merges (jsdom runs no layout, so only the e2e spec measures it; a later font change can move row heights)
- **LOC estimate**: ~150 (`fish-tally.tsx` ~40, `superlatives.ts` ~30, `summary-view.tsx` ~60, `room-screen.tsx` ended branch ~20; tests and the e2e spec are not counted)
- **Depends on**: SCH-058, SCH-059, SCH-060
- **On merge**: none
- **Source**: outline G of `plans/M5.md` (with Design questions row 6); `design/M5.md` Contracts (`FishTally`, `superlatives`), Behavior rules "report card", Defaults (compact two-column rows at 30 players); agreed mockup `discovery/flair-2026-11-28-1.mockup.html` (report card)

## Context

M5.5 turns the "Game over" list into a report card for the end-of-night screenshot: each player's drinks as a chalk-mark fish tally, "Most schooled" and "Teacher's pet" labels, one water line, and "Start a new term". At 30 players it must still fit one 375x667 screen, which the mockup's one-name-line-plus-one-tally-line row (about 45 px) cannot do in two columns, so the two-column rows are compact.

## Scope

Paths are read at `origin/main`, plus the end state of the dependencies and of SCH-057, which both SCH-059 and SCH-060 depend on, so it lands before this ticket: SCH-057 (token classes such as `text-ink-soft`, `text-red`, `border-rule`, `bg-paper`; `expectFitsBothThemes` and `expectStillUnderReducedMotion` in `e2e/helpers.ts`), SCH-058 (`playerColor`, `FishColor`, `PlayerView.color`, and `makePlayers` filling `color`), SCH-059 (`Fish`, a new file `src/components/fish/fish.tsx`, sizes `sm` 18x9), and SCH-060 (its edits to `room-screen.tsx` and `room-screen.test.tsx`; read them at that ticket's branch tip before editing).

1. `src/components/fish/fish-tally.tsx` (new, client-safe) exports `FishTally` with the design's props `{ count: number; color: FishColor; cap?: number }` (`cap` default 10). It draws `min(count, cap)` `sm` solid `Fish` in `color`, grouped in fives like chalk marks; a group of exactly five (a full group) carries a red slash across it (mockup `.tally .five.full::after`, `--red`); a partial group has none. When `count > cap` the text `+<count - cap>` follows. `count` 0 renders an empty line of the same height as a non-empty one, so rows do not change height. The whole tally is `aria-hidden` (the "N drinks" text carries the meaning).
2. `src/components/room/superlatives.ts` (new, no hooks) exports `superlatives(players: PlayerView[]): { mostSchooled: Set<string>; teachersPet: Set<string> }` (sets of `playerId`), per the design: fewer than 3 players gives two empty sets; all drink counts equal gives two empty sets; otherwise `mostSchooled` holds every player at the maximum drinks and `teachersPet` every player at the minimum (0 counts). It compares drink counts only.
3. `src/components/room/summary-view.tsx`: `SummaryView` keeps its props (`{ view }`) and rank order (drinks highest first, ties in `view.players` order, `view.players` not mutated; it never holds a removed player). Each row shows the name (still wrapping and shrinking), the "you" pill on the viewer's own row, "Most schooled" or "Teacher's pet" in the row of a player in the matching set, beside the name (or on that row's tally line in two-column mode, per the levers below) (pencil font, `--red`), the count through `drinkLabel` (`player-list.tsx`), and a `FishTally` in that player's `playerColor`. Rows use the mockup's row look (rule line between rows, name left, count right, tally on its own line). Two columns start at 16 players, as today (the existing threshold and gutter stay), and there the tally cap is 6 and the rows are compact (tally fish stay `sm` 18x9). The fit rule decides how compact: with 30 players in two columns (15 rows per column), names of 10 characters or fewer, both labels and the "you" pill present, the whole card, from its heading to the "Start a new term" link, ends at or above 667 px from scroll 0 under the room page's existing padding and gap. That leaves roughly 30 px per row, so the mockup's row (about 45 px) does not fit as drawn. Levers the implementer may use, alone or together, inside the card only: tighter gaps between the card's children, a smaller heading inside the card, the count on the name line (as the mockup has it), less row padding, a smaller row text size or line height in two-column mode, and placing a superlative label on the tally line of its row instead of the name line. Names must still show in full (wrapping, not clipped), and the room page's `main` padding and gap, shared with the other room screens, are not levers. The e2e spec (criterion 10) is the proof; jsdom measures nothing. (respec 1) With 15 players or fewer there is one column and the cap is 10. The player-list's `drinkLabel` is imported, not copied.
4. `src/components/room/room-screen.tsx`, `ended` branch of `PhaseView`: the card is one `<section>` named by its heading "Report card" (an `h2`, replacing "Game over"), holding in order the heading, the line "Class dismissed.", the drinks list from `SummaryView`, the line "Water is also a beverage.", and the link "Start a new term" to `/` (replacing "Create a new room"). `RevealView` follows the card (the last reveal now comes after the link, not before it). The split of markup between `room-screen.tsx` and `SummaryView` is the implementer's, with `SummaryView`'s props unchanged. Use token classes only (SCH-057's palette guard keeps passing); the heading uses the body-bold heading style and the two lines use the pencil font as the mockup does.
5. Tests, by rule: every existing unit or e2e test that pins what this change alters gets the new expected value, and any other test keeps its expectations. Found by search, as examples: `summary-view.test.tsx` (the `rowTexts` rows, the one-and-two-column threshold and gutter rows, the long-name rows) and `room-screen.test.tsx` (the ended test that asserts "Game over", the "Drinks per player" list, a link named `/new room/i`, and the order heading, list, reveal, link; the `queryByText("Game over")` absence checks in the lobby and revealed tests, which become vacuous and must check the "Report card" heading instead; the `ended as host/player` explainer rows keep passing). No other unit or e2e test names the ended screen (searched `src/` and `e2e/`). The implementer lists every test it edits.
6. New tests: `fish-tally.test.tsx` beside the component, `superlatives.test.ts` beside the module, new rows in `summary-view.test.tsx`, and `e2e/look-report-card.spec.ts` (new, using `e2e/helpers.ts`).
7. Docs searched: `README.md` has no text on the ended screen, report card, or summary (its "Phone screen fit" section names the lobby, round, and reveal screens and stays true); no design comment or usage text names "Game over" or "Create a new room". No doc changes.

**Out of scope:** the reveal, lobby, round, and countdown screens; the mockup's decorative doodle fish at the card's top right; play-again behavior (the link only goes to `/`); `LobbyTank`; changing `PlayerView`, drink counting, ranking, or any API or server code; the `PlayerList` restyle; the font faces.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `FishTally` draws `min(count, cap)` fish and groups them in fives: counts 0, 5, 10, and 13 with the default cap draw 0, 5, 10, and 10 fish; 13 is followed by the text `+3` and counts at or below the cap show no `+` text. A test fails if the overflow shows the total instead of `count - cap`, or the cap is off by one.
- [ ] Exactly the full groups of five carry the slash: 5 fish carry one slash, 10 carry two, 4 carry none, 7 carry one (the group of two has none), and with `cap` 6 and count 9 the drawn six carry one slash (the cut group of one has none). A test fails if a partial group is slashed or a full group is not.
- [ ] `FishTally` takes its fish color from `color` (a test with two different colors fails if every tally gets the same one), is `aria-hidden`, and a count of 0 renders a line whose height equals the height of a non-empty tally's line (asserted on the styles the component sets, since jsdom has no layout; the e2e spec checks real row heights).
- [ ] `superlatives`: 2 players with different drinks gives no entries; 3 or more players with equal drinks gives no entries; with distinct drinks the maximum player is in `mostSchooled` and the minimum in `teachersPet`; every player tied at the maximum, and every player tied at the minimum, is included; a player on 0 drinks can be `teachersPet`; the two sets never share a player. A test fails if ties keep only the first player, if a group of two players is treated as 3 or more, or if 0 is treated as "no drinks, so no label".
- [ ] `SummaryView` keeps the rank order: drinks highest first, ties in the view's player order, `view.players` not mutated (a test with unsorted input and a tie fails if the sort changes, becomes unstable, or mutates the input).
- [ ] Each `SummaryView` row shows the name, the `drinkLabel` text ("1 drink", "N drinks"), and the "you" pill only on the viewer's own row; "Most schooled" and "Teacher's pet" appear beside exactly the players in `superlatives` and nowhere else (a test with a tie at the maximum shows the label on both rows; a room of 2 players shows no label).
- [ ] The tally cap and columns switch at 16 players: with 15 players (one column) a player with 13 drinks shows `+3`, and with 16 players (two columns) a player with 13 drinks shows `+7`; a test fails if the cap or the column count changes at a different player count, or if the tally ignores the player's color (`playerColor`, with a fallback for an id missing from the list).
- [ ] The ended screen (`room-screen.test.tsx`) shows, in document order, the heading "Report card", "Class dismissed.", the drinks list, "Water is also a beverage.", the link "Start a new term" with `href` `/`, and then the last reveal; "Game over" and "Create a new room" are not shown; with a null reveal the card renders and no reveal follows; there is still no button. A test fails if the link comes after the reveal or the old texts remain.
- [ ] The card is one named region: the `section` named "Report card" contains the heading, the list, the water line, and the link, and does not contain the reveal (a test fails if the link sits outside it or the reveal inside it).
- [ ] In `e2e/look-report-card.spec.ts` at 375x667 with 30 players of names of 10 characters or fewer, all played to the end through the API with drink counts that differ (at least one player at 7 or more, since the two-column cap of 6 shows `+N` only above 6; at least one at 5 or more for the slash; at least one at 0; a tie; so the slash, `+N`, and both labels appear), the viewer being a player who joined through the page, at scroll 0: the card region's bottom edge is at or above 667 px, the region has no internal scroll, and the page has no horizontal overflow, under the light scheme and under the dark scheme (a test fails if either scheme overflows; the spec first asserts it has 30 players and 2 columns, and that the slash, a `+N`, both labels, and the "you" pill are on screen, so a data change fails loudly). (respec 1)
- [ ] In the same spec, a room of `MAX_PLAYERS` players with names of `NAME_MAX_LEN` characters (one unbroken, one with spaces) passes `expectFitsBothThemes` on the ended screen with every name shown in full (wrapped, not clipped); the viewer's row shows the "you" pill and the count on one line each. A test fails if a long name pushes the page sideways.
- [ ] The ended screen passes `expectStillUnderReducedMotion`.
- [ ] `long-text-wrap.spec.ts` and every other existing e2e spec still pass with only the edits item 5 describes.
- [ ] `npm run lint`, `npm run typecheck`, `npm test`, and `npm run test:e2e` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-29

- Underspecified: Scope item 3 set a compact row height (about 38 px) that cannot meet the 375x667 fit at 30 players (about 200 px of page and card chrome leaves roughly 30 px per row), and the e2e criterion's "a player at 5 or more" cannot show `+N` under the two-column cap of 6.
- Changed: item 3 now states the fit rule and the levers the implementer may use inside the card (label placement included); the e2e criterion needs a player at 7 or more for `+N` and asserts the slash, `+N`, labels, and pill are on screen; Depends on matches the graph (SCH-058, SCH-059, SCH-060), with SCH-057 reached through SCH-059 and SCH-060.
- No branch work exists for this ticket yet.

## Rework 1 - 2026-11-29 (review)

Source: reports/SCH-063-review-6.md; passed tips: none; bounced tip: 1be48244d5bb6e4675b3e7b7ac96d3f375684ead

### Required fixes

- [ ] src/components/fish/fish-tally.test.tsx:36 - Record a break that fails at :36 (fish-tally.tsx:8 `Math.min(count, cap)` to `count`), or delete the assertion.
- [ ] src/components/fish/fish-tally.test.tsx:63 - Record a break that fails at :63 (pass `((color + 1) % 5)` to `Fish` in fish-tally.tsx:18), or delete the assertion.
- [ ] src/components/fish/fish-tally.test.tsx:80 - Record a break that fails at :80 (`minHeight` only when `drawn === 0` in fish-tally.tsx:14), or delete the assertion.
- [ ] src/components/room/summary-view.test.tsx:172 - Record a break that fails at :172 (pill on the first ranked row only, `isViewer={i === 0}`), or delete the assertion.
- [ ] src/components/room/superlatives.test.ts:19 - Record a break that fails at :19 (below MIN_PLAYERS return an empty mostSchooled and every player in teachersPet), and correct the `12-19` row to the lines its breaks actually fail (both fail :18).
- [ ] src/components/room/superlatives.test.ts:47 - Record a break that fails at :47 (MIN_PLAYERS 6 in superlatives.ts:3), or delete the assertion.
