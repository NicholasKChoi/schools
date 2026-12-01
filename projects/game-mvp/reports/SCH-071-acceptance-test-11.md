# SCH-071 acceptance-test report 11

Branch sch-071-fish-mirror-reduced-motion, tip bbb76b20d8b31bfa93879c7726f538b66f403d73 (no commit by me).

## Tests written

None. The diff already adds the acceptance spec `e2e/look-lobby-round.spec.ts:120` ("the lobby tank's flipped fish stays mirrored with and without motion, and an inline transform survives the bob"). I judged it against the ticket and found nothing left to cover:

- No motion preference: exactly one of the four lobby fish has a negative computed `scale` x while `bob` runs, so the flipped spot is mirrored and the three unflipped bobbing fish are not (criterion 3).
- Inline `transform: rotate(10deg)` is set on the bobbing flipped fish's own element, and the computed `transform` still holds that rotation while the animation progresses (criterion 4).
- `expectStillUnderReducedMotion` runs, then exactly one fish still has a negative `scale` x (criterion 2).
- The unit criteria (1, 5) belong to the implementer's `fish.test.tsx` and `reveal-view.test.tsx`.
- The keyframe-list criterion (6) is covered by `look-home.spec.ts:100`.

## Run

Setup and tests ran in one `run.sh` command: `npx playwright install chromium && npx playwright test e2e/look-lobby-round.spec.ts e2e/look-home.spec.ts`.

Result: 21 passed, 0 failed. The harness ran: the webServer booted with the in-memory store.

Skipped tests: none.

## Mutation checks

I added no tests, rows, or assertions, so no mutation checks were required or run. No scratch checkout was created. No files were written in the task checkout, so no `tree-record.sh` output exists to compare.

## Failures

None.

## Criteria not expressible in this harness

None.

## Verdict
verdict: PASS
tip: bbb76b20d8b31bfa93879c7726f538b66f403d73
