# SCH-053 implementer report 5

- Ticket: SCH-053 (Classics prompt pack). Branch `sch-053-classics-pack`, base `origin/main` (a69587a). Tip `1601907d5605f1d5363d0c99d03e8b99a50fb98c`.
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-053-classics-pack`.

**This PR holds pack content under PROJECT.md Decisions 2026-11-28 (M4.4): it is for the owner's review and manual merge, never auto-merged; the manager logs `needs-you` when it opens or updates the PR.**

## Files touched
- `src/lib/packs/classics.ts` (new): `CLASSICS_PACK`, id `classics`, name `Classics`, theme "Everyday categories like planets, states, and months", 7 prompts.
- `src/lib/packs/index.ts`: imports `CLASSICS_PACK`, `PROMPT_PACKS = [CLASSICS_PACK]`.
- `src/lib/game/server-only-boundary.test.ts`: `src/lib/packs/classics` added to `SERVER_ONLY_MODULES`.
- `src/lib/packs/packs.test.ts`: `PROMPT_PACKS.length >= 1` before the `checkPack` loop; new `Classics` describe (membership and `getPack`, prompt order, set-size table keyed by prompt text).
- `src/app/api/packs/route.test.ts`: the right-password test now expects `packs: PROMPT_PACKS` (was `[]`).

## Content for the owner's review (entry counts match the ticket's fixed sizes)
Prompt texts are exactly the ticket's, in order. Entries are listed with `[aliases]`.

1. **Name a planet in our solar system** (8): Mercury; Venus [Evening star]; Earth [Terra]; Mars [Red planet]; Jupiter; Saturn; Uranus; Neptune. Pluto is not an entry or alias. Order is distance from the sun.
2. **Name a continent** (7): Africa; Asia; Europe; North America [N. America]; South America [S. America]; Australia [Oceania, Australasia]; Antarctica [Antarctic, Antartica]. Oceania is an alias of Australia.
3. **Name a US state** (50), roughly by population: California [CA, Cali, Calif]; Texas [TX, Tex]; Florida [FL, Fla]; New York [NY]; Pennsylvania [PA, Penn]; Illinois [IL]; Ohio [OH]; Georgia [GA]; North Carolina [NC]; Michigan [MI]; New Jersey [NJ, Jersey]; Virginia [VA]; Washington [WA]; Arizona [AZ]; Tennessee [TN]; Massachusetts [MA, Mass]; Indiana [IN]; Maryland [MD]; Missouri [MO]; Wisconsin [WI, Wisc]; Colorado [CO, Colo]; Minnesota [MN, Minn]; South Carolina [SC]; Alabama [AL, Ala]; Louisiana [LA]; Kentucky [KY]; Oregon [OR]; Oklahoma [OK, Okla]; Connecticut [CT, Conn]; Utah [UT]; Iowa [IA]; Nevada [NV]; Arkansas [AR, Ark]; Mississippi [MS, Miss]; Kansas [KS]; New Mexico [NM]; Nebraska [NE, Neb]; Idaho [ID]; West Virginia [WV]; Hawaii [HI]; New Hampshire [NH]; Maine [ME]; Montana [MT]; Rhode Island [RI]; Delaware [DE, Del]; South Dakota [SD]; North Dakota [ND]; Alaska [AK]; Vermont [VT]; Wyoming [WY, Wyo]. No Washington, D.C. or territory.
4. **Name a month of the year** (12), calendar order: January [Jan]; February [Feb]; March [Mar]; April [Apr]; May; June; July [Jul]; August [Aug]; September [Sep, Sept]; October [Oct]; November [Nov]; December [Dec].
5. **Name a color of the rainbow** (7): Red; Blue; Green; Yellow; Orange; Violet [Purple]; Indigo (an entry).
6. **Name a zodiac sign** (12), zodiac order: Aries [Ram]; Taurus [Bull]; Gemini [Twins]; Cancer [Crab]; Leo [Lion]; Virgo [Maiden]; Libra [Scales]; Scorpio [Scorpion]; Sagittarius [Archer, Sag]; Capricorn [Goat]; Aquarius [Water bearer]; Pisces [Fish]. No Ophiuchus.
7. **Name one of the Seven Dwarfs** (7): Grumpy; Dopey; Happy; Sleepy; Sneezy; Bashful; Doc. No aliases.

No prompt text changed. Content deviations forced by `normalizeAnswer` (singularizing collapses the forms): the alias "Ore" (Oregon) collided with "OR", and "Jun" (June) collided with "June" itself, so both were dropped. Judgement calls for the owner: "most common first" is subjective for planets, months, zodiac, and dwarfs (ordered by sequence or familiarity); two-letter state codes such as IN, OR, ME, OK, HI are kept as aliases because players type them.

## Tests
- Targeted (packs, route, boundary): all pass after the fix. Full `npm test`: 48 files, 1661 passed, 63 skipped, 0 failed.
- Invariants encoded: the shipped list is non-empty before `checkPack` runs; the shipped pack passes every `checkPack` rule; `getPack("classics")` returns the shipped pack; prompts match the fixed texts in order; each prompt's entry count equals its fixed set size; `POST /api/packs` returns `PROMPT_PACKS` on a right password; `classics.ts` starts with `import "server-only"` (boundary test).
- No acceptance spec added or edited.
- Pre-existing test edited: `src/app/api/packs/route.test.ts` "returns 200 with the shipped pack list...": expected `packs: []` became `packs: PROMPT_PACKS`, and the empty-list pin became `length >= 1`; the ticket's Scope names this test. `unlock.test.ts` needed no change (`toBe(PROMPT_PACKS)`).
- No pinned engine outputs.

## Doc claims
- README "Prompt packs" section re-searched for "empty" and `packs`: no statement says the list is empty; no README change. Doc/comment sentences added: none in code. Test titles only.

## Mutation checks
Run in the `mutate-053` scratch (removed). tree-record before and after on the task checkout: hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, matching (status listing empty, all committed). Provisioning: `npm ci` via run.sh. Full-suite `lint`/`build`/`test` ran in the task checkout.

| item | break | failing assertion |
|------|-------|-------------------|
| route.test.ts:35/39 (list returned) | `unlock.ts` returns `{ packs: [] }` | route.test.ts:39 |
| route.test.ts:36 | `PROMPT_PACKS = []` | route.test.ts:36 |
| packs.test.ts:173 | `PROMPT_PACKS = []` (loop alone would pass) | packs.test.ts:173 (before the loop) |
| packs.test.ts:191 | `PROMPT_PACKS = [{ ...CLASSICS_PACK }]` (a copy) | packs.test.ts:191 |
| packs.test.ts:192 | `getPack` compares `pack.id === id + "x"` | packs.test.ts:192 |
| packs.test.ts:196 | prompt text "Name a continent" changed | packs.test.ts:196 |
| packs.test.ts:201 (table, rows planet, continent, dwarfs sampled; table is one shared assertion) | remove Neptune; add Pluto; rename "Name a continent" (row fails, not skipped); drop Doc | packs.test.ts:201 on the planet, planet, continent, dwarfs row respectively |

## Clean
- codegen: none set. `npm run build`: pass. `npm run lint` (includes typecheck): zero issues. `git status` clean after commit; `npm ci` changed no tracked file.

## Invariant check
- No answer shown before reveal, one matching function, room password: untouched. Prompts stay hidden: pack content reaches a response only through `POST /api/packs` under the pack-password exception; `classics` is in `SERVER_ONLY_MODULES` and the boundary test passes; the build passes.

## Unverified assumptions added
None.

## Out-of-scope findings
None.

## Verdict
verdict: needs_review
tip: 1601907d5605f1d5363d0c99d03e8b99a50fb98c
