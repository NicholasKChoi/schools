# SCH-032 implementer 9 (rework 2)

Ticket SCH-032, branch `sch-032-host-controls-ui`, tip `c5e39991ca9833d945dfe538ac1067fa552df587` (unchanged, no new commit), checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-032-host-controls-ui`.

Rework 2 asked for a recorded failing break for five test items; every one failed on its own assertion, so no test or production change was needed. Files touched: none.

## Mutation checks
Run in the `mutate-SCH-032` scratch (created from the branch, provisioned with `npm ci` via run.sh; the task checkout was clean, so no files were copied in). Each break was reset with `git checkout -- .` then `git diff --exit-code` (clean) before the next.

1. `player-list.tsx:12`: dropped `"stale_state"` from `REFRESH_WITHOUT_ERROR`. Test `player-list.test.tsx` "stale_state: refreshes without an error unless it is store_unavailable" failed: `expected "vi.fn()" to be called 1 times, but got 0 times`. Only that row failed (1 failed, 25 passed).
2. `player-list.tsx:33` unmounted branch: replaced the conditional with an unconditional `refresh()`. Test "a failure settling after unmount: nothing shown, refresh only for an ok, never applyView" failed: `expected "vi.fn()" to be called +0 times, but got 1 times`. Only that test failed.
3. `host-controls.tsx:94-95`: replaced the if/else with `refresh(); setError(result.error.message);`. Test "a store_unavailable on Skip refreshes only for stale_state and shows an error only otherwise" failed (run alone with `-t`): `expected "vi.fn()" to be called +0 times, but got 1 times`. (The full-file run also failed the stale_state, not_enough_players and error-table tests, as expected.)
4. `room-screen.tsx` join case: moved the removed-notice `<p>` below `<JoinForm />`. Test "shows above the join form on player_removed only, and clears after joining again" failed with `expected +0 to be truthy`, the `DOCUMENT_POSITION_FOLLOWING` assertion (the earlier notice/form presence assertions had passed). Only that test failed.
5. `room-screen.tsx` `RoomGate`: kept `removed` in its own `useState` set in `onTerminal` and never cleared, with the notice rendered above the gate switch output for every gate kind (join gate `removed` always false). The same test failed at `room-screen.test.tsx:252`: `expected <p role="status" ...> to be null`, the final `expect(notice()).toBeNull()` after the join. Only that test failed.

The rejected alternatives are breaks 4 (notice below the form) and 5 (flag outside the gate).

Tree record of the task checkout before and after: status listing empty both times, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match). The scratch was removed (`checkout.sh remove`).

## Other
- Optional label-table change (check `innerHTML === ""` only for null labels) not applied: the `answering` row relies on that column asserting a non-empty render, which the suggested form would drop.
- Codegen: none set. Build, lint and unit were not rerun: no file changed since tip `c5e3999`, which review 8 recorded as lint and typecheck clean and 320 tests passing.
- Pre-existing tests edited: none. Doc claims: none. Pinned outputs: none. Unverified assumptions added: none.
- Invariant check: unchanged code, nothing to regress.
- Out-of-scope findings: none.

Status: `needs_review`
