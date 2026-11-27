# SCH-039 ticket author (report 2, re-spec 1)

File: `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-039-playwright-acceptance-harness.md`

## Summary

"Add Playwright and a minimal room-page acceptance harness": a Chore in web-app, standalone, risk `standard`, about 90 lines (none of it business logic), no dependencies. Code was read at `origin/main`. Spec-gate 2's three gaps are folded in:

1. **Spec can fail on a store mismatch.** `RoomGate` (`src/components/room/room-screen.tsx`) shows `JoinForm` for any well-formed id when there is no stored session. Because of that, the spec now joins through the UI after the API create, then asserts the post-join lobby (`LobbyView` shows the joined name and the join form is gone). Reaching the lobby takes `POST /join` plus the `GET /state` poll, and both read the store the create call wrote. A missing room shows `JoinForm`'s error instead. Criterion 2 was rewritten to say this, and the implementer's mutation check covers it (for example, joining a well-formed id the create call did not return). The 375x667 overflow check now runs on the join form and on the post-join view.
2. **Criterion 4 now has a check.** The implementer runs the suite once with all four store variables set in the shell to an unreachable URL and a dummy token, and records that it passes. Scope and the criterion both require `webServer.reuseExistingServer: false`.
3. **New Unverified assumptions:**
   - `webServer.env` is merged over the inherited env, so empty strings override the shell's values.
   - `@next/env` does not re-fill a variable that is already present but empty. This matters because `.env*` is gitignored and may hold the store variables; `storeEnv()` uses `||`.
   - `next dev` refuses a second instance in the same project directory.
   - The store is shared across the create, join, and state handlers.

Non-blocking notes folded in:
- The README section says to stop a running `npm run dev` first and that the harness boots its own server, on its own port, with the in-memory store. It also mentions the `--with-deps` variant for CI, fresh Linux, or WSL.
- The config uses a fixed port other than 3000, so README's "Open http://localhost:3000" stays true.

The "Docs made untrue" line was re-checked against README.md and AGENTS.md (there is no `docs/`): no statement becomes untrue. The test search found no unit test that pins scripts, the Vitest config, `.gitignore`, or a port.

Criteria changed (tagged respec 1): 2, 3, 4, and 7 (README). On merge is unchanged except that acceptanceHarness now mentions the config's own port.

## Lint

ticket-lint `--spec` first reported two errors, both fixed:
- `Invariants` was missing "No answer shown before the reveal". Scope now points at `src/components/room/*` for reading, so the entry is listed (still no `src/**` change).
- The spec path is now marked "(new)".

The re-run printed no errors or warnings. The self-check (items 1-15, 17) is skipped because the ticket is `standard`; spec-gate runs it. The searches behind items 2, 11 and 17 were done: tests, README/AGENTS.md, and no rule exceptions.

## Diagrams

None: single-component change outside the core control loop.

## Open questions

none

## Overlap

None with open tickets (SCH-037 and SCH-038 touch nothing here).

## Checkouts

No scratch checkout made; all reads were via `git show origin/main:<path>`.
