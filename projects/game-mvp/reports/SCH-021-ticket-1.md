# SCH-021 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-021-no-answer-counts-as-schooled.md

Summary: Chore, web-app, Milestone none, Risk standard (adjacent invariants make low ineligible), about 30 LOC, no dependencies. `computeReveal` (src/lib/game/match.ts) marks every no-answer entry schooled, keeping `group: null` and keeping no-answer entries last in order. `groupRuns` (src/components/room/reveal-view.tsx) puts neighbouring no-answer entries in one group. The `RevealEntry.schooled` comment in types.ts is updated. Criteria cover lone and multiple no-answer, ordering, view grouping, answered grouping unchanged, and doc and comment wording. Lint passed.

Priority: the prompt said "normal", which is not a template value. I used `medium`.

Diagrams: none (single component).

Open questions: none. Design choice made in the ticket: `group` stays null for no-answer (the M1 contract: null iff answer null), and the view groups by `answer === null`.

Overlap: the BACKLOG items about group headings and fun phrases (reveal-view.tsx) will touch the same grouping code, so run them after this ticket. No other open ticket row overlaps.

Manager actions:
- The M1 design doc (design/M1.md) states the old rule in `RevealEntry.schooled`, computeReveal Behavior, the no-answer edge-case row, and the RevealView row. It is outside the code repo, so update it after merge.
- Stored reveals in live rooms keep `schooled: false` for no-answer (1 day TTL, no migration).
- Per-item self-check was not required (standard risk).
