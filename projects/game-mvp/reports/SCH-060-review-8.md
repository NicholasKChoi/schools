# SCH-060 review 8

- Ticket: SCH-060 (voice pass), Type Feature, risk standard. Full re-review after Rework 1 (review 6 bounced d46aebd).
- Branch `sch-060-voice-pass`, tip 5da3a3751f26f38c34b05257ba57a55f4d539993.
- Base `origin/main`. Reviewed `git diff origin/main...HEAD` (24 files) in full, plus the rework delta `d46aebd..5da3a37` (4 files).

## Rework 1 Required fixes

1. `create-room-form.tsx:531` bubbles visible: done. The button's className gains `[&_i]:border-current`. The inspection measured the bubble border as the button's text color in every state: `rgb(31, 58, 50)` (light) and `rgb(22, 29, 31)` (dark), on background `rgb(143, 227, 214)`. Screenshots `create-button-375-light.png` and `create-button-375-dark.png` show three dark bubbles before "Filling the tank…". The implementer used the className variant, not the span wrapper, because the span broke `create-room-form.test.tsx:349` (first child `aria-hidden`). The fix offered both variants, so this is fine.
2. `host-controls.test.tsx:268` restored: done, as `expect(named("Yes, end it")).toBeNull();` right after `close();`. The mutation row (drop `setOpen(false)` in `cancel()`) fails at :268, per implementer report 7.
3. `confirm-action.test.tsx` focus table: done.
   - The table has 8 rows: Cancel and Escape, each with and without a subject, each under default and custom labels.
   - Queries: `named(cancelLabel ?? "Cancel")` and `named(confirmLabel ?? "Confirm")`. The subject Escape row keeps `/^Confirm/`.
   - The separate test is deleted.
   - Every row has a failing break in report 7.
4. `look-copy.spec.ts:52` rename: done, as "the removed notice shows with the join form and fits both themes". Rows for :68 and :71 are in report 7.

## Blocking findings

1. `src/components/room/confirm-action.tsx:16` - contract (text) - The doc comment the diff adds says the open Confirm button's accessible name "still comes from `label` and `subject`".
   - What the code does: that holds only when `subject` is set (`aria-label={subject === undefined ? undefined : ...}` at :65). Without a subject, the button has no `aria-label`, so its accessible name is the `confirmLabel` text. Examples: the End game pair, named "Yes, end it" (`host-controls.test.tsx:232`), and `confirm-action.test.tsx:62` ("without a subject the custom texts are the buttons' names").
   - The implementer's Doc claims list (report 5) says the same: "True when a `subject` is set". The comment itself does not.
   - Why it matters: an added comment that the code contradicts is always blocking. A reader would expect End game's Confirm button to be named "Confirm end game", and would write a query or an aria change on that basis.
   - Direction: replace the line's comment with exactly this text (keep the two-space indent):
     /** Visible text of the open Confirm button. With a `subject`, its accessible name still comes from `label` and `subject`; without one, this text is the name. */
   - Facts kept: it is the visible text of the open Confirm button; the accessible name comes from `label` and `subject`. That second fact is now limited to the case where it is true, which was the defect.

## Acceptance criteria

1. Pass.
   - Both loading sites render `LoadingStatus` with `LOADING_LABEL`.
   - Tests: `room-screen.test.tsx:162`, :170-171 (SSR) and `page.test.tsx:15-16`.
   - `page.tsx` is unchanged since review 6, whose served-HTML check showed the fallback `<p role="status">` with the bubbles and the label.
2. Pass. `room-screen.test.tsx:279/:286` (banner over a view) and :294 (no view yet).
3. Pass.
   - Tests: `room-screen.test.tsx:88`, :97, and the `room_not_found` table row; `look-copy.spec.ts:23/:26`.
   - The inspection showed the heading and home link at 375 and 1280 px.
4. Pass. `room-screen.test.tsx:243` (full text), :247-248 (order), :257 (gone after rejoin).
5. Pass. `join-form.test.tsx:105-116` queries by the name "Join" in both states and reads the text. The no-`aria-label` break fails at :110.
6. Pass. The existing `join-form.test.tsx` code table still focuses by `code` with the message `message for <code>`.
7. Pass. `api.test.ts:298-312` runs through the route handlers and checks the full body; `expectError` checks the status.
8. Pass.
   - Tests: `create-room-form.test.tsx:348-349`, and `createButton()` queries by name, so the loader is not read as part of the name.
   - The bubbles are now visible on the teal button (Required fix 1).
9. Pass. `create-room-form.test.tsx:773/:815/:902`; the two failure lines are unchanged.
10. Pass.
    - Tests: `create-room-form.test.tsx:193-210` (the cycle, card removal, server render against client render).
    - The inspection showed "Name a US state", "Name a pizza topping", "Name a sea creature" at both widths.
11. Pass. `confirm-action.test.tsx:52-70` covers the custom labels with and without a subject; the 8-row focus table (:73-97) runs Cancel and Escape with the custom labels.
12. Pass.
    - Unit tests: `host-controls.test.tsx` (End game and End game early with "Yes, end it" and "Never mind"; the close path is restored at :268) and `player-list.test.tsx:146-147`.
    - `e2e/confirm-action-focus.spec.ts` queries updated (implementer ran it).
    - The inspection showed "Remove them" and "Never mind" at both widths.
