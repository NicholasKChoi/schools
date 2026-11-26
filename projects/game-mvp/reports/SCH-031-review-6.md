# SCH-031 review 6

Branch `sch-031-rejoin-proof`, tip 4fb9b018a2dd810d11dc009e915e647914dd2a3d, base `origin/main`. This is a full re-review after Rework 1. The previous review (`SCH-031-review-4.md`) bounced tip 86102ea. Type: Chore.
The diff against `origin/main` touches two files: `src/components/room/room-rejoin.test.tsx` (new, 136 lines) and `src/lib/game/service.test.ts` (+69 lines, a new trailing `describe`). No production file changed. The rework commit 4fb9b01 only swaps two pairs of assertions:
- `service.test.ts:2268-2269`: the drinks check now comes before the version check.
- `room-rejoin.test.tsx:121-122`: the `fetchMock` not-called check now comes before the password-field check.

## Verdict: APPROVE

## Blocking findings

None.

## Rework 1 required fixes

- [landed] Drinks are checked before the version, at `service.test.ts:2268` and `2269`. `SCH-031-implementer-5.md` records two breaks:
  - A lock on read in `revealed` (a `lockDrinks` swap injected after `finalizeRound` in `getRoomView`) fails on line 2268, the drinks check: received `{…: 11}` vs `{…: 1, …: 1}`.
  - A touch swap in `ended` with `version + 1` fails on line 2269 (16 vs 6), and the drinks check passes before it.
  Both are realistic. The memory store's `swapRoom` requires a version bump, so the break that changes drinks also bumps the version, and the drinks check now catches it first.
- [landed] The nothing-stored checks are swapped (`room-rejoin.test.tsx:121-122`):
  - Break A (`loadSession` returns a host session when nothing is stored) fails on line 121, `fetchMock` called 1 time, in all 4 rows.
  - Break B (`RoomGate` stays in `loading` when nothing is stored) fails on line 122, the password field, in all 4 rows.
  I checked both against `room-screen.tsx:48-53`.
- [landed] Break C (the `active` case also renders `JoinForm`) fails on line 131 while line 130 passes.
- [landed] Break D (`round-view.tsx:61-62` renders the stored answer and the `AnswerForm`) fails on line 77 in the "already answered" row, while line 76 passes.
- [landed] Lines 85 and 86 each have their own break:
  - E1: `reveal-view.tsx:86` renders the heading as `<p>` instead of `<h3>`. Fails on line 85.
  - E2: `UnschooledRow` (`reveal-view.tsx:114`) returns null. Fails on line 86, while line 85 passes.

## Mutation record, every item in the unit

The record is the Mutation checks in `SCH-031-implementer-3.md` and `-5.md`. This is the first review that reaches APPROVE and no acceptance-test report exists, so every test in the diff is in the unit.

- `room-rejoin.test.tsx`:
  - Line 69: the `myAnswer` flip.
  - Line 76: the `myAnswer` flip.
  - Line 77: break D.
  - Lines 85, 86 and 87: breaks E1, E2, and "Waiting for the host" dropped.
  - Line 94: host controls dropped.
  - Line 121: break A.
  - Line 122: break B.
  - Line 130: the screen ignores the stored session; `loadSession` removes the key, which fails on the "reopened" visit.
  - Line 131: break C.
- `service.test.ts`:
  - Line 2249: `buildRoomView` ignores locked drinks; `lockDrinks` overwrites instead of adding; the live drinks are dropped in `revealed`.
  - Line 2250: lock on read from the stored reveal ("view differs on re-read"); the last round is added again in `ended`.
  - Lines 2268 and 2269: the two breaks above.
- Lines 2241, 2242, 2248 and 2260 are data guards on preconditions, which is allowed.

The rework only reordered assertions earlier in the same tests. None of the breaks recorded in implementer-3 for the later assertions touches the nothing-stored preamble or the drinks-before-version order, so those breaks still match their assertions.

## Spec gaps

None.

## Acceptance criteria

- [pass] The component tests use the real `saveSession` (line 125), `RoomScreen` and `useRoomState`. A partial `vi.mock` with `importOriginal` fakes only `fetchRoomState` (lines 9-12). Nothing in the file mocks `loadSession`, `saveSession`, `clearSession` or `useRoomState`.
- [pass] Each of the four cases renders its phase content with no join form, and the host's revealed view shows "Next prompt". Each case first shows the join form and makes no fetch when nothing is stored, then checks that the fetch was called with `(ROOM_ID, session)`. Each case runs on a first visit and on a reopened visit after an unmount, with storage kept.
- [pass] The service tests use fresh `GameDeps` (`{ store: env.inner, now }`) with the same `Session`. The re-read has equal `viewer`, `players` with drinks, `phase`, `round` and `reveal` for the host, Ann, Bob, Cy and Late, in `answering`, `revealed` and `ended`. The test asserts that the tally is non-zero and not uniform before the comparison. If `ended` adds the last round again, the test fails (recorded break).
- [pass] Repeated reads in `revealed` and `ended` leave the stored `drinks` and `version` unchanged. Each check now has its own failing break.
- [pass] No production file changed (`git diff --stat origin/main...HEAD` lists only the two test files). No pre-existing assertion changed: `service.test.ts` is append-only, and the rework reordered only lines this ticket added.
- [pass] No INVARIANTS.md regressions (below).

Chore check: no behavior the owner sees changes, and no pre-existing assertion changes. This holds.

## Invariants touched

- No answer shown before the reveal: holds. Only tests changed.
- Room password gates the room: holds. No production change, and the test shows the join form when no session is stored.
- Prompts stay hidden until played: holds (no production change).
- One server-side matching function: holds (no production change, and no client comparison added).

spec-checklist (Contracts, Scope, Naming, Game rules): every item holds. The names match the code at the tip (typecheck is clean) and design M2.5. As review 4 noted, the tests live in a sibling file to `room-screen.test.tsx` for the reason the ticket states.

## Lint

I ran `npm run lint && npm run typecheck` in the scratch after `npm ci`: clean.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so I skipped this section.

## Non-blocking notes

- `SCH-031-implementer-5.md` correctly points out that review 4 cited "a lock-on-read at service.ts:347-348" as if it already existed. Those lines are where such a break would go (after `finalizeRound`); the tip has no lock-on-read. The implementer injected the break there, which is right.
- Review 4's notes still apply: `renderScreen`/`passwordField` repeat `room-screen.test.tsx:59-70`, and `roomAt` plays round 0 inline.

## Checks run

- `vitest run room-rejoin.test.tsx service.test.ts -t 'stored session|fresh request'`: 9 passed.
- UI inspection: not run, because the diff is tests only and changes no UI.
- REPO.md Review checklist:
  - Every diff: no Next.js API use and no `"use client"` file in the diff, so it does not apply.
  - App UI: no new game state, and answer matching is not touched.
- No mutations were run by the review (as the gate rules require).

## Coverage

Reviewed:
- All of `room-rejoin.test.tsx`.
- `service.test.ts` lines 2204-2271.
- Checked against `room-screen.tsx` (`RoomGate`), `round-view.tsx:50-70`, `reveal-view.tsx` (lines 86, 114 and 169) and `service.ts` `getRoomView`.

LESSONS.md has no entries, `exemplars` is empty, there is no `REVIEW.md` at the repo root, and LSP was not used.
