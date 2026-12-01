# SCH-073: Render each player's name in that player's fish color

- **Type**: Bug
- **Component**: web-app
- **Milestone**: none
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played (their `Paths:` match `src/**` or `src/components/**`; the change only styles names the views already render and reads no answer, prompt, or matching result)
- **Unverified assumptions**: none
- **LOC estimate**: ~30 (a small name component ~12, plus the five render sites in `player-list.tsx`, `reveal-view.tsx` (3), `round-view.tsx`, `summary-view.tsx` ~3 each)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md "(standalone bug) Player name color should match the player's fish color (owner via session, 2026-11-30)"

## Context

Every player is drawn as a fish in the color the server assigned at join (`PlayerView.color`, read through `playerColor` and `fishColorVar` in `src/lib/game/fish-color.ts`), but the name beside the fish is plain `--ink`, so a player cannot tie a name to a fish. Cause: the name `<span>`s in `src/components/room/player-list.tsx` (`PlayerList`), `reveal-view.tsx` (`Names`, `RejectedSection`, `LoneAnswer`), `round-view.tsx` (`ProgressList`), and `summary-view.tsx` (`Row`) never read the color; only the `Fish`/`FishTally`/`FishSchool` elements do. Tests did not catch it because they assert names by text, never by color. Contrast is not a problem: `--f1` to `--f5` against `--paper`, `--paper-2`, and `--bg` in both the default `:root` values and the `prefers-color-scheme: dark` overrides in `src/app/globals.css` measure at least 5:1 (checked by hand with the WCAG formula), above the 4.5:1 text bar, so the fish token is used as is.

Docs: none, `Document that player names take the player's fish color`

## Scope

- One shared presentational component for a colored name (new file next to its callers in `src/components/room/`, for example `player-name.tsx`). It renders the name text in a single element whose text color is `fishColorVar(<color>)`, so `getByText(name)` still finds one element holding exactly the name. It takes the color, not the player list, so each caller resolves it its own way.
- Use it at every site that renders a player's display name as text:
  - `player-list.tsx` `PlayerList` (lobby, answering, revealed, and ended screens), color from the player's `color`;
  - `reveal-view.tsx`: the names under a schooled or no-answer run (`Names`), the disqualified list (`RejectedSection`), and the lone answer (`LoneAnswer`), color through `playerColor(players, entry.playerId)` so a removed player's entry gets the same fallback its fish already gets;
  - `round-view.tsx` `ProgressList`: the "Answers in" rows, color through `playerColor`; the `"Unknown player"` placeholder for an id not in the room keeps the default text color;
  - `summary-view.tsx` `Row`: the `player.name` span, using the `color` the row already receives.
- Names that stay uncolored: text inside accessible labels (`Reject <name>'s answer`, `Select <name>'s answer`), the confirm dialog `subject` of `ConfirmAction`, the `you` marker, drink counts, separators, and the placeholder above. Search `src/components` for other places that render `.name` of a `PlayerView` or `RevealEntry` as visible text and apply the rule to any found beyond the listed ones.
- Existing tests: a test of the changed behavior gets the new expectation; any other test keeps its assertions. Tests that look names up by text (`getByText(name)`, `textContent` of rows) must keep passing unchanged, since the name stays one element with only the name. Examples found by search: `player-list.test.tsx` (`rowNames`), `summary-view.test.tsx` (computed style of `getByText(name)`), `reveal-view.test.tsx`, `round-view.test.tsx`. The implementer lists every test it edits.
- Docs: no README or `docs/` section describes name styling (searched `README.md`, whose only fish section covers `Fish` motion props), so no doc becomes untrue; the missing doc is proposed in the report.

**Out of scope:** changing the fish colors or `--f1` to `--f5` tokens; the `Fish` components; server color assignment; coloring names in dialogs, aria-labels, the join form, or the viewer's own name in the join screen.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] On each of the lobby player list, the answering progress list ("Answers in"), the reveal (a schooled run, the disqualified list, a lone answer), and the summary rows, a player's name element has a text color of `fishColorVar` of that player's color, and two players with different colors get different name colors (test per site; a test fails if the name keeps the inherited ink color, which is the base behavior).
- [ ] The name's color equals the color of that player's own fish on the same screen (the `Fish` svg color for the same player), not the color of a neighbor: with players whose colors differ from their list position, a test fails if the name uses the row index instead of the player's `color`.
- [ ] A reveal entry for a player no longer in the room's player list gets `fallbackFishColor(playerId)` for its name, the same as its fish; a test fails if that name stays uncolored or takes another player's color.
- [ ] In the progress list, an id with no matching player renders `"Unknown player"` in the default text color; a test fails if the placeholder takes a fish color.
- [ ] Accessible names are unchanged: the reject, undo, and select buttons keep their `aria-label` text, and the remove button's confirm text still names the player; a test over the reveal and the player list asserts them.
- [ ] Existing text queries of names (`getByText(name)`, row `textContent`) still match exactly one element per name on each site above.
- [ ] `npm run lint`, `npm run typecheck`, and `npm test` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none
