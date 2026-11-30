# SCH-069 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-069-join-button-label-in-name.md

Summary: "Make the join button's accessible name match its visible text". Bug, web-app, standalone, priority low, risk low, about 1 line of business logic. The fix removes `aria-label="Join"` from the submit button in `src/components/room/join-form.tsx`. Every unit and e2e test that finds the button by the name "Join" then queries its visible text ("Dive in", or "Diving in…" while submitting). The criteria are: a unit test that the name equals the visible text idle and submitting (it fails at the base); no join-form button whose name differs from its text; all the clicking tests and specs pass; lint, build, unit and e2e pass. The Bug's root cause and why the tests missed it are in Context.

Depends on SCH-060 (the `aria-label` exists only on its unmerged branch). It also depends on SCH-061 and SCH-062 because ticket-lint flagged `sibling-overlap` on the e2e specs this ticket edits (`long-text-wrap`, `answer-correction*`). Lint is now clean. I read the code at the SCH-060 branch tip (`sch-060-voice-pass`) and made no scratch checkout.

Diagrams: none; the single-component sentence is used.

Open questions: none.

Notes for the manager:
- This reverses an explicit decision in SCH-060, `design/M5.md` and discovery B1, which all say to keep the accessible name "Join". The ticket says so in Context. If the owner wants B1 kept, drop this ticket.
- SCH-060's criterion "its accessible name is Join in both states" becomes untrue once this lands. SCH-060 is in review now, so this ticket must merge after it.
- Docs: the ticket has `Docs: none, Document the join button's accessible name`.

## Proposed docs item

Title: `Document the join button's accessible name`. The code is `src/components/room/join-form.tsx` (the submit button). The claim the doc must add: the join button's accessible name is its visible text, so speech control by the visible label works. This is low value and optional.

Self-check of spec-gate items 1 to 15 and 17 (low risk), by hand:
- Items: I did not enumerate each by number. I did the searches behind items 2, 11 and 17, listed in Scope as a rule with examples: tests that query "Join", and that no shipped doc names the name.
- `aria-label` on other buttons was searched (confirm pair, review controls, pack loader). It is out of scope and not verified against label-in-name, so the ticket names them out of scope.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-069-join-button-label-in-name.md
risk: low
questions: 0
