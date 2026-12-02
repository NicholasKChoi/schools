# SCH-078 acceptance-test 13

Branch sch-078-saved-packs-form, tip d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1, task checkout reused (clean status).

## Tests written

None. The diff already adds `e2e/saved-packs.spec.ts`, which covers every ticket criterion observable through the browser boundary:
- Pack saved from a 2-prompt form is listed after a reload; a fresh `browser.newContext()` shows no "Your packs".
- Load, then Create room, gives a player view showing the current prompt and never the other prompt's text.
- Saving under the same name (different case and spacing) after the confirm replaces the pack, leaving one listitem and the changed count; Delete removes the section and focuses Save as pack.
- A 30-character name fits at 375 px in both themes.

Form-level criteria (order, prefill, error modes, focus) are pinned by the unit tests in `src/components/create-room-form.test.tsx`, which the implementer owns and review approved. I added nothing, so there is no duplicate coverage.

## Run

One run.sh command: `npx playwright install chromium && timeout 500 npx playwright test e2e/saved-packs.spec.ts e2e/prompt-packs.spec.ts e2e/prompt-packs-loaded-cards.spec.ts e2e/draft-answers-form.spec.ts e2e/confirm-action-focus.spec.ts`

Result: 24 passed, 0 failed, 0 skipped. The harness ran (Playwright booted its own dev server on port 3100 with the in-memory store; it exits with the run). Existing specs for the touched form (prompt packs, loaded cards, draft answers form, confirm-action focus) all pass. The saved-packs spec tests were judged against their claims: each asserts a state change (absence before action, presence after; count 2 to 1; section gone).

Commit SHA: none (no test files written; tip unchanged at d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1). Lint not run (no files written).

## Skipped tests

None.

## Mutation checks

None required: I added no tests, rows, or assertions, and changed no existing ones. No scratch checkout was created and the task checkout was not edited (status empty before and after).

## Failures

None.

## Criteria not expressible in this harness

None beyond the ticket's stated unverified assumption (real phone browser restart; covered by the M6.5 preview run).

## Verdict
verdict: PASS
tip: d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1
