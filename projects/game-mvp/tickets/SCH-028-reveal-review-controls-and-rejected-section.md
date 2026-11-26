# SCH-028: Add the host's review controls and the Rejected section to the reveal

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M2
- **Priority**: medium
- **Risk**: standard
- **Invariants**: One server-side matching function; No answer shown before the reveal; Prompts stay hidden until played; Room password gates the room
- **Unverified assumptions**: a `POST` to `/api/rooms/<id>/review` before the review route exists gets a Next.js 404 whose body is not the API error shape (an HTML page or another non-matching body), so the client `request` helper turns it into `network_error`; the tests mock `reviewRound` and never reach the real routing
- **LOC estimate**: 260 (`src/components/room/reveal-view.tsx`: the Rejected run and section, the select toggles, the Merge, Split, Reject and Undo buttons, the Escape listener and their request handling; a small new component file for the review controls if the implementer splits it; UI logic only, tests excluded). One unit: every control shares one selection and one in-flight state.
- **Depends on**: SCH-025
- **On merge**: none
- **Source**: M2 criterion M2.2; design/M2.md ("Reviewed reveal", "Review edits", UI table row "Reveal", Defaults "Rejected placement" and "Undo while revealed"); plans/M2.md outline E, design question 1 settled as proposed (SCH-025 adds `RevealEntry.merged`); owner answer to Q28 (ship the controls before the server side; they fail until it lands)

## Context

The host can now merge answers into one schooled group and reject answers, but only through the `reviewRound` client call that SCH-025 adds and the reviewed reveal and `/review` route that SCH-027 adds; nothing in the UI lets the host do it. This ticket adds the host's controls to `RevealView` and the "Rejected" section every phone sees, and by the owner's decision it may merge before SCH-027, so until the route exists every review tap must fail as a shown, retryable error that leaves the reveal and the Next prompt button working. It guards "One server-side matching function": the client sends group numbers and player ids exactly as the server's reveal gave them and never compares, normalizes or merges answers itself.

## Scope

