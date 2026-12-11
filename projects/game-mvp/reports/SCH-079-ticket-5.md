# SCH-079 ticket report (5)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-079-short-answer-typo-suggestion.md

Re-spec 2, mechanical gap only. Acceptance criterion 4 now lists `cart` (4 characters) instead of `bat` for the `the cat` and `Cat!` cases, tagged `(respec 2)`. The correct rule gives typed length 3 and so no allowance. Counting the article (`thecat`, 6) or the punctuation (4) would give allowance 1 at key distance 1 and return `cart`, so the test can fail. I appended a `## Re-spec 2` section. ticket-lint.py with --graph and --spec printed no errors or warnings. No diagrams, no open questions, no overlap.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-079-short-answer-typo-suggestion.md
risk: standard
questions: 0
