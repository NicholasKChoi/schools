# SCH-058 spec gate (round 2)

Base: origin/main. ticket-lint: no errors; one warning (sibling-overlap with SCH-057 on `README.md`). SCH-058 Scope names no README edit ("No doc changes"), so there is no real overlap and the warning needs no action.

Checked against the base: `joinRoom`, `removePlayer` (removal only appends to `removedPlayerIds`, so the record stays in the store and the count includes removed players), `PlayerRecord`/`PlayerView` in `types.ts`, the `redis.ts` `listPlayers` path (`parseStored<PlayerRecord>`, so an optional `color` survives), and the design M5 Contracts "Fish color". The names and semantics match. Risk standard fits: no criticalPaths symbol changes behavior, and the invariant list is right.

## Notes

- `README.md`/`docs` have no `PlayerView` mention, as the ticket says.

## Spec gaps

- Scope "Existing tests" / Acceptance criteria - the rule covers only tests that compare a view's `players` or pin a player entry in a view. `src/lib/game/service.test.ts` (join test, about line 251-260) compares the stored `PlayerRecord` list from `env.inner.listPlayers` with `toEqual([{ playerId, name, nameKey, joinedAt, tokenHash }])`. Once `joinRoom` sets `record.color` this test fails, and the rule as written does not tell the implementer to update it. Fix: extend the Existing tests rule to every test that compares a stored `PlayerRecord` written by `joinRoom` with `toEqual`; that test expects the color assigned at join (0 for the first player). [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=1
