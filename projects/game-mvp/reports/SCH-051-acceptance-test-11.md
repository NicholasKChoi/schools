# SCH-051 acceptance-test 11

Tip under test: fb0ec5967175149a6976121161d2413a11b75680. Test commit: 80b50487a29d8e8e04fd2252597b97bb9229a45d (branch sch-051-pack-format-and-unlock-endpoint, only `e2e/packs-api.spec.ts` added).

## Tests written (`e2e/packs-api.spec.ts`, through the real `POST /api/packs` on the harness server, port 3100)

- Non-JSON body, missing password, blank password, password over `PASSWORD_MAX_LEN`: each 400 `invalid_request` with `Cache-Control: no-store` (4 rows).
- A password of exactly `PASSWORD_MAX_LEN` passes validation (not 400).
- `PACKS_PASSWORD` unset or blank: 503 `packs_unavailable`, `no-store`, whatever password is sent (runs when the runner has no `PACKS_PASSWORD`).
- Wrong password: 403 `wrong_password`, `no-store`, for a longer one, a same-length different one, and a same-character-count multi-byte one (no 500/RangeError) (runs when `PACKS_PASSWORD` is set for the run).
- Right password, exact and space-padded, three calls in a row: 200, `no-store`, body `{ packs: [] }` (stateless, empty shipped list) (runs when `PACKS_PASSWORD` is set).

The dev server inherits the runner's environment and `playwright.config.ts` (a non-test file, out of my reach) does not set `PACKS_PASSWORD`. The spec therefore branches on `process.env.PACKS_PASSWORD`: the default run exercises the 503 path and skips the two password-set tests; a run with the variable set does the reverse.

## Runs

- `commands.acceptanceSetup` ran (`npx playwright install chromium`).
- `PACKS_PASSWORD` unset: 6 passed, 2 skipped.
- `PACKS_PASSWORD="  s3cr€t "`: 7 passed, 1 skipped (the 503 test).
- Whole e2e suite at the final state, default env: 71 passed, 2 skipped (the skips are this spec's password-set tests), 0 failed. Harness ran.
- `npm run lint && npm run typecheck`: clean.
- The spec files the diff adds are unit specs only (no acceptance spec), so there was nothing to avoid duplicating. Unit tests (`packs.test.ts`, `unlock.test.ts`, `route.test.ts`, `api.test.ts`, `server-only-boundary.test.ts`) were not run by me (a full unit run is out of scope).

## Mutation checks

Run in scratch `mutate-SCH-051` (provisioned with `npm ci` and `npx playwright install chromium` through run.sh), each break reset with `git checkout -- <file>` and `git diff --exit-code` before the next. Each break ran against the whole spec; the failing item is named.

- `src/lib/packs/unlock.ts:14` `if (expected.length === 0)` to `if (false)`: the 503 test failed (expected 503, got 403).
- `unlock.ts` length guard removed (`given.length !== expected.length ||` dropped, with the password set): the wrong-password 403 test failed (RangeError surfaced as 500 on the longer password).
- `unlock.ts` env side `deps.password?.trim()` to `deps.password` (password set): the right-password test failed, expected 200 got 403.
- `unlock.ts` compare inverted (`|| timingSafeEqual(...)`): the right-password test failed, expected 200 got 403.
- `unlock.ts` return of `{ packs: [...] }` made to add an entry: the right-password test failed on the body `{ packs: [] }`.
- `src/lib/game/schemas.ts:16` `trimmedText` without `.max(max)`: the over-limit row failed.
- `schemas.ts:16` `.max(max)` to `.max(max - 1)`: the exact-limit test failed (expected not 400).
- `schemas.ts:16` without `.min(1)`: the blank-password row failed.
- `schemas.ts:16` without `.trim()` together with `unlock.ts` request-side `password.trim()` removed: the padded right-password test failed (403) and the blank row failed. Either break alone leaves the padded case passing, because two layers trim; the test needs both to be gone to fail, which is the intended coverage.
- `src/lib/game/errors.ts:66` error `Cache-Control` header dropped: the no-store assertion failed in all 4 validation rows and the 503 test.
- `src/app/api/rooms/http.ts:23` success `Cache-Control` header dropped (password set): the right-password test failed, expected `no-store`, got undefined.
- Request-side `password.trim()` removal in `unlock.ts` alone: the padded test did not fail (as explained above); covered by the combined break, so no test was rewritten for it.
- Choices stated: "byte length, not character count" is the multi-byte row; the alternative implementation tried was comparing without the length guard (above), which failed on the 500. A character-count guard was not substituted separately; the multi-byte input has equal character count and unequal bytes, so a character-count guard would reach `timingSafeEqual` and fail the same assertion.
- tree-record.sh on the task checkout, taken after committing (clean tree) before creating the scratch and again after removing it: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, empty status listing, match. (An earlier record, taken before the commit, listed `?? e2e/packs-api.spec.ts` with hash 38b1d022b15ff16e2e92261acf8a4ab97feedb66; the commit is the only difference.)

## Failures

None.

## Criteria not expressible in this harness

- 200 with real pack content, and ordering of `packs`: `PROMPT_PACKS` ships empty and the harness cannot inject a list. Covered by unit tests only.
- 403 and 200 paths in the default harness run: `playwright.config.ts` sets no `PACKS_PASSWORD`; they run only when it is exported to the runner.
- Unit-level criteria (`checkPack` fixtures, `getPack`, `server-only-boundary` checks, client wrapper row, README text) are not browser or API surface.

## Verdict
verdict: PASS
tip: 80b50487a29d8e8e04fd2252597b97bb9229a45d
