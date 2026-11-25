# SCH-012 review (12)

- Branch: `sch-012-room-state-polling-hook`, tip `41ca4256d2e4b365b6939230db77623cbf2d3e58`, base `origin/main`.
- Mode: delta from the bounced tip 127ccd3 (review-10). The manager asked for the full gate on the changed hook, so I re-read `use-room-state.ts` end to end, not just the 2-line delta.
- Scratch: `worktrees/review-sch-012-room-state-polling-hook`, removed after this report.
- Delta (`git diff 127ccd3..HEAD`): `use-room-state.ts` changed 2 lines at :193-194. `use-room-state.test.tsx` gained one 2-row `it.each` at :480-494 and changed nothing else. The whole branch is still the same 3 files.

## Verdict: APPROVE

## Blocking findings

None.

## Rework 1 Required fixes

1. Replace the stored state on every key change: **landed**. `use-room-state.ts:193` now reads `if (state.key !== key) setState({ key, snapshot: INITIAL });`, which is the form review-10 suggested, and :194 returns `state.snapshot`. Traced:
   - A to B to A with B pending. Render B resets the state to `{B, INITIAL}`, and render A resets it to `{A, INITIAL}`. The caller sees `null` / `null` / `0`.
   - A render-phase `setState` makes React throw away that render's output and re-render before commit, so the stale `state.snapshot` returned at :194 on the resetting pass is never committed. `renderHook` also sets `result.current` in an effect, so the test reads only committed values.
   - No loop: after the reset `state.key === key`.
   - An old poller's publish that lands between the commit and the effect cleanup writes the old key, and the next render resets it again. After cleanup, `settle` returns early on `disposed` (:75).
   - The new poller's publishes carry the current key and only start in the effect, after the render-phase reset, so the reset never drops one of them.
2. Lifecycle row plus a recorded break: **landed**.
   - Test :480-494 has rows for `roomId` (away `OTHER_ROOM`) and credential (away `PLAYER`). Each row settles A with offset 7000 and adds a `network_error` tick, so the `error` part of the final assertion can fail.
   - It checks the precondition at :488-489, switches away and back while the away call is pending, then asserts 4 calls (:492) and `{ view: null, error: null, clockOffsetMs: 0 }` (:493).
   - implementer-11's break B1 restores the 127ccd3 masking and fails :493 in both rows.

## Spec gaps

None.

## Acceptance criteria

| Criterion | Verdict | Evidence |
|---|---|---|
| Names, five members, typegen+tsc, lint, test; identity test | pass | Exports unchanged (:10-16, :168). In the scratch, `npm run lint` and `npm run typecheck` (`next typegen && tsc --noEmit`) are clean and `npm test` passes 15 files, 395 tests. Identity test :113-121 is unchanged. |
| (respec 1) Cadence | pass | Unchanged from review-10 (test :124-169; code :135-148). |
| Overlap | pass | Unchanged (test :172-176; :118). |
| (respec 2) refresh | pass | Unchanged (test :179-222). |
| (respec 3) Ordering | pass | Unchanged (test :225-299; :77-81 compares before the terminal stop, and :153 numbers `applyView`). |
| (respec 1) applyView side effects | pass | Unchanged (test :301-316). |
| (respec 1) Deadline | pass | Unchanged (test :318-377; :99-114). |
| (respec 2) Failure | pass | Unchanged (test :379-432; :127-133). |
| (respec 2) Lifecycle | pass | The listed cases are still covered at test :435-478 and :496-528. Scope's "resets exactly as a fresh mount" rule now also holds when the key returns to an earlier value (:193, test :480-494). The "raises no warning" part is still unasserted, as in review-10. React 19 does not warn on setState after unmount, and the code publishes nothing after dispose. Running the hook's test files printed nothing matching warn, error, or "cannot update" (0 matches). |
| (respec 1) Import test | pass | `use-room-state.imports.test.ts` is unchanged; implementer-9's M82 still covers it. |
| No INVARIANTS.md regressions | pass | See Invariants. |

## Invariants

- **Room password gates the room** (`src/lib/**`): holds. The only read is still `fetchRoomState(roomId, session)` (:66), with the credential rebuilt from the session (:176-179). The delta adds no read path.
- **One server-side matching function** (`src/**`): holds. Nothing compares or normalizes answers.
- **Prompts stay hidden until played** (`src/**`): holds. The hook stores only the server's `RoomView`.
- **No answer shown before the reveal**: not touched (no UI).

## Contract checks

- spec-checklist: the names are unchanged and match CONTEXT and the design. Nothing is out of scope. No constants were invented. No route or action was added.
- Scope: no change to `api.ts`, `session.ts`, `vitest.config.mts`, `src/lib/game/**`, or `src/lib/store/**`. The imports are unchanged.
- Pre-existing tests edited: none. Only test :480-494 was added.
- Mutation record (implementer-11):
  - B1 fails :493 in both rows.
  - B2 fails :492.
  - B3 fails :488.
  - B4 fails :489.
  - B5 is the rejected alternative, a reset keyed on `roomId` only. It fails :492 in the credential row.

  Every assertion and both rows have a failing break on their own line. The test-file diff across the whole branch is unchanged apart from this addition, so review-10's check of every other test against the Bar still stands.
- Doc claims: the commit message body is true. Its first sentence matches 127ccd3:193 and its second matches :193 now. No code comments were added.

## Linter

`npm run lint && npm run typecheck`: 0 issues. The react-hooks rules accept the conditional setState in render.

## Review bot

None: `REPO.md` has no `reviewBot` block.

## Conventions

- The reset uses React's documented pattern for adjusting state when a prop changes. It is what review-10 directed.
- The new test follows the neighbouring lifecycle `it.each` at :457-478, using `Props` rows and the `setup`/`settle`/`advanceTo` helpers.
- No REVIEW.md. LESSONS.md has no entries.

## Correctness

- I re-traced the whole hook after the change. `start`/`request`/`settle`, the follow-up, the terminal discard, the deadline schedule, visibility, and dispose are all unchanged and still check out.
- The delta touches only how state reaches the caller. It does not touch the poller.

## REPO.md review checklist

- **Every diff**: no Next.js API is used, no component reads request data, and no `"use client"` file was added.
- **App UI**: not touched.
- **Shared code**: `next.config.ts` is unchanged.

## UI inspection

Not run: the diff has no UI.

## Non-blocking notes

- Test :480-494 asserts the call count but not that `calls[3]` targets `ROOM`/`HOST`. The neighbouring test at :471 checks the target. It is not needed for the reset claim the name makes.
- The setup at test :484-487 repeats :462-465 (settle answering at offset 7000, tick, `network_error`). That is two blocks, below the three-block threshold. A small `settleAnsweringThenError()` helper would remove the repetition.
- Carried over from review-10, unchanged: `applyView` compares `roomId` exactly. The hook assumes `fetchRoomState` never rejects. One addition: an `applyView` call made in the window between a credential-change commit and the effect cleanup goes to the old poller and is then reset away. A consumer only calls it from an event handler after a submit or advance, so this is unreachable in practice.

## Coverage

- Reviewed in full: `src/lib/client/use-room-state.ts` (195 lines) and the delta in `use-room-state.test.tsx`. I re-read the whole test file for context.
- Read: review-10, implementer-11, the ticket, REPO.md, CONTEXT.md, INVARIANTS.md, spec-checklist.md, and LESSONS.md.
- Ran in the scratch: `npm ci`, lint, typecheck, `npm test`, and the hook's test files with their output grepped for warnings.
- Not run, per instructions: mutations, acceptance, and browser tests.
