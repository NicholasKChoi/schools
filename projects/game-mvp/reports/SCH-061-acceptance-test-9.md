# SCH-061 acceptance-test report 9

Branch sch-061-reveal-schools, tip before 792ffc9, tip after 264ee09381cdc88f2e451ded2f8be5f8ffd07a45.

## Tests

The diff already adds `e2e/look-reveal.spec.ts` (the criteria it names). I wrote no new spec file. I ran it plus `e2e/long-text-wrap.spec.ts` and `e2e/merge-suggestions.spec.ts` (the touched component's existing specs) and edited `look-reveal.spec.ts` where the mutation checks found items that cannot fail.

- Edit: the belly-up test dropped its "lone fish is not a half turn" row. The lone fish carries the `bob` keyframes, which replace its computed `transform`, so no break can fail the row. The unit test pins the lone fish's `flip` rendering. The test now asserts the school's fish (more than 1 asserted first) are not half turns.
- Edit: the "Swam alone. Safe." entry left the caption-visible loop. `openAs` already waits on that text in `beforeEach`, so a break fails in setup, not in the assertion.
- Edit (added assertion): in the 375 px fit test, no card has `scrollWidth > clientWidth`. Without it, an unwrapped heading inside a school passed, because the list's `overflow-x-clip` hides the overflow from the page-width check and the stamp-box check.
- Tried and deleted: a test that loads the page with `reduce` emulated and expects no running animation. `globals.css` has a `prefers-reduced-motion` backstop (`animation: none !important`) that masks an unprefixed `animate-*` class. No break can fail it at the rendered level, and the unit test's class-prefix check covers that criterion.

## Run

Harness ran: `npx playwright install chromium` then `npx playwright test e2e/look-reveal.spec.ts e2e/long-text-wrap.spec.ts e2e/merge-suggestions.spec.ts`, via run.sh in the task checkout. Result after my edits: 16 passed, 0 failed, 0 skipped. `npm run lint` and `npm run typecheck` are clean. Committed `264ee09` (test file only).

Skipped tests: none.

## Mutation checks

All breaks ran in the `mutate-sch-061` scratch, which was provisioned with `npm ci` and `npx playwright install chromium` through run.sh. Each break was reset with `git checkout -- <files>` and a diff check before the next. `tree-record.sh` on the task checkout before the scratch gave hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` with an empty status listing. After `checkout.sh remove` of the scratch and my commit, it gave the same hash with an empty listing. The two match, and the committed spec change is not in the record because the record is taken on a clean tree.

| Break (file:line) | Item run against | Failing assertion |
|---|---|---|
| `reveal-view.tsx:183` remove `rotate(180deg)` on the no-answer fish | belly-up test, no-answer fish is a half turn | `look-reveal.spec.ts:177` expected true, got false |
| `fish.tsx:70` school fish get `rotate(180deg)` | belly-up test, school fish are upright | `look-reveal.spec.ts:180` expected false, got true |
| `reveal-view.tsx:61` drop `motion-safe:animate-stamp` | stamp `animationName` is `stamp` | `look-reveal.spec.ts:157` expected "stamp", got "none" |
| `reveal-view.tsx:233` key `${playerId}-${Math.random()}`; stated choice: a per-render key instead of `run[0].playerId` | poll replays nothing | `look-reveal.spec.ts:166` expected 0, got 5 |
| `fish.tsx:32` unprefixed `animate-bob` and `globals.css:117` backstop removed (both needed) | `expectStillUnderReducedMotion` | `look-reveal.spec.ts:172` expected 0, got 1 |
| `reveal-view.tsx:234` add `opacity-0` to the card | reduced-motion cards visible with opacity 1 | `look-reveal.spec.ts:175` expected "1", got "0" |
| `reveal-view.tsx:198` lone fish `className="invisible"` | reduced-motion fish visible | `look-reveal.spec.ts:177` toBeVisible, hidden |
| stamp moved out of the top row to an absolute corner (`reveal-view.tsx:157`) | stamp box inside card box | `look-reveal.spec.ts:115` expected >= 80, got 46.1 |
| `reveal-view.tsx:70` drop `sr-only` | Schooled! box at most 1 px | `look-reveal.spec.ts:127` expected <= 1, got 317 |
| `reveal-view.tsx:107` `bg-red` to `bg-teal` | rejected bar equals `--red` | `look-reveal.spec.ts:149` bar differs from red |
| `reveal-view.tsx:239` overlay span covering the card | Reject not covered | `look-reveal.spec.ts:199` `top` false |
| `review-controls.tsx:163` `disabled` always true | Reject enabled at once | `look-reveal.spec.ts:199` `disabled` true |
| `review-controls.tsx:164` onClick sends nothing | Reject request sent | `look-reveal.spec.ts:201` request wait times out at 30 s |
| `reveal-view.tsx:159` `whitespace-nowrap` on the school heading (added assertion) | cards do not overflow | `look-reveal.spec.ts:115` overflowing card listed |
| `reveal-view.tsx:186` caption "Floating" without the period | Floating. caption visible | `look-reveal.spec.ts:101` not visible |
| `reveal-view.tsx:123` caption "Disqualified." | Disqualified caption visible | `look-reveal.spec.ts:100` not visible |
| `reveal-view.tsx:187` remove no-answer `HiddenSchooled` | Schooled! count is 3 | `look-reveal.spec.ts:128` expected 3, got 2 |
| `reveal-view.tsx:230` first stamp word "SEE ME" | one stamp reads SCHOOLED | `look-reveal.spec.ts:99` expected 1, got 0 |
| `reveal-view.tsx:61` stamp `invisible` | stamp visible | `look-reveal.spec.ts:134` hidden |

Unfailable items found and removed or rewritten: the lone-fish row of the belly-up test and the "Swam alone. Safe." caption entry (above), and the reduced-motion load test (deleted). The unprefixed `animate-swimin` break passed unseen by the e2e tests, because of the global backstop. The unit test (`reveal-view.test.tsx` unprefixed class check) is the check for that criterion, and I did not re-break it here.

The player and host rows of each shared test run the same code, so each break above was run against the shared test once, and it failed the player row first (the file is serial).

## Criteria not expressible in this harness

- Unprefixed `animate-*` class under `reduce`: masked by the global CSS backstop, so only the unit test can pin it.
- Lone fish upright under `bob`: the animation owns the computed `transform`, so only the unit test (the `flip` rendering) can pin it.

## Verdict

verdict: PASS
tip: 264ee09381cdc88f2e451ded2f8be5f8ffd07a45
