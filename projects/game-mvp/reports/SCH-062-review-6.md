# SCH-062 review 6

- Branch `sch-062-lobby-tank-water-line`, tip `ff4f2da4e9e0528a3ab14790b9de1710cb0dbdfd`, base `origin/main` (not stacked). Full review (first review of this ticket).
- Scratch: `worktrees/review-sch-062-lobby-tank-water-line`, provisioned with `npm ci`.

## Blocking findings

1. `src/components/room/*.test.tsx`, `e2e/*.spec.ts` (whole range) - test - The mutation record has no row for most of the checked items. `mutation-items.sh <task checkout> origin/main` prints `at ff4f2da4e9e0528a3ab14790b9de1710cb0dbdfd 2697f6dbf09cf668`, which matches the hash in implementer report 5, so the rows were checked one by one. That report has 18 rows and says the other ~110 items "were not individually broken". These items have no row:
   - `e2e/answer-correction-api.spec.ts:150`, `e2e/answer-correction.spec.ts:33`, `e2e/long-text-wrap.spec.ts:38`.
   - Every item in `e2e/look-lobby-round.spec.ts`: lines 40, 56, 62, 63, 67, 68, 69, 72, 73, 74, 79, 87-90, 95, 102, 103, 112, 115, 117, 120, 129, 132, 134, 138, 141, 149, 160, 177, 180, 181, 186, 195, 199-206, 212-215, 218, 225, 228.
   - `src/components/room/countdown.test.tsx`: lines 142, 144, 146. The row cited as `countdown.test.tsx:147` names a line that is not an item.
   - `src/components/room/lobby-tank.test.tsx`: rows 27 and 28. No break is recorded failing the `[1, 1, null]` or `[20, 20, null]` row. Also lines 46, 49, 50, 51, 58, 60, 72, 75, 87, 91, 111, 149.
   - `src/components/room/lobby-view.test.tsx`: lines 63, 64, 78, 79, 80, 95, 109, 112, 113, 114.
   - `src/components/room/room-rejoin.test.tsx:76`.
   - `src/components/room/round-view.test.tsx`: lines 151, 195, 227, 498, 522, 529, 530, 531, 537, 542, 544, 553, 556, 560, 561.

   Why it matters: without a recorded break, nothing shows these assertions can fail. Finding 3 is one that cannot. Direction: break the production code for each listed item in a `mutate-sch-062` scratch, and record each item's own failing `file:line` in the next implementer report's Mutation checks, with the new `mutation-items.sh` hash. For e2e items, use a single-file Playwright run per the common.md exception. Delete any assertion or row that no break can fail.

2. `e2e/look-lobby-round.spec.ts:148` - test - "under reduced motion the line is still on its first line after more than 3 intervals" cannot fail if the code ignores reduced motion. `page.clock.runFor(25_000)` fires exactly three 8 s ticks (8, 16 and 24 s). With 3 lines, index 3 % 3 = 0, so a line that ignores the preference is also back on "Still filling up." at 25 s. The test passes either way. Direction: replace `await page.clock.runFor(25_000);` with four steps. In each step, run `await page.clock.runFor(8_000);` and then `await expect(line).toHaveText("Still filling up.");`. A single `runFor(33_000)` also works.
   - Production break it must fail on: delete `if (prefersReducedMotion()) return;` at `src/components/room/lobby-tank.tsx:78`.
   - Precondition: the clock is installed before the page loads (it already is), and the line starts on index 0.
   - Values: with the code as written, the line reads "Still filling up." after each step. Under the break, it reads "Everyone is here that is coming." after the first 8 s step, and still after 33 s, since four ticks give index 4 % 3 = 1.

3. `src/components/room/round-view.test.tsx:531` - test - The test is named "draws one fish per round player, solid in their color when answered". For the round player missing from `view.players` (`GHOST`), it asserts only `toMatch(/^var\(--f[1-5]\)$/)`. Any fish color passes that regex. The criterion and Scope 4 require the fallback color (`playerColor` falls back to `fallbackFishColor`). `fallbackFishColor("gggggggggggg")` is 2, so the fish should be `var(--f3)`. A realistic wrong implementation, `view.players.find((p) => p.playerId === id)?.color ?? 0`, draws `var(--f1)` and the test still passes. Direction: replace line 531 with `expect(fish[2].color).toBe(fishColorVar(fallbackFishColor(GHOST)));`, and import `fallbackFishColor` and `fishColorVar` from `@/lib/game/fish-color`. Production break it must fail on: at `src/components/room/round-view.tsx:190`, replace `playerColor(view.players, id)` with `view.players.find((p) => p.playerId === id)?.color ?? 0`. Before: `var(--f3)`. After the break: `var(--f1)`.

## Acceptance criteria

