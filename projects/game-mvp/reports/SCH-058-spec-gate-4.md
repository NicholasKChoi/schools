# SCH-058 spec gate (round 4)

Base: origin/main. ticket-lint: no errors; one warning (sibling-overlap with SCH-057 on `README.md`). SCH-058 Scope says "No doc changes" and names no README edit, so there is no real overlap and the warning needs no action.

The round-2 gap (the stored `PlayerRecord` list that `service.test.ts` compares with `toEqual`) is closed. Scope's Existing tests rule now covers stored records written by `joinRoom`, and the first player expects `color: 0`.

Checked against the base:
- `joinRoom` in `service.ts` loads only the `RoomDoc`, then runs the `addPlayer` retry loop. A `listPlayers` read before the loop fits. The test at `service.test.ts` line 218 expects no store call for a bad room id. That call fails before the read, so it still passes. The `addPlayer` call-count test is unaffected.
- `MAX_PLAYERS` is 50, so "the sixth record in a room of five" is reachable by plain joins.
- Removal only appends to `removedPlayerIds`, so the record stays in the store and the count includes removed players. The memory `listPlayers` returns whole records, and Redis uses `parseStored`, so an optional `color` survives. This is listed under Unverified assumptions.
- Other tests touching stored records: `api.test.ts` lines 145 and 597 map or read only ids and hashes. `memory.test.ts` and the contract tests use their own `PlayerRecord` fixtures. None of them break.
- The names match design M5 Contracts "Fish color" and the Behavior rows "join color" and "view color". The rejoin row is not a server feature in this ticket, because a join always creates a record.
- Risk `standard` fits, since no `criticalPaths` symbol changes behavior. The invariant list is right. The Feature type is justified. No doc names `PlayerView`. Input validation does not apply.

## Notes

- Criterion 7 covers the removal case. The Scope sentence that two simultaneous joins may share a color is allowed by the design, so it needs no test.

## Verdict
verdict: READY
