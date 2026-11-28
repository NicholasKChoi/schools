# SCH-044 acceptance-test (9)

- Branch `sch-044-draft-answers-form`, base tip `8c67c275f93992888853b8ca9957a43b6811929a`, stacked on `sch-043-draft-answers-server`.
- Verdict: PASS. No failures, no impl-defect, no spec-gap.
- New commit: `3a0dd30f08a337b5f5489eea65c36c512ae153ff` (one file, `e2e/draft-answers-form.spec.ts`, task branch only, not pushed).
- Harness ran: Playwright chromium 375x667 through `playwright.config.ts` (own dev server on 3100). `commands.acceptanceSetup` was run (`npx playwright install chromium`, `PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-1000/ms-playwright`). Port 3100 was free; nothing is running or listening now.

## Coverage decision

The implementer's `e2e/draft-answers.spec.ts` covers the 375 px no-overflow, collapsed-count, and open/close case. `create-room-form.test.tsx` (56 tests, passing) covers the form in jsdom with `draftAnswers` mocked. The new spec drives the same behavior in a real browser through the real `fetch` to `/api/drafts` (stubbed with `page.route` and held until the test replies) and the real `/api/rooms` handler. Each test pins a boundary the jsdom tests cannot: real focus, real network ordering, and the real create call.

## Tests written (`e2e/draft-answers-form.spec.ts`, 7 tests)

1. Queue: `MAX_PROMPTS` empty prompts make exactly `DRAFT_CONCURRENCY` calls in flight in prompt order, each `regenerate:false` with that card's text. Create and Draft answers are disabled and the status reads "Drafting…". The prompt input stays editable. A failed call starts the next target. A card removed in flight frees its slot once its call settles. After all settle, the failed card shows its status and a textarea, the other cards are collapsed, and Draft answers is disabled, so failed and removed cards are not retargeted.
2. Drafted form: collapsed cards with entry counts (2 entries, 1 entry), a typed card with no summary, Edit opens with `aria-expanded` true and the `Name | alias` text and focus, opening a second card closes the first, and the same button collapses. Regenerate sends `{prompt, regenerate:true}`, replaces the answers, and is disabled afterward. The test then creates a real room and asserts the `/api/rooms` payload (Lyon, Berlin, Oslo parsed from current text) and the navigation to `/r/<id>`.
3. Failed Regenerate: disabled for blank and for over-`PROMPT_MAX_LEN` text and enabled again for valid text. After a 503 the answers are unchanged, a status shows, and the control stays disabled.
4. Rate limit: two rate-limited cards produce one form message, which is not a `role="alert"` element inside the form. A successful Regenerate clears it.
5. Rate limit: the message clears on the next Draft answers tap, and a non-rate-limit failure does not bring it back.
6. Validation: Create is disabled while drafts are in flight. With two over-length collapsed cards and a third card open, submitting sends no `/api/rooms` request, opens the first bad card (which closes the open one), focuses its textarea, sets `aria-invalid`, shows its error, and keeps the other collapsed card's error visible beside its summary.
7. Draft answers stays disabled while a draft is in flight even when another prompt could be drafted, and a later tap requests only the new prompt.

Pass/fail: 7 of 7 pass. Full `npx playwright test` shows 39 passed (all specs). `npx vitest run src/components/create-room-form.test.tsx` shows 56 passed. `npm run lint && npm run typecheck` is clean.

Stated choice: submit goes through Enter in the password field (`submitWithEnter`), not a click on Create. The Next dev overlay badge covers the Create button at 375 px and intercepts the click (a dev-only artifact, noted in a comment). Enter in a field fires the same form submit event.

## Mutation checks

All breaks ran in scratch `mutate-sch-044` (created with `checkout.sh scratch ... sch-044-draft-answers-form sch-044-draft-answers-form sch-043-draft-answers-server`, removed afterward). Each break was made in `src/components/create-room-form.tsx`, the spec was run, and the file was reset with `git checkout -- <file>`. The script confirmed `git diff --exit-code` after each reset ("reset ok" printed every time). Provisioning in the scratch: `npm ci --cache /tmp/claude-1000/npm-cache` through `run.sh`; no codegen is configured, and `PLAYWRIGHT_BROWSERS_PATH` pointed at the browsers installed by `npx playwright install chromium` in the task checkout. Line numbers below refer to the spec after the final edit unless a break only names the failed line.