1. LobbyTank cap, `+N more`, colors, aria-hidden, no names: pass. See `lobby-tank.tsx` `MAX_FISH` and the overflow span, and test rows 26-43. Rows 27 and 28 have no mutation row (finding 1).
2. Seven spots, cycling: pass (`SPOTS`, `slot % SPOTS.length`, test :54-61).
3. Drift only on new ids, none on re-render, nodes kept: pass (test :65-79). The ids are kept in state with a setState during render, not in a ref as Scope 1 says. The behavior matches the criterion (see the notes).
4. A removed fish leaves at once and no other fish changes: pass (test :81-92). Each fish keeps the slot it first took.
5. Rotating line 8 s, cycles, reduced motion, unmount, aria-hidden: pass (unit test :109-153). Its 20 s reduced-motion check does catch the break, because 20 s lands on index 2.
6. LobbyView guest and host order and strings: pass (`lobby-view.tsx`, test :95-115, existing assertions kept).
7. Countdown fill fraction, clamp, empty for 0 or missing: pass (`fillFraction`, test :106-121).
8. Urgency boundaries, pulse 1-5 s and not at 0, onExpire, timer text: pass (`URGENT_SECONDS`, `pulsing`, test :123-140, existing rows changed only by `totalSeconds`).
9. RoundView passes `timerSeconds`: pass (`round-view.tsx` `totalSeconds={view.timerSeconds}`, test :494-500, 120 s total with 60 s left gives 0.5).
10. Copy and lock-in count: pass (kicker, "Time's up. Pencils down.", slip with `<strong>` answer, count over `round.playerIds` only, test :509-513, pills, list name "Answers in").
11. Lock row: code pass. Test fail (finding 3): the fallback-color case cannot fail.
12. "Just one more" hint: pass (`oneOtherPlayerLeft`, tests :534-554 cover host with one left, player who is the one left, two left, none left).
13. No answer text outside the own slip: pass (existing progress test `page.not.toContain(myAnswer)` for non-answerers, plus test :556-562).
14. Spec fit, height, cap, reduced-motion stillness: pass by reading (spec :56-93, :177-184). Not run by review.
15. Spec bob running, drift on API join, rotating line under clock: fail. The "more than 3 intervals" check cannot fail (finding 2). The bob and drift parts pass by reading (:95-118).
16. Spec water bar color, pulse, no sideways scroll during the pulse: pass by reading (:186-216).
17. (respec 1) Bubbles hidden under reduced motion and displayed and animating without it: pass by reading (:218-232). The code uses `hidden motion-safe:block` with no `matchMedia` in `Countdown`.
18. long-text-wrap and answer-correction specs: pass by reading. The own-answer `<strong>` inherits `overflow-wrap: anywhere` from `body` (`globals.css`) and `word-break` is not set.
19. lint, typecheck, test, build, test:e2e: lint and typecheck pass (run by review). `vitest run src/components/room` passes, 280/280. Build and the four touched specs passed per implementer report 5. The full `test:e2e` run is unverified: it is acceptance-test's to run.
20. No INVARIANTS.md regressions: pass (below).

## Invariants touched

- No answer shown before the reveal (`src/components/**`): holds. The count line, lock row, pills, tank and hint render only ids, colors and counts. The slip renders `round.myAnswer` only for the viewer who answered.
- One server-side matching function: holds. No client comparison of answers was added; `answeredPlayerIds` is a set of ids.
- Room password gates the room: holds. No route, action or `src/lib` change.
- Prompts stay hidden until played: holds. No payload change. The kicker shows only the index and count.

## Spec checklist

- Key surfaces and Contracts: `LobbyTank({ players })` and `Countdown` with the required `totalSeconds` match design M5 Contracts and Modules. The rotating line export is `LobbyRotatingLine`, a name the ticket left to the implementer. No seam is closed: `LobbyTank` and `RoomLink` stay separate.
- Scope: nothing from the Out of scope lists is implemented. `host-controls.tsx` and `player-list.tsx` are untouched. No open question is answered with an invented constant: `ROTATE_MS`, `MAX_FISH`, `SPOTS` and `URGENT_SECONDS` all come from the ticket, design or mockup.
- Naming: fine. Game rules: as above.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so no bot ran.

## UI inspection

It did not complete. I started the task checkout's dev server with `serve.sh start ... 3462` and ran `inspect/inspect.cjs` with the repo's Playwright. Each load of `/r/<roomId>` went into a reload loop: the server logged `✓ Compiled in Nms` after each GET, the page kept navigating, and the heading never settled within 30 s. That happened on all three attempts; the first two also used a 40-character name that the join API rejected. No screenshots or checks were produced. The server is stopped, port 3462 is free, and the task checkout's `git status` is clean.

