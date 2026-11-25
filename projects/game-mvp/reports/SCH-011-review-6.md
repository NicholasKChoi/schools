# SCH-011 review (6)

- Branch `sch-011-create-room-home-page`, tip `912e943`, base `origin/main`. Full review (first review of this ticket).
- Scratch: `worktrees/review-sch-011-create-room-home-page` (removed after this report).

## Verdict: REQUEST CHANGES

The code matches the contract and I found no correctness defect in it. One blocking finding: a test assertion has no recorded mutation break.

## Blocking findings

1. `src/components/create-room-form.test.tsx:78` - test - The payload test's `expect(createRoomMock).toHaveBeenCalledTimes(1)` has no failing break in any implementer report's Mutation checks. The breaks recorded for this test (f1-f5) fail at :80, :81 and :93, and nothing fails at :78. This assertion is the only check in the payload test that a valid submit sends exactly one request, and that is the irreversible side effect the ticket's high risk rests on. Under the gate rule, an item with no entry blocks. - Direction: keep the assertion, because without it `mock.calls[0][0]` at :79 fails as a TypeError and not as an assertion. Run one break and record it in the next implementer report. Break: in `src/components/create-room-form.tsx:173` (`handleSubmit`), add `void createRoom(parsed.data);` before `const result = await createRoom(parsed.data);`. That is a working double-send. Before the break, the call count is 1. After it, the count is 2 and the test fails at :78 with "expected 2 to be 1" (or the equivalent message). The fix is a record only and needs no code change.

## Spec gaps

None.

## Acceptance criteria

| # | Criterion | Verdict | Evidence |
|---|---|---|---|
| 1 | `parseAnswerLines` table | pass | `parse-answer-lines.test.ts:6-18` has 9 rows. Each row has a failing break (p1-p10), including working rejected alternatives: LF-only split (p6), `=` as a separator (p7), dedupe (p9) and sort (p10). |
| 2 | Payload test | pass (record gap at :78, finding 1) | `create-room-form.test.tsx:64-95`: non-default timer 90, two prompts, CRLF/blank/padded textarea, key-set check at :80, `toEqual` at :81, per-answer keys at :93. f1 (raw lines) and f2/f3 (`hostName`) fail. |
| 3 | Initial state, add/remove, cap | pass | :99-130. Default timer comes from `DEFAULT_TIMER_SECONDS`, focus moves to Prompt 2 text, Remove is disabled on the last prompt, and the cap loop runs to `MAX_PROMPTS`. f20 (hard-coded `>= 10`) fails. |
| 4 | Inline validation | pass | :136-186. The table covers empty password, empty prompt text, an over-long answer in prompt 2 (built from `ANSWER_MAX_LEN`) with clean checks on the other fields, and two invalid fields focusing the earlier one (f28 `findLast` fails). Each row checks that `createRoom` is not called. |
| 5 | Success order | pass | :190-203. The test checks `saveSession` args, the push path, and `invocationCallOrder`. f38 (swapped order) and f36 (`player` role) fail. |
| 6 | Failure and busy | pass | :205-239. Rows are `store_unavailable` and `network_error`. While pending, the button is disabled with the busy label, and a second `fireEvent.submit` sends no second request (f44). Afterwards the alert shows the message, inputs are kept, the button is re-enabled, and there is no saveSession or push. |
| 7 | `initialPrompts` | pass | :267-284 (f55-f58). The omitted case is covered by the initial-state test at :101-103. |
| 8 | Metadata, home page, SVGs, build | pass | `page.test.tsx` (g1-g6). I ran `npm run build` and it passed with `○ /` prerendered static. `public/` no longer exists. A grep of the repo (excluding node_modules/.next/.git) finds no reference to `{file,globe,next,vercel,window}.svg`. |
| 9 | (respec 1) Client-safe | pass | The build passes with the page importing the form. `parse-answer-lines.test.ts:1` is `// @vitest-environment node`. `parse-answer-lines.ts` imports only `./types` (type), and `eslint.config.mjs` now lists it under the shared-module rule. The form imports the schema and limits from `@/lib/game/*` and `createRoom`/`saveSession` from `@/lib/client/*`. Messages interpolate the limit constants, and no URL or session key is redefined. |
| 10 | lint, tsc, build, test | pass | All run in the scratch after `npm ci`: `npm run lint && npm run typecheck` clean, `npm run build` passes, `npm test` 16 files 374/374. |
| 11 | No invariant regressions | pass | See below. |

