# SCH-080 acceptance-test report 5

Branch `sch-080-pencils-down`, start tip b6d3f72, tip after my work ff9443f (one commit, test file only).

## Tests written

New file `e2e/end-round-api.spec.ts`. The existing `e2e/end-round.spec.ts` (browser flow, host 200 and player 403) was left alone and not duplicated. All run through the real HTTP boundary or the browser.

- Six bad-body rows: non-JSON, empty body, negative, fractional, string, missing `roundIndex`. Each is 400 `invalid_request`.
- Two credential rows (missing header, another room's host token). Each returns the same status and code as `skip`.
- A repeat `end-round` at the same index returns 200 with the same reveal (ignoring `serverNow`).
- A fully answered round returns every answer and no no-answer entry.
- An answer stored before the end is in the reveal, the silent player is `null` and schooled, and a late submit is 409 `round_closed`.
- Lobby, later round, earlier round (after advance), and ended game are each 409 `stale_state`. Later and earlier also assert the room phase and index are unchanged.
- The host's answering controls read Skip prompt, Pencils down, End game, in the browser, on a one-prompt room (the last prompt).
- The Pencils down and End game confirmations stay open together, each "Never mind" closes only its own, and Escape returns focus to the Pencils down trigger.

## Run

`npx playwright install chromium` then Playwright through `run.sh`. The new spec, `end-round.spec.ts` and `confirm-action-focus.spec.ts` ran together: 22 passed, 0 failed, 0 skipped. `npm run lint` and `npm run typecheck` are clean. The dev server was started by Playwright's `webServer` and stopped by it.

## Skipped tests

None.

## Mutation checks

All breaks ran in the `mutate-sch-080` scratch. I provisioned it with `npm ci` and `npx playwright install chromium` through `run.sh`. Each break was reset with `git checkout -- <file>` and `git diff --exit-code`. The scratch was removed afterwards.

| Break (file:symbol) | Item | Failing assertion |
|---|---|---|
| `service.ts` `finalizeRound` force check: any round, not the requested index (the rejected alternative, forcing on the re-read doc) | stale table, later round | phase expected `answering`, got `revealed` |
| `service.ts` `endRound`: throw `stale_state` when the doc is already revealed | repeat test, and fully-answered test | status expected 200, got 409 |
| `service.ts` `storeReveal`: `answers: []` | answer-before-end test, fully-answered test | entries differ |
| `service.ts` `roundClosed`: code `stale_state` | late submit `round_closed` | code expected `round_closed` |
| `service.ts` `endRound` final check lets `lobby` through | stale table, lobby | status and code |
| `service.ts` final check lets `ended` through | stale table, ended | `afterEnd` status and code |
| `service.ts` final check lets earlier-index `answering` through | stale table, earlier | `earlier` status and code |
| `schemas.ts` `EndRoundRequestSchema`: drop `.min(0)` | negative row | fails |
| `schemas.ts`: drop `.int()` | fractional row | fails |
| `schemas.ts`: `z.coerce.number()` | string row | fails |
| `schemas.ts`: `.default(0)` | missing row | fails |
| `route.ts`: fall back to `{roundIndex: 0}` on a parse error | non-JSON and empty-body rows | both fail |
| `route.ts`: missing header throws `not_host` | missing-header row | code expected `unauthorized` |
| `service.ts` `endRound`: authenticate failure with a header becomes `not_host` | other-room row | code expected `unauthorized` |
| `host-controls.tsx`: reorder End game before Skip prompt and Pencils down | controls order | `toHaveText` fails |
| `host-controls.tsx`: `skipIndex` null on the last prompt | controls on last prompt | `toHaveText` fails |
| `host-controls.tsx`: remount Pencils down when End game is clicked | both confirmations open | Pencils confirm not visible |
| `host-controls.tsx`: remount Pencils down on any "Never mind" | each "Never mind" closes only its own | Pencils confirm not visible |
| `confirm-action.tsx`: drop focus return | Escape focus | `toBeFocused` fails |
| `confirm-action.tsx`: Escape handler listens for Enter | Escape closes | `toHaveCount(0)` fails |

- Deleted as unfailable: the "round state unchanged" assertions on the bad-body, credential, lobby, and ended rows, and the "reveal unchanged after the late submit" assertion. No break could fail them independently.
- Removing `closeRound` from `storeReveal` passed the test, because a revealed phase already refuses the submit. The close-before-read race is not observable at this boundary, and the unit tests own it.
- `tree-record.sh` before (task checkout): `?? e2e/end-round-api.spec.ts`, hash 982d27099e2eb2ab073d5f149c5fe1c8a4b01b06. Afterwards, the status listing was the same one file. The hash differs (626bcc3f...) only because I trimmed my own new spec between the two records, and no other file changed. After the commit the tree is clean (hash 6d9b3f28...).

## Failures

None.

## Criteria not expressible in this harness

- Swap-count assertions (a repeat performs no swap), lost-swap exhaustion, and a skip landing between forced attempts need a store stub. These belong to the unit tests, so I left them out.

## Verdict

verdict: PASS
tip: ff9443fecbf70a03bd25f86e9fe7e0a018f6b788
