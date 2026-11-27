# SCH-039: Add Playwright and a minimal room-page acceptance harness

- **Type**: Chore
- **Component**: web-app
- **Milestone**: none
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played (all only because Scope points at `src/lib/store/index.ts` and `src/components/room/*` for reading; no `src/**` file changes)
- **Unverified assumptions**: `next dev` keeps the in-memory room store shared between the create-room, join, and state route handlers (the store sits on `globalThis`, but only a real dev-server run shows it); Playwright's `webServer.env` is merged over the inherited `process.env`, so a key set to an empty string there reaches the server as an empty string, not the shell's value; Next's `.env*` loading (`@next/env`) does not replace a variable already present in the process environment as an empty string, so a developer's `.env.local` holding the store variables does not re-fill them (`storeEnv()` in `src/lib/store/index.ts` uses `||`, so an empty string counts as unset); `next dev` refuses to start a second instance on the same project directory (its `.next` dev lock), so with `reuseExistingServer: false` a run started while `npm run dev` is up fails instead of reusing that server; `npx playwright install chromium` downloads a browser the installed `@playwright/test` version launches
- **LOC estimate**: 90 (playwright.config.ts, one spec, package.json script, vitest exclude, .gitignore, README section; no business logic)
- **Depends on**: none
- **On merge**: REPO.md commands.acceptance: the Playwright run command the ticket adds; REPO.md commands.acceptanceSetup: the browser install command the README documents; REPO.md acceptanceHarness: where the specs live and what they boot (the Playwright config's dev server on its own port with the in-memory store, specs under the directory the ticket picks); REPO.md `# no harness yet` comment on commands.acceptance: delete
- **Source**: retro 2026-11-26 pattern E (`projects/game-mvp/retros/20261126.md`)

## Context

The repo has no browser tooling, so review's UI inspection (which needs the repo's Playwright and an installed browser) never ran in M1 or M2; SCH-035 shipped an end-summary column overlap that review predicted but could not observe. This chore adds Playwright and the smallest acceptance harness so UI inspection and later acceptance specs have something to run. It changes no product behavior.

## Scope

- `package.json`: add `@playwright/test` to `devDependencies` (current stable release, lockfile updated) and a script that runs the Playwright suite (name follows the existing `test`, `redis-test:*` style; example `test:e2e`).
- `playwright.config.ts` (new, repo root): one Chromium project; a `webServer` that boots the app with the existing `dev` script on a fixed port the config owns, not 3000 (so it does not collide with a developer's `npm run dev`; README's "Open http://localhost:3000" stays true), with `reuseExistingServer: false` (a reused server would skip the env blanking), and with the room-store variables (`KV_REST_API_URL`, `KV_REST_API_TOKEN`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) set to empty strings in `webServer.env` so the in-memory store is used even when the shell or a local `.env*` file has them set (`src/lib/store/index.ts` `storeEnv`, `getRoomStore`); the config sets `baseURL` to that port. Specs live in one directory the ticket picks (example `e2e/`).
- One spec (new), example `e2e/room-page.spec.ts`, in a 375x667 viewport:
  - Creates a room by POSTing a valid body to `/api/rooms` through Playwright's `request` (shape per `CreateRoomRequestSchema` in `src/lib/game/schemas.ts`, response `CreateRoomResponse` `{ roomId, hostToken }`).
  - Opens `/r/<roomId>` and asserts the join form is on screen (`RoomGate` in `src/components/room/room-screen.tsx` shows `JoinForm` for a browser with no stored session; the password and name fields), and that the page has no horizontal overflow (document scroll width within the viewport width).
  - Joins through the UI (fills the room password the create call used and a player name, submits) and asserts the post-join room view renders: the join form is gone and the lobby (`LobbyView` in `src/components/room/lobby-view.tsx`, reached after `JoinForm` calls `POST /api/rooms/<id>/join` and `useRoomState` polls `GET /api/rooms/<id>/state`) shows the joined player's name. This is what ties the spec to the store: a fresh browser shows the join form for any well-formed room id, existing or not, so only the join and the following state poll read the room the create call wrote. A join against a room the server's store does not hold shows `JoinForm`'s error and never reaches the lobby.
  - Repeats the no-horizontal-overflow check on the post-join view.
