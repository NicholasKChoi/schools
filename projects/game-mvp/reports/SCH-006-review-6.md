# SCH-006 review 6 (delta, Rework 1)

- Verdict: **APPROVE**
- Branch: sch-006-roomstore-memory-store, tip 44317efca95d9cb78a9ccfcf26ab96d85233f6d2
- Mode: delta against the bounced tip e1820d9 (review-4). Review-4 asked for one test change and one recorded break, not a text-only fix, so this review checks that each Required fix landed exactly as written and that the change touches nothing else, then re-checks the changed test against the Bar.

## Blocking findings

None.

## Spec gaps

None.

## Required fixes (Rework 1)

- `expectRoomEmptyOnRecreate` keeps `const doc = makeDoc(expiresAt)`, passes it to `createRoom`, and adds `expect(await store.getRoom(roomId)).toEqual(doc)` right after the `"ok"` check (`memory.test.ts:54-56`). **Landed exactly as written.**
- The break at `memory.ts:67`, `const stale = rooms.get(doc.roomId); if (stale && now() > stale.expiresAt) return "ok";` placed before the `live` check, was run and recorded in implementer-5. It failed on the new assertion: `expected null to deeply equal {...}` at `memory.test.ts:56:39`, 1 failed and 55 passed. The break, the assertion it failed on, the reset, and the tree-record match are all recorded. **Landed.**

## Delta scope

`git diff e1820d9..HEAD` changes only `src/lib/store/memory.test.ts` (+3/-1), and only inside `expectRoomEmptyOnRecreate`. No production file changed. Across the whole branch, the test files (`memory.test.ts`, `room-store.contract.ts`) are unchanged since e1820d9 apart from this hunk, so no test outside the delta was weakened.

The new assertion can fail. Both callers (`memory.test.ts:92`, `:117`) pass a future expiry (`clock.now + 1000`) on the fake clock, so the recreated room is live and `getRoom` must return the doc. The recorded break shows it failing when `createRoom` returns `"ok"` without writing.

## Acceptance criteria

Unchanged since review-4. That review gave every criterion a pass except the hole in the memory-only expiry criterion (a `createRoom` that writes nothing over an expired id went undetected).
- Criterion 8 (memory.test.ts expiry and absent-room rows): **pass** now that the recreated room is asserted to exist.
- All other criteria: **pass**, as recorded in review-4 (no code changed).
- No INVARIANTS.md regressions: **pass** (a test-only change).

## Invariants touched

The change is test-only. Every invariant still holds as review-4 found: the store holds hashes and decides no access, prompts are read back only through `getPrompt(index)`, and answer text is never compared.

## Linter

`npm run lint && npm run typecheck` in the scratch: clean. `npx vitest run src/lib/store`: 56 passed.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## UI inspection

Not run: the delta changes no UI.

## Non-blocking notes

None new.

## Coverage

- Reviewed: the `e1820d9..44317ef` diff, `memory.test.ts` callers of `expectRoomEmptyOnRecreate`, `reports/SCH-006-implementer-5.md`, and the ticket's Rework 1 section.
- Commands run in the scratch checkout: `npm ci`, lint, typecheck, and the `src/lib/store` unit tests.
- LSP was not available.