## Invariants touched

- No answer shown before the reveal: holds. The form renders only the host's own inputs.
- One server-side matching function: holds. `parseAnswerLines` only splits, trims and collapses whitespace for the payload, the same as `normalizeName` in `schemas.ts:56`. The form never compares answers and imports neither `normalize` nor `match`.
- Room password gates the room: holds. The password reaches only `createRoom(parsed.data)`. `saveSession` gets `{ role: "host", token }` (`create-room-form.tsx:176`), and nothing else writes to storage.
- Prompts stay hidden until played: holds. Prompts live in component state and the create request only. Activity keeps them in the host's own hidden page, which only the host sees.

spec-checklist items: Contracts (names match design/M1 Modules: `parseAnswerLines`, `CreateRoomForm`, `initialPrompts`), Scope (nothing out of scope; no invented constant; every limit comes from `limits.ts`), Naming, and Game rules all hold. No route handler or server action is added.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## UI inspection

Did not run. `commands.preview` is set, but Playwright is not installed in the repo: the task checkout's `node_modules` has no `playwright` or `@playwright/test` package. I judged the UI from the code instead. The page is `max-w-md px-4`, so it is phone-width first. Inputs are `w-full`, labels are plain text that wraps at word boundaries, and there is no fixed width, `overflow-hidden` or `truncate`. Disabled and enabled buttons differ by `disabled:opacity-40` or `-60`, plus the busy label. Dark-mode colors are set for inputs, buttons and error text. I found no visible defect in the code.

## Non-blocking notes

- `create-room-form.tsx:126-132`: the Activity reset clears `inFlight` and `submitting` unconditionally. Suppose the page is hidden while a create is still pending: the host reaches `/` through an in-app link (the design's ended screen will link home), submits, and presses Back within the request window. The guard is then cleared. Forward shows an enabled button while the first request is still in flight, so a second create can start. When the first request settles, it calls `router.push` from the hidden page. In this branch the sequence cannot happen, because no in-app route links to `/` yet. Consider the docs' `shouldReset` pattern: set a ref just before `router.push` and reset only when it is set.
- `create-room-form.tsx:27-30`: the element ids are fixed and generic (`password`, `timerSeconds`, `prompt-0-text`). With `cacheComponents`, Activity keeps hidden pages in the DOM, so a later page that uses `id="password"` (for example a join form) would collide with the hidden home form for `htmlFor` and `getElementById`. Prefixing the ids with `useId()` avoids this. Nothing collides today.
- After a successful create and Back, the preserved form still holds the password and prompts. The ticket allows this, and Activity's default keeps drafts.
- The over-long password, over-long prompt text and too-many-answers messages in `describeIssue` have no test. The implementer already noted this as out of scope, and no criterion names them.

## Coverage

- Reviewed: every file in `git diff origin/main...HEAD`: `eslint.config.mjs`, `src/app/{layout,page,page.test}.tsx`, `src/components/create-room-form{,.test}.tsx`, `src/lib/game/parse-answer-lines{,.test}.ts`, and the five deleted SVGs.
- Context read: `src/lib/game/{schemas,limits}.ts`, `src/lib/client/{api,session}.ts`, the sibling tests `normalize.test.ts` and `api.test.ts` (table and mock style match), `vitest.config.mts`, and the installed `preserving-ui-state.md` guide, which backs the reset-effect comment.
- Doc claims checked against the code: the `parseAnswerLines` doc, the `describeIssue` doc, the Activity reset comment (docs lines 15-17 and 179-209), the metadata description and the page copy. All hold.
- REPO.md Review checklist: Every diff (Next docs for metadata, useRouter and Activity checked; no request data under `cacheComponents`, and the build is static; the `"use client"` import list is react, next/navigation, a type-only zod import, `@/lib/client/*` and `@/lib/game/*`, none server-only). App UI (game state is client-owned until the create; no answer comparison). Shared code (`next.config.ts` is untouched).
- No `REVIEW.md` exists. LESSONS.md has no entries, and `exemplars` is empty.
- Not run: the UI inspection (Playwright is absent). I ran no mutations, as the gate requires.
