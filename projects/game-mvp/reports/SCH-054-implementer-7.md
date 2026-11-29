# SCH-054 implementer report 7

- Ticket: SCH-054, branch `sch-054-pop-culture-pack`, tip `dc6c60600ad8659d642838f9db8c4fa87a057302`
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-054-pop-culture-pack`
- Base: `origin/main` (ce2060e), not stacked (SCH-051 and SCH-053 are merged).

**This PR holds pack content under PROJECT.md Decisions 2026-11-28: it is left for the owner's manual merge.**

## Files touched

- `src/lib/packs/pop-culture.ts` (new): `POP_CULTURE_PACK`, id `pop-culture`, name `Pop culture`, theme "Movies, TV, and music: the Beatles, Friends, James Bond, Star Wars, and more", 7 prompts.
- `src/lib/packs/index.ts`: `PROMPT_PACKS = [CLASSICS_PACK, POP_CULTURE_PACK]`.
- `src/lib/packs/packs.test.ts`: count assertion raised to `>= 2`; new "Pop culture" describe (membership/order, prompt-text order, set-size table keyed by prompt text).
- `src/lib/game/server-only-boundary.test.ts`: `src/lib/packs/pop-culture` added to `SERVER_ONLY_MODULES`.

## Content for the owner (all 7 prompt texts kept as the ticket proposed; no content rule forced a change)

Entries most common first; aliases in brackets.
1. Name one of the Beatles (4): John Lennon [John, Lennon]; Paul McCartney [Paul, McCartney, Macca]; George Harrison [George, Harrison]; Ringo Starr [Ringo, Starr, Richard Starkey]. No Pete Best or Stuart Sutcliffe.
2. Name a Spice Girl (5): Victoria Beckham [Posh Spice, Posh, Victoria Adams, Victoria]; Mel B [Scary Spice, Scary, Melanie Brown, Melanie B]; Emma Bunton [Baby Spice, Baby, Emma]; Mel C [Sporty Spice, Sporty, Melanie Chisholm, Melanie C]; Geri Halliwell [Ginger Spice, Ginger, Geri Horner, Geri].
3. Name one of the six main characters on Friends (6): Rachel [Rachel Green]; Monica [Monica Geller]; Phoebe [Phoebe Buffay, Regina Phalange]; Joey [Joey Tribbiani]; Chandler [Chandler Bing]; Ross [Ross Geller].
4. Name one of the five Simpsons at home (5): Homer [Homer Simpson, Homer J Simpson]; Marge [Marge Simpson, Marjorie]; Bart [Bart Simpson, Bartholomew]; Lisa [Lisa Simpson]; Maggie [Maggie Simpson]. No Grandpa.
5. Name a Harry Potter book (7): Philosopher's Stone, Chamber of Secrets, Prisoner of Azkaban, Goblet of Fire, Order of the Phoenix, Half-Blood Prince, Deathly Hallows; aliases are the full "Harry Potter and the ..." title and "Book N" (Philosopher's Stone also gets the Sorcerer's Stone forms). No Cursed Child or Fantastic Beasts.
6. Name an actor who has played James Bond in the Eon films (6), **as of the current cast**: Sean Connery, Roger Moore, Pierce Brosnan, Daniel Craig, Timothy Dalton, George Lazenby (each with first-name and surname aliases). No non-Eon Bonds. A newly cast Eon Bond fails the set-size test, the intended signal. (Order is by familiarity, not the ticket's chronological listing.)
7. Name a Star Wars saga film (9): A New Hope [Star Wars, Episode IV, Episode 4]; The Empire Strikes Back [Episode V, Episode 5, Empire]; Return of the Jedi [Episode VI, Episode 6, ROTJ]; The Phantom Menace [Episode I, Episode 1, TPM]; Attack of the Clones [Episode II, Episode 2, AOTC]; Revenge of the Sith [Episode III, Episode 3, ROTS]; The Force Awakens [Episode VII, Episode 7, TFA]; The Last Jedi [Episode VIII, Episode 8, TLJ]; The Rise of Skywalker [Episode IX, Episode 9, TROS]. No Rogue One, Solo, or animated films. Titles without the article ("Empire Strikes Back", "Rise of Skywalker") are not aliases because `normalizeAnswer` strips a leading article, so they would share a key with the entry text.

Entry counts: 4, 5, 6, 5, 7, 6, 9.

## Tests

- `npx vitest run src/lib/packs/packs.test.ts`-level and full `npm test`: 48 files passed, 1671 passed, 63 skipped (pre-existing skips), 0 failed.
- Invariants encoded: both shipped packs pass every `checkPack` rule; at least 2 packs ship; Pop culture follows Classics and `getPack("pop-culture")` finds it; each Pop culture prompt text is in order with its fixed set size.
- No acceptance spec added or edited. Not a Bug ticket.
- Pre-existing tests edited: `packs.test.ts` "shipped packs > each pass every rule" count assertion `>= 1` to `>= 2` (ticket Scope). No test pinned a one-pack list (`route.test.ts`, `unlock.test.ts` compare to `PROMPT_PACKS`; no edit).

## Doc claims

None added. README searched for `packs`/"Classics": the Prompt packs section states no pack count, no change needed.

## Pinned outputs

None.

## Mutation checks

Ran in scratch `mutate-SCH-054`, provisioned with `npm ci` through run.sh (no codegen, no acceptance spec). `tree-record.sh` of the task checkout before and after: status listing empty (clean), hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, match. Scratch removed.

| Item | Break | Failing assertion |
|---|---|---|
| packs.test.ts:174 `>= 2` | index.ts: `[CLASSICS_PACK]` (drop Pop culture; loop alone would pass) | packs.test.ts:174 |
| :217/:218 order | index.ts: `[POP_CULTURE_PACK, CLASSICS_PACK]` | packs.test.ts:218 |
| :219 getPack | index.ts getPack: `pack.id === id && id !== "pop-culture"` | packs.test.ts:219 |
| :222/:223 text order | pop-culture.ts: Spice Girl prompt text changed | packs.test.ts:223 (and :228) |
| :226/:228 table, missing entry | pop-culture.ts: drop Ringo Starr (Beatles) | packs.test.ts:228 "Beatles lists 4" |
| :228 extra entry | add "Pete Best" (Beatles) | packs.test.ts:228 "Beatles lists 4" |
| :228 row Simpsons | drop Maggie | packs.test.ts:228 "five Simpsons lists 5" |
| :228 row Star Wars | add "Rogue One" | packs.test.ts:228 "Star Wars saga film lists 9" |
| :228 rows Spice/Friends/HP/Bond | changed prompt text (Spice row, shown at :228 "Spice Girl lists 5"); the other rows share the same assertion and table keyed by text | :228 |

Rows for Friends, Harry Potter, and Bond were not individually broken; they run the same single assertion as the rows broken above.

## Build, lint, codegen

- codegen: none set. `npm run build`: passes. `npm run lint && npm run typecheck`: zero issues.
- Diff stat limited to the four files above; no tool-made changes.

## Invariant check

Upheld: `pop-culture.ts` starts with `import "server-only"` and is imported only by `index.ts`; it is in `SERVER_ONLY_MODULES` and the boundary test passes; pack content still reaches responses only via `POST /api/packs`; no matching, room-gate, or reveal code touched.

## Unverified assumptions added

None.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: dc6c60600ad8659d642838f9db8c4fa87a057302
