# SCH-057 acceptance-test 13

Branch `sch-057-chalkboard-tokens`, tip `cab09b6fb36194b3abcdea5baee6c99a9574b6a2`. Checkout:
`/home/choin/git/schools/.claude/code-factory/worktrees/sch-057-chalkboard-tokens` (reused, clean).

## Tests written

None. The diff already adds `e2e/look-home.spec.ts`, and I read it in full. It covers every
browser-observable criterion through the real page:

- Color properties resolve in light, and only the dark subset changes under dark (criterion 1).
- `color-scheme: dark` in both schemes, and the board backgrounds differ and are neither white nor `#0a0a0a` (2).
- The h1 font family holds Cabin Sketch and Chalkboard SE, and the body's holds Atkinson Hyperlegible (3).
- Each keyframe is defined, and `wob` is not (4).
- The reduced-motion backstop beats a plain selector, and the same element animates under no-preference (5).
- `expectStillUnderReducedMotion` passes on the page and rejects an unstoppable animation (6).
- `expectFitsBothThemes` rejects a dark-only overflow and leaves the page on light (7).
- Both helpers run on the home page and on the join form at 375 px (8).
- `overflow-wrap: anywhere` on the body (11).

Criteria 9 and 10 (`bubble-loader.test.tsx` and `src/palette-guard.test.ts`) are unit tests, not
acceptance tests, so I added nothing for them. I changed no file and made no commit.

## Run

- `npx playwright install chromium` through `run.sh` succeeded.
- `npm run test:e2e` through `run.sh` ran in the task checkout, with the harness booting its own dev server:
  **101 passed (20.1 s), 0 failed.** That covers `look-home.spec.ts` (9 tests), `long-text-wrap.spec.ts`, and all other existing specs.
- No process I started is left running.

## Mutation checks

None run. I added no test, row, claimed case, or assertion, so there is no unit to check. I did not create
the `mutate-<id>` scratch and ran no `tree-record.sh`. The task checkout stayed clean, with `git status` empty at the tip.
The implementer's mutation record and review-12 cover the existing spec.

## Failures

None.

## Criteria not expressible in this harness

None.
- Criteria 9 and 10 are covered by the unit suite, which review-12 verified.
- The build, lint, and unit results are review-12's. I did not rerun them.

## Verdict

verdict: PASS
tip: cab09b6fb36194b3abcdea5baee6c99a9574b6a2
