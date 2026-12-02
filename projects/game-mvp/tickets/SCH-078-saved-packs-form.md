# SCH-078: Wire saved packs into the create form, document them, and add the saved-packs acceptance spec

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M6
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played
- **Unverified assumptions**: a phone browser's `localStorage` is per browser profile and survives a reload and a browser restart (Playwright exercises a reload and a fresh `browser.newContext()` in real Chromium, not a restart or a real phone; the M6.5 preview run covers those); jsdom `localStorage` stands in for the browser's in the form's unit tests, with a throwing `setItem` for failure cases
- **LOC estimate**: 80 (`create-room-form.tsx` ~70 changed lines: `loadPrompts`, `validateCards`, the extracted error-apply function, state, render order; README section ~10 lines of prose; tests and the e2e spec excluded)
- **Depends on**: SCH-076, SCH-077
- **On merge**: CONTEXT.md Design docs: add a row for `projects/game-mvp/design/M6.md` (saved packs: `localStorage` key `schools:packs`, `src/lib/client/saved-packs.ts`, authoritative for saved-pack storage and the create form's "Your packs" and "Save as pack")
- **Source**: design/M6.md (Behavior rules: Load, Save, Delete, Create room; Callers; Layouts; Acceptance); plans/M6.md outline D; MILESTONES.md M6.1, M6.2, M6.3, M6.4

## Context

M6 lets a host keep named prompt packs on their own phone. SCH-075 adds the storage module and hook, SCH-076 the "Your packs" list component, SCH-077 the "Save as pack" control; none renders yet. This ticket is the only M6 edit of `create-room-form.tsx`: it renders both, adds the form-owned pieces they take as props (card loading, card validation for a save, prefill, focus targets), documents the feature in the README, and adds the end-to-end spec that proves packs persist on the phone only and a room made from one hides its prompts like any other.

## Scope

All names and rules are those of the M6 design; copy them exactly. Code the dependency tickets add (`SavedPackList`, `SavedPackListProps`, `SavePackControl`, `SavePackControlProps`, `SAVE_PACK_BUTTON_ID`, `SavedPack`, `PromptListSchema`, `useSavedPacks`) is described as its end state: `SavedPackList` takes `{ confirm: boolean; disabled: boolean; onLoad(pack: SavedPack): void; onEmptied(): void }`; `SavePackControl` takes `{ disabled: boolean; initialName: string; validateCards(): Prompt[] | null; onSaved?(pack: SavedPack): void }`, and the Save as pack button renders with id `SAVE_PACK_BUTTON_ID`.

- `src/components/create-room-form.tsx` (single editor of this file in M6):
  - `loadPack(pack: PromptPack)` becomes `loadPrompts(prompts: readonly Prompt[], source: { savedPackName: string } | null)` with the same card replacement as today (`packCards`, collapsed, `draft: "drafted"`, queued drafts dropped, open card closed, field errors, form error and rate-limit notice cleared, focus on the first card's text). `PromptPackPicker.onPick` calls it with `(pack.prompts, null)`; `SavedPackList.onLoad` with `(pack.prompts, { savedPackName: pack.name })`. `PromptPackPicker`'s props are unchanged and `packCards` keeps its signature and its tests.
  - State for the prefill and a load counter. `loadPrompts` sets the prefill to `source.savedPackName`, or empty for `null` (a ready-made load clears it), and bumps the counter. `SavePackControl` gets `initialName` set to the prefill and `key` set to the counter, so every load remounts it with the new prefill. Only a load changes the prefill or the counter: the form passes no `onSaved` and keeps no post-save prefill state, and a save (success or failure) neither changes `initialName` nor remounts the control. What the name field shows when reopened after a successful save is the control's own in-mount behavior (SCH-077), not this form's.
  - `validateCards()` for `SavePackControl`: parse the cards through `PromptListSchema` (wrapped in an object keyed `prompts`, so issue paths keep the `prompts.<i>` prefix `describeIssue` reads); on success clear the card field errors (every `prompt-*` key) and the form error, keep any password or timer field error, and return the prompts; on failure show the same field errors and form error Create room shows for those cards (same `collectErrors` and `describeIssue`, same messages), focus the first invalid card field, open a collapsed drafted card whose answers are invalid, and return `null`. The room password and timer are not checked, and their existing field errors are left as they are.
  - Extract the error-apply and focus block of `handleSubmit` into one function that both `handleSubmit` and `validateCards` call; do not copy it. It has two modes: submit replaces every field error with the new set (today's `handleSubmit` behavior, unchanged), and save replaces only the card (`prompt-*`) field errors with the new card errors and keeps the password and timer entries. In both modes the form error becomes the new one, and the field focused (or the collapsed card opened) is the first in `fieldOrder` among the errors this call produced, never a kept password or timer error.
  - Render order: password, timer, "Your packs" (`SavedPackList`; it renders nothing with zero packs), "Prompt packs" (`PromptPackPicker`), Draft answers, cards, Add prompt, `SavePackControl`, Create room.
  - `SavedPackList` gets `confirm={hasContent}` and `disabled={submitting || drafting}`, as the picker does; `SavePackControl` gets `disabled={submitting || drafting}`. `SavedPackList.onEmptied` focuses the element with id `SAVE_PACK_BUTTON_ID`.
  - Create room after loading a saved pack is the unchanged request through `POST /api/rooms`; the stored pack is never modified by loading or by creating a room.
- `README.md`: add a section for saved packs beside `### Prompt packs`. Statements it must make true to the code: saved packs live only in the host's browser storage on that phone (key `schools:packs`), nothing is sent to the server until a room is created from one, and a different phone or cleared browser data has none; what the create form offers (Your packs list with Load and Delete, Save as pack under the cards); that a save holds prompts and accepted answers only, not the room password or timer; the name rules and caps (`MAX_SAVED_PACKS`, `SAVED_PACK_NAME_MAX_LEN`; same name, ignoring case and spacing, replaces after a confirm); that an unreadable or other-version stored value reads as empty and the next save or delete rewrites it. No README statement becomes untrue (the `### Prompt packs` section describes ready-made packs and stays accurate); the implementer writes the prose.
- Tests, existing: `src/components/create-room-form.test.tsx` gets an `afterEach` that clears `localStorage`; the pre-existing tests of the form keep their assertions (searches of the unit and e2e tests for the changed `loadPack` behavior found only picker-driven tests, which pass through `loadPrompts` unchanged; no test counts the form's buttons or regions). Examples that must still pass: the `describe("CreateRoomForm prompt packs")` block and the `packCards` tests. No Playwright spec depends on the form's order or button set (`e2e/prompt-packs*.spec.ts` locate buttons by exact accessible name; `e2e/join-button-name.spec.ts` covers the room join form only).
- Tests, new, in `create-room-form.test.tsx` (follow its helpers; seed `localStorage` with `savePack` or a builder in the file; the ready-made pack fixtures live in `src/components/prompt-pack-fixture.ts`): the cases in Acceptance criteria. The file's `packButtons` helper matches buttons named `/^Load .* pack$/`, which also matches a saved pack's "Load <name> saved pack" button; a new test that renders saved and ready-made packs together locates buttons by exact accessible name or by a pattern that excludes saved-pack names, and does not use `packButtons` unchanged (the existing tests that use it seed no saved packs and keep it as is).
- New `e2e/saved-packs.spec.ts` (Playwright, 375x667; import helpers from `e2e/helpers.ts`, never a local copy): save a 2-prompt pack from typed cards, reload, it is listed, load it, create the room, and a player joined to that room sees only the current prompt's text and never the other prompt; replace it from edited cards after the confirm and the listed prompt count changes; delete it and the "Your packs" section is gone; a fresh `browser.newContext()` on `/` shows no "Your packs"; a 30-character pack name fits at 375 px in both themes (`expectFitsBothThemes`, `expectNoHorizontalOverflow`).

**Out of scope:** the SCH-075 modules, `SavedPackList`, `SavePackControl`, `ConfirmAction`, `prompt-pack-picker.tsx` (none edited here; if the dependency ends do not match the shapes above, that is a re-spec, not an edit); rename of a saved pack; saving the timer; server code; a change to `POST /api/rooms`; docs beyond the README section and the CONTEXT.md row under On merge.

## Diagrams

Crosses components on the client only (cards, storage, list, control); no core control loop or state machine changes.

```mermaid
flowchart LR
  Form["create-room-form (cards, prefill, loadCount)"]
  Control["SavePackControl"]
  List["SavedPackList"]
  Store["saved-packs.ts (localStorage schools:packs)"]
  Form -- "validateCards(): Prompt[] | null, initialName, key" --> Control
  Control -- "savePack(name, prompts)" --> Store
  Store -- "useSavedPacks: SavedPack[]" --> List
  List -- "onLoad(pack): loadPrompts(prompts, source)" --> Form
  List -- "deleteSavedPack(id); onEmptied: focus Save as pack" --> Store
```

## Acceptance criteria

- [ ] With no saved packs the form shows no "Your packs" section; with one it shows the section between the Answer timer and "Prompt packs", and "Save as pack" sits after "Add prompt" and before "Create room" (a test fails if the order differs)
- [ ] Loading a saved pack replaces the cards with its prompts as collapsed, drafted cards with the pack's text and entry counts, editable through Edit, focuses the first card's text, and clears field errors, the form error and the rate-limit notice while keeping the room password and timer, exactly as a ready-made pack load does; a test loads a saved pack and a ready-made pack over the same starting cards and expects the same card result
- [ ] Loading a saved pack over cards that hold text or answers asks "Replace your prompts with <name>?" first (Cancel keeps the cards); over blank cards it loads at once; Load is disabled while a create request is in flight or a draft is pending
- [ ] (respec 1) Save as pack with cards that fail room-creation rules (an over-long alias, an alias containing `|`, an empty prompt text) shows the same field message Create room shows for the same cards, focuses the first invalid card field, opens a collapsed card whose answers are invalid, and writes nothing; a room password that is blank or a timer that is invalid is neither checked nor cleared by the save (a pre-existing password error stays shown; a test fails if Save shows or clears a password or timer error); with a password error already shown, a failed save focuses the first invalid card field, not the password field (a test fails if focus goes to the password)
- [ ] (respec 1) A successful save clears card field errors and the form error but leaves an existing password or timer error shown; a Create room submit after it still replaces the whole error set as it does today (a password error fixed before the submit is no longer shown)
- [ ] (respec 1) The Save as pack name field is prefilled with the name of the saved pack most recently loaded, and is empty after a ready-made pack load that follows it (a test fails if a ready-made load keeps the old name); a successful save does not remount the control, so its "Saved <name>." status line is still shown after the save (a test fails if the form remounts the control on save)
- [ ] Deleting the only saved pack moves focus to the Save as pack button; deleting a pack leaves the form's cards untouched
- [ ] A saved pack's Load, a Save over a stored name (confirm, then replaced keeping its `id`), and Delete each update the "Your packs" list without a reload
- [ ] (respec 2) Create room after loading a saved pack sends the form's current room password and timer (kept across the load) and the loaded pack's prompts, through the same `createRoom` request shape as a hand-typed room, and `readSavedPacks()` afterwards returns the pack unchanged
- [ ] (respec 1) Picking a ready-made pack still replaces the cards with collapsed, drafted cards holding that pack's prompts; the form's pre-existing tests, including the ready-made pack picker tests and the `packCards` tests, pass with unchanged assertions
- [ ] The README has a saved-packs section that says packs stay on the phone's browser storage and reach no server before room creation, names the Your packs list and Save as pack, says a save holds prompts and answers but not the password or timer, and states the name and count limits and the replace-by-name rule (review reads it against the code; it quotes no timing or count other than the limit constants)
- [ ] `e2e/saved-packs.spec.ts`: a pack saved from a 2-prompt form is still listed after a reload; a fresh browser context lists no saved pack; loading it and creating the room gives a room whose player view shows the current prompt and never another prompt's text; replacing under the same name (after the confirm) changes the listed count and leaves one pack; deleting the pack removes the section; a 30-character name causes no horizontal overflow in light or dark theme
- [ ] The type check, lint and build pass; `create-room-form.tsx` imports no server-only module
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-01

- Underspecified: the post-save prefill rested on what SCH-077's control shows on a reopen after a successful save, which SCH-077 does not pin, so no test could fail on the form's `onSaved` wiring; criterion 66 quoted `loadPack`, which this change removes; the shared error-apply function's two modes and the `packButtons` overlap with saved-pack button names were left implicit.
- Changed: the form passes no `onSaved` and keeps no post-save prefill (only a load sets the prefill or remounts the control); criterion 62 now covers the load prefill and the no-remount-on-save status line; criteria 60, 61 and Scope pin submit mode (replace all errors) versus save mode (replace card errors only, focus only new errors); criterion 66 states the ready-made load as behavior; Scope tells the mixed saved/ready-made test not to use `packButtons` unchanged.
- No branch work exists yet; nothing to keep or discard.

## Re-spec 2 - 2026-12-01

- Underspecified: criterion 65 said the request carries the pack's password and timer, but a saved pack holds only prompts and accepted answers.
- Changed: criterion 65 now says the request carries the form's current password and timer (kept across the load) and the loaded pack's prompts, in the unchanged `createRoom` shape; no Scope line stated the same claim.
- No branch work exists yet; nothing to keep or discard.

## Rework 1 - 2026-12-01 (review)

Source: reports/SCH-078-review-8.md; passed tips: none; bounced tip: 74fbb692a0e37ecd67b91ea7858d7d0da847797e

### Required fixes

- [ ] src/components/create-room-form.test.tsx:1509 - after `save("Fresh")`, add `expect(savedNames()).toEqual(["Other"]);` so the "writes nothing" claim in the test name is checked. Then mutation-check it with this break at `create-room-form.tsx:346-347`: replace `return null` with `const bad = new Set(parsed.error.issues.map((i) => i.path[1])); return prompts.filter((_, i) => !bad.has(i)).map((p) => ({ text: p.text, answers: parseAnswerLines(p.answers) }));`. The store goes from `["Other"]` to `["Fresh", "Other"]`, so the assertion fails in both rows. Record the failing lines in the Mutation checks.
- [ ] src/components/create-room-form.test.tsx:1528 - rename the test to `it("keeps a shown password error on a failed save and focuses the card field, not the password", ...)`, since its assertions check only that the password error is kept (1535) and where focus goes (1536). No timer error can be shown through the form.

## Rework 2 - 2026-12-01 (review)

Source: reports/SCH-078-review-10.md; passed tips: none; bounced tip: d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1

### Required fixes

- [x] src/components/create-room-form.test.tsx:1512 - re-run implementer-7's three breaks against the current test, in both `it.each` rows, and record each failing `file:line` in the Mutation checks. The breaks are: `validateCards` failure shows `{ fields: {} }` (expected 1512); `document.getElementById(first)?.focus()` replaced by `void first` in `showErrors` (expected 1513); the save failure maps every message to `"x"` (expected 1517). The rows for 1512, 1513 and 1517 are stale because the 1510 insertion changed their test after implementer-7 recorded them. No code or test change is needed if each break fails on its own line.
