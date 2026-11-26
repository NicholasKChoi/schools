# SCH-025 ticket re-spec (report 3)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-025-host-review-core-reviewed-reveal-and-round-drinks.md
Mode: Re-spec 1. Base read: origin/main (fetched; SCH-022 and SCH-023 integrated, tip 63ee338).
ticket-lint.py (`--graph`, `--spec /home/choin/git/schools origin/main`): no errors, no warnings.

## Summary

SCH-025, "Add the host review core: reviewed reveal, review edits, round drinks" (web-app, M2, risk high, ~230 business LOC, depends on SCH-023, which is integrated). The ticket adds the pure `src/lib/game/review.ts` (`applyReview`, `nextReview`, `roundDrinks`), `RoundReview` and `RevealEntry.rejected`/`merged` in `types.ts`, `ReviewRequestSchema`/`ReviewOp` in `schemas.ts`, client `reviewRound` in `api.ts`, and one entry in the boundary test. It has 21 criteria covering M2.2 (reviewed reveal and review edits) and M2.3 (round drinks).

## Inputs folded in

- **Owner answer to Q27 (existing group order)**: Scope now has one Order rule. The raw reveal gets no join index. Cluster members are ordered by raw group number, then raw order. No-answer and rejected entries are in raw order. `RoundReview.rejected` is kept in raw order: `reject` inserts at the player's raw position instead of appending. The Order, heading and arithmetic criteria are tagged `(respec 1)`. The design amendment is under On merge (design/M2.md step 7, the `reject` row, and the `RoundReview.rejected` comment).
- **Spec-gate 2, gap 1 (design conflict)**: settled by the answer above.
- **Gap 2 (`rejected` order)**: the rule is stated in the `RoundReview` invariants and added to the order-independence criterion.
- **Gap 3 (stale doc comments)**: Scope now covers rewriting the `RevealEntry.group`, `schooled`, `heading` and `phrase` doc comments. `RoomView.reveal`'s comment stays with SCH-027, which already scopes it. The Docs bullet no longer mentions an M1 design doc item.
- **Gap 4 (`nextReview` purity)**: added a criterion. A test deep-freezes `raw` and `current` across every op, including the throwing ones.
- **Gap 5 (merged cluster losing a whole raw group)**: added a criterion. Scope says `merged` and the heading rule are judged on the review's `merges`, not on which raw groups still have non-rejected members.
- **Gap 6 (phrase module path)**: Scope names `src/lib/game/phrases.ts`, which is now at the base.
- **Notes**:
  - Added `RoundReview` to the CONTEXT.md Key surfaces item in On merge.
  - Criterion 65 is reworded to "the pick depends on the room id".
  - The boundary-test rename is moot: SCH-023 already renamed the list to `SERVER_ONLY_MODULES` and the `clientImportersOfServerOnly` and `describe`/`it` titles. Scope now just adds `src/lib/game/review`.

## Searches (items 2, 11, 17)

- **Tests**: searched for `rejected`, `merged`, `review`, `RevealEntry` fixtures and key-set assertions in `api.test.ts` and `schemas.test.ts` at origin/main. No test depends on the change; the only existing-test edit is the boundary test.
- **Docs**: `README.md` and `AGENTS.md` do not describe the reveal or review, and there is no `docs/`. In the code repo, only the `types.ts` doc comments become untrue, and Scope now covers them.
- **Rule exceptions**: none.

## Diagrams

None (single component, pure functions; the state machine is changed by SCH-027).

## Open questions

None remain on the ticket.

## Manager actions

- **Amend design/M2.md now** (the owner asked for it): change "join order" to the raw reveal's order in "Reviewed reveal" step 7, the "Review edits" `reject` row ("Appends ... keeping join order"), and the `RoundReview.rejected` comment. This is also listed under On merge in case it waits until then. I wrote only the ticket and this report.
- **Spec-gate gap 7 (not a ticket edit)**: PROJECT.md Open questions still has "TODO: drink scoring rules ...". Decisions lacks the owner's 2026-11-25 answer (1 drink per schooling, including no-answer and rejected).
- **Spec-gate note (owner decision)**: consider amending the INVARIANTS.md "One server-side matching function" text. Host merges and rejects are a second, manual source of sameness, applied only on the server.

## Overlap

None. SCH-027 and SCH-028 consume these functions. SCH-027 owns the `RoomView.reveal` doc comment and `RoomDoc.review`/`drinks`, and this ticket leaves both out of scope.
