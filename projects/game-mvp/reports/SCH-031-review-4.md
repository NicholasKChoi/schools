# SCH-031 review 4

Branch `sch-031-rejoin-proof`, tip 86102eac2d6b6366368f32b4d720c3e175983086, base `origin/main`. First review (full diff). Type: Chore.
Diff: `src/components/room/room-rejoin.test.tsx` (new, 136 lines), `src/lib/game/service.test.ts` (+69, new trailing `describe`). No production file changed.

## Verdict: REQUEST CHANGES

The tests are correct, follow the ticket, and pass. The problem is the implementer's mutation record (`SCH-031-implementer-3.md`, Mutation checks): several assertions the diff adds have no break that failed on that assertion. Each recorded break that touches them failed on an earlier assertion first. Under the gate rule, each such item is a blocking `test` finding. Two of the gaps need the assertions swapped, because no single realistic break can reach the later assertion in the current order.

## Blocking findings

1. `src/lib/game/service.test.ts:2268-2269` - test - `expect(after.drinks).toEqual(before.drinks)` has no failing break, and in its current place none is possible. The memory store's `swapRoom` throws unless `next.version === expectedVersion + 1` (`src/lib/store/memory.ts:82`). So any read that writes `drinks` also bumps `version`, and the version assertion on line 2268 fails first. Both recorded breaks ("getRoomView locks drinks ... in revealed", 15 vs 5; "getRoomView writes in ended", 16 vs 6) failed on `version`. As placed, the drinks assertion cannot fail on its own, yet criterion 4 names it. Direction: put the drinks assertion before the version assertion, then record two breaks:
   - (a) the existing lock-on-read in `getRoomView` (`src/lib/game/service.ts:347-348`). In the `revealed` row it must now fail on `drinks`: stored `{Ann:1,Bob:1}` before, `{Ann:2,Bob:1,Late:1}` after.
   - (b) a read in `ended` that writes the stored doc back unchanged except `version: doc.version + 1` (a "touch" swap in `getRoomView`). It must fail on `version` (before N, after N+1) while `drinks` stays equal.
2. `src/components/room/room-rejoin.test.tsx:121-122` - test - `expect(fetchMock).not.toHaveBeenCalled()` (line 122) has no failing break. The only break aimed at the nothing-stored state ("loadSession returns a host session when nothing stored") failed on line 121, the password field, first. Direction: put line 122 before line 121, then record two breaks:
   - (a) the existing `loadSession`-returns-a-host-session break, which must now fail on line 122: zero calls before, one call `(ROOM_ID, {role:"host",...})` after.
   - (b) a break for line 121: in `src/components/room/room-screen.tsx:52`, `RoomGate` keeps `{ kind: "loading" }` instead of `{ kind: "join" }` when `loadSession` returns null. Then no password field renders and no fetch is made, so it fails on the password field (present before, absent after).
3. `src/components/room/room-rejoin.test.tsx:131` - test - `expect(passwordField(), visit).toBeNull()` has no failing break. The "room-screen ignores the stored session" break failed on line 130 (the fetch call) first. Direction: record a break where the `active` case in `RoomGate` (`src/components/room/room-screen.tsx:73-79`) also renders the `<JoinForm roomId={roomId} onJoined={...} />` above `<ActiveRoom>`. The fetch is still called with the stored session, so line 130 passes, and line 131 fails: no password field before, a password field after.
4. `src/components/room/room-rejoin.test.tsx:77` - test - in the "already answered" row, `expect(screen.queryByRole("form", { name: "Answer" })).toBeNull()` has no failing break. The recorded `myAnswer === null` flip fails row 2 on line 76 (the stored answer text) first. Direction: record a break in `src/components/room/round-view.tsx:61-62` that renders the answer form as well as `<p>Your answer: {round.myAnswer}</p>` when `myAnswer !== null`. Line 76 passes and line 77 fails: no form before, form present after.
5. `src/components/room/room-rejoin.test.tsx:85-86` - test - in the "player in revealed" row, the heading assertion (`getByRole("heading", { name: "pizza" })`) and the `getByText("Tacos")` assertion have no failing break. Only line 87 ("Waiting for the host" dropped) has one. Direction: record a break for each:
   - (a) render the schooled group's heading in `src/components/room/reveal-view.tsx:86` as `<p>` instead of `<h3>`. Line 85 fails and lines 86-87 still pass.
   - (b) make `UnschooledRow` (`src/components/room/reveal-view.tsx:114`) return `null`. Line 86 fails ("Tacos" missing) and line 85 still passes.

