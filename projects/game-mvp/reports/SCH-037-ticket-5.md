# SCH-037 ticket report 5 (re-spec 2)

File: projects/game-mvp/tickets/SCH-037-remove-player-never-lands-on-a-due-round.md

- Added the mechanical-gap criterion: due `answering` round (an existing "round already due" setup), every swap lost -> call rejects with `stale_state`, no stored doc has the removed player in `removedPlayerIds`.
- Criterion 1 setup now reads "loses the first `SWAP_ATTEMPTS` swaps and lets later swaps win".
- Dropped all `(respec 1)` tags. Appended `## Re-spec 2 - 2026-11-27`.
- Docs line: ticket-lint warns on plain `none` ("needs the docs item to file after `none`"), so I kept `Docs: none, \`Document that a removal finalizes a due round before it applies\``, the template form. Lint is clean (rc 0, no warnings). Change it to plain `none` if you prefer, at the cost of that lint warning.
- Code and size unchanged; no diagrams changed. Open questions: none. No proposed docs item beyond the existing title.
- For the manager: the TASK-GRAPH row title still says "never lands on a due round" and its Component is empty (ticket says `web-app`).
