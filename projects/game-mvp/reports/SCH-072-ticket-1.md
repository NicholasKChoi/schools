# SCH-072 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-072-document-fish-flip-bob.md

Summary: Docs ticket, web-app, risk low, 0 business-logic lines. It adds one README section on the `Fish` component's `flip` and `bob` props (`src/components/fish/fish.tsx:Fish`). The claims are:
- `flip` mirrors the fish and `bob` bobs it, each independent of the other.
- Under reduced motion the fish does not bob but stays mirrored.
- A caller's `style` `transform` is not overridden by the bob. This claim is conditional on the merged code and is dropped if SCH-071 changed it.

The docs search (README.md, AGENTS.md, `Fish` comments) found no existing statement about these props, so no existing doc becomes untrue. The README is the only project doc.

Dependencies: SCH-071, so the doc is written against the merged reduced-motion behavior. SCH-070 is also a dependency: it is an open sibling that appends to `README.md`, so SCH-072 waits for it to avoid a README conflict. `ticket-lint.py --graph` also warned about SCH-068 for the same file. SCH-070 depends on SCH-068, so SCH-072 reaches SCH-068 through SCH-070. After adding the dependency, lint printed no output.

Low-risk self-check: I did not run the spec-gate items 1-15 and 17 as a numbered pass. For this Docs ticket I checked these by hand:
- The docs search was run and its result is in Scope.
- Criteria are review-checked, since the ticket covers prose only and no runnable code.
- No tests are affected.
- Lint is clean.

Diagrams: none (the one-line "no diagram required" sentence).
Open questions: none.
Overlap: no work is thrown away. SCH-071 removes the `bobflip` comment, which this ticket does not touch.
Checkout: no scratch checkout was made (file reads only).

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-072-document-fish-flip-bob.md
risk: low
questions: 0
