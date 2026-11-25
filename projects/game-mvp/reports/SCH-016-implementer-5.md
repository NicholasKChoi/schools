# SCH-016 implementer report (5)

- Ticket SCH-016, branch `sch-016-room-screen`, tip `36c9be1ec40b7a877f261b11d69e5c33096ec1df` (one commit on `origin/main` 999f472), checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-016-room-screen`.
- Status: needs_review.
- All dependencies (SCH-004, 008, 012, 014) were already on `origin/main`; branched from it.

## Files touched
- `src/app/r/[roomId]/page.tsx`: server page; `<Suspense>` around a component that awaits `params`, renders `RoomScreen`.
- `src/components/room/room-screen.tsx`: `RoomScreen` (lowercases id once; pattern check; keyed `RoomGate` that reads the session in an effect; `ActiveRoom` holds the hook; terminal-error effect; banner; phase switch incl. ended).
- `src/components/room/join-form.tsx`: `JoinForm`.
- `src/components/room/lobby-view.tsx`: `LobbyView` plus private `RoomLink` (client-built link, Copy).
- `src/components/room/player-list.tsx`: `PlayerList`.
- `src/components/room/room-view-fixture.ts`: shared `makeRoomView` / `makePlayers` / `ROOM_ID` for the tests.
- `join-form.test.tsx`, `lobby-view.test.tsx`, `player-list.test.tsx`, `room-screen.test.tsx`: unit tests.

## Tests
- Full suite: 29 files, 658 passed, 58 skipped (pre-existing skips). The four new files plus the fixture add 4 test files.
- Encoded: bad-id and lowercasing, room-change re-read, no-session/session/SSR timing, terminal errors (clear once, next screen, hook unmounted by call count), join-then-poll order, reconnecting banner, phase table, JoinForm validation/submit rows, LobbyView list/roles/link/copy, PlayerList order/no secrets.
- No acceptance spec written (no harness; no criterion names one).
- No pre-existing test edited.

## Doc claims (comments added)
- `room-screen.tsx:RoomGate`: "localStorage exists only in the browser, so reading it during render would not match the server HTML." True: the read is in a `useEffect`; the `renderToString` test shows `loadSession` is not called on a server render. The following `eslint-disable-next-line react-hooks/set-state-in-effect` is needed because that rule flags the setState after the read.

## Pinned outputs
None.

## Mutation checks
Run in scratch `mutate-SCH-016` (branch `sch-016-room-screen` at base, files copied in and committed there; `npm ci --cache $TMPDIR/npmcache --prefer-offline` run in the scratch, no codegen/acceptanceSetup set). Each break was reset with `git checkout -- src` and `git diff --exit-code` clean (every run printed reset_clean=True), then the scratch removed. `tree-record.sh` before: listing of the 10 untracked files, hash `3bab206a...`. After: same listing, hash `47557f24...`. The hashes differ because I edited two test files after the first record (renamed a test title in `room-screen.test.tsx`, deleted one assertion in `lobby-view.test.tsx`) and copied them into the scratch before the later breaks; the listing is identical and no break touched the task checkout.

Broken in `room-screen.tsx` (test file `room-screen.test.tsx`; each failed on its own check):
- A1 pattern tested on raw id (rejected alternative for "lowercased before pattern"): lowercased-id tests fail (valid upper-case id shows not-found).
- A2 raw id passed to `RoomGate`: the three lowercased-id tests (hook/link, join+save, clear) fail.
- A3 `key={roomId}` removed: room-change test fails (hook called with new id and old session).
- A4 session read in a state initializer: SSR timing test and terminal rows fail.
- A6 `clearSession` dropped; A7 `onTerminal` dropped; A8 unauthorized goes to not-found; A9 room_not_found goes to JoinForm: terminal rows fail as expected.
- A10 banner dropped; A11 transient error drops view; A12 any error treated as terminal; A13 no-view + error shows loading: reconnecting tests fail.
- A14 answering/revealed swapped; A15 "Game over" heading removed; A16 home link removed; A17 ended renders lobby: phase table rows fail.
- A18 polling started without a session; A19 join callback ignored: no-session and join-then-poll tests fail.

Broken in `join-form.tsx` (`join-form.test.tsx`): B1 autoFocus removed; B2 maxLength removed; B3 empty-password check removed; B4 name rule replaced by `trim() === ""` (rejected alternative to `normalizeName`; the over-limit row fails alone); B5 name check removed; B6 name trimmed before send; B7 password trimmed; B8 in-flight guard removed; B9 button never disabled; B10 button stays disabled after failure; B11 failure clears inputs; B12 focus targets swapped; B13 focus always password on failure; B14 callback before `saveSession`; B15/B16 invalid-input focus always name/password; B17 request sent for invalid input; B18 wrong session fields; B19 message moved below the button. Each failed the matching row/test.

Broken in `lobby-view.tsx` (`lobby-view.test.tsx`): C1 host content for players; C2 stale count; C3 wrong prompt count; C4 link from `host` not `origin`; C5 Copy writes the wrong text; C6 no catch around clipboard; C7 "Copied" never set; C8 failure hint dropped; C9 link rebuilt from upper-cased id; C10 host controls hidden; C11 host heading/link for players; C12 waiting text for host. All failed their intended assertion.

Broken in `player-list.tsx`: D1 sorted (`player-list.test.tsx` order test); D2 "you" on every row, D3 label dropped (`lobby-view.test.tsx`); D4 id rendered, D5 empty list renders nothing, D6 whole view JSON rendered, D7 token rendered (`player-list.test.tsx`).

Deleted or renamed because no break could fail them:
- Deleted the "no Start game button for a player" assertion in `lobby-view.test.tsx` (HostControls cannot render for a player, so no lobby-view break fails it) and two stale-view assertions in the terminal test (the host-viewer text they checked never rendered).
- A5 (removing the `if (terminal !== null) return null;` guard in `ActiveRoom`) leaves every test passing: the guard only affects one transient render before the effect unmounts, which `act` flushes. I kept the guard (prevents a one-frame stale view or "Reconnecting" flash) and renamed the test from "drops the stale view" to "shows the next screen, and stops the hook" so its name claims only what a break can fail. The guard itself is untested.
- `PlayerList` secret-strings: the `password`/`hostToken` extras share one assertion loop with `token`; only D7 (token) was isolated, the other two strings are not individually broken.

## Codegen, build, lint
- `codegen` is not set. `npm run lint` (eslint) clean; `npm run typecheck` (`next typegen && tsc --noEmit`) clean; `npm run build` passes with `/r/[roomId]` shown as Partial Prerender (no request-data-outside-Suspense error; no server-only import error from the client components).
- Setup note: `npm ci` needed `--cache $TMPDIR/npmcache` because `~/.npm/_cacache` is read-only in the sandbox.
- Build warns that Next ignored the repo-root `package-lock.json` outside the checkout (checkout lives inside the main repo); unrelated to the change.

## Invariant check
- No answer shown before the reveal: lobby and screen render no answer text; phase views are SCH-014's.
- One server-side matching function / Prompts hidden: no comparison, no prompt list; `RoomView` passed through unchanged.
- Room password gates the room: password sent only in the join request; session cleared on `unauthorized`; no `src/lib/**` or route handler touched.

## Unverified assumptions
- No new ones beyond those already on the ticket. The tests stub `navigator.clipboard` with `vi.stubGlobal("navigator", ...)` (replaces jsdom's whole `navigator` object, which the ticket's clipboard assumption already covers).

## Out-of-scope findings
- None. Note for review: `react-hooks/set-state-in-effect` (eslint-config-next) forbids the post-mount session read as a plain effect; I used a targeted disable with a comment rather than a lazy initializer, because the ticket forbids reading the session in a state initializer.

## Status
needs_review
