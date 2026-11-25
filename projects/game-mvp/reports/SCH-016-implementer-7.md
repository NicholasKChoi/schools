# SCH-016 implementer 7 (Rework 1)

- Ticket SCH-016, branch `sch-016-room-screen`, tip `036f7ab1b9ab052d4f0573c166d3ac09b2d46d18` (was 36c9be1), checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-016-room-screen`.
- Status: needs_review.
- The branch had no `origin/sch-016-room-screen` ref, so the own-commit check was skipped. `checkout.sh task` printed "reused" at the same tip.

## Files touched
- `src/components/room/room-screen.test.tsx`: two edits. Production code is unchanged.

## Required fixes
- [x] reconnecting rows: `expect(start.disabled).toBe(false)` became `expect(start.matches(":disabled")).toBe(false)`. Precondition: the view has 2 players, which is at least `MIN_PLAYERS_TO_START`.
- [x] Deleted `expect(joinMock).not.toHaveBeenCalled()` from the bad-id rows.
- [x] One failing break per item (see Mutation checks).
- [x] `player-list.test.tsx` strings kept, with a break for each.
- [x] Production code unchanged.

## Tests run
- `npm run lint` clean, `npm run typecheck` clean.
- `npm test`: 29 files, 658 passed, 58 skipped.
- `npx vitest run src/components/room`: 8 files, 95 tests passed.
- `npm run build` was not re-run. No production file changed since review's passing build.
- No acceptance spec was added or edited. No Bug regression applies.

## Pre-existing tests edited
- `room-screen.test.tsx` "keeps the view and shows a banner on ..." (rows `store_unavailable` and `network_error`): the assertion now uses `matches(":disabled")`. The Rework 1 checklist allows it.
- `room-screen.test.tsx` bad-id `it.each`: removed the `joinMock` assertion. The Rework 1 checklist allows it.

## Doc claims
None added or changed.

## Pinned outputs
None.

## Mutation checks
- Ran in scratch `mutate-sch-016`. Provisioning was `npm ci --cache $TMPDIR/npmcache`, because the default npm cache is on a read-only file system. Codegen is unset. The scratch held the task checkout's modified test, committed in the scratch.
- `tree-record.sh` on the task checkout before the scratch and after its removal gave the same output: ` M src/components/room/room-screen.test.tsx`, `hash 36c14996c8626e072b183d7332ce643dd1bc18a5`.
- Baseline in the scratch: 95 passed.
- Each break was reset with `git checkout -- <file>`, and `git diff --exit-code` returned 0 each time.
- Test lines below are the post-edit numbers (one line less than review's, after the deleted line 88).

| # | Break | Item | Failed on |
|---|---|---|---|
| 1 | `room-screen.tsx:103` wrap `<PhaseView>` in `<fieldset disabled={error !== null}>` | reconnecting rows, `matches(":disabled")` | `room-screen.test.tsx:232`, "expected true to be false", both rows. Before the break it is false. |
| 2 | `room-screen.tsx:41` regex `/^[a-z0-9]{10}$/` | bad-id rows "outside the alphabet" and "a zero" | `:84` "Room not found" missing, those two rows only |
| 3 | `room-screen.tsx:41` regex `/^[a-hjkmnp-z2-9]+$/` | bad-id rows "too short" and "too long" | `:84`, those two rows only |
| 4 | `room-screen.tsx:85` `useRoomState(roomId.toUpperCase(), session)` | "every hook call gets the lowercased id" | `:102` expected 'K3M7PQ2XYA' to be 'k3m7pq2xya'. Room-change, polls-with-id, and join-then-poll tests also fail. |
| 5 | `lobby-view.tsx:23` `<RoomLink roomId={roomId.toUpperCase()} />` | room link shows the lowercased id | `:103` link text not found. Only this test fails. |
| 6 | `join-form.tsx:57` `saveSession(roomId.toUpperCase(), session)` | `saveSession` gets the lowercased id | `:119` expected 'K3M7PQ2XYA' to be 'k3m7pq2xya'. Join-then-poll also fails. |
| 7 | `room-screen.tsx:42` drop `key={roomId}` and effect deps `[]` | room change re-reads the session | `:141` `loadMock` last call is not the new id. Only this test fails. |
| 8 | `PhaseView` `case "lobby"` renders `RevealView` | the `lobby` phase row | "maps lobby to the lobby" fails at `:288`, "Start game" not found. The lowercased-id test and the reconnecting rows also fail. |
| 9 | remove the `join-name-error` `<p>`, keeping the aria attributes | inline error text for the two name rows | `join-form.test.tsx:79` `.toMatch()` got undefined. Whitespace and over-limit rows fail. |
| 10 | remove the `join-password-error` `<p>` | inline error text for the password row | `:79`, the empty-password row only |
| 11 | `handleSubmit` moved from `<form onSubmit>` to the button `onClick` | the "on Enter" case | `:92` expected 2 calls, got 1 |
| 12 | `join-form.tsx:51` accept `room_full` as ok: save, `onJoined`, then fall through to the error message | no save or callback on failure | `:161` `saveMock` called once, on the `room_full` row. The message check at `:154` still passes in this form of the break, so `:161` is the first failure. |
| 13 | `player-list.tsx` also renders `(view as any).password` | the `password-secret-value` string | `player-list.test.tsx:38` expected not to contain 'password-secret-value' |
| 14 | `player-list.tsx` also renders `(view as any).hostToken` | the `host-secret-value` string | `:38` expected not to contain 'host-secret-value' |

- Stated choice "lowercased, not raw": breaks 4, 5, and 6 are the raw-id alternative. Break 2 is the alternative of testing the pattern in a narrower alphabet.
- Break 12's first form (accepting `room_full` without setting the message) failed earlier, at the message check `:154`, so I reworked it to the form above, which fails at `:161`.
- Tooling note: a plain `npm ci` in the sandbox fails with EROFS on `~/.npm/_cacache`. A `--cache` under `$TMPDIR` works.

## Codegen, build, lint
- Codegen: none set. Lint and typecheck: clean. Build: not re-run.

## Invariant check
Production code is unchanged, so every invariant holds as in the review.

## Unverified assumptions added
None.

## Out-of-scope findings
None new. Review's non-blocking notes stand (the phase "table" is four `it` blocks and the rows share player names).
