# SCH-053 ticket report 3 (re-spec 1)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-053-classics-pack.md

## Summary

"Add the Classics prompt pack" (web-app, M4, Feature, Risk standard, about 200 business-logic LOC, almost all data; Depends on SCH-051). This re-spec folds in the one spec gap from SCH-053-spec-gate-2 (untagged). The cause: criterion 4 said each list covers "the whole closed set" and left it to review. But the lists are runnable data, and the real-world boundaries (Pluto, 6 or 7 continents, D.C. and the territories, indigo, Ophiuchus) were never decided. Changes:
- Scope now fixes each prompt's set size and its boundary cases: planets 8 (no Pluto), continents 7 (Oceania may only be an alias of Australia), US states 50 (no D.C. or territories), months 12, rainbow colors 7 (indigo is an entry), zodiac signs 12 (no Ophiuchus), and the 7 dwarfs of the 1937 Disney film.
- Scope adds a table test in `src/lib/packs/packs.test.ts` (the test file design/M4.md names for M4.3). It is keyed by prompt text and asserts each Classics prompt's entry count equals its set size.
- Criterion 4 is split into two `(respec 1)` criteria:
  - The testable one: removing or adding an entry, or changing a prompt's text, fails the table test.
  - An owner-reviewed one: most common first, real aliases, boundary handling. No test can judge these, as spec-gate asked.

Everything else in the ticket is unchanged: the guard, the boundary test, the route test rule, and the manual-merge hold.

Docs and test searches: `git grep` over origin/main README.md, docs, e2e, and src for "prompt pack", `PROMPT_PACKS`, and "classics" found nothing, which matches spec-gate's notes. The tests to edit still come under Scope's existing rule.

Diagrams: none. This is a single-component data change outside the core control loop.

Lint: `ticket-lint.py --spec` exited clean, with no errors or warnings. The review-only warning from the last run is gone.

Self-check: skipped, because the ticket is `standard` and spec-gate runs it.

## Open questions

none. The set-size and boundary choices are the ticket's content proposal, and the owner can change them in the held PR.

## Overlap

There is no overlap. One out-of-scope finding: `tickets/SCH-054-pop-culture-pack.md` (needs_spec) has the same review-only completeness criterion, Acceptance criteria item 4 ("Review reads this against the lists in the PR"). It will likely draw the same spec gap. The same fix applies there: fix each set size in Scope and add a count table test.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-053-classics-pack.md
risk: standard
questions: 0