- `vitest.config.mts`: exclude the spec directory from `test.exclude` (alongside `configDefaults.exclude`), because Vitest's default include pattern matches `*.spec.ts` and would load Playwright specs under jsdom. Check `eslint.config.mjs` and `tsconfig.json` (`**/*.ts` is included) so lint and typecheck pass on the new files; add an ignore only if one fails.
- `.gitignore`: Playwright's output directories (test results, HTML report).
- `README.md`: a section under Development that says how to install the browser (the Chromium install command, with the system-dependency variant for a CI runner or a fresh Linux or WSL machine), how to run the suite, that a running `npm run dev` must be stopped first (`next dev` locks the project directory, so the harness's own server cannot start beside it), and that the harness boots its own dev server on its own port with the in-memory store whatever store variables are set. `.github/workflows/ci.yml` stays unchanged: the browser install is documented for CI, not added to the `ci` job (adding it is a separate decision).
- Docs made untrue: none. Search of the code repo's docs (`README.md`, `AGENTS.md`; there is no `docs/`) found no statement the change makes untrue: README's "Run the unit tests with `npm test`" paragraph stays true (unit tests only, given the Vitest exclude), its "Open http://localhost:3000" stays true (the harness uses another port), and its Room store paragraph ("local dev and tests keep rooms in memory") stays true. No doc names a browser or acceptance harness.
- Tests that depend on the change: search of the unit tests found none that pin `package.json` scripts, `.gitignore`, the Vitest config, or a port; the only interaction is Vitest's include pattern, covered by the exclude. Existing tests are unaffected.

**Out of scope:** adding the browser install or e2e run to the `ci` workflow; more specs; changing any `src/**` file; Firefox or WebKit projects; editing `REPO.md` (the manager applies On merge).

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] After the documented browser install, the documented run command passes on a machine with no dev server running: Playwright starts and stops its own server, and the spec passes. The implementer runs it once and records the result in the report (common.md Processes, harness exception).
- [ ] (respec 1) The spec reaches the post-join room view only through the store the create call wrote: it fails when the join does not reach the lobby because the room is missing from the store the page's join and state calls read. The implementer's mutation check covers this case (for example, the spec joins a well-formed room id the create call did not return) and records that the spec fails on the post-join assertion, not earlier.
- [ ] (respec 1) The spec runs at a 375x667 viewport and fails when the page scrolls horizontally at that width, checked on both the join form and the post-join view.
- [ ] (respec 1) The Playwright web server runs against the in-memory store even when the store variables are set in the invoking shell: the implementer runs the suite once with all four store variables set in the shell to an unreachable URL and a dummy token, and records that it passes. The config sets `webServer.reuseExistingServer` to `false`.
- [ ] `npm test` does not collect the Playwright spec: its result is unchanged from the base (same set of Vitest files).
- [ ] `npm run lint` and `npm run typecheck` pass with the new files, and `npm run build` still passes.
- [ ] (respec 1) The README names the browser install command and the run command, says to stop a running dev server before the run, and no README text says `npm test` runs browser specs.
- [ ] Chore: every pre-existing test keeps its assertions.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-27

- Underspecified: the spec only loaded `/r/<roomId>` in a fresh browser, which shows the join form for any well-formed id, so it could not fail on a store mismatch; the env-blanking criterion had no check, and Playwright's env merge, Next's `.env*` loading, and the dev lock were not listed as assumptions.
- Changed: the spec now joins through the UI and asserts the post-join lobby (overflow checked on both views); criterion 4 is checked by a run with unreachable store variables and `reuseExistingServer: false`; the config uses a port other than 3000; the README says to stop a running dev server.
- Branch work: none exists (no branch yet).