| Break (symbol in create-room-form.tsx) | Item it failed, on its own check |
|---|---|
| `startQueuedDrafts` cap `< DRAFT_CONCURRENCY` to `< 100` | test 1, `poll(held.length).toBe(DRAFT_CONCURRENCY)` (got 7) |
| `finishDraft` without the `startQueuedDrafts()` call | test 1, next target after a failure (expected 5, got 4) |
| `finishDraft` decrement only for non-removed ids | test 1, next target after a removal (expected 6, got 5) |
| queue `shift()` to `pop()` | test 1 prompt order, test 2 order |
| `isDraftTarget` drops the draft and requested checks | test 1, Draft disabled after a failed card (line 92) |
| `isDraftTarget` drops the blank-answers check | test 2, a typed-answers card is requested (line 104) |
| Create `disabled` drops `drafting` | test 1, test 6, Create disabled while in flight |
| Draft button `disabled` drops `drafting` | test 7, Draft disabled with another idle target (line 268 in the earlier file) |
| Draft button `disabled` drops `!some(isDraftTarget)` | test 1 line 92, test 2 line 114 |
| `draftStatus` without the `drafting` case | test 1, "Drafting…" |
| failed status text changed | tests 1, 4, 5 |
| regenerate-failed status text changed | test 3 |
| `entryCount` counts lines and `|` forms | test 2, "2 entries" |
| `toggleOpen` without focus | test 2 line 121, test 6 focus after Edit |
| `toggleOpen` focus only when none open | test 2 line 126 (second card focus) |
| `toggleOpen` without the collapse branch | test 2 line 128 (same button collapses) |
| `toggleOpen` ignores the click when another card is open | test 2 line 124 (first card closes) |
| `aria-expanded` set from `openPromptId !== null` | test 2 line 125, test 6 line 254 (first card false) |
| textarea shown always | tests 1, 2, 6, textarea count |
| `Edit` aria-label renamed | test 1 line 90, Edit count |
| summary shown for any card with answers | test 2 line 113, typed card has no summary |
| failed card textarea hidden | test 1 line 87, test 4 line 191 |
| `applyDraft` writes names only, not `formatAnswerLines` | test 2 line 120 |
| Regenerate `regenerate: true` to `false` | tests 2 and 3, request body |
| Regenerate prompt text uppercased | tests 2 and 3, request prompt |
| drop `regenerated: true` | tests 2 and 3, disabled after click |
| Regenerate guard: blank checked on untrimmed text | test 3, `"   "` row (line 167) |
| Regenerate guard drops the length bound | test 3, 201-char row (line 169) |
| `canRegenerate` always false | tests 2 and 3, enabled for valid text |
| failed Regenerate clears the answers | test 3, value stays "Paris" |
| Regenerate success keeps old answers | tests 2 and 4, replaced value |
| `noteRateLimit` never sets | tests 4 and 5, message shown |
| `noteRateLimit` sets on any failure | test 5, absent after a 503 |
| `noteRateLimit` does not clear on success | test 4, cleared by a successful Regenerate |
| `draftAll` without `setRateLimited(false)` | test 5, cleared on tap |
| rate message rendered per failed card | tests 4 and 5, exactly one match |
| rate message given `role="alert"` | test 4, no form alert |
| queue call `regenerate: false` to `true` | test 1, `every(!regenerate)` |
| queued prompt uppercased | tests 1, 2, 5, 7, prompt text |
| `handleSubmit` payload parses `[]` for drafted cards | test 2 payload, test 6 |
| `handleSubmit` without `setOpenPromptId(collapsed.id)` | test 6, card opens |
| `handleSubmit` uses `getElementById(first)?.focus()` (the old path) | test 6, `toBeFocused` |
| `handleSubmit` also calls `createRoom` after a validation error | test 6, `roomRequests` is 0 (line 252) |
| `errorProps` removed from the answers textarea | test 6, `aria-invalid` |
| `errorText(answersKey)` hidden for drafted cards | test 6 line 248 |
| `errorText(answersKey)` hidden for collapsed cards only | test 6, card 3 error beside summary |
| `router.push` removed | test 2, URL `/r/<id>` |
| Create `disabled` also while any card was requested | tests 1, 2, 6, re-enabled after settle |
| prompt input `disabled` while drafting | test 1, prompt fill |

Breaks that could not fail an assertion, and the assertions deleted for them: the final `held` length checks in tests 1, 2, 3, and 7 (a disabled button or a finished flow cannot add calls), and test 6's "first card's textarea gone after the submit opens the second", since the form holds one open id and no break can leave both open while still passing the earlier assertions. Test 7 was added after the first run showed that no break of the Draft button's in-flight disabling failed anything: in tests 1 and 2 every card was `drafting`, so it was not an idle target either way.

Tree record before the scratch (task checkout, spec untracked, before my later spec edits): status `?? e2e/draft-answers-form.spec.ts`, hash `a5061443a7f797bb59cfe92b11319fe439762c74`. After the scratch was removed and the final spec committed, the status is empty and the hash is `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. The two differ only by my own spec edits (assertions deleted, test 7 added) and the commit. No production file in the task checkout changed (`git status` clean after the commit).

## Criteria and gaps

- Not repeated here because `create-room-form.test.tsx` covers them well and a browser adds nothing: Regenerate during a full queue starting at once (queue case c), the `submitting` Draft-disabled condition, a card whose late result was ignored (stale answers typed mid-draft), a queued card removed before its turn, and removing the open card. In e2e these need a controllable mid-flight state that only the jsdom mock gives cleanly. I did not break these in e2e.
- A submit event during drafting sending nothing is covered by the disabled Create assertion only: browsers do not fire implicit submission through a disabled submit button, so an e2e test cannot dispatch the event without bypassing the UI. The jsdom test covers it.
- Visual overflow at 375 px with the worst-case list is in `e2e/draft-answers.spec.ts` (passes, 11 of 11 in the full run). I judged it by running it; it was not mutation checked by me (the implementer recorded its own breaks).

## Out-of-scope notes

- Review note 1 stays true: if every in-flight card is removed, nothing on screen counts as drafting, so Create and Draft answers enable while the orphan call is pending. No effect on results. I did not test it.
- The Next dev overlay badge at the bottom left intercepts clicks on the last button at 375 px in dev. Dev only.
