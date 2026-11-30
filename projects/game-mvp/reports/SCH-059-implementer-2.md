# SCH-059 implementer report

- Ticket: SCH-059, branch `sch-059-fish-components`, tip `0f01295161fb173a6676955bf4292fca1a76459f` (four commits on `origin/main` a331609).
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-059-fish-components`

## Files touched
- `src/components/fish/fish.tsx` (new): `Fish` and `FishSchool`, no `"use client"`.
- `src/components/fish/fish.test.tsx` (new): unit tests for both.
- `src/app/page.tsx`: bobbing `Fish color={0}` after "Schools" inside the `h1`, tagline `<p className="text-lg text-teal-soft">`.
- `src/app/page.test.tsx`: one new test (tagline, subhead, h1 name "Schools", aria-hidden svg). Existing tests untouched.
- `e2e/look-home.spec.ts`: two new tests inside "home page look" (fish on one line in both themes; fish bobs under no-preference, still under reduce via `expectStillUnderReducedMotion`).

## Tests run
- `npx vitest run src/components/fish src/app/page.test.tsx`: 30 passed. Full `npm test`: 54 files, 1771 passed, 63 skipped.
- Acceptance spec `e2e/look-home.spec.ts`, command `npx playwright test e2e/look-home.spec.ts` (after `npx playwright install chromium`, via run.sh): 12 passed, at the final tip.
- Invariants encoded: svg aria-hidden, viewBox, no `<use>`; color from `fishColorVar` / `var(--ink-soft)`; solid vs outline drawing; sizes and default md; `motion-safe:` only, flipped bob uses `animate-bobflip` with no mirror class; className/style merge; FishSchool cap, total in `×N`, color order, overlap, empty list, wrapper aria-hidden/flex-wrap/max-w-full; home h1 name stays "Schools".

## Pre-existing tests edited
None.

## Doc claims
Code comment added in `fish.tsx` (`Fish`): "The bob keyframes carry their own mirror, so a mirror class beside them would flip twice." True per `src/app/globals.css` `@keyframes bobflip` (`transform: scaleX(-1) ...`) and the `motion` expression in `fish.tsx`. No other doc or comment text.

## Pinned outputs
None.

## Bug regression
Not a Bug ticket.

## Mutation checks
Source: `mutation-items.sh` line `at ad54aa27e7fae64458735378ecc24823806f8952 ace8e17aca1841ea`. At the final tip it prints `at 0f01295161fb173a6676955bf4292fca1a76459f a5dde589c05be639`; the only test changes since were deleting two assertions (one e2e, one in page.test.tsx) (`expect(await fishAnimations()).toBe(0)`), found unbreakable, because `expectStillUnderReducedMotion` (e2e/look-home.spec.ts:176) already checks every animation on the page. The other items kept their text and lines.

Ran in scratch `mutate-SCH-059` (provisioned with `npm ci` and `npx playwright install chromium` through run.sh; removed after). `tree-record.sh` on the task checkout before (status empty, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`) and after (status empty, same hash) match. The task checkout was committed and clean throughout. Failing line = assertion that failed, in `fish.test.tsx` unless noted.

| Item (test file:line) | Break (production file) | Failed at |
|---|---|---|
| 17 aria-hidden | fish.tsx: drop `aria-hidden` on svg | 17 (page.test.tsx:37 too) |
| 18 viewBox | viewBox `0 0 28 15` | 18 |
| 19 no `<use>` | add `<use href>` | 19 |
| 20 paths exist | remove solid paths | 20 |
| 24-26,30 color rows | `"muted"` mapped to color 0; every fish color 0 | 30 (muted row; f4 row for same-color) |
| 37 solid default eye | default variant outline; eye fill currentColor | 37 |
| 38 solid fills | solid body `fill="none"`; paths removed | 38 |
| 42 solid has no stroke | stroke added to solid path | 42 |
| 49 outline no circle | variants swapped; circle added to outline | 49 |
| 50 outline 3 paths | drop X eye path | 50 |
| 51 outline stroked | drop `stroke` on body | 51 |
| 52 outline unfilled | body `fill="currentColor"` | 52 |
| 53 X eye | X path d shortened | 53 |
| 57-60,64-65 sizes | sm height 10, md height 15, lg height 21, default `sm`, width dropped | 65 per size row, 64 for default and width drop |
| 69/78 no flip, no bob | mirror class always added | 78 |
| 70/77 flip only | `flip` ignored | 77 |
| 71/77 bob only | plain `animate-bob` (no `motion-safe:`, the rejected alternative); `bob` ignored | 77 |
| 72/77 flip and bob | bob class plus mirror class (the double mirror, rejected alternative); unprefixed `animate-bobflip` | 77 |
| 79 no plain bob | add plain `animate-bob` beside the prefixed one | 79 |
| 80 no plain bobflip | add plain `animate-bobflip` | 80 |
| 87 className kept | className dropped | 87 |
| 88 own classes kept | className replaces own classes; `inline-block` dropped | 88 |
| 89 style delay | `...style` dropped | 89 |
| 90 color kept | style replaces color | 90 |
| 91 size kept | width dropped; size dropped when className set | 91 |
| 99-103 rows (cap and text) | cap `max+1` (off by one); text shows overflow `count - max`; text at `>=`; max ignored | 107 (count rows) or 108 (text rows) |
| 115 color order | colors lost (all `colors[0]`); reversed | 115 |
| 116 overlap | no overlap; first fish also overlapped | 116 |
| 122 empty draws none | empty list draws a default fish | 122 |
| 123 empty no text | `×0` shown for empty | 123 |
| 130 wrapper hidden | wrapper `aria-hidden` removed | 130 |
| 131 wraps | `flex-wrap` removed | 131 |
| 132 never wider | `max-w-full` removed | 132 |
| page.test.tsx:36 name | text "fish" put in h1 | 36 |
| page.test.tsx:37 fish hidden | svg `aria-hidden` removed | 37 |
| page.test.tsx:38 tagline (was 39) | tagline "Get school." | 39 at the mutation time, now line 38 |
| page.test.tsx:39 subhead (was 40) | subhead text shortened | 40 at the mutation time, now line 39 |
| e2e:157 one line | `className="ml-[400px]"` pushes the fish to a second line | 157 |
| e2e:158 top | fish `relative -top-8` | 158 |
| e2e:159 bottom | fish `relative top-8` | 159 |
| e2e:160 right | fish `relative left-80` | 160 |
| e2e:174 animates | `bob` prop dropped from the home fish | 174 |
| e2e:176 still under reduce (helper call) | plain `animate-bob` plus the globals.css `animation: none !important` rule removed | 176 |

The page.test.tsx assertion on `getByRole("heading", { level: 1, name: "Schools" })` could not be failed apart from line 36, so it was deleted (tip 0f01295). Dropping the `bob` animation outside `motion-safe:` is caught by the unit test (fish.test.tsx:77), not by e2e, because the unlayered reduced-motion rule in `globals.css` stops a plain `animate-bob` as well.

## Codegen, build, lint
- codegen: none set. `npm run build` pass. `npm run lint && npm run typecheck`: zero issues.
- `git status` clean; `git diff --stat origin/main` shows only the five files above.

## Invariant check
No answer, prompt, or matching result is read or rendered. The fish and tagline are static decoration. All four listed invariants upheld.

## Unverified assumptions added
None beyond the ticket's. `motion-safe:animate-bob` on the inline svg runs in Chromium (e2e/look-home.spec.ts:174 passes).

## Out-of-scope findings
None.

## Verdict
verdict: needs_review
tip: 0f01295161fb173a6676955bf4292fca1a76459f
