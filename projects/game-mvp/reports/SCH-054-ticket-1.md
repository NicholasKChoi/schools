# SCH-054 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-054-pop-culture-pack.md

Summary: "Add the Pop culture prompt pack", Feature, web-app, M4, standard risk, about 170 LOC (almost all data). Depends on SCH-053 (Classics, itself stacked on SCH-051). Scope adds `src/lib/packs/pop-culture.ts` (`POP_CULTURE_PACK`, id `pop-culture`, name "Pop culture", one-line theme about movies, TV, and music, exactly 7 prompts), appends it after Classics in `PROMPT_PACKS`, adds `src/lib/packs/pop-culture` to `SERVER_ONLY_MODULES`, and raises the `packs.test.ts` count guard from `>= 1` to `>= 2`. Tests that pinned a one-pack list get the new expected value. Criteria cover the pack shape, `checkPack` passing for both packs, the guard failing with fewer than 2 packs, list completeness (review-read), the server-only boundary, the `POST /api/packs` response, and the owner-held merge. The ticket says the PR is held for the owner's review and manual merge (PROJECT.md Decisions 2026-11-28, M4.4).

Proposed 7 prompts (each a bounded set well under 60 entries):
1. Name one of the Beatles
2. Name a Spice Girl
3. Name one of the six main characters on Friends
4. Name a member of the Simpson family
5. Name a Harry Potter book
6. Name an actor who has played James Bond in the Eon films
7. Name a Star Wars saga film

Diagrams: none (single-component, no diagram required).

Dependencies read: SCH-051 and SCH-053 tickets only. SCH-053 is a `draft` row with no branch, so I took its end state from its Scope (`classics.ts`, `index.ts` with `PROMPT_PACKS = [CLASSICS_PACK]`, the `SERVER_ONLY_MODULES` entry, the `>= 1` guard). No scratch checkout was made.

Lint: `ticket-lint.py --spec` reports no errors. Three pack paths from SCH-051 and SCH-053 are marked "new in SCH-05x" because they are absent at `origin/main`. One warning stands: the list-completeness criterion is review-checked, because no test can verify that a list covers a real-world set.

Open questions: none.

Overlap: this ticket edits the same `index.ts` line, `SERVER_ONLY_MODULES`, and count guard as SCH-053, so it depends on SCH-053 (as the plan says). It deletes no code another ticket adds.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-054-pop-culture-pack.md
risk: standard
questions: 0
