# SCH-023 ticket author report 6 (re-spec 3)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-023-fun-phrase-per-schooled-group.md

- Gap 1: Scope now says the phrase module exports the seed builder. The seed criterion asserts the seed strings are pairwise distinct. It no longer compares picked phrases, which cannot show a collision.
- Gap 2: the derived-text criterion is reworded over the group's answers, raw and readable form. It no longer uses SCH-022's heading field. The test fails if any phrase contains an answer.
- Non-blocking items folded in: the no-answer heading is now "client text saying the players gave no answer" instead of the literal "No answer". The phrase list must avoid `K2`, `Lhotse`, and `a:0`.
- Re-spec 3 section appended. ticket-lint with --graph and --spec: no errors or warnings. The self-check was skipped because Risk is standard.
