# SCH-023 ticket author report 4 (re-spec 2)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-023-fun-phrase-per-schooled-group.md

- Scope's SCH-022 end-state paragraph now says the group heading is the normalizer's readable form (Q24 option C: spaces kept, plurals untouched, case, punctuation and whitespace tidied), never the host's accepted-answer list text (Q23). Matching still uses the strict key.
- The phrase is stated to be a fixed list member, never built from the heading, an answer, or a player name. New `(respec 2)` criterion: a test fails if a phrase contains the heading or an answer.
- The ticket had no open questions left to delete. It still depends on SCH-022. Re-spec 2 history section appended.
- I did not read SCH-022's re-spec; the ticket relies only on "a readable-form heading exists", not on its field placement.
- ticket-lint with --graph and --spec against origin/main: no errors or warnings. The self-check was skipped because Risk is standard.
- No diagram required. No overlap with other tickets beyond SCH-022.
