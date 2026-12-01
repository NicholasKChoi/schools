# SCH-074: Document that player names take the player's fish color

- **Type**: Docs
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played (path matches only: the change edits README.md and names code without changing it)
- **Unverified assumptions**: none
- **LOC estimate**: 0 business logic (one short README section; no code changes)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG `(docs)` item "Document that player names take the player's fish color", from the SCH-073 ticket report

## Context

Every player's name is drawn in that player's fish color, through `src/components/room/player-name.tsx:PlayerName` and `src/lib/game/fish-color.ts:fishColorVar`, but no doc says so or says what color a name gets when the player is no longer in the room. SCH-073 (integrated) added this at the lobby, the answering progress list, the reveal, and the summary.

## Scope

- `README.md`: add a short section on player name colors (next to the other component-behavior sections, e.g. after "Fish motion props"). It describes `PlayerName` and `fishColorVar` in `src/lib/game/fish-color.ts`, and the call sites at the base: `src/components/room/player-list.tsx:PlayerList`, `reveal-view.tsx` (`Names`, `RejectedSection`, `LoneAnswer`), `round-view.tsx:ProgressList`, `summary-view.tsx:Row`.
- Claims the section must make, each checked against the code at `origin/main`:
  - A player's name is rendered in the same color as that player's fish, `fishColorVar` of the player's `color`.
  - Where a name appears with a fish on the same screen, the two match. The screens covered are the lobby player list, the answering progress list, the reveal, and the summary.
  - A reveal entry for a player no longer in the room has no `PlayerView.color`, so its name (and its fish) takes `fallbackFishColor(playerId)`, a color derived from the player id and stable across renders, through `playerColor`.
  - In the answering progress list, an answer id with no matching player shows the `Unknown player` placeholder in the default text color, not a fish color.
  - Names inside accessible labels and confirm dialogs stay uncolored.
- Docs search: `git grep -n -i "color\|colour\|fish"` over `README.md`, `AGENTS.md`, and `src/lib/game/fish-color.ts` and `player-name.tsx` comments at `origin/main` found no statement about name styling (the README's only fish section covers `Fish` motion props), so no existing doc becomes untrue.
- No code, test, or CSS change. If the code differs from a claim above, the implementer documents what the code does and says so in the report.

**Out of scope:** any change to code, CSS, or tests; documenting fish color assignment at join (`nextFishColor`), the `--f1` to `--f5` tokens, or `Fish` props.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] The README has a section stating each claim in Scope, and review finds each claim true when read against `PlayerName`, `fishColorVar`, `playerColor`, `fallbackFishColor`, and the call sites at the base.
- [ ] The section says that a removed player's reveal entry gets the id-derived fallback color, and that the progress list's `Unknown player` placeholder keeps the default text color.
- [ ] The section names the code it describes by `file` and symbol, with no line numbers.
- [ ] The change touches only documentation files; `npm run lint` and `npm test` still pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none
