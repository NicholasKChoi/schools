# SCH-045 spec-gate report 3

Base: origin/main at 6eb2456. Ticket-lint (`ticket-lint.py` with the graph and `--spec`) printed no errors or warnings.

## Findings by item

1. Grounded scope: every symbol the ticket names exists in `src/components/create-room-form.tsx` at the base. These are `PromptDraft`, `newCard`, `isDraftTarget`, `canRegenerate`, `applyDraft`, `draftStatus`, `draftAll`, `startQueuedDrafts`, `finishDraft` and `regenerate`. The `requested` and `regenerated` marks and `regenerateStatus` exist there too. The cited tests exist in `create-room-form.test.tsx` and `e2e/draft-answers-form.spec.ts`.
2. Testable criteria: each criterion is an observable outcome that a unit or e2e test can confirm. There are no search criteria over code and no stale counts. Existing tests that depend on the change are covered by the by-rule clause. I searched for `Regenerate` and `regenerat` across the repo. The only other hits are server-side tests and the README, which stay true. The e2e lines at 62, 130-176 and 194 and the unit tests at 502-610, 817-894 are all covered by the rule or by the named examples.
3. Open questions: none. Q42 is folded in.
4. Invariants: the three listed are the relevant ones. No criterion contradicts them.
5. Contracts: the `/api/drafts` request shape (`prompt`, `regenerate`) is unchanged, and the server is out of scope.
6. Dependencies and size: Depends on none. 110 LOC estimate, one file.
7. Diagrams: the state diagram is present and matches the Scope rules.
8. Decisions: the body is consistent with Q42 and the supersession is recorded in On merge.
9. On merge: it is `; `-separated items with no stray prose.
10. Risk: `criticalPaths` is empty. High is a conservative choice and is not understated.
11. Docs: README "Answer drafting" is server-only and stays true. No other doc mentions the create-form rules. The comments that go with the removed symbols are in Scope.
12. Input validation: no new trust-boundary input.
13. Correct as written: the quoted statuses ("Could not draft answers. Type them below.", "Could not regenerate. The answers are unchanged.", "Drafting…") match the base. The `canRegenerate` bound check (`text !== ""` and `text.length <= PROMPT_MAX_LEN`) matches. `isDraftTarget` and `applyDraft` match the described base behavior. The Type is Feature, which is right for an owner-visible change.
14. No throwaway work: no open ticket in the graph overlaps this file.
15. Unverified assumptions: `none` is acceptable. The change calls only the existing `draftAnswers` wrapper, and tests fake it with a response of the same shape the code already uses.
16. Untested hotspots: each hotspot has a failing-test criterion.
   - The result rule that depends on which button started the request: criteria 2 and 3.
   - Card-button requests taking no queue slot: criterion 8.
   - A mark that blocks a later draft: criteria 3 and 6.
   - The submit guard and the rate-limit clear: criteria 9 and 10.
17. Rule exceptions: no factory-rule exception clauses are added.

## Notes (non-blocking)

- An edit to the card's prompt text while its card-button request is in flight is unspecified. The result replaces the answers either way, so the behavior is bounded.
- A not-drafted card pressed with `regenerate: false` can be served from the server cache. This is the existing server behavior.

## Verdict
verdict: READY
