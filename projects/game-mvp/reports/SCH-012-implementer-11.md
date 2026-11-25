# SCH-012 implementer report (11): Rework 1

## Summary

- Ticket: SCH-012, the room state polling hook. This is a corrective pass for `## Rework 1` (review-10, finding 1).
- Branch: `sch-012-room-state-polling-hook`, base `origin/main` (1d0cc14).
- Tip: `41ca4256d2e4b365b6939230db77623cbf2d3e58`. That is one new commit on top of 127ccd3. Nothing was pushed.
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-012-room-state-polling-hook`.
- `checkout.sh task` reused the checkout at 127ccd3 and the tip did not move.
  - The checkout has no `origin/sch-012-room-state-polling-hook` ref, so the own-commit check was skipped under its Skips rule.
- Both Required-fixes boxes are ticked in the ticket.
- Status: **needs_review**.

## Fix

The hook now replaces its stored state whenever the key changes, using React's adjust-state-in-render pattern. It no longer only masks the old state. In `src/lib/client/use-room-state.ts`, `useRoomState`, the old lines 193-194:

```ts
  const snapshot = state.key === key ? state.snapshot : INITIAL;
  return { ...snapshot, applyView, refresh };
```

became:

```ts
  if (state.key !== key) setState({ key, snapshot: INITIAL });
  return { ...state.snapshot, applyView, refresh };
```

- React re-runs the component at once when `setState` is called during render, and it discards that render's output. So the caller never sees the stale snapshot.
- Each key change writes `{ key, snapshot: INITIAL }`. Going A to B to A now ends with A's fresh-mount state, not A's old snapshot.
- If a publish from an old poller lands before the effect cleanup, it sets `state.key` to the old key. The next render then resets it again.
- No other code changed.
- Lint, including the react-hooks rules, accepts the conditional setState in render.
- Running the hook's tests printed no React warning (grep for warn, error and "cannot update" found 0 matches).

## Files touched

- `src/lib/client/use-room-state.ts`: the reset above (2 lines).
- `src/lib/client/use-room-state.test.tsx`: one new 2-row lifecycle test (lines 480-494).

## Tests

New test: `lifecycle > returning to the first target after a %s change resets as a fresh mount`. It has two rows: `roomId` (away = `OTHER_ROOM`) and `credential` (away = `PLAYER`). Each row:
- settles A's mount call with `answeringView(T0 + 60_000, 7000)`;
- then settles a tick with `network_error`;
- asserts the precondition: `error` is `network_error`, `clockOffsetMs` is 7000, and `view.phase` is `answering`;
- re-renders to the away target, then back to `ROOM`/`HOST` while the away call is still pending;
- asserts there are 4 calls and that the hook shows `{ view: null, error: null, clockOffsetMs: 0 }`.

It encodes Scope's Lifecycle rule: a key change resets exactly as a fresh mount does, including a return to an earlier key.

I added the `network_error` step beyond the row review sketched, so that the `error: null` part of the final assertion can fail.

Results:
- `npx vitest run src/lib/client/use-room-state`: 2 files, 45 tests passed.
- `npm test`: 15 files, 395 tests passed.

No acceptance spec was added or edited (`acceptanceHarness` is empty).

## Pre-existing tests edited

None. The new test was added; no existing row or assertion was changed.

## Doc claims

- Commit message body: "The stored state kept the previous target's snapshot and only hid it while the key differed, so switching away and back showed the old view, error, and clock offset. Replace the stored state on every key change instead."
  - The first sentence is true of 127ccd3's line 193, as review-10 reproduced and break B1 below shows.
  - The second is true of the new `if (state.key !== key) setState({ key, snapshot: INITIAL })` in `useRoomState`.
- No code comments were added.

## Pinned outputs

None.

## Mutation checks

Setup:
- The checks ran in the scratch `mutate-SCH-012`, created with `checkout.sh scratch ... mutate-SCH-012 sch-012-room-state-polling-hook sch-012-room-state-polling-hook` at 41ca425.
- Provisioning: `npm ci` through `run.sh`. Codegen and acceptance setup are not configured.

Tree records:
- `tree-record.sh` on the task checkout before the scratch: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- After `checkout.sh remove`: empty listing, same hash. The two records match.
- The task tree was clean and committed, so nothing needed copying.

Method:
- Each break was made with Edit in the scratch's `src/lib/client/use-room-state.ts`.
- The new test was run through a small JSON-reporter summarizer (`.mut/summ.mjs` in the scratch, removed with it), which prints each row's status and the failing line.
- After each break: `git checkout -- src/lib/client/use-room-state.ts && git diff --exit-code`, which printed CLEAN every time.
- After the last reset, the whole test file passed in the scratch (44 tests).

| Break (production edit) | Item | Failed check |
|---|---|---|
| B1: put back the old key-only masking (`const snapshot = state.key === key ? state.snapshot : INITIAL`, no reset); this reproduces 127ccd3 | both rows | :493 the final `toMatchObject({ view: null, error: null, clockOffsetMs: 0 })`. It received A's view, `network_error` and 7000. |
| B2: effect deps `[]` (the effect runs once) | both rows | :492 `toHaveLength(4)`, which got 2 |
| B3: a transient failure does not set `error` (`update({})`) | both rows | :488, the precondition `error: "network_error"` |
| B4: a success sets `view: null` | both rows | :489, `view?.phase` was undefined |
| B5: rejected alternative, where only `roomId` keys the reset (`key = JSON.stringify([roomId])`, deps `[key, roomId]`) | the credential row | :492, which got 2 calls. The roomId row passes under this break, as it should. |

- Every added assertion (:488, :489, :492, :493) and both rows are failed by at least one break on their own line.
- The stated choice is reset versus mask. B1 is that alternative, written as working code; it is the pre-fix logic.

## Codegen, build, lint

- Codegen: not configured.
- `npm run build`: passed. It needed `fonts.googleapis.com` and `fonts.gstatic.com` allowed.
- `npm run lint && npm run typecheck`: 0 issues.
- `npm test`: 395 passed.
- `git diff --stat origin/main` shows only the 3 ticket files, and the tree is clean.

## Invariants

- Room password gates the room: upheld. The only read path is still `fetchRoomState` with the session credential.
- One server-side matching function: upheld. There is no comparison or normalization.
- Prompts stay hidden until played: upheld. The hook stores only the server's `RoomView`.
- No answer shown before the reveal: not applicable (no UI).

## Unverified assumptions added

None.

## Out-of-scope findings

None new.

## Status

needs_review
