# SCH-046 acceptance-test 9

Branch sch-046-user-text-wraps-by-default, tip 62af4aec456a42935a56fe5ee7fb7f8be77c1389 (unchanged; I wrote no tests and made no commit).

## Tests written

None. `e2e/long-text-wrap.spec.ts` (added by the diff) already covers every criterion that is observable through the browser: the lobby, the suggestion line, the own-answer line and the reveal at 375 px, plus the computed `overflow-wrap` and `word-break` of both round paragraphs. I did not duplicate it. The room-URL criterion is covered by the existing `room-page.spec.ts`.

## Run (harness ran: Playwright chromium, `npx playwright install chromium` first, via run.sh)

Run in the task checkout: `long-text-wrap`, `room-page`, `answer-aliases`, `answer-correction`, `merge-suggestions`. 29 passed, 1 failed.

- `e2e/long-text-wrap.spec.ts` passes. Both runs of the other four specs passed except the failure below.
- `e2e/merge-suggestions.spec.ts:76` "no pair for unrelated answers, and none for an answer close to a listed form" fails with `TypeError: Cannot read properties of null (reading 'entries')` at :84, on two runs. I ran the same spec in the scratch with `src` reset to `origin/main`, and it fails there the same way. It is a pre-existing failure, unrelated to this diff, which touches only CSS and a class name. Likely cause: `playRound` submits "krillin", which submit-time correction now answers with a suggestion instead of storing, so the room never reaches `revealed`. I did not confirm that cause. This is out of scope and I treated it as not blocking.

## Mutation checks

All ran in the `mutate-SCH-046` scratch (made with `checkout.sh scratch`). I provisioned it with `npm ci` and `npx playwright install chromium`, both through run.sh. Each break was reset with `git checkout -- src` followed by `git diff --exit-code`. The scratch was removed afterwards.

Spec line numbers refer to `e2e/long-text-wrap.spec.ts`.

| Break | Assertion failed |
|---|---|
| `src/app/globals.css`: remove `overflow-wrap: anywhere` (base behavior) | :57 suggestion-state overflow (scrollWidth 527). The lobby state still passes at base. The state that fails is the suggestion line. |
| `round-view.tsx` own-answer `<p>`: `wrap-normal` | :64 own-state overflow (600). |
| `round-view.tsx` own-answer `<p>`: `wrap-break-word` (the realistic alternative, `break-word` instead of `anywhere`) | :65 own `overflowWrap` (expected anywhere, got break-word). |
| `round-view.tsx` own-answer `<p>`: `break-all` (rejected alternative) | :66 own `wordBreak` (expected normal, got break-all). |
| `round-view.tsx` suggestion `<p>`: `wrap-break-word` | :58 suggestion `overflowWrap`. |
| `round-view.tsx` suggestion `<p>`: `break-all` | :59 suggestion `wordBreak`. |
| `player-list.tsx:47` name span: `whitespace-nowrap min-w-96` | :41 lobby overflow (418). |
| `reveal-view.tsx:87` `SchooledSection` `<h3>`: `wrap-normal` | :76 reveal overflow (745). This is the check the rework asked for: `expectNoHorizontalOverflow` at helper :18, called from :76. |
| `round-view.tsx` suggestion text: `from.slice(0, 5)` | :56 suggestion visible. |
| `round-view.tsx` own text: `myAnswer.slice(0, 10)` | :63 own visible. |
| `player-list.tsx:47`: `p.name.slice(0, 5)` | :40 lobby name visible. |
| `reveal-view.tsx` `runHeading`: `.slice(0, 10)` | :73 reveal heading visible. |
| `reveal-view.tsx` `SchooledSection` name span: `entry.name.slice(0, 5)` | :75 reveal name visible. |
| `lobby-view.tsx:33`: replace "Waiting for the host to start" text | :39 waiting text visible. |

Every assertion in the spec's test body that checks the UI matches a break that failed it on its own line. The `201` and `200` status asserts and the `clientWidth` check are setup guards. `clientWidth` equals 375 on every passing run. The lobby overflow check (:41) cannot fail from the base `globals.css` change, because a 20-character name fits 375 px without wrapping. It is pinned only by a layout break (`min-w-96`).

tree-record.sh on the task checkout, before and after the checks: clean status listing both times, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times. They match.

## Failures

- `e2e/merge-suggestions.spec.ts:84`, "no pair for unrelated answers, and none for an answer close to a listed form". Expected `reveal.entries` to be non-null. Observed `reveal` null. It fails identically at `origin/main` source, so it is not caused by this ticket. Classification: pre-existing, out of scope.

## Criteria not expressible

None. `npm run lint`, `typecheck` and `npm test` are the implementer's gates and were not part of this run. I wrote no files, so I ran no lint.

## Verdict

verdict: PASS
tip: 62af4aec456a42935a56fe5ee7fb7f8be77c1389
