# SCH-042 ticket author (report 3, re-spec 1)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-042-reveal-merge-suggestions.md

## Summary

"Suggest merges for close unlisted answer groups on the host's reveal". Component web-app, M3.1, risk high, Feature. Size about 190 business LOC; doc-comment edits add a few lines and leave the estimate as it is. Depends on SCH-040, read from its ticket for `isClose` and the alias-aware `buildAnswerIndex`. I read the code at `origin/main` after a fetch. The four findings from spec-gate report 2 and its notes are now in the ticket:

1. **Docs.** Scope's Docs bullet now lists four comment sites, each with the statement that becomes untrue:
   - the `rules.ts` `ViewInput.reveal` comment
   - the `types.ts` `RoundReveal` doc
   - the `types.ts` `RoomView.reveal` doc
   - the `review.ts` `applyReview` doc

   I checked the text of the last two at the base.
2. **Accessible names.** Scope says each Merge and Ignore button's accessible name contains both answers of its pair. A new `(respec 1)` criterion tests this with two rows and fails on a bare label.
3. **Ignore across rounds.** Scope says Ignore is keyed by round, as the design puts it. A new `(respec 1)` criterion says a pair ignored in one round shows again for a pair with the same group numbers in a later round. It fails if the ignore set is keyed by group pair alone.
4. **Busy state** (the manager's decision). Scope says only Merge is disabled while `review.busy`, and Ignore stays enabled. The old "DOM order" criterion is replaced by a `(respec 1)` busy criterion that checks both directions.

From the report's notes:
- Scope says `MergeSuggestions` renders inside `HostReview`'s children render prop. That is where the `Review` object exists, and the per-round key lives on `HostReview`.
- Scope and a `(respec 1)` criterion say the `controlButtons` helper in `reveal-view.test.tsx` (pattern `/^(Select|Merge|Split|Reject|Undo)/` at the base) must not match the suggestion buttons. The fix is to narrow the pattern or choose button names that avoid it. Its existing expected lists stay the same.
- "DOM order" is dropped.

I appended `## Re-spec 1 - 2026-11-27`. `ticket-lint.py --graph ... --spec /home/choin/git/schools origin/main` printed nothing and exited 0.

## Diagrams

The existing component flowchart is unchanged.

## Open questions

none

## Overlap

None new. SCH-041 still touches only `submitAnswer` in `service.ts`, and this ticket leaves that function alone.
