# SCH-041 implementer report 9 (Re-spec 3 pass)

- Ticket: SCH-041 (submit-time correction), Re-spec 3
- Branch: `sch-041-submit-time-correction`, base `origin/main` 1ad9933
- Tip: `2b32345661ec5a404273d4230c30c9e0d3b6ec86`. It is two local commits: `3d96a28` (left unchanged, as Re-spec 3 says) and the new `2b32345`. Nothing is pushed.
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-041-submit-time-correction`
- `checkout.sh task` reused the checkout at 3d96a28. The checkout had no `origin/sch-041-submit-time-correction` ref, so the own-commit check was skipped (common.md Skips). The tip was the same after the call.
- Status: **needs_review**

## What this pass changed (commit 2b32345)

- `e2e/answer-aliases.spec.ts`, describe "alias matching in a played round":
  - `playRound` now sends each typed text through a local `send` helper, which still expects 200.
  - When the body is a `{ suggestion }`, the helper records `offered[player] = suggestion` and sends the suggested name once.
  - It now returns `{ entriesOut, offered }`.
  - Test 1 asserts `offered` equals `{ Ben: "New York" }` and test 2 asserts `{ Ann: "New York" }`. Test 3 asserts `{}`.
  - Every reveal assertion is unchanged: grouping, schooled values, and the `revealed` phase check.
  - The import adds `SubmitAnswerResult`.
- `src/lib/game/types.ts`: only the `RoomView` doc comment changed. It now reads: "Body of every state, advance, review, remove, skip, and end success, and of an answer success that stored the answer." No fields changed.

## Spec-gate 8 focus note

This was already handled in 3d96a28:
- `AnswerForm` calls `inputRef.current?.focus()` when a suggestion arrives (`round-view.tsx:114`).
- The test `round-view.test.tsx` "shows the typed text and the entry in a live region, keeps the text and focus, and enables Submit" moves focus to an outside button before the result resolves. It then asserts that `document.activeElement` is the input. This is the same situation as a click that leaves focus on the button.
- Break M32 in report 6 (focus not restored) fails that assertion.

## Files touched in this pass

- `e2e/answer-aliases.spec.ts`: `playRound` resends the suggested name, and the tests check who was offered a name.
- `src/lib/game/types.ts`: `RoomView` doc comment narrowed.

Report 6 lists the files from 3d96a28, and they are unchanged.

## Tests run

- `npm test`: 38 files, 1349 passed, 58 skipped (the skips already existed), 0 failed.
- Acceptance spec `e2e/answer-aliases.spec.ts` (edited):
  - Setup: `PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-1000/ms-playwright timeout 300 npx playwright install chromium`
  - Run: `PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-1000/ms-playwright timeout 400 npx playwright test e2e/answer-aliases.spec.ts --reporter=list`
  - Result: **20 passed**. That includes the 3 "alias matching in a played round" tests, the 10 "create room API" tests and the 7 "create form" tests, against the in-memory store using the config's own webServer.
- Acceptance spec `e2e/answer-correction.spec.ts` (unchanged), run again on the new tip: `PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-1000/ms-playwright timeout 300 npx playwright test e2e/answer-correction.spec.ts --reporter=list` gave **2 passed**.
- Invariants the edited spec encodes:
  - An exact alias is offered the entry's name, not the alias or its normalized form.
  - A listed name is never offered a correction, even when an earlier entry also lists it as an alias.
  - Storing the offered name keeps the alias grouping and schooled results at the reveal.

## Pre-existing tests edited

- `e2e/answer-aliases.spec.ts:playRound` gained the resend step and returns `offered`.
  - Allowed by the Scope rule (respec 3): "its submit step follows the suggestion by sending the suggested entry name once".
- `e2e/answer-aliases.spec.ts:"an alias groups with its entry name and both players are schooled"` gained `expect(offered).toEqual({ Ben: "New York" })`. Its other assertions are unchanged.
  - Allowed by the same rule: "those two tests also assert the `nyc` sender was offered `New York`".
- `e2e/answer-aliases.spec.ts:"an alias does not group with an unrelated unlisted answer"` gained `expect(offered).toEqual({ Ann: "New York" })`. Its other assertions are unchanged. Same rule.
- `e2e/answer-aliases.spec.ts:"a form listed under two entries groups under the earlier entry"` gained `expect(offered).toEqual({})`. Its other assertions are unchanged.
  - Allowed by the same rule: "asserts no player was offered one".

No pre-existing assertion changed its expected value.

## Doc claims

- `types.ts:RoomView`: "Body of every state, advance, review, remove, skip, and end success, and of an answer success that stored the answer."
  - The answer part holds because `service.ts:submitAnswer` returns a `RoomView` only after `store.submitAnswer` and `finalizeRound`. The suggestion path returns `{ suggestion }` before both.
  - The other routes are as before; this pass did not touch them.

## Pinned outputs

None.

## Bug regression

Not a Bug ticket.

## Mutation checks

- All breaks ran in the `mutate-SCH-041` scratch, created with `checkout.sh scratch ... mutate-SCH-041 sch-041-submit-time-correction sch-041-submit-time-correction` at 2b32345.
- The task tree was clean, so nothing was copied in.
- Provisioning in the scratch:
  - `npm ci --cache /tmp/claude-1000/npm-cache`
  - `PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-1000/ms-playwright npx playwright install chromium`
- Each break was run with `npx playwright test e2e/answer-aliases.spec.ts -g "played round"`. After each one, `git checkout -- <file> && git diff --exit-code` reported "reset ok".
- `tree-record.sh` on the task checkout gave the same result before the scratch was created and after it was removed: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. The two records match.
- The scratch was removed (`removed .../worktrees/mutate-SCH-041`).

| Break | Item run against | Failed assertion |
|---|---|---|
| B1 `e2e/answer-aliases.spec.ts` `playRound`: the resend line `await send(p.headers, body.suggestion)` deleted (the record the criterion asks for: `playRound` without the resend step) | tests 1 and 2; the resend step | `expect(view.phase).toBe("revealed")`: Received `"answering"`, in both tests. Test 3 passed. |
| B2 `suggest.ts:29`, rule 2 dropped (an exact alias stored as typed, the base behavior) | test 1 `offered` toEqual `{ Ben: "New York" }`, test 2 `offered` toEqual `{ Ann: "New York" }` | both received `{}` (spec lines 125 and 140). The reveal assertions passed, because stored `nyc` still groups through `buildAnswerIndex`. |
| B3 `suggest.ts:29`, returns the normalized name (`aliasHit.name`) instead of the entry `text` | same two `offered` assertions | received `"newyork"` for each. The resend stored it through rule 1, so the phase reached `revealed`. |
| B4 `suggest.ts:27-29`, rule 2 checked before rule 1 (the rejected order) | test 3 `offered` toEqual `{}` | received `{ Ben: "A" }` (spec line 150). The grouping assertions passed. |

Every assertion added in this pass was failed by a break. The resend step was failed by B1. The `send` helper's `expect(res.status()).toBe(200)` is the existing assertion, unchanged, now reached through the helper.

Breaks for 3d96a28 are recorded in report 6. That code is unchanged.

## Codegen, build, lint

- codegen: not set.
- `npm run lint`: 0 issues.
- `npm run typecheck`: passed.
- `npm run build`: passed.
- No acceptance spec was left unrun.
- Runtime: node v24 on the default PATH. The repo declares no version.

## Invariant check

- Prompts stay hidden until played: upheld. The spec reads only the sender's own single `suggestion`.
- One server-side matching function: upheld. The spec does not normalize anything.
- No answer shown before the reveal: upheld. Nothing changed in the UI.
- Room password gates the room: upheld. Every resend uses the player's own bearer credentials.

## Unverified assumptions added

None.

## Out-of-scope findings

- Sandbox: `~/.npm` and `~/.cache/ms-playwright` are read-only. `npm ci` needs `--cache /tmp/claude-1000/npm-cache`, and Playwright needs `PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-1000/ms-playwright`; chromium v1255 is already downloaded there. acceptance-test will hit the same thing.

## Cleanup

- The scratch was removed.
- Nothing is listening on ports 3100 or 3000. Playwright's webServer stopped itself.
