# SCH-044 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-044-draft-answers-form.md (branch name to use: sch-044-draft-answers-form, base origin/main).

Summary: "Draft answers from the create form, with collapsed drafted cards and one open at a time". Component web-app, Feature, M3 (M3.4), risk standard (UI only, no invariant behavior change, no public contract). Size ~250 business lines, all in `src/components/create-room-form.tsx`, plus `e2e/draft-answers.spec.ts` and form unit tests. Depends on SCH-040, SCH-043. Criteria cover: the concurrency-capped queue (`DRAFT_CONCURRENCY`), button enabling, at most 7 drafts plus one Regenerate per card (no draft cap constant), collapsed cards with an entry-count summary and Edit (`aria-expanded`), one open card at a time, cleared drafted card stays `drafted` and is never retargeted, late/removed/queued-removed results, failed cards and the form-level `rate_limited` message, Regenerate once (failure does not grant a second), Create disabled while in flight, a validation error on a collapsed card opens it and focuses its textarea, removal and `initialPrompts` behavior, unchanged payload shape, and the e2e spec (stubbed `/api/drafts`, 7 prompts at 375 px, caps-sized stub, no horizontal scroll, collapsed cards).

Diagram: a state diagram of the per-card draft states. No flowchart (single component).

Lint: `ticket-lint.py --graph ... --spec` run, no errors or warnings.

Open questions: none.

Spec decisions beyond the design table (the implementer follows them; the designer may overrule):
- The Edit button also collapses an open card (design lists only open and close-by-opening-another).
- `regenerated` is set at click, so a failed Regenerate gives no second try (keeps the "one Regenerate per card" bound).
- A collapsed card's answers error stays visible beside its summary when it is not the first error (only the first error's card opens).
- A queued card removed before its turn is never requested.

Overlap: none with open tickets. Depends on SCH-040 for `formatAnswerLines`, `toDrafts`, label, `describeIssue` (same file) and on SCH-043 for the client `draftAnswers` (signature not pinned in SCH-043: "prompt text and regenerate flag"; implementer reads it at the dependency tip). The ticket does not rely on SCH-043's pending empty-prompt re-spec beyond treating `invalid_request` as a failed card.

Existing-test impact found: `src/components/create-room-form.test.tsx` mocks `@/lib/client/api` with only `createRoom` (needs `draftAnswers`), and one test asserts no label matches `/name/i`. No README/doc/other e2e names the create form controls.
