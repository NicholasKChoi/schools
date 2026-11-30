# SCH-060 review 6

- Ticket: SCH-060 (voice pass), Type Feature, risk standard. Full review.
- Branch `sch-060-voice-pass`, tip d46aebd9700e914f58bda6abf9ed4298d6e72639.
- Base `origin/main` (a331609). Reviewed `git diff origin/main...HEAD`: 24 files.

## Blocking findings

1. `src/components/create-room-form.tsx:535` - correctness - The bubble loader on the submitting Create button cannot be seen.
   - What: the bubbles are `border-teal` (`bubble-loader.tsx`) and the button is `bg-teal`. The UI inspection measured, at 375 px in both color schemes, bubble border `rgb(143, 227, 214)` on button background `rgb(143, 227, 214)`.
   - Evidence: screenshots `create-submitting-375.png`, `create-submitting-1280.png`, `create-button-light.png`, `create-button-dark.png`. They show only "Filling the tank…", pushed right of center by about 19 px of empty space.
   - Why it matters: criterion 8 and Scope 5 ask for the bubble loader before the text. The user sees no loader, only an off-center label.
   - Direction: make the bubbles contrast with the teal button without changing the `BubbleLoader` contract (`{}` props in design/M5.md). For example, wrap the loader in the button as `<span className="[&_i]:border-current"><BubbleLoader /></span>`, or put `[&_i]:border-current` on the button's className, so the bubbles take the button's `text-bg` color. The room-page loader, which is correct today, keeps `border-teal`.
2. `src/components/room/host-controls.test.tsx:266` - contract - The diff deletes a pre-existing assertion that no ticket rule allows it to delete.
   - What: after `close();`, base `host-controls.test.tsx` asserted `expect(named("Confirm")).toBeNull();`. That was the first assertion after the close, before `named("End game")`. The diff deletes it.
   - The implementer's report says "The next line, `End game` not null, fails first". That is wrong: the deleted line came first. A break in `confirm-action.tsx:36`, `cancel()` without `setOpen(false)`, fails it on its own line.
   - Why it matters: Scope 11 and criterion 17 allow only string and query edits to existing tests ("any other test keeps its expectations"), and the assertion could fail.
   - Direction:
     - Restore it right after `close();` as `expect(named("Yes, end it")).toBeNull();`.
     - Record its break in the Mutation checks: remove `setOpen(false)` from `cancel()` in `confirm-action.tsx:36`.
     - Precondition: line 264 shows the pair open ("Yes, end it" present). After `close()` the expected value is null; with the break it stays present.
3. `src/components/room/confirm-action.test.tsx:72` (and the focus table at :82) - contract - Criterion 11 is not met as written.
   - What: criterion 11 requires "Cancel, Escape, and focus return behave as before with custom labels (the existing focus table runs with them)". The existing `ConfirmAction focus` `it.each` table (Cancel and Escape, with and without a subject) still runs only with the default labels. The diff adds one separate test instead, "Cancel with a custom text closes the pair and returns focus to the trigger". That test covers Cancel without a subject only: nothing in `confirm-action.test.tsx` runs Escape, or Cancel with a subject, under custom labels. The separate test is also a copy of a focus-table row with a different input, which common.md Tests says must be a row.
   - Why it matters: it is the criterion's stated test shape, and a custom-label regression in Escape handling within `ConfirmAction` itself is not pinned there.
   - Direction:
     - Add a labels column to the focus table: `undefined` and `{ confirmLabel: "Yes", cancelLabel: "Never mind" }`.
     - Run all four existing rows under both values. The Cancel close queries `named(cancelLabel ?? "Cancel")`. The no-subject Escape close queries `named(confirmLabel ?? "Confirm")`. The subject Escape row keeps its `/^Confirm/` name query, since the name stays `Confirm replace Ann`.
     - Delete the separate test at :72-79. Its `onConfirm` not-called check can move into the table, or stay covered by `host-controls.test.tsx`.
     - Record mutation rows for the new rows. For example, a break of `cancel` to `setOpen(false)` without `returnFocus.current = true` fails the focus assertion. The precondition already in the table holds: focus is not on the body after opening.
