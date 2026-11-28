# SCH-050 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-050-document-answer-correction-and-merge-suggestions.md

Summary: Docs ticket (launch Type Docs, written Type Docs), component web-app, Milestone none, Risk low (docs only; CONTEXT.md names no authoritative doc for a contract here), 0 LOC, no dependencies. Adds one README.md section covering answer correction at submit (`submitAnswer`, `suggestEntry`, `isClose`, the `<typed> -> <entry>` line in round-view.tsx, the entry-name-only return) and host-only merge suggestions after the reveal (`computeReveal`, `buildRoomView`, merge-suggestions.tsx). Criteria are review-read claims against the code, with no thresholds, counts, or line numbers quoted.

Diagrams: none (single-component, docs only).
Open questions: none.
Overlap: none. SCH-047 touches e2e only. The sch-049 branch on origin only fixes a spec's test setup.
Lint: ticket-lint with --spec is clean except three review-only warnings, which are allowed for doc-text criteria. The Invariants field names "Room password gates the room" because its Paths match service.ts.
Low-ticket self-check (items 1-15, 17): searches done (README has no correction, suggestion, alias, or merge text; no doc is made untrue; no test depends on the change). Items that apply are ok; the rest are n/a for a docs-only ticket.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-050-document-answer-correction-and-merge-suggestions.md
risk: low
questions: 0
