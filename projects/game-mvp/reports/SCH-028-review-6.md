# SCH-028 review 6

Verdict: **REQUEST CHANGES**

Branch `sch-028-reveal-review-controls`, tip a1fa2374e0e4c045d24aed10259fcf24641150a2, base `origin/main`. This was a full first review, not delta mode. Diff: `src/components/room/review-controls.tsx` (new), `src/components/room/reveal-view.tsx`, `src/components/room/reveal-view.test.tsx`.

## Blocking findings

1. `src/components/room/review-controls.tsx:12-13,128-141` - correctness - **A selected toggle looks the same as an unselected one.** `SelectToggle` sets `aria-pressed`, but `BUTTON_CLASS` has no style for the pressed state, and the text is "Select" in both states. The ticket separates selected from unselected ("no toggle pressed", Merge needs 2+ selected), but the host cannot see which groups they have picked before pressing Merge. The tests only check the `aria-pressed` attribute. common.md Tests says a test of a selected state must check what the user sees, not the attribute meant to cause it. Direction:
   - Give the pressed state its own look, for example `aria-pressed:bg-zinc-900 aria-pressed:text-white dark:aria-pressed:bg-zinc-100 dark:aria-pressed:text-zinc-900` (Tailwind 4 `aria-*` variants).
   - Make the visible text change too: "Selected" when pressed, "Select" otherwise. The `aria-label` stays as the accessible name, so the existing `getByRole(..., { name })` lookups keep working.
   - Add a check of the rendered `textContent` ("Select" before the click, "Selected" after) in the Merge test at `reveal-view.test.tsx` ("enables Merge from two selected groups..."). It fails if `SelectToggle` renders the constant "Select".

2. `src/components/room/reveal-view.test.tsx` ("RevealView review controls" fixture `reviewEntries`, groups 0/1/2) - test - **The Merge and Split tests would still pass if the client sent a value it computed itself.** The criterion says a test must fail when the op carries "a client-computed value". In this fixture every group number equals the run's position in the list: taco is run 0 with group 0, cake is run 1 with group 1, Mia is run 2 with group 2.
   - Break that slips through: send the run index from `groupRuns(...).map((run, i) => ...)` instead of `first.group` / `entry.group` (`reveal-view.tsx:83,91,95,122`). The Merge test (`groups: [0, 2]`), the Split row (`group: 0`) and the drop test (`groups: [0, 1]`) all still pass.
   - Direction: give the fixture group numbers that differ from both the run position and the entry index, for example taco 3, cake 5, Mia 8. Update the expected ops to match (`groups: [3, 8]`, `{ type: "split", group: 3 }`, `groups: [3, 5]`).
   - Before the fix, the run-index mutation sends `[0, 2]`. After it, the test expects `[3, 8]`, so the mutation fails.

3. `src/components/room/reveal-view.test.tsx` ("RevealView rejected section", fixture `entries`) - test - **No test fails if a rejected entry is grouped into a schooled section or an unschooled row.** The criterion asks for exactly that ("A test fails if a rejected entry is grouped into the no-answer section, into an unschooled row, or into a schooled section"), and the Scope says rejected entries form one run "whatever its `group`".
   - In the fixture, the only answered neighbour of a rejected entry is the no-answer run, and Rex's group 7 matches nothing.
   - Break that slips through: change `reveal-view.tsx:15` to `if (a.rejected && b.rejected) return true;`. Rejected entries then still join each other, but also fall through to `a.group === b.group` against a schooled or unschooled neighbour. Every current test passes.
   - Direction: add a row or case whose entries are `[Zoe "Taco" g3 schooled, Ann "tacos" g3 schooled, Mia "Pizza" g8 unschooled, Ray "Spam" g8 rejected, Rex "Eggs" g3 rejected]`.
   - Assert the expected state: the taco section names stay `["Zoe","Ann"]`, `unschooledRows` is `["MiaPizza"]`, and one "Rejected" section holds `["Ray","Rex"]`.
   - Under the mutation, Ray joins Mia's row, so `unschooledRows` becomes `["MiaPizza","RaySpam"]` and the run count changes.
   - Record a failing break for each of these assertions.

