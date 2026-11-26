# SCH-025 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-025-host-review-core-reviewed-reveal-and-round-drinks.md

Summary: "Add the host review core: reviewed reveal, review edits, round drinks". Feature, web-app, M2 (M2.2, M2.3), Risk high, ~220 LOC business logic, Depends on SCH-023 (and through it SCH-022). Scope: new server-only `review.ts` (`applyReview`, `nextReview`, `roundDrinks`), `RoundReview` and optional `RevealEntry.rejected` / `merged` in `types.ts`, `ReviewRequestSchema` and `ReviewOp` in `schemas.ts`, client `reviewRound` in `api.ts`, and `review` added to the boundary test's server-only module list (list renamed to a true name). Criteria cover every `applyReview` step (null or other-round review, rejected, reject and merge composition, merged flag, heading, phrase, four-run order), the full `nextReview` op table (valid, no-op, invalid), merge arithmetic and normalization, the empty start for a stale review, `roundDrinks`, the schema table, the client call with mocked fetch, and the boundary test.

Diagrams: none (pure functions; one-line "no diagram required").

Lint: `ticket-lint.py --graph ... --spec <code repo> origin/main` passes with no output.

Open questions: none.

Overlap: none with SCH-022, SCH-023 or SCH-026 (SCH-026 owns `removedPlayerIds` and the auth path; this ticket touches neither). Both SCH-023 and this ticket edit `MATCHING_MODULES` in `server-only-boundary.test.ts`; the dependency orders them.

Design gap resolved in the ticket (flag to the designer or manager): the design says "join order" for members of a merged cluster, the heading's "first member", and rejected entries, but the raw reveal carries no join index, so join order across raw groups cannot be recovered from `applyReview`'s inputs. The ticket fixes a deterministic rule: members ordered by raw group number then raw entry order (exact for one raw group); the heading uses the first non-rejected member in that order; rejected entries keep raw entry order. If the owner wants true join order, `applyReview` needs a join index (for example a `joinedAt` or position on `RevealEntry`, or a players argument), which would change the design contract.

Other notes: design question 1 (the `merged?: true` flag) is applied as the planner proposed. A merge whose list collapses to one distinct ungrouped group is specified as a no-op, because the design's table does not cover it. Existing-test search: none depend on the change besides the boundary test edit.
