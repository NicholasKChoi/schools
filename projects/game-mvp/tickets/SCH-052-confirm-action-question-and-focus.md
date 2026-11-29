# SCH-052: Give ConfirmAction trigger content, a visible question, and focus return after Cancel

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M4
- **Priority**: high
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played (all only by path match on `src/components/**`; the change renders no answers, prompts, or matching)
- **Unverified assumptions**: none
- **LOC estimate**: 25 (`confirm-action.tsx`: two optional props, a trigger ref, one focus effect; tests excluded)
- **Depends on**: none
- **On merge**: none
- **Source**: `plans/M4.md` outline E; `design/M4.md` Contracts (`ConfirmActionProps`), Behavior rules "pick"; milestone criterion M4.1 (the confirm before replacing)

## Context

The M4 pack picker needs a confirm trigger that shows its own content and asks a visible question ("Replace your prompts with <name>?"), and every `ConfirmAction` must return focus to its trigger after Cancel or Escape. Today the closed trigger button is a different element from the open pair, so after Cancel or Escape it remounts and focus falls to `body`; `ConfirmAction` also shows no visible question and always renders `label` as its trigger text.

## Scope

- `src/components/room/confirm-action.tsx`, `ConfirmAction` and `ConfirmActionProps`:
  - Add the optional props `children?: ReactNode` (trigger content, defaulting to `label`) and `question?: string` (visible text shown beside Confirm and Cancel while open; absent means today's look). Use exactly these names (the M4 design, Contracts).
  - The trigger's accessible name stays `label` (plus `subject` when given) whether or not `children` is passed, so a caller giving `children` without `subject` still gets the name `label`, not the children's text. The Confirm button's accessible name rule is unchanged.
  - After Cancel or Escape, focus returns to the trigger button, for every caller. After Confirm, focus is not moved to the trigger (the confirmed action may remove it). A confirmation closed by anything other than Cancel or Escape (a caller remounting or unmounting it, as `host-controls.tsx` does on a round or phase change) also does not move focus. Keep a ref on the trigger and focus it from an effect that runs when the state closes by Cancel or Escape; `ConfirmAction` gains no ref prop (the M4 design, Behavior rules).
  - `question` is visible text while open and is not rendered while closed. Its markup must leave Confirm, Cancel, and Escape handling working as today and keep the open pair readable on a 375 px screen (acceptance harness width); styling is the implementer's.
- Existing callers `src/components/room/host-controls.tsx` (End game) and `src/components/room/player-list.tsx` (Remove) pass no new props; their look and their tests' existing assertions stay.
- Tests:
  - New `src/components/room/confirm-action.test.tsx` (none exists): `children` is the trigger content while the accessible name stays `label` (plus `subject`); `question` is visible only while open; focus return after Cancel and Escape; no focus return after Confirm.
  - One focus-return row each in `src/components/room/host-controls.test.tsx` and `src/components/room/player-list.test.tsx` for Cancel and Escape. Extend the existing `it.each` Escape/Cancel tables there (examples: "%s closes the confirmation and sends nothing", "%s restores Remove and sends nothing") rather than copying them. In `player-list.test.tsx` the row's trigger is the one for that player, and another row's open confirmation stays open.
- Docs: a search of `README.md` and `docs/` for `ConfirmAction`, "Confirm", and "Cancel" finds nothing that describes this behavior, so no doc changes.

**Out of scope:** `PromptPackPicker` and the create form (a later ticket uses these props); a ref prop on `ConfirmAction`; any change to what Confirm does or to when the confirmation closes; styling of existing callers.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] With `children` passed, the closed trigger shows the children and its accessible name is `label` (with `subject` appended when given); without `children` it shows `label` as today. A test fails if the name becomes the children's text.
- [ ] With `question` passed, the question text is visible while the confirmation is open and absent while it is closed; without `question`, nothing extra renders while open.
- [ ] After Cancel, focus is on the trigger button, for a caller with `subject` and a caller without (a test fails at the base, where focus is on `body`). The same holds after Escape pressed inside the open pair.
- [ ] After Confirm, `onConfirm` is called once and focus is not moved to the trigger by `ConfirmAction`; a test fails if the focus effect also runs on Confirm.
- [ ] A confirmation closed from outside (the caller unmounts or remounts it) does not move focus; a test covers the `host-controls.tsx` round-index or phase-change close, which must not focus the End game button.
- [ ] `host-controls.test.tsx` and `player-list.test.tsx` each assert, for Cancel and Escape, that the restored trigger (End game; that player's Remove) has focus. In `player-list.test.tsx`, Escape in one row returns focus to that row's Remove and leaves another row's confirmation open.
- [ ] Existing tests of `host-controls.tsx` and `player-list.tsx` keep their assertions, and `npm run lint`, `npm run typecheck`, and `npm test` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Rework 1 - 2026-11-28 (review)

### Findings

- src/components/room/confirm-action.test.tsx:70, :71, :80 have no recorded break that fails on their own line; the :58 and :62 rows predate commit 477aba7.

### Required fixes

- [ ] src/components/room/confirm-action.test.tsx:70 - In a `mutate-052` scratch at the tip, add a mutation row with tip line numbers for each of `:70`, `:71`, and `:80`, with a break that fails at that item's own line: drop `onConfirm()` in the Confirm onClick (confirm-action.tsx:67) for `:70`; drop `setOpen(false)` from the Confirm onClick (confirm-action.tsx:66) for `:71`; `useState(true)` (confirm-action.tsx:20) for `:80`. Re-run the `:58` and `:62` breaks at the tip, since `477aba7` changed that test after they were recorded. Delete any of these assertions that no break fails at its own line.
- [ ] (non-blocking, optional) rename the test at confirm-action.test.tsx:75 so its name says "remounts" only.
