# SCH-077: Add the "Save as pack" control: name field, save, replace confirm, status and errors

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M6
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played
- **Unverified assumptions**: jsdom `localStorage` stands in for the browser's, and a real browser may throw from `setItem` (quota, disabled storage), which the tests fake with a throwing method; the `savePack` and `useSavedPacks` behavior this control relies on (SCH-075) is real code in the same tests, not a fake
- **LOC estimate**: 130 (`save-pack-control.tsx` only; tests excluded)
- **Depends on**: SCH-075
- **On merge**: none
- **Source**: design/M6.md (Behavior rules: Save as pack button, name field, Save; Callers); plans/M6.md outline C; MILESTONES.md M6.1, M6.3

## Context

M6 lets a host save the create form's prompt cards as a named pack on their phone. This ticket adds the "Save as pack" control as a self-contained component: it owns the name field, the name checks, the replace confirm, the status line and the storage errors, and takes everything form-owned (card validation, prefill, disabled state) as props. Nothing renders it until the form ticket (SCH-078) wires it in, so no visible behavior changes on merge.

## Scope

All names and rules are those of the M6 design; copy them exactly. Depends on SCH-075's end state (`savePack`, `SavePackResult`, `useSavedPacks`, `normalizePackName`, `SavedPack`, `SAVED_PACK_NAME_MAX_LEN`, `MAX_SAVED_PACKS`), not on how those files read at `origin/main` today.

- `src/components/save-pack-control.tsx` (new, `"use client"`): export `SavePackControl`, `SavePackControlProps`, and `SAVE_PACK_BUTTON_ID` (the DOM id of the Save as pack button, which the form focuses when the last saved pack is deleted). Props: `{ disabled: boolean; initialName: string; validateCards(): Prompt[] | null; onSaved?(pack: SavedPack): void }`. `validateCards` is the form's: it checks only the cards, shows their field errors, and returns the prompts or `null`.
  - Idle: a button "Save as pack" (id `SAVE_PACK_BUTTON_ID`), disabled when `disabled`. Click reveals a name field (label "Pack name") with Save and Cancel, moves focus to the field, and prefills it with `initialName`. The field, Save, and the replace Confirm are all disabled while `disabled`; the field stays open and the typed name is kept.
  - Enter in the field is Save. The field sits inside the create `<form>`, so Enter always calls `preventDefault()` (as the pack-password field in `prompt-pack-picker.tsx` does), or it would create a room.
  - Escape in the field and Cancel hide the field, keep the typed name for as long as the control stays mounted, and return focus to the Save as pack button.
  - Save checks the name first with `normalizePackName` (blank: "Name your pack."; over `SAVED_PACK_NAME_MAX_LEN` after trim: "Pack name must be at most 30 characters."), shown under the field, nothing saved, `validateCards` not called. Then it calls `validateCards()`; `null` saves nothing and keeps the field open with the typed name. Then it calls `savePack(normalized.name, prompts)`.
  - When the typed name's `nameKey` matches a pack from `useSavedPacks`, the Save button is a `ConfirmAction` (label "Save", question "Replace <stored name>?", `secondaryButtonClass`), and cards are checked only at Confirm. Enter in the field then clicks that trigger, found through a wrapper ref around the Save slot (as `PromptPackPicker` finds its first pack button); `ConfirmAction` (`src/components/room/confirm-action.tsx`) is not edited. Escape inside the open confirm closes only the confirm, not the field.
  - Success: the field hides, a `role="status"` line "Saved <name>." appears under the button, focus returns to the Save as pack button, and `onSaved(pack)` is called with the saved pack. The new pack is first in `readSavedPacks` order because of its `savedAt`; this control does not sort.
  - `too_many_packs`: an error under the field saying at most `MAX_SAVED_PACKS` packs are allowed and to delete one first. `storage_failed`: an error under the field saying this phone could not save the pack. Both keep the field open and the typed name. Wording is the implementer's, in the README `## Tone` voice (instruction first, no pun on this control); a name error and a storage error are never shown together.
  - Errors are tied to the field (`aria-invalid`, `aria-describedby`) like the form's other field errors, with long text wrapping (`wrap-anywhere`) so a 30-character name does not overflow at 375 px.
  - Styling follows `create-room-form.tsx` and `prompt-pack-picker.tsx` (`secondaryButtonClass` imported from the latter, the pack-password input classes for the field).