SCH-022 and SCH-023 are integrated: `RevealEntry.heading`, `RevealEntry.phrase`, the section markup (one section per schooled run with a heading element, the phrase line, the names, the schooled marker once, the heading fallback to the run's first `answer`) are read at `origin/main`. Names from SCH-025 (not integrated) are its end state, used exactly: `RevealEntry.rejected`, `RevealEntry.merged`, `ReviewOp` (in `src/lib/game/schemas.ts`, a `merge` op with `groups`, a `split` op with `group`, `reject` and `unreject` ops with `playerId`) and the client `reviewRound(roomId, session, { roundIndex, op })` in `src/lib/client/api.ts` returning `ApiResult<RoomView>`. In the reviewed reveal (served once SCH-027 lands) an entry's `group` is its cluster number, a rejected entry has `group` null, `schooled` true and `rejected` true and its own phrase, and the order is schooled sections, unschooled rows, the no-answer run, then rejected entries.

- `src/components/room/reveal-view.tsx`:
  - `groupRuns` / `sameRun` keep their rule (neighbours with one server-assigned group, or all with no answer, in the server's order) and also put every rejected entry (`rejected` true) in the one run of rejected entries, never with a no-answer run or an unschooled row, whatever its `group`. Today `sameRun` compares only `answer` nullness and `group`, so a rejected entry would be taken for a schooled answered group.
  - The rejected run renders as one section after the no-answer section: a client-text heading naming it "Rejected", the run's `phrase` once under it (as the other sections show their phrase; absent phrase shows nothing and no placeholder), and per name the player's name and their `answer` struck through. Use the semantic strike-through element (`del`) for the answer so the state is visible without a stylesheet. The schooled marker appears once on the section like the no-answer section, since a rejected answer still costs a drink (`schooled` true).
  - Host review controls, rendered only when `view.viewer.role` is `host` and `view.phase` is `revealed` and `view.round` is non-null (never for a player, never in `ended`, because the review is editable only while revealed; the request carries `roundIndex: view.round.index`):
    - a select toggle (native `button` with `aria-pressed`) on every schooled answered section and on every unschooled answered row, identified by the section's `group`; none on the no-answer section or the rejected section. Selecting is local state: a set of group numbers.
    - "Merge", enabled only when 2 or more groups are selected; it sends the `merge` op with the selected group numbers (each once).
    - "Split" on a section whose entries carry `merged` and only there (not on an unmerged schooled section, an unschooled row, the no-answer section or the rejected section); it sends the `split` op with that section's `group`.
    - "Reject" on each answered, not-rejected name (names in schooled answered sections and unschooled rows; not on no-answer names); it sends the `reject` op with the player's id.
    - "Undo" on each rejected name; it sends the `unreject` op with the player's id.
    - Each control's accessible name identifies its target (the section's heading or the player's name), so tests and screen readers can tell controls apart. Wording of the labels beyond the four names above is left to the implementer. Controls are native buttons in reading order.
  - Request handling, shared by every control (follow `AdvanceButton` in `host-controls.tsx`, including the `useMounted` guard for a result that arrives after unmount):
    - While a request is in flight every review control is disabled and a second request cannot start. The Next prompt / End game button (`HostControls`) is not disabled by a review request; a race between them is resolved by the server's `stale_state`.
    - On success, `applyView(result.data)` and the selection is cleared (cluster numbers may have changed).
    - On `stale_state`, `refresh()` and the selection is cleared.
    - On `invalid_request`, an inline error (`role="alert"`) shows the error's message, `refresh()` is called, and the selection is cleared.
    - On `network_error`: an inline error shows a client text saying the review edit was not saved and can be tried again (wording left to the implementer), not the result's message, because that message is a transport or JSON-parse detail (before SCH-027 lands, every review request ends here: the missing route's 404 is not the API error shape); the controls re-enable, the selection is kept, `refresh()` is not called, and the reveal and the Next prompt / End game button stay as they were.
    - On any other error (for example `store_unavailable`, `not_host`) an inline error shows the error's message, the controls re-enable and the selection is kept.
    - The inline error clears when the next review request starts.
    - A selected group that no longer appears as a selectable section or row in the current view (another tab's edit, a poll) is dropped from the selection, so Merge never sends a group the view does not show.
    - Pressing Escape clears the selection: a `keydown` listener on `document`, added while the host's review controls are rendered and removed when they unmount, so the key works wherever focus is on the page.
    - The selection and the error reset when the round index changes.
  - The client never normalizes, compares or merges answers, never imports the server-only review module (new in SCH-025) or the phrase module `src/lib/game/phrases.ts` (import only the `ReviewOp` type from `schemas.ts`), and never changes the order the server gave.
  - No feature flag, hiding rule or route check gates the controls on whether the server side has landed: they render on the conditions above from the day this merges (owner decision).
- Existing tests: a test of the changed behavior gets the new expected value; any other test keeps its expected values. Found by search, as examples:
  - `src/components/room/reveal-view.test.tsx`:
    - The "RevealView role" table reads `screen.queryByRole("button")`, which throws when a host in `revealed` now has several buttons; the revealed-host row asserts the "Next prompt" button by name instead, and the player and ended rows keep their expectations (a player and the ended phase show no review control).
    - Every test that renders the host's view and reads a row's or a name's whole `textContent` keeps its expected values and reads the name and answer elements instead of the whole row or `li` (so the text of a toggle or a Reject button in the row is not part of the value), staying on the host view so it also proves the controls leave the sections unchanged. Examples: "renders one section per schooled group..." (`sectionNames(tacos)` expecting `["Zoe","Ann"]`, and `tacos.textContent` not matching `/tacos|Taco/`, which must still hold with the controls' labels in the section), "renders an unschooled entry as name and answer..." (`ol > li` textContent `"MiaPizza"` and `"BobPIZZA"`), and "shows each group's server phrase once..." (the same `sectionNames(tacos)` and row reads). The `sectionNames` helper may change for this; the no-answer tests that use it keep their expected values.
    - Its `vi.mock("@/lib/client/api", ...)` factory lists only `advanceRoom`; add `reviewRound` where a test calls it. Reveal fixtures hand-built there gain `rejected` or `merged` only in the new tests.
  - `src/components/room/room-screen.test.tsx`: its `@/lib/client/api` mock factory lists `joinRoom`, `advanceRoom`, `submitAnswer`; add `reviewRound` if a test there reaches a control. The assertions on `Schooled!` counts, the "Next prompt" or "End game" button (matched by name) and no button in `ended` stay.
  - `src/components/room/host-controls.test.tsx`, `round-view.test.tsx`, `lobby-view.test.tsx`: the search found none that depend on this change.
- Docs and comments: `README.md` and `AGENTS.md` do not describe the reveal or the host's review and the repo has no `docs/` (searched); nothing to fix in the code repo. The `RevealView` row of the M1 design doc in the state dir is updated by the manager after merge (SCH-022 already lists it); no `On merge` line.

**Out of scope:** the server side (`applyReview`, `nextReview`, the service `reviewRound`, the `/review` route, `RoomDoc.review`; SCH-025 and SCH-027), hiding or flagging the controls until the route exists (the owner chose to ship them failing), drinks anywhere other than the schooled marker already on a section (`PlayerList` and the summary come later), phrase lists, a confirmation dialog for review edits (the design: they are undoable), a general undo stack, fuzzy suggested merges, editing a past round, disabling Next prompt during a review request, the End and Skip controls, and the layout of the player list.

## Diagrams

Single-component change outside the core control loop; no diagram required. (The component sends one request per tap; the state machine and swap loop are SCH-027's.)

## Acceptance criteria

- [ ] Role and phase gating: a host in `revealed` sees the select toggles, Merge, Split (where it applies), Reject and Undo; a player in `revealed` and a host or player in `ended` see none of them (a test asserts the host's controls are present first, then absent for each other case), and a player still sees the same sections and the Rejected section.
- [ ] (respec 1) Select and Merge: the select toggle appears on each schooled answered section and each unschooled row, and on neither the no-answer nor the rejected section; Merge is disabled with 0 or 1 selected and enabled with 2 or more; selecting two groups and pressing Merge calls `reviewRound` once with `roundIndex` equal to the round's index and the `merge` op listing exactly the two selected group numbers; a test fails if Merge is enabled at one selection or the op carries player ids, heading text or a client-computed value.
- [ ] Split only on a merged section: a section whose entries carry `merged` shows Split and pressing it sends the `split` op with that section's `group`; an unmerged schooled section, an unschooled row, the no-answer section and the rejected section show none; a test with one merged and one unmerged schooled section fails if Split shows on both.
- [ ] Reject and Undo: Reject shows on every answered, not-rejected name (schooled sections and unschooled rows) and not on a no-answer name or a rejected name; pressing it sends the `reject` op with that player's id; Undo shows on each rejected name only and sends the `unreject` op with that player's id; a test with two names in one section fails if both send the same id.
- [ ] Rejected section: entries with `rejected` render in one section after the no-answer section, headed by a client text naming it Rejected, even when their `group` is null and their `answer` is non-null; two rejected players that arrive from different raw groups are in the one section; the section's phrase (a string not on any phrase list, taken from the entries) appears once and not per name; each name shows its answer inside a `del` element; the schooled marker appears once on the section; an entry list with no rejected entry renders no Rejected section; a reveal whose rejected entries lack `phrase` renders no phrase text and no placeholder. A test fails if a rejected entry is grouped into the no-answer section, into an unschooled row, or into a schooled section.
- [ ] In-flight: while a request is pending, every review control is disabled and a second tap sends no second request; after the result they re-enable on an error. A test holds the request open, asserts the controls are enabled before it and disabled during it, and fails if any single control stays enabled.
- [ ] Results: on success `applyView` receives the returned view and the selection is empty (Merge disabled, no toggle pressed); on `stale_state` `refresh` is called and the selection is empty; on `invalid_request` an alert shows the error's message, `refresh` is called and the selection is empty; on another server error code (for example `store_unavailable`) an alert shows the error's message and the selection is kept. A test per code fails if the selection survives a stale or invalid result or is cleared on a kept-selection code.
- [ ] (respec 1) Failing before the route exists: with `reviewRound` resolving `network_error` (the result every review tap gets until the review route lands), a tap on Merge, Reject and a select-then-Merge each show an alert with the client's not-saved text, not the result's message (the test's mocked message is a distinctive string and the test fails if it appears); the controls re-enable and the selection is kept; `refresh` and `applyView` are not called; the reveal's sections and the Next prompt button are still rendered and Next prompt is still enabled. A second tap after the failure sends a second request and the alert clears when it starts.
- [ ] A selected group that disappears from the view (a re-render with a view where that group is gone) is dropped from the selection: a test selects two groups, re-renders without one, and asserts Merge is disabled and no request is sent with the missing group.
- [ ] (respec 1) Escape clears the selection wherever focus is: a test selects a section, asserts it is pressed, fires Escape on `document` (not on the toggle), and asserts nothing is pressed and Merge is disabled; after the controls unmount a later Escape does not throw or reach them; moving to another round index resets the selection and a shown error.
- [ ] The client does not decide sameness: no code in `reveal-view.tsx` (or a file it adds) compares, normalizes or merges answer text, reorders the entries, or imports a server-only module; the existing import test that loads the module with `server-only` throwing keeps passing and covers the new imports (a test fails if a server-only module is imported).
- [ ] The existing section, heading, phrase and no-answer behavior is unchanged for a player's view and for a host's view of a reveal with no review: a reveal with no `rejected` or `merged` entry renders the same sections, names and markers as before this ticket, apart from the host's added controls.
- [ ] (respec 1) Pre-existing tests keep their expected values except the ones Scope names (the revealed-host row of the role table, the host-view tests that read whole-row text and now read the name and answer elements, mock factories); the implementer lists every test it edits.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-26

- Underspecified: whether the controls wait for the server side (owner answer: ship them first, failing until SCH-027's route lands), what the host sees in that window, where Escape is heard, and the host-view tests in `reveal-view.test.tsx` that read whole-row text the new controls change; the Select and Merge criterion also read as requiring toggles on the no-answer and rejected sections.
- Changed: Depends on stays SCH-025 only; `network_error` now shows a client not-saved text and keeps the selection, with a criterion for the pre-route failure; Escape is a `document` keydown listener; the whole-row-text tests are named as a rule; SCH-022 and SCH-023 are read at `origin/main` (integrated); Unverified assumptions names the missing route's 404.
- No branch work exists yet.

## Rework 1 - 2026-11-26 (review)

Gate: review, REQUEST CHANGES at tip a1fa2374e0e4c045d24aed10259fcf24641150a2. Report: reports/SCH-028-review-6.md. All findings are in `review-controls.tsx` and `reveal-view.test.tsx`.

### Findings

- `review-controls.tsx:12-13,128-141`: a selected toggle looks the same as an unselected one (`aria-pressed` set, but no pressed style and the text is "Select" either way).
- `reveal-view.test.tsx` review fixture: group numbers 0/1/2 equal each run's list position, so a client that sent the run index would pass the Merge, Split and drop tests.
- `reveal-view.test.tsx` rejected-section fixture: no test fails if a rejected entry is grouped into a schooled section or unschooled row (changing `reveal-view.tsx:15` to `if (a.rejected && b.rejected) return true;` passes).
- `reveal-view.test.tsx`: no failing break exists for the "keeps Next prompt enabled" test, the network_error test's still-shown-reveal and Next-prompt-enabled checks, and the player's Rejected-heading check in the gating test.
- `reveal-view.test.tsx` Escape-unmount test: the `not.toThrow()` check cannot fail.
- `reveal-view.test.tsx`: five tests repeat the same render-and-select-two-groups setup.

### Required fixes

- [x] Give a selected toggle a pressed style and "Selected" text (unselected stays "Select"); a test asserts the text.
- [x] Change the review fixture's group numbers to values unequal to list positions (for example 3/5/8) so a client sending the run index fails the Merge, Split and drop tests.
- [x] Add a rejected-section fixture where a rejected entry sits next to an entry with the same group, so grouping a rejected entry into a schooled section or unschooled row fails a test.
- [x] Make each of the three unmutated assertions listed above fail under a break (run and record it), or delete the assertion.
- [x] Delete the `not.toThrow()` check in the Escape-unmount test.
- [x] Extract the repeated setup into a `renderWithTwoSelected` helper.

## Rework 2 - 2026-11-26 (review)

Gate: review, REQUEST CHANGES at tip 264c986b72c2a7369641bac91004a809d6a39b8d. Report: reports/SCH-028-review-8.md. Rework 1's six fixes all landed; the findings are test-record gaps in tests rework 1 added.

### Findings

- `reveal-view.test.tsx:228-230` (table "does not group a rejected entry into %s that has the same group"): line 230 (`not.toContain(neighbour.name)`) cannot fail under any single break; lines 228 and 229 have no recorded failing break.
- `reveal-view.test.tsx:336`: the `textContent` "Select" check before the click has no failing break in the record (the recorded constant-"Select" break fails line 339 instead).

### Required fixes

- [x] Delete line 230 (or add rows where the rejected entry comes first so it can fail).
- [x] Record a failing break for line 228 (swap the name `<span>` and the `<del>` at `reveal-view.tsx:51-52`) and for line 229 (drop the name text at `reveal-view.tsx:105` for the schooled row and `:119` for the unschooled row); delete any assertion no break fails.
- [x] Record a failing break for the line 336 check (constant "Selected" at `review-controls.tsx:142`), or delete the check.
