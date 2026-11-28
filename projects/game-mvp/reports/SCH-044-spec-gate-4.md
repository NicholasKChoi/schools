# SCH-044 spec gate (report 4)

Ticket: `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-044-draft-answers-form.md`. Base `origin/main`. SCH-040 and SCH-043 were read from their tickets and the design (`design/M3.md`), since neither has a branch. `ticket-lint.py --graph ... --spec` printed no errors or warnings. I made no scratch checkout and read code with `git show origin/main:<path>`.

## Verdict: NEEDS_SPEC

Two gaps, both on the high-risk request queue (items 2, 16) or the design (items 8, 17). The re-spec 1 folds from report 2 are confirmed.

## Report 2 follow-through (confirmed)

- Risk is `high` in the ticket and the TASK-GRAPH row.
- The client call shape `draftAnswers({ prompt, regenerate })` matches the design Contracts line.
- The rate-limit message is one element, found by its text, not the `formError` alert, and clears on the next tap or a success.
- Regenerate is disabled on blank or over-length prompt text. `PROMPT_MAX_LEN` 200 matches the request schema.
- The "at most 7 drafts" bound is now strict through the requested mark.
- The queue test asserts `MAX_PROMPTS` > `DRAFT_CONCURRENCY` first.
- The e2e spec imports `limits.ts` relatively. `limits.ts` imports nothing at the base, and `tsconfig.json` includes `**/*.ts`, so the lint and typecheck pass over it.

## Gaps

1. **Queue (items 2, 16) - Regenerate versus the concurrency cap, and the slot-release rules, are unspecified and untested.** Not mechanical.
   - Why an implementer would guess:
     - The ticket says Draft answers runs at most `DRAFT_CONCURRENCY` calls at a time. It also says a Regenerate "counts as in flight" and is available on an open drafted card.
     - An open drafted card can be Regenerated while other cards are still queued or drafting. The Draft answers button is disabled then, but Regenerate is not.
     - The ticket does not say whether that call counts toward the cap or runs outside the queue. The two choices give different numbers of calls in flight.
     - Criterion 1 says "when one resolves the next starts". No criterion says a failed call, or a call whose card was removed while in flight, also frees its slot.
     - A queue that stalls on a failure or on a removed card passes every current criterion, and it is a hotspot (order of operations on the queue).
   - Proposed fix:
     - State that Regenerate is outside the queue and does not consume or wait for a slot. Or state that it counts and the queue waits. Either is fine, but pick one.
     - Add a test criterion: with more targets than `DRAFT_CONCURRENCY`, a call that fails and a call whose card was removed while it was in flight each start the next queued target. A test fails if the queue stops there.
     - If Regenerate is outside the queue, add a test that a Regenerate during a running queue does not lower the number of Draft calls in flight.

2. **Decisions and rule exceptions (items 8, 17) - the ticket diverges from the design on retargeting an ignored card, and the design still states the old rule.** Mechanical on the design side, because the ticket's rule is the intended one.
   - The ticket adds a requested mark. A card whose late result was ignored returns to `idle` but is never targeted again, also after the host clears its answers.
   - `design/M3.md` Behavior rules "Create form (host)" says otherwise:
     - Row 337 targets "prompts in order with non-blank text, blank answers, and `draft` `idle`".
     - Row 336 states the enable condition without the mark.
     - Row 340 lists the new `PromptDraft` fields as `draft` and `regenerated` only.
     - Row 347 says an ignored result leaves "the card stays `idle`", which under row 337 makes it a target again after clearing.
   - The ticket's Source cites that design, and the Criteria map for M3.4 says "no retarget after a draft". An implementer who reads the design gets the old rule.
   - Proposed fix: the manager edits the design (rows 336, 337, 340, 347) to state the requested mark and that an ignored card stays requested, so the design and the ticket agree. The ticket needs no change for this gap.

## Items checked, no further gap

- **1 Grounded scope**:
  - `create-room-form.tsx`, `focusAfterRender`, `handleSubmit`, `collectErrors`, `fieldOrder`, `secondaryButtonClass`, `toDrafts` and `addPrompt` exist at the base (read in report 2, unchanged).
  - `e2e/room-page.spec.ts` has `expectNoHorizontalOverflow`.
  - `playwright.config.ts` sets 375x667.
  - New files are labelled new.
- **2 Testable criteria**:
  - Existing-test search: `create-room-form.test.tsx` mocks `@/lib/client/api` with only `createRoom` (line 16). Scope names it, so the mock gains `draftAnswers`.
  - `queryByLabelText(/name/i)` (line 129) is named with a rule for the new accessible names.
  - `button("Add prompt")` and `createButton()` use exact names, so a "Draft answers" button does not collide.
  - No other e2e spec touches the create form.
  - No criterion pins a count, a line number, or a closed list. The limits are read from `limits.ts`.
- **3 Open questions**: none.
- **4 Invariants**: the form shows only the host's own lists. It computes no sameness and shows no player answers. The four listed invariants are the right ones and nothing is contradicted.
- **5 Contracts**: `DraftAnswersRequest`, `ApiResult<DraftAnswersResponse>`, `rate_limited`, `draft_unavailable`, `DRAFT_CONCURRENCY`, `DRAFT_MAX_ENTRIES`, `MAX_ALIASES_PER_ENTRY`, `formatAnswerLines` and `MAX_PROMPTS` 7 match the design and SCH-040/SCH-043.
- **6 Size**: about 260 business lines in one component, which is within the limit.
- **7 Diagram**: present, and matches the requested-mark rule.
- **9 On merge**: `none` is valid.
- **10 Risk**: `high` is right for the queue and the late-result ordering. `criticalPaths` is empty.
- **11 Docs**: no README, usage text, or `how-to-play.tsx` text names the create form controls (searched in report 2, unchanged).
- **12 Input validation**: no new trust-boundary input. The request is built from the form and validated server-side in SCH-043.
- **13 Correct as written**: quoted names match the base. The `getElementById(...)?.focus()` call runs before the collapsed textarea exists, as the ticket says.
- **14 Throwaway work**: SCH-041 and SCH-042 do not touch the create form.
- **15 Unverified assumptions**: `none` is acceptable. The form stubs `/api/drafts` and makes no external call.
- **16 Hotspots, other than gap 1**, each have a failing-test criterion:
  - concurrency cap and order (1);
  - late result after typing, removed card, queued card removed (7);
  - requested mark and no retarget (3, 62, 66, 67);
  - Regenerate once, blank text, failed Regenerate (3, 69);
  - one rate-limit message (68);
  - Create and submit blocked in flight (70);
  - collapsed-card validation open and focus (71).
- **17 Rule exceptions**: apart from gap 2, there are no exception clauses. "Except where Scope's rule changes them" for existing tests is not a rule exception.

## Notes (non-blocking)

- Criterion 66 and the diagram use "0 entries". The design row 338 gives the same wording, so it is sourced.
- The e2e spec's stub sizes (`DRAFT_MAX_ENTRIES` entries by `MAX_ALIASES_PER_ENTRY` aliases) may exceed what a 375 px textarea shows without wrapping. That is the point of the check, and it holds for the collapsed cards. The open card's textarea is a scroll container, so the no-overflow check after opening should pass, but run it early.
- SCH-040 lowers `MAX_PROMPTS` to 7. The e2e fill loop should stop at `MAX_PROMPTS` through the Add prompt button state, not a fixed count.
