# SCH-076: Add the "Your packs" list with Load and Delete

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M6
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 90 (`saved-pack-list.tsx` ~90; tests excluded)
- **Depends on**: SCH-075
- **On merge**: none
- **Source**: design/M6.md (Behavior rules: Your packs list, Load, Delete; Callers); plans/M6.md outline B; MILESTONES.md M6.2, M6.3

## Context

M6 lets a host keep named prompt packs on their own phone. SCH-075 adds the storage module and the `useSavedPacks` hook; this ticket adds the "Your packs" section component that lists saved packs and offers Load and Delete. The component is not rendered anywhere until the form ticket (SCH-078) wires it in, so nothing is visible after this merge.

## Scope

All names and rules are those of the M6 design; copy them exactly. Code SCH-075 adds (`useSavedPacks`, `deleteSavedPack`, `SavedPack`) is described as its end state, not as it reads at the base.

- `src/components/saved-pack-list.tsx` (new, `"use client"`): export `SavedPackList` and `SavedPackListProps` = `{ confirm: boolean; disabled: boolean; onLoad(pack: SavedPack): void; onEmptied(): void }`.
  - Reads packs from `useSavedPacks()` (newest first, as the hook returns them). With zero packs it renders nothing.
  - Otherwise a `<section aria-labelledby>` with an h2 "Your packs", styled like the "Prompt packs" section in `src/components/prompt-pack-picker.tsx`. Each row shows the pack name, the prompt count ("1 prompt" vs "<n> prompts"), a Load control and a Delete control. A 30-character name must wrap rather than overflow a 375px-wide row (as `PackSummary` does for ready-made packs). Rows are keyed by pack id.
  - Load: when `confirm` is true, a `ConfirmAction` (`src/components/room/confirm-action.tsx`, used as is) with question "Replace your prompts with <name>?" that calls `onLoad(pack)` on Confirm; when false, a plain button that calls `onLoad(pack)` at once, as `PromptPackPicker` does for its packs. Accessible name "Load <name> saved pack", distinct from a ready-made pack's "Load <name> pack" (a pack saved from an edited ready-made pack can share its name).
  - Delete: a `ConfirmAction` with question "Delete <name>?" and accessible name "Delete <name> saved pack". Confirm calls `deleteSavedPack(pack.id)`; the row leaves the list with no reload; `onLoad` is not called and the form's cards are not touched by this component.
  - Focus after a confirmed delete: the next row's Load control; when the deleted row was last, the previous row's Load control; when it was the only row, `onEmptied()` is called instead. "Load control" is the plain button or the `ConfirmAction` trigger, whichever the current `confirm` renders; find it through a wrapper ref as `PromptPackPicker` finds its first pack button, since `ConfirmAction` has no ref or controlled-open prop.
  - `disabled` disables every Load and Delete control (and, through `ConfirmAction`'s `disabled`, the open Confirm button).
  - Reuse `secondaryButtonClass` exported by `prompt-pack-picker.tsx`; do not edit that file.
- Tests (new `src/components/saved-pack-list.test.tsx`): include a server-only import test following the `vi.resetModules` + `vi.doMock("server-only", ...)` test in `src/components/prompt-pack-picker.test.tsx` (`PromptPackPicker imports`), also rendering the component; seed `localStorage` through `savePack` or a builder in the test file, clear it after each test, follow `src/components/prompt-pack-picker.test.tsx` for helpers and `src/components/prompt-pack-fixture.ts` for fixture style. Existing tests are unaffected: no existing file changes.
- Docs: none to update; no doc names saved packs today and the form ticket documents the feature once it is visible (README and docs search found no mention of `schools:packs`, "Your packs", or saved packs).

**Out of scope:** `src/components/create-room-form.tsx` (SCH-078 wires the list in, passes `confirm` and `disabled`, and points `onEmptied` at the Save as pack button), `prompt-pack-picker.tsx`, `ConfirmAction`, the "Save as pack" control, `loadPrompts`, the acceptance spec, README or docs, rename.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] With no saved packs the component renders nothing (no heading, no section); with saved packs it renders the "Your packs" heading and one row per pack
- [ ] Rows appear newest `savedAt` first, each showing the pack's name and "1 prompt" for a one-prompt pack and "<n> prompts" for others; a test with packs stored in a non-newest-first order and counts of 1 and more than 1 fails if the order or the singular form is wrong
- [ ] Load and Delete have the accessible names "Load <name> saved pack" and "Delete <name> saved pack"; a saved pack named like a ready-made pack (for example the same name as a `PROMPT_PACKS` entry) does not match a query for the ready-made "Load <name> pack" name
- [ ] With `confirm: false`, activating Load calls `onLoad` once with that pack at once; with `confirm: true` it first shows "Replace your prompts with <name>?" and calls `onLoad` only on Confirm, while Cancel calls nothing
- [ ] Delete shows "Delete <name>?"; Cancel keeps the pack and its stored value; Confirm removes the row without a reload (a pack seeded in storage is gone from both the DOM and `readSavedPacks()`), and calls no `onLoad`
- [ ] After a confirmed delete focus goes to the next row's Load control; when the last row was deleted it goes to the previous row's Load control; when the only row was deleted `onEmptied` is called once and the section is gone; a test checks `document.activeElement` for each of the three cases and fails if focus is lost to `body`, and covers both `confirm` values for the Load control it lands on
- [ ] With `disabled: true` every Load and Delete control is disabled, and re-enabling restores them
- [ ] A pack saved by `savePack` after the component has mounted appears without a reload (the list follows the hook)
- [ ] The module loads, and `SavedPackList` renders a saved pack, when `server-only` throws on import; a test (in the `PromptPackPicker imports` style of `src/components/prompt-pack-picker.test.tsx`) fails if the component or anything it imports pulls in a server-only module (respec 1)
- [ ] The type check and lint pass
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-01

