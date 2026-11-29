# SCH-054: Add the Pop culture prompt pack

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M4
- **Priority**: high
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 170 (`pop-culture.ts` is almost all data: 7 prompts, each a bounded answer set of at most 9 entries, ~160 lines; `index.ts` 2 lines; `SERVER_ONLY_MODULES` 1 line; tests excluded: the `>= 2` guard and the Pop culture set-size table in `packs.test.ts`)
- **Depends on**: SCH-053
- **On merge**: none
- **Source**: plans/M4.md outline D; design/M4.md Layouts (a pack file), Per-prompt content rules; M4.3 (at least 2 packs); M4.4; PROJECT.md Decisions 2026-11-28; owner content rules 2026-11-28

## Context

M4 ships ready-made prompt packs behind the pack password. SCH-051 builds the format and gate, SCH-053 adds the first pack (Classics); this ticket adds the second, Pop culture (movies, TV, and music), and raises the shipped-pack count guard to 2 (M4.3). **This PR is held for the owner's review and manual merge** (PROJECT.md Decisions 2026-11-28, M4.4): the manager never auto-merges it and logs `needs-you` when it opens or updates the PR; pack content is what the owner reads.

## Scope

Base: the SCH-053 branch (`sch-053-classics-pack`, stacked on `sch-051-pack-format-and-unlock-endpoint`). Its end state provides `PromptPack`, `PACK_MAX_ENTRIES`, and `getPack` from SCH-051; `CLASSICS_PACK` in `src/lib/packs/classics.ts` (new in SCH-053); `PROMPT_PACKS = [CLASSICS_PACK]` in `src/lib/packs/index.ts` (new in SCH-051); `src/lib/packs/classics` in `SERVER_ONLY_MODULES`; and in `src/lib/packs/packs.test.ts` (new in SCH-051) the `checkPack` checker plus an assertion `PROMPT_PACKS.length >= 1` before the loop over `PROMPT_PACKS`.

