# SCH-005 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-005-answer-normalization-and-matching.md

Summary: "Add answer normalization and the one matching function" (Feature, M1, web-app, risk high, ~110 LOC, Depends on SCH-004). Adds `src/lib/game/normalize.ts` (`normalizeAnswer`) and `src/lib/game/match.ts` (`AnswerIndex`, `RevealInput`, `buildAnswerIndex`, `answerKey`, `computeReveal`), both starting with `import "server-only"`, plus colocated node-environment tests. Covers M1.5. Criteria: the sample table; one row per normalization step with mutation checks using the rejected alternatives; statelessness; index and key rows; single normalization of the raw text (the normalization is not idempotent, e.g. `Bus`/`Buses`); the `computeReveal` table; entry order and group numbering; display-text collapse and input immutability; no key or accepted-answer leak in the result.

Diagrams: none (single-component, outside the control loop).

Open question (designer): `computeReveal` with an answer that normalizes to `""`. The service blocks it with `answer_empty`, so it cannot occur in play; as specified it groups under `n:`. No criterion covers it until answered. Lint warns only that Open questions is not `none`.

Decision made from the design (not a question): `computeReveal` outputs `answer` as trimmed and whitespace-collapsed, per the `RevealEntry` comment. This is idempotent with what the service stores.

Checks: `tsc` at target ES2017 accepts `\p{M}` and `\p{L}` regexes with the `u` flag (tested on a scratch file). Ticket lint: no errors. The 3 invariant entries listed match by path.

Overlap: none with SCH-004 beyond reading its `types.ts` and the `server-only` alias as end state. No sibling (SCH-006, SCH-007, SCH-008) touches these files.

On merge: none.
