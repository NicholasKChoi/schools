# SCH-016 review 8 (Rework 1 re-review)

- Branch `sch-016-room-screen`, tip `036f7ab1b9ab052d4f0573c166d3ac09b2d46d18`, base `origin/main`. Delta mode against the tip I bounced, `36c9be1` (review 6). Since a review dictated the tests in this rework, I checked them in full rather than only checking that the text landed.
- **Verdict: APPROVE.**

## Delta

`git diff 36c9be1..HEAD` touches one file, `src/components/room/room-screen.test.tsx`, with two edits and one commit (`036f7ab`, "test: Tighten room screen tests..."). The commit message has no ticket ids. No production file changed. The whole-branch file list is the same 10 files as in review 6. No test outside the delta was removed or weakened.

## Required fixes (Rework 1)

| Fix | Landed | Evidence |
|-----|--------|----------|
| `:233` assert `start.matches(":disabled")` is false, with 2 players, and record the fieldset break | yes | `room-screen.test.tsx:232` is now `expect(start.matches(":disabled")).toBe(false)`. The view is built with `makePlayers(["Ann", "Bob"])` (2 players, which meets `MIN_PLAYERS_TO_START`). Implementer report 7, break 1: wrapping `<PhaseView>` at `room-screen.tsx:103` in `<fieldset disabled={error !== null}>` fails `:232` with "expected true to be false" on both rows. It is false before the break and true after. |
| `:88` delete the `joinMock` line | yes | The line is removed. `joinMock` is still used at `:109`, `:118`, and `:171`, so lint is clean. |
| One failing break per item | yes | Report 7, breaks 2-12. I checked each line it cites against the post-edit file. Bad-id rows: breaks 2 and 3 fail `:84` ("Room not found"). The narrowed regexes let those ids through to `RoomGate`, and the default `loadMock` host session keeps the not-found text from rendering. Hook id: break 4 fails `:102`. Link: break 5 fails `:103`. `saveSession` id: break 6 fails `:119`. Room-change re-read: break 7 (drop the key, deps `[]`) fails `:141`. Lobby row: break 8 fails `:288`. Inline error `<p>` blocks: breaks 9 and 10 fail `join-form.test.tsx:79`. "On Enter": break 11 fails `:92`. No save on failure: break 12 fails `:161` on the `room_full` row. Each break is the one the ticket prescribed, and each fails on the item's own assertion. |
| `player-list.test.tsx:35-36` breaks or drop | yes (kept, breaks recorded) | Breaks 13 and 14 render `(view as any).password` and `(view as any).hostToken`. Each fails the `not.toContain` at `:38` on its own string, in the loop over the hidden values at `:32-39`. |
| Production code unchanged | yes | The delta is test-only. |

I ran no mutations. Per the gate's rule, the record in `SCH-016-implementer-7.md` is the evidence, and items the bounced review already accepted are still covered by `SCH-016-implementer-5.md`, since neither their tests nor their code changed.

## Blocking findings

None.

## Spec gaps (NEEDS_SPEC)

None.

## Acceptance criteria

Every criterion from review 6 stands. The ones that were blocked there now pass:

| # | Criterion | Verdict | Evidence |
|---|-----------|---------|----------|
| 2 | Bad id test | pass | The `joinMock` line that could not fail is gone. Breaks 2 and 3 are recorded. |
| 3 | Lowercased-id test | pass | Breaks 4, 5, and 6. |
| 4 | Room change test | pass | Break 7. |
| 9 | Reconnecting test | pass | `:232` uses `matches(":disabled")`. Break 1 is recorded. |
| 10 | Phase table test | pass | Break 8 covers the lobby row. |
| 11 | JoinForm input test | pass | Breaks 9, 10, and 11. |
| 12 | JoinForm submit test | pass | Break 12. |
| 15 | PlayerList test | pass | Breaks 13 and 14. |
| 1, 5-8, 13, 14, 16, 17 | as in review 6 | pass | No production change. I re-ran lint, typecheck, and the room tests below. The build was not re-run: no production file changed since review 6's passing build. |

## Invariants touched

The delta has no production code, so every invariant holds as in review 6: no answer before the reveal, one server-side matching function, the password gates the room, and prompts stay hidden.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## UI inspection

Skipped: delta mode, and the delta changes no UI.

## Non-blocking notes

Review 6's notes still stand. The phase "table" is four `it` blocks and its rows share player names; `if (terminal !== null) return null;` has no test; the room page has no `<h1>`; and `JoinForm` has no password `maxLength`.

## Coverage

- I ran these in scratch `review-sch-016-room-screen`, after `npm ci --cache $TMPDIR/npmcache`: `npm run lint` clean, `npm run typecheck` clean, `npx vitest run src/components/room` (8 files, 95 passed).
- I read `room-screen.test.tsx:70-145`, `:215-240`, and `:280-295`, and `player-list.test.tsx:25-40`, to match the record's line numbers.
- No acceptance-test report exists for this ticket, so all tests are the implementer's.
