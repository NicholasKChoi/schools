# SCH-054 spec gate (report 2)

Read at origin/main plus the SCH-051 and SCH-053 tickets (no branches exist). ticket-lint: no errors, one warning (criterion 4, review-only). Judgment: the warning is acceptable. The criterion is about pack content, a data file, and PROJECT.md Decisions 2026-11-28 makes the owner's PR review the check (M4.4). A test that pinned set sizes would only restate the literals.

## Checked and fine
- Scope, contracts and names (`PromptPack`, `PACK_MAX_ENTRIES`, `PROMPT_PACKS`, `POP_CULTURE_PACK`, `getPack`, `checkPack`) match design/M4.md and the SCH-051 and SCH-053 tickets. `MAX_PROMPTS` = 7 exists in `src/lib/game/limits.ts`. `SERVER_ONLY_MODULES` exists in `server-only-boundary.test.ts`.
- Existing tests: the pack tests do not exist on main yet. Scope carries a rule for tests that pinned one pack. I found no other test that depends on the shipped list.
- Docs: no README or `docs/` statement on main mentions packs, and Scope tells the implementer to re-search.
- Risk standard, size, dependencies, Unverified assumptions none, On merge none, and the no-throwaway-work check against SCH-055 are all fine. No rule exceptions are added.
- Open questions: none.

## Spec gaps
- Scope item 4 and criterion 4 ("Name a member of the Simpson family", "the five Simpson family members") - the set is not settled. Grandpa Abe Simpson and Mona Simpson are also Simpson family members. A player who types "Grandpa" gets marked wrong, and an implementer must guess whether they belong in the list. This contradicts the ticket's own claim that every prompt is a finished, bounded set. - Proposed fix: reword the prompt so the set is unambiguous (for example "Name one of the five Simpsons at home", or "Name a member of the Simpson household"). Then make criterion 4 and the prompt list in criterion 1 agree with it. [mechanical]
- Acceptance criterion 1 vs Scope - criterion 1 requires exactly the 7 listed prompt texts. Scope allows changing a text when a content rule forces it, and the implementer then says so in the report. An implementer who follows the Scope allowance fails the criterion as written. - Proposed fix: add "unless a content rule forced a change that the implementation report names" to criterion 1. [mechanical]

## Notes
- The Bond prompt ("every actor who has played Bond in the Eon films") goes stale when a new Bond is cast. Accept it, or state "as of the current cast" in the implementation report.
- The "entries most common first" rule that criterion 4 and the design cite cannot be enforced by `checkPack`, so it is left to review.

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=2
