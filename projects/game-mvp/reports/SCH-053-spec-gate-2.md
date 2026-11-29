# SCH-053 spec-gate report 2

Read at origin/main plus the SCH-051 ticket (no SCH-051 branch exists). Lint (`ticket-lint.py`) gave one warning: line 50, review-only criterion.

## Notes

- The prompt set boundaries are ambiguous in the real world: 6 or 7 continents, Pluto, indigo in the rainbow, DC and territories among the states, Ophiuchus. The ticket's phrase "the whole closed set" leaves them to the implementer. Naming the sizes (see the gap) settles them, and the owner still reviews the content.
- Checked and fine:
  - `src/lib/draft/claude.ts` `SYSTEM_PROMPT` exists.
  - `MAX_ALIASES_PER_ENTRY` (5), `MAX_PROMPTS` (7), and the `|` ban in answer forms match the limits and schemas at base.
  - `server-only-boundary.test.ts` has `SERVER_ONLY_MODULES`, and the new module name fits it.
  - Dependencies and the no-throwaway rule hold: SCH-054 depends on SCH-053, and SCH-055 on SCH-053.
  - SCH-051 says "no count guard", and this ticket adds the `>= 1` guard, so they do not contradict.
  - The route and unlock tests that pin `[]` are covered by Scope's rule for existing tests.
  - No stale docs were found: base README and e2e have no `packs` text, and SCH-051's README text does not claim the list is empty.
  - Risk `standard` is right: no `criticalPaths`, and pack content is not a strong-model trigger.
  - Items 9, 12, 15, 16, and 17 do not apply or pass.

## Spec gaps

- Acceptance criteria 4 (lint warning) - "each list covers the whole closed set ... Review reads this against the lists in the PR" is met only by a reviewer reading, but the lists are runnable data in a shipped module, so a test can check them. An implementer would write the lists and nothing would fail for a missing state or a repeated form. - Replace with a testable property. State each set's size in Scope (planets, continents, US states, months, rainbow colors, zodiac signs, dwarfs, each fixed by the ticket so the boundary cases above are decided). Require a test in `packs.test.ts`, or a `classics.test.ts` beside it, that asserts each Classics prompt's entry count equals its set size. Keep "most common first" and "every alias is a form a player might type" as owner-reviewed content, since no test can run them.

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=0
