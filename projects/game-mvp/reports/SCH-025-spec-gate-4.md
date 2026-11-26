# SCH-025 spec gate (report 4)

Ticket: tickets/SCH-025-host-review-core-reviewed-reveal-and-round-drinks.md (risk high, M2, depends on SCH-023, integrated). Base read: origin/main (fetched). ticket-lint.py: no errors, no warnings. No scratch checkout made; judged from file reads.

## Verdict: NEEDS_SPEC (one mechanical gap)

## Prior gaps (report 2) folded in

1. Order against the design (owner): folded. The Order rule uses raw order per the owner's Q27 answer, and the design amendment is listed under On merge (but see gap 1 below, which is incomplete).
2. `rejected` order: folded (raw order in `RoundReview`, `nextReview` inserts at the raw-order position, criterion on two-order equality).
3. Stale doc comments: folded (`group`, `schooled`, `heading`, `phrase` rewrite in Scope). Checked against base `types.ts`: the quoted comments match the code. The `RoomView.reveal` comment is explicitly left to a later ticket.
4. `nextReview` purity: folded (deep-freeze criterion including throwing ops).
5. Merged cluster that loses a whole raw group: folded (criterion with the failing derivation named).
6. Phrase module path: folded (`src/lib/game/phrases.ts`, names verified at base: `phraseSeed`, `pickPhrase`, `SCHOOLED_PHRASES`, `REJECTED_PHRASES`).
7. PROJECT.md stale: manager action, not a ticket edit (not re-checked here).
Report 2 notes also folded: boundary list (`SERVER_ONLY_MODULES`, `clientImportersOfServerOnly` already server-only wording at base), `RoundReview` in the CONTEXT.md list, room-id criterion reworded.

## Gaps

1. **Decisions / On merge (item 8, 9) - the design amendment misses statements of the join-order rule - mechanical.** On merge amends only "Reviewed reveal" step 7, the `reject` row and the `RoundReview.rejected` comment. design/M2.md still says join order in these other places, which the ticket's Order rule contradicts:
   - "Reviewed reveal" step 4 (line 107): "the cluster's first member in join order" (the ticket uses the first non-rejected member in cluster order, i.e. raw group number then raw order).
   - Step 7 items 1 and 3 (lines 111 and 113): "members in join order" and "no-answer entries in join order" (the ticket names these inside the step 7 amendment only by the word "step 7", which covers them, but step 4 is not named).
   Fix: add step 4 of "Reviewed reveal" to the On merge design-doc amendment (heading from the first non-rejected member in cluster order, not join order). A reader following the design for the heading would otherwise use the wrong member. The other lines (52, 124, step 7) are already listed.

## Checks that passed

- Grounded scope: `normalize.ts`, `phrases.ts`, `schemas.ts`, `api.ts` (`advanceRoom`, `request`), `limits.ts` (`MAX_PLAYERS` = 50, `PLAYER_ID_PATTERN`), boundary test (`SERVER_ONLY_MODULES` with `phrases` already in it) exist as the ticket says. `RevealEntry.heading` and `phrase` exist at base. Raw order from `computeReveal` is schooled by group, then unschooled (join order, equals ascending group), then no-answer, as the Order rule states.
- Testable criteria: no search criteria over code; no stale counts or lists. Existing-test search (reveal-related tests in `match`, `rules`, `service`, `schemas`, `api`, `reveal-view`, `room-screen`, `use-room-state`, store tests): `computeReveal` output unchanged and `rejected`/`merged` are optional, so no test depends on the change. The ticket's rule for existing tests stands.
- Open questions none; Invariants named and not contradicted; Contracts match design/M2.md (Types, Requests: `ReviewRequestSchema`, `ReviewOp`, `MAX_PLAYERS`, `PLAYER_ID_PATTERN`); size 230 LOC; diagrams not triggered; On merge format is `; `-separated; Risk high is right (touches the single schooled decision, `criticalPaths`-style); input validation uses zod; unverified assumptions none is right (pure functions, mocked `fetch`); no overlap with SCH-027 / SCH-028 (they consume these). No rule exception clauses added (item 17 n/a).
- Item 16 hotspots (schooled decision, heading and `merged` derivation on merges plus rejects, four-run order, rejected phrase and seed, `nextReview` purity and order independence, raw-only validity, drink counting) each have a criterion whose test fails when the logic breaks.

## Notes

- Unmerged raw group with its first member rejected: the heading is the raw `heading`, derived from that rejected member's readable form, while a merged cluster skips rejected members. Both design and ticket say this; acceptable since members of one raw group share a key, but readable forms may differ. No change needed unless the owner wants the same rule for both.
- INVARIANTS.md "One server-side matching function" will read oddly once host merge is a second source of sameness; the ticket flags this in Context. Consider an owner-approved wording amendment (from report 2).
