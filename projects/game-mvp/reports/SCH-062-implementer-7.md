# SCH-062 implementer 7 (rework 1)

- Ticket SCH-062, branch `sch-062-lobby-tank-water-line`, tip `ccb4528686c71e412dcd0e71c6830be75f194127` (the previous run's commit; this run added no commit, the three items needed no further code change), checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-062-lobby-tank-water-line`.
- Own-commit check not needed: I did not call `checkout.sh task`; the checkout existed and was clean at the tip.

## State of the three Required fixes

1. `src/components/room/round-view.test.tsx` (was :531, now :532 after the import line): DONE in ccb4528. It asserts `expect(fish[2].color).toBe(fishColorVar(fallbackFishColor(GHOST)))` and imports both from `@/lib/game/fish-color`. Verified failing under the named break (`playerColor(view.players, id)` replaced by `view.players.find(...)?.color ?? 0`), failing line round-view.test.tsx:532.
2. `e2e/look-lobby-round.spec.ts` (was :148): DONE in ccb4528. Four steps of `runFor(8_000)` each followed by `toHaveText("Still filling up.")` (lines 148-151). Verified: with `if (prefersReducedMotion()) return;` deleted, it fails at e2e/look-lobby-round.spec.ts:150 (first step) and the 8 s test at :138. The spec file passes 8 of 8 on the unbroken branch (`npx playwright test e2e/look-lobby-round.spec.ts --reporter=line`, 48.6 s).
3. Recorded failing breaks for every item in review 6 finding 1: DONE, table below. No assertion or row was deleted: every listed item has a break that fails on its own line. Review line numbers after round-view.test.tsx:4 are +1 in the current file (the import added a line): 151->152, 195->196, 227->228, 498->499, 522->523, 529-531->530-532, 537->538, 542->543, 544->545, 553->554, 556->557, 560-561->561-562.

One weakness found and recorded, not hidden: e2e `look-lobby-round.spec.ts:132` cannot detect `ROTATE_MS` 9_000, because the fake clock keeps flowing and the line is only waited on with Playwright's 5 s retry; it detects 20_000. The 8 s exactness is pinned by the unit test (`lobby-tank.test.tsx:120` and `:144` fail at 9_000, row below).

## Mutation checks

`mutation-items.sh` printed `at ccb4528686c71e412dcd0e71c6830be75f194127 a7eda3f5e28b6676` at the start and again at the end; no test file changed in between (the checkout is clean, `tree-record.sh` hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` before and after, empty status listing, identical).

All breaks ran in scratch `mutate-sch-062` (created by `checkout.sh scratch`, removed by `checkout.sh remove` afterward), provisioned with `npm ci` and `npx playwright install chromium` through run.sh. Each break was applied by a script that replaces one exact text (or two for a move), runs the test, and restores the file; `git status` and `git diff --exit-code` in the scratch were clean after every batch. Unit breaks ran `npx vitest run <file>`; e2e breaks ran `npx playwright test <spec> -g <test> --reporter=line`, single file.

The "Failing line" column is the assertion line the test run reported as failing.

### lobby-tank.test.tsx

| Item | Break | Failing line |
|---|---|---|
| :27 row `[1, 1, null]` | `players.length > MAX_FISH` to `players.length >= 1` (text `+-19 more`) | lobby-tank.test.tsx:35 |
| :28 row `[20, 20, null]` | same break (text `+0 more`) | lobby-tank.test.tsx:35 |
| :46, :49 aria-hidden | `aria-hidden` removed from the tank (lobby-tank.tsx) | lobby-tank.test.tsx:49 |
| :50 no names | hidden `<b>{p.name}</b>` per fish added | lobby-tank.test.tsx:50 |
| :51 no list | `<ul className="hidden" />` added | lobby-tank.test.tsx:51 |
| :58 seven distinct spots | `% SPOTS.length` to `% 6` | lobby-tank.test.tsx:58 |
| :60 9th shares 2nd's spot | slot is 0 for index above 7 | lobby-tank.test.tsx:60 |
| :72 no drift on same players | an effect marks every fish an arrival when `players` changes | lobby-tank.test.tsx:72 |
| :75 drift on the new id only | `setArrivals(arrivals)` (never recorded) | lobby-tank.test.tsx:75 |
| :87 | same break | lobby-tank.test.tsx:87 |
| :91 other fish do not move | slot from current position instead of stored slot | lobby-tank.test.tsx:91 |
| :111 line aria-hidden | `aria-hidden` removed from the rotating `<p>` | lobby-tank.test.tsx:111 |
| :149 one timer while mounted | effect returns before `setInterval` | lobby-tank.test.tsx:149 |
| :120, :144 (8 s, alternative) | `ROTATE_MS` 9_000 | lobby-tank.test.tsx:120 and :144 |

### countdown.test.tsx

| Item | Break | Failing line |
|---|---|---|
| :142 / :144 text is the number | `{seconds}s` | countdown.test.tsx:144 |
| :146 three bubbles | `[20, 46]` | countdown.test.tsx:146 |
| :147 hidden class | `hidden` removed from the bubble class | countdown.test.tsx:147 |

### lobby-view.test.tsx

| Item | Break | Failing line |
|---|---|---|
| :63 guest heading | text "Class is on." | lobby-view.test.tsx:63 |
| :64 guest status | text "Waiting." | lobby-view.test.tsx:64 |
| :78 host has no status | status `<p>` added to the host branch | lobby-view.test.tsx:78 |
| :79 host has no guest heading | "Class is in session." `<p>` added to host | lobby-view.test.tsx:79 |
| :80 host has no rotating line | `<LobbyRotatingLine />` added to host | lobby-view.test.tsx:80 |
| :95 guest order | rotating line placed before the tank | lobby-view.test.tsx:106 (inside the :95 test) |
| :109, :112 host tank after link | tank placed before `RoomLink` | lobby-view.test.tsx:112 |
| :113 tank before count | host tank moved after the count | lobby-view.test.tsx:113 |
| :114 no line for host | same break as :80 | lobby-view.test.tsx:114 |

### room-rejoin.test.tsx and round-view.test.tsx

| Item | Break | Failing line |
|---|---|---|
| room-rejoin :76 slip text | ". No take-backs." to ". No backs." | room-rejoin.test.tsx:76 |
| round-view :152 prompt line | "· No conferring." to "· Confer." | round-view.test.tsx:152 |
| :196 slip text | same ". No backs." break | round-view.test.tsx:196 |
| :195 answer once in page | answer also rendered in an `<i>` in the h2 | round-view.test.tsx:195 |
| :227 no form after answered | `round.myAnswer !== null ?` to `false ?` | round-view.test.tsx:227 |
| :228 | ". No backs." break | round-view.test.tsx:228 |
| :499 timer text | `deadline + 1000` | round-view.test.tsx:499 |
| :500 total is timerSeconds | `totalSeconds={30}` | round-view.test.tsx:500 |
| :523 lock row aria-hidden | `aria-hidden` removed | round-view.test.tsx:523 |
| :528 three fish | `slice(0, 2)` | round-view.test.tsx:528 |
| :529 unanswered outlined | `variant="outline"` removed | round-view.test.tsx:529 |
| :530 answered color | `color={0}` | round-view.test.tsx:530 |
| :531 ghost not outlined | ghost drawn as unanswered | round-view.test.tsx:531 |
| :532 ghost fallback color | `view.players.find(...)?.color ?? 0` in place of `playerColor` (rejected alternative) | round-view.test.tsx:532 |
| :538 hint with one waiting | `=== 2` | round-view.test.tsx:538 |
| :541 hint hidden with two waiting | `>= 1` | round-view.test.tsx:541 |
| :543 none waiting | `<= 1` | round-view.test.tsx:543 |
| :545 ghost does not count | waiting = players minus answered list length | round-view.test.tsx:545 |
| :551 viewer excluded | exclusion replaced by `true` | round-view.test.tsx:551 |
| :554 shown to other players | `viewer.role !== "player"` | round-view.test.tsx:554 |
| :557, :561 hint precondition | hint never rendered | round-view.test.tsx:561 |
| :562 no answer in page | answer rendered in an `sr-only` `<i>` | round-view.test.tsx:562 |

### e2e (single-file runs, `look-lobby-round.spec.ts` unless named)

| Item | Break | Failing line |
|---|---|---|
| :40 guest heading | text "Class is on." | look-lobby-round.spec.ts:40 |
| :56 / :62 one fish | `slice(1, MAX_FISH)` | :62 |
| :63 96 px | `h-28` | :63 |
| :67 20 fish | `MAX_FISH` 19 | :67 |
| :68 no overflow at 20 | `>= MAX_FISH` | :68 |
| :69 96 px at 20 | `h-28` from 20 players | :69 |
| :72 "+2 more" | `+{players.length} more` | :72 |
| :73 22 players draw 20 | `slice(0, 22)` | :73 |
| :74 96 px at 22 | `h-28` above 20 | :74 |
| :79, :87 host heading | text "Hosting" | :87 |
| :88 three fish | `slice(0, 2)` | :88 |
| :89 host no line | `<LobbyRotatingLine />` in host | :89 |
| :90 host tank 96 px | `h-28` above 2 players | :90 |
| :95, :103 bob | `bob` prop removed | :103 |
| :112 second fish | `slice(0, 1)` | :112 |
| :115 drift once | `motion-safe:animate-drift` removed | :115 |
| :117 no later drift | after 1 s, every fish gets the drift class | :117 |
| :120, :129 first line | text "Filling up." | :129 |
| :132 advances | `ROTATE_MS` 20_000 (9_000 survives, see above) | :132 |
| :134 third line | second tick returns to first | :134 |
| :138 reduced motion | `prefersReducedMotion` check deleted | :138 |
| :141, :150 four ticks | same deletion | :150 |
| :162 timer shown | `role="timer"` removed | :162 |
| :179, :182 prompt text | "· Confer." | :182 |
| :183 locked count | `{locked + 1}` | :183 |
| :188, :197 water not red | `--red` set to the water color (globals.css) | :197 |
| :201 bar below number | `flex-row` | :201 |
| :202 starts above 25 | seconds minus 10 | :202 |
| :203 calm water color | always `bg-red` | :203 |
| :204 no pulse when calm | `pulsing = true` | :204 |
| :206 reaches 1 to 5 | display `Math.max(seconds, 6)` (fails by the assertion's 30 s timeout) | :206 |
| :207 red when urgent | `urgent = seconds < 0` | :207 |
| :208 pulses 1 to 5 | `pulsing = false` | :208 |
| :214 reaches 0 | clamp `Math.max(1, ...)` (fails by the assertion's 10 s timeout) | :214 |
| :215 red at 0 | `urgent` needs `seconds > 0` | :215 |
| :216 still at 0 | `pulsing = urgent` | :216 |
| :217 time-up text | "Time's up." | :217 |
| :220, :227 three bubbles | `[20, 46]` | :227 |
| :230 animated | `motion-safe:animate-bub` removed | :230 |
| (loop at :233) hidden under reduced motion | `hidden` to `block` | :233 |
| answer-correction-api.spec.ts:150 | ". No backs." | answer-correction-api.spec.ts:150 |
| answer-correction.spec.ts:33 | ". No backs." | answer-correction.spec.ts:33 |
| long-text-wrap.spec.ts:38 | ". No backs." | long-text-wrap.spec.ts:38 |

Items already recorded in report 5 (lobby-tank :34/:35/:43/:59/:69/:120/:136/:144/:152, countdown :120/:130, round-view cap, count, timer, row rows) were not re-run, except where listed above.

## Codegen, build, lint

- No codegen configured. Build not re-run (no source change this pass).
- In the task checkout: `npm run lint`, `npm run typecheck` zero issues; `npm test` 55 files, 1798 passed, 63 skipped, 0 failed.

## Doc claims, pinned outputs, unverified assumptions

None added. No pre-existing test edited this pass; ccb4528 changed only the two assertions named in items 1 and 2.

## Invariant check

No production code changed; invariants upheld as at report 5.

## Out-of-scope findings

- `e2e/look-lobby-round.spec.ts:132` does not pin the 8 s period (survives `ROTATE_MS` 9_000) because the fake clock flows between steps; the unit test pins it. A `pauseAt` redesign would make it exact; not needed for this ticket.
- Item 3 in the spec says the arrivals ids live in a ref; the code keeps them in state (review already noted).

## Verdict

verdict: needs_review
tip: ccb4528686c71e412dcd0e71c6830be75f194127
