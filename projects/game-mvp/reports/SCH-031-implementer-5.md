# SCH-031 implementer 5 (Rework 1)

Ticket SCH-031, branch sch-031-rejoin-proof, tip 4fb9b018a2dd810d11dc009e915e647914dd2a3d (parent 86102ea), checkout /home/choin/git/schools/.claude/code-factory/worktrees/sch-031-rejoin-proof.

## Files touched
- src/lib/game/service.test.ts: in "leaves the stored drinks and version alone", the drinks assertion now comes before the version assertion.
- src/components/room/room-rejoin.test.tsx: the nothing-stored checks swapped, so `fetchMock` not called comes before the password field check.

No production file changed. No pre-existing assertion changed or removed (only reordered, inside the tests this ticket added).

## Tests
`npm test`: 35 files, 1031 passed, 58 skipped, 0 failed. Lint and typecheck clean. Build OK. No codegen configured.

## Mutation checks
All ran in scratch `mutate-sch-031` (task-branch state copied in and committed, then `npm ci`; no codegen or acceptance setup configured). Each break was reset with `git checkout -- src` and `git diff --exit-code`. The scratch was removed. tree-record on the task checkout before the scratch and after removal: identical (` M room-rejoin.test.tsx`, ` M service.test.ts`, hash 320ac030a9ce88ab2739d09fdd0cb7988ed43d95).

Service, "leaves the stored drinks and version alone":
- service.ts `getRoomView`: in `revealed`, after `finalizeRound`, swap in `lockDrinks(...)` with `version + 1` (read locks the round). Fails on `expect(after.drinks).toEqual(before.drinks)` (line 2268), revealed row: received `{…: 11, …}` vs expected `{…: 1, …: 1}`. This is the drinks assertion on its own.
- service.ts `getRoomView`: in `ended`, swap in the same doc with `version + 1` (touch). Fails on `expect(after.version).toBe(before.version)` (line 2269), ended row: `expected 16 to be 6`. Drinks assertion passes before it.

Component, `room-rejoin.test.tsx`:
- A. room-screen.tsx `RoomGate`: `loadSession(roomId) ?? {role:"host", token:"x"}` (nothing stored yields a session). Fails line 121 `expect(fetchMock).not.toHaveBeenCalled()`: called 1 times (all 4 rows).
- B. room-screen.tsx `RoomGate`: `{kind: "loading"}` instead of `{kind: "join"}` when no session. Fails line 122 `expect(passwordField()).not.toBeNull()`: "expected null not to be null" (all 4 rows).
- C. room-screen.tsx `active` case also renders `<JoinForm>`. Fails line 131 `expect(passwordField(), visit).toBeNull()` (all 4 rows); line 130 passes.
- D. round-view.tsx: `myAnswer !== null` renders the answer text and the `AnswerForm`. Fails line 77 (`queryByRole("form", {name:"Answer"})` toBeNull), "already answered" row only; line 76 passes.
- E1. reveal-view.tsx `SchooledSection`: `<h3>` replaced by `<p>`. Fails line 85 (heading "pizza" not found), revealed row.
- E2. reveal-view.tsx `UnschooledRow` returns null. Fails line 86 (text "Tacos" not found), revealed row; line 85 passes.

Stated choice: the session comes from storage via the real `loadSession` (break A is the rejected alternative, a gate that fabricates a session when nothing is stored).

## Other
Doc claims: none added. Pinned outputs: none new. Unverified assumptions: none added. Invariant check: no production change, all upheld. Out-of-scope findings: none. Review's note that `getRoomView` has a lock-on-read at service.ts:347-348 does not match the tip (no such code); the lock-on-read break was written as an injected mutation.

Status: needs_review
