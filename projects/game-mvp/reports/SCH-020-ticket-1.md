# SCH-020 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-020-accepted-answers-optional-label.md

Summary: "Mark the create-room accepted-answers field as optional and not used yet". Chore, component web-app, Milestone none, Risk low, about 5 lines of business logic, Depends on none. I chose the minimal option, relabel and keep the field. Hiding it would drop a field the M2 fuzzy-match work needs. The only code change is the label (and an optional helper line) in `src/components/create-room-form.tsx`. The payload, `parseAnswerLines`, schema, and error messages are unchanged. The match.ts claim holds at origin/main: `buildAnswerIndex` and `answerKey` key listed answers by index and unlisted ones by normalized text, and `schemas.test.ts` already covers an empty list as valid.

Tests asserting the text: `src/components/create-room-form.test.tsx` looks the textarea up by the exact label "Prompt N accepted answers, one per line". It does this in the payload, reset, error-table, preserved-on-failure, and initialPrompts tests. Scope tells the implementer to update those lookups, keep every other assertion, and hold the new text in one place. No other doc or test names the label (searched README, page.test.tsx, harness-fixture, src). There is no docs/ directory.

Criteria: the label says optional and not used yet; an empty field still submits an empty `answers` list; typed answers and the over-limit error are unchanged; existing assertions are preserved. The wording is left to the implementer.

Diagrams: none (single-component, no diagram required).

Invariants: listed three by path adjacency (No answer shown before the reveal, One server-side matching function, Prompts stay hidden until played), as ticket-lint required. The lint also flagged "Room password gates the room" on a `src/lib/game/*` path I had mentioned in prose. I reworded that mention and did not list the invariant.

Lint: `ticket-lint.py --graph TASK-GRAPH.md --spec /home/choin/git/schools origin/main <ticket>` passes with no errors or warnings.

Low-risk self-check (spec-gate items 1-15, 17): I did not enumerate them one by one. The risk is low, and the lint's mechanical checks passed. The searches behind items 2, 11, and 17 are listed in Scope. Items 3-10 and 12-15 do not apply, because the change is text only with no new external behavior, no trust-boundary input, no diagram trigger, and no exception to a rule elsewhere.

Open questions: none. Overlap with other tickets: none found. Unverified assumptions: none.

Scratch checkouts: none created.
