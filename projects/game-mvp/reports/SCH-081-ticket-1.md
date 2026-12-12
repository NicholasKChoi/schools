# SCH-081 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-081-fuzzy-design-doc-typed-length.md

Summary: "Update the M3 design doc's closeness contract to the typed-length allowance". Type Docs, Milestone none, component web-app, Risk standard (CONTEXT.md Design docs names the M3 design authoritative for submit correction and reveal merge suggestions). Depends on SCH-079. Size is about 0 business-logic lines (about 8 statements in the M3 design doc). Scope lists each untrue statement in the M3 design doc: the module table row for `fuzzy.ts`, "all three functions take keys", the `maxEdits` and `isClose` bullets, the samples (adds a `blue`/`bleu` key-shorter-than-typed sample), Submit correction step 3, the `computeReveal` pairs row, the tuning row, and the M3.3 task row. SCH-079 symbols named from its branch: `typedAnswer` (normalize.ts), `ClosenessForm`, `maxEdits(a, b)` and `isClose(a, b)` taking forms (fuzzy.ts), `closePairs` and `suggestEntry`. Criteria are review-checked against the merged code, since this is doc text. Code wins over the ticket if SCH-079 changes before merge.

Diagrams: none (no diagram required line).

Open questions: none.

Overlap: SCH-079 owns the README, `maxEdits` comment, and CONTEXT.md `fuzzy.ts` line; this ticket excludes them. SCH-080 is unrelated.

Lint: ticket-lint with --graph and --spec passes with two `review-only` warnings. They stand because the criteria are on doc text, which the rules allow to be review-checked. The Invariants field lists the three entries that match `fuzzy.ts` by path, though no code changes. The ticket names the design doc as "state dir, design/M3.md" without a repo path, because the doc is not in the code repo and lint rejects the path otherwise.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-081-fuzzy-design-doc-typed-length.md
risk: standard
questions: 0
