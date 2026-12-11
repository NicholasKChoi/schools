# SCH-080 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-080-pencils-down.md

Summary: "Host ends an answering round early with Pencils down" (Feature, M7, web-app, risk high, about 90 LOC of logic, no dependencies). It covers M7.1 to M7.3 in one ticket: `EndRoundRequestSchema`, service `endRound` plus a forced option on `finalizeRound`, the `end-round` route, the client wrapper, and a Pencils down `ConfirmAction` in `HostControls`. The six plan design answers are written into Scope under "Settled answers" and the confirm and force-index rules, so none is re-raised. Criteria are unit-testable cases: success and schooling, already due, not_host, double tap, wrong phase or index, post-end submit, concurrent submit, lost swaps, force bound to the requested index (with a mutation), unchanged existing callers, route, schema, client, host-controls, and an e2e spec.

Base: origin/main at 2937be5, fetched. It is newer than the plan's ce6f6b0, and the files named in the plan are unchanged.

Diagrams: a state diagram of the new transition and a data-flow flowchart.

Tests found that depend on the change (named in Scope as examples): the host-controls "buttons in answering" rows and the `round-view.test.tsx` host-viewer button list. `api.test.ts`, `client/api.test.ts` and `schemas.test.ts` get new rows. No README, docs, or How to play text needs a change.

Lint: `ticket-lint.py --graph --spec` exits 0. A `sibling-overlap` warning with SCH-079 came from the ticket text naming `README.md` only to say it does not change. I reworded those lines, and the rerun printed no warning.

Open questions: none. Overlap with other tickets: none (SCH-079 is a different area).

Type: Feature, as launched. Scratch checkout: none made.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-080-pencils-down.md
risk: high
questions: 0
