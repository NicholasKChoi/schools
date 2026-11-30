# SCH-062 spec-gate report 2

Base `origin/main` (fetched). Dependencies SCH-058, SCH-059 (and SCH-057 through SCH-059) read from their tickets and design/M5.md Contracts, not yet integrated. `ticket-lint.py` printed no errors. It printed only `sibling-overlap` warnings against SCH-060, SCH-061, SCH-063 and SCH-064. These come from shared names (`README.md`, `e2e/helpers.ts`, `e2e/long-text-wrap.spec.ts`, `PlayerView.color`, `fish.tsx`) that this ticket reads or mentions in its docs-searched paragraph. This ticket edits none of `README.md`, `e2e/helpers.ts` or `fish.tsx`. SCH-060 and SCH-062 touch `long-text-wrap.spec.ts` in different ways: SCH-060 keeps its Join clicks working unchanged, and SCH-062 edits the own-answer assertions. The two can run in parallel.

## Checks

- Grounded scope: `countdown.tsx`, `lobby-view.tsx`, `round-view.tsx` and every named test or spec exist at the base. Each quoted current string matches the code: "Waiting for the host to start", "Your answer: ", "Time's up", "answered"/"waiting", "Prompt N of M". `lobby-tank.tsx`, `lobby-tank.test.tsx` and `look-lobby-round.spec.ts` are marked new. The mockup selectors and strings (`SPOTS`, `LINES`, `.slip`, `.state`, `.lockrow`, `.bar`, `.cd-num`, `.timesup`, "No conferring.", "No take-backs.", "Just one more. We can wait.") are in `discovery/flair-2026-11-28-1.mockup.html`.
- Dependent tests: I searched `src` and `e2e` for every changed string, element and prop. The tests Scope 5 names are the whole set: `lobby-view.test.tsx` lines 63 and 77, `countdown.test.tsx` (all renders), `round-view.test.tsx` (lines 96, 147-152, 181-191, 223), `room-rejoin.test.tsx` line 76, `answer-correction.spec.ts` line 33, `answer-correction-api.spec.ts` line 150, and `long-text-wrap.spec.ts` line 38. Other hits are unaffected:
  - `room-rejoin.test.tsx` line 87 and `reveal-view.test.tsx` test the reveal's "Waiting for the host".
  - The Playwright `getByText("Waiting for the host to start")` calls are substring matches.
  - `lobby-view.test.tsx` `rows()` uses `getByRole("list")`, which still finds one list because the tank holds no list.
  - `room-screen.test.tsx` and the e2e specs query lists by name.
- Contracts: `Fish` props, `playerColor`, `FishColor`, `Countdown.totalSeconds` and the `expectFitsBothThemes` and `expectStillUnderReducedMotion` helpers match design/M5.md Contracts and the SCH-057/058/059 tickets. `RoomView.timerSeconds` exists in `types.ts`.
- Risk standard: `criticalPaths` is empty and there is no `strongModelTriggers` item. Item 16 does not apply.
- Size ~195 LOC. Docs: no README or design text describes the changed copy. Open questions: none. On merge: none. Invariants: named and compatible. Input validation: no trust-boundary input.
- Rule exceptions (item 17): the ticket adds no exception clause against an existing rule. The README tone rules SCH-060 adds, one pun per screen and none on the round screen, agree with this ticket: the guest lobby has one pun, the host lobby has none from this ticket, and the round screen is described as carrying no new pun.

## Notes

- RTL's `getByText` matches an element's own text nodes only. Once the answer sits in its own element, `getByText("Locked in: <answer>. No take-backs.")` finds nothing in the unit tests (`room-rejoin.test.tsx` and `round-view.test.tsx`). The implementer must query the slip by role or by the answer element plus the surrounding words. The Playwright `getByText` calls in the e2e specs match the nested text.
- Criteria 57 and 58 need the fill fraction and the calm/urgent state readable from the DOM, and Scope leaves the mechanism to the implementer (a data attribute or inline style). This is acceptable. The e2e criteria pin the computed colors.
- Criterion 52 reads fish positions from the DOM with no named mechanism (inline left/top versus a class). This is also the implementer's choice.

## Spec gaps

- Scope 3 and Acceptance criteria - Scope says the three `.bub` bubbles "are not rendered at all under reduced motion", but no criterion covers it and the mechanism is unstated. The Countdown is the only place the ticket does not say what a missing `matchMedia` means. `motion-safe:` utilities and `expectStillUnderReducedMotion` cannot tell "rendered but not animating" from "not rendered", so an implementer could pick a JS `matchMedia` branch or CSS `display: none` (the mockup uses `.still .bar .bub { display: none }`). Fix: add a criterion for the case Scope already states. In `e2e/look-lobby-round.spec.ts`, under `reducedMotion: "reduce"`, no bubble is visible in the water bar. With no preference, three bubbles are drawn and they animate. Also state which mechanism the Countdown uses. If it is CSS, "not rendered" becomes "not displayed" in Scope. If it is `matchMedia`, say how a missing `matchMedia` is treated, as in the rotating line. [mechanical]

## Verdict

verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=1
