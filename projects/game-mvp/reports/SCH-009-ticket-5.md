# SCH-009 ticket report (5) - Re-spec 2

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-009-upstash-redis-store-and-env-store-selection.md

## Summary

SCH-009 "Add the Upstash Redis room store and env-based store selection" (web-app, M1, Feature, risk high, ~260 business LOC, depends on SCH-006 and through it SCH-004). This re-spec folds in spec-gate-4 gaps 2, 3 and 4. Gap 1 (Q17, how the Lua scripts get a real Redis run before merge) is left alone: the owner still has to answer it, and it stays in Open questions marked `owner`.

- Gap 2: the Scope Redis-only rows and criterion 3 (respec 2) now cover a successful `swapRoom`: the room key keeps the expiry `createRoom` set. A swap script that deletes and recreates the hash, or clears or resets its TTL, fails that row. The script mutation list (criterion 9) adds "`swapRoom` recreating the room key or clearing its expiry". Scope also says these rows read keys and TTLs through the same `Redis` instance the test passes to `createRedisRoomStore` (spec-gate note).
- Gap 3: the Scope Failures bullet now says a passed-through `GameError` is not logged by the wrapper. Criterion 6 (respec 2) adds a pass-through case: an inner `GameError` with another code rejects unchanged and `console.error` is not called. The stub mutation list adds "every thrown error, an inner `GameError` included, rewrapped as `store_unavailable`".
- Gap 4: the Scope "Existing tests" bullet is now a rule. The ticket adds only new modules and a dependency, and no existing test is expected to depend on it. Any existing test that fails because of the change is updated in this ticket and listed in the report, and it keeps its expected values unless it tests store selection or the Redis store itself.
- Added `## Re-spec 2 - 2026-11-22`. Branch work: none exists.

Diagrams: unchanged (the env-selection flowchart).

## Lint

`ticket-lint.py --graph --spec origin/main`: no errors. One warning stands: open-question (Open questions is not `none`). It is Q17, which is owner-only. It decides the main path of the real-Redis run, so the ticket cannot be implemented until it is answered.

Spec-gate self-check skipped: the ticket is `high`, so spec-gate runs on it.

## Open questions

- owner (board Q17): provide a reachable Upstash database (hosted, for example via `vercel env pull` after the integration from Q12 is installed), or choose a local Redis test path with its adapter and its gating env var. Unchanged.

## Overlap

None new. SCH-015 uses `getRoomStore` without overlapping it.