- `src/lib/packs/pop-culture.ts` (new): starts with `import "server-only"`, then `import type { PromptPack } from "./types"`, and exports `POP_CULTURE_PACK: PromptPack` in the shape of design/M4.md Layouts "A pack file" (follow `classics.ts`): id `pop-culture`, name `Pop culture`, a one-line theme about movies, TV, and music (the owner reads the theme string in the PR), and exactly `MAX_PROMPTS` (7) prompts.
- The 7 prompt texts this ticket proposes, played in this order (the implementer keeps them unless a content rule below forces a change, and then says which in the report). Each is a bounded answer set that fits within `PACK_MAX_ENTRIES`, and the ticket fixes each set's size and its boundary cases (respec 2) (the set size is the number of entries the list holds; a boundary form named "not an entry" may not be an entry, and is not an alias either unless it is another name for a member):
  1. Name one of the Beatles: 4 (John Lennon, Paul McCartney, George Harrison, Ringo Starr; Pete Best and Stuart Sutcliffe are not entries).
  2. Name a Spice Girl: 5 (the five members; each member's Spice nickname, such as "Posh Spice", is an alias of that member, not an entry).
  3. Name one of the six main characters on Friends: 6 (Rachel, Monica, Phoebe, Joey, Chandler, Ross; Gunther, Janice, and other recurring characters are not entries).
  4. Name one of the five Simpsons at home: 5 (Homer, Marge, Bart, Lisa, Maggie; Grandpa and other relatives are not entries) (respec 1).
  5. Name a Harry Potter book: 7 (the seven novels; Harry Potter and the Cursed Child and the Fantastic Beasts titles are not entries).
  6. Name an actor who has played James Bond in the Eon films: 6 as of the current cast (Sean Connery, George Lazenby, Roger Moore, Timothy Dalton, Pierce Brosnan, Daniel Craig; the non-Eon Bonds, such as Barry Nelson in the 1954 TV Casino Royale, David Niven in the 1967 Casino Royale, and Connery's 1983 Never Say Never Again, add no entry). A newly cast Eon Bond makes the set-size test fail, which is the intended signal to update the list.
  7. Name a Star Wars saga film: 9 (the Skywalker saga, Episodes I to IX; Rogue One, Solo, and the animated films are not entries).
- `src/lib/packs/packs.test.ts` (new in SCH-051) (respec 2): a table test over `POP_CULTURE_PACK.prompts`, alongside SCH-053's Classics table, that pairs each prompt text with its set size from the list above and asserts the prompt's entry count equals it. The table is keyed by prompt text, so a renamed or reordered prompt fails the test instead of being skipped, and every Pop culture prompt has a row. A missing or extra entry fails it; a member written as two entries in place of another member keeps the count, and that case is left to the owner's content review.
- The lists are written directly by the implementer (no AI call, no script), following the in-app drafter's rules in `src/lib/draft/claude.ts` `SYSTEM_PROMPT`: each entry's usual name as `text`, up to `MAX_ALIASES_PER_ENTRY` (5) aliases of other names, spellings, nicknames, or abbreviations a player might type, entries most common first, every form short, no `aliases` key when there are none. Each list covers its whole set at the size and boundaries fixed above (respec 2), and every alias is a form a player might really type, not padding. A title list (prompts 5 and 7) gives the short title as `text` and forms such as the subtitle, an episode or book number, and a common abbreviation as aliases. The content rules are those of design/M4.md "Per-prompt content rules" as `checkPack` enforces them.
- `src/lib/packs/index.ts` (new in SCH-051): import `POP_CULTURE_PACK` and append it after `CLASSICS_PACK`: `PROMPT_PACKS = [CLASSICS_PACK, POP_CULTURE_PACK]`.
- `src/lib/game/server-only-boundary.test.ts`: add `src/lib/packs/pop-culture` to `SERVER_ONLY_MODULES`.
- `src/lib/packs/packs.test.ts` (new in SCH-051): raise the count assertion before the `checkPack` loop from `>= 1` to `>= 2` (M4.3).
- Existing tests that SCH-051 and SCH-053 wrote against the shipped list: a test that pins one shipped pack (a length of 1, the id list `["classics"]`, `packs` equal to a one-element array) now expects both packs; a test that compares to `PROMPT_PACKS` or `getPacksDeps().packs` needs no edit. Examples to search: `src/app/api/packs/route.test.ts`, `src/lib/packs/unlock.test.ts`. A test of the changed behavior gets the new expected value; any other test keeps its assertions.
- Docs: a search of README.md, `docs/`, and design/M4.md for statements that Classics is the only pack, or that one pack ships, found none the code would contradict once SCH-051's README text is in place; the implementer re-searches README for `packs` and "Classics" and fixes any such statement.

**Out of scope:** `classics.ts` and its content; the picker UI and `e2e/prompt-packs.spec.ts` (which reads the first card's prompt off the page and so does not depend on this content); any change to the pack format, `checkPack` rules, the unlock route, or the password gate; AI-drafted or scripted content generation; the `PACKS_PASSWORD` value in any environment (owner action, M4.5).

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `POP_CULTURE_PACK` has id `pop-culture`, name `Pop culture`, a non-empty one-line theme about movies, TV, and music, and exactly the 7 prompt texts listed in Scope, in that order, unless a content rule forced a change that the implementation report names (respec 1); `PROMPT_PACKS` holds `CLASSICS_PACK` then `POP_CULTURE_PACK`, and `getPack("pop-culture")` returns the latter.
- [ ] `packs.test.ts` runs `checkPack` over `PROMPT_PACKS` and both shipped packs pass every rule (room-create prompt rule, 1..`PACK_MAX_ENTRIES` entries, no two forms in a prompt sharing a `normalizeAnswer` key, no empty `aliases` key, `parseAnswerLines(formatAnswerLines(answers))` round-trip, exactly `MAX_PROMPTS` distinct prompts, id rules, name and theme bounds).
- [ ] A test fails when `PROMPT_PACKS` holds fewer than 2 packs: the `>= 2` assertion runs before the loop, so removing `POP_CULTURE_PACK` from `PROMPT_PACKS` makes `packs.test.ts` fail where the loop alone would pass.
- [ ] (respec 2) A table test in `packs.test.ts` asserts each Pop culture prompt's entry count equals the set size Scope fixes for it, with one row per Pop culture prompt keyed by prompt text: removing one entry from any list, adding an entry to any list, or changing a prompt's text makes the test fail.
- [ ] (respec 2) Owner-reviewed content (no test can judge it): entries are listed most common first, every alias is a form a player might really type, no member is written as two entries in place of another member, and the boundary cases Scope names (Pete Best and Stuart Sutcliffe, the Spice nicknames, Friends recurring characters, Grandpa, Cursed Child and Fantastic Beasts, the non-Eon Bonds, Rogue One, Solo, and the animated films) are handled as Scope fixes them. The implementation report lists each prompt's entries for the owner's review in the PR and states that the Bond set is as of the current cast.
- [ ] `src/lib/packs/pop-culture` is in `SERVER_ONLY_MODULES`, and `server-only-boundary.test.ts` passes: the file starts with `import "server-only"` and no `"use client"` file reaches it.
- [ ] `POST /api/packs` with the right password returns 200 with `packs` equal to `PROMPT_PACKS` (both packs, Classics first); with a wrong password or an unset `PACKS_PASSWORD` it still returns no pack content.
- [ ] Pack content reaches a response only through `POST /api/packs`: no room payload, `/api/rooms` response, or client file imports `pop-culture.ts` or `index.ts` (the boundary test and `npm run build` pass).
- [ ] The PR is left for the owner's manual merge: the implementation report states that it holds pack content under PROJECT.md Decisions 2026-11-28 and lists the 7 prompt texts and each list's entry count for the owner.
- [ ] Lint, typecheck, and the unit suite pass; every pre-existing test keeps its assertions except any that pinned a one-pack `PROMPT_PACKS`, which the implementer lists in the report.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-28

- Underspecified: the Simpson prompt named an open set (relatives such as Grandpa), and criterion 1 forbade the text changes Scope allowed.
- Changed: prompt 4 now names the five Simpsons at home, criterion 4's set wording agrees with it, and criterion 1 allows a content-rule change that the report names.
- Branch work: none exists; the ticket has not been implemented.

## Re-spec 2 - 2026-11-28

- Underspecified: list completeness was a review-only criterion over runnable data, the set boundaries (Pete Best, non-Eon Bonds, Rogue One and Solo, Cursed Child) were left open, and the "repeated under another spelling" clause sat in a criterion no test could meet.
- Changed: Scope fixes each prompt's set size and boundary cases and adds a Pop culture set-size table test in `packs.test.ts`, mirroring SCH-053; the completeness criterion became that test, and ordering, alias quality, the duplicate-member case, and boundary handling became an owner-reviewed criterion.
- Branch work: none (no branch exists).

## Rework 1 - 2026-11-28 (review)

### Findings

- `e2e/packs-api.spec.ts:59`: still expects the unlocked ids to be `["classics"]`; fails with `PACKS_PASSWORD` set now that `PROMPT_PACKS = [CLASSICS_PACK, POP_CULTURE_PACK]`.
- `e2e/packs-classics.spec.ts:31,33`: same `["classics"]` expectation, and the test name says "holds exactly one pack".

### Required fixes

- [ ] criterion: new: `e2e/packs-api.spec.ts` and `e2e/packs-classics.spec.ts` expect the unlocked ids `["classics", "pop-culture"]`; rename the "holds exactly one pack" test to match. (rework 1)
- [ ] Run each of the two specs alone with `PACKS_PASSWORD` set (they skip without it) and confirm each fails when `src/lib/packs/index.ts` is set back to `[CLASSICS_PACK]`; list both specs as one-pack pins in the report.
- [ ] Note: sibling SCH-055 also edits these two specs (password constant); expect a trivial merge adjustment, do not touch SCH-055's changes.
