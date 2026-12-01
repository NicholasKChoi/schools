# SCH-071 ticket report 3 (re-spec 1)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-071-fish-mirror-reduced-motion.md

Summary: Bug, web-app, standalone, risk standard, about 15 LOC, no dependencies. Both mechanical gaps from spec-gate report 2 are folded in.
- Criteria 2 and 3 now assert the computed `scale` property (read with `getComputedStyle`). A flipped fish has a negative x component. An unflipped fish has none. This replaces "mirrored computed transform".
- Criterion 4 now says the test sets the inline `transform` on the bobbing fish's own element and reads the computed `transform` while the animation runs. This replaces "for example the header fish".
- Scope now notes the four-player setup for the flipped spot (slot 3, `joinPlayer` helper) and the `scale` reading.
- A `## Re-spec 1 - 2026-11-30` section is appended, and changed criteria are tagged `(respec 1)`.

Pattern search: both gaps sit only in the acceptance criteria (2 to 4) and the Scope acceptance line. I found no other site.

Diagrams: none (single component).

Open questions: none. Overlap with other tickets: none found. `ticket-lint.py --graph --spec` printed no errors or warnings.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-071-fish-mirror-reduced-motion.md
risk: standard
questions: 0
