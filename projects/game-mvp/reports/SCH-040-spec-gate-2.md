# SCH-040 spec gate

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-040-aliases-and-fuzzy-closeness.md
Base read: origin/main 8f6681c. Depends on: none. No scratch checkout was made; I judged from file reads.

Verdict: NEEDS_SPEC (two mechanical gaps, no owner gaps)

ticket-lint.py ran with `--spec` against origin/main and printed nothing, so it found no errors or warnings.

## Gaps

1. Acceptance criteria (item 2), mechanical. Criterion 6 says to pin the design's values "as literals alongside the constants". Criterion 11 says "Every test that builds the maximum number of prompts or entries takes it from the limit constants, so a later tuning of a limit changes no test." A literal pin fails on a later tuning, so the two criteria contradict each other. An implementer must guess which one wins.
   - Fix: keep the boundary rows (at the limit passes, one past fails) built from `MAX_PROMPTS`, `MAX_ACCEPTED_PER_PROMPT` and `MAX_ALIASES_PER_ENTRY`.
   - Fix: make the literal pin one named test that asserts the three constants equal the design values (7, 250, 5).
   - Fix: reword criterion 11 to say that this test is the only one that may hold a limit value as a literal.
   - Fix: move the "literals" wording out of criterion 6's boundary rows.

2. Docs (item 11), mechanical. Scope names the stale `AnswerIndex` doc comment in `match.ts`. It misses the doc comment on `parseAnswerLines` in `src/lib/game/parse-answer-lines.ts`: "One accepted answer per non-blank line, ... no other character separates entries." That comment becomes untrue once `|` splits a line into a name and aliases.
   - Fix: add that doc comment to Scope, to be rewritten with the parser change.
   - Other doc sites I searched: README.md, AGENTS.md and the other `src/` text name no limits, no list format and no "not used yet". CONTEXT.md "Key surfaces" lists no limit values, so nothing else there is stale.

## Checked and fine

- Item 1: every named file and function exists at the base, and `fuzzy.ts` is marked new. `create-room-form.tsx` has `toDrafts` and `describeIssue` as described. Today `describeIssue` maps every `answers[j]` issue to the entry-length message, as the ticket says. The label text "not used yet in this version" is quoted correctly.
- Item 2, test search: the old limits and the `{text}` shape are read by these tests only.
  - `src/lib/game/schemas.test.ts` has rows built from `MAX_PROMPTS` and `MAX_ACCEPTED_PER_PROMPT`.
  - `src/components/create-room-form.test.tsx` has the `answersLabel` helper (it pins the exact label text), the "is labeled optional and not used yet" test, the payload test, and "disables Add prompt at MAX_PROMPTS".
  - `src/lib/game/parse-answer-lines.test.ts` has the row "other separators kept as text", which contains `|`. Its table type `[string, string, string[]]` mapped to `{text}` must also change.
  - `src/lib/game/match.test.ts` pins the iteration order of `[...buildAnswerIndex]`. That is consistent with the ticket's "in entry order", so no gap.
  - `src/lib/game/server-only-boundary.test.ts` pins the module list; the ticket adds `fuzzy`.
  - I found no test in `api.test.ts`, `service.test.ts`, `src/lib/store/*` or `e2e/` that depends on the limits or on a `{text}`-only shape. The ticket's search claim holds.
- Item 3: no open questions.
- Item 4: the listed invariants cover the touched paths.
- Item 5: names match design M3 Contracts: `AcceptedAnswerSchema`, `MAX_ALIASES_PER_ENTRY`, `formatAnswerLines`, `editDistance`, `maxEdits`, `isClose`. They already appear in the design's Contracts, so CONTEXT.md does not need them added.
- Item 6: about 150 lines of business logic. The diagrams trigger does not fire.
- Item 9: `On merge: none` is correct.
- Item 12: aliases are validated with zod, and the schema is extended in place.
- Items 14 and 17: no overlap with open tickets. SCH-041 to SCH-044 all depend on this ticket. The ticket adds no exception clauses.
- Item 15: nothing external is relied on.
- Item 16: not applicable (standard risk).
- Item 13: the form's `describeIssue` needs the entry name for the alias messages, but the issue path only carries an index into the parsed entries. The implementer must re-parse the prompt's answers text to get the name. This is derivable from the ticket, so I did not mark it a gap.

## Notes

- Risk is standard. No `criticalPaths` entry exists. The only `strongModelTriggers` item that could apply is "changes behavior an invariant guards". The matcher stays the single server-side function, and the type, schema and limit changes are new contracts the design states with exact names, which the trigger excludes. Standard is defensible, but the owner could choose high because `match.ts` grouping changes.
- The pinned `|` row case in the form ("the mapping must not show the wrong text") has no criterion, because the form cannot produce a `|`. It is fine as a code-only requirement. A unit test of `describeIssue`'s mapping on a synthetic `|` issue would pin it if wanted.