Every other assertion has a recorded break that failed on it: lines 69, 76, 87, 94, 121 (as currently ordered), 130, 2249, 2250, 2268. The data guards on lines 2241-2242, 2248 and 2260 check preconditions, which is allowed.

## Spec gaps

None.

## Acceptance criteria

- [pass] Component tests use the real `saveSession`, `RoomScreen` and `useRoomState`, and fake only `fetchRoomState`. The partial `vi.mock` with `importOriginal` is at `room-rejoin.test.tsx:9-12`. The file has no mock of `loadSession`, `saveSession`, `clearSession` or `useRoomState`, and stores the session with `saveSession(ROOM_ID, session)` at line 125.
- [pass, with record gaps above] Each phase case renders its content with no join form, and the host revealed case shows "Next prompt". Each case first checks the nothing-stored join form and no fetch, then checks the fetch was called with `(ROOM_ID, session)`. Each case runs twice ("first", and "reopened" after unmount with storage kept). The tests do fail when the screen ignores the stored session (recorded break).
- [pass] Service tests: fresh `GameDeps` `{ store: env.inner, now }` with the same `Session`. Equal `viewer`, `players` with drinks, `phase`, `round` and `reveal` for the host plus Ann, Bob, Cy and Late, in `answering`, `revealed` and `ended`. Tallies are pinned (1,1,0,0 / 2,1,0,1 / 2,1,0,1), and non-uniform and non-zero are asserted first. Adding the last round again in `ended` fails (recorded break, 3 vs 2).
- [pass, with finding 1] Repeated reads in `revealed` and `ended` leave `version` and `drinks` unchanged. The locked tally is pinned as a precondition (revealed 1,1,0,0, so a lock-on-read would change it).
- [pass] No production file changed: `git diff --stat origin/main...HEAD` shows only the two test files. No pre-existing test assertion changed (the diff only appends to `service.test.ts`).
- [pass] No INVARIANTS.md regressions (below).

Chore check: no behavior the owner sees changes and no pre-existing assertion changes. Holds.

## Invariants touched

- No answer shown before the reveal: holds. Only tests changed. The answering cases render only the viewer's own `myAnswer`.
- Room password gates the room: holds. No production change, and the test confirms the join form shows without a stored session.
- Prompts stay hidden until played: holds (no production change).
- One server-side matching function: holds (no production change; no client comparison added).

spec-checklist: Contracts, Scope, Naming, and the four Game rules items were checked; all hold. Names in the tests (`PlayerView.drinks`, `fetchRoomState`, `saveSession`, `getRoomView`, `GameDeps`) match the code at the tip and design M2 (criteria map M2.5). Design M2.5 names `room-screen.test.tsx`; the ticket moves the tests to a sibling file for a stated reason (that file mocks the hook and session modules), so this is not a contract finding.

## Lint

`npm run lint && npm run typecheck` in the scratch (after `npm ci`): clean.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## Non-blocking notes

- `room-rejoin.test.tsx:97-103` (`renderScreen`, `passwordField`) repeats `room-screen.test.tsx:59-70`. Sharing them would mean moving them into `room-view-fixture.ts` and editing the existing test, which this ticket rules out. Left as is.
- `service.test.ts:2209-2232`: `roomAt` plays round 0 inline instead of using `pizzaRound` (`service.test.ts:1801`). `pizzaRound` takes a `ReviewRoom` and the ticket prescribes `roundRoom`, so the inline answers are fine. The local `drinks` helper mirrors `drinksFor` (`service.test.ts:1815`) with a fourth player, which follows the sibling pattern.
- `answering` in the service table has no write-on-read check. The ticket asks for that only in `revealed` and `ended`.

## Checks run

- Ran the two new test groups once (`vitest run ... -t 'stored session|fresh request'`): 9 passed.
- UI inspection: not run. The diff changes no UI (tests only).
- REPO.md Review checklist: the Every diff items do not apply to a test-only diff with no Next.js API use and no `"use client"` file. App UI: no new game state; answer matching is not touched.

## Coverage

Reviewed:
- `src/components/room/room-rejoin.test.tsx` (all of it).
- `src/lib/game/service.test.ts`: the new describe, plus the helpers it uses (lines 55-123 and 576-653, `drinksOf` at 1797).
- Against: `room-screen.tsx`, `room-view-fixture.ts`, `session.ts`, `memory.ts` (`getRoom` and `swapRoom`), `service.ts` (`getRoomView`), `round-view.tsx`, `reveal-view.tsx`, and the siblings `room-screen.test.tsx` and `use-room-state.test.tsx`.

LESSONS.md has no entries. `REPO.md` `exemplars` is empty. No `REVIEW.md` exists at the repo root. No LSP was used.
