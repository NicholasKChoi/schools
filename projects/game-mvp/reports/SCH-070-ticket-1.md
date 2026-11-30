# SCH-070 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-070-document-join-button-name.md

SCH-069 does not cover this. Its Scope says no shipped doc names the join button's accessible name and its Context carries `Docs: none`. At origin/main the README has no aria or accessible-name text, so I wrote the ticket instead of recommending a discard. The item is optional and low value, so the owner could still drop it.

Summary: Docs ticket, web-app, low risk, about 6 lines. It adds a short paragraph to the README `## Tone` section. The paragraph says the join button in `join-form.tsx` is named by its visible text ("Dive in" and "Diving in…") with no overriding `aria-label`. It gives the reason (speech control) and names the unit test in `join-form.test.tsx` that pins it. It deliberately makes no claim about other buttons, since the confirm-pair buttons keep differing labels. Depends on SCH-069, because it documents that ticket's end state. It also depends on SCH-068, because both edit `README.md`. Diagrams: none (no-diagram line). Open questions: 0.

Lint: no errors. The first run failed because Invariants omitted "No answer shown before the reveal", and I fixed that. Two `review-only` warnings remain on criteria 1 and 3. They stand because a README is text no test can run, which the template allows to be review-checked.

Self-check (items 1-15, 17): all ok or n/a. Item 2 (tests) is n/a because the ticket changes no code. Item 11 (docs made untrue): none, as searched in Scope. Item 17 (rule exceptions): n/a.

Overlap: SCH-068 and SCH-069 are both `spec_ready` and not integrated. I read SCH-069's end state from its Scope. Neither deletes code this ticket touches.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-070-document-join-button-name.md
risk: low
questions: 0
