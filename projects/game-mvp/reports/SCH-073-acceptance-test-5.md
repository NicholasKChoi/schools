# SCH-073 acceptance-test 5

Branch sch-073-player-name-fish-color. Tip before my work 217c0f0e6fc94b7e58bd351bc60ae8f36906d84c; I added one commit.

## Tests written

One new file, `e2e/player-name-color.spec.ts` (one serial room; host browser at 375x667, Playwright chromium through the real dev server and in-memory store). The room has players Ann, Ben, Cy, Di, Ed, Flo with Ann removed before the start, so Ben, Cy, Di, Ed, Flo hold colors 1, 2, 3, 4, 0. No color matches its list position.

1. "lobby names take each player's own color, not their list position": the name element in the "Players" list has the computed color of `--f<color+1>` for its own player. It also checks that the Remove trigger is named "Remove Ben" and opens "Confirm remove Ben".
2. "answering progress list colors each name by its own color": each name in the "Answers in" list has its own fish color.
3. "reveal names match their fish ...": the schooled run (Ben, Cy, Flo), the disqualified Ed, and the lone Di each have their own color. Di's name color equals the computed color of the fish svg on the same card. After the host removes Di, the entry's name gets `fallbackFishColor(playerId)` and still equals its fish. The setup picks a room where Di's fallback differs from her assigned color and from color 0.
4. "reveal keeps the reject and select buttons' accessible names": `Reject Cy's answer` and `Undo rejecting Ed's answer` each resolve to one button.
5. "ended summary rows color each name and keep one element per name": the summary rows color Ben, Cy, Ed, Flo, and each name is exactly one element.

Every name check asserts `toHaveCount(1)` for the exact text, so the "one element per name" criterion is covered at each site.

## Run

Command, in one `run.sh` call: `npx playwright install chromium && npx playwright test` over the new spec plus `fish-color-api`, `room-page`, `look-lobby-round`, `look-reveal`, `look-report-card`, `merge-suggestions`. Result: 34 passed, 0 failed, 0 skipped. The harness ran (dev server on port 3100, in-memory store).

`npm run lint` and `npm run typecheck` pass. Commit b8172653afddb4a5e121acca3a1e013de3a52192 holds the test file only.

## Skipped tests

None.

## Mutation checks

All breaks ran in the `mutate-sch-073` scratch (provisioned with `npm ci` and `npx playwright install chromium` through run.sh). Each break was reset with `git checkout -- <file>` and `git diff --exit-code` was clean. Scratch removed. `tree-record.sh` of the task checkout before: `?? e2e/player-name-color.spec.ts`, hash a68c8683410c76962fce2d505bbddef1a414132f. After: same listing, hash b68320f63f5f842635af9fe472101b25fefe918d. The hashes differ only because I edited my own new spec between the two records (the last edit was the room-selection loop); no tracked file changed. All breaks below ran against the final spec.

| Break | Item it failed |
|-------|----------------|
| `player-list.tsx:48` color `p.color` to `view.players.indexOf(p) % 5` (the rejected list-position alternative) | test 1, the name-color map equality (5 names differ) |
| `round-view.tsx:219` color `player.color` to `0` | test 2, map equality (4 differ) |
| `reveal-view.tsx:93` (`Names`) color to `0` | test 3, schooled map (Ben, Cy differ) |
| `reveal-view.tsx:131` (`RejectedSection`) color to `0` | test 3, rejected map (Ed) |
| `reveal-view.tsx:203` (`LoneAnswer`) color to `0` | test 3, lone map (Di) |
| `reveal-view.tsx:203` color to `players.find(...)?.color ?? 0` (no `fallbackFishColor`) | test 3, removed-Di map after removal |
| `summary-view.tsx:41` color to `0` | test 5, map equality (3 differ) |
| `reveal-view.tsx:81` label to `Reject answer` | test 4, Reject button count 0 |
| `reveal-view.tsx:138` label to `Undo` | test 4, Undo button count 0 |
| `fish-color.ts:13` `fallbackFishColor` returns `3` (equals Di's color) | test 1's beforeAll room-selection check (no usable room in 40 tries) |
| `player-list.tsx` Remove `subject={p.name}` to `"player"` | test 1, "Remove Ben" button not found (click timed out) |
| `reveal-view.tsx:199` fish color to `players.find(...)?.color ?? 0` | test 3, name color vs fish svg after Di's removal |
| `reveal-view.tsx:199` fish color to `0` | test 3, name color vs fish svg for Di present |

I deleted two assertions no break could fail on their own (a distinct-color-count check and a standalone fallback guard) and replaced the guard with the beforeAll selection above. Map equality was chosen over per-name asserts so each assertion has a single break that fails it.

## Failures

None.

## Criteria not expressible in this harness

- The `"Unknown player"` placeholder in the progress list: removing a player through the API also drops that id from the round's `playerIds`, so no API-reachable state renders the placeholder. The implementer's component test (`round-view.test.tsx`) covers it.
- Dark-theme contrast and the `Fish` svg for non-lone cards are not asserted here (out of scope).

## Verdict
verdict: PASS
tip: b8172653afddb4a5e121acca3a1e013de3a52192
