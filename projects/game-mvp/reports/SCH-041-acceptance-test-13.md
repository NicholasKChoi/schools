# SCH-041 acceptance-test 13

Branch `sch-041-submit-time-correction`, tip tested 31cbda0, new commit **4cf990a** (one added file). Verdict: **PASS**. No failures, no impl-defects.

## Tests written

File: `e2e/answer-correction-api.spec.ts` (8 tests, real Next dev server, in-memory store, Playwright). The existing `e2e/answer-correction.spec.ts` (typo and alias at 375 px) was left alone.

API, through the real `/answer` and `/state` routes:
1. A close answer returns exactly `{ suggestion }`, stores nothing (state `myAnswer` null, no answered ids), repeats the same suggestion, then the entry name stores and the stored view and state show `Krillin`, with no other entry names or aliases in the stored body.
2. A suggestion from the last expected player does not close the round (phase `answering`), and the entry name then closes it (`revealed`).
3. An exact name of one entry that is also an alias of an earlier entry is stored as typed (rule 1 before rule 2).
4. An entry whose name has no letters is never offered (its alias stored as typed), while another close entry still gets its suggestion.
5. Close text with no credentials or a wrong token gives 401.
6. Ordering: `answer_empty` (400), wrong round `round_closed` (409), host `not_in_round` (409) win over a suggestion. An answered player is offered the suggestion, then gets `already_answered` for the entry name.

Page (375 px viewport):
7. After clicking Submit the correction line shows, the input keeps focus and Submit is enabled. A case-only edit hides the line, and the next Enter checks the edited text from scratch (`Krillion -> Krillin`, exact-case match).
8. Enter on a shown alias correction stores the entry name (`Your answer: Krillin`).

## Run

`commands.acceptanceSetup` run (chromium already present under `/tmp/claude-1000/ms-playwright`). Full `npx playwright test`: 31 passed (the new 8, `answer-correction.spec.ts`, `answer-aliases.spec.ts` including the three played-round tests, `room-page.spec.ts`). `npm run lint && npm run typecheck`: clean.

Specs the diff added or edited, judged: `answer-correction.spec.ts` and the `playRound` resend plus offered-name assertions in `answer-aliases.spec.ts` pass and cover what they claim. The unit and component tests were not rerun (the implementer and review recorded them).

## Mutation checks

Run in scratch `mutate-sch-041` (branch tip plus my spec), provisioned with `npm ci --cache /tmp/claude-1000/npm-cache`; no codegen is set, and `acceptanceSetup` was already satisfied. Each break was applied, the spec run, and the file reset (`git checkout -- <file>`, `git diff --exit-code` clean every time). Scratch removed.

| Break (production file, symbol) | Item it failed |
|---|---|
| service.ts `submitAnswer`: suggestion path also stores the typed text | test 1 (`myAnswer` null / answered `[]`), test 2 (phase), test 8 |
| service.ts `submitAnswer`: suggestion path stores and finalizes | test 2 (`Expected "answering", Received "revealed"`) |
| service.ts: suggestion computed before the round-closed check | test 6, `wrongRound` and `host` rows |
| service.ts: suggestion computed before the not-in-round check | test 6, `host` row only |
| service.ts: `answer_empty` check removed | test 6, `empty` row only |
| service.ts: already-answered check before the suggestion | test 6, the offered-suggestion assertion |
| service.ts: suggestion computed before `authenticate` | test 5 (401 became 200), and test 6 |
| service.ts: store write replaced by a no-op | tests 1, 2, 3, 4, 6, 8 |
| service.ts: stored text lowercased | test 1 `myAnswer` after the store |
| service.ts: suggestion body gains an extra key with the accepted answers | tests 1, 2, 4, 6 (`toEqual({ suggestion })`) |
| service.ts: stored view gains the prompt's accepted answers | test 1 stored-body `not.toContain("Kuririn")` |
| suggest.ts: rule 1 (exact name gives null) removed | test 3 |
| suggest.ts: empty-name filter removed | test 4 alias row |
| suggest.ts: any empty-name entry empties all targets | test 4 second row (`Zedd` suggestion) |
| suggest.ts: alias hit returns the typed text, not the entry name (rejected alternative: echo the typed form) | tests 2 and 8 |
| suggest.ts: close hit returns the matched form, not the entry `text` (rejected alternative: the alias form) | tests 1, 4, 6 |
| round-view.tsx: `onChange` no longer clears the suggestion | test 7 `toBeHidden` |
| round-view.tsx: Submit always sends the typed text | test 8 |
| round-view.tsx: Submit stays disabled after a suggestion | tests 7 and 8 |
| round-view.tsx: focus call replaced by a blur | test 7 `toBeFocused` |
| round-view.tsx: edit clears only when text differs case-insensitively (the normalized-compare alternative) | test 7 `toBeHidden` |
| round-view.tsx: send path lowercases the edited text | test 7 tail (`Krillion -> Krillin` exact) |

Choices named: by exact name before alias (rule order), entry name not alias form, raw text not normalized text for clearing. I deleted three assertions no break could fail on their own: the `not.toContain` entry-name loop on the suggestion body (subsumed by the exact `toEqual`), the 401 body `not.toContain("suggestion")` and `not.toContain("Krillin")` checks (a 401 error body cannot reach them under any realistic break). I merged a separate `answeredPlayerIds` assertion into the `myAnswer` one, and made the page text locators case-exact (Playwright `getByText` is case-insensitive by default, which let a lowercase break pass).

Tree record for the task checkout, before (status `?? e2e/answer-correction-api.spec.ts`, hash `2ad207912570ce770d4927fc5839a953218cfa3e`) and after (same listing, hash `c264c229cacc455147bf27d091a7180de82602f1`). The hashes differ only because I edited my own new spec after the first record. The scratch took all breaks and the checkout was never edited, and the listing matches. After the commit the tree is clean.

## Failures

None.

## Not expressible in this harness

- Deadline-past ordering and a missing prompt (`internal`): the timer is 60 s and the e2e store cannot withhold a prompt. The unit tests in `service.test.ts` cover both.
- The error-clears-suggestion and unmount cases: covered by the existing component tests.
