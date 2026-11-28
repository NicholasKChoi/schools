# SCH-044 ticket report 5 (re-spec 2)

File: `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-044-draft-answers-form.md`

Summary: Re-spec 2 of SCH-044 (create-form Draft answers UI, web-app, M3.4, risk high, ~260 LOC, depends on SCH-040 and SCH-043). Gap 1 of spec-gate report 4 is folded in. Scope now states the design's queue rule, citing the rows "Draft answers tap" and "Draft answers queue". At most `DRAFT_CONCURRENCY` calls are in flight. A call that succeeds, fails, or whose card was removed in flight frees its slot and starts the next queued target. Regenerate is outside the queue: it runs at once, takes no slot, and does not delay or displace a queued target.

A new criterion (respec 2) requires a test for each case: (a) a failed call starts the next target, (b) a card removed in flight starts the next target, (c) a Regenerate during a full queue starts at once and leaves the queued targets in prompt order. The state diagram notes that failure and removal free the slot. `## Re-spec 2` is appended. Gap 2 was fixed on the design side, and the ticket needs no change for it.

Diagrams: the existing state diagram is kept, with slot-release notes added.

Lint: `ticket-lint.py --graph ... --spec /home/choin/git/schools origin/main <ticket>` printed no errors or warnings (rc 0).

Open questions: none. Overlap with other tickets: none. Branch work: none.
