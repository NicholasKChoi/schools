# SCH-026 spec gate (6)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-026-remove-player-server.md
Read at origin/main after `git fetch`. ticket-lint with --graph and --spec: exit 0, no errors or warnings. No scratch checkout made.

## Verdict: READY

The one gap from gate 4 (errors.test.ts count assertion and title) is closed by Re-spec 2: Scope's existing-tests bullet and the last criterion now say the count assertion and its title follow the code table's size, and `designStatus` gains `player_removed: 403` and `player_not_found: 404`. I re-read `src/lib/game/errors.test.ts` at origin/main: it has `designStatus` (16 entries), `codes` derived from it, the title "covers exactly the 16 codes of the design" and `toHaveLength(16)`, matching the ticket's description. No other gap found; items 1, 3-17 stand as checked in gate 4 and the ticket's other sections did not change in Re-spec 2.

## Gaps

none

## Notes (non-blocking)

- The Re-spec 2 wording "a rule, not a literal" sits next to a test that holds a literal. The implementer will still write a number in the test. Fine, since the title and the count must agree with the table, but a tidier rule is to derive the count from `designStatus` so it cannot go stale again.
- `api.test.ts` has a `Route` union, a `roomHandlers` map, and route tables; the new endpoint's tests add `remove` there. No existing assertion breaks.
- The UI ticket (SCH-032) must not look up names through `round.playerIds` in `revealed`.
- Until SCH-032 lands, `use-room-state.ts` does not treat `player_removed` as terminal, so a removed phone keeps polling with 403. Already out of scope.