4. `src/components/room/reveal-view.test.tsx` - test - **Some new assertions have no failing break in the implementer's record** (`reports/SCH-028-implementer-5.md`, Mutation checks). The rule makes these blocking:
   - "keeps Next prompt enabled during a review request": the record marks it "Not mutated". One break that fails it: render `HostControls` inside the review's busy scope, for example wrapping the reveal and `HostControls` in `<fieldset disabled={busy}>`, or passing `busy` into it.
   - In "on network_error shows the not-saved text...": `getAllByText("Schooled!")` has length 4, and `nextPrompt().disabled` is false. No break is recorded for either. Breaks to run: hide the entry list while `error` is set, and disable `HostControls` on a review error.
   - In "shows the review controls to the host...": the player's `getByRole("heading", { name: "Rejected" })` is marked "Not mutated". Break to run: render `RejectedSection` only when `review` is non-null.
   - Direction: run each break in the mutation scratch and record it. Rewrite or delete any assertion that cannot be made to fail.

5. `src/components/room/reveal-view.test.tsx` ("removes the Escape listener when the controls unmount") - test - **`expect(() => fireEvent.keyDown(document, { key: "Escape" })).not.toThrow()` cannot fail.** If the listener were left attached, its handler only calls `setSelected` on an unmounted component, which React ignores without throwing. The record's "listener removal dropped" break fails the `removeEventListener` assertion, not this one.
   - Direction: delete this assertion. The `expect(remove).toHaveBeenCalledWith("keydown", handler)` assertion already covers the criterion's "does not ... reach them".

6. `src/components/room/reveal-view.test.tsx` (the in-flight test, "applies the returned view...", the `on %s` results table, "on network_error...", "clears the selection on Escape...") - convention - **Five tests repeat the same setup** (`renderHost(); fireEvent.click(toggle("Select taco")); fireEvent.click(toggle("Select cake"));`). common.md Tests asks for a helper when three or more tests share setup.
   - Direction: add a helper in the describe block, for example `function renderWithTwoSelected(view = hostView()) { const r = renderHost(view); fireEvent.click(toggle("Select taco")); fireEvent.click(toggle("Select cake")); return r; }`, and use it in those five tests.

## Spec gaps (NEEDS_SPEC)

None.

## Acceptance criteria

| # | Criterion | Verdict | Evidence |
|---|-----------|---------|----------|
| 1 | Role and phase gating | pass | "shows the review controls to the host in revealed and to no one else": it lists the 12 host controls first, then 0 for player/revealed, host/ended and player/ended. The player also sees the Rejected heading. The code gate is at `reveal-view.tsx:161`. |
| 2 | (respec 1) Select and Merge | **fail** | The code is correct (`review-controls.tsx:113-114` sends `[...selected]`, the toggles sit only on answered non-rejected groups). The test cannot tell a client-computed run index from a real group number (finding 2). |
| 3 | Split only on a merged section | pass | `reveal-view.tsx:92`. The gating list shows "Split taco" and no "Split cake". The Split row sends `group`. |
| 4 | Reject and Undo | pass | `reveal-view.tsx:53-60,68-78`. The Zoe/Ann rows in one section send different ids. Eve (no answer) and the rejected names have no Reject. |
| 5 | Rejected section | **fail** | The code is correct: `sameRun` line 15 and `RejectedSection` with `del`, phrase once and one marker. The test does not cover rejected entries grouped into a schooled section or an unschooled row (finding 3). The phrase-absent and no-rejected cases are covered. |
| 6 | In-flight | pass | `busy` disables every toggle and button plus Merge. The test checks all controls are enabled, then disabled while the request is pending, that a second tap sends nothing, and that they re-enable after an error. |
| 7 | Results | pass | `review-controls.tsx:86-103`, with the `on %s` table plus the success test. |
| 8 | (respec 1) Failing before the route exists | pass (code); see finding 4 for the test record | `review-controls.tsx:99-100` shows `NOT_SAVED_MESSAGE`, keeps the selection and does not refresh. The test uses a distinctive message. A second tap sends a second request. The clearing on request start is covered in "clears the error when the next request starts". |
| 9 | Vanished group dropped | pass | `review-controls.tsx:56-59` prunes during render, guarded so it cannot loop. "drops a selected group..." covers it. |
| 10 | (respec 1) Escape | pass (code); finding 5 | `review-controls.tsx:61-67` adds the listener on `document` and cleans it up. The round reset uses `key={roundIndex}` (`:39`). |
| 11 | Client does not decide sameness | pass | No answer text is compared, normalized or reordered. Game modules are imported as types only. The existing `server-only`-throwing import test loads `reveal-view`, which imports `review-controls`. |
| 12 | Existing behavior unchanged | pass | The player markup is the same apart from `li` wrappers (`span` for the name, flex). Headings, phrases and markers are unchanged. The pre-existing section, phrase and no-answer tests pass with their values unchanged. |
| 13 | (respec 1) Pre-existing tests keep values | pass | The edits are only those the Scope names (mock factory, role-table host row, `sectionNames`/`unschooledRows` readers, optional `makeView` roundIndex). The implementer lists them all. |
| 14 | No INVARIANTS.md regressions | pass | See below. |

