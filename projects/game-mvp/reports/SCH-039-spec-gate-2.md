# SCH-039 spec gate (report 2)

**Verdict: NEEDS_SPEC**

ticket-lint printed no errors or warnings. Code read at `origin/main`.

## Gaps

1. **Correct as written / Testable criteria (item 13, 2) - the spec cannot detect the failure the ticket says it detects.**
   Scope opens `/r/<roomId>` in a fresh browser context and asserts the join form. In `src/components/room/room-screen.tsx`, `RoomGate` calls `loadSession(roomId)`. With no stored session it goes straight to `{ kind: "join" }` and never polls `/api/rooms/<id>/state`. A fresh context therefore shows the join form for any well-formed id, including a room that does not exist. "Room not found" appears only for a malformed id, or after an active session's poll returns `room_not_found`.
   - Acceptance criterion 2 ("fails if `/r/<id>` renders 'Room not found' or the create call is not made against the same store the page reads") cannot hold. No setup makes the spec fail on a store mismatch, and the room-not-found case is unreachable.
   - The Unverified-assumption "store shared between the create-room route handler and the room page's state polling" is never exercised either.
   - Proposed fix (not mechanical, it changes the spec's behavior): after creating the room via `request`, the spec joins through the UI (fill password and name, submit) and asserts the post-join room view renders. A join and the following state poll then read the room the create call wrote. Criterion 2 becomes "the spec fails when the join does not reach the room view because the room is missing from the store the page reads". Keep the 375x667 no-overflow check, taken on the join form and again on the post-join view.

2. **Testable criteria (item 2) - criterion 4 has no observable check.**
   "The web server runs against the in-memory store even when the store env vars are set in the invoking shell" names no test or check. Proposed fix: state that the implementer runs the suite once with all four variables set to an unreachable URL and token in the shell, and records that it passes (which proves a blank env wins). Also require `webServer.reuseExistingServer` to be `false`, because a reused server would bypass the blanking. Neither is in Scope today.

3. **Unverified assumptions (item 15) - Playwright's env handling is not listed.**
   The blanking relies on Playwright's `webServer.env` overriding inherited variables with empty strings, and on Next's `.env*` loading not re-filling them. `storeEnv()` uses `||`, so an empty string is treated as unset. This is a library and platform behavior only a real run shows. Proposed fix: add it to `Unverified assumptions`. The `Unverified assumptions` line is also the place to note that `next dev` refuses a second instance on the same project directory (Next's dev lock).

## Notes (non-blocking)

- Chromium launch in a WSL or CI environment may need system libraries; the README's `--with-deps` variant is already in Scope.
- The README step should say to stop any running `npm run dev` first, since `next dev` locks the project's `.next/dev` directory. The ticket's "no dev server running" wording covers this only for the acceptance run, not for README readers.
- Choose a port other than 3000 for the config so it does not collide with a developer's dev server. The README's "Open http://localhost:3000" stays true.
- Checked and fine: the existing files named in Scope exist, including `vitest.config.mts` with `configDefaults.exclude`, `getRoomStore`, and `CreateRoomRequestSchema`. `tsconfig.json` includes `**/*.ts`. ESLint ignores only `.claude/**` and the Next outputs. Risk `standard` is right (no `src/**` change, `criticalPaths` is empty). On merge is well formed. No overlap with other open tickets. No rule exceptions. No input validation added.