13. Pass. `host-controls.test.tsx:130` uses `MIN_PLAYERS_TO_START`, with both rows.
14. Pass. Tests: `how-to-play.test.tsx:30-35` and `layout.test.ts`. Implementer report 5 carries the two lines the PR body must quote (tech-lead's step).
15. Pass. README `## Tone` is unchanged since review 6, which read it against the mockup's tone guide: the five rules, the do/don't table, the pun-cap exceptions, the drinking rule, and the in-game-copy scope sentence.
16. Pass, judged by reading the spec and the implementer's runs:
    - Report 5: 5 passed.
    - Report 7: the renamed removed-notice test passed at this tip.
17. Unverified for the suites, which review does not run.
    - The implementer reports `npm test` green at this tip: 1760 passed.
    - Existing-test edits are string and query edits, plus the restored assertion.
    - The `player-list.test.tsx` deletion is accepted (see notes).
18. Unverified for build, unit, and e2e. I ran `npm run lint && npm run typecheck` in the scratch: clean. The implementer reports `npm run build` passed.
19. Pass (see Invariants).

## Invariants touched

- No answer shown before the reveal: holds. Copy and labels only; no answer data is read.
- One server-side matching function: holds. Untouched.
- Room password gates the room: holds. `joinRoom` changes only two message strings. `verifyPassword`, the codes, and the statuses are unchanged.
- Prompts stay hidden until played: holds. No payload changes.

## Mutation record check

- `mutation-items.sh` over the full range (`origin/main`) printed `at 5da3a3751f26f38c34b05257ba57a55f4d539993 fcf2cf55e1c98b30`, the line quoted in implementer report 7. The hashes are equal. No acceptance-test report exists for this ticket.
- Every printed item has a row whose failing line is the item's own:
  - Report 7 covers `confirm-action.test.tsx:96` (all 8 rows), `host-controls.test.tsx:268`, and `look-copy.spec.ts:52/:68/:71`.
  - Report 5 covers the rest. Its `host-controls.test.tsx` rows :276, :280, and :291 are now :277, :281, and :292: the restored line shifted them by one, and their content is unchanged.

## UI inspection

- Setup:
  - Served the task checkout with `npm run dev` on port 3291, store env blanked to in-memory.
  - Ran `inspect.cjs` at 375 and 1280 px, each in the light and dark color schemes.
  - Server stopped; port free.
- Loaded:
  - `/r/short` (not found);
  - the join form with the `wrong_password` error;
  - the host lobby with one player (the too-few line), then with the Remove pair open;
  - the create form with three cards;
  - the create form submitting, with `/api/rooms` held.
- Overflow, overlap, horizontal scroll: none in any state.
- Mid-word wrap: one flag only, on the lobby's room-link URL at 375 px (`…/r/vxpdjtetk` / `y`). That element is not in this diff (see notes).
- Computed styles of the submitting Create button: bubbles `rgb(31, 58, 50)` (light) and `rgb(22, 29, 31)` (dark), both equal to the button's text color, on `rgb(143, 227, 214)`. The first child is `aria-hidden="true"`.
- Screenshots read: `create-button-375-light`, `create-button-375-dark`, `host-remove-open-375-light`, `join-wrong-375-light`, `notfound-375-dark`, `create-submitting-375-light`. All look right.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## Non-blocking notes

- `player-list.test.tsx:158-161`: the diff deletes the pre-existing `expect(named("Cancel")).toBeNull()`. Kept from review 6: `remove("Bob")` not null fails first for any break that leaves the pair open, so no break fails the deleted line on its own.
- `create-room-form.tsx:497`: the answers placeholder "New York / California" reads oddly under "Name a pizza topping" and "Name a sea creature". This is outside this ticket's copy list; a follow-up candidate.
- `summary-view.tsx:15`: `aria-label="Drinks per player"` breaks the new Tone drinking rule. The report-card copy belongs to the M5.5 ticket.
- `src/app/r/[roomId]/page.tsx:3` imports the `LOADING_LABEL` string from a `"use client"` module into a server component. It renders correctly (served HTML, review 6), but a non-client home for the constant would avoid the client reference.
- `aria-label="Join"` with visible "Dive in" breaks WCAG 2.5.3 (label in name). The owner decided it (B1); a backlog candidate.
- Out of scope, pre-existing: the lobby's room-link box breaks the URL mid-word at 375 px (`host-remove-open-375-light.png`). It is a long localhost URL and the lobby view is not in this diff.
- `[&_i]:border-current` has no automated check (jsdom computes no Tailwind styles). The inspection above confirms it.

## Coverage

- Files reviewed: all 24 in the diff.
  - Production: `layout.tsx`, `r/[roomId]/page.tsx`, `create-room-form.tsx`, `how-to-play.tsx`, `confirm-action.tsx`, `host-controls.tsx`, `join-form.tsx`, `player-list.tsx`, `room-screen.tsx`, `service.ts`, `README.md`.
  - Tests: the 10 unit test files and the 3 e2e specs.
- Read for context: `bubble-loader.tsx`, `e2e/helpers.ts`, `playwright.config.ts`, design/M5.md (Contracts, Defaults), implementer reports 5 and 7, review 6.
- Sources checked: INVARIANTS.md (four entries), spec-checklist.md (all items), and REPO.md `## Review checklist`.
  - Every diff: the Suspense boundary still wraps the dynamic `params` read, and `metadata` keeps its shape.
  - The changed `"use client"` files import only client-safe modules.
  - App UI: no new game state and no answer comparison.
  - Shared code: no `next.config.ts` change.
- LESSONS.md has no entries, and there is no REVIEW.md.
- Not run (by design): unit, build, and e2e suites.

## Required fixes

- [ ] src/components/room/confirm-action.tsx:16 - (text) Replace the `confirmLabel` doc comment with exactly:
  /** Visible text of the open Confirm button. With a `subject`, its accessible name still comes from `label` and `subject`; without one, this text is the name. */

## Verdict

verdict: REQUEST_CHANGES
tip: 5da3a3751f26f38c34b05257ba57a55f4d539993
text-only: yes
