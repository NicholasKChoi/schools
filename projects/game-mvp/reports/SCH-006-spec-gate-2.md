# SCH-006 spec gate (report 2)

**Verdict: READY**

ticket-lint printed no errors or warnings. I read code at origin/main. SCH-004 is not integrated and has no branch, so I took the types from design/M1.md Domain types and the SCH-004 ticket Scope. They agree on `RoomDoc`, `PlayerRecord`, `Prompt`, `RoundReveal` (with `roundIndex`) and `ROOM_TTL_SECONDS`.

## Checks
- Grounded scope: every file is new except the unchanged `harness-fixture.test.tsx`, which exists. The new files sit under the real `src/lib/` and are covered by tsconfig `**/*.ts`. vitest has no `include` override, so `*.contract.ts` is not collected on its own, as the ticket says.
- Contracts: the twelve method signatures, the `addPlayer` precedence (room_full, then name_taken, then id_taken), the `swapRoom` rules, the expiry rule (strictly `>`, ignored `expiresAt` arguments, a write on a missing room returns its success value), and the join-order rule (`joinedAt` then `playerId`) all match design/M1.md Store seam, Behavior rules and `RoomView.players`.
- Criteria are behavioral. None is a code search. The mutation list is a set of named breaks, not a stale number. No existing test depends on the change.
- Open questions: none. The unpinned `submitAnswer` case (closed and already answered) is explicitly left out of the suite.
- Invariants, On merge (`none`), Docs, input validation (no trust boundary), and Unverified assumptions (no external service) are fine. Nothing duplicates another open ticket: SCH-009 builds on this one.
- Item 16 (high risk): each hotspot has a failing test or a named mutation.
  - CAS and version-bump throw: swap rows.
  - Set-once reveal and answer: put and submit rows.
  - `addPlayer` precedence and atomic count: add rows.
  - Create overwrite: create rows.
  - Copy isolation: isolation rows.
  - Strict `>` expiry and deletion of all data kinds: `memory.test.ts`.
- Item 17: the ticket adds no rule-exception clause.

## Notes (non-blocking)
1. The first criterion says an object literal that omits a method "is a type error". No test checks that. Only `tsc` on `createMemoryRoomStore(): RoomStore` enforces it. Consider rewording to "`createMemoryRoomStore` is typed `RoomStore` and `tsc` passes".
2. `swapRoom` precedence is not pinned when two conditions hold at once: a bad `next.version` together with a stale version or a missing room (false or throw). The design lists the rules without an order. The contract rows use a matching `expectedVersion` for the throw case, so the ticket is safe. The Redis ticket (SCH-009) should state the same order the memory store picks, to avoid divergence.
3. The criteria name `npx next typegen && npx tsc --noEmit`, while REPO.md `commands.lint` is `npm run lint && npx tsc --noEmit`. Harmless.
4. The concurrency rows pass trivially on the memory store. They are there for the Redis run, so this is fine.
