# SCH-039 review (5)

Verdict: **APPROVE**

Branch `sch-039-playwright-acceptance-harness`, tip `e6a935743f4e02a67e5a7c5b35aea104fcb1f32c`, diff `origin/main...HEAD` (one commit). Full review, not delta mode: this is the first review of this ticket. Ticket type: Chore.

## Blocking findings

None.

## Spec gaps

None.

## Acceptance criteria

1. Documented install and run command pass with no dev server running: **pass**. Implementer report 4 records `npm run test:e2e` with 1 passed and port 3100 not listening afterward. The browser was installed with the same `npx playwright install chromium` command, but under `PLAYWRIGHT_BROWSERS_PATH=$TMPDIR/pw` because the sandbox cache is read-only. The exact plain form in the README was not run. That is an environment difference, not a different command.
2. (respec 1) The spec reaches the lobby only through the store the create call wrote: **pass**. Mutation 1 is the rejected alternative: `goto("/r/abcdefghjk")`, a well-formed id that was never created. The join-form assertions pass, and the spec then fails at `getByText("Waiting for the host to start")` (spec line 45), which is the post-join assertion.
3. (respec 1) 375x667 viewport, and the spec fails on horizontal scroll on both views: **pass**. `playwright.config.ts:14` sets 375x667 after the device preset spread, so it overrides the preset's viewport. Mutation 2 (600px div in the join form) fails at the join-form overflow check. Mutation 3 (600px div in the lobby) fails at the post-join check. Mutation 8 (viewport 500) fails at `clientWidth` toBe(375).
4. (respec 1) In-memory store even when the shell sets the store variables, and `reuseExistingServer: false`: **pass**. The config has `reuseExistingServer: false` (`playwright.config.ts:21`) and all four keys set to `""`. The implementer recorded a passing run with an unreachable URL and dummy tokens in the shell. Mutation 9 (keys renamed so they are no longer blanked) fails at `createRoom` `response.ok()`. I also confirmed the `.env*` half in code, at `node_modules/@next/env/dist/index.js`:
   - `processEnv` copies a parsed value only when `typeof origEnv[key] === "undefined"`.
   - The bundled dotenv-expand uses the process env value when the key is an own property.
   - So an empty string set by Playwright survives `.env.local`.
5. `npm test` does not collect the spec: **pass**. I ran `npm test` in the review scratch: 36 files passed (1205 passed, 58 skipped). `vitest.config.mts` excludes `e2e/**`. The diff adds no unit test file, so the base has the same 36 files.
6. lint, typecheck, and build: **pass**. I ran `npm run lint && npm run typecheck` (clean) and `npm run build` (succeeds) in the scratch.
7. (respec 1) README content: **pass**. It names `npx playwright install chromium` and the `--with-deps` variant, `npm run test:e2e`, and "Stop `npm run dev` first". It says "`npm test` does not run them."
8. Chore, every pre-existing test keeps its assertions: **pass**. No pre-existing test file is in the diff, and no file under `src/**` changed. No product behavior changes.
9. No INVARIANTS.md regressions: **pass** (see below).

## Invariants touched

The diff touches no `src/**` path, so no invariant's `Paths:` match. I checked them anyway because the ticket lists them:
- No answer shown before the reveal: holds, no UI change.
- One server-side matching function: holds, no matching code.
- Room password gates the room: holds. The spec joins with the password; no route changed.
- Prompts stay hidden until played: holds, no payload change.

spec-checklist: the Contracts, Scope and Naming items hold. The spec uses the `/api/rooms` shape from `CreateRoomRequestSchema`, and the store env key names match CONTEXT.md Key surfaces. `ci.yml` is unchanged, as the ticket requires, and nothing out of scope was added. The Game rules items do not apply (no matching paths).

## Doc and comment claims checked

- README "phone-sized viewport": true, 375x667 at `playwright.config.ts:14`.
- README "`npm test` does not run them": true (the Vitest exclude, plus the 36-file run).
- README "own dev server on port 3100 and stops it afterwards, always with the in-memory room store, whatever store variables are set": true.
  - Config: `webServer` with `PORT = 3100`, store keys blanked.
  - `storeEnv` at `src/lib/store/index.ts` uses `||`, so `""` counts as unset.
  - `@next/env` does not overwrite empty strings (above).
  - `next dev` sets NODE_ENV to development, so the production throw path is not taken.