- The "imports no server-only module" criterion could only be checked by reading imports. It is now a test criterion (module loads and renders with `server-only` throwing), with type check and lint a separate criterion; Scope's Tests line names the test.
- No existing branch work is affected.

## Rework 1 - 2026-12-01 (review)

Source: reports/SCH-076-review-8.md; bounced tip: 2f535dc73116bfabe4976ff8adf0fff616a63c24

### Findings

- src/components/saved-pack-list.test.tsx:112 delete test no longer asserts storage; :58 mutation row records the wrong line; :141 only-row delete never asserts focus; :71 test name overclaims wrapping. Component code is correct; test-only fixes.

### Required fixes

- [ ] src/components/saved-pack-list.test.tsx:112 - Add `expect(readSavedPacks().map((p) => p.name)).toEqual(["Old"]);` after the `rowNames()` assertion. Record its break: at `saved-pack-list.tsx:37`, replace `deleteSavedPack(pack.id)` with a local `useState` set of hidden ids filtered out of the rendered rows. Storage then stays `["New", "Old"]`.
- [ ] src/components/saved-pack-list.test.tsx:58 - Run and record a break that fails line 58 at its own line. Example: at `saved-pack-list.tsx:58`, change `"1 prompt"` to `"one prompt"`. The current row records only line 59.
- [ ] src/components/saved-pack-list.test.tsx:141 - In the only-row delete test: append an outside `<button>` to `document.body` and remove it at the end of the test; make `onEmptied` focus it (`onEmptied.mockImplementation(() => outside.focus())`); before Confirm, assert `document.activeElement` is the open "Confirm delete Solo saved pack" button; after Confirm, assert `expect(document.activeElement).toBe(outside)`. Record the break: drop the `onEmptied()` call at `saved-pack-list.tsx:40`, so focus falls to `body`.
- [ ] src/components/saved-pack-list.test.tsx:71 - Rename the test to `it("gives the pack name the wrap-anywhere class", ...)`, since jsdom cannot observe wrapping or overflow. Keep the assertion at line 75.
