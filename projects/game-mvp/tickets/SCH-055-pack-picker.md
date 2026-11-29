# SCH-055: Add the password-gated pack picker to the create form

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M4
- **Priority**: high
- **Risk**: high
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room (only by path match on `src/lib/client/api.ts`, which this ticket mocks and does not change); Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 160 (`prompt-pack-picker.tsx` ~120: locked and unlocked states, inline error, busy; `create-room-form.tsx` ~40: `loadPack`, the `confirm` and `disabled` derivation, render, the `unlock` pass-through; tests, the spec, and docs excluded)
- **Depends on**: SCH-051, SCH-052, SCH-053
- **On merge**: none
- **Source**: plans/M4.md outline B; design/M4.md Contracts (`PromptPackPickerProps`), Behavior rules (picker, unlock, pick, `loadPack`, after load); M4.1, M4.2

## Context

M4 lets the host replace the create form's cards with a ready-made pack, but pack content stays on the server until the host enters the pack password. This ticket adds the "Prompt packs" section to the create form (a password input and Unlock, then one button per pack), `loadPack` in the form, the confirm before replacing typed cards, and the browser spec that walks it end to end. It is the only client path pack content takes (the invariant's pack exception), and `loadPack` must drop late draft results for the cards it replaces.

## Scope

Base: the SCH-053 branch (`sch-053-classics-pack`), stacked on SCH-051 (`sch-051-pack-format-and-unlock-endpoint`) and SCH-052 (`sch-052-confirm-action-question-and-focus`). None is integrated, so names below are their end states: from SCH-051 the client `unlockPacks` in `src/lib/client/api.ts`, `UnlockPacksRequest` and `UnlockPacksResponse` in `src/lib/game/schemas.ts`, the type-only module `src/lib/packs/types.ts` (new in SCH-051; `PromptPack`), the `wrong_password` (403) and `packs_unavailable` (503) codes; from SCH-052 `ConfirmAction` with optional `children` and `question`, and focus returned to its trigger after Cancel or Escape; from SCH-053 the shipped Classics pack the spec unlocks.