- README "`next dev` locks the project directory, so a second dev server cannot start beside it": true.
  - `node_modules/next/dist/server/lib/router-utils/setup-dev-bundler.js:161-175` takes `Lockfile.acquireWithRetriesOrExit(<distDir>/lock, 'next dev', ...)` when `experimental.lockDistDir` is set.
  - That option defaults to `true` (`config-shared.js:287`), and `next.config.ts` does not override it.
  - `build/lockfile.js:177-207` logs "Another next dev server is already running" and exits 1.
- Config comment "A reused server would keep its own store variables instead of the blanked ones below.": true.
- Config comment "Empty strings force the in-memory store whatever the shell or a .env file sets.": true (above).
- Config comment "After the device preset, which sets its own viewport.": true. `devices["Desktop Chrome"]` carries a viewport, and the spread order makes the override win.

## Mutation record check (implementer report 4)

Every assertion in the added spec has a matching failing break, each failing on its own assertion:
- `response.ok()`: mutation 6.
- First `getByLabel("Room password")` visible: mutation 7.
- `clientWidth` toBe(375): mutation 8.
- `scrollWidth <= clientWidth` on the join form: mutation 2.
- "Waiting for the host to start": mutation 1.
- `getByText("Avery")`: mutation 4.
- Password field `toHaveCount(0)`: mutation 5.
- Post-join overflow check: mutation 3.

The spec has not changed since these were recorded (the tip equals the recorded tip). The "Your name" visibility assertion that no break could fail was deleted, which is correct.

## Lint

`npm run lint && npm run typecheck`: no issues. `eslint.config.mjs` does not ignore `e2e/` or `playwright.config.ts`, so both were linted and typechecked (`tsconfig.json` includes `**/*.ts`).

## Bot reconciliation

REPO.md has no `reviewBot` block, so this step was skipped.

## Conventions

- `package.json` script `test:e2e` follows the `test` and `redis-test:*` naming.
- The README section `### Browser tests` sits under `## Development` beside `### Room store`, in the same imperative style.
- `.gitignore` entries follow the existing `/coverage` form.
- There are no sibling Playwright files to compare against.
- No exemplar applies to a Playwright spec.
- No ticket ids or factory pointers appear in the shipped files or the commit message.

## Next.js and Review checklist

- `### Every diff`: no Next.js API use, no `"use client"` file, no request-data component in the diff.
- `### App UI` and `### Shared code`: no matching paths changed (`next.config.ts` unchanged).

## UI inspection

Not run: the diff changes no UI that renders in a browser (no component, style, or markup change).

## Non-blocking notes

- `e2e/room-page.spec.ts:16` casts the response to an inline `{ roomId: string }`, and the request body is an untyped literal. Importing the types `CreateRoomResponse` and `CreateRoomRequest` (`@/lib/game/types`, `@/lib/game/schemas`) would let typecheck catch drift from the API contract. Today the drift is caught at run time by `response.ok()`.
- `expectNoHorizontalOverflow` asserts `clientWidth === 375`. Headless Chromium hides scrollbars, so this holds in the recorded runs. A `--headed` run on a page taller than 667px could see a classic scrollbar take width (clientWidth below 375) and fail for a reason unrelated to overflow.
- The width 375 appears both as a literal in `playwright.config.ts:14` and as `VIEWPORT_WIDTH` in the spec. A change to one without the other fails loudly, so this is acceptable.

## Coverage

- Files reviewed: `.gitignore`, `README.md`, `e2e/room-page.spec.ts`, `package.json`, `package-lock.json` (adds only `@playwright/test`, `playwright`, and `playwright-core` 1.65.1), `playwright.config.ts`, `vitest.config.mts`.
- Also read for context: `src/lib/store/index.ts`, `src/components/room/join-form.tsx` (labels), `src/components/room/lobby-view.tsx`, `src/lib/game/schemas.ts`, `eslint.config.mjs`, `tsconfig.json`, `next.config.ts`, `@next/env`, and the Next lockfile code.
- Not run (per role): the Playwright suite itself. Its run, and the run with the store variables set, are taken from the implementer's record.
- LESSONS.md has no entries.
