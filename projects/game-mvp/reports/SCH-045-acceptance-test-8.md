# SCH-045 acceptance-test 8

Branch `sch-045-draft-button-per-card`, tested from tip 57798eb in the task checkout `worktrees/sch-045-draft-button-per-card`. I committed one new spec file in two commits. Tip is now 01b2efe534152eba5daebf2fcb93cd181720b46f.

## Tests written

The new file is `e2e/draft-card-button.spec.ts`. The existing `e2e/draft-answers-form.spec.ts` (edited by the diff) already covers these criteria, so I did not duplicate them:
- card button `regenerate: false` and `true`
- typed-answers overwrite while a request is in flight
- failed redraft
- repeated redraft
- failed-then-redrafted card
- disabled bounds
- another card's flight
- 375 px MAX_PROMPTS layout
- rate-limit clear

The new tests cover what that spec leaves open:

1. "a top-button result that lands after the host typed is ignored, and either button can draft the card again": typed answers are kept, no summary or Edit button shows, and the card is not drafted. A second top-button draft after the box is cleared sends `regenerate: false`. A card-button draft after an ignored result also sends `regenerate: false`.
2. "a card button starts at once with the queue full, and the queued cards still start as slots free": a queued card's button is disabled, a card with typed answers drafts at once beyond `DRAFT_CONCURRENCY`, and the queued card starts when a slot frees.
3. "a failed card-button first draft leaves typed answers untouched and shows the could-not-draft status".
4. "a card-button result for a card removed in flight changes nothing and frees the form": Create room is blocked, then enabled after the removal.
5. "a card button blocks Create room and the top button while it is in flight, and releases them after": the card's own button is disabled and another card's button stays enabled.
6. "a rate limited card button shows the form message, and a later card-button success clears it".

## Results

- `npx playwright install chromium` (acceptanceSetup) ran. The harness booted its own dev server on port 3100.
- `e2e/draft-card-button.spec.ts`: 6 of 6 pass.
- Full `npm run test:e2e` at tip 01b2efe: 63 passed, 1 failed.
  - The failure is the known unrelated `e2e/merge-suggestions.spec.ts:76`, which also fails on origin/main. It is not classified against this ticket.
  - `draft-answers.spec.ts`, `draft-answers-form.spec.ts` (including its edited tests), `answer-correction*`, `answer-aliases` and `room-page` all pass.
- `npm run lint && npm run typecheck`: clean.
- No server or browser process of mine is left running. Nothing listens on port 3100.

## Mutation checks

All checks ran in the `mutate-sch-045` scratch, provisioned with `npm ci` and `npx playwright install chromium` through `run.sh`.
Each break was made in `src/components/create-room-form.tsx` and reset with `git checkout --`, and `git diff --exit-code` was clean each time.

| Break | Test | Failing assertion |
|---|---|---|
| M1 `applyDraft` (:71) drops the ignore-late-result line | test 1 | `toHaveValue("Oslo")` (:51) |
| M1b ignored result sets `draft: "drafted"` instead of `"idle"` (:71) | test 1 | `toHaveValue("Oslo")` (:51), the textarea is collapsed |
| M8 queue sends `regenerate: true` (`startQueuedDrafts`, :241) | test 1 | `held[1]` `regenerate: false` (:60) |
| M9 `isDraftTarget` (:56) targets only failed cards, the alternative of a mark blocking a second top-button draft | test 1 | failed (own test) |
| M7 `draftCard` (:261) inverts the regenerate flag | tests 1, 2, 3 | `toMatchObject` `regenerate: false` (:72 and :93) |
| M2 `draftCard` (:260) takes a queue slot (`activeDrafts++`) | test 2 | `held[N+1]` assertion (:97), the queued card never starts |
| M2b `draftCard` returns when the queue is full (:259) | test 2 | `held[N]` assertion (:93) |
| M3 `applyDraft` failure branch clears answers (:69) | test 3 | `toHaveValue("Oslo\nBergen")` (:111) |
| M3b failure branch does not set `failed` (:69) | test 3 | status `toHaveText` (:110) |
| M4 `settleDraft` (:224) applies a removed card's result to every card | test 4 | `getByText(/entr(y\|ies)$/)` `toHaveCount(0)` (:131) |
| M5a `draftAll` button disabled ignores card flight (:387) | test 5 | top button `toBeDisabled` (:144) |
| M5b `drafting` ignores card flight (:185) | test 5 | Create `toBeDisabled` (:143) |
| M5c card button disabled by any flight (:~442) | test 5 | `cardButton(page, 2)` `toBeEnabled` (:146) |
| M5d `canDraftCard` ignores `pending` (:63) | test 5 | `cardButton(page, 1)` `toBeDisabled` (:145) |
| M6a `noteRateLimit` success does not clear (:220) | test 6 | message `toHaveCount(0)` (:173) |
| M6b `noteRateLimit` never sets rate-limited (:221) | test 6 | message `toHaveCount(1)` (:163) |

- Rework from the checks: the first version of test 4 passed under M4, because its assertions ran before the late result landed. I added a `waitForResponse` and a 300 ms settle, committed as 01b2efe, and M4 now fails it. The M6a break first had a syntax error, so I redid it as `void 0`.
- Choice stated by test 1 ("either button", the top button's blank-answers rule): the substituted alternative is M9 (a mark-style target rule that blocks the top button). The alternative to `regenerate: false` is M7, and the alternative to the queue-slot rule is M2.
- tree-record on the task checkout:
  - Before: status `?? e2e/draft-card-button.spec.ts`, hash `dcafac0e52eabc9bb332182134760f68c7fc4cd7`.
  - After: empty status, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
  - The two differ only because I committed that test file, the one allowed edit, between the records. The scratch was created from the committed tip, so it held no untracked state.
  - No non-test file in the task checkout was touched. `git status` is clean.
- The scratch was removed with `checkout.sh remove`, and the scratch script directory was deleted.

## Failures

None attributable to this ticket. The only failure is the known unrelated `e2e/merge-suggestions.spec.ts:76`.

## Criteria not expressible in this harness

None. The per-card wording and the `wrap-anywhere` class are not asserted directly. The 375 px no-overflow check already sits in the existing spec.

## Verdict
verdict: PASS
tip: 01b2efe534152eba5daebf2fcb93cd181720b46f
