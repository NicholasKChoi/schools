# SCH-086 docs report

- Ticket: SCH-086. Branch: sch-086-document-late-join-rule (based on origin/main 30c3ecc, SCH-084 merged).
- Tip: ba3c64e685148c157c1ec1cc2c308d2ae0ef77f6
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-086-document-late-join-rule

## Docs touched

- `README.md`: new section "Joining after a room has started", right after "Joining after a removal".

## Doc claims

- "`joinRoom` accepts a join in every phase except `ended`... refused with `game_ended`": `service.ts:joinRoom` throws `game_ended` only when `doc.phase === "ended"`, before the password check; no other phase check.
- "The password and name checks apply in every phase": `joinRoom` runs `verifyPassword` and `normalizeName` for every non-ended phase.
- "`startRound` (through `answeringRound`) stores `playerIds` from the players in the room then, leaving out removed ones": `rules.ts:startRound`, `answeringRound` (`inJoinOrder(players)`); `service.ts:advancedDoc` filters `removedIds(doc)` before `startRound`.
- "not in `round.playerIds`, so `submitAnswer` refuses them with `not_in_round`": `service.ts:submitAnswer` line ~395.
- "the reveal lists none of their answers": they cannot submit, so no answer is stored for them (`not_in_round`).
- "They play from the next round that starts, which includes them. A lobby joiner is in the first round": `advancedDoc` reads the current players on each advance (lobby -> index 0).
- "During `answering`, `RoundPanel` shows a note that they play from the next round, in place of the answer form": `round-view.tsx:RoundPanel`, `!inRound` branch.
- "During `revealed`, `RevealView` shows a note of the same kind below the reveal, and 'Waiting for the host' like any other non-host viewer": `reveal-view.tsx:RevealView`, `joinedLate` note, then `<p>Waiting for the host</p>` for non-host in `revealed`.
- "Both notes appear only when a next round exists": `round.index < view.promptCount - 1` in both components.

## Removed claims

None.

## CONTEXT.md Design docs rows

None.

## Checks

- Lint and codegen: not run; the change is README prose only and `commands.lint` (eslint, typecheck) does not check Markdown; `commands.codegen` is empty.
- Links: no links added. Every code path named was confirmed to exist at the tip.
- Working tree clean after the commit; only `README.md` changed.

## Out-of-scope findings

- The ticket's criterion 3 says both components show a note; the code also suppresses both on the last prompt's round. The doc states this (narrower than the ticket's wording, true of the code).

## Verdict

verdict: needs_review
tip: ba3c64e685148c157c1ec1cc2c308d2ae0ef77f6
