# SCH-033 review 3

Verdict: REQUEST CHANGES
Branch sch-033-how-to-play-explainer, tip 16dbfebcd27feb32644f6972950e5d09bdf46a15, base origin/main. Full review (first review of this tip).

## Blocking findings

1. `src/components/how-to-play.test.tsx:32-35` - test - The test "adds no link or image" asserts both `queryAllByRole("link")` and `queryAllByRole("img")`. The implementer's Mutation checks record a break only for the link (`<a href>`). The image claim has no break, so that case and assertion are unchecked. - Rule: every claimed case and assertion in a test the diff adds has a failing break in the implementer record. - Direction: add a break that puts an `<img alt="">` (or `<svg role="img">`) in `how-to-play.tsx`, confirm "adds no link or image" fails on the img assertion, reset it, and record it in the next implementer report. No code change is needed if it fails as expected. If it cannot fail (an `<img>` with empty alt has role `presentation`, so use `alt="x"`), rewrite the assertion.

## Acceptance criteria
- Home shows a collapsed "How to play" that opens to all four rules: pass. The home test checks `details` exists and is not open. The component test table checks each of the six phrases in the text (same prompt, matching drinks, no answer schooled, host creates, shares the link, advances).
- Room page shows the explainer at the join gate and the lobby, answering, revealed, and ended phases, as host and player: pass. The room-screen table has 9 rows. The component renders once in `RoomGate`, covering both the join and active cases. No phase view is touched.
- Collapsed by default, opens, no link, image, or network call: pass with a caveat. The component has no imports. "Visible" is asserted through the `open` attribute, because jsdom applies no UI stylesheet (the code comment is true). See note 1.
- Chore: pre-existing tests keep their assertions: pass. The diff only appends tests. No logic, API, store, or hook file is changed.
- No INVARIANTS.md regressions: pass (below).

## Invariants
- No answer shown before the reveal: holds. The component is static text with no data.
- One server-side matching function: holds. No comparison code is added.
- Prompts stay hidden until played: holds. The text shows no prompt.
- Room password gates the room: untouched.
The text states no drink counts or review rules beyond the four ticket rules ("you drink" follows the ticket's rule 2).

## Lint, tests
`npm run lint`: clean. `npm run typecheck`: clean. Vitest on `src/components` and `src/app/page.test.tsx`: 12 files, 133 tests passed. All run in the task checkout. No bot is configured in REPO.md (reviewBot section skipped). Mutation breaks were not re-run.

## Non-blocking notes
1. The visible-body check cannot be made in jsdom. A real-browser check belongs to the acceptance harness, which does not exist yet.
2. `room-screen.tsx` imports `@/components/how-to-play` after the `@/lib` imports and before the relative imports. The exact order has no rule behind it. Siblings group alias imports first, so this is consistent.
3. The explainer renders below the content in the room (join form or phase view), so on a long phase view it sits at the page bottom. This follows the ticket's "one render in RoomGate".

## Coverage
Reviewed the full diff (6 files), the ticket, and the implementer report 2. REPO.md has no `### Every diff` Next.js hazard in this diff: no routing, caching, or request-data use; the component is not a `"use client"` file and has no imports. UI inspection was not run (a native `<details>` with existing Tailwind classes; I did not start the preview). Layout and screenshots are unchecked.
