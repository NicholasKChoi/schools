# SCH-040 acceptance-test 13

Verdict: PASS. 21 new tests pass; the existing e2e spec passes (22 total in `npm run test:e2e`). Lint and typecheck clean.
Commit: 76d37f205e70c069dd578c5ae3e20ad64502d4f8 on `sch-040-aliases-and-fuzzy-closeness` (on top of a754a82). File: `e2e/answer-aliases.spec.ts` (test file only).

## Harness
Playwright config boots its own dev server on 3100 with the in-memory store (no other server was listening). `npx playwright install chromium` fails (EROFS on `~/.cache/ms-playwright`), so `PLAYWRIGHT_BROWSERS_PATH=$TMPDIR/pw` held symlinks `chromium-1255`, `chromium_headless_shell-1255` -> the cached 1248 builds, plus `ffmpeg-1013`. The browser ran and the suite passed with it.

## Tests written (boundary: HTTP API and the real create form at 375 px)
API, `POST /api/rooms`:
- rejects (400 `invalid_request`), one row each: `|` in a name; `|` in an alias; alias over `ANSWER_MAX_LEN`; empty alias; `MAX_ALIASES_PER_ENTRY + 1` aliases; `MAX_PROMPTS + 1` prompts; `MAX_ACCEPTED_PER_PROMPT + 1` entries.
- accepts (201): exactly `MAX_PROMPTS` prompts; exactly `MAX_ACCEPTED_PER_PROMPT` entries; exactly `MAX_ALIASES_PER_ENTRY` aliases. Boundaries come from the constants.

Played round (create, join 3, advance, answer, read state reveal):
- alias `nyc` groups with `New York` (same group, schooled), unrelated answer does not.
- alias with an unrelated unlisted answer: nobody groups or is schooled.
- one form listed as entry 0 alias and entry 2 name groups under entry 0 (only that order; both orders are covered by the implementer's unit tests).

Create form:
- label mentions `|` and not "not used yet".
- `New York | NYC` + `Ohio` sends `[{text,aliases:["NYC"]},{text:"Ohio"}]` (bare line has no `aliases`; JSON cannot carry a key set to undefined, so a key-list assertion was dropped) and navigates to `/r/...`.
- 6 aliases: error on that answers field names "New York"; over-long alias: different exact message; 120-char unbroken name: error wraps with no horizontal scroll at 375 px and `word-break` is `normal`; 251 entries: entry-count message; Add prompt is disabled exactly at `MAX_PROMPTS` fieldsets and enabled before.

## Mutation checks
Ran in scratch `mutate-SCH-040` (provisioned with `NPM_CONFIG_CACHE=$TMPDIR/npmcache npm ci`; `playwright install` replaced by the symlink dir above), each reset with `git diff --exit-code` (exit 0 every time). Each break failed the named item's own check:
- `match.ts` `buildAnswerIndex` drops aliases -> alias groups test (group mismatch).
- `match.ts` `!index.has(normalized)` removed (later entry wins; the rejected alternative) -> "listed under two entries" (Expected 0, Received 1).
- `match.ts` `answerKey` all unlisted share one key -> "does not group" toEqual; `a:${listed ?? 0}` -> first test `Cy.group not.toBe` (Expected not 0).
- `match.ts` `groupSizes > 1` -> `> 2` -> `Ann.schooled` true expected; `>= 1` -> `Cy.schooled` false expected in tests 1 and 3, and the "does not group" schooled list.
- `schemas.ts` alias schema without `|` refine -> "rejects a | in an alias"; name schema without refine -> "rejects a | in an entry name"; alias without max -> "alias longer"; alias without min -> "empty alias"; `.max(MAX_ALIASES_PER_ENTRY + 1)` -> "one more alias"; `- 1` -> "exactly MAX_ALIASES"; same pair of breaks for prompts (`MAX_PROMPTS +/- 1`) and entries (`MAX_ACCEPTED_PER_PROMPT +/- 1`), each failing its reject or accept row.
- `rules.ts` `shouldCloseRound` `>=` -> `>` -> the `phase` is `revealed` assertion in the played-round helper.
- `parse-answer-lines.ts` always `{text, aliases}` and `{text}` only -> payload `toEqual`; split on another char -> `waitForRequest` times out (that one fails by timeout, covered by the `{text}`-only break on the same assertion).
- `create-room-form.tsx` label -> ` (not used yet)` / `| (not used yet)` -> the two label assertions; alias-count message with empty name -> "names the entry"; alias branch disabled -> same test; message missing final `.` -> length message test; entry-count message replaced -> entry-count test; `wrap-anywhere` -> `break-all` -> `word-break` expected `normal`; class removed -> scroll width 905 > 375; `break-words` -> same overflow failure; `prompts.length >= MAX_PROMPTS` -> `>` and `- 1` -> disabled and enabled assertions.
Deleted after checks showed no break could fail them: "entry without aliases groups as before" test, `Ben.schooled`, set-size-3, `Object.keys` of the bare entry, the 375 `clientWidth` check, the `overflowWrap` property check, the lobby-`answering` check and the `last` view check.

Tree record of the task checkout: before (`?? e2e/answer-aliases.spec.ts`, hash b65372859a0c3d7ccf680d05f6872afbbd91cf49); after (empty listing, hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f). They differ only because the spec was committed (my own commit, the only change; spec content was edited during checks). The scratch was removed. No process listens on 3100.

## Failures
None. One test failed during authoring (my locator `getByRole("group")` matched 8 elements); fixed in the test.

## Not expressible here
- The `fuzzy.ts` functions and the `server-only` boundary have no public surface; they stay unit tests.
- Create-form pre-fill from an initial prompt (`formatAnswerLines` in `toDrafts`): the home page passes no initial prompts, so only the unit test reaches it.
- Both orders of the name/alias collision and CRLF/dropped-line parser cases are unit-level; no e2e coverage added.
- The `|`-in-a-form message cannot be produced by the form (the parser splits on `|`).
