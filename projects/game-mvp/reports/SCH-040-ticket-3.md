# SCH-040 re-spec 1 report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-040-aliases-and-fuzzy-closeness.md

Both mechanical gaps from the spec-gate report are folded in.
1. The limit-boundary criterion now builds its rows from the constants. One named test asserts `MAX_PROMPTS`, `MAX_ACCEPTED_PER_PROMPT` and `MAX_ALIASES_PER_ENTRY` equal 7, 250 and 5. The "no test changes when a limit is tuned" criterion now names that test as the only exception. Both are tagged `(respec 1)`.
2. Scope now names the `parseAnswerLines` doc comment ("no other character separates entries"), which `|` makes false, to be rewritten with the parser change.

I appended `## Re-spec 1` to the ticket. `ticket-lint.py --graph --spec` ran clean, with no errors or warnings. No new open questions.
