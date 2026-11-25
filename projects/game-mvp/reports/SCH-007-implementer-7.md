# SCH-007 implementer report 7 (Rework 1)

- Ticket: SCH-007 (Rework 1, review-6 finding on `src/lib/game/auth.test.ts:187`)
- Branch: sch-007-room-rules-auth-helpers
- Tip SHA: 9aeabcc487c867332a1478050bb8c51782dbe633 (unchanged; no code change was required)
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-007-room-rules-auth-helpers

## Checkout

- Pre-call: tip 9aeabcc487c867332a1478050bb8c51782dbe633; the checkout held no `origin/sch-007-room-rules-auth-helpers` ref, so the own-commit check is skipped (common.md Checkouts, Skips).
- `checkout.sh task ... sch-007-room-rules-auth-helpers origin/main` -> `reused ... 9aeabcc4...` (tip unchanged).

## Required fixes

- [x] `auth.ts:53` `return false` -> `throw new RangeError("bad stored key")`: both verifyPassword rows reject and fail at `auth.test.ts:187` (`resolves.toBe(false)`).
- [x] `auth.ts:95` `return false` -> `throw new RangeError("bad token hash")`: both verifyToken rows reject and fail at `auth.test.ts:187`.

Both breaks fail the assertion, so it stays. No test or production file was edited.

## Files touched

- None in the code repo. The ticket's Rework 1 checklist boxes are ticked in `tickets/SCH-007-room-rules-and-auth-helpers.md`.

## Mutation checks

All run in the `mutate-SCH-007` scratch (created with `checkout.sh scratch "$PROJECT_DIR" mutate-SCH-007 sch-007-room-rules-auth-helpers sch-007-room-rules-auth-helpers` at 9aeabcc4). Provisioning: `npm ci` via run.sh (codegen and acceptanceSetup are not set). Command per break: `timeout 300 npx vitest run src/lib/game/auth.test.ts -t 'without calling timingSafeEqual'`.

| # | Break (`file:line`) | Item | Failure | Reset |
|---|---|---|---|---|
| M1 | `src/lib/game/auth.ts:53` `return false` -> `throw new RangeError("bad stored key")` | `auth.test.ts:187` `resolves.toBe(false)` in rows "verifyPassword ... a short decoded value" and "verifyPassword ... a wrong decoded length" | Both rows: `AssertionError: promise rejected "RangeError: bad stored key" instead of resolving` at `auth.test.ts:187:47`; 2 failed, 2 verifyToken rows passed | `git checkout -- src/lib/game/auth.ts`, `git diff --exit-code` clean |
| M2 | `src/lib/game/auth.ts:95` `return false` -> `throw new RangeError("bad token hash")` | `auth.test.ts:187` `resolves.toBe(false)` in rows "verifyToken ... a short decoded value" and "verifyToken ... a wrong decoded length" | Both rows: `AssertionError: promise rejected "RangeError: bad token hash" instead of resolving` at `auth.test.ts:187:47`; 2 failed, 2 verifyPassword rows passed | `git checkout -- src/lib/game/auth.ts`, `git diff --exit-code` clean |

Each failure is on the `resolves.toBe(false)` assertion itself (line 187), not on `not.toHaveBeenCalled` (line 188), which is never reached. Together with the earlier record (A16, A17, K4, K7 for line 188), every assertion of the four rows now has a failing break.

tree-record.sh of the task checkout:
- Before scratch: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`
- After `checkout.sh remove ... mutate-SCH-007` (succeeded): empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`
- Match: yes.

## Tests run

- `npm test` in the task checkout: 7 files, 188 tests passed, 0 failed.
- Codegen: not set. Build and lint: not rerun, since the branch tip and tree are unchanged from the reviewed tip 9aeabcc4 (recorded in implementer-5).

## Pre-existing tests edited

None.

## Doc claims

None added or changed.

## Invariant check

No code change, so the invariants recorded in implementer-5 stand as reviewed.

## Unverified assumptions added

None.

## Out-of-scope findings

None.

## Status

`needs_review`: the two required mutation runs are recorded; both fail the `resolves.toBe(false)` assertion, so it is kept and the branch is unchanged at 9aeabcc487c867332a1478050bb8c51782dbe633.
