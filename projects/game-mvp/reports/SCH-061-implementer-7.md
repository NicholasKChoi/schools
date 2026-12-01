# SCH-061 implementer report 7 (rework 1)

Ticket SCH-061, branch `sch-061-reveal-schools`, tip `792ffc9f42bb267b2131a61bd2ccd06453235473`, checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-061-reveal-schools`.

The branch had no `origin/<branch>` ref, so the own-commit check was skipped (checkout.sh task reused the checkout, tip unchanged at `3cae3b5`). One new commit was added on top. Per owner decision Q59, `font-pencil` at `reveal-view.tsx:31` is kept; no production file changed.

## Files touched
- `src/components/room/reveal-view.test.tsx`
  - The lone-answer test now asserts the name span for Mia and Bob (`span.font-medium` text) and the caption on both cards.
  - The stamps test puts school 3 first, then 1, then 2, so "SCHOOLED goes to the first in render order, not the lowest group" is pinned literally.
- `tickets/SCH-061-reveal-schools.md`: the three Rework 1 boxes ticked.

## Tests
- `npx vitest run src/components/room/reveal-view.test.tsx`: 60 passed.
- `npm test`: 54 files, 1783 passed, 63 skipped.
- No e2e spec was edited. `look-reveal.spec.ts` was run in the scratch under the breaks below. Unbroken baseline in the scratch: 9 passed.

Pre-existing tests edited: none this pass (both edits are in tests this branch added).

## Doc claims
None added or changed.

## Mutation checks
Quoted line: `at 792ffc9f42bb267b2131a61bd2ccd06453235473 496675a4c8ba3995`. Run again at the final tip, the hash is the same, so no test file changed after the table was built.

Breaks ran in the `mutate-061` scratch.
- `tree-record.sh` on the task checkout before and after: empty status listing, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times. They match.
- Provisioning: `npm ci --no-audit --no-fund` through `run.sh`, and `npx playwright install chromium` (needed network hosts `cdn.playwright.dev` and `storage.googleapis.com`).
- After each break the file was restored and `git diff --exit-code` was clean.
- The scratch was removed.

Notes on how to read the table:
- Where one break fails several items, each is listed with the line it failed on. A test with several assertions stops at the first that fails, so a later assertion needs its own break.
- A break named "only X" is a conditional break (for example "only Bob") that leaves the other assertion in the same test passing.
- e2e specs run serially. A break that fails an earlier test hides the later ones, so some breaks ran one test alone with `-g`.

### Unit `reveal-view.test.tsx`
| Item (test:line) | Break (`reveal-view.tsx` unless noted) | Failing line |
|---|---|---|
| :93 cards 4; also :167, :208-adjacent, :232, :342 | `sameRun` returns true | :93 (:167, :232, :342 in their tests) |
| :96 one section | school `<section>` becomes `<div>` | :96 |
| :97 heading | `runHeading` returns `answer`, not `heading` | :97 |
| :98 names order | `Names` maps the reversed run | :98 |
| :99 fish colors in order | every school fish takes the first member's color | :99 (and :151) |
| :100 stamp text | stamp "−1" dropped | :100 |
| :104 lone/other have no section | `<section />` added to a lone card | :104 |
| :105 heading "No answer" | text changed to "Nothing" | :105 |
| :106 none names | `Names run={[]}` on the no-answer card | :106 (and :295) |
| :113 middle dot | separator " , " | :113 |
| :120 Mia's name span | name span removed | :120 |
| :121 Bob's name span | name span class changed only for Bob | :121 |
| :122 Mia caption | lone caption removed | :122 |
| :123 Bob caption | caption text changed only for Bob | :123 |
| :124 Pizza once | answer rendered twice | :124 |
| :125 PIZZA once | answer duplicated only for Bob | :125 |
| :126 Mia color | lone fish `color={0}` | :126 (and :150) |
| :127 Bob color | color 0 only for Bob | :127 |
| :128 flip + bob class | `flip` removed from the lone fish | :128 |
| :130 lone stamp | stamp added to the lone card | :130 (:209 too) |
| :131 lone Schooled! | `HiddenSchooled` added to the lone card | :131 |
| :132 lone `h3` | `h3` added to the lone card | :132 |
| :145 fallback precondition | `fallbackFishColor` returns 0 (`fish-color.ts`) | :145 |
| :150 fallback lone | lone fish `color={0}` | :150 |
| :151 fallback school | all school fish take the first member's color | :151 |
| :167 six cards | `sameRun` true | :167 |
| :168 stamp text by place | rejected alternatives: `index === 0`; word chosen by `group === 1`; the school with the lowest group number gets SCHOOLED | :168 each |
| :182 two stamps | stamp rendered only on the first school | :182 |
| :183 `aria-hidden` | attribute removed | :183 |
| :184 Schooled! per school | `HiddenSchooled` removed from the school | :184 |
| :195 8 fish, both rows | `FishSchool max={7}` (and `slice(0,8)` on 9) | :195 (8- and 9-member rows) |
| :196 no `×` at 8, one at 9 | 9 members: `colors.slice(0, 8)`; 8 members: a `×` added at `length >= 8` | :196 (9 row, then 8 row) |
| :197 `×9` | `×8` shown instead (not an item line; kept as the "count text" check) | :197 |
| :198 names uncapped | `Names` capped with `slice(0, 8)` | :198 |
| :208 not merged by text | `sameRun` compares lowercase answers (the rejected alternative as a working implementation) | :208 |
| :209 lone stamps | stamp added to the lone card | :209 |
| :219 no phrase | `entry.phrase` rendered in the rejected, the no-answer, and the lone card (three separate breaks) | :219 each |
| :232 neighbouring none merge | `sameRun` returns false for two no-answer entries | :232 |
| :233 none names | `Names` capped to the first entry | :233 |
| :234 / :247 one fish | a second fish added to the no-answer card | :234 and :247 |
| :242 heading | "Nothing" | :242 |
| :243 caption | "Floating." removed | :243 |
| :245 no stamp | stamp added to the no-answer card | :245 |
| :248 muted | `color={0}` | :248 |
| :249 outline | `variant` removed | :249 |
| :250 belly-up | `rotate(180deg)` removed | :250 |
| :251 lone not rotated | `rotate(180deg)` added to the lone fish | :251 |
| :287 heading list | "Rejects" | :287 |
| :289 rejected names | name `<b>` instead of `<span>` | :289 |
| :292 caption once | caption removed; caption twice | :292 (host and player rows) |
| :293 rejected no stamp | stamp added | :293 |
| :294 Undo host only | Undo hidden for the host; a plain "Undo" button for a player | :294 (host row; player row) |
| :295 Eve's name | `Names run={[]}` on the no-answer card | :295 |
| :303 rejected colors | `color={0}` | :303 |
| :305 bars | bar removed | :305 |
| :306 bar tilt | `rotate(0deg)` | :306 |
| :321 rejected alone | `sameRun` ignores `rejected` | :321 (two rows) and :320 (one row) |
| :325 no Rejected card | the text "Rejected" added to the lone card | :328 (the test's assertion line) |
| :342 | `sameRun` true | :342 |
| :343 | key `playerId + Math.random()` | :343 |
| :355 | `Names` capped to the first entry | :355 |
| :356 | key `playerId + Math.random()` | :356 |
| :366 | key `index` | :366 |
| :376 | `animate-swimin` removed from the card | :376 |
| :377 | unprefixed `animate-swimin`; unprefixed stamp; unprefixed `animate-bobflip` on the lone fish | :377 each |
| :380 | `CARD_STAGGER_MS` 100; stagger offset by card kind | :380 each |
| :381 | `STAMP_LAG_MS` 0 | :381 |

Test-level items (:88, :110, :116, :143, :162, :178, :203, :214, :227, :237, :335, :346, :359, :369) fail through the assertion rows above; their rows are the ones named there.

### e2e `look-reveal.spec.ts` (all run as `npx playwright test e2e/look-reveal.spec.ts --reporter=list --workers=1` after `npx playwright install chromium`)
| Item | Break | Failing line |
|---|---|---|
| :28 | lone caption text "Swam alone." | :28 |
| :68 | answer route returns 202 | :68 |
| :73 | `finalizeRound` never due (`service.ts`) | :73 |
| :80 | review route returns 202 | :80 |
| :98 | an extra empty `<li />` | :98 |
| :99 | stamp added to the lone card | :99 |
| :100 | rejected caption removed | :100 |
| :101 | no-answer caption removed | :101 |
| :114 | stamp `translate: -400px 0` | :114 |
| :115 | stamp `translate: 0 -150px` | :115 |
| :116 | stamp `translate: 400px 0` | :116 |
| :117 | stamp `translate: 0 1500px` (150 px stayed inside a tall card) | :117 |
| :124 | `HiddenSchooled` removed from the no-answer card | :124 |
| :127 | "Schooled!" not `sr-only` | :127 |
| :128 | `sr-only` with an inline height of 20 px | :128 |
| :130 | stamp `invisible` | :130 |
| :132 | "Floating." caption `invisible`, test run alone with `-g` (in the serial run the earlier test fails first) | :132 |
| :148 | `--red` renamed in `globals.css` | :148 |
| :149 | rejected bar `bg-teal` | :149 |
| :157 | `motion-safe:animate-stamp` removed | :157 |
| :166 | key `playerId + Math.random()`, then a poll | :166 |
| :170 | rejected card `invisible`, test run alone with `-g` (a fully invisible lone card fails :28 first) | :170 |
| :171 | card `opacity-50` | :171 |
| :177 | no-answer rotation removed | :177 |
| :180 | lone fish `rotate(180deg)` with no animation (the bobflip keyframes override an inline transform, so the first attempt, with the animation kept, passed and was replaced) | :180 |
| :201 | an `after:` overlay over the card; a `disabled` on the Reject button (`review-controls.tsx`) | :201 each |
| :205 | the Reject button sends `unreject` | :205 |

Test-level e2e items (:97, :120, :153, :176, :187) fail through the rows above.

No test, row, or assertion needed deleting.

## Codegen, build, lint
- No codegen configured.
- `npm run lint`, `npm run typecheck`: zero issues.
- `npm run build`: passed.
- Not run: the whole `commands.acceptance` suite (acceptance-test's).

## Invariant check
Unchanged from report 5: no production code changed this pass; no answer, prompt, or sameness test added to any payload.

## Unverified assumptions added
None.

## Out-of-scope findings
Carried from review 6 (unchanged): `Fish` mirrors a `flip` fish only through the `bobflip` animation, so under reduced motion the lone fish is unmirrored (`src/components/fish/fish.tsx:31`). Confirmed here: an inline `transform` on a `bob` fish is overridden by the keyframes, so a `style.transform` cannot turn it.

## Verdict
verdict: needs_review
tip: 792ffc9f42bb267b2131a61bd2ccd06453235473
