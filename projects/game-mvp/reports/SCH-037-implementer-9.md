# SCH-037 implementer report 9 (Rework 1)

- Ticket: SCH-037 (Finalize a due round before each player-removal swap), Bug, risk high. Rework 1 from review 8.
- Branch: `sch-037-remove-player-never-lands-on-a-due-round`
- Tip: `bc68999136cf902a572ab77cc6e2d83047fde7c5`. It is one new commit on top of 6b14313; base `origin/main` 9a0bb4c.
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-037-remove-player-never-lands-on-a-due-round`
- Own-commit check: skipped. The checkout had no `origin/<branch>` ref before `checkout.sh task`, which reused it at 6b14313 and left the tip unchanged.

## Required fixes

- [x] Added `expect((await view(r, r.host)).phase).toBe("answering");` after `await storeAnswer(r, playerId(r.ann), "Utah");` and before `hook.before = ...`. It is at `src/lib/game/service.test.ts:1744`, in "finalizes a round that turned due during a lost swap before retrying the removal". I used the text exactly as given.
- [x] Recorded failing breaks for the new assertion (MA and MB below) and reset each one.

Both boxes are ticked in the ticket.

## Files touched

- `src/lib/game/service.test.ts`: one assertion added to the test above. The test now asserts that the round is not due when the removal starts.

## Tests run

- `npx vitest run src/lib/game/service.test.ts`: 218 passed.
- `npm test`: 36 files passed; 1208 tests passed and 58 skipped (the existing skips); 0 failed.
- What the new assertion encodes: `getRoomView` finalizes a due round, so a host view that still shows `"answering"` proves the round is not due before the hook runs. The test therefore covers only the retry path that criterion 4 names. The hook is still null at that point, so the view does not consume it.
- No acceptance spec was added or edited.

## Pre-existing tests edited

None. The test I changed was added on this branch.

## Doc claims

None added or changed.

## Pinned outputs

None.

## Bug regression at base

This pass made no change. The record is in implementer-7 (base 9a0bb4c; the new tests fail at lines 1721, 1736 and 1753 there, which are now 1721, 1736 and 1754). The new assertion holds at the base too, because it checks the setup state and not the fix.

## Mutation checks

- All breaks ran in scratch `mutate-SCH-037`, made with `checkout.sh scratch ... mutate-SCH-037 <branch> <branch>`. I copied in the modified `service.test.ts` and committed it there as `3d1a80a`.
- Provisioning: `npm ci`. There is no codegen and no acceptance setup.
- Each break was reset with `git checkout -- <file> && git diff --exit-code`, which printed RESET each time.
- `tree-record.sh` on the task checkout:
  - Before the scratch was created: ` M src/lib/game/service.test.ts`, `hash 015d4c6d11f7e3bc1e9fc08f9a0dab8c98cb7a90`.
  - After the scratch was removed: ` M src/lib/game/service.test.ts`, `hash 015d4c6d11f7e3bc1e9fc08f9a0dab8c98cb7a90`.
  - The two records match. The commit came after the second record.

| # | Break | Item checked | Failing assertion |
|---|---|---|---|
| MA | `service.ts:291` `roundIsDue`: `return true \|\| shouldCloseRound(...)` | new phase assertion (T3) | `service.test.ts:1744` expected 'revealed' to be 'answering' |
| MB | test data: `pastGrace(r)` moved from the hook to just above the new assertion | new phase assertion (T3) | `service.test.ts:1745` (shifted by the move) expected 'revealed' to be 'answering' |
| M3 (re-run) | `removePlayer:518`: `continue` becomes `throw new GameError("round_closed", ...)` | T1 conditional `stale_state`; T2 `stale_state` code | 1720 and 1733: 'round_closed' vs 'stale_state' |
| M4 (re-run) | `removePlayer:518`: `continue` becomes `return buildView(...)` | T2 "rejects, does not return a view" | 1733: expected null to be an instance of GameError |
| M5 (re-run) | `removePlayer:535`: `throw staleState()` becomes `throw new GameError("internal", ...)` | T2 `stale_state` when attempts run out | 1733: 'internal' vs 'stale_state'. The pre-existing test at 1669 also failed. |

- The review asked for M3-M5 to be re-run on the final test file. They are re-run above.
- Breaks M1, M2 and M6-M10 from implementer-7 target code and assertions this pass did not touch. Their line numbers after 1743 move down by 1.

## Codegen, build, lint

- codegen: not set.
- `npm run build`: passed.
- `npm run lint && npm run typecheck`: 0 issues.
- `npm test`: passed (counts above).
- `git diff --stat origin/main`: only `src/lib/game/service.ts` and `src/lib/game/service.test.ts`. No tool-made changes to revert.

## Invariant check

- Room password gates the room: upheld. Production code is unchanged in this pass.
- One server-side matching function: upheld. Production code is unchanged in this pass.
- Prompts stay hidden until played: upheld. Production code is unchanged in this pass.

## Unverified assumptions added

None.

## Out-of-scope findings

None.

## Status

`needs_review`
