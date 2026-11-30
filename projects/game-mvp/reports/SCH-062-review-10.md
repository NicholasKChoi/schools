# SCH-062 review 10

- Branch `sch-062-lobby-tank-water-line`, tip `b6d3b998ef27b42d98e9a8dbac2393f2101a5ba4`, base `origin/main` (not stacked). This is a full review after Rework 2. Review 8 bounced tip `ccb4528`. The delta `ccb4528..b6d3b99` is one line: the rename of the test at `e2e/look-lobby-round.spec.ts:120`. No production file and no other test changed since review 8.
- Scratch: `worktrees/review-sch-062-lobby-tank-water-line`, provisioned with `npm ci`.

## Rework 2 Required fixes

1. `e2e/look-lobby-round.spec.ts:102`: landed. Implementer report 9 records the break `players.slice(1, MAX_FISH)` at `lobby-tank.tsx:28` failing at :102. That is the item's own line: with one player the tank draws 0 fish, and :101 (`joinThroughForm`) waits only for the heading, so :102 is the first check that fails.
2. `e2e/look-lobby-round.spec.ts:120`: landed verbatim. The name is now exactly "the rotating line advances with no preference and stops advancing once reduced motion is set", and the body is unchanged (`git diff ccb4528..HEAD` shows only the name line). Report 9 re-records :129 (`useState(1)`), :132 (`ROTATE_MS` 20_000), :134 (`% 2`), and :138 (the `prefersReducedMotion` check deleted), each failing on its own line. The new name claims only what :132/:134 (advances) and :138 (stops) assert.

## Blocking findings

None.

## Mutation record

`mutation-items.sh <task checkout> origin/main` prints `at b6d3b998ef27b42d98e9a8dbac2393f2101a5ba4 78fa0af882d5f2e7`. That equals the hash in implementer report 9, the newest report. No acceptance-test report of this ticket exists, so I made the comparison. Rows:
- The items in the renamed test (:120, :129, :132, :134, :138) and :102 have rows in report 9, each failing on the item's own line.
- Every other printed item has the same line text as at review 8's tip, and its code under test is unchanged. Its row from report 5 or 7 stands. Review 8 checked those rows one by one.

No item lacks a row.

## Acceptance criteria

1. LobbyTank cap, `+N more`, colors, aria-hidden, no names: pass (`MAX_FISH`, the overflow span; `lobby-tank.test.tsx` :26-51). The inspection drew 20 fish with "+2 more" for 22 players.
2. Seven spots, cycling: pass (`SPOTS`, slot `% SPOTS.length`; test :54-61).
3. Drift only for new ids, none on re-render, nodes kept: pass (test :65-79). Note: the drawn ids are held in state that updates during render, not in a ref. The behavior the criterion pins holds.
4. A removed fish leaves at once and no other fish changes: pass (test :81-92).
5. Rotating line 8 s, cycles, reduced motion, unmount, aria-hidden: pass (unit tests :109-153).
6. LobbyView guest and host order and strings: pass (`lobby-view.tsx`; `lobby-view.test.tsx` :63-80, :95-115; existing assertions kept apart from the changed string).
7. Countdown fill fraction, clamp, empty for 0 or missing: pass (`fillFraction` uses `!(totalSeconds > 0)`, which also catches `undefined`/NaN; table `countdown.test.tsx` :106-121).
8. Urgency boundaries, pulse at 1-5 s and not at 0, onExpire, timer text: pass (`urgent = seconds <= 5`, `pulsing = urgent && seconds > 0`; test :123-140; existing rows change only by `totalSeconds`). The inspection shows calm `rgb(108, 200, 192)` with no timer animation, and at 4 s urgent `rgb(255, 157, 146)` with `pulse` running.
9. RoundView passes `timerSeconds`: pass (`round-view.test.tsx` :495-501: 120 s total, 60 s left, `scaleX(0.5)`).
10. Copy and lock-in count: pass (the kicker with U+00B7, "Time's up. Pencils down." in `text-red`, the slip with the answer in `<strong>`, the count over `round.playerIds` only, the pills, "Answers in").
11. Lock row: pass (`playerColor(view.players, id)`; test :516-533, including the fallback color at :532).
12. "Just one more" hint: pass (`oneOtherPlayerLeft`; tests :535-555 cover the four cases).
13. No answer text outside the own slip: pass (the existing progress test plus :557-563).
14. Spec fit, height, cap, reduced-motion stillness: pass by reading (`look-lobby-round.spec.ts` :56-93, :179-186). :102 now has a mutation row.
15. Spec bob, drift on API join, rotating line under the page clock: pass by reading (:95-152). The :120 name now matches its assertions, and the four-tick test at :141 pins the first line under reduced motion.
16. Spec water bar color, pulse, no sideways scroll during the pulse: pass by reading (:188-218).
17. (respec 1) Bubbles hidden under reduced motion, displayed and animating without it: pass by reading (:220-234).
18. long-text-wrap and answer-correction specs: pass by reading. The inspection shows the 80-character answer wrapping inside the slip at 375 px with no sideways scroll.
19. lint, typecheck, test, build, test:e2e:
   - Run by review: `npm run lint` and `npm run typecheck` are clean, and `vitest run src/components/room` passes 280/280.
   - From implementer reports: report 9 records `npm test` 1798 passed and the spec file 8 passed.
   - Unverified: the build was not rerun this pass, but no source changed since report 5's passing build. The full `test:e2e` run is acceptance-test's.