4. `e2e/look-copy.spec.ts:52` - test - The test name claims a check that its assertions do not make.
   - What: the name is "the removed notice sits above the join form and fits both themes", but no assertion compares the notice's position with the join form's. The test checks that both are visible.
   - Why it matters: common.md Tests and the Bar make this blocking. Order is already pinned by `room-screen.test.tsx:247-248`.
   - Direction: rename the test to "the removed notice shows with the join form and fits both themes". Alternatively, keep the name and add `expect((await noticeLocator.boundingBox())!.y).toBeLessThan((await page.getByLabel("Room password").boundingBox())!.y)`. That assertion fails if `room-screen.tsx` renders the notice after `<JoinForm>` (notice y before the break is about 33 px, below the field's about 147 px; after it, larger). Either change needs a mutation row.

## Acceptance criteria

1. Pass. Both loading sites render `LoadingStatus` with `LOADING_LABEL` ("Finding the tank…").
   - Tests: `room-screen.test.tsx:162` (role and text), :170-171 (SSR text and `role="status"`), `page.test.tsx:15-16`.
   - Raw dev-server HTML of `/r/<id>` contains the fallback `<p role="status">` with the three bubbles, then "Finding the tank…". That confirms the constant imported from the `"use client"` module renders as text in the server fallback.
2. Pass. `room-screen.test.tsx:279/:286` cover the banner over a view, and :294 covers the no-view case.
3. Pass. `room-screen.test.tsx:88` and :97 cover an invalid id, the `room_not_found` table row covers the error path, and look-copy:23/:26 covers the link.
4. Pass. `room-screen.test.tsx:243` (full text), :247-248 (above the form), :257 (gone after rejoin).
5. Pass. `join-form.test.tsx:105-116` uses `button()` with name "Join" in both states. The break with no `aria-label` fails at :110.
6. Pass. The existing `join-form.test.tsx:152-180` table uses the message `message for <code>` and focuses by code.
7. Pass. `api.test.ts:298-312` goes through the route handlers and checks the full body. `expectError` checks the status.
8. **Fail.** The test is correct (`create-room-form.test.tsx:348-349`, and the accessible-name query in `createButton()`), but the loader is invisible on the teal button (finding 1).
9. Pass. `create-room-form.test.tsx:773/:815/:902`; the failure lines are unchanged.
10. Pass. `create-room-form.test.tsx:193-210` covers the cycle, card removal, and server versus client. The inspection showed "Name a US state", "Name a pizza topping", "Name a sea creature" at both widths.
11. **Fail.** The focus table does not run with the custom labels (finding 3). The other clauses pass (`confirm-action.test.tsx:52-70`).
12. Pass. `host-controls.test.tsx` covers End game and End game early with "Yes, end it" and "Never mind". `player-list.test.tsx:146-147` covers Remove. `e2e/confirm-action-focus.spec.ts` queries were updated (implementer ran it: passed).
13. Pass. `host-controls.test.tsx:130` uses `MIN_PLAYERS_TO_START` with both rows, and the existing button-name table is unchanged.
14. Pass. `how-to-play.test.tsx:30-35` and `layout.test.ts`. The PR-body quote is tech-lead's step; the implementer's report carries both lines.
15. Pass. README `## Tone` was read against mockup lines 291-320.
    - The five rules and the do/don't table match the mockup. Rule 2 is reworded to the ticket's remove/end/delete exception.
    - The drinking rule and the in-game-copy scope sentence are present.
    - No copy outside the tone guide is quoted.
16. Pass, judged by reading the spec and the implementer's run: 5 passed, with mutation rows for every step. Finding 4 is about the test's name, not the criterion.
17. Unverified. I ran no unit or e2e suites (review runs no tests). The implementer reports `npm test` green (1757 passed). The one existing-test edit beyond strings and queries is finding 2. The deletion in `player-list.test.tsx` is in the notes.
18. Unverified for build and `test:e2e` (not run by review). `npm run lint && npm run typecheck` pass in my scratch.
19. Pass. See Invariants.

## Invariants touched

- No answer shown before the reveal: holds. Only static copy and labels changed, and no answer data is read.
- One server-side matching function: holds. Untouched.
- Room password gates the room: holds. `joinRoom` changed only two message strings, and the `verifyPassword` check, the codes, and the statuses are unchanged.
- Prompts stay hidden until played: holds. No payload changed.

## Mutation record check

- `mutation-items.sh` over the full range (`origin/main`) prints `at d46aebd… cac44c99f2d04043`, the same hash as implementer report 5. No acceptance-test report exists for this ticket.
- Every printed item has a row whose failing line is the item's own.

## UI inspection

- Setup: served the task checkout with `npm run dev` on port 3217 (store env blanked to in-memory) and ran `inspect.cjs` at 375 and 1280 px.
- Loaded:
  - raw HTML and the no-JS render of `/r/<id>` (the Suspense fallback);
  - `/r/short` (not found);
  - the join form with the `wrong_password` error and with the `name_taken` error;
  - the removed notice after a host API remove;
  - the host lobby with one player (too-few line), with the Remove pair open;
  - the answering round with the End game pair open;
  - the client loading line (session seeded, state request held);
  - the create form with three cards, and the create form submitting.
- Overflow, overlap, mid-word wrap: none in any state, and no horizontal scroll.
- Computed-style check of the submitting Create button: bubble border equals the button background (finding 1).
- Screenshots read: `removed-375`, `host-end-open-375`, `host-remove-open-375`, `join-name-taken-375`, `notfound-375`, `loading-375`, and both `create-submitting` screenshots, plus the zoomed `create-button-light`. Apart from finding 1, all look right.
- Server stopped (port free).

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## Non-blocking notes

- `player-list.test.tsx:158-161`: the diff deletes the pre-existing `expect(named("Cancel")).toBeNull()`. It was the last assertion after close, and `remove("Bob")` not null at :160 fails first for any break that leaves the pair open, because the component swaps trigger and pair. So no break fails it on its own line, and common.md's mutation rule deletes it. Accepted; recorded here because Scope 11 lists only string and query edits.
- `create-room-form.tsx:497`: each card's answers placeholder is still "New York / California". Under the new placeholders "Name a pizza topping" and "Name a sea creature" that example reads oddly (visible in `create-form-375.png`). This is outside this ticket's copy list; a candidate for a follow-up.
- `summary-view.tsx:15`: `aria-label="Drinks per player"` names drinking outside an "N drinks" count, against the new README Tone rule. The report-card copy belongs to the M5.5 ticket, so it is out of scope here.
- `src/app/r/[roomId]/page.tsx:3` imports `LOADING_LABEL` from a `"use client"` module into a server component. In RSC it becomes a client reference. The inspection confirmed it renders as the text in the served HTML, so nothing is broken. A later move to a non-client module would avoid the reference.
- The implementer's out-of-scope finding stands: `aria-label="Join"` with the visible text "Dive in" breaks WCAG 2.5.3 (label in name). The owner decided it (B1); it is a backlog candidate.

## Coverage

- Files reviewed: all 24 in the diff.
  - Production: `layout.tsx`, `r/[roomId]/page.tsx`, `create-room-form.tsx`, `how-to-play.tsx`, `confirm-action.tsx`, `host-controls.tsx`, `join-form.tsx`, `player-list.tsx`, `room-screen.tsx`, `service.ts`, `README.md`.
  - Tests: the 10 unit tests and 3 e2e specs.
- Read for context: `bubble-loader.tsx`, `session.ts`, `e2e/helpers.ts`, `playwright.config.ts`, `globals.css` tokens, design/M5.md, and mockup lines 285-320.
- Sources checked: INVARIANTS.md (four entries), spec-checklist.md (all items), and REPO.md `## Review checklist`.
  - Every diff: `metadata` and `Suspense` use are unchanged in shape, and the Suspense boundary still wraps the dynamic `params` read.
  - Changed `"use client"` files import only client-safe modules.
  - App UI: no new game state.
  - Shared code: no `next.config.ts` change.
- No REVIEW.md, and LESSONS.md has no entries.
- Lint and typecheck were run in the scratch: clean.
- Not run (by design): unit, build, and e2e suites.

## Required fixes

- [ ] src/components/create-room-form.tsx:535 - Make the submitting Create button's bubbles visible on the teal button without changing `BubbleLoader`'s `{}` contract, e.g. wrap the loader as `<span className="[&_i]:border-current"><BubbleLoader /></span>` (or add `[&_i]:border-current` to the button's className) so the bubbles take the button's `text-bg` color; today their border equals the button background (rgb(143, 227, 214)) in both themes.
- [ ] src/components/room/host-controls.test.tsx:266 - Restore the deleted pre-existing assertion right after `close();` as `expect(named("Yes, end it")).toBeNull();`, and record its mutation row: break `cancel()` in confirm-action.tsx:36 by dropping `setOpen(false)`; the restored line fails first ("Yes, end it" present before close at :264, expected null after).
- [ ] src/components/room/confirm-action.test.tsx:82 - Run the existing `ConfirmAction focus` table with custom labels: add a labels column (`undefined` and `{ confirmLabel: "Yes", cancelLabel: "Never mind" }`) over all four Cancel/Escape × subject rows, querying `named(cancelLabel ?? "Cancel")` and `named(confirmLabel ?? "Confirm")` (the subject Escape row keeps `/^Confirm/`), delete the separate test at :72-79, and record mutation rows for the new rows.
- [ ] e2e/look-copy.spec.ts:52 - Rename the test to "the removed notice shows with the join form and fits both themes" (or keep the name and add a bounding-box assertion that the notice's y is less than the Room password field's y, which fails if room-screen.tsx renders the notice after `<JoinForm>`), and update its mutation row.

## Verdict

verdict: REQUEST_CHANGES
tip: d46aebd9700e914f58bda6abf9ed4298d6e72639
text-only: no
