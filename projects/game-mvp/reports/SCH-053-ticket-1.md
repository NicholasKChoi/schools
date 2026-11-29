# SCH-053 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-053-classics-pack.md

Summary: "Add the Classics prompt pack", web-app, Feature, M4, risk standard, about 200 LOC (almost all data), depends on SCH-051. Adds `src/lib/packs/classics.ts` (`CLASSICS_PACK`, id `classics`, name "Classics", 7 prompts), `PROMPT_PACKS = [CLASSICS_PACK]`, `src/lib/packs/classics` in `SERVER_ONLY_MODULES`, and the `PROMPT_PACKS.length >= 1` guard before the `checkPack` loop. The ticket states that the PR is held for the owner's review and manual merge (PROJECT.md Decisions 2026-11-28, M4.4).

Proposed prompt texts (for the owner to see; the lists are the implementer's work, written to the drafter's `SYSTEM_PROMPT` rules):
1. Name a planet in our solar system
2. Name a continent
3. Name a US state
4. Name a month of the year
5. Name a color of the rainbow
6. Name a zodiac sign
7. Name one of the Seven Dwarfs

Cross-ticket effect: SCH-051 requires a route test that expects `packs` equal to `[]` for the real list. That assertion breaks once Classics ships, so the ticket's Scope and a criterion update that expected value to the shipped list.

Diagrams: none (single-component change).
Open questions: none.
Overlap: none beyond SCH-051 (which this builds on) and SCH-054/Pop culture (not yet written), which will edit the same `index.ts` line, `SERVER_ONLY_MODULES`, and the count guard, so it must depend on this ticket.
Lint: `ticket-lint.py --spec` reports no errors. One warning stands: the criterion that each list covers its whole closed set is content no test can run, so it keeps its review-checked form. SCH-051's files do not exist at origin/main, so the ticket marks them "new in SCH-051".
Notes: the Base is the SCH-051 branch; its ticket file was read, not a tip checkout, since no branch code exists yet. No scratch checkout was made.
