# SCH-028: Add the host's review controls and the Rejected section to the reveal

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M2
- **Priority**: medium
- **Risk**: standard
- **Invariants**: One server-side matching function; No answer shown before the reveal; Prompts stay hidden until played; Room password gates the room
- **Unverified assumptions**: none
- **LOC estimate**: 250 (`src/components/room/reveal-view.tsx`: the Rejected run and section, the select toggles, the Merge, Split, Reject and Undo buttons and their request handling; a small new component file for the review controls if the implementer splits it; UI logic only, tests excluded). One unit: every control shares one selection and one in-flight state.
- **Depends on**: SCH-025
- **On merge**: none
- **Source**: M2 criterion M2.2; design/M2.md ("Reviewed reveal", "Review edits", UI table row "Reveal", Defaults "Rejected placement" and "Undo while revealed"); plans/M2.md outline E, design question 1 settled as proposed (SCH-025 adds `RevealEntry.merged`)

## Context

The host can now merge answers into one schooled group and reject answers, but only through the `reviewRound` client call and the reviewed reveal that SCH-025 and the later service ticket supply; nothing in the UI lets the host do it. This ticket adds the host's controls to `RevealView` and the "Rejected" section every phone sees. It guards "One server-side matching function": the client sends group numbers and player ids exactly as the server's reveal gave them and never compares, normalizes or merges answers itself.

## Scope

