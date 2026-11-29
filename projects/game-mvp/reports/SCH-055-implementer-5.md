# SCH-055 implementer report

- Ticket: SCH-055, Add the password-gated pack picker to the create form
- Branch: `sch-055-pack-picker`, one commit on `origin/main` (ce2060e)
- Tip: f8ebdff
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-055-pack-picker`
- Base: `origin/main`, as the manager directed. SCH-051/052/053 are merged there; nothing is stacked.

## Files touched

- `src/components/prompt-pack-picker.tsx` (new, `"use client"`): `PromptPackPickerProps` and `PromptPackPicker`. Locked state: "Pack password" input, Unlock with `type="button"`, busy text "Unlocking…", Enter handled with preventDefault, inline error tied to the input by `aria-describedby`. Unlocked state: one plain button or `ConfirmAction` per pack, focus on the first button through a container ref, and a message when the list is empty. Its only imports from the packs code are `import type`.
- `src/components/create-room-form.tsx`: the exported pure function `packCards` (the card replacement), `loadPack`, the optional `unlock` prop, and `PromptPackPicker` rendered after the timer field (`confirm` = any card has non-blank text or answers, `disabled` = `submitting || drafting`).
- `src/components/prompt-pack-fixture.ts` (new): local test fixture `makePack`, `ZEBRA_PACK`/`APPLE_PACK` (deliberately not in alphabetical order), and `unlocked()`. It imports no packs list module and no pack file.
- `src/components/prompt-pack-picker.test.tsx` (new): picker unit tests, including an `it.each` error-code table.
- `src/components/create-room-form.test.tsx`: the mock factory gains `unlockPacks`; `renderPrompts` gains an optional `unlock` argument; new "CreateRoomForm prompt packs" and "packCards" describes.
- `e2e/packs-password.ts` (new): the shared `PACKS_PASSWORD` constant. It does not import `@playwright/test`.
- `e2e/prompt-packs.spec.ts` (new): the end-to-end flow at 375 px.
- `playwright.config.ts`: `PACKS_PASSWORD` added to `webServer.env`, imported from `e2e/packs-password.ts`.
- `e2e/packs-api.spec.ts`, `e2e/packs-classics.spec.ts`: `configured` now reads the shared constant (see "Pre-existing tests edited").
- `README.md`: the "Prompt packs" paragraph about the create form, and the "Browser tests" sentence about the test `PACKS_PASSWORD`.

Business logic is about 190 lines (the picker is 153 lines including JSX; the form adds 39).

## Tests run

- `npx vitest run src/components/prompt-pack-picker.test.tsx src/components/create-room-form.test.tsx`: 104 passed, 0 failed.
- `npm test` (full suite): 49 files, 1693 passed, 63 skipped (skips are pre-existing Redis/env-gated tests), 0 failed.
- What the tests check:
  - Unlock is enabled only for non-blank text.
  - Enter is default-prevented, unlocks once, and creates no room.
  - While a request is in flight there is no second request and the input stays editable.
  - `disabled` never reaches the input or Unlock.
  - Each error code shows its own message in the same spot, not as `role="alert"`. 403 alone focuses the input and selects its text. A retry clears the error and calls again.
  - On 200: buttons follow response order, show name, theme and "7 prompts", focus goes to the first button in both confirm modes, and the input is gone.
  - On an empty list: a message appears and there is no input.
  - Pick: plain buttons pick at once. With confirm, the button asks first; Cancel and Escape pick nothing and return focus; Confirm picks.
  - Whitespace counts as blank for `confirm`.
  - A load clears form error, field error and rate-limit notice. It keeps password, timer and the unlocked section. Loaded cards are the pack in order, collapsed with entry counts, with answers equal to `formatAnswerLines`, ids that no earlier card text input used, and focus on the first card.
  - Loaded cards behave as drafted: top Draft disabled, card redraft sends `regenerate: true`, Remove works, Add disabled at 7. Picking the same pack again asks and resets edits.
  - The `createRoom` payload has exactly `password`, `prompts`, `timerSeconds`, and its prompts equal the pack's.
  - With no prop the form uses the client `unlockPacks`.
  - Pack buttons are disabled while a draft is in flight or while submitting, with input and Unlock enabled.
  - `packCards`: every current id is removed; new ids are distinct and at least the counter; the returned counter is above them; cards are drafted with no pending request.
  - The picker loads when `server-only` throws on import.
- Acceptance spec `e2e/prompt-packs.spec.ts`:
  - Setup: `commands.acceptanceSetup` (`npx playwright install chromium`) through run.sh.
  - Single-file command: `bash run.sh <checkout> "timeout 400 npx playwright test e2e/prompt-packs.spec.ts --reporter=line"`. Result: 1 passed.
- Harness config changed, so I ran the whole acceptance suite once (`timeout 580 npm run test:e2e -- --reporter=line`): 83 passed, 1 skipped, 0 failed. The skipped test is `packs-api.spec.ts` "an unset or blank PACKS_PASSWORD is 503…"; see Out-of-scope findings.

## Pre-existing tests edited

- `src/components/create-room-form.test.tsx` `vi.mock("@/lib/client/api", …)` factory: gains `unlockPacks: vi.fn()`. This is the change the ticket names: "the factory gains an `unlockPacks` entry".
- `src/components/create-room-form.test.tsx` helper `renderPrompts`: gains an optional second argument `unlock`, passed as `<CreateRoomForm unlock={unlock} />`. Existing callers pass nothing, so their render is unchanged; no assertion changed. Rule: "any existing test whose mock or render the new section breaks takes the minimum change".
- `e2e/packs-api.spec.ts` and `e2e/packs-classics.spec.ts`, top-level `configured`: changed from `process.env.PACKS_PASSWORD?.trim() || undefined` to `const configured: string | undefined = PACKS_PASSWORD` (the shared constant), with the comment updated to match. No assertion or skip guard changed.
  - Why: once `webServer.env` sets `PACKS_PASSWORD`, the server enforces the constant while these specs read the test process's env, where it is unset. That broke the "unset → 503" test (the server now answers 403) and skipped every Classics test.
  - Rule: the same minimum-setup-change rule, plus Scope's "with the spec reading the same value from one shared constant".

## Doc claims

- README, Browser tests: "and with a test `PACKS_PASSWORD` (`e2e/packs-password.ts`) in place of any value a `.env` file sets."
  - `playwright.config.ts` `webServer.env.PACKS_PASSWORD`.
  - Playwright merges `...this._options.env` over `process.env` (`node_modules/playwright/lib/runner/index.js:946`).
  - `@next/env` `processEnv` keeps a variable already in `process.env` over a `.env*` value (`typeof p[t]==="undefined"` check in `node_modules/@next/env/dist/index.js`).
- README, Prompt packs:
  - Quoted: "The create form's "Prompt packs" section asks for the pack password and unlocks the packs through `POST /api/packs`, then shows one button per pack."
    - `prompt-pack-picker.tsx` `PromptPackPicker` (default `unlock = unlockPacks`, which `src/lib/client/api.ts` posts to `/api/packs`; `packs.map` renders one button each).
  - Quoted: "Picking a pack replaces all cards with the pack's prompts; when any card holds text or answers, it asks first."
    - `create-room-form.tsx` `loadPack`/`packCards` (`setPrompts(next.cards)`), and `hasContent`, which drives `confirm` and the `ConfirmAction` branch.
  - Quoted: "The unlock lasts until the page reloads."
    - The unlocked list is only React state (`useState` `packs`); nothing is written to storage.
- `create-room-form.tsx` `packCards` doc: "The cards a pack replaces the form's cards with; ids continue from `nextId` so no earlier card's late draft result can land on one."
  - `packCards` numbers `nextId + i`. `settleDraft` applies a result by card id and drops removed ids.
- `prompt-pack-picker.tsx` `PromptPackPickerProps.confirm` doc: "Any card holds non-blank text or answers, so a pick asks before replacing them."
  - `create-room-form.tsx` `hasContent`, and the picker's `confirm ? <ConfirmAction …> : <button …>`.
- `e2e/packs-password.ts`: "Kept apart from helpers.ts so playwright.config.ts can import it without loading @playwright/test's expect."
  - The file has no imports.
- `playwright.config.ts`: "Empty strings force the in-memory store, and PACKS_PASSWORD is the test value, whatever the shell or a .env file sets."
  - Same evidence as the README Browser-tests claim.
- `e2e/packs-api.spec.ts` and `e2e/packs-classics.spec.ts`: "playwright.config.ts gives the dev server this PACKS_PASSWORD."
  - `playwright.config.ts` `webServer.env`.
- `e2e/prompt-packs.spec.ts`:
  - "Next keeps the hidden home page mounted, pack buttons included, so only the visible match is the lobby's."
    - Seen in a run: a strict-mode violation resolved `getByText('7 prompts')` to the lobby `<p>` and a hidden pack-button `<span>`.
  - "The dev server's overlay badge covers the Create button at 375 px; Enter in a form field submits the same way."
    - The same fact is already stated in `e2e/draft-answers-form.spec.ts:49`.
- `src/components/prompt-pack-fixture.ts`:
  - "A pack of MAX_PROMPTS prompts; prompt n (1-based) has n entries and its first entry has an alias." Matches `makePack`.
  - "Not in alphabetical order, so a sorted render shows up." Zebra comes before Apple.

## Pinned outputs

None.

## Mutation checks

**Setup.** All checks ran in the `mutate-SCH-055` scratch (`checkout.sh scratch … mutate-SCH-055 sch-055-pack-picker sch-055-pack-picker`), provisioned with `npm ci` and `npx playwright install chromium` through run.sh. No codegen is configured.

**How each break ran.** A script made one break, ran the named test file (vitest JSON reporter, or Playwright JSON for the spec), and recorded the first test-file frame of each failure. It then ran `git checkout -- <file>` and `git diff --exit-code`; every break reset clean.

**Tree records.**
- `tree-record.sh` on the task checkout before the scratch: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, with an empty status listing.
- After removing the scratch: the same hash, with an empty status listing. They match.
- While the scratch existed I amended the task commit three times with test-file edits; no breaks went into it. After each amend I copied the edited file into the scratch and committed it there, then confirmed with `diff -r` that both trees matched.

**Changes the checks forced.** I deleted these assertions or claims because no break could fail them on their own line:
- Picker test:
  - "no pack name/theme before unlock" (two lines, plus the after-unlock pair that went with them): the client holds no pack data before the response.
  - `packButtons()` length 0 for an empty list; the test name dropped "no buttons".
  - "no question" on a plain pick: the line before it already fails.
  - `onPick` not called on open: the dismissal check covers it.
  - The import test now asserts on the `import()` promise itself.
- Form test:
  - `aria-expanded` false on loaded cards: it fails together with the textarea check.
  - The card count after a dismissal.
  - The "not a current id" loop, which the at-least-the-counter check implies.
- Spec: `packInput` focused (Playwright `press` focuses it first).

**Other fixes.**
- Rewrote the field-error row to put the error on Room password. A card field error keyed by an old card id cannot outlive a load, so that row could not fail.
- Fixed the confirm table's test name: it formatted the setup function into the title.
- Swapped the spec's question/7-cards checks so each fails on its own line.

Legend: PK = `src/components/prompt-pack-picker.tsx`, CF = `src/components/create-room-form.tsx`, CA = `src/components/room/confirm-action.tsx`, PT = `src/components/prompt-pack-picker.test.tsx`, FT = `src/components/create-room-form.test.tsx`, ES = `e2e/prompt-packs.spec.ts`.

### Picker unit tests (PT)

| item | break | failing assertion |
|---|---|---|
| PT:70 test (password input, Unlock enabled only for non-blank) | rows below | PT:72-81 |
| PT:72 | PK:93 `type="password"` → `"text"` | PT:72 |
| PT:73 | PK:80 drop `aria-labelledby` | PT:73 |
| PT:75 | PK:108 → `disabled={busy}` | PT:75 |
| PT:77 (whitespace counts as blank) | PK:108 → `password === ""` (untrimmed, the rejected alternative) | PT:77 |
| PT:79 | PK:108 → `password.trim().length < 20` | PT:79 |
| PT:81 | PK:96 onChange ignores `""` | PT:81 |
| PT:84 row "blank" | PK:60 → `if (inFlight.current) return;` | PT:93 |
| PT:84 row "whitespace-only" | PK:60 → `password === ""` | PT:93 (that row only) |
| PT:93 | as the two rows above | PT:93 |
| PT:96 test, PT:104 | PK:99 drop `e.preventDefault()` | PT:104 |
| PT:105 | PK:100 drop `void tryUnlock()` from keydown | PT:105 |
| PT:108 test, PT:112 | PK:111 → always "Unlocking…" | PT:112 |
| PT:115 | PK:108 → `disabled={password.trim() === ""}` | PT:115 |
| PT:116 | PK:111 → always "Unlock" | PT:116 |
| PT:117 | PK:94 add `disabled={busy}` to input | PT:117 |
| PT:119 | PK:96 onChange ignored while busy | PT:119 |
| PT:125 | PK:60 drop the `inFlight` guard | PT:125 |
| PT:128 | PK:66 drop `setBusy(false)` | PT:128 |
| PT:129 | PK:111 → `busy \|\| error !== null ? "Unlocking…"` | PT:129 |
| PT:132 test, PT:135 | PK:94 add `disabled={disabled}` to input | PT:135 |
| PT:136 | PK:108 → `disabled \|\| busy \|\| …` | PT:136 |
| PT:141 row wrong_password, PT:160 | PK:23 → "Try again." | PT:160 |
| PT:141 row packs_unavailable | PK:24 → `return error.message` | PT:160 |
| PT:141 row network_error | PK:25 add `network_error` → "Network problem." | PT:160 |
| PT:141 row store_unavailable | PK:25 → generic text unless `network_error` | PT:160 |
| PT:161 | PK:73 add `setPassword("")` | PT:161 |
| PT:162 | PK:66 move `setBusy(false)` into the ok branch | PT:162 |
| PT:163 | PK:115 add `role="alert"` | PT:163 |
| PT:165 | PK:72 drop the wrong_password focus | PT:165 |
| PT:166 | PK:55 drop `select()` | PT:166 |
| PT:168 | PK:72 focus the input on every error | PT:168 (other three rows) |
| PT:173 | PK:63 drop `setError(null)` | PT:173 |
| PT:174 | PK:60 first press after an error only clears it | PT:174 |
| PT:180 row plain | PK:140 aria-label → `Load ${name}` | PT:188 |
| PT:180 row confirm | PK:128 subject → `pack.name` | PT:188 |
| PT:186 | PK:84 render locked and unlocked together | PT:186 (both rows) |
| PT:188 (response order, not alphabetical) | PK:69 sort packs by name (the rejected alternative) | PT:188 (both rows) |
| PT:190 | PK:31 drop name span | PT:190 |
| PT:191 | PK:32 drop theme span | PT:191 |
| PT:192 | PK:33 → "prompt" | PT:192 |
| PT:194 | PK:68 drop first-pack focus | PT:194 (both rows) |
| PT:194, confirm row's claim "also when the button is a ConfirmAction trigger" | PK:140/52 `data-pack` on plain buttons, `querySelector("[data-pack]")` | PT:194 (confirm row only) |
| PT:197 test, PT:199 | PK:84 render both states | PT:199 |
| PT:200 | PK:122 drop the empty message | PT:200 |
| PT:203 test, PT:205 | PK:142 → `disabled={!disabled}` | PT:205 |
| PT:208 (plain) | PK:142 → `disabled={false}` | PT:208 |
| PT:208 (confirm) | PK:130 → `disabled={false}` | PT:208 |
| PT:214 test, PT:217 | PK:141 → `onPick(packs[0])` | PT:217 |
| PT:219 ("again for the same pack") | PK:141 ignore a repeat pick of the same pack (ref) | PT:219 |
| PT:222 row Cancel | CA:73 Cancel `onClick={() => {}}` | PT:233 |
| PT:222 row Escape | CA:56 `"Escape"` → `"Esc"` | PT:233 |
| PT:229 | PK:129 drop `question` | PT:229 |
| PT:232 | CA:33 cancel also calls `onConfirm()` | PT:232 |
| PT:233 | CA:33 drop `setOpen(false)` in cancel | PT:233 |
| PT:234 | CA:28 drop `triggerRef.current?.focus()` | PT:234 |
| PT:238 | PK:131 `onConfirm={() => {}}` | PT:238 |
| PT:243 test, PT:248 | PK:4 add `import "@/lib/packs"` | PT:248 |

### Form unit tests (FT)

| item | break | failing assertion |
|---|---|---|
| FT:1085 (helper) | CF:62 reverse the pack's prompts | FT:1085 |
| FT:1086 | CF:291 drop focusAfterRender | FT:1086 |
| FT:1087 (new ids) | CF:63 `newCard(i, …)`, numbering from the card's index as `toDrafts` does | FT:1087 |
| FT:1089 | CF:63 `draft: "idle"` | FT:1089 |
| FT:1090 | CF:63 `formatAnswerLines(p.answers.slice(0, 1))` | FT:1090 |
| FT:1094 | CF:63 answers without aliases | FT:1094 |
| FT:1099 test, FT:1106 | PK:38 default `unlock` → a local stub | FT:1106 |
| FT:1107 | PK:123 render only the first pack | FT:1107 |
| FT:1110 test, FT:1113 | CF:417 drop `unlock={unlock}` | FT:1113 |
| FT:1114 | PK:64 also call the client `unlockPacks` | FT:1114 |
| FT:1117 test, FT:1126 | PK:99 drop `preventDefault` | FT:1126 |
| FT:1127 | PK:100 drop `tryUnlock` from keydown | FT:1127 |
| FT:1128 | PK:100 add `e.currentTarget.form?.requestSubmit()` | FT:1128 |
| FT:1131 row "every card blank" | CF:414 `confirm={true}` | FT:1152 |
| FT:1131 row "whitespace-only" (whitespace counts as blank) | CF:201 untrimmed `p.text !== "" \|\| p.answers !== ""` | FT:1152 |
| FT:1131 row "prompt text" | CF:201 answers only | FT:1155 |
| FT:1131 row "answers only" | CF:201 text only | FT:1155 |
| FT:1148 | CF:417 drop `unlock={unlock}` | FT:1148 (`loadButton` at FT:1148 through helper FT:56, error "Load Zebra pack" not found) |
| FT:1152 | as the asks=false rows | FT:1152 |
| FT:1155 | as the asks=true rows | FT:1155 |
| FT:1161, Cancel iteration | CA:73 Cancel noop | FT:1161 |
| FT:1161, Escape iteration | CA:56 `"Esc"` | FT:1161 |
| FT:1161 | CA:33 drop `setOpen(false)` | FT:1161 |
| FT:1162 | CA:33 cancel calls `onConfirm()` | FT:1162 |
| FT:1163 | CA:28 drop trigger focus | FT:1163 |
| FT:1167 | PK:131 `onConfirm` noop | FT:1167 |
| FT:1170 row "typed, drafted, … form error" | CF:288 drop `setFormError(null)` | FT:1215 |
| FT:1170 row "a field error" | CF:287 drop `setFieldErrors({})` | FT:1217 |
| FT:1191 | CF:346 drop `setFormError(result.error.message)` | FT:1191 |
| FT:1192 | CF:237 drop `setRateLimited(true)` | FT:1192 |
| FT:1193 | CF:300 drop `setOpenPromptId(id)` | FT:1193 |
| FT:1203 | CF:162 field issues go to the form error | FT:1203 |
| FT:1215 | CF:288 drop `setFormError(null)` | FT:1215 |
| FT:1216 | CF:289 drop `setRateLimited(false)` | FT:1216 |
| FT:1217 | CF:287 drop `setFieldErrors({})` | FT:1217 |
| FT:1218 | CF:289 add `setPassword("")` | FT:1218 |
| FT:1219 | CF:289 add `setTimerSeconds(DEFAULT_TIMER_SECONDS)` | FT:1219 |
| FT:1220 | CF:413 `key={nextPromptId.current}` remounts the picker | FT:1220 |
| FT:1224 test, FT:1226 | CF:71 `isDraftTarget` → `false` | FT:1226 |
| FT:1227 | CF:521 `disabled={prompts.length >= 1}` | FT:1227 |
| FT:1231 | CF:71 target any card with text | FT:1231 |
| FT:1232 | CF:521 `> MAX_PROMPTS` | FT:1232 |
| FT:1234 | CF:63 `draft: "idle"` (regenerate false) | FT:1234 |
| FT:1236 | CF:284 also mark the new ids removed | FT:1236 |
| FT:1239 | CF:232 remove the next card | FT:1239 |
| FT:1240 | CF:521 count `nextPromptId.current` | FT:1240 |
| FT:1244 | CF:414 `confirm={false}` | FT:1244 |
| FT:1246 | CF:281 ignore a repeat pick of the same pack (ref) | FT:1246 |
| FT:1247 | CF:292 keep each position's old answers | FT:1247 |
| FT:1250 test, FT:1258 | CF:285 set `inFlight.current = true` on load | FT:1258 |
| FT:1260 (exact keys) | CF:337 send `{ ...parsed.data, pack: true }` | FT:1260 |
| FT:1261 | CF:63 answers without aliases | FT:1261 |
| FT:1264 row "a draft is in flight" | CF:415 `disabled={submitting}` | FT:1294 |
| FT:1264 row "the form is submitting" | CF:415 `disabled={drafting}` | FT:1294 |
| FT:1290 | PK:94 input `disabled={disabled}` | FT:1290 (both rows) |
| FT:1291 | PK:108 Unlock `disabled \|\| …` | FT:1291 (both rows) |
| FT:1294 | as the rows | FT:1294 |
| FT:1296 (draft row) | CF:415 disabled while any card drafted | FT:1296 |
| FT:1296 (submitting row) | CF:415 disabled while `formError !== null` | FT:1296 |
| FT:1311 test, FT:1314 | CF:61 drop the first current id | FT:1314 |
| FT:1316 | CF:63 `newCard(nextId, …)` | FT:1316 |
| FT:1317 (ids from the counter, not the index) | CF:63 `newCard(i, …)`, the `toDrafts` numbering | FT:1317 |
| FT:1318 | CF:65 `nextId: nextId` | FT:1318 |
| FT:1319 (incl. its objectContaining) | CF:63 `pending: "queue"` | FT:1319 |

### Acceptance spec (ES)

| item | break | failing assertion |
|---|---|---|
| ES:13 | PK:99 skip `preventDefault` when Room password has a value (valid form submits) | ES:13 (second call) |
| ES:14 | PK:100 Enter also `history.replaceState(…, "/packs")` | ES:14 |
| ES:15 | PK:99 drop `preventDefault` (invalid form submits) | ES:15 |
| ES:16 | PK:115 error `role="alert"` | ES:16 |
| ES:19 test | rows below | — |
| ES:33 | PK:87 label "Pack password" → "Packs password" | ES:33 |
| ES:34 | PK add "Includes Classics" text in the locked state | ES:34 |
| ES:35 (locked no-overflow call) | PK:89 input row `minWidth: 600` | `e2e/helpers.ts:54` through ES:35 |
| ES:42 (`.env.local` cannot change the result) | `playwright.config.ts:30` drop `PACKS_PASSWORD` | ES:42 (503, not 403) |
| ES:43 | PK:23 → "Try again." | ES:43 |
| ES:44 | PK:55 drop `select()` | ES:44 |
| ES:55 (retry 403) | PK:65 never reset `inFlight` (no second request) | ES:53 (`waitForResponse` timeout for that retry) |
| ES:61 | PK:68 drop first-pack focus | ES:61 |
| ES:62 | PK:84 render both states | ES:62 |
| ES:63 (unlocked no-overflow call) | PK:121 packs div `minWidth: 600` | `e2e/helpers.ts:54` through ES:63 |
| ES:67 | CF:414 `confirm={true}` | ES:67 |
| ES:68 | CF:416 `onPick={() => {}}` | ES:68 |
| ES:70 | CF:63 card text `""` | ES:70 |
| ES:79 | PK:129 drop `question` | ES:79 |
| ES:81 | CA:33 drop `setOpen(false)` | ES:81 |
| ES:82 | CA:33 cancel calls `onConfirm()` | ES:82 |
| ES:83 | CA:28 drop trigger focus | ES:83 |
| ES:87 | PK:131 `onConfirm` noop | ES:87 |
| ES:90 | CF:63 answers `""` | ES:90 |
| ES:91 | CF:292 load starts a draft of card 1 | ES:91 |
| ES:97 | CF:311 submit drops the first card | ES:97 |
| ES:106 | CF:311 submit reverses the cards | ES:106 |

## Codegen, build, lint

- codegen: not configured.
- `npm run build`: passes (compiled; `/` static, `/api/packs` dynamic).
- `npm run lint && npm run typecheck`: zero issues, test files included.
- Every stage ran; I skipped none.
- `git diff --stat origin/main` lists only the 11 files above. No lockfile changes, no reformatting of untouched files, no editor or cache files.

## Invariant check

- **No answer shown before the reveal**: upheld. Only the create form changed; no room view changed.
- **One server-side matching function**: upheld. The client compares no answers. `hasContent` only checks blankness.
- **Room password gates the room**: upheld. `src/lib/client/api.ts` and every route are unchanged.
- **Prompts stay hidden until played**: upheld, under the pack exception.
  - Pack content reaches the browser only in the `POST /api/packs` 200 response, after the password.
  - The picker and form import only types from `src/lib/packs/types.ts`.
  - `server-only-boundary.test.ts` and `npm run build` pass.
  - The `createRoom` exact-keys test (FT:1260) proves no pack field reaches `/api/rooms`.

## Unverified assumptions added

None. One external behaviour the config relies on: a `webServer.env` value overrides a `.env.local` value. I checked it in the installed Playwright and `@next/env` sources (see Doc claims); no test fakes it.

## Out-of-scope findings

- `e2e/packs-api.spec.ts:33` "an unset or blank PACKS_PASSWORD is 503 packs_unavailable…" now always skips under the Playwright harness, since `webServer.env` always sets `PACKS_PASSWORD`. The 503 path keeps its unit and route coverage (`src/lib/packs/unlock.test.ts`, `src/app/api/packs/route.test.ts`). Acceptance coverage of 503 would need a second web server or project with the variable blank; I left that as a follow-up.
- `e2e/packs-classics.spec.ts:31` and `e2e/packs-api.spec.ts:59` assert the unlocked list is exactly `["classics"]`. These assertions run on every acceptance run now (before, they were skipped without the env var), and they will fail once SCH-054 adds Pop culture unless that ticket updates them.
- `ConfirmAction` applies one `className` to the trigger, Confirm and Cancel, so the pack picker's Confirm and Cancel use the pack-button style. This is cosmetic, and `ConfirmAction` is SCH-052's.

## Verdict
verdict: needs_review
tip: f8ebdff
