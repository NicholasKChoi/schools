# SCH-006 ticket report (1)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-006-roomstore-memory-store-contract.md

Summary: "Add the RoomStore seam, the memory store, and the store contract suite". Feature, web-app, M1, Risk high (concurrency and order-dependent contract), Priority high, ~150 LOC business logic (`src/lib/store/types.ts`, `memory.ts`; the contract suite `room-store.contract.ts` and `memory.test.ts` are tests). Depends on SCH-004 (types and limits read from its Scope). Criteria M1.6 (seam, memory store, contract suite). Criteria cover createRoom, swapRoom (all four design rules plus concurrency), addPlayer precedence and cap, answer set-once and close marker, NX reveal, copy isolation, past-expiresAt expiry, memory-only fake-clock rows, and a mutation-check list.

Diagrams: none (one-line "no diagram required").

Open questions: none.

Decisions I pinned that the design leaves implicit (flagged so spec-gate can check them):
- `listPlayers` order is `joinedAt` then `playerId` (from `RoomView.players` comment). The later Redis ticket must sort the same way, since a Redis hash has no insertion order.
- `addPlayer` precedence is `room_full`, then `name_taken`, then `id_taken` (from the join Behavior row); non-ok writes nothing.
- A swap does not change the room's expiry (design: "key keeps its expiry").
- Returned values are copies (parity with Redis's parsed JSON).
- `submitAnswer` on a round both closed and already answered is NOT pinned (the design does not decide it); stated out of scope so the Redis ticket is free.
- Memory-only behaviors (write to a missing room returns success, fake clock, strict `>` expiry) live in `memory.test.ts`, not the shared suite, because a real Redis would write keys for a never-created room.

Overlap with other tickets: none found. SCH-004 files are not changed. The Redis ticket (outline D) reuses `runRoomStoreContract`.

Checks: ticket-lint with `--graph` and `--spec` against origin/main exits 0 after adding the `No answer shown before the reveal` invariant (lint requires it because Scope names `src/components/harness-fixture.test.tsx`). No criterion runs a command that needed execution at the base. The mutation list targets code that does not exist yet, so none was run. No scratch checkout was made. No Next API is named, so no Next docs guide was needed.
