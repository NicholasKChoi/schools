# SCH-044 review (8)

- Ticket: SCH-044, Draft answers from the create form (Feature, risk high)
- Branch: `sch-044-draft-answers-form`, tip `8c67c275f93992888853b8ca9957a43b6811929a`, stacked on `sch-043-draft-answers-server` (`db9945d`)
- Diff: `git diff sch-043-draft-answers-server...HEAD`. Three files: `src/components/create-room-form.tsx` (+217/-32), `src/components/create-room-form.test.tsx` (+542), `e2e/draft-answers.spec.ts` (+75)
- Mode: full review (first review of this ticket)

## Verdict: APPROVE

## Blocking findings

None.

## Spec gaps

None.

## Acceptance criteria

| # | Criterion | Verdict | Evidence |
|---|---|---|---|
| 1 | Queue: prompt order, at most `DRAFT_CONCURRENCY` in flight, `{prompt, regenerate:false}`, next starts on resolve | pass | `startQueuedDrafts` (tsx:229-238) loops while `activeDrafts < DRAFT_CONCURRENCY` and shifts from the front. `finishDraft` (tsx:220-227) starts the next. Test test.tsx:465-478 asserts the precondition `MAX_PROMPTS > DRAFT_CONCURRENCY` (7 > 4), the first batch's requests, and the growth per settle. Breaks m01, m02, m03. |
| 2 | Slots freed on every outcome; Regenerate outside the queue | pass | `finishDraft` always decrements and pumps, including for a removed id. `regenerate` (tsx:251-263) does not touch `activeDrafts` or the queue. Tests: test.tsx:480-500 has rows (a) failure and (b) removed in flight; test.tsx:502-518 covers (c) Regenerate during a full queue, which starts at once and still gives `texts[C+1]` on the next free slot. Breaks m04, m05, m06, m07, m83. |
| 3 | Draft answers enabled only when not submitting, nothing in flight, and some target exists; non-targets are not requested | pass | tsx:387 and `isDraftTarget` (tsx:57-59). test.tsx:522-529 covers text. test.tsx:531-570 has the draft, Regenerate and submitting rows, each with a target present and enabled after release. Non-targets: typed answers and blank text (test.tsx:572), drafted (647), failed (768), and late-ignored (728). |
| 4 | `MAX_PROMPTS` calls on the tap, none later, one Regenerate per drafted card | pass | test.tsx:581-612 covers drafted, failed, and ignored-then-cleared cards. A second Regenerate click sends nothing (608-610). Breaks m17-m21, m24. |
| 5 | Drafted card collapsed: no textarea, entry count, Edit `aria-expanded=false`; counts entries for two lists | pass | tsx:427-466. test.tsx:616-628 checks `cities` (3 entries, 6 forms) and `fruits` (2 entries, 3 forms) after first checking the textarea exists. Breaks m26, m27. |
| 6 | Edit opens with focus and `Name \| alias` text; one open at a time; same button collapses | pass | `toggleOpen` (tsx:265-272), and focus goes through `focusAfterRender`. test.tsx:630-645. |
| 7 | Count follows edits; cleared card shows 0 entries, stays drafted, not retargeted | pass | `entryCount(p.answers)` uses current text (tsx:80-83, 429). test.tsx:647-663. |
| 8 | Late result after typing ignored, never retargeted; removed card's result ignored; queued removed card never requested; changed prompt text still fills | pass | `applyDraft` (tsx:67-71), `removedIds` and queue filter (tsx:208-213). Tests: test.tsx:728-742, 744-752, 754-766. |
| 9 | Failures set `failed` with status and editable textarea, no retarget; one form-level rate-limit message, not the alert; clears on tap, draft success, Regenerate success | pass | `noteRateLimit` (tsx:215-218), `setRateLimited(false)` in `draftAll`. Tests: test.tsx:768-787 (three codes), 789-796, 798-830 (three clear rows, each with the message shown first). |
| 10 | Regenerate: current text, `regenerate:true`, replaces on success, status on failure, disabled from click, bounds on trimmed text | pass | `canRegenerate` (tsx:62-65) matches `DraftAnswersRequestSchema.prompt = trimmedText(PROMPT_MAX_LEN)` (schemas.ts:103). Tests: test.tsx:834-847, 849-861, 863-882 (blank, over, at max, at max once trimmed). |
| 11 | Create disabled while in flight, submit sends nothing, re-enabled after; prompt text stays editable | pass | tsx:276, tsx:492. test.tsx:886-917 has draft and Regenerate rows and checks that Create is enabled before the action. |
| 12 | Validation error on collapsed card opens it, closes the other, focuses the rendered textarea; other collapsed card's error stays visible | pass | tsx:290-299; `errorText(answersKey)` is outside the open/collapsed branch (tsx:467). test.tsx:705-724. |
| 13 | Removing open card leaves none open; removing a collapsed card keeps the open one | pass | tsx:211. test.tsx:665-674. |
| 14 | Typed and given cards keep textarea, no summary | pass | Only `draft === "drafted"` collapses. test.tsx:676-689. |
| 15 | Payload is the same shape, parsed from current text, collapsed or open | pass | `handleSubmit` maps every card through `parseAnswerLines(p.answers)` (tsx:281-284). test.tsx:691-703. |
| 16 | e2e at 375 px with `/api/drafts` stubbed, worst-case list, no horizontal scroll before and after opening, relative limits import | pass (by reading plus the implementer's run) | `e2e/draft-answers.spec.ts:93-147`. Prompt 1 is stubbed with `DRAFT_MAX_ENTRIES` entries × `MAX_ALIASES_PER_ENTRY` aliases at `ANSWER_MAX_LEN`, and the import is `../src/lib/game/limits`. The implementer records 11 passed on the final tip, with e2e breaks e1-e9 matched to lines 134-146 (verified against the file). |
| 17 | Pre-existing tests keep assertions; edits listed | pass | The only edits are the `draftAnswers` added to the api mock (the Scope rule) and the e2e file-level `test.skip`, moved unchanged into the `POST /api/drafts` describe. Assertions are unchanged. |
| 18 | lint, typecheck, test, build pass | pass | I ran each in the review scratch: `npm run lint && npm run typecheck` was clean, `npm run build` succeeded, and `npm test` gave 42 files, 1457 passed and 63 skipped. |
| 19 | No INVARIANTS.md regressions | pass | See below. |

## Invariants touched

- **No answer shown before the reveal** (`src/components/**`): holds. The create form is host-only, and the change renders no player answers.
- **One server-side matching function** (`src/**`): holds. The client only counts `parseAnswerLines(...).length` and never compares answers.
- **Prompts stay hidden until played** (`src/**`): holds. Prompt text goes only from the host's page to `/api/drafts`, and no room-state payload changes.
- **Room password gates the room**: not affected. No route handler or `src/lib/**` change.

The spec-checklist Contracts, Scope, Naming and Game rules items hold. Names match the design: `draft`, `regenerated`, `openPromptId`, `DRAFT_CONCURRENCY`. No out-of-scope behavior was added, and no new constant was invented.

## Test-quality and mutation-record check

- Every added test, row and assertion in `create-room-form.test.tsx` (lines 398-918) and in the e2e test has a failing break in `SCH-044-implementer-7.md`. I walked each assertion line against the table: queue 466-517, button 522-610, drafted cards 618-723, results 735-829, Regenerate 840-881, Create 901-916.
- Shared assertion lines in tables are matched in at least one row, and each row has its own break. For example, the prompt-bounds rows have m66, m67, m68 and m69 at 873, m78 at 875, m70 at 879, and m24 at 881.
- No assertion only restates a state that already held before the action. Each test either checks the opposite state first (textarea present 618, Create enabled 901, Regenerate enabled 852, message shown 827) or asserts a change.
- Repeated setup goes through helpers: `renderPrompts`, `draftCards`, `tapDraft`, `settle`, `click`. Cases that differ only in input are `it.each` tables (slot outcomes, button disabling, failure codes, rate-limit clears, prompt bounds, Create while drafting). This matches the exemplar `src/components/room/round-view.test.tsx`.

## Doc claims checked

- tsx:32 "Set when Draft answers targets the card and never cleared…" is true. Only `draftAll` sets `requested: true` (tsx:245), and only `newCard` writes `false`.
- tsx:61 "Mirrors the draft request schema's prompt bounds…" is true. The schema is `trimmedText(PROMPT_MAX_LEN)`, and the function trims, then requires non-empty and `<= PROMPT_MAX_LEN`.
- test.tsx:34 and test.tsx:457 match their code.
- The e2e `entryCount` doc (spec:96) matches the stub.

## Linter

`npm run lint && npm run typecheck` is clean (ESLint 9 with next core-web-vitals and typescript, `tsc --noEmit`).

## Review bot

Skipped: `REPO.md` has no `reviewBot` block.

## Conventions

- The status lines use `role="status"` like `src/components/room/lobby-view.tsx:67-69`.
- The new buttons reuse the form's `secondaryButtonClass` (tsx:333).
- Imports go through `@/` (REPO.md convention).
- The test file reuses the existing `field`, `button`, `type` and `submit` helpers (test.tsx:50-72).
- The api mock is extended in place (test.tsx:21), matching `src/lib/client/api.test.ts`'s single mock style.
- No ticket ids or factory pointers appear in code, tests or the commit message.

## UI inspection

- **Setup:** I served the task checkout with `npm run dev -- --port 3217` and stubbed `/api/drafts` with `page.route` in `inspect.cjs`. Prompt 1 got 250 entries × 5 aliases at 80 characters, prompt 2 got 2 entries, and prompt 3 got `rate_limited`.
- **States loaded at 375 and 1280 px:**
  - the initial form;
  - after Draft answers, with cards 1 and 2 collapsed, card 3 failed, and the form-level rate-limit message;
  - card 1 open, with Regenerate enabled;
  - after Regenerate, with the button disabled and the rate-limit message cleared.
- **Checks in every state:**
  - clipped overflow: none;
  - sibling overlap: none;
  - mid-word wraps outside textareas: none;
  - document `scrollWidth` equals `clientWidth` (375/375 and 1280/1280).
- **Computed style:** the Regenerate opacity is 1 when enabled and 0.4 when disabled, so the two states look different.
- **Screenshots read:** `w375-drafted-collapsed`, `w375-regenerated`, `w1280-open1`. The summary row (`250 entries` | Edit | Regenerate) fits on one line at 375 px. The failed card shows its status and textarea. The only overlay is Next's dev "Cache disabled" badge.
- **Cleanup:** the server was stopped (`serve.sh stop 3217`, port free).
- **Setup note:** the first attempt used `127.0.0.1`, where Next blocks dev HMR across origins and the page never hydrated. Using `localhost` fixed it. This does not affect the app.

## Non-blocking notes

1. `create-room-form.tsx:181`: `drafting` is derived from cards, so once the host removes every card whose call is in flight, nothing on screen counts as drafting. Create and Draft answers then enable while the removed card's call is still pending. There is no material effect: `finishDraft` ignores that result, and `activeDrafts` still caps any new tap's calls at `DRAFT_CONCURRENCY`. Noted only because "Create is disabled while any draft is in flight" is literally untrue for that orphan call.
2. A card removed in flight frees its slot when its call settles, not at removal (tsx:220-227). This keeps at most `DRAFT_CONCURRENCY` requests actually in flight, which I read as the design row's intent. Test row (b) settles the call before asserting.
3. The `role="status"` paragraphs are mounted together with their text (tsx:422-426). Some screen readers do not announce a live region inserted with its content. This is the same pattern as `lobby-view.tsx:67`, so it is not a departure.
4. The form is now 500 lines, at the ticket's "~500 lines" point where moving the drafting state to a hook was allowed but not required.
5. The ticket calls `e2e/draft-answers.spec.ts` new, but SCH-043 created it. Moving the `ANTHROPIC_API_KEY` skip into the endpoint describe is correct: the stubbed UI test must not stand down when a key is set.

## Coverage

- **Reviewed in full:**
  - `src/components/create-room-form.tsx`;
  - the added tests in `src/components/create-room-form.test.tsx` and their helpers;
  - `e2e/draft-answers.spec.ts`;
  - the supporting `src/lib/client/api.ts` (`request` never rejects, so `.then` without `.catch` cannot strand a slot);
  - `src/lib/game/limits.ts`;
  - `DraftAnswersRequestSchema`;
  - the design M3 "Create form (host)" rows.
- **Not run:** the e2e spec (acceptance-test's job); I judged it by reading it and the implementer's run record.
- **REPO.md review checklist:**
  - "Every diff": no new Next.js API is used. The one `"use client"` file changed imports only `@/lib/client/api`, `@/lib/client/session`, the shared `limits`, `parse-answer-lines` and `schemas`, and the type from `types.ts`; none is server-only.
  - "App UI" (`src/app/**`): not touched.
  - "Shared code": `next.config.ts` is not touched.
- **LSP:** not available. Callers of the changed symbols are local to the file.
- **Scratch:** `review-sch-044-draft-answers-form` is removed after this report.
