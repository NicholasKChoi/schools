# SCH-054 ticket author (report 5, re-spec 2)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-054-pop-culture-pack.md

## Summary

SCH-054, "Add the Pop culture prompt pack" (web-app, M4, standard risk, ~170 business-logic lines, almost all data, depends on SCH-053). I folded in both gaps from spec-gate report 4, following SCH-053's Re-spec 1:

- **Gap 1 (review-only completeness, open boundaries).** Scope now gives each prompt its set size and its boundary cases:
  - Beatles: 4. Pete Best and Stuart Sutcliffe are not entries.
  - Spice Girls: 5. Each "X Spice" nickname is an alias of its member, not an entry.
  - Friends: 6. Gunther, Janice and other recurring characters are not entries.
  - Simpsons at home: 5. Grandpa and other relatives are not entries.
  - Harry Potter books: 7. Cursed Child and the Fantastic Beasts titles are not entries.
  - Eon Bond actors: 6 as of the current cast. The Bonds outside Eon add no entry: Barry Nelson in the 1954 TV Casino Royale, David Niven in the 1967 Casino Royale, and Connery's 1983 Never Say Never Again.
  - Star Wars saga films: 9 (Episodes I to IX). Rogue One, Solo and the animated films are not entries.

  The general rule that a "not an entry" form is not an alias either, unless it is another name for a member, is carried over from SCH-053. Scope also adds a table test to `packs.test.ts` over `POP_CULTURE_PACK.prompts`. It is keyed by prompt text, has one row per prompt, and asserts each prompt's entry count. Criterion 4 is now that test, and it fails if an entry is removed, an entry is added, or a prompt's text changes.
- **Gap 2 (the "repeated under another spelling" clause).** Scope now says that a member written as two entries in place of another member keeps the count, so it is left to the owner's content review. That clause moved into a new owner-reviewed criterion. The same criterion covers ordering (most common first), alias quality, and how the boundary cases above are handled. It also has the implementation report state that the Bond set is as of the current cast.

Smaller edits:
- The title-list note now points at prompts 5 and 7. The old "(7, 9)" read as set sizes.
- The LOC note now excludes the tests (the `>= 2` guard and the new table), and the bound per prompt is now "at most 9 entries".

I appended `## Re-spec 2 - 2026-11-28`. Branch work: none (no branch exists).

## Checks

- Searched `origin/main` (`src`, `e2e`, README.md, `docs`) for pop-culture, POP_CULTURE, Spice and Bond. No test or doc depends on this content. The pack tests are not on main yet.
- ticket-lint.py with `--spec /home/choin/git/schools origin/main` reported no errors and no warnings. The earlier warning about a review-only criterion is gone.
- The ticket is standard risk, so I skipped the self-check of the spec-gate items (spec-gate runs it).

## Diagrams

None. The ticket's "no diagram required" line still applies: one component, outside the core control loop.

## Open questions

none

## Overlap

None. Classics content and its table belong to SCH-053. This ticket adds a separate Pop culture table next to it.

## Verdict

verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-054-pop-culture-pack.md
risk: standard
questions: 0
