# SCH-025 spec gate (report 6)

Ticket: tickets/SCH-025-host-review-core-reviewed-reveal-and-round-drinks.md (Re-spec 2). Base origin/main (fetched). ticket-lint.py: no errors, no warnings. No scratch checkout; judged from file reads.

## Verdict: READY

## Prior gap (report 4) closed

On merge now names "Reviewed reveal" step 4 alongside step 7, the `reject` row and the `RoundReview.rejected` comment. Every join-order statement in design/M2.md about the reviewed reveal and review is now covered: line 52 (`RoundReview.rejected` comment), 107 (step 4), 111 and 113-114 (step 7), 124 (`reject` row). Lines 263 and 277 are about round players and the summary, not the review, and stay.

## Re-checked against base

- `phrases.ts` exports `SCHOOLED_PHRASES`, `REJECTED_PHRASES`, `phraseSeed`, `pickPhrase`. `types.ts` has optional `heading` and `phrase`; no `rejected` or `merged` yet. `review.ts` does not exist (ticket says new). Boundary test has `SERVER_ONLY_MODULES` with `phrases` already in it.
- The other items (open questions none, invariants, contracts, size 230, diagrams, On merge format, Risk high, zod, unverified assumptions none, no throwaway overlap, no exception clauses) are unchanged since report 4 and still pass. Item 16 hotspots each have a failing-test criterion.

## Notes

- Unmerged raw group whose first member is rejected keeps the raw `heading`, while a merged cluster skips rejected members; both are as the design says.
- INVARIANTS.md "One server-side matching function" may want an owner-approved wording amendment now that host merge is a second source of sameness (from report 2).
