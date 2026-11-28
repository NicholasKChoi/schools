# SCH-040 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-040-aliases-and-fuzzy-closeness.md
Branch to use: sch-040-aliases-and-fuzzy-closeness. Base origin/main. Depends on: none.

Summary: "Add aliases to accepted answers, the fuzzy closeness functions, and the new prompt and entry limits". Component web-app, Feature, M3, risk standard, about 150 business lines. It covers:
- `AcceptedAnswer.aliases`
- exported `AcceptedAnswerSchema` with the `|` refine and the alias cap
- `MAX_ALIASES_PER_ENTRY` = 5
- `MAX_PROMPTS` 50 -> 7 and `MAX_ACCEPTED_PER_PROMPT` 100 -> 250
- alias-aware `parseAnswerLines`, plus a new `formatAnswerLines`
- alias-aware `buildAnswerIndex` (lowest entry index wins)
- new server-only `fuzzy.ts` with `editDistance`, `maxEdits` and `isClose`, added to `SERVER_ONLY_MODULES`
- the create form's `toDrafts`, label, and `describeIssue` alias messages

Criteria cover the parser and format round-trip, alias grouping in `computeReveal`, first-wins, the schema rows, the limit boundaries, the fuzzy table with mutation cases, the server-only boundary, and the form payload and messages.

Diagrams: none (single component, outside the core loop).

Open questions: none.

Notes for the manager:
- Risk is standard, as the plan set it. The matching invariant is adjacent but kept (still one server-side function), and the change adds an optional field. I did not escalate to high. Spec-gate can.
- The form's Add prompt cap already reads `MAX_PROMPTS`, so it follows the new value with no code change. Scope says to keep it reading the constant.
- Existing tests the change touches are named in Scope as examples. They are `schemas.test.ts` limit rows, the create-form label test and `answersLabel` helper, and the parser row that contains `|`.
- Lint: `ticket-lint.py --spec` ran clean, with no errors or warnings.
- No scratch checkout was made. No criterion runs a command against the code, so none was run.
- Overlap with other tickets: none. SCH-041, SCH-042 and SCH-043 use `isClose`, `editDistance` and `AcceptedAnswer.aliases` as defined here. SCH-043 and SCH-044 touch the form, so they should depend on this ticket for `toDrafts`, `formatAnswerLines` and the new label.