- Tests: new `src/components/save-pack-control.test.tsx`, rendered inside a `<form onSubmit>` spy, with an `openField(name?)` action helper for the setup three or more tests share, a table for the name errors, and `localStorage` seeded and cleared per test as `session.test.ts` does. No existing test depends on this change (search of the unit and acceptance tests for `Save as pack`, `Pack name`, `schools:packs` finds none).

**Out of scope:** `create-room-form.tsx` (SCH-078 wires the control in, passes `key={loadCount}` and `initialName`, and writes `validateCards`); the "Your packs" list and its Delete (SCH-076); any edit to `ConfirmAction`, `prompt-pack-picker.tsx`, or the SCH-075 modules; the acceptance spec; a README or docs section (SCH-078 documents the feature once it is visible; no doc names saved packs today); rename; saved timer; server code.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] With `disabled` true the Save as pack button is disabled; with `disabled` false, clicking it shows a field labelled "Pack name", focused, whose value is `initialName` (a test fails if the field is empty or unfocused)
- [ ] Enter in the field saves and fires no `submit` on an enclosing `<form>`, both for a new name and for a name that matches a saved pack (a test fails if the enclosing form's submit handler runs)
- [ ] Escape and Cancel hide the field and focus the Save as pack button; reopening shows the name that was typed, not `initialName`
- [ ] A blank name shows "Name your pack." and a 31-character name shows "Pack name must be at most 30 characters.", each under the field, with nothing written to storage and `validateCards` not called; a 30-character name passes the name check; a name that fits only after whitespace collapse passes
- [ ] When `validateCards` returns `null`, nothing is written, the field stays open with the typed name, and no storage error shows
- [ ] A valid new name with prompts from `validateCards` writes one pack to `schools:packs` with that name (trimmed, as `normalizePackName` returns it) and those prompts, hides the field, shows "Saved <name>." in a `role="status"` element, focuses the Save as pack button, and calls `onSaved` with the saved pack; the saved pack is the first entry `readSavedPacks` returns
- [ ] A name matching a stored pack by case and spacing (`"Friday"` stored, `" friday "` typed) shows "Replace <stored name>?" with Confirm and Cancel before anything is written; Cancel leaves storage byte-identical; Confirm calls `validateCards`, replaces that pack keeping its `id`, and leaves one pack; a name that does not match shows no confirm
- [ ] For a matching name, `validateCards` is not called before Confirm and a `null` result at Confirm writes nothing; for a non-matching name it is called once per Save (a test fails if cards are checked before the name or before the confirm)
- [ ] Escape inside the open replace confirm closes the confirm and leaves the field open
- [ ] With `MAX_SAVED_PACKS` packs stored, a new name shows the too-many-packs error under the field and leaves storage unchanged, while a name matching a stored pack still saves after Confirm; with a throwing `setItem` the storage-failed error shows under the field and the stored string is unchanged; each error leaves the field open with the typed name and shows no "Saved" status
- [ ] While `disabled` is true with the field open, the field, Save, and Confirm are disabled and the typed name is kept; the same render with `disabled` false enables them (a test checks the opposite state first)
- [ ] The control still passes the type check and lint, and `SAVE_PACK_BUTTON_ID` names the id the button renders with
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Rework 1 - 2026-12-01 (review)

Source: reports/SCH-077-review-4.md; bounced tip: 030af2a6975875d93ac1fecf48250753db271c0b

### Findings

- src/components/save-pack-control.test.tsx:227 test "...then a name error replaces it" never checks the storage-failed text is gone. Component code is correct; test-only fix.

### Required fixes

- [x] src/components/save-pack-control.test.tsx:243 - After line 243, add `expect(screen.queryByText(/could not save/)).toBeNull();` so the test checks the "replaces it" claim in its name. The storage-failed text is present at line 236 and must be null after the second Save. Verify it with the break of a second storage-message state set at `save-pack-control.tsx:76`, cleared only on success, and rendered in its own `<p>` beside the error paragraph (lines 139-143). Record that break in the Mutation checks table.
