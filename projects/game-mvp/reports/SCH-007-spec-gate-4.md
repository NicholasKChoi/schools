# SCH-007 spec gate (report 4)

Verdict: READY

Method: fetched origin; read the ticket (with Re-spec 1), design/M1.md (Modules, Contracts, Limits, Password rule, Version on a swap, View input, Ids and tokens, Left to tickets), SCH-004 ticket, TASK-GRAPH.md, REPO.md, INVARIANTS.md, CONTEXT.md, LESSONS.md. ticket-lint.py printed no errors or warnings. SCH-004 is not integrated (no branch), so `types.ts`, `limits.ts` and the `server-only` alias are checked against the SCH-004 ticket and the design only. No scratch checkout needed.

All four report-2 gaps are closed: constant-time compare is now tested through a partial `node:crypto` mock; the `getRandomValues` stub target and call-time lookup are pinned; the length guard is after-trim and before scrypt with a padded boundary row; the `node:` search is dropped and `server-only` is named as the one justified review-only check (it cannot fail under the stub alias).

Item results:
- Grounded scope: new files are marked new; `ROUND_GRACE_MS`, `PASSWORD_MAX_LEN`, `ROOM_ID_PATTERN`, `PLAYER_ID_PATTERN` come from SCH-004's `limits.ts` (design values 1000 and 64); the types match design Domain types and Wire view.
- Testable criteria: no code searches; no stale counts; expected values come from the design (alphabet of 31 chars, rejection threshold 248, per-phase table, SHA-256 published vector). Existing tests: only `src/components/harness-fixture.test.tsx` exists at base and does not depend on the change.
- Invariants, contracts, deps/size (~220 LOC), diagram, decisions, On merge (`none`), risk (`high`; no criticalPaths configured, but auth and the one room payload justify it), docs, input validation (no new trust-boundary schema; `verifyPassword` guards arbitrary join strings), no overlap with other tickets (SCH-010 and SCH-013 call these functions, they do not replace them): all fine.
- Hotspots (high risk): the view leak (whole-view `toEqual` plus serialized-secret search), the lifecycle transitions (throw tables), the close rule boundaries, the constant-time compare and decoded-length check (mock-based test), modulo bias (stubbed bytes), the password length guard (scrypt-not-called test), host `myAnswer` forced null: each has a criterion that fails when the logic breaks.
- Rule exceptions: none added.
- Unverified assumptions `none`: acceptable; the happy paths use real `node:crypto`, and only `timingSafeEqual` and `getRandomValues` are stubbed.

## Gaps

None.

## Notes (non-blocking)

- `hashPassword` with an empty or over-long input is unspecified; the service validates on create (`CreateRoomRequestSchema`), so this is only a caller-bug edge.
- Scrypt default `maxmem` (32 MiB) accepts N=16384, r=8 (16 MiB), as the ticket says.
- PROJECT.md Open questions may still carry the timer-length item that the design has decided; the ticket is unaffected.
