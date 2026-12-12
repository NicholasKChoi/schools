# SCH-086 review 3

- Ticket: SCH-086 (Docs, risk low). Branch `sch-086-document-late-join-rule`, tip `ba3c64e685148c157c1ec1cc2c308d2ae0ef77f6`.
- Base: `origin/main` (30c3ecc, SCH-084 merged), so all claims were checked against `origin/main` plus the branch tip. Full review, not delta mode.
- Diff: `README.md` only, +21 lines (new section "Joining after a room has started").

## Blocking findings

1. `README.md:118-119` - contract (text) - The sentence "The password and name checks apply in every phase." is untrue for `ended`. `joinRoom` (`src/lib/game/service.ts:166-167`) throws `game_ended` before `verifyPassword` (line 169), `normalizeName` (line 172), and the store's `name_taken` check, so a join to an ended game gets `game_ended` whatever password or name it sends. The Docs rule makes a sentence the code does not make true a contract finding, and a reader would expect `wrong_password` from an ended room. Direction: replace the sentence "The password and name checks apply in every phase." with exactly:
   "The password and name checks apply in each of those phases; a join to an ended game gets `game_ended` before either check runs."
   Facts kept: the password check and the name check both apply to a join in the lobby, `answering`, and `revealed`. The fact dropped is the defect: that they apply in `ended`.

## Acceptance criteria

1. Join accepted in every phase except `ended`, and a join to an ended game is refused: **pass**. `service.ts:166-167`. `GamePhase` (`src/lib/game/types.ts:3`) is `lobby | answering | revealed | ended`, so README's list "the lobby, `answering`, and `revealed`" is complete.
2. A round's players are fixed when it starts, so a later joiner is not in it, cannot submit, and plays from the next round: **pass**. `rules.ts:70-88` `answeringRound` sets `playerIds` from the players passed in. `startRound` (`rules.ts:51-68`) is called from `advancedDoc` (`service.ts:451-461`) with active players taken fresh from `listPlayers` (`service.ts:478`). `submitAnswer` throws `not_in_round` (`service.ts:395-396`). Next round includes them: both `advanceRoom` and `skipPrompt` (`service.ts:587-591`) re-read the players.
3. What a late joiner sees during `answering` and `revealed`, naming `RoundPanel` and `RevealView`, and that a lobby joiner is in the first round: **pass**. `round-view.tsx:56,72-73` shows the note in place of the `AnswerForm` when `!inRound`. `reveal-view.tsx:252-276` shows the `joinedLate` note after `EntryList`, then "Waiting for the host" for every non-host in `revealed`. Both notes are gated on `round.index < view.promptCount - 1`, which matches the README's last bullet. A lobby joiner is in round 0 because `advancedDoc` builds it from the current players.
4. Every claim matches the code at `origin/main`, and every named symbol exists there: **fail**, on blocking finding 1 only. Every symbol and path named exists: `joinRoom`, `startRound`, `answeringRound`, `round.playerIds`, `submitAnswer`, `not_in_round`, `game_ended`, `RoundPanel`, `RevealView`, `src/lib/game/service.ts`, `src/lib/game/rules.ts`, `src/components/room/round-view.tsx`, `src/components/room/reveal-view.tsx`. Every other sentence is true; see the Doc claims check below.
5. No source or test changes, and no INVARIANTS.md regressions: **pass**. `git diff --stat origin/main...HEAD` shows only `README.md`.

### Doc claims check (implementer's list plus sentences it left out)

- "accepts a join in every phase except `ended`: the lobby, `answering`, and `revealed`": true.
- "refused with `game_ended`": true.
- "password and name checks apply in every phase": **false for `ended`** (finding 1).
- "`startRound` ... through `answeringRound` stores `playerIds` ... leaving out removed ones": true. The filtering of removed players happens in the caller (`advancedDoc`, `service.ts:451-452`), and the sentence says "from the players in the room then, leaving out removed ones", which describes the outcome correctly.
- "not in `round.playerIds`, so `submitAnswer` refuses them with `not_in_round`": true.
- "the reveal lists none of their answers": true. No answer is stored for them.
- "They play from the next round that starts, which includes them" and "A player who joins in the lobby is in the first round": true.
- RoundPanel note "in place of the answer form": true. RevealView note "below the reveal" and "Waiting for the host like any other non-host viewer": true.
- "Both notes appear only when a next round exists ... last prompt's round sees no note": true.

## Invariants touched

The diff touches no `src/**` path. Room password gates the room; Prompts stay hidden until played; No answer shown before the reveal; One server-side matching function: all **hold**, since no code changed. The README's statements do not contradict any of them.

spec-checklist: every item is scoped to `src/**` or concerns code names and scope. None is affected by a README-only diff, and the Scope items hold: nothing out of scope is implemented and no open question is answered.

## Bot reconciliation

None. `REPO.md` has no `reviewBot` block.

## Non-blocking notes

- `README.md:121-122`: `startRound` is not the only way a round gets its players. A host's skip from `answering` (`skipPrompt`, `service.ts:591`) starts the next round through `skipRound` -> `answeringRound` (`rules.ts:95-110`), not `startRound`. The sentence is true as written and makes no claim that it is the only path. A reader tracing a skipped round would find `answeringRound` mentioned, so this is optional. A possible wording is "`startRound` and `skipRound` (`src/lib/game/rules.ts`, both through `answeringRound`)".
- This is code the diff does not touch: `joinRoom` reports `game_ended` before checking the password, so a client without the password can learn that a room id exists and has ended. This is a narrow reading of "Room password gates the room" (no join, no state read). It predates this branch and is noted only.

## Coverage

- Reviewed: the full `README.md` diff, and the surrounding "Joining after a removal" section for consistency. The code read against each claim: `src/lib/game/service.ts` (`joinRoom`, `submitAnswer`, `advancedDoc`, `advanceRoom`, `skipPrompt`), `src/lib/game/rules.ts` (`startRound`, `answeringRound`, `skipRound`), `src/lib/game/types.ts` (`GamePhase`), `src/components/room/round-view.tsx` (`RoundPanel`), and `src/components/room/reveal-view.tsx` (`RevealView`).
- Lint: `npm run lint && npm run typecheck` ran in the scratch after `npm ci`. Both were clean.
- Mutation-record check: not applicable. This is a Docs ticket and the diff adds no tests, so I did not run `mutation-items.sh`.
- UI inspection: not run, because the diff changes no UI.
- `REVIEW.md`: none at the repo root. No LESSONS.md entry applies to README. The REPO.md Review checklist sections (Every diff, App UI, Shared code) have nothing to check on a README-only diff.

## Required fixes

- [ ] README.md:118 - (text) Replace "The password and name checks apply in every phase." with exactly: "The password and name checks apply in each of those phases; a join to an ended game gets `game_ended` before either check runs."

## Verdict

verdict: REQUEST_CHANGES
tip: ba3c64e685148c157c1ec1cc2c308d2ae0ef77f6
text-only: yes
