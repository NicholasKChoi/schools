# SCH-084 acceptance-test 9

Branch `sch-084-reveal-late-joiner-note`; reviewed tip `28401b6`, tip after my work `87dcc7fd1ead8cc076ac8b807c0aeba629a038e0`. The diff's unit tests already cover the component-level criteria, so I wrote browser tests for the boundary they cannot reach.

## Tests written (`e2e/late-joiner-note.spec.ts`)

- A player who joins during a reveal (round 0 of 2) sees "you play from the next round" and "Waiting for the host"; an in-round player sees the waiting line and no note. This pins the reveal note, its role/membership condition, and the waiting line.
- On the last round (1 prompt), a late joiner in the reveal sees "Waiting for the host" and no note. This pins the last-round criterion.
- While answering, a late joiner on round 0 of 2 sees the mid-round note, and a late joiner on the last round sees the prompt and no note. This pins the answering-note last-round criterion.

## Results

- Harness ran: `npx playwright install chromium && npx playwright test` in one `run.sh` command. My 3 tests plus `look-reveal.spec.ts` and `end-round.spec.ts` (the existing specs for the component): 14 passed, 0 failed, 0 skipped.
- Commit `87dcc7fd1ead8cc076ac8b807c0aeba629a038e0`. `npm run lint && npm run typecheck` is clean.

## Skipped tests

None.

## Mutation checks

All ran in the `mutate-sch-084` scratch (provisioned with `npm ci`, then `playwright install chromium` via run.sh). Each break was reset with `git checkout --` and `git diff --exit-code`.

| Break | Test and assertion that failed |
|---|---|
| `reveal-view.tsx` `joinedLate`: dropped `view.round.index < view.promptCount - 1` | test 2, `late-joiner-note.spec.ts:59` (note count 1, expected 0) |
| `reveal-view.tsx` `joinedLate`: off-by-one `< view.promptCount` (the alternative last-round rule) | test 2, :59 |
| `reveal-view.tsx` `joinedLate`: replaced the `playerIds.includes` check with `true` | test 1, :42 (the in-round player sees the note) |
| `reveal-view.tsx`: `{false && <p>…}` (note never shown) | test 1, :40 |
| `reveal-view.tsx`: waiting line hidden when `joinedLate` | test 1, :39 |
| `reveal-view.tsx`: waiting line hidden for any player outside `round.playerIds` | tests 1 and 2, :39 and :58 |
| `round-view.tsx`: last-round condition replaced with `true` | test 3, :78 |
| `round-view.tsx`: last-round condition replaced with `false` (note never shown) | test 3, :76 |

Every assertion in the three tests has a break that fails it. Task checkout `tree-record.sh` before and after: `?? e2e/late-joiner-note.spec.ts`, hash `6bb16c088e2fcb4ae18e76fddbf1b5472f92fa9c` both times (match).

## Criteria not expressible

None. The host and `ended` criteria are covered by the diff's unit table; I did not duplicate them.

## Verdict
verdict: PASS
tip: 87dcc7fd1ead8cc076ac8b807c0aeba629a038e0
