# SCH-062 review 8

- Branch `sch-062-lobby-tank-water-line`, tip `ccb4528686c71e412dcd0e71c6830be75f194127`, base `origin/main` (not stacked; merge base `c90be47`). This is a full review after Rework 1. Review 6 bounced tip `ff4f2da`. The delta `ff4f2da..ccb4528` touches only `e2e/look-lobby-round.spec.ts` and `src/components/room/round-view.test.tsx`, and no production file changed.
- Scratch: `worktrees/review-sch-062-lobby-tank-water-line`, provisioned with `npm ci`.

## Rework 1 Required fixes

1. `round-view.test.tsx:531`: landed verbatim, now at :532. It reads `expect(fish[2].color).toBe(fishColorVar(fallbackFishColor(GHOST)));` and imports both from `@/lib/game/fish-color`. Implementer report 7 records the named break failing at :532.
2. `look-lobby-round.spec.ts:148`: landed. Lines 148-151 run four `runFor(8_000)` steps, each followed by `toHaveText("Still filling up.")`. It is written as a loop, which has the same effect as four copied steps. Report 7 records the deleted `prefersReducedMotion` check failing at :150.
3. Mutation record: mostly landed. One item still has no row (finding 1).

## Blocking findings

1. `e2e/look-lobby-round.spec.ts:102` - test - This item has no mutation row. `mutation-items.sh <task checkout> origin/main` prints `at ccb4528686c71e412dcd0e71c6830be75f194127 a7eda3f5e28b6676`, which matches the hash in implementer report 7, so I checked the rows one by one across reports 5 and 7. Every other printed item has a row whose failing line is the item's own. Line 102 (`await expect(tank(page).locator("svg")).toHaveCount(1);`) does not. Review 6 listed it ("102, 103"), but report 7's table has only ":95, :103 bob". Why it matters: nothing shows this assertion can fail. Direction: in a `mutate-sch-062` scratch, run a break such as `players.slice(1, MAX_FISH)` at `src/components/room/lobby-tank.tsx:28` (no fish for a single player). Confirm it fails at `look-lobby-round.spec.ts:102`. Record the row, with the new `mutation-items.sh` hash, in the next implementer report's Mutation checks.

2. `e2e/look-lobby-round.spec.ts:120` - test - The test name claims two checks its assertions do not make:
   - "advances every 8 s": implementer report 7 records that `ROTATE_MS` 9_000 survives this test. Because the clock keeps running and `toHaveText` retries for 5 s, any period from about 7 s to 13 s passes.
   - "stays on its first line under reduced motion": the reduced-motion step at :136-138 asserts the line stays on the *third* line ("The host is stalling. Probably."), not the first.

   The unit test (`lobby-tank.test.tsx:120`, `:144`) pins the exact 8 s, and the four-tick test at :141 pins the first line. Why it matters: the name tells a reader this spec pins the period and the first line under reduced motion. It pins neither. Direction: rename the test to exactly `"the rotating line advances with no preference and stops advancing once reduced motion is set"`. Leave its body unchanged. The test still fails on the breaks recorded against its own lines: `ROTATE_MS` 20_000 fails at :132, and the deleted `prefersReducedMotion` check fails at :138. The rename changes the test, so re-record those two rows (and the :120/:129 row) under the new hash.

## Acceptance criteria

