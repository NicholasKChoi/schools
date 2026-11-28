# SCH-044 spec gate (report 6)

Ticket: `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-044-draft-answers-form.md`. Base `origin/main` (8f6681c). SCH-040 and SCH-043 were read from their tickets and `design/M3.md`. `ticket-lint.py --graph ... --spec` printed no errors or warnings. I made no scratch checkout and read code with `git show origin/main:<path>`.

## Verdict: READY

## Report 4 follow-through (both confirmed)

1. Queue slots and Regenerate:
   - `design/M3.md` row "Draft answers queue" (line 338) states the rule. At most `DRAFT_CONCURRENCY` Draft answers calls are in flight. A call that succeeds, fails, or whose card was removed in flight frees its slot and starts the next queued target. Regenerate is outside the queue and takes no slot.
   - The ticket's Scope states the same rule and cites the design rows.
   - Criterion 2 has a test per case: failure, removal in flight, and Regenerate during a full queue. Each says what breaks the test. Criterion 1 covers the cap and prompt order.
2. Design divergence on the `requested` mark:
   - Row "Draft answers tap" (337) states the mark and that every tapped card keeps it.
   - Row "`draft` state" (341) lists `regenerated` and the `requested` mark as new `PromptDraft` fields.
   - Row "result arrives after the host typed answers" (348) says an ignored card goes back to `idle`, keeps its mark, and is never targeted again.
   - These match the ticket's Scope, diagram, and criteria 3, 4, 7, and 8.

## Items checked, no gap

- 1 Grounded scope: at the base, `create-room-form.tsx` has `toDrafts`, `addPrompt`, `collectErrors`, `fieldOrder`, `focusAfterRender`, `secondaryButtonClass`, and `formError`. `getElementById(first)?.focus()` runs in the submit path before a collapsed textarea would exist, as the ticket says. `e2e/room-page.spec.ts` has `expectNoHorizontalOverflow`. `limits.ts` has `PROMPT_MAX_LEN` 200 and `ANSWER_MAX_LEN` 80, and `MAX_PROMPTS` is still 50 at the base. SCH-040 lowers it to 7.
- 2 Testable criteria:
  - `create-room-form.test.tsx` mocks `@/lib/client/api` with only `createRoom` (line 16), and the ticket names this.
  - The `queryByLabelText(/name/i)` test (line 129) is named with a rule for the new accessible names.
  - No criterion pins a count, a line number, or a closed list. Limits come from `limits.ts`, and the queue test asserts its precondition from the constants.
  - No search criterion is over code.
- 3 Open questions: none in the ticket. PROJECT.md and the design hold no open question that decides this form's behavior.
- 4 Invariants: the form shows only the host's own lists and computes no sameness. The four listed invariants are the right ones and no criterion contradicts any.
- 5 Contracts: `draftAnswers(req)`, the `{ prompt, regenerate }` shape, `rate_limited`, `draft_unavailable`, `DRAFT_CONCURRENCY`, `DRAFT_MAX_ENTRIES`, `MAX_ALIASES_PER_ENTRY`, and `formatAnswerLines` match the design Contracts and SCH-040/SCH-043.
- 6 Size and dependencies: about 260 lines in one component, with an optional hook split. Dependencies are stated.
- 7 Diagram: present, and it matches the requested-mark and slot-release rules.
- 9 On merge: `none` is valid.
- 10 Risk: `high` is right for the queue and the late-result ordering. `criticalPaths` is empty.
- 11 Docs: no README, usage text, or `how-to-play.tsx` text names the create form controls. The ticket says so after a search.
- 12 Input validation: there is no new trust-boundary input. The server validates the request (SCH-043).
- 13 Correct as written: the quoted names match the base.
- 14 Throwaway work: SCH-041 and SCH-042 do not touch the create form.
- 15 Unverified assumptions: `none` is acceptable. The form calls only the in-repo client wrapper, and the e2e stubs `/api/drafts`.
- 16 Hotspots: each has a failing-test criterion.
  - Concurrency cap and order: criteria 1 and 2.
  - Slot release on failure, removal, and Regenerate: criterion 2.
  - Requested mark and no retarget: criteria 3, 4, 7, and 8.
  - Late result after typing, a removed card, and a queued card removed: criterion 8.
  - Regenerate once, with blank and over-length text: criterion 10.
  - One rate-limit message: criterion 9.
  - Create and submit blocked in flight: criterion 11.
  - Collapsed-card validation opens and focuses: criterion 12.
- 17 Rule exceptions: the ticket adds no exception clause against a rule stated elsewhere. "Except where Scope's rule changes them" for existing tests is not a rule exception.

## Notes (non-blocking)

- `design/M3.md` row "Draft answers button / enabled" (line 336) still says the button is enabled when "no draft is in flight, and at least one prompt has non-blank text and blank answers". It omits the `idle` and never-requested conditions and Regenerate in flight. The ticket and row 337 define the stricter target rule. The ticket is explicit and testable, so this is not a gap. Optionally, the manager can make row 336 say "at least one prompt is a Draft answers target (row below)".
- The ticket's design citation for the queue ("Draft answers queue" row) is correct.
- Run the e2e worst-case stub (250 entries by 5 aliases) early. The collapsed cards cannot overflow, and the open card's textarea scrolls.
- The e2e fill loop should stop at `MAX_PROMPTS` through the Add prompt button state, not a fixed count, because SCH-040 lowers the cap to 7.
