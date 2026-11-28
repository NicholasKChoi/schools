# SCH-043 acceptance-test report 8

Verdict: PASS. Commit db9945dd60e9d7a6d6ee7ee15eab5684aff1528c on sch-043-draft-answers-server (one commit on top of 861b369), adding `e2e/draft-answers.spec.ts`.

Harness ran: Playwright chromium with the in-memory store, 30 passed (the 10 new tests, the 4 expanded rejection rows, and the 16 existing `answer-aliases.spec.ts` tests). `npm run lint` and `npm run typecheck` are clean. `npx playwright install chromium` was already provisioned under `$TMPDIR/pw`. Redis-only tests were not run (no Docker or Redis).

The implementer's unit tests already cover the route with a mocked `getDraftDeps`. These tests go through the real dev server, where `ANTHROPIC_API_KEY` is unset. The file stands down with `test.skip` when the shell sets a key, so no test can call the real API.

## Tests written (all pass)
1. A valid prompt with no API key gives 503 `draft_unavailable`, `Cache-Control: no-store`, and `{error:{code,message}}`, sent with no Authorization header.
2. Rejection table, each row 400 `invalid_request` (5 rows):
   - missing prompt
   - prompt over `PROMPT_MAX_LEN`
   - non-boolean `regenerate`
   - `???`
   - `???` with `regenerate: true`
3. A body that is not JSON gives 400 `invalid_request`.
4. An omitted `regenerate` and a prompt of exactly `PROMPT_MAX_LEN` are valid (reach the generator check, 503).
5. One client key gets 60 (`DRAFT_RATE_PER_HOUR`) uncached calls that reach the generator check (503), then 429 `rate_limited`.
6. 61 invalid (`???`) calls from one client leave its rate unspent: the next valid prompt gets 503, not 429.

## Mutation checks
All ran in the `mutate-sch043` scratch (task branch plus the spec), provisioned with `npm ci --cache $TMPDIR/npm-cache`. `commands.acceptanceSetup` was not rerun there because the browsers were already installed. Each break was reset with `git checkout --` and `git diff --exit-code`, and the scratch was then removed.

- `tree-record.sh` on the task checkout before and after: identical, status listing empty, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. The spec was committed before the first record.

| Break | Item failed | Failing assertion |
|---|---|---|
| `draft.ts` `count > DRAFT_RATE_PER_HOUR` changed to `>=` | rate test (5) | the 60th call got 429, expected 503 |
| `draft.ts` empty-key guard `if (readable === "")` made `if (false)` | `???` row, `???`+regenerate row, test 6 | expected 400, got 503 |
| `draft.ts` guard narrowed to `&& !input.regenerate` | `???`+regenerate row | expected 400, got 503 |
| `draft.ts` `countCall` moved before the guard (rejected alternative: count first) | test 6 | expected 400, got 429 |
| `draft.ts` `clientKeyFromHeaders` ignores `x-forwarded-for` (rejected alternative: key not per client) | rate test (5) | expected 503, got 429 |
| `errors.ts` `draft_unavailable: 503` changed to 500 | test 1, test 5 | expected 503, got 500 |
| `schemas.ts` `regenerate` changed to `z.coerce.boolean().default(false)` | non-boolean `regenerate` row | expected 400, got 503 |
| `schemas.ts` `regenerate` default removed | omitted-`regenerate` test (4) | expected `draft_unavailable`, got `invalid_request` |
| `schemas.ts` prompt `.max` removed | over-`PROMPT_MAX_LEN` row | expected 400, got 503 |
| `schemas.ts` prompt max lowered to `PROMPT_MAX_LEN - 1` | at-`PROMPT_MAX_LEN` half of test 4 | expected `draft_unavailable`, got `invalid_request` |
| `schemas.ts` prompt given `.default("ok")` | missing-prompt row | expected 400, got 503 |
| `http.ts` `parseBody` catch changed to `body = { prompt: "ok" }` | non-JSON test (3) | expected 400, got 503 |

Items removed because no break could fail them:
- A "different client key is unaffected" assertion in the rate test. Any break that merges clients fails the earlier loop first, so the assertion never failed on its own. Other-client independence stays covered by the implementer's `draft.test.ts`.
- A blank-prompt (`"   "`) row. Dropping the schema's trim or min still gives 400 through the empty `promptKey` guard, so the boundary cannot tell the two apart.

Two earlier drafts were also fixed. A non-JSON test whose string body Playwright serialized into valid JSON passed under a break, so it now sends raw bytes (`{not json`). A no-op `JSON.parse` break was replaced by the one in the table.

## Not expressible in this harness
- Cache hit, `regenerate` overwrite, the sanitize table, the Claude call and its deadline, and the generator success path. The dev server has no key and cannot stub Claude, so these remain with the implementer's unit tests.
- Real Redis TTL and `eval` behavior, and the hour-window reset, which needs a clock the harness cannot move. Redis-only tests are left to CI.

## Failures
None. No impl-defect or spec-gap findings.
