# SCH-084: Tell a player who joined before the reveal that they play from the next round

- **Type**: Bug
- **Component**: web-app
- **Milestone**: none
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 25 (one conditional note in `RevealView` in `src/components/room/reveal-view.tsx`, a last-round condition in `RoundPanel` in `src/components/room/round-view.tsx`, optionally sharing the sentence and the condition)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG item "A player who joins during the reveal is not told they play from the next round" (owner via session, 2026-12-12)

## Context

A player who joins while the phase is `revealed` is not in the displayed round's `RoundView.playerIds`, so the reveal lists none of their answers, yet the screen only says "Waiting for the host" and never says they play from the next round. The cause is that the note exists only in `RoundPanel` in `src/components/room/round-view.tsx` (rendered for `answering`, guarded by `!inRound`), and `RevealView` in `src/components/room/reveal-view.tsx` renders `<p>Waiting for the host</p>` for every non-host viewer without checking `round.playerIds`. The existing tests missed it because `makeView` in `reveal-view.test.tsx` puts every viewer in the round, so no reveal test has a viewer outside `round.playerIds`. Joining is allowed in every phase except `ended` (`joinRoom` in `src/lib/game/service.ts`), so the same gap exists for any non-round player in `revealed`; the `ended` phase also renders `RevealView`, but nobody can join then and the note would be false there. The note is also false on the last round (`round.index === promptCount - 1`): advancing from that reveal ends the game (`advancedDoc` in `src/lib/game/service.ts`), so no next round exists for a late joiner. `RoundPanel`'s existing answering note has the same flaw.

Docs: none, `Document the late-join rule for players who join during the reveal`

## Scope

- `src/components/room/reveal-view.tsx` `RevealView`: when the viewer is a player (`view.viewer.role === "player"`) whose `playerId` is not in `view.round.playerIds` and `view.phase === "revealed"`, render a note that they play from the next round. Keep the "Waiting for the host" line for them too (they still wait for the host to advance). Host viewers, players in `round.playerIds`, the `ended` phase, and a view on the last round (`view.round.index === view.promptCount - 1`) see no note; on the last round the "Waiting for the host" line still shows.
- `src/components/room/round-view.tsx` `RoundPanel`: the existing "You joined mid-round; you play from the next round." note (a player outside `round.playerIds`) is not shown when `round.index === view.promptCount - 1`; the rest of that view (prompt, progress, no form) is unchanged. The note still shows on every earlier round. Share the last-round condition with `RevealView` if that is simpler. Do not use `view.reveal.entries` or `view.players` to decide this; `round.playerIds` is the same source `RoundPanel` uses.
- The wording is the implementer's. It must say they play from the next round, and must not say "joined mid-round" if that reads wrong during a reveal. Sharing the sentence with `RoundPanel` through one exported constant is allowed; the answering note's existing wording is not required to change.
- Tests: `src/components/room/reveal-view.test.tsx` gets the new cases (the `RevealView role` table is the nearest home), including a view on the last round; `src/components/room/round-view.test.tsx` gets a last-round case for the answering note, and the existing "RoundView mid-round joiner" test keeps its assertions (its view is not the last round).
- Docs and comments made untrue: searched `README.md`, `docs/`, `e2e/`, and source comments for the answering note and the late-join rule; none state it for the reveal, so no doc becomes untrue. The M1 design doc's UI table in the state dir lists only the answering behavior and is left as is.

**Out of scope:** a different sentence for the last round (none is shown), the answering-phase note's wording on non-last rounds, the server (no change to `round.playerIds`, `joinRoom`, or the view payload), the `ended` phase, restyling the "Waiting for the host" line, and a note for the host.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] A unit test in `src/components/room/reveal-view.test.tsx` renders a `revealed` view whose player viewer is in `view.players` but not in `view.round.playerIds`, and asserts the text says they play from the next round; the test fails at the base, where no such text renders.
- [ ] The same view still shows "Waiting for the host" for that viewer.
- [ ] A `revealed` view whose player viewer is in `round.playerIds` shows no play-from-the-next-round note (a test fails if the note is rendered for every player).
- [ ] A `revealed` view for the host shows no note, and an `ended` view for a player outside `round.playerIds` shows no note (a test fails if the check drops the phase or role condition).
- [ ] The existing "RoundView mid-round joiner" test keeps its assertions and passes.
- [ ] (respec 1) A `revealed` view on the last round (`round.index === promptCount - 1`) for a player outside `round.playerIds` shows no play-from-the-next-round note and still shows "Waiting for the host"; a test in `reveal-view.test.tsx` fails if the last-round condition is dropped, and its view has the note on the round before it (so the test fails if the note is never shown).
- [ ] (respec 1) An `answering` view on the last round for a player outside `round.playerIds` shows no play-from-the-next-round note, while the same player on an earlier round still sees it; a test in `round-view.test.tsx` fails at the base, where the note shows on the last round.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-12

- Underspecified: the last round, where advancing ends the game, so "you play from the next round" is false for a late joiner in both the reveal and the answering note.
- Changed: no note on the last round in `RevealView` and `RoundPanel` ("Waiting for the host" stays), with a test criterion for each component; `RoundPanel` and its test added to Scope.
- Standing: the reveal note for non-last rounds, its tests, and the criteria for host, in-round, and `ended` views stand.