1. LobbyTank cap, `+N more`, colors, aria-hidden, no names: pass (`MAX_FISH`, overflow span; test rows :27-30, :43, :49-51; rows recorded in reports 5 and 7).
2. Seven spots, cycling: pass (`SPOTS`, stored slot `% SPOTS.length`; test :58-60).
3. Drift only for new ids, none on re-render, nodes kept: pass (test :65-79). The ids are kept in state updated during render, not in a ref; the behavior the criterion pins holds.
4. A removed fish leaves at once and no other fish changes: pass (test :81-92).
5. Rotating line 8 s, cycles, reduced motion, unmount, aria-hidden: pass (unit tests :109-153).
6. LobbyView guest and host order and strings: pass (`lobby-view.tsx`; tests :63-80, :95-115; existing assertions kept apart from the changed string).
7. Countdown fill fraction, clamp, empty for 0 or missing: pass (`fillFraction`; test table :106-121).
8. Urgency boundaries, pulse 1-5 s and not at 0, onExpire, timer text: pass (`URGENT_SECONDS`, `pulsing`; test :123-140; existing rows changed only by `totalSeconds`). The UI inspection confirms it: at 5 s the fill is `rgb(255, 157, 146)` (red) against `rgb(108, 200, 192)` when calm, and the number runs `pulse`.
9. RoundView passes `timerSeconds`: pass (test :495-501: 120 s total, 60 s left, `scaleX(0.5)`).
10. Copy and lock-in count: pass (kicker, "Time's up. Pencils down.", slip with `<strong>` answer, count over `round.playerIds` only, pills, "Answers in").
11. Lock row: pass. Fixed since review 6: `round-view.test.tsx:532` now pins the fallback color, and the rejected alternative fails there.
12. "Just one more" hint: pass (tests :535-555 cover the four cases).
13. No answer text outside the own slip: pass (existing progress test plus :557-563).
14. Spec fit, height, cap, reduced-motion stillness: pass by reading (:56-93, :179-186). Line 102 lacks a mutation row (finding 1). The inspection measured the tank at 96 px with 22 players, at both 375 and 1280 px.
15. Spec bob, drift on API join, rotating line under the clock: pass by reading. The four-tick check (:148-151) can now fail. The :120 test's name over-claims (finding 2).
16. Spec water bar color, pulse, no sideways scroll during the pulse: pass by reading (:188-218).
17. (respec 1) Bubbles hidden under reduced motion, displayed and animating without it: pass by reading (:220-234).
18. long-text-wrap and answer-correction specs: pass by reading. The inspection shows the 80-character answer wrapping inside the slip at 375 px with no sideways scroll.
19. lint, typecheck, test, build, test:e2e: `npm run lint` and `npm run typecheck` are clean (run by review). `vitest run src/components/room` passes 280/280 (run by review). Report 7 records `npm test` 1798 passed. The build is unverified this pass: no source changed since report 5's passing build. The full `test:e2e` run is unverified because acceptance-test runs it.
20. No INVARIANTS.md regressions: pass (below).

## Invariants touched

- No answer shown before the reveal (`src/components/**`): holds. The count line, lock row, pills, tank, and hint render only ids, colors, and counts. The slip renders `round.myAnswer` only for the viewer who answered. The inspection confirmed it: the non-answering players' rows show only "thinking".
- One server-side matching function: holds. No client code compares answers.
- Room password gates the room: holds. No route, action, or `src/lib` change.
- Prompts stay hidden until played: holds. No payload change; the kicker shows only the index and count.

## Spec checklist

- Contracts: `LobbyTank({ players })` and `Countdown` with the required `totalSeconds` match design M5 Contracts and Modules. `LobbyRotatingLine` is the name the ticket left to the implementer.
- Scope: nothing in an Out of scope list is implemented. `host-controls.tsx` and `player-list.tsx` are untouched. No invented constants: `ROTATE_MS`, `MAX_FISH`, `SPOTS`, and `URGENT_SECONDS` all come from the ticket, design, or mockup.
- Naming and game rules: fine.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so no bot ran.

## UI inspection

This time the inspection ran. I served the task checkout with `serve.sh start ... 3471` (in-memory store env blanked, loaded through `localhost`) and ran `inspect.cjs` with the repo's Playwright. Then I stopped the server: port 3471 is free and the task checkout's `git status` is clean.

Views, each at 375 and 1280 px in the light and dark schemes:
- Guest lobby: 22 players, including a 20-character unbroken name.
- Host lobby: the same room.
- Round with the player still thinking.
- Round after a locked-in 80-character answer.
- Round in the urgent last 5 s.