Names from SCH-022, SCH-023 and SCH-025 (none integrated yet) are their end state, used exactly: `RevealEntry.heading` and the section markup (one section per schooled run with a heading element, the names, the schooled marker once, and the heading fallback to the run's first `answer`) from SCH-022; `RevealEntry.phrase` and the phrase line inside a section from SCH-023; `RevealEntry.rejected`, `RevealEntry.merged`, `ReviewOp` (in `src/lib/game/schemas.ts`, a `merge` op with `groups`, a `split` op with `group`, `reject` and `unreject` ops with `playerId`) and the client `reviewRound(roomId, session, { roundIndex, op })` returning `ApiResult<RoomView>` from SCH-025. In the reviewed reveal an entry's `group` is its cluster number, a rejected entry has `group` null, `schooled` true and `rejected` true and its own phrase, and the order is schooled sections, unschooled rows, the no-answer run, then rejected entries.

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
    - While a request is in flight every review control is disabled and a second request cannot start.
    - On success, `applyView(result.data)` and the selection is cleared (cluster numbers may have changed).
    - On `stale_state`, `refresh()` and the selection is cleared.
    - On `invalid_request`, an inline error (`role="alert"`) shows the error's message, `refresh()` is called, and the selection is cleared.
    - On any other error (for example `network_error`, `store_unavailable`) an inline error shows the message, the controls re-enable and the selection is kept.
    - A selected group that no longer appears as a selectable section or row in the current view (another tab's edit, a poll) is dropped from the selection, so Merge never sends a group the view does not show.
    - Pressing Escape clears the selection.
    - The selection and the error reset when the round index changes.
  - The client never normalizes, compares or merges answers, never imports the server-only review module (new in SCH-025) or the phrase module ( import only the `ReviewOp` type from `schemas.ts`), and never changes the order the server gave.
- Existing tests: a test of the changed behavior gets the new expected value; any other test keeps its assertions. Found by search, as examples:
  - `src/components/room/reveal-view.test.tsx`: the "RevealView role" table reads `screen.queryByRole("button")`, which throws when a host in `revealed` now has several buttons; the revealed-host row asserts the "Next prompt" button by name instead, and the player and ended rows keep their expectations (a player and the ended phase show no review control). Its `vi.mock("@/lib/client/api", ...)` factory lists only `advanceRoom`; add `reviewRound` where a test calls it. Reveal fixtures hand-built there gain `rejected` or `merged` only in the new tests.
  - `src/components/room/room-screen.test.tsx`: its `@/lib/client/api` mock factory lists `joinRoom`, `advanceRoom`, `submitAnswer`; add `reviewRound` if a test there reaches a control. The assertions on `Schooled!` counts and the "Next prompt" or "End game" button (matched by name) stay.
  - `src/components/room/host-controls.test.tsx`, `round-view.test.tsx`, `lobby-view.test.tsx`: the search found none that depend on this change.
- Docs and comments: `README.md` and `AGENTS.md` do not describe the reveal or the host's review and the repo has no `docs/` (searched); nothing to fix in the code repo. The `RevealView` row of the M1 design doc in the state dir is updated by the manager after merge (SCH-022 already lists it); no `On merge` line.

**Out of scope:** the server side (`applyReview`, `nextReview`, the service `reviewRound`, the `/review` route, `RoomDoc.review`; SCH-025 and a later ticket), drinks anywhere other than the schooled marker already on a section (`PlayerList` and the summary come later), phrase lists, a confirmation dialog for review edits (the design: they are undoable), a general undo stack, fuzzy suggested merges, editing a past round, the End and Skip controls, and the layout of the player list.

## Diagrams

Single-component change outside the core control loop; no diagram required. (The component sends one request per tap; the state machine and swap loop are the later service ticket's.)

## Acceptance criteria

- [ ] Role and phase gating: a host in `revealed` sees the select toggles, Merge, Split (where it applies), Reject and Undo; a player in `revealed` and a host or player in `ended` see none of them (a test asserts the host's controls are present first, then absent for each other case), and a player still sees the same sections and the Rejected section.
- [ ] Select and Merge: the select toggle appears on each schooled answered section and each unschooled row and on no-answer or rejected sections; Merge is disabled with 0 or 1 selected and enabled with 2 or more; selecting two groups and pressing Merge calls `reviewRound` once with `roundIndex` equal to the round's index and the `merge` op listing exactly the two selected group numbers; a test fails if Merge is enabled at one selection or the op carries player ids, heading text or a client-computed value.
- [ ] Split only on a merged section: a section whose entries carry `merged` shows Split and pressing it sends the `split` op with that section's `group`; an unmerged schooled section, an unschooled row, the no-answer section and the rejected section show none; a test with one merged and one unmerged schooled section fails if Split shows on both.
- [ ] Reject and Undo: Reject shows on every answered, not-rejected name (schooled sections and unschooled rows) and not on a no-answer name or a rejected name; pressing it sends the `reject` op with that player's id; Undo shows on each rejected name only and sends the `unreject` op with that player's id; a test with two names in one section fails if both send the same id.
- [ ] Rejected section: entries with `rejected` render in one section after the no-answer section, headed by a client text naming it Rejected, even when their `group` is null and their `answer` is non-null; two rejected players that arrive from different raw groups are in the one section; the section's phrase (a string not on any phrase list, taken from the entries) appears once and not per name; each name shows its answer inside a `del` element; the schooled marker appears once on the section; an entry list with no rejected entry renders no Rejected section; a reveal whose rejected entries lack `phrase` renders no phrase text and no placeholder. A test fails if a rejected entry is grouped into the no-answer section, into an unschooled row, or into a schooled section.
- [ ] In-flight: while a request is pending, every review control is disabled and a second tap sends no second request; after the result they re-enable on an error. A test holds the request open, asserts the controls are enabled before it and disabled during it, and fails if any single control stays enabled.
- [ ] Results: on success `applyView` receives the returned view and the selection is empty (Merge disabled, no toggle pressed); on `stale_state` `refresh` is called and the selection is empty; on `invalid_request` an alert shows the error's message, `refresh` is called and the selection is empty; on `network_error` an alert shows and the selection is kept. A test per code fails if the selection survives a stale or invalid result or is cleared on a network error.
- [ ] A selected group that disappears from the view (a re-render with a view where that group is gone) is dropped from the selection: a test selects two groups, re-renders without one, and asserts Merge is disabled and no request is sent with the missing group.
- [ ] Escape clears the selection (a test selects a section, asserts it is pressed, presses Escape, and asserts nothing is pressed and Merge is disabled), and moving to another round index resets the selection and a shown error.
- [ ] The client does not decide sameness: no code in `reveal-view.tsx` (or a file it adds) compares, normalizes or merges answer text, reorders the entries, or imports a server-only module; the existing import test that loads the module with `server-only` throwing keeps passing and covers the new imports (a test fails if a server-only module is imported).
- [ ] The existing section, heading, phrase and no-answer behavior of SCH-022 and SCH-023 is unchanged for a player's view and for a host's view of a reveal with no review: a reveal with no `rejected` or `merged` entry renders the same sections, names and markers as before this ticket, apart from the host's added controls.
- [ ] Pre-existing tests keep their assertions except the ones Scope names (the revealed-host row of the role table, mock factories); the implementer lists every test it edits.
- [ ] No INVARIANTS.md regressions

## Open questions

none