- `src/components/prompt-pack-picker.tsx` (new, `"use client"`): exports `PromptPackPickerProps` and `PromptPackPicker` with exactly the design's props: `confirm: boolean`, `disabled: boolean`, `onPick(pack)`, optional `unlock` (defaults to the client `unlockPacks`). It imports only `import type` from `src/lib/packs/types.ts`, never `src/lib/packs/index.ts` (new in SCH-051), `unlock.ts`, or a pack file (`server-only-boundary.test.ts` fails a `"use client"` file that reaches them). Behavior, from design/M4.md Behavior rules:
  - Locked: a "Prompt packs" section with a password input (type `password`, labelled "Pack password") and an Unlock button of `type="button"`. No pack name or content is on the page. Unlock is disabled while the input is blank or whitespace-only, and while a request is in flight (with a visible busy state); the input stays editable in flight. `disabled` never applies to the input or Unlock.
  - Enter in the input calls `preventDefault` and runs the Unlock path (nothing when blank or in flight), so it never submits the create form: the section sits inside the form's `<form>`.
  - 200: the section shows one button per returned pack in response order, each showing name, theme, and "7 prompts" (the pack's prompt count); the password input is gone; focus moves to the first button in the picker's container through a ref on that container, after render (`ConfirmAction` gains no ref prop). Nothing is stored in the browser, so a reload asks again. A 200 with an empty `packs` list stays unlocked, shows a visible "no packs available" message in place of the buttons (wording is the implementer's), and does not throw.
  - 403 `wrong_password`: an inline error under the input says the password is wrong; the input keeps its text, gets focus, and has its text selected; retries are unlimited. 503 `packs_unavailable`: an inline error says packs are not set up; Unlock stays enabled. Any other error (including `network_error`): the same error spot shows the API message; retries are allowed. A new attempt clears the previous error. Error wording is the implementer's, except it follows the existing form's error styling and association (`aria-describedby` on the input, as `errorText` in `create-room-form.tsx`).
  - Pick: with `confirm` false, the pack button is a plain button whose accessible name is "Load <name> pack" (`aria-label`); with `confirm` true it is a `ConfirmAction` with `label="Load"`, `subject="<name> pack"`, `question="Replace your prompts with <name>?"`, and the pack's name, theme, and prompt count as `children`, so the closed trigger's accessible name is "Load <name> pack" in both states and its Confirm button's is "Confirm load <name> pack". Confirm calls `onPick(pack)`; Cancel and Escape change nothing and return focus to the pack button. `disabled` disables every pack button (and the `ConfirmAction` trigger). Picking the same pack again is treated like any other pick.
  - The section must not be a `fieldset` and must not use `role="alert"` for its error, so existing specs that count the form's `fieldset` cards and its `alert` elements keep their meaning. It fits a 375 px screen without sideways scroll, with a long pack name or error text inheriting the body's `overflow-wrap` (README "Phone screen fit").
- `src/components/create-room-form.tsx`:
  - Add an optional `unlock` prop on `CreateRoomForm`, passed straight to `PromptPackPicker`, so form tests can inject a two-pack fixture. `src/app/page.tsx` passes nothing.
  - Render `PromptPackPicker` inside the `<form>`, above the cards (after the timer field), with `confirm` = any card has `text.trim() !== ""` or `answers.trim() !== ""`, `disabled` = `submitting || drafting`, `onPick` = `loadPack`.
  - `loadPack(pack)` (internal): mark every current card id in `removedIds` so late draft results are dropped; empty `draftQueue`; set `openPromptId` to null; clear `fieldErrors`, `formError`, and `rateLimited`; replace the cards with the pack's prompts as drafted cards (`draft: "drafted"`, answers via `formatAnswerLines`, built through `newCard`). Allocate the new card ids in the click handler from `nextPromptId` before calling `setPrompts` (not inside a `setPrompts` updater: StrictMode runs updaters twice), and never reuse an id. Password, timer, and the unlocked picker stay. Focus moves to the first new card's prompt text input through `focusAfterRender`.
  - Loaded cards then behave as Claude-drafted ones with no further code: collapsed with an entry count, Edit opens one at a time, the per-card draft button redrafts them (`regenerate: true`), Remove works, Add prompt is disabled at `MAX_PROMPTS`, and the top "Draft answers" button has no target until a card with text and blank answers exists. The room is created with the same `CreateRoomRequest` and validation.
- `playwright.config.ts`: add a `PACKS_PASSWORD` value to `webServer.env` (it overrides `.env.local`, as the store variables there do), with the spec reading the same value from one shared constant (for example in `e2e/helpers.ts`), never a second literal.
- `README.md`: a statement that the create form's "Prompt packs" section unlocks packs with the pack password through `POST /api/packs` and replaces all cards (asks first when any card holds text), placed with SCH-051's `PACKS_PASSWORD` text; and the "Browser tests" section's statement of what the Playwright dev server forces (in-memory store) gains that it also sets a test `PACKS_PASSWORD`. Search found no other README or `docs/` statement about the create form's controls that becomes untrue.
- Tests (follow the named exemplars; no test file may import the packs list module (new in SCH-051) or a pack file, so fixtures are local):
  - `src/components/prompt-pack-picker.test.tsx` (new): injected `unlock`; an `it.each` error-code table after `round-view.test.tsx` for `wrong_password`, `packs_unavailable`, and `network_error`/other.
  - `src/components/create-room-form.test.tsx`: new rows with an injected two-pack fixture through the `unlock` prop. The file's `vi.mock("@/lib/client/api", ...)` factory lists only `createRoom` and `draftAnswers`; the form's default `unlock` reads `unlockPacks` from that module, so the factory gains an `unlockPacks` entry (an example of the rule: any existing test whose mock or render the new section breaks takes the minimum change to keep its assertions).
  - `e2e/prompt-packs.spec.ts` (new, 375 px, imports from `e2e/helpers.ts`): the flow in the criteria below. It reads the first card's prompt text off the page after the pick and asserts that same text on the round screen; it hard-codes no pack text and imports no server-only pack module. The harness config changes, so the implementer runs `commands.acceptanceSetup` and the acceptance suite once and records the result in the report.

**Out of scope:** any pack file or `PROMPT_PACKS` change; `ConfirmAction` (SCH-052's); `POST /api/packs`, `unlockPacks`, schemas, and error codes (SCH-051's); `CreateRoomRequest`, `/api/rooms`, and matching; remembering the unlock in `sessionStorage`; rate-limiting password guesses; a random 7 from a larger pack.

## Diagrams

```mermaid
flowchart LR
  subgraph read
    PW[Pack password input] -- "Unlock or Enter" --> UL["unlock(req)"]
    UL -- "POST /api/packs" --> API[(server: PACKS_PASSWORD, PROMPT_PACKS)]
    API -- "packs or error" --> PK[PromptPackPicker state]
  end
  subgraph act
    PK -- "pick (plain, or ConfirmAction when confirm)" --> LP["onPick = loadPack(pack)"]
  end
  subgraph record
    LP -- "removedIds += old ids; draftQueue empty; new ids; cards drafted" --> CARDS[form cards state]
    CARDS -- "submit, unchanged" --> ROOMS[POST /api/rooms]
  end
```

## Acceptance criteria

- [ ] Locked: the section shows a "Pack password" password input and an Unlock button, and no pack name or theme is in the rendered page. Unlock is disabled for a blank and for a whitespace-only input, and enabled once text is typed; Enter in the blank input sends no request. A test types, then clears, to see the disabled state change.
- [ ] While an unlock request is in flight, Unlock is disabled with a visible busy state, the input stays editable, and a second press or Enter sends no second request. A test holds the injected `unlock` promise open.
- [ ] A 200 shows one button per returned pack in the response's order, each showing name, theme, and "7 prompts"; the password input is gone; focus is on the first pack button (also when that button is a `ConfirmAction` trigger). A test returns packs in a non-alphabetical order and checks `document.activeElement`.
- [ ] A 200 with `packs: []` does not throw, stays unlocked, shows a visible message, and leaves no password input.
- [ ] A 403 `wrong_password` shows an inline error that says the password is wrong, keeps the typed text, focuses the input, and selects its whole text (`selectionStart` 0 and `selectionEnd` the text length), and the next attempt calls `unlock` again; a 503 `packs_unavailable` shows an inline error that says packs are not set up and leaves Unlock enabled; `network_error` or any other code shows the API message in the same spot. The error is cleared when a new attempt starts. One `it.each` row per code.
- [ ] Enter in the pack password input sends one unlock request and calls `createRoom` zero times, with the whole form otherwise valid (a test fails if the `preventDefault` is removed, because the form then submits).
- [ ] With every card's text and answers blank (whitespace counts as blank), clicking a pack button replaces the cards at once with no confirmation shown; with any card holding non-blank text or non-blank answers, the button asks "Replace your prompts with <name>?" first, Confirm replaces, and Cancel and Escape leave every card unchanged and return focus to the button named "Load <name> pack". The trigger's accessible name is "Load <name> pack" in both cases, and its Confirm button's is "Confirm load <name> pack".
- [ ] After a load, the cards are exactly the pack's prompts in order, each collapsed with its entry count and an Edit button (the same state as a Claude-drafted card), their answers equal to `formatAnswerLines` of the pack's answers, each card's id new (never one used before in the form), and focus is on the first card's prompt text input. Password, timer, and the unlocked section are unchanged. A test loads over a form that held typed cards, drafted cards, an open card, a field error, a form error, and the rate-limited notice, and checks each is gone or replaced and the password and timer are kept.
- [ ] A late draft result for a card that a load replaced changes nothing: a test starts a draft on a card, then settles it after the load, and the loaded cards and their answers are unchanged (a test fails if `loadPack` does not mark the old ids in `removedIds`). Because the pack buttons are disabled while a draft is in flight, the test reaches this by ordering the load and the settle however the component allows, and the implementer records in the report how the case was reached.
- [ ] While `submitting` or any card has a draft request in flight, every pack button is disabled, and the password input and Unlock stay enabled in the same state. A test holds a draft open and checks both.
- [ ] After a load, the top "Draft answers" button is disabled, the per-card draft button sends `regenerate: true` for a loaded card, Remove removes one loaded card, and Add prompt is disabled when 7 cards are present. Picking the same pack again with edited cards asks first, and Confirm resets every edit.
- [ ] Creating the room after a load sends a `CreateRoomRequest` whose `prompts` equal the pack's prompts (names and aliases), through the unchanged validation.
- [ ] The form passes its `unlock` prop to the picker, and without the prop the picker uses the client `unlockPacks` (a test renders the form without the prop and asserts the mocked `unlockPacks` is called).
- [ ] `src/components/prompt-pack-picker.tsx` and `create-room-form.tsx` import nothing from `src/lib/packs/index`, `src/lib/packs/unlock`, or a pack file, and `server-only-boundary.test.ts` and `npm run build` pass.
- [ ] `e2e/prompt-packs.spec.ts` at 375 px, using the real route and the Classics pack, covers in one flow: a wrong password shows the inline error with the input's text selected; the right password focuses the first pack button; a pick with one blank card loads with no confirmation; after typing in a card, a pick asks, Cancel and Escape leave the cards and return focus to "Load <name> pack", and Confirm replaces; Edit opens a loaded card; no request to `/api/drafts` is made during the picks; creating the room lands on a lobby that shows "7 prompts"; two API players join and the round starts (`joinPlayer`, `advanceFromLobby`); and the round screen shows the first prompt text the spec read off the first card after the pick (the spec holds no pack text). The page has no sideways scroll in the locked state and the unlocked state (`expectNoHorizontalOverflow`). The spec fails if Enter in the pack input submits the form.
- [ ] `PACKS_PASSWORD` is in `playwright.config.ts` `webServer.env`, and a spec that unlocks with a wrong value gets the 403 error, so a `PACKS_PASSWORD` in the owner's `.env.local` cannot change the result.
- [ ] Every existing unit and acceptance test keeps its assertions except where the new section forces a minimum setup change (the `vi.mock` factory in `create-room-form.test.tsx`); the implementer lists every test file it edits. `npm run lint`, `npm run typecheck`, `npm test`, and the acceptance run pass.
- [ ] README statements named in Scope are accurate against the code; review reads them.
- [ ] No INVARIANTS.md regressions: pack content reaches the browser only in the unlock response, and no room payload, `/api/rooms` request, or lobby or round screen gains pack text beyond the prompts the host created the room with.

## Open questions

none
