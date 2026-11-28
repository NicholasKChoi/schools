# SCH-040 spec gate (after re-spec 1)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-040-aliases-and-fuzzy-closeness.md
Base read: origin/main 8f6681c. Depends on: none. No scratch checkout was made; I judged from file reads.

Verdict: READY

ticket-lint.py ran with `--spec` against origin/main and printed nothing: no errors or warnings.

## Previous gaps (spec-gate-2)

1. Limit criteria contradiction: fixed. Criterion 6 now builds its boundary rows from the constants. One named test pins `MAX_PROMPTS`, `MAX_ACCEPTED_PER_PROMPT` and `MAX_ALIASES_PER_ENTRY` to 7, 250 and 5. The final criterion says every other test takes the maximum from the constants. The two criteria now agree.
2. Stale `parseAnswerLines` doc comment: fixed. Scope now names it ("no other character separates entries") and says to rewrite it with the parser change. I confirmed the comment exists at the base in `src/lib/game/parse-answer-lines.ts`.

## Full check

- Item 1: every named file and function exists at the base. `fuzzy.ts` is marked new. Limits at the base are `MAX_PROMPTS` 50 and `MAX_ACCEPTED_PER_PROMPT` 100, as quoted.
- Item 2:
  - Criteria are observable. Values trace to design M3 (List text format, Fuzzy thresholds 0/1/2 at m<4, 4-7, 8+, the `"A | | B"` row, and limits 7, 250, 5).
  - The fuzzy rows hold: `krillion`/`krillin` has m=7 and distance 1; `newyrok`/`newyork` is one swap.
  - No search criterion is aimed at code.
  - The test list in Scope is a rule plus examples. My earlier search of the existing tests found nothing the ticket misses: `schemas.test.ts`, `create-room-form.test.tsx`, `parse-answer-lines.test.ts`, `match.test.ts` (index iteration order matches "entry order") and `server-only-boundary.test.ts`. `api.test.ts`, `service.test.ts`, `src/lib/store/*` and `e2e/` do not depend on the change.
- Item 3: no open questions.
- Item 4: the listed invariants cover the touched paths.
- Item 5: names match design M3 Contracts.
- Item 6: about 150 lines of business logic, no dependencies.
- Item 7: the diagram trigger does not fire; the ticket says so.
- Item 8: consistent with the design and the owner's 2026-11-27 limits.
- Item 9: `On merge: none` is correct.
- Item 10: Risk standard. There are no `criticalPaths` entries and no matching `strongModelTriggers`; the matcher stays a single function and the changes are contract additions the design names.
- Item 11: stale docs are the `AnswerIndex` comment, the `parseAnswerLines` comment and the form label. All are in Scope. No README names the list format or limits.
- Item 12: zod is used, extending the schema in place.
- Items 14 and 17: SCH-041 to SCH-044 depend on this ticket, so there is no throwaway work, and the ticket adds no exception clauses.
- Item 15: no external dependency.
- Item 16: not applicable (standard risk).
- Item 13: the quoted names and labels match the base.

## Notes

- `describeIssue` needs the entry name for the alias messages, but the issue path carries only an index. The implementer must re-parse that prompt's answers text. This is derivable from the ticket.
- The `|` mapping in `describeIssue` has no criterion because the form cannot produce one. A unit test on a synthetic issue would pin it if wanted.
