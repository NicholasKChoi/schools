# SCH-026 ticket author report (3), re-spec 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-026-remove-player-server.md

## Status: INCOMPLETE (one edit denied)

All content changes are in. The final edit, appending the `## Re-spec 1 - 2026-11-26` history section (replacing the `## Open questions` / `none` tail), was denied by the permission classifier, so it is not in the file. ticket-lint therefore exits 1 with 3 errors: `(respec 1)` tags on three criteria have no matching section. No other lint error or warning.

Section to append at the end of the file (after `## Open questions` / `none`):

```
## Re-spec 1 - 2026-11-26

- Underspecified: the finalize-first ordering, the race with advance, the removed player's own answer, and two stale `types.ts` comments had no criterion or Scope line.
- Changed: three new criteria (finalize-first, advance race in both orders, removed player's answer) tagged `(respec 1)`; `types.ts` comment updates in Scope; the stale-state criterion no longer quotes `SWAP_ATTEMPTS`; Scope notes the `revealed` view caveat and the Redis round-trip assumption.
- Stands: the design, endpoint, schema, auth gate, and other criteria are unchanged.
```

## Folded in
- Gap 1: new criterion, removal while the round is due keeps the removed player in the stored reveal as a no-answer entry, phase `revealed`; fails if finalize runs after the swap or not at all.
- Gap 2: new criterion, removal racing advance in both orders via a store wrapper; id in `removedPlayerIds`, in neither the new round's `playerIds` nor its view.
- Gap 3: new criterion, a removed player's earlier answer is in neither the reveal nor `answeredPlayerIds`, and a same-answer player is not schooled.
- Gap 4: `types.ts` Scope bullet now updates the `RoundState.playerIds` and `RoomView.players` comments.
- Notes: stale-state criterion now says "the same number of attempts as advance"; Scope records the `revealed` view caveat (`round.playerIds` still holds the id) and the Redis `removedPlayerIds` round-trip assumption (kept in Scope, not the Unverified assumptions header field).

## Other
- Diagrams: unchanged (swap-guarded transition flowchart).
- Open questions: none. Overlap with other tickets: none found.
- Risk stays high, so no low-ticket self-check list is required.
