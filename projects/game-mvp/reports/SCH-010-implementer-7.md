# SCH-010 implementer report 7 (Rework 1)

- Ticket: SCH-010 (Rework 1)
- Branch: sch-010-game-service-create-join
- Tip: c1e54713c98420d161855638bf1c1e47c1f4b7ce (the amended version of 6909c1c; its parent is still 1d0cc14)
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-010-game-service-create-join
- Status: needs_review

## Checkout sync
- `checkout.sh task ... sch-010-game-service-create-join origin/main` printed `reused ... 6909c1c`.
- Own-commit check skipped: the checkout has no `origin/sch-010-game-service-create-join` ref, which is a documented skip. The tip was the same before and after the call (6909c1c).

## Required fixes
- [x] Scratch mutation of `service.ts:54`. In `mutate-SCH-010`, I changed `src/lib/game/service.ts:54` (`parseRoomId`) from `throw roomNotFound()` to `throw new GameError("invalid_request", "bad id")`. Then I ran `npx vitest run src/lib/game/service.test.ts -t 'id failing the pattern'`. "joinRoom ordering > gives room_not_found for an id failing the pattern, without a store call" failed at `service.test.ts:72:35` (`expect((err as GameError).code).toBe(code)`, called from L202) with `expected 'invalid_request' to be 'room_not_found'`. The getRoomView pattern case (L346) failed at L72 too. The L202 assertion can fail on its own check, so I kept it. I reset the file with `git checkout -- src/lib/game/service.ts`, and `git diff --exit-code` passed.
- [x] Commit message amended. The second paragraph now starts "joinRoom and getRoomView run their checks in a fixed order:". The rest of the message is unchanged. The amended commit has tree 462534502b93..., the same as 6909c1c, so no code changed.

## Files touched
- No source files changed. Only the commit message changed (amend).
- Ticket: ticked both Rework 1 boxes.

## Mutation-check record
- Scratch: `mutate-SCH-010`, created with `checkout.sh scratch "$PROJECT_DIR" mutate-SCH-010 sch-010-game-service-create-join sch-010-game-service-create-join` at 6909c1c. Provisioned with `npm ci --no-audit --no-fund`. No codegen or acceptanceSetup is configured.
- Task checkout had no changes to copy in: the status listing was empty, so the scratch got no commit.
- `tree-record.sh` before: empty listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. After: empty listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. They match.
- Scratch removed with `checkout.sh remove` (`removed ...mutate-SCH-010`).

## Tests and stages
- `npx vitest run src/lib/game/service.test.ts` in the task checkout: 42 passed, 0 failed.
- I did not rerun build, lint, or the full `npm test`. The tree is byte-identical to 6909c1c, which the previous pass (report 5) and review 6 already checked.

## Doc claims
- Commit message: "joinRoom and getRoomView run their checks in a fixed order: room id pattern, room lookup, then the password or session token". This is backed by `service.ts:parseRoomId` and `loadRoom`, which run before `verifyPassword` in `joinRoom` and before the token check in `authenticate`.

## Invariant check
Unchanged from the reviewed code, which review found correct.

## Unverified assumptions added
None.

## Out-of-scope findings
None.
