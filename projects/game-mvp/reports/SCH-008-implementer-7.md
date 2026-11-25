# SCH-008 implementer report 7 (rework 1)

- Ticket SCH-008, branch sch-008-client-api-session-storage, tip 3fab6c460db142695b7b26e1bef51baf0c202a7a (unchanged; no commit, no production or test change needed).
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-008-client-api-session-storage
- Own-commit check: skipped (the checkout had no origin/<branch> ref); tip before and after checkout.sh equal.

## Files touched
None. Every Required-fixes item was a mutation record and each break failed its assertion, so no assertion was deleted.

## Mutation checks (scratch mutate-SCH-008, provisioned with `npm ci`; tests via `npx vitest run <file>`)
Scratch was created from the branch tip with a clean task-checkout status, so nothing was copied in. Each break was reset with `git checkout -- src` and `git diff --exit-code` before the next.

1. `src/lib/client/api.ts` `request`: added an extra `await fetch(path, { method })` before the real call. Fails `api.test.ts` "request shape" `toHaveBeenCalledTimes(1)` on all 10 rows: `expected "vi.fn()" to be called 1 times, but got 2 times`.
2. `api.ts` `request` init: replaced the conditional spread with `body: JSON.stringify(body ?? null)`. Fails the 3 GET rows (`fetchRoomState (host)`, `(player)`, reserved-character row) on `expect(init.body).toBeUndefined()`: `expected 'null' to be undefined`. POST rows still pass.
3. `src/lib/client/session.ts` `key()`: returned the constant `"schools:session:x"`. Fails 13 tests, including "returns null for a room never saved" (`expected { role: 'host', token: 'ht' } to be null`), the lowercased-key test, and in "keeps separate entries per room and clears one only" the first cross-room check (`expected { role: 'player', ... } to deeply equal { role: 'host', ... }`).
4. `session.ts` `clearSession`: replaced `removeItem(key(roomId))` with `localStorage.clear()`. Fails only "keeps separate entries per room and clears one only" at `session.test.ts:44` (`expected null to deeply equal { role: 'player', ... }`, the other room's entry).

Note: the ticket's cited line numbers (api.test.ts:154/165, session.test.ts:261-281) do not match the files at this tip (session.test.ts has 112 lines); the assertions were located by content.

Scratch removed (`removed ...mutate-SCH-008`). tree-record.sh on the task checkout before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, empty status listing, identical.

## Lint / tests
`npm run lint` (lint + typecheck) clean and `npm test` 156 passed (7 files) in the task checkout. No code changed, so build and codegen were not rerun (codegen unset).

## Other
Doc claims: none added. Pinned outputs: none. Unverified assumptions added: none. Out-of-scope findings: none. Invariant check: no code change; prior state stands.

Status: needs_review
