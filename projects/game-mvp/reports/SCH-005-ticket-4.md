# SCH-005 ticket report 4 (re-spec 2)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-005-answer-normalization-and-matching.md

## Summary

SCH-005 "Add answer normalization and the one matching function" (web-app, M1, risk high, LOC 110 of business logic, unchanged; depends on SCH-004). This re-spec folds in the one blocking gap from spec-gate 3. The server-only / no-client-import invariant was checked only by review reading the diff. That check fails silently because SCH-004's Vitest stub for `server-only` lets every gate pass. Changes:
- New Scope item (respec 2): a node-environment test `src/lib/game/server-only-boundary.test.ts`. It asserts that the first statement of each module is `import "server-only"`. It also holds a pure checker over `(path, source)` pairs that flags `"use client"` files importing the normalizer or matcher, by alias or by relative path. The checker is tested with in-memory rows, because the base has no `"use client"` file to test it against. The test then runs the checker over `src/**/*.{ts,tsx}` and asserts the result is empty.
- The "checked by review" criterion is replaced with a (respec 2) criterion that names the cases and a mutation check. The check fails when the marker is removed from either module and when a temporary `"use client"` importer is added.
- Non-blocking note folded in because it changes the test the implementer writes: the no-leak criterion now requires accepted answers that no player gave, plus a player answer that is not on the list (respec 2).
- Appended `## Re-spec 2 - 2026-11-22`.

Criteria cover normalization samples and per-step rows, statelessness, `buildAnswerIndex`, `answerKey` (including single normalization and the total `n:` key), the `computeReveal` table, order and numbering, display text, no-leak, the server-only boundary, and the gates.

## Diagrams

None. Single component, outside the core control loop (unchanged).

## Lint

ticket-lint.py: exit 0, no errors, no warnings. The first run flagged the bare `normalize.ts` and `match.ts` in the new Scope sub-bullet as missing at base. The text now refers to "the two new modules above", so lint passes. This is a high-risk ticket, so the low-risk self-check of spec-gate items is skipped and spec-gate runs.

## Open questions

none

## Overlap

None new. SCH-013 and the later client tickets only gain protection from the boundary test.
