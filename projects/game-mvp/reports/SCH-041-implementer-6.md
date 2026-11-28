# SCH-041 implementer report 6

- Ticket: SCH-041 (submit-time correction)
- Branch: `sch-041-submit-time-correction`, base `origin/main` 1ad9933 (SCH-040 is merged there, so `fuzzy.ts` and `AcceptedAnswer.aliases` came from the base)
- Tip: `3d96a281a95cb50a304cdde9d3193dd7890979ed` (one commit, local only, not pushed)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-041-submit-time-correction`
- Status: **needs_spec**. All the ticket's own work is done and committed. One pre-existing acceptance spec will now fail, and no rule in the ticket covers it (see "Pre-existing test the change breaks").

## Pre-existing test the change breaks (reason for needs_spec)

`e2e/answer-aliases.spec.ts` came in with SCH-040 (1ad9933), after this ticket's grounding commit 8f6681c, so the ticket's list of altered tests does not name it. Its `alias matching in a played round` helper `playRound` posts each player's typed text to `/answer`, checks `status 200`, then expects `view.phase` to be `"revealed"`:

- "an alias groups with its entry name and both players are schooled" sends `nyc` for the entry `New York | NYC`.
- "an alias does not group with an unrelated unlisted answer" sends `nyc` too.

Typing an exact alias now returns 200 `{ suggestion: "New York" }` and stores nothing. This is the ticket's intended behavior: the `suggestEntry` row "an alias", and the route test "answer returns 200 with only the suggestion" with `new yrok`. So that player never answers, the phase stays `answering`, and `expect(view.phase).toBe("revealed")` fails in both tests. The third test (`A`, `NY`, `Z`) still passes, because `NY` is an entry name there (rule 1).

I did not run that file: it is acceptance-test's, and I may only run spec files I added or edited. The failure is reasoned from the code path above, not observed.

Fixing it means changing what the test does. For example, `playRound` could resend the suggested name, or the alias-grouping cases could store answers through the store or a unit test. That is more than narrowing a type, and the ticket allows only "Every test the type change breaks is edited only to narrow the new union; no pre-existing assertion changes its expected value". I left the spec untouched. A re-spec needs to say how these two tests should change.

## Files touched

- `src/lib/game/suggest.ts` (new, server-only): `suggestEntry(prompt, text)`, with the design's four rules; entries whose name normalizes to empty are left out as targets.
- `src/lib/game/types.ts`: adds `AnswerSuggestion` and `SubmitAnswerResult` (nothing else edited).
- `src/lib/game/service.ts` `submitAnswer`: returns `SubmitAnswerResult`. After the existing checks it loads the prompt with `loadPrompt` and calls `suggestEntry`; a non-null result returns `{ suggestion }` without storing or finalizing.
- `src/app/api/rooms/[roomId]/answer/route.ts`: renamed `view` to `result`.
- `src/lib/client/api.ts`: `submitAnswer` resolves to `ApiResult<SubmitAnswerResult>`; adds `isAnswerSuggestion`.
- `src/components/room/round-view.tsx` `AnswerForm`: holds the `{ from, to }` suggestion state and shows the `aria-live="polite"` line. The input keeps the typed text and gets focus back, Submit is enabled again, and the next Submit sends `to` while the text still equals `from`. Any edit or error clears the line. A suggestion that arrives after unmount does not refresh. The `send` prop type is `ReturnType<typeof submitAnswer>`, so it picks up the new type with no edit.
- `src/lib/game/server-only-boundary.test.ts`: adds `src/lib/game/suggest` to `SERVER_ONLY_MODULES`.
- `src/lib/game/suggest.test.ts` (new): the suggestion table, plus one test that checks the distances the table relies on.
- `src/lib/game/service.test.ts`: `storedView` narrowing helper, and a new `submitAnswer correction` describe.
- `src/app/api/rooms/api.test.ts`: a 200 suggestion-body test, and close text under each bad credential.
- `src/lib/client/api.test.ts`: a `submitAnswer bodies` table (suggestion and room view).
- `src/components/room/round-view.test.tsx`: the api mock spreads the real module; `pending()` uses the union type; new `RoundView answer correction` describe.
- `src/components/room/room-screen.test.tsx`: the api mock spreads the real module, so `isAnswerSuggestion` exists.
- `e2e/answer-correction.spec.ts` (new): the 375 px acceptance spec.

## Tests run

- `npm test` (full suite): 38 files, 1349 passed, 58 skipped (the skips were there before), 0 failed.
- `suggest.test.ts`: 18 tests. They cover:
  - rule 1 beats rules 2 and 3;
  - rule 2 picks the lowest index;
  - rule 3 picks the smallest distance, then the lowest index;
  - the result is always the entry's `text`, never the matched form;
  - forms that normalize to empty are skipped;
  - entries whose name normalizes to empty are never a target;
  - `answers: []` and a missing `aliases` key are handled.
- `service.test.ts` `submitAnswer correction`: 14 tests. A suggestion makes no store write and no finalize call (counted calls, listed answers, phase, and `answeredPlayerIds` all unchanged). A repeated text gets the same suggestion. Sending the entry name stores the name. An edited text is checked again. A prompt with no entries, or text close to nothing, is stored as typed. Each ordering check runs before the prompt check. A player who already answered gets the suggestion, then `already_answered`. A missing prompt gives `internal`. The suggestion body carries one name, and a stored view carries no accepted answers.
- `api.test.ts` (routes): 1 suggestion-body test, plus 6 credential rows with close text (all 401, error body only).
- Client `api.test.ts`: 2 rows (pass-through and `isAnswerSuggestion`).
- `round-view.test.tsx` `answer correction`: 12 tests, covering criteria (a), (b), the unmount case, Submit and Enter, the error case, and the case where `from` is not the input text.
- Acceptance spec `e2e/answer-correction.spec.ts`: provisioned the browser with `PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-1000/ms-playwright npx playwright install chromium`; `~/.cache/ms-playwright` is read-only in the sandbox and only had v1248, while v1255 is needed. Command: `bash run.sh <checkout> "PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-1000/ms-playwright timeout 400 npx playwright test e2e/answer-correction.spec.ts --reporter=list"`. Result: 2 passed (in-memory store, 375x667, the config's own webServer on port 3100).

## Pre-existing tests edited

- `service.test.ts` `answer` helper, `say` helper, and the direct `submitAnswer` call in the prompt-texts test: wrapped in `storedView(...)`, which narrows `SubmitAnswerResult` to `RoomView` and throws if it gets a suggestion. No expected value changed. Allowed by "narrow it with a type guard or cast in the helper" and "edited only to narrow the new union".
- `round-view.test.tsx`: the `vi.mock("@/lib/client/api")` factory now spreads the actual module, and `pending()` is typed `ApiResult<SubmitAnswerResult>`. No assertion changed. Allowed by the ticket's mock and `pending()` bullet.
- `room-screen.test.tsx`: the mock factory spreads the actual module. No assertion changed. Same bullet.

## Doc claims

- `suggest.ts:suggestionTargets` doc: "Entries a player can be corrected to, with normalized forms. An entry whose name normalizes to empty is left out, since that name could not be submitted." True by `.filter((target) => target.name !== "")`, and `service.ts:submitAnswer` throws `answer_empty` when `normalizeAnswer(text) === ""`.
- `suggest.ts:suggestEntry` doc: "A listed name is never corrected; an exact alias goes to the lowest-index entry listing it; otherwise the closest form wins, ties going to the lower entry index." True by the `targets.some` early `null`, the `targets.find` over aliases, and the loop's strict `distance < best.distance` over entries in index order.
- `types.ts` `AnswerSuggestion` and `SubmitAnswerResult` docs are copied word for word from the design.
- `round-view.tsx:handleSubmit` comment: "A suggestion stored nothing, so the server's round state is unchanged." True by `service.ts:submitAnswer`, which returns `{ suggestion }` before `store.submitAnswer` and `finalizeRound`.
- Test helper docs (`storedView`, `correctionRoom`, `outcome`, `myAnswerOf`, `suggested`, `startedRoom` in the e2e spec) each describe what that helper's body does.

## Pinned outputs

None.

## Mutation checks

All breaks ran in the `mutate-SCH-041` scratch, a checkout of the task branch at 3d96a28. The task tree was clean, so nothing was copied in. Provisioning was `npm ci --cache /tmp/claude-1000/npm-cache`; the e2e breaks used the browser path above. Each break was applied by a script, the target test was run, then the file was reset with `git checkout -- <file>` and `git diff --exit-code` (every run printed "reset ok", and the final `git diff --exit-code` printed "clean"). `tree-record.sh` on the task checkout gave `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` with an empty status listing both before the scratch was created and after it was removed. The two records match.

### `suggest.ts` breaks (run against `suggest.test.ts`)

| Break | Row(s) that failed, on their own assertion |
|---|---|
| M1: rule 1 moved after rule 3 (rule 3 returns first; the stated rejected order) | "a listed name with a close neighbor entry" (`'Krillian'` vs null); "a name that is also an earlier entry's alias" |
| M2: rule 2 before rule 1 | "a name that is also an earlier entry's alias" (`'New York'` vs null) |
| M3: rule 2 dropped | "an alias", "an alias two entries share", "an exact alias over a close name"; service "checks an edited text again"; e2e "an alias shows ..." (`getByText('Kuririn -> Krillin')` not visible) |
| M4: `find` changed to `findLast` (reversed alias tie-break) | "an alias two entries share goes to the lower index" (`'New York City'` vs `'Big Apple'`) |
| M5: rule 3 before rule 2 | "an exact alias over a close name of a lower-index entry" (`'Krillian'` vs `'Kuri'`) |
| M6: rule 3 dropped | "a close typo of a name", "a close typo of an alias gives the name", both distance rows, "without an aliases key", "a close entry next to an empty-name entry" |
| M7: returns the matched form instead of the entry's `text` | "a close typo of an alias gives the name" (`'kuririn'`); also "a close typo of a name" |
| M8: first close form wins regardless of distance | "the smaller edit distance wins over the lower index" |
| M9: `<` changed to `<=` (reversed index tie-break) | "at equal distance the lower index wins" (`'abcdefghiy'`) |
| M10: no closeness threshold (nearest form always wins) | "nothing close" (`'Krillin'` vs null); service "stores as typed for a text close to no form" |
| M11: no match echoes the typed text | "a prompt with no entries" (`'krillion'` vs null); service "stores as typed for a prompt with no entries" |
| M12: `answer.aliases ?? []` changed to `answer.aliases as string[]` | "an entry without an aliases key, by its name". This fails with a TypeError raised inside `suggestEntry` while the row evaluates, not on the `toBe` assertion. I found no working alternative that gives a wrong value for that row. |
| M13: empty alias forms kept | "an alias that normalizes to empty is skipped" (`'Goku'` vs null) |
| M14: empty-name entries kept as targets | the three empty-name rows (`'?!'`) |
| M15: any listed form, name included, corrected to the name | "a listed name" (`'Krillin'` vs null); service "repeated text, then stores the entry name" (second assertion); service "already answered" |

### Other single-check breaks

- M16 `suggest.ts:1`, `import "server-only"` removed: the boundary row "src/lib/game/suggest starts with import \"server-only\"" fails.
- M_dist `fuzzy.ts:13`, substitution cost set to 2: "uses distances the tie-break rows depend on" fails on its single object assertion.

### `service.ts` and `rules.ts` breaks

| Break | Test that failed, on its own assertion |
|---|---|
| M17: store, then suggest | first test (calls `[2,…]` vs `[1,…]`); "already answered" (`'already_answered'` first); route "stores nothing" |
| M17b: suggestion path also writes the typed text | "repeated text" first assertion (`answers` not `{}`); route "stores nothing" (`listAnswers` assertion) |
| M18: suggestion path runs `finalizeRound` | first test (`listAnsweredIds` count 2 vs 1) |
| M19: prompt check before `round_closed` | "a wrong round index" row (`expected null to be an instance of GameError`) |
| M20: prompt check before `not_in_round` | "the host" and "a mid-round joiner" rows |
| M21: prompt check before the deadline check | "past the deadline" row |
| M22: prompt check before `answer_empty` | "no letters or digits with the prompt missing" (`'internal'` vs `'answer_empty'`) |
| M23: suggestion ignored, typed text stored | first test toEqual; route 200 body toEqual |
| M24: extra `answers` key on the body | serialization `not.toContain('Kuririn')` |
| M24b: entry names folded into the suggestion string | serialization `not.toContain('Goku')` |
| M24c: suggestion is the normalized name | serialization `toEqual({ suggestion: 'Krillin' })` |
| M25: stored view carries `accepted: prompt.answers` | serialization view `not.toContain('Krillin')` |
| M_prompt `rules.ts:75`, round prompt stored as `""` | serialization precondition `round.prompt` |
| M26: missing prompt treated as no entries | both "gives internal" rows |
| M28: suggestion computed before `authenticate` | all 6 route credential rows (200 vs 401) |

### `api.ts` breaks

- M29 `isAnswerSuggestion` returns false: the "a suggestion" row fails.
- M30 `isAnswerSuggestion` returns true: the "a room view" row fails.
- M31 `request` returns `{}` as data: both rows fail on the pass-through toEqual.

### `round-view.tsx` breaks (run against `round-view.test.tsx` "answer correction")

| Break | Assertion that failed |
|---|---|
| M32: focus not restored | "shows ..." focus (`<button>` vs `<input>`) |
| M33: Submit not re-enabled | "shows ..." enabled |
| M34: line not rendered | "shows ..." line; edit-row precondition; e2e test 1 `getByText('krillion -> Krillin')` |
| M34b: line text rendered with no suggestion | "shows ..." precondition line `""` |
| M35: `aria-live="off"` | "shows ..." live-region query |
| M36: input filled with the entry name (rejected alternative) | "shows ..." input value; e2e test 1 `toHaveValue` |
| M37: second Submit resends the typed text (rejected alternative) | Submit click and Enter rows; both verbatim rows; e2e test 1 `getByText('Your answer: Krillin')` |
| M38: suggestion applied as a view (base behavior) | "shows ..." `applyView` not called |
| M38b: suggestion triggers refresh | "shows ..." `refresh` not called |
| M38c: `setSubmitting(true)` dropped | "shows ..." precondition disabled |
| M38d: `applyView` dropped | Submit click and Enter rows, `applyView` calls |
| M39: an edit does not clear the suggestion | all three edit rows |
| M40: onChange clears only when the normalized text changes (criterion (c)) | "a case-only edit" and "a whitespace-only edit" fail; "a different text" passes, as expected |
| M41: correction skipped when it differs only in case or spacing (criterion (b) alternative) | both verbatim rows |
| M42: `text === suggestion.from` check dropped | "sends the input's text when the latest suggestion came from a text other than it" |
| M42b: `from` set to the input text instead of the text sent | same test, line precondition |
| M43: error keeps the suggestion | error test line `""` |
| M43b: `setError` dropped | error test alert text |
| M44: unmounted result refreshes for ok (base behavior) | unmount test, `refresh` not called |

### Breaks that no test fails

- **M40b**: `handleSubmit` compares normalized `text` and `from` instead of raw. No test fails, because `onChange` already clears the suggestion on any edit, so this comparison only runs when the text has not changed. Criterion (c) is met by M40, which puts the normalized comparison where this component detects edits.
- **"Name before an alias at equal distance and index"** (criterion row): it cannot be observed. Both forms belong to the same entry and the function returns that entry's `text` either way, so no break can fail such a row. I wrote no row for it. The loop visits the name before the aliases and uses strict `<`, so the rule holds in the code.
- **"No state set" after unmount** (respec 2): React 19 gives no observable signal for a `setState` on an unmounted component. The test asserts only the observable part, that `refresh` is not called. The code returns before any `set*` call when unmounted.

## Codegen, build, lint

- codegen: not set.
- `npm run build`: passed.
- `npm run lint`: 0 issues.
- `npm run typecheck`: passed.
- Acceptance spec: run as above. No spec was left unrun except `e2e/answer-aliases.spec.ts`, which is not mine (see the needs_spec section).
- Runtime: node v24 on PATH; the repo declares no version.

## Invariant check

- **Prompts stay hidden until played**: upheld within the M3 exception. Only the sender's own submit returns one entry name. The serialization test checks that the body has one key and no other forms, and that a stored view carries no accepted answers.
- **One server-side matching function**: upheld. Closeness is decided only by `suggestEntry` on the server. The client compares raw `text === from` to decide what to send, which does not decide sameness, and it imports no normalizer.
- **No answer shown before the reveal**: upheld. The line shows only the player's own typed text and the server's entry name.
- **Room password gates the room**: upheld. `authenticate` runs first; the route test sends close text under 6 bad credentials and gets 401 with an error-only body, and M28 proves the test catches the reverse order.

## Unverified assumptions added

None. No external behavior is faked.

## Out-of-scope findings

- `src/lib/game/types.ts` `RoomView` doc says "Body of every state, answer, ... success". That is slightly stale now that an answer success may be an `AnswerSuggestion`. I left it alone because the ticket limits `types.ts` edits to the two new types, and SCH-042 also edits this file.
- Under a failing break, `round-view.test.tsx`'s `pending()` queues a `mockReturnValueOnce` that `vi.clearAllMocks()` in `afterEach` did not consume, so it leaked into the next test. This was seen under M33 ("krillion -> New York"). It does not affect passing runs.
- The sandbox's `~/.npm` and `~/.cache/ms-playwright` are read-only. `npm ci` needed `--cache /tmp/claude-1000/npm-cache`, and Playwright needed `PLAYWRIGHT_BROWSERS_PATH` with v1255 downloaded; the installed browser is v1248. acceptance-test will hit the same thing.

## Cleanup

The `mutate-SCH-041` scratch was removed. No server is listening on 3100 or 3000; Playwright's webServer stops itself.
