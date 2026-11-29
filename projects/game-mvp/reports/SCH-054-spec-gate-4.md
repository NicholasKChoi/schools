# SCH-054 spec gate (report 4)

Read at origin/main plus the SCH-051 and SCH-053 tickets (no branches exist). ticket-lint: no errors, one warning (criterion 4, review-only).

## Re-check of the two gaps from report 2
- Simpsons prompt: fixed. Prompt 4 names the five Simpsons at home, and criterion 4 agrees.
- Criterion 1 vs the Scope allowance for a content-rule change: fixed.

## Checked and fine
- Names and contracts (`PromptPack`, `PACK_MAX_ENTRIES`, `PROMPT_PACKS`, `POP_CULTURE_PACK`, `getPack`, `checkPack`, `MAX_PROMPTS`, `SERVER_ONLY_MODULES`) match design/M4.md and the SCH-051 and SCH-053 tickets.
- The pack tests are not on main yet. Scope carries a rule for tests that pinned one pack. No other test depends on the shipped list.
- Risk, size, dependency, Unverified assumptions, On merge, Open questions and the no-throwaway-work check are fine. No rule exceptions are added.
- Docs: Scope tells the implementer to re-search README for `packs` and "Classics". No stale statement exists on main.

## Spec gaps
- Acceptance criterion 4 and Scope (list completeness) - this has the same review-only problem SCH-053 fixed in its re-spec. The sets are finite, so a test can check them. My report 2 accepted this, but SCH-053 now fixes each set's size and boundary cases and adds a table test keyed by prompt text. An implementer who follows SCH-054 as written has no test that fails when a list drops or adds a member. The Bond prompt also leaves its boundary unstated: the Eon films exclude the 1954 TV Casino Royale and the 1967 and 1983 non-Eon films, and the ticket does not say whether the set is a fixed count. - Proposed fix: mirror SCH-053. (a) Scope fixes each prompt's set size: Beatles 4 (Pete Best is not an entry), Spice Girls 5, Friends 6, Simpsons at home 5, Harry Potter books 7, Eon Bond actors 6 as of the current cast (Connery, Lazenby, Moore, Dalton, Brosnan, Craig; non-Eon Bonds are not entries), Star Wars saga films 9 (the Skywalker saga; Rogue One, Solo, and the animated films are not entries). Say a boundary form named "not an entry" is not an alias either unless it is another name for a member. (b) Add to `packs.test.ts` a table test over `POP_CULTURE_PACK.prompts`, one row per prompt keyed by prompt text with its set size, asserting the entry count equals it, so a renamed or reordered prompt fails instead of being skipped. (c) Rewrite criterion 4 as that test, and keep a separate owner-reviewed criterion for "entries most common first, every alias a form a player might really type, boundary cases handled as Scope fixes them". Add the new test to the LOC note.
- Acceptance criterion 4 wording "none repeated under another spelling as a separate entry" - the count test cannot catch a member written as two entries in place of another member, and no test can. - Proposed fix: move this clause into the owner-reviewed criterion and say in Scope that this case is left to the owner's content review, as SCH-053 does.

## Notes
- The Bond set goes stale when a new Bond is cast. The count test then fails loudly, which is the intended signal. State "as of the current cast" in the implementation report.
- "Entries most common first" cannot be enforced by `checkPack`, so it stays owner-reviewed.

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=0
