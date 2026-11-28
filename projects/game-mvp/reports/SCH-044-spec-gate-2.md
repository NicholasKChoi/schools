# SCH-044 spec gate (report 2)

Ticket: `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-044-draft-answers-form.md`. Base `origin/main`. SCH-040 and SCH-043 were read from their tickets, since neither has a branch. `ticket-lint.py --graph ... --spec` printed no errors or warnings. I made no scratch checkout and read all code with `git show origin/main:<path>`.

## Verdict: NEEDS_SPEC

One gap, on Risk (item 10). Every other item passes.

## Gaps

1. **Risk (item 10)**: the ticket says `standard`, but it meets a `strongModelTriggers` entry.
   - The trigger is "concurrency, or the order of operations a result depends on".
   - The ticket adds a request queue that runs at most `DRAFT_CONCURRENCY` calls at once and starts the next target as each call finishes.
   - The outcome of each call also depends on when it arrives:
     - a result that arrives after the host typed is ignored;
     - a result for a removed card is ignored;
     - a queued card that is removed is never requested;
     - a failed Regenerate does not grant a second one.
   - The plan row for outline F chose `standard` because it is "the owner's explicit concern". That is not a risk definition.
   - Proposed fix: set `Risk` to `high` in the ticket, the TASK-GRAPH row, and the plan if it still says standard. This is not mechanical, because it changes the Risk decision.
   - If it becomes `high`, item 16 is already met. Each hotspot has a criterion naming a test that fails when the logic breaks:
     - the concurrency cap and the next-start rule (criterion 1);
     - the late result after typing, the removed card, and the queued card removed (criterion 7);
     - Regenerate once (criteria 3 and 10);
     - the collapsed-card open and focus path (criterion 11).
   - No other criterion change is needed for item 16.

## Items checked, no gap

- **1 Grounded scope**:
  - `create-room-form.tsx` (`focusAfterRender`, `handleSubmit`, `collectErrors`, `fieldOrder`, `secondaryButtonClass`, `toDrafts`, `addPrompt`) exists at the base.
  - `e2e/room-page.spec.ts` exists and has `expectNoHorizontalOverflow`.
  - `playwright.config.ts` sets the 375 px viewport.
  - The test helpers `field`, `button`, `type`, `submit` exist.
  - New files are labelled new.
- **2 Testable criteria**:
  - I searched the existing tests that depend on the change.
  - `create-room-form.test.tsx` mocks `@/lib/client/api` with only `createRoom`. The ticket names this, so the mock gains `draftAnswers`.
  - `queryByLabelText(/name/i)` in "starts with one empty prompt..." is named, with a rule for the new controls' accessible names.
  - `button("Add prompt")` and `createButton()` use exact names, so a "Draft answers" button does not collide.
  - `answersLabel` and "is labeled optional" belong to SCH-040.
  - `e2e/` has no other spec that touches the create form.
  - README, `how-to-play.tsx`, and `page.tsx` have no stale mentions.
  - No criterion pins a count, a line number, or a closed list.
  - "0 entries" and "Drafting…" come from the design.
- **3 and 8 Open questions and decisions**: none open. The body agrees with the design's "Create form (host)" table, and the extra rules (Edit also collapses, Regenerate disabled from the click) match the SCH-044 ticket report.
- **4 Invariants**: the form renders the host's own lists only. It computes no sameness and shows no player answers. Nothing is contradicted.
- **5 Contracts**: all of these match the design and SCH-043:
  - `ApiResult<DraftAnswersResponse>`;
  - the `rate_limited` and `draft_unavailable` codes;
  - `invalid_request` for an empty prompt key;
  - `network_error` from `ClientErrorCode`;
  - `DRAFT_CONCURRENCY` = 4;
  - `MAX_PROMPTS` = 7;
  - `formatAnswerLines`.
- **6 Size**: about 250 business lines in one component, which is within the limit. Milestone M3 is set.
- **7 Diagram**: present, and covers the new state machine.
- **9 On merge**: `none` is valid. No command, harness, or design doc is added.
- **11 Docs**: a grep of README, `how-to-play.tsx`, `src/app/page.tsx` and the design found nothing the change makes untrue.
- **12 Input validation**: no new trust-boundary input.
- **13 Correct as written**: quoted names match the base code. The `getElementById(...)?.focus()` call runs before the collapsed textarea exists, as the ticket says.
- **14 Throwaway work**: SCH-041 and SCH-042 do not touch the create form. SCH-040's edits to the form are the end state this ticket builds on.
- **15 Unverified assumptions**: `none` is acceptable. The Claude call is SCH-043's, and this ticket stubs `/api/drafts` against the design's response shape.
- **17 Rule exceptions**: the only exception clause is "except where Scope's rule changes them" for existing tests, and it is not a rule exception.

## Notes (non-blocking)

- **Client `draftAnswers` signature**: SCH-043 says only that it "takes the prompt text and the regenerate flag" (positional or object is unstated). SCH-044's criteria assert the call arguments. The SCH-044 implementer will read SCH-043's merged code, so this is safe. A one-line note in SCH-044 to "match the signature SCH-043 shipped" would remove any guessing.
- **Rate-limited message**: the content is not fixed, which is fine, but two behaviors are unspecified:
  - when the message clears (next Draft tap, or a successful Create);
  - how the "appears once" test finds it. It should be a single element distinct from the per-card status lines and from the Create-failure `role="alert"` (`formError`).
- **Regenerate edge cases** are unspecified:
  - A blank or over-length current prompt text makes the server return `invalid_request`, which spends the one Regenerate. Consider disabling Regenerate while the text is blank.
  - A success replaces answers the host edited during the call. Replacing is the stated rule and acceptable.
- **Context bound**: "a form makes at most 7 drafts plus one Regenerate per card" is not strictly true.
  - A card whose late result was ignored stays `idle`.
  - If the host clears its typed answers, a later tap can target it again.
  - That matches the design table and is rate-limited server-side, so criterion 3 holds for the normal path. Consider saying "normally".
- **Test setup**: criterion 1 needs `MAX_PROMPTS` > `DRAFT_CONCURRENCY` (7 > 4). The test should assert that first, per common.md.
- **e2e spec**: it imports limits constants (`MAX_PROMPTS`, `MAX_ACCEPTED_PER_PROMPT`, `MAX_ALIASES_PER_ENTRY`). `room-page.spec.ts` imports nothing from `src`, so the implementer should confirm Playwright resolves the `@/` alias, or use a relative import.
