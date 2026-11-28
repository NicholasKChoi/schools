# SCH-045 ticket report 1

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-045-draft-button-per-card.md

Title: Add a per-card draft button to the create form and drop the once-only Regenerate.
Component web-app, Chore, Milestone none, Risk high, about 90 business-logic lines, no dependencies, On merge none.

Not over ~400 lines and needs no design, so the ticket is written.

## Summary

Only `src/components/create-room-form.tsx` changes in business logic. Tests: `src/components/create-room-form.test.tsx` and `e2e/draft-answers-form.spec.ts`. `e2e/draft-answers.spec.ts` tests only the API, so it is probably untouched; the ticket says so.

- Each card gets one draft button. It sends `regenerate:false` when the card is not drafted and `regenerate:true` when it is. The separate Regenerate button, the `requested` mark, the `regenerated` mark and `canRegenerate` go away.
- The card button is disabled while that card has a request in flight and for blank or over-`PROMPT_MAX_LEN` text. It runs outside the `DRAFT_CONCURRENCY` queue, like Regenerate does today.
- The top button stays. It is disabled while any draft is in flight, and it drafts every non-drafted, non-in-flight card that has text and blank answers, through the queue. Failed cards and cards whose late result was ignored are now targets again.
- Criteria cover the flag per state, the debounce rules, unlimited retries, queue-slot independence, failed redraft, removed-card results, rate-limit message, the late-result rule, the submit guard, and the e2e coverage.
- A state diagram is included. Unlimited retries is not added to INVARIANTS.md.

## Judgment calls

- Risk is high. The change touches async result ordering (the late-result rule) and concurrency, which is a strongModelTrigger.
- Type is Chore, as the manager set it. It does change what the owner sees (buttons and retry rules), so the manager may want to retype it as a Feature.
- Invariants field names the three whose Paths match `src/**` or `src/components/**`. The lint requires this, although none is behaviorally touched.
- I read "card button outside the queue" from the existing Regenerate behavior. The owner's text only says the top button uses the queue.

## Open questions

- owner: what does the card button do on a not-drafted card whose answers box already has text? The disable list does not cover it, but the first-draft result is ignored when the answers are non-blank. Options: disable the button, overwrite the text, or send the request and ignore the result. The criteria are silent on this case until the owner picks one.

## Other notes

- The M3 design doc (`design/M3.md`, the form rows near lines 335-350 and the Regenerate and `requested` statements) is now stale. It is factory state, so I did not edit it. The designer or manager may want to update it.
- README.md "Answer drafting" is server-only and stays true.
- Overlap with open tickets: none found. SCH-044 is integrated.
- Lint (`ticket-lint.py --spec`): no errors. One warning, that Open questions is not `none`. It stands because of the question above.
- The `Proposed docs item` section does not apply: the ticket is not a Bug.
