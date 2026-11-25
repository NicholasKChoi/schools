# Research: SCH-009 follow-ups (1 item), depth frame

Nothing gathered beyond the manager's source (no repo reads, no web). Facts below are the manager's, unverified by me.

## Question
Keep or drop the one SCH-009 follow-up: a room-store test row ("lists players by joinedAt, not insertion order") that cannot catch an unsorted Redis store. Blocks nothing.

What changes: yes keeps one backlog line (a later ticket would strengthen the row); no deletes it.

## Options
- A) Drop it - delete the follow-up - cost: the weak row stays weak; a future store change that breaks the equal-joinedAt row is still caught by that row - conflicts: none known. (Maps to the manager's "C) Drop all".)
- B) Keep it in the backlog - a later small ticket makes the row use player records over 64 bytes, or deletes it as redundant - cost: one more ticket to review for no behavior change - conflicts: none. (Maps to "A) Keep defects only" if treated as a defect, or "B) Triage each"; with one item these collapse into keep or drop.)

Common.md Tests rule ("a test must be able to fail for a real reason; a row no break can fail is dead and is rewritten or deleted") supports eventually fixing or deleting the row, but the bug it targets is already caught by another row, so no wrong behavior goes undetected.

## Recommendation
A (drop). It is a nit: test weakness only, the equal-joinedAt row already catches the unsorted-store bug, and no behavior is wrong today.

## Unknowns
- Not verified in the repo: that the equal-joinedAt row really fails on an unsorted store (taken from the manager's source, which says it did). Reading `src/lib/store/room-store.contract.ts` would settle it.

## Sources
- /home/choin/git/schools/.claude/code-factory/BACKLOG.md (source entry, via manager)
- src/lib/store/room-store.contract.ts (cited by the source, not read)
- /home/choin/git/code-factory/references/common.md "Tests"

## Board item (not filed; no code-line citations, so no permalinks)

    ## Q<n>: Drop the weak room-list test follow-up? Yes: it is deleted from the backlog
    kind: confirmation
    blocks: backlog
    options: A) Drop it: no further work, nothing breaks | B) Keep it: one small test-fix PR to review later
    recommendation: A: another test already catches the bug, so this only tidies a redundant check
    research: reports/triage-SCH-009-research-1.md
    priority: low

    You decide whether a test tidy-up is worth your review time; nothing else waits on this.
    - One test of the room store claims to check that players are listed in join-time order, but it would still pass if the live (Redis) store skipped sorting, because of how that store orders long player records. A second test with players who joined at the same time does catch that mistake. No wrong behavior exists today. Recommendation: drop.

    ### Answer