## Invariants touched

- One server-side matching function: **holds**. `sameRun` compares only `rejected`, answer nullness and the server's `group`. The ops carry the server's group numbers and player ids.
- No answer shown before the reveal: **holds**. The controls render only in `revealed`, and no new data is fetched.
- Prompts stay hidden until played: **holds**. The payload is unchanged.
- Room password gates the room: **holds**. No route is added. `reviewRound` sends the session's Bearer header.

## Spec checklist

The Contracts names match (`reviewRound`, `ReviewOp`, `RevealEntry.rejected`/`merged`). Nothing out of scope is implemented, and no constants were invented. The names state intent. The Game rules items hold, as above.

## Lint

`npm run lint`: 0 issues. `npm run typecheck`: 0 errors. `vitest run src/components/room`: 8 files, 137 tests passed. The unit run was a check only; the implementer's report has the full-suite record.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this step was skipped.

## UI inspection

**Did not run.** Playwright is not installed in the repo (`node_modules/playwright` and `@playwright/*` are absent). The UI was judged from the code, and finding 1 is the result.

## Non-blocking notes

- `review-controls.tsx:75`: `send` has no `if (busy) return;` guard, unlike `AdvanceButton` at `host-controls.tsx:55`. The buttons are disabled while busy, and React applies click updates before the next event, so a double tap cannot send twice in practice.
- `review-controls.tsx:79-84` follows the `AdvanceButton` unmount handling (`host-controls.tsx:59-62`) and adds `invalid_request` to the refresh-on-unmount codes, which matches the mounted path.
- `room-screen.test.tsx` mocks `@/lib/client/api` without `reviewRound`. No test there reaches a control, so this is allowed by the ticket's "if a test there reaches a control".

## Coverage

- **Files reviewed in full:** `review-controls.tsx`, `reveal-view.tsx` (diff and full file), `reveal-view.test.tsx` (diff).
- **Siblings compared:** `host-controls.tsx:39-94` (request handling, alert markup), `src/lib/client/use-mounted.ts`, `src/lib/game/schemas.ts:55-70` (`ReviewOp`), `src/lib/game/types.ts:71-122` (`RevealEntry` group semantics), `src/lib/game/match.ts` (unschooled entries carry a group).
- **REPO.md review checklist:**
  - "Every diff": no Next.js API use; no request-data reads, so no Suspense concern. The `"use client"` imports are `@/lib/client/api`, `use-mounted`, `use-room-state` (type), and types from `game/schemas`/`game/types`, none of them server-only.
  - "App UI": the selection is client-local; game state stays server-owned. No answer comparison.
  - "Shared code": not touched.
- **Not applied:** `REVIEW.md` is absent, LESSONS.md has no entries, and `exemplars` is empty.
- **Not reviewed:** UI inspection (no Playwright).