I judged the UI from the code:
- `+N more` sits at `right-2 top-1`. At 375 px it ends clear of spot 3 (70%) and spot 5 (78%, top 46%).
- The tank is `h-24`, about 96 px including the border, matching the mockup `.tank`.
- The pills are `whitespace-nowrap` next to a name span that breaks under the inherited `overflow-wrap: anywhere`.
- The slip's answer element inherits `anywhere`.
- The pulsing number is `w-fit`, scales 1.12 from the center, and stays inside the section padding.
- The rotating line's `min-h-6` (24 px) is below the inherited 1.5 line height at 19 px (28.5 px). It reserves no more than one line, and each `LINES` entry fits one line at 375 px. This matches the mockup `.rot`.

No visible defect was found from the code.

## Non-blocking notes

- `lobby-tank.tsx:29-35` keeps the seen ids and arrivals in state, updated during render, where Scope 1 says "in a ref". The criteria pin the behavior, and it holds: no drift at the first render or on a re-render, drift only for a new id, DOM nodes kept.
- Scope 1 says spots go by index, and criterion 4 says no fish moves. Together they let a new player reuse an occupied spot after an earlier player leaves. For example, with three fish, the middle player leaves and a new player joins at index 2, which is the third fish's spot, while spot 1 stays empty. The spec allows this; worth a follow-up if it looks wrong in play.
- `e2e/look-lobby-round.spec.ts:115` reads `drifts()` once, right after `toHaveCount(2)`. The `animationstart` event may not have fired yet, which could flake to 0. `await expect.poll(drifts).toBe(1)` would make it robust.
- `countdown.test.tsx:146-147` checks the bubbles' classes only. The visible state is covered by the e2e bubbles test (:218-232), as Scope 3 intends, since jsdom runs no CSS.
- `round-view.tsx:81`: the hint can still show after "Time's up. Pencils down." The spec does not exclude that.
- `look-lobby-round.spec.ts` defines local `openWithSession` and `joinThroughForm`. `confirm-action-focus.spec.ts:9` and `merge-suggestions.spec.ts:123` carry the same session init script, and `e2e/helpers.ts` has no shared helper for it, so this is not an exemplar departure. It could become one shared helper later.

## Coverage

- Files reviewed: all 13 changed files (`lobby-tank.tsx`, `lobby-view.tsx`, `countdown.tsx`, `round-view.tsx`, their tests, `room-rejoin.test.tsx`, and the four e2e specs). Also read for context: `fish.tsx`, `fish-color.ts`, `globals.css`, `e2e/helpers.ts`, `playwright.config.ts`, the mockup (`.tank`, `.rot`, `SPOTS`, `LINES`, `.slip`, `.state`, `.lockrow`, `.cd-num`, `.bar`, `.bub`) and design M5 Contracts and Behavior rules.
- Lint (`npm run lint && npm run typecheck`) is clean.
- REPO.md Review checklist:
  - Every diff: the new `"use client"` file `lobby-tank.tsx` imports only React, a type and `Fish`, none server-only. No changed component reads request data. No Next.js routing or caching API is touched.
  - Shared code: no `next.config.ts` change.
  - App UI: no `src/app/**` change.
- `REVIEW.md` does not exist. `LESSONS.md` has no entries.
- Not reviewed: the UI inspection did not complete (above). Review ran no acceptance specs.

## Required fixes

- [ ] src/components/room/round-view.test.tsx:531 - Replace with `expect(fish[2].color).toBe(fishColorVar(fallbackFishColor(GHOST)));` and import `fallbackFishColor` and `fishColorVar` from `@/lib/game/fish-color`. It must fail when `src/components/room/round-view.tsx:190` uses `view.players.find((p) => p.playerId === id)?.color ?? 0` in place of `playerColor(view.players, id)`: `var(--f3)` before, `var(--f1)` under the break.
- [ ] e2e/look-lobby-round.spec.ts:148 - Replace `await page.clock.runFor(25_000);` with four steps, each `await page.clock.runFor(8_000);` then `await expect(line).toHaveText("Still filling up.");`. 25 s is three ticks and lands back on the first line even if reduced motion is ignored. It must fail when `if (prefersReducedMotion()) return;` is deleted at `src/components/room/lobby-tank.tsx:78`: "Still filling up." before, "Everyone is here that is coming." after the first step under the break.
- [ ] src/components/room/lobby-tank.test.tsx:27 - Record a failing break, with this item's own `file:line`, for every item finding 1 lists with no row. The list covers the e2e specs, lobby-tank rows 27-28 and lines 46-51, 58, 60, 72, 75, 87, 91, 111, 149, countdown 142/144/146, lobby-view 63-114, room-rejoin 76, and round-view 151, 195, 227, 498, 522, 529-531, 537, 542, 544, 553, 556, 560, 561. Put them in the next implementer report's Mutation checks with the new `mutation-items.sh` hash, and delete any assertion or row that no break can fail.

## Verdict
verdict: REQUEST_CHANGES
tip: ff4f2da4e9e0528a3ab14790b9de1710cb0dbdfd
text-only: no
