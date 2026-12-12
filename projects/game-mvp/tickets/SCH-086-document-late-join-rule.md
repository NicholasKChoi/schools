# SCH-086: Document the late-join rule

- **Type**: Docs
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: Room password gates the room; Prompts stay hidden until played; No answer shown before the reveal; One server-side matching function
- **Unverified assumptions**: none
- **LOC estimate**: 0 business logic (one README section, about 10 lines of prose)
- **Depends on**: SCH-084
- **On merge**: none
- **Source**: BACKLOG item "Document the late-join rule" (docs), follow-up of SCH-084

## Context

A player may join in any phase except `ended`, and one who joins after a round starts is not in that round and plays from the next one. No doc states this rule, and SCH-084 adds the reveal-phase note, so a reader cannot tell when a joiner starts playing or what they see meanwhile.

## Scope

Docs only; no code changes. Edit `README.md` only: add a short section (suggested place: right after "Joining after a removal", the other joining rule) on joining after a room has started. A search of `README.md`, the milestone designs under `$PROJECT_DIR/design/`, and source comments found no statement of the late-join rule, and none that it makes untrue (there is no `docs/` directory; `README.md` mentions "Waiting for the host" and the note nowhere). Claims the section must make, each read against the code at the SCH-084 tip (or `origin/main` once it has merged):

- `joinRoom` (`src/lib/game/service.ts`) accepts a join in every phase except `ended`, where it refuses with `game_ended`. The password and name checks apply as in any phase.
- A round's player list is fixed when it starts: `startRound` (`src/lib/game/rules.ts`, via `answeringRound`) stores `playerIds` on the round from the players present then. A player who joins later is not in `round.playerIds`, so `submitAnswer` refuses them with `not_in_round`, and they play from the next round that starts, which includes them.
- What the late joiner sees: during `answering`, `RoundPanel` (`src/components/room/round-view.tsx`) shows a note that they play from the next round in place of the answer form; during `revealed`, `RevealView` (`src/components/room/reveal-view.tsx`) shows the same kind of note as of SCH-084, together with "Waiting for the host". The reveal lists none of their answers because they were not in that round. A player who joins in the lobby is in the first round.

Before writing, re-read the SCH-084 tip (or `origin/main` if it has merged) and keep only claims the code supports; the implementer states the doc's wording. Do not quote the notes' exact text; describe them.

**Out of scope:** any code or test change; changing who may join or the notes' wording; the removal and name-reuse rules (already in "Joining after a removal").

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `README.md` states that a join is accepted in every phase except `ended`, and that a join to an ended game is refused (review checks against `joinRoom`).
- [ ] `README.md` states that a round's players are fixed when it starts, so a player who joins after that is not in the round, cannot submit to it, and plays from the next round (review checks against `answeringRound` and `submitAnswer`).
- [ ] `README.md` states what a late joiner sees during `answering` and during `revealed`, naming `RoundPanel` and `RevealView`, and that a lobby joiner is in the first round (review checks against both components at the SCH-084 tip or `origin/main`).
- [ ] Every claim added matches the code on the SCH-084 branch tip or `origin/main` once SCH-084 has merged, and every code symbol it names exists there (review checks).
- [ ] No source file or test changes; no INVARIANTS.md regressions.

## Open questions

none

## Rework 1 - 2026-12-12 (review, text)

Source: reports/SCH-086-review-3.md; passed tips: none; bounced tip: ba3c64e685148c157c1ec1cc2c308d2ae0ef77f6

### Findings

- README.md:118: "The password and name checks apply in every phase." is untrue for `ended`; `joinRoom` (src/lib/game/service.ts:166-167) throws `game_ended` before the password (169) or name (172) check.

### Required fixes

- [x] README.md:118 - (text) Replace "The password and name checks apply in every phase." with exactly: "The password and name checks apply in each of those phases; a join to an ended game gets `game_ended` before either check runs."