What each check found:
- Clipped overflow: none.
- Sideways scroll: none in any view.
- Sibling overlaps: only the `path`/`circle` shapes inside a single fish SVG. These are false positives, not layout overlaps.
- Mid-word wraps:
  - The 80-character unbroken answer inside the slip's `<strong>`, and the 20-character name in the progress row at 375 px. Both are intended: these are maximum-length unbroken strings under the inherited `overflow-wrap: anywhere`.
  - The room URL in the host's `code.break-all`, which is intended.
  - "you" broken as "yo/u" in `player-list.tsx:48`, next to the 20-character name at 375 px on the round screen (`round-urgent-375-dark.png`). `player-list.tsx` is not in the diff and is out of scope for this ticket (see Out-of-scope findings).
- States the ticket distinguishes:
  - Calm fill `rgb(108, 200, 192)` against urgent fill `rgb(255, 157, 146)`. In the urgent state the timer runs the `pulse` animation in red.
  - The "locked in" pill has a teal-soft background and no border. The "thinking" pill has a transparent background and a 1px rule border.
- Screenshots read: guest lobby at 375 (tank with "+2 more", rotating line, count, list), host lobby at 375, round urgent at 375 (dark).

No visible defect in UI the diff adds or changes.

## Non-blocking notes

- `e2e/look-lobby-round.spec.ts:115` reads `drifts()` once, right after `toHaveCount(2)`. `await expect.poll(drifts).toBe(1)` would guard against the `animationstart` event landing a frame late. This carries over from review 6.
- Report 5's row for `round-view.test.tsx:512` (the count) now applies to :513. The import line shifted it, and the test body is unchanged, so I accepted the row.
- Review 6's notes still stand:
  - The arrivals live in state, not a ref.
  - A fish can reuse an occupied spot after a leave.
  - The hint can show after "Time's up. Pencils down.".
  - The local `openWithSession`/`joinThroughForm` could later become shared helpers.

## Out-of-scope findings

- `src/components/room/player-list.tsx:48`: on the round screen at 375 px, the "you" tag wraps mid-word ("yo" / "u"), and "0 drinks" wraps, beside a 20-character unbroken name (inspection screenshot `round-urgent-375-dark.png`). The cause is pre-existing: `player-list.tsx` is unchanged here, and the voice-pass ticket owns it. Suggested fix: `whitespace-nowrap shrink-0` on the tag and the drinks span.

## Coverage

- Files reviewed: all 13 changed files, the delta `ff4f2da..ccb4528`, and the mutation records in implementer reports 5 and 7 against `mutation-items.sh` output. Read for context: `fish.tsx`, `fish-color.ts`, `e2e/helpers.ts`, `playwright.config.ts`.
- Lint and typecheck: clean.
- REPO.md Review checklist:
  - Every diff: the `"use client"` file `lobby-tank.tsx` imports only React, a type, and `Fish`. No component reads request data, and no Next.js routing or caching API is touched.
  - Shared code: no `next.config.ts` change.
  - App UI: no `src/app/**` change.
- `REVIEW.md` does not exist. `LESSONS.md` has no entries.
- Review ran no acceptance specs.

## Required fixes

- [ ] e2e/look-lobby-round.spec.ts:102 - Record a failing break for this item, for example `players.slice(1, MAX_FISH)` at `src/components/room/lobby-tank.tsx:28`, failing at `look-lobby-round.spec.ts:102`. Put it in the next implementer report's Mutation checks with the new `mutation-items.sh` hash.
- [ ] e2e/look-lobby-round.spec.ts:120 - Rename the test to exactly `"the rotating line advances with no preference and stops advancing once reduced motion is set"` and leave the body unchanged. The 8 s period is not pinned (9_000 survives), and the reduced-motion step asserts the third line, not the first. Re-record its rows (:129, :132 with `ROTATE_MS` 20_000, :134, :138 with the reduced-motion check deleted) under the new hash.

## Verdict
verdict: REQUEST_CHANGES
tip: ccb4528686c71e412dcd0e71c6830be75f194127
text-only: no
