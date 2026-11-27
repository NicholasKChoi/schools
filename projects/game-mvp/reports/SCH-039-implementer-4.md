# SCH-039 implementer report (4)

Status: needs_review

- Ticket: SCH-039. Branch: sch-039-playwright-acceptance-harness. Tip: e6a935743f4e02a67e5a7c5b35aea104fcb1f32c (base origin/main 9a0bb4cb309e752a2643f59c4e0a3607f9b05603).
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-039-playwright-acceptance-harness

## Files
- package.json, package-lock.json: `@playwright/test` ^1.65.1 in devDependencies; script `test:e2e` = `playwright test`.
- playwright.config.ts: one Chromium project at 375x667 (set after the device preset, which carries its own viewport), `webServer` = `npm run dev -- --port 3100`, `reuseExistingServer: false`, the four store variables set to "", baseURL on port 3100, testDir `e2e`.
- e2e/room-page.spec.ts: one spec. Creates a room via `request.post("/api/rooms")`, opens `/r/<roomId>`, asserts the password field and no horizontal overflow, joins through the form, asserts the lobby text and the player name, the join form gone, and no overflow again.
- vitest.config.mts: `e2e/**` added to `test.exclude`.
- .gitignore: `/test-results/`, `/playwright-report/`.
- README.md: "Browser tests" section (install, `--with-deps` variant, `npm run test:e2e`, stop `npm run dev` first, own server on port 3100 with the in-memory store).

## Tests run
- `npm run test:e2e` (the harness run): 1 passed, no dev server running. Server stopped afterward (port 3100 not listening).
- Same run with `KV_REST_API_URL`, `UPSTASH_REDIS_REST_URL` = `http://127.0.0.1:9` and both tokens = `dummy` in the shell: 1 passed.
- `npm test`: 36 files passed, 1205 passed, 58 skipped. The e2e spec is not collected (36 files, none under `e2e/`).
- `npm run lint` and `npm run typecheck` pass; `npm run build` passes. Codegen: none set.
- Final re-run of e2e and lint after the last edit: pass.
- No pre-existing test edited.

Browser install note: the sandbox has a read-only `~/.cache/ms-playwright` (which held chromium-1248, but 1.65.1 needs 1255). I ran `PLAYWRIGHT_BROWSERS_PATH=$TMPDIR/pw npx playwright install chromium` (hosts cdn.playwright.dev, storage.googleapis.com allowed) and ran the suite with that variable. A user machine runs the plain `npx playwright install chromium` the README documents; I did not run that exact form. `npm install -D` used `--cache $TMPDIR/npmcache` for the same reason.

## Doc claims
- README: "The browser specs in `e2e/` run in Chromium at a phone-sized viewport." (playwright.config.ts project, 375x667.)
- README: "`npm test` does not run them." (vitest.config.mts `exclude`; `npm test` run shows 36 files, none in e2e.)
- README: "Playwright starts its own dev server on port 3100 and stops it afterwards, always with the in-memory room store, whatever store variables are set." (playwright.config.ts `webServer`; run with unreachable store variables passed; mutation 7 shows the blanking is what makes it pass.)
- README: "`next dev` locks the project directory, so a second dev server cannot start beside it." This is the ticket's unverified assumption; I did not run it.
- Config comments: "A reused server would keep its own store variables instead of the blanked ones below." and "Empty strings force the in-memory store whatever the shell or a .env file sets." (`storeEnv` in src/lib/store/index.ts uses `||`; the unreachable-variables run.) The .env file part is not exercised by a run.

## Mutation checks
All in scratch `mutate-SCH-039` (task branch tip, `npm ci --cache $TMPDIR/npmcache` as provisioning; run with `PLAYWRIGHT_BROWSERS_PATH=$TMPDIR/pw`). Each break reset with `git checkout --` and `git diff --exit-code` before the next. tree-record of the task checkout before and after: clean listing, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match). Scratch removed.
1. Rejected alternative for the store-tie criterion: spec `page.goto("/r/abcdefghjk")` (a well-formed id the create call did not return) instead of the created id. Fails at `getByText('Waiting for the host to start')` toBeVisible (spec line 45), after the join form assertions pass.
2. src/components/room/join-form.tsx: a 600px-wide div inside the form. Fails at `expectNoHorizontalOverflow` called from line 39 (received scrollWidth 616 > 375).
3. src/components/room/lobby-view.tsx: a 600px-wide div in the section. Fails at `expectNoHorizontalOverflow` called from line 48 (post-join), received 616.
4. lobby-view.tsx: `<PlayerList>` replaced with null. Fails at `getByText('Avery')` toBeVisible.
5. room-screen.tsx lobby case: renders `JoinForm` beside `LobbyView`. Fails at `getByLabel('Room password')` toHaveCount(0), received 1.
6. spec createRoom body `timerSeconds: 61`. Fails at `expect(response.ok()).toBe(true)`.
7. join-form.tsx label "Room password" changed to "Room pass". Fails at the first `getByLabel('Room password')` toBeVisible.
8. playwright.config.ts viewport width 375 to 500. Fails at `expect(clientWidth).toBe(375)` (received 500).
9. playwright.config.ts: the four store variable keys renamed so they are not blanked, run with the four variables set to an unreachable URL and dummy token in the shell. Fails at `createRoom` `response.ok()` (store call fails). An earlier attempt that renamed only the URL keys still passed because the tokens stayed blank; the full rename is the valid break.
10. I deleted an assertion (`getByLabel("Your name")` visible) that no break could fail on its own: `fill` on it times out regardless.

The `reuseExistingServer: false` setting and the dev-lock behavior were not mutation-tested or run (no dev server was started beside the suite).

## Invariant check
No `src/**` file changed (only touched in the scratch for mutations). Upheld.

## Unverified assumptions
Ticket's list stands. Verified by runs here: the in-memory store is shared across create, join and state routes under `next dev`; `webServer.env` empty strings reach the server (unreachable-variables run passes, mutation 9 fails); `npx playwright install chromium` fetches a browser that 1.65.1 launches (via the alternate browsers path). Not exercised: Next's `.env*` loading not overriding empty strings, and the dev lock.

## Out-of-scope findings
- Next prints "ignored package-lock.json in /home/choin/git/schools ... set `turbopack.root`" for checkouts nested inside the outer repo; it is an artifact of the checkout location, not the repo.

## Status
needs_review
