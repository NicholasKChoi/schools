# SCH-080 implementer report

- Ticket: SCH-080 (Host ends an answering round early with "Pencils down"), risk high
- Branch: `sch-080-pencils-down` (base `origin/main` at 2937be5)
- Tip: `b6d3f72a758fbe0cad644b226411b8b4a4d12fd0` (one commit, not pushed)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-080-pencils-down`
- First pass: the checkout did not exist before `checkout.sh task`, so the own-commit check was skipped (common.md Checkouts, Skips).

## Files touched

- `src/lib/game/schemas.ts`: `EndRoundRequestSchema` (`roundIndex` int >= 0) and `EndRoundRequest`.
- `src/lib/game/service.ts`: `finalizeRound` takes `{ force?: { roundIndex } }`. Force bypasses the due check only while the re-read doc is `answering` at that index. New exported `endRound`.
- `src/app/api/rooms/[roomId]/end-round/route.ts`: new `POST`, a copy of the skip route using `EndRoundRequestSchema` and `endRound`.
- `src/lib/client/api.ts`: `endRound(roomId, session, req)` on `roomPath(roomId, "end-round")`.
- `src/components/room/host-controls.tsx`: "Pencils down" `ConfirmAction` (confirm "Yes, pencils down", cancel "Never mind", `disabled={busy}`) between Skip prompt and End game, using `skipIndex`.
- `src/lib/game/service.test.ts`: new `endRound` describe and helpers (`endRoundAs`, `writes`, `storeAll`, `passGrace`, `expectNotDue`).
- `src/components/room/host-controls.test.tsx`: new button rows, a pending row, and the new "HostControls pencils down" describe.
- `src/components/room/round-view.test.tsx`: the host button list.
- `src/app/api/rooms/api.test.ts`: end-round route rows.
- `src/lib/client/api.test.ts`: `calls` row.
- `src/lib/game/schemas.test.ts`: `EndRoundRequestSchema` table.
- `e2e/end-round.spec.ts`: new acceptance spec (in-page case and API case).

Business logic: about 60 lines (service about 45, schema 4, route 21 copied, client 7, component 10). `SERVER_ONLY_MODULES` is unchanged (no new module).

## Tests run

- `npm test` (full unit suite, final tip): 66 files, 2077 passed, 63 skipped. The skips are the Redis store suites that need `REDIS_TEST_URL`, which REPO.md Tooling gaps names. No failures.
- `endRound` service tests (19, including table rows) encode these invariants:
  - A forced reveal goes through the same `storeReveal` + `markRevealed` swap (`closeRound` before the answers are read).
  - Force is bound to the requested index.
  - A non-host caller writes nothing.
  - A repeat on the revealed round makes no swap.
  - The phase or index mismatches lobby, ended, later and earlier give `stale_state` with no write and no close.
  - After `SWAP_ATTEMPTS` lost swaps the round is closed and still `answering`, and a retry reveals it.
  - A state read never reveals a round that is not due.
- Components (`host-controls.test.tsx`, 46 tests): button order and visibility per phase, the confirm flow, Escape and Never mind focus return, all buttons disabled while in flight, `stale_state` refreshes, other errors show in the alert line, and two confirmations can be open at once with scoped "Never mind".
- Route (`api.test.ts`), client (`api.test.ts`) and schema (`schemas.test.ts`) rows all pass.
- No pre-existing service test was edited. Criterion "existing callers of finalizeRound are unchanged" holds: the full suite passes with no service assertion changed.

### Acceptance spec

- File: `e2e/end-round.spec.ts` (added).
- Command (one `run.sh` call): `bash run.sh <checkout> "npx playwright install chromium && timeout 400 npx playwright test e2e/end-round.spec.ts --reporter=line"`
- Result: 2 passed (8.6 s) at the final tip.
- Provisioning note: the sandbox blocks the Playwright CDN, and `commands.shellSetup` points `PLAYWRIGHT_BROWSERS_PATH` at `$TMPDIR/ms-playwright`. I copied the already-installed `chromium-1255`, `chromium_headless_shell-1255` and `ffmpeg-1013` from the read-only `~/.cache/ms-playwright` into `$TMPDIR/ms-playwright`. `npx playwright install chromium` then found them present and the setup step succeeded.

## Pre-existing tests edited

- `src/components/room/host-controls.test.tsx:"buttons in %s"`, rows "answering" and "answering, the last prompt": the list is now `["Skip prompt", "Pencils down", "End game"]`. Allowed by the ticket's rule that tests pinning the host's answering button list take the new list.
- `src/components/room/host-controls.test.tsx:"%s pending disables every control and a second click sends nothing"`:
  - Added a "Pencils down" row.
  - Each row now carries its mock and its confirm label instead of a name ternary.
  - The sent-count assertion sums four mocks (`endRoundMock` added).
  - The `vi.mock` factory adds `endRound`.
  - Allowed by the ticket's New tests ("mirror the End game confirm cases") and the criterion that Skip prompt, Pencils down and End game are all disabled while in flight.
- `src/components/room/round-view.test.tsx:"has no answer form, shows progress and countdown, then Time's up at 0"`: the host button list takes "Pencils down". Allowed by the same ticket rule, which names this test.
- `src/app/api/rooms/api.test.ts`:
  - `Route` union and `roomHandlers` gain `end-round`.
  - Rows added: four bad-body rows, room-id rows (`bodies` and the route list), and a `validBodies` failure-path row.
  - The describe "the skip and end endpoints" is renamed "the skip, end, and end-round endpoints", with a 200 row and the error rows over `["skip","end","end-round"]`. The body is now picked through a `bodies` map instead of the skip/end ternary.
  - Allowed by the ticket Scope, which names these rows.
- `src/lib/client/api.test.ts`: `calls` table row "endRound (host)". Allowed by the ticket Scope.

## Doc claims

- `service.ts:FinalizeOptions.force`: "Reveals this round whether or not it is due, while the doc is still `answering` it. Bound to the requested index, not the re-read doc's, so after a skip lands between attempts the next round is not revealed."
  - True because of `service.ts:finalizeRound`'s `ready` expression: `current.phase === "answering" && current.round?.index === force.roundIndex`.
  - Proven by service.test "forces only the requested round".
- `service.ts:finalizeRound` (changed first sentence): "Moves a due `answering` round, or with `force` the named one, to `revealed`."
  - True because of the same `ready` expression, followed by `storeReveal` and the `markRevealed` swap.
- `service.ts:endRound`: "Reveals the answering round now, as its timer would: players with no stored answer get the no-answer entry. A repeat on the already revealed round returns the view without a write; after lost swaps the round stays closed and `answering`, and a retry or the timer reveals it."
  - "As its timer would": the reveal runs through the same `finalizeRound` (`storeReveal` then the `markRevealed` swap).
  - "No-answer entry": `match.ts:computeReveal` line 84 gives each player with no stored answer `answer: null, group: null`.
  - "Repeat without a write": the forced `ready` is false on a revealed doc.
  - "After lost swaps": `storeReveal` closes the round, `finalizeRound` returns the still-`answering` doc, and `endRound` throws `stale_state`.
- Test-only comments: `service.test.ts:writes`, `service.test.ts:storeAll`, `host-controls.test.tsx:pairOf`. Each describes what its helper body does.

## Pinned outputs

None. The ticket pins no engine-returned value.

## Mutation checks

- Built from the `mutation-items.sh` run at the final tip: `at b6d3f72a758fbe0cad644b226411b8b4a4d12fd0 9243a2f68a2cf989`.
- Earlier runs (hashes `b3c1ea29602b63b0`, then `447782001d4484f5`) were superseded by test edits made during the checks:
  - service.test: the repeat test captures its result; the read test was renamed and lost its in-loop assertion.
  - host-controls.test: the 438/439 assertions were combined; the 405/406 assertions were reordered.
  - e2e: line 40 became the confirm-focus check at 41.
- Every item whose line or text changed was re-run after the change. Every line below is from the final file.

Where the breaks ran:
- All breaks ran in the scratch checkout `mutate-SCH-080` (`checkout.sh scratch ... mutate-SCH-080 sch-080-pencils-down sch-080-pencils-down`).
- Provisioning: `npm ci` (through `run.sh`). Acceptance breaks ran `npx playwright install chromium && timeout 400 npx playwright test e2e/end-round.spec.ts -g <test>` as one `run.sh` command. There is no codegen command.
- The test edits above were copied into the scratch and committed there with explicit paths before their re-runs.
- Each break was reset with `git checkout -- <file>` and then `git diff --exit-code`.

`tree-record.sh` on the task checkout:
- Before: no status lines, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- After the scratch was removed: no status lines, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- They match. The intentional test edits made during the checks were committed to the tip (amend) before the "after" record. No break was ever made in the task checkout.

Abbreviations used in the table: S = `src/lib/game/service.ts`, ST = `src/lib/game/service.test.ts`, HC = `src/components/room/host-controls.tsx`, HT = `src/components/room/host-controls.test.tsx`, CA = `src/components/room/confirm-action.tsx`, E = `e2e/end-round.spec.ts`, AT = `src/app/api/rooms/api.test.ts`, CT = `src/lib/client/api.test.ts`, SC = `src/lib/game/schemas.ts`, SCT = `src/lib/game/schemas.test.ts`.

| item | break (file:line, change) | rejected alternative | failing assertion |
|---|---|---|---|
| E:22 test | S:618 drop `force` (non-forced finalize), S:620 drop stale check | endRound without force | E:76 |
| E:22 claim "reveals the round on the host phone" | S:316 drop players with no stored answer from the reveal | - | E:44 |
| E:22 claim "schools the silent player" | `src/components/room/reveal-view.tsx`:188 drop `<HiddenSchooled />` in NoAnswerSection | - | E:45 |
| E:22 claim "reaches the silent phone" | `src/lib/game/limits.ts`:18 `POLL_INTERVAL_MS` 2000 to 600000 | - | E:50 |
| E:32 | `src/app/api/rooms/[roomId]/answer/route.ts`:17 status 200 to 202 | - | E:32 |
| E:36 | `src/components/room/round-view.tsx`:63 prompt `<h2>` to `<p>` | - | E:36 |
| E:37 | S:374 getRoomView forces a reveal for player viewers | - | E:37 |
| E:41 | HC:121-128 Pencils down as a plain button that sends at once | no confirm step | E:41 |
| E:44 | S:316 drop players with no stored answer from the reveal | - | E:44 |
| E:45 | reveal-view.tsx:188 drop `<HiddenSchooled />` in NoAnswerSection | - | E:45 |
| E:46 | S:312 reveal built from `{}` answers | - | E:46 |
| E:47 | reveal-view.tsx:204 drop `<span>{entry.answer}</span>` in LoneAnswer | - | E:47 |
| E:48 | HC:52 `skipIndex = view.round?.index ?? null` (shown in revealed too) | - | E:48 |
| E:50 | limits.ts:18 poll 600000 ms | - | E:50 |
| E:56 | S:310 drop `closeRound` and S:388 drop the submit phase check | - | E:56 |
| E:57 | S:392 submit phase check throws `stale_state` (409) | - | E:57 |
| E:63 test | S:612-614 drop the host check | - | E:70 |
| E:63 claim "host reveals the round" | S:618 drop force and S:620 drop stale check | endRound without force | E:76 |
| E:63 claim "by a player is 403 not_host" | S:613 code `not_host` to `player_removed` | - | E:71 |
| E:70 | S:612-614 drop the host check | - | E:70 |
| E:71 | S:613 code to `player_removed` | - | E:71 |
| E:74 | S:620 always `throw staleState()` | - | E:74 |
| E:76 | S:618 drop force and S:620 drop stale check | endRound without force | E:76 |
| E:77 | `src/lib/game/match.ts`:104 `schooled: group !== null && ...` | - | E:77 |
| HT:314 | HC:126 onConfirm sends `endRound` twice | - | HT:314 |
| HT:372 test | HC:121-128 plain button that sends at once | no confirm step | HT:376 |
| HT:372 claim "nothing is sent until Yes, pencils down" | same plain-button break | no confirm step | HT:376 |
| HT:372 claim "which has focus" | CA:65 drop `autoFocus` | - | HT:379 |
| HT:372 claim "beside Never mind" | HC:124 `cancelLabel="Cancel"` | - | HT:378 |
| HT:376 | HC:121-128 plain button that sends at once | - | HT:376 |
| HT:377 | CA:62 also render the trigger while open | - | HT:377 |
| HT:378 | HC:124 `cancelLabel="Cancel"` | - | HT:378 |
| HT:379 | CA:65 drop `autoFocus` | - | HT:379 |
| HT:382 test | HC:126 `roundIndex: skipIndex + 1` | - | HT:388 |
| HT:382 claim "sends endRound once" | HC:126 sends twice | - | HT:388 |
| HT:382 claim "with the round's index" | HC:126 `skipIndex + 1` | - | HT:388 |
| HT:382 claim "applies the returned view" | HC:126 call `endRound` outside `send` | - | HT:391 |
| HT:388 | HC:126 `skipIndex + 1` | - | HT:388 |
| HT:391 | HC:126 call `endRound` outside `send` | - | HT:391 |
| HT:400 (rows Escape, Never mind) | HC:121-128 plain button | no confirm step | HT:400 |
| HT:404 (both rows) | CA:34 cancel does not `setOpen(false)` | - | HT:404 |
| HT:405 (both rows) | CA:34 cancel also calls `onConfirm()` | - | HT:405 |
| HT:406 (both rows) | CA:31 drop `triggerRef.current?.focus()` | - | HT:406 |
| HT:419 (row stale_state) | HC:126 call `endRound` outside `send` | - | HT:419 |
| HT:420 (row store_unavailable) | HC:126 call `endRound` outside `send` | - | HT:420 |
| HT:421 (both rows) | HC:93 failure path also calls `applyView(view)` | - | HT:421 |
| HT:424 test | CA:45 one open confirmation at a time (module-level closer) | a single shared open state | HT:428 |
| HT:424 claim "stays open while End game's confirmation opens" | CA:45 one open confirmation at a time | a single shared open state | HT:428 |
| HT:424 claim "each Never mind closes only its own" | CA:34 cancel closes every open confirmation | close all on cancel | HT:433 |
| HT:428 | CA:45 one open confirmation at a time | a single shared open state | HT:428 |
| HT:432 | CA:34 cancel does not close | - | HT:432 |
| HT:433 | CA:34 cancel closes every open confirmation | close all on cancel | HT:433 |
| HT:437 | HC:121-128 move Pencils down after End game | - | HT:437 |
| HT:438 | CA:34 cancel also calls `onConfirm()` | - | HT:438 |
| HT:121 rows "answering", "answering, the last prompt" (extra) | HC:121-128 remove Pencils down | - | HT:121 |
| HT:311 row "Pencils down" (extra) | HC:125 `disabled={false}` | - | HT:311 |
| `src/components/room/round-view.test.tsx`:151 | HC:121-128 move Pencils down after End game | - | `src/components/room/round-view.test.tsx`:151 |
| SCT:250 row "round 0" | SC:90 `.min(1)` | - | SCT:250 |
| SCT:250 row "round 4" | SC:90 `.max(0)` | - | SCT:250 |
| SCT:250 row "no round index" | SC:90 `.optional()` | - | SCT:250 |
| SCT:250 row "a negative round index" | SC:90 drop `.min(0)` | - | SCT:250 |
| SCT:250 row "a fractional round index" | SC:90 drop `.int()` | - | SCT:250 |
| SCT:250 row "a string round index" | SC:90 `z.coerce.number()` | - | SCT:250 |
| ST:3072 | S:355 force compares the re-read doc's own index | force on the re-read index | ST:3072 |
| ST:3073 | `src/lib/game/rules.ts`:109 skipRound starts the round with no players | - | ST:3073 |
| ST:3074 | rules.ts:109 skipRound starts the round 10 000 s in the past | - | ST:3074 |
| ST:3078 test | S:618 drop force and S:620 drop stale check | endRound without force | ST:3087 |
| ST:3078 claim "reveals a round that is not due" | same break | endRound without force | ST:3087 |
| ST:3078 claim "schooling the silent player" | match.ts:104 no-answer not schooled | - | ST:3090 |
| ST:3078 claim "who drinks one once drinks lock" | `src/lib/game/review.ts`:197 skip no-answer entries in `roundDrinks` | - | ST:3096 |
| ST:3087 | S:618 drop force and S:620 drop stale check | endRound without force | ST:3087 |
| ST:3088 | S:623 `return buildView(deps, room)` (pre-call doc) | - | ST:3088 |
| ST:3090 | match.ts:104 no-answer not schooled | - | ST:3090 |
| ST:3096 | review.ts:197 skip no-answer entries | - | ST:3096 |
| ST:3097 | rules.ts:305 view drinks always 0 | - | ST:3097 |
| ST:3100 test | S:374 getRoomView forces the reveal of its round | reads force like the host call | ST:3108 |
| ST:3100 claim "leaves a not-due round answering, with no write" | same break | reads force | ST:3108 |
| ST:3100 claim "on every state read" | same break (host, Ann, Bob and Cy reads) | reads force | ST:3108 |
| ST:3108 | S:374 getRoomView forces | - | ST:3108 |
| ST:3127 rows "at its index" (2) | S:355 drop the `current.phase === "answering"` part of the force check | - | ST:3127 |
| ST:3127 rows "at a later index" (2) | S:616 `settled = room.doc` (no non-forced finalize first) | skip the normal path | ST:3127 |
| ST:3127 rows "at a later index" (2), claim "gives stale_state" | S:620 drop the stale check | - | ST:3127 |
| ST:3140 row "a player" | S:612-614 host check moved after the first finalize | check role after finalizing | ST:3140 |
| ST:3140 row "a wrong host token" | S:611 finalize the loaded doc before `authenticate` | finalize before auth | ST:3140 |
| ST:3140 claim "gives %s" (row a player) | S:612-614 drop the host check | - | ST:88 (expectGameError helper) |
| ST:3152 row "after a first endRound" | S:618 drop force and S:620 drop stale check | - | ST:3152 |
| ST:3152 rows "after everyone answered", "after the timer closed it" | S:374 getRoomView skips `finalizeRound` | - | ST:3152 |
| ST:3159 (3 rows) | S:355 drop the phase part of the force check | - | ST:3159 |
| ST:3160 (3 rows) | S:620 throw `stale_state` when the settled doc is already revealed | stale_state on a repeat (design Defaults) | ST:3160 |
| ST:3202 rows lobby, ended, later, earlier | S:616 `closeRound(req.roundIndex)` before any check | close first, as skip does | ST:3202 |
| ST:3202 rows later, earlier | S:355 force compares the re-read doc's index | force on the re-read index | ST:3202 |
| ST:3202 claim "gives stale_state" (4 rows) | S:621 `throw roundClosed()` | round_closed instead of stale_state | ST:89 (expectGameError helper) |
| ST:3205 test | S:310 drop `closeRound` in `storeReveal` | - | ST:3213 |
| ST:3205 claim "closes the round" | S:310 drop `closeRound` | - | ST:3213 |
| ST:3205 claim "a later submit for it is round_closed" | S:310 drop `closeRound` and S:388 drop the submit phase check | - | ST:88 (expectGameError helper, from ST:3211) |
| ST:3205 claim "changes no answer" | `src/lib/store/memory.ts`:118 store the answer before the closed check | - | ST:3214 |
| ST:3213 | S:310 drop `closeRound` | - | ST:3213 |
| ST:3214 | memory.ts:118 store before the closed check | - | ST:3214 |
| ST:3217 test | S:310 drop the close, re-add it after the `Promise.all` read (answers read before the close) | read answers before closing | ST:3233 |
| ST:3217 claim "an answer stored just before the round closes" | S:310 drop `closeRound` (the hook never runs) | - | ST:3232 |
| ST:3232 | S:310 drop `closeRound` | - | ST:3232 |
| ST:3233 | S:310/317 close after reading the answers | read before close | ST:3233 |
| ST:3236 test | S:351 `attempt <= SWAP_ATTEMPTS` | - | ST:3255 |
| ST:3236 claim "gives stale_state" | S:351 `attempt <= SWAP_ATTEMPTS` | - | ST:3255 |
| ST:3236 claim "with the round closed" | S:310 drop `closeRound` | - | ST:3256 |
| ST:3236 claim "and answering" | S:351 `attempt <= SWAP_ATTEMPTS` (4th swap reveals) | - | ST:3255 |
| ST:3236 claim "a retry reveals it" | S:617 throw `stale_state` when a reveal is already stored for an answering round | treat a stored reveal as done | ST:3257 |
| ST:3255 | S:351 `attempt <= SWAP_ATTEMPTS` | - | ST:3255 |
| ST:3256 | S:310 drop `closeRound` | - | ST:3256 |
| ST:3257 | S:617 stored reveal blocks the retry | - | ST:3257 |
| ST:3260 test | S:355 force compares the re-read doc's own index | force on the re-read doc's index (criterion's named mutation) | ST:3072 (expectNotDue, from ST:3269) |
| ST:3260 claim "forces only the requested round" | same break | force on the re-read index | ST:3072 |
| ST:3260 claim "a skip landing between attempts" | S:618 drop force (no forced swap, so the hook never runs) | - | ST:3267 |
| ST:3260 claim "leaves the next round answering" | rules.ts:104 skip to `index + 2` (the room ends) | - | ST:3268 |
| ST:3260 claim "with no reveal" | S:352 forced finalize stores the reveal of any answering doc before its check | store before deciding | ST:3270 |
| ST:3267 | S:618 drop force | - | ST:3267 |
| ST:3268 | rules.ts:104 `index + 2` | - | ST:3268 |
| ST:3270 | S:352 eager forced `storeReveal` | - | ST:3270 |
| AT bad-body rows end-round x4 (extra) | route:14 `req = { roundIndex: 0 }` (no body parse) | - | AT:257 (expectError) |
| AT room-id rows end-round x2 (extra) | S:611 `not_host` for non-host auth before the room lookup | role before room | AT:358 |
| AT "end-round returns 503" (extra) | route:19 `errorResponse(new Error(String(err)))` | - | AT:439 |
| AT "end-round validates the body before touching the store" (extra) | route:14 call `getGameDeps()` before `parseBody` | - | AT:451 |
| AT "end-round returns 500 internal" (extra) | route:19 return the raw message | - | AT:467 |
| AT "end-round reveals the round" (extra) | S:618 drop force and S:620 drop stale check | - | AT:593 |
| AT end-round "a player's token" (extra) | S:612-614 drop the host check | - | AT:627 |
| AT end-round "a wrong host token" (extra) | S:110 drop the host token check | - | AT:627 |
| AT end-round "no header" (extra) | S:108 null auth treated as host | - | AT:627 |
| AT end-round "a removed player's token" (extra) | S:119-121 drop the removed check | - | AT:627 |
| AT end-round "a room that has moved on" (extra) | S:620 drop the stale check | - | AT:627 |
| CT "endRound (host)" request shape (extra) | `src/lib/client/api.ts`:161 path `end` | - | CT:233 |
| CT "endRound (host)" resolves the 2xx body (extra) | api.ts:161 drop the data | - | CT:256 |

Notes on the table:
- ST:88 and ST:89 are `expectGameError`'s `toBeInstanceOf` and `code` lines.
- AT:257, AT:358 and AT:627 are the per-row `expectError` call lines; the failure is inside `expectError` (AT:93).
- E:22 and E:63 claim rows name the assertion that checks the claim; the break column names the break that failed it.

## Codegen, build, lint

- codegen: not set.
- `npm run build`: passes; `/api/rooms/[roomId]/end-round` is listed as a dynamic route.
- `npm run lint && npm run typecheck`: zero issues (rerun at the final tip).
- No stage skipped; no acceptance spec left unrun.

## Invariant check

- No answer shown before the reveal: upheld. The control sits in `src/components/**`. The reveal it triggers is the normal `revealed` view. While `answering`, the view payload is unchanged (`answeringInput`).
- One server-side matching function: upheld. The reveal is built by `computeReveal` inside `storeReveal`. No client compares answers.
- Room password gates the room: upheld. The route parses the Bearer header and `endRound` calls `authenticate` first. The api.test end-round rows cover a missing header, a wrong token, a removed player and an unknown room.
- Prompts stay hidden until played: upheld. The response is the existing `RoomView` from `buildView`.

## Unverified assumptions

None added. The tests use the in-memory store (`createMemoryRoomStore`), which the ticket's listed assumptions already cover (`closeRound` gives `round_closed`; `putReveal` keeps the first reveal).

## Defects fixed in code this ticket adds or changes

None found.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: b6d3f72a758fbe0cad644b226411b8b4a4d12fd0