20. No INVARIANTS.md regressions: pass (below).

## Invariants touched

- No answer shown before the reveal (`src/components/**`): holds. The tank, count line, lock row, pills, and hint render only ids, colors, and counts. The slip renders `round.myAnswer`, which the server sends only to the player who answered. In the inspection, the other player's row showed only "thinking".
- One server-side matching function: holds. No client code compares answers.
- Room password gates the room: holds. No route, action, or `src/lib` change.
- Prompts stay hidden until played: holds. No payload change; the kicker shows only the index and the count.

## Spec checklist

- Contracts:
  - `LobbyTank({ players })` and `Countdown` with the required `totalSeconds` match the design M5 Modules and Contracts.
  - `LobbyRotatingLine` is the name the ticket left to the implementer.
  - CONTEXT.md Key surfaces is untouched.
- Scope: nothing listed as Out of scope is implemented. `host-controls.tsx` and `player-list.tsx` are untouched.
- No invented constants: `ROTATE_MS`, `MAX_FISH`, `SPOTS`, `URGENT_SECONDS`, and the bubble offsets come from the ticket, the design, or the mockup.
- Naming and game rules: fine.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so no bot ran.

## UI inspection

The inspection ran even though no UI changed since review 8, because this is a full review.

Setup:
- Served the task checkout with `serve.sh start ... 3487` (store env blanked, loaded through `localhost`). Ran `inspect.cjs` with the task checkout's Playwright, then `serve.sh stop 3487`. Port 3487 is free, and the task checkout's `git status` is clean.
- The preview server and inspection ran inside one script, because the sandbox gives each command its own network.

Views:
- Guest lobby: 22 players, including a 20-character unbroken name.
- Host lobby: the same room.
- Round, viewed by a player still thinking.

Each was loaded at 375 and 1280 px in the light and dark schemes. Then, at 375 px, I loaded the round after an 80-character unbroken answer locked in, and again in the urgent last seconds.

Results:
- Clipped overflow: none.
- Sideways scroll: none in any view.
- Tank height: 96 px at every width and scheme, with 20 fish drawn.
- Mid-word wraps: only intended ones. The room URL wraps in the host's `code.break-all`, and the 80-character answer wraps in the slip's `<strong>`.
- The two states the ticket distinguishes render differently:
  - Fill: calm `rgb(108, 200, 192)` against urgent `rgb(255, 157, 146)`, with `pulse` only in the urgent state.
  - Pills: "locked in" has the teal-soft background `rgb(47, 92, 83)` and no border. "thinking" has a transparent background and a 1 px border.
- Screenshots read: `guest-lobby-375-light.png` (tank with "+2 more", rotating line, count, list), `host-lobby-375-dark.png`, and `round-urgent-375-light.png` (red number and bar, wrapped slip, count with lock row, pills, hint).

No visible defect in UI the diff adds or changes.

## Non-blocking notes

- `e2e/look-lobby-round.spec.ts:115` reads `drifts()` once, right after `toHaveCount(2)`. `await expect.poll(drifts).toBe(1)` would guard against an `animationstart` that lands a frame late. This carries over from reviews 6 and 8.
- With more than 7 fish, several fish share one spot, so the 375 px tank shows 7 visible positions for 20 fish. This is what the ticket's cycling rule specifies.
- Review 6's notes still stand:
  - The arrivals live in state, not a ref.
  - A fish can reuse an occupied spot after a player leaves.
  - The hint can show after "Time's up. Pencils down.".
  - The local `openWithSession`/`joinThroughForm` could later become shared helpers.

## Out-of-scope findings

- `src/components/room/player-list.tsx:48`: the "you" tag and "0 drinks" can wrap mid-word beside a 20-character unbroken name at 375 px. Review 8 reported this from screenshot `round-urgent-375-dark.png`. This pass's screenshots did not reproduce it. The code is pre-existing and owned by the voice-pass ticket.

## Coverage

- Files reviewed: all 13 changed files, the delta `ccb4528..b6d3b99`, the mutation records in implementer reports 5, 7, and 9 against the `mutation-items.sh` output, and the test diffs across the whole branch.
- Read for context: `INVARIANTS.md`, `spec-checklist.md`, `CONTEXT.md`, `PROJECT.md`, `design/M5.md`, `e2e/helpers.ts`, and `playwright.config.ts`.
- Lint and typecheck: clean.
- REPO.md Review checklist:
  - Every diff: the `"use client"` file `lobby-tank.tsx` imports only React, a type, and `Fish`. No component reads request data, and no Next.js routing or caching API is touched.
  - Shared code: no `next.config.ts` change.
  - App UI: no `src/app/**` change.
- `REVIEW.md` does not exist, and `LESSONS.md` has no entries.
- Review ran no acceptance specs.

## Verdict
verdict: APPROVE
tip: b6d3b998ef27b42d98e9a8dbac2393f2101a5ba4
