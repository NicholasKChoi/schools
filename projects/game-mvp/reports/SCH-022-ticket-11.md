# SCH-022 ticket (11): re-spec 4

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-022-reveal-group-sections-with-answer-heading.md

## Summary

"Show each schooled group on the reveal as one section headed by its shared answer", web-app, about 90 LOC, depends on SCH-021 (integrated), Risk standard (unchanged). Re-spec 4 folds in review 10:

- Type is now **Feature** (was Chore): the reveal layout changes visibly and pre-existing assertions change, so acceptance-test must run. Context says so. A Feature cannot have Milestone `none` (ticket-lint rule and template), so Milestone is **M1**. The ticket ties itself to criterion M1.5 ("reveal all answers at once and mark schooled players") in Source. No owner question.
- Leak test (respec 4 criterion, plus Scope under `match.test.ts`): the schooled group must match a listed entry while no member's raw or readable text equals the listed text. The test first asserts that precondition (the `a:` key, schooled in one group). It must fail when a working implementation sets the heading to the matched listed text. Scope notes that the branch's "NYC!"/"nyc" against "New York City" setup cannot catch this. The values are left to the implementer; the review's "Macs & Cheeses!"/"mac and cheeses" against "Mac and Cheese" is one valid choice.
- Per-assertion mutation record (new Scope bullet plus a respec 4 criterion): every assertion in an added or changed test has a break that fails on that assertion itself. Otherwise the assertion is deleted, or its test is split so a break can reach it. The assertions the review found unrecorded are listed as examples, by test name.
- `RevealEntry.heading` doc comment: Scope and a new criterion now list every fact it must state, including the fallback to the first member's answer text when the readable form is empty. I did not dictate the wording.
- Out of scope now names reveals stored before the no-answer change. Their no-answer entries render with no "no answer" text, and rooms live 1 day.
- Updated the Scope preamble because SCH-021 is now integrated.
- Appended `## Re-spec 4 - 2026-11-25`. Branch work at 52ae3fe still stands. The rework replaces the leak test setup, fixes the doc comment, and records or adds breaks.

Diagrams: none. It is a single-component change outside the core control loop.

Open questions: none.

Overlap: none new. SCH-023 (phrases per group) still depends on this ticket.

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/schools origin/main`: one error, which the manager must fix:

- `milestone: Milestone 'M1' disagrees with the graph row ('none')`. Only the manager writes TASK-GRAPH.md. **Manager action:** set the SCH-022 row's Milestone to `M1` and its criteria to `M1.5`. With criteria left empty, lint reports next that the row covers no criterion. Keeping `none` instead is not an option for a Feature, because lint reports "a Feature names its milestone". Also consider adding SCH-022 to M1.5's "covered by" list in MILESTONES.md.

No other errors or warnings.

Self-check: n/a. Risk is `standard`, so spec-gate runs the checklist. The test, doc, and rule searches were done in earlier re-specs and still hold. This re-spec adds no new changed surface, only test setup, the record, and comment text.
