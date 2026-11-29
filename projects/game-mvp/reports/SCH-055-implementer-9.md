# SCH-055 implementer report 9 (resume after Re-spec 1 and 2)

- Ticket: SCH-055, Add the password-gated pack picker to the create form
- Branch: `sch-055-pack-picker`, two commits on `origin/main` (ce2060e): f8ebdff (the earlier work, which Re-spec 2 says stands) and b9ad559 (this pass)
- Tip: b9ad5592a6c059fd510ae00c27c06790cbd4cda5
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-055-pack-picker`
- Base: `origin/main` = ce2060e. The branch already contained it, so no rebase was needed: `checkout.sh task` reused the checkout at f8ebdff, and `git merge-base --is-ancestor origin/main HEAD` held.
- Own-commit check: skipped by rule. The checkout had no `origin/sch-055-pack-picker` ref before the call (`git rev-parse --verify -q` returned 1), and the post-call tip equalled the pre-call tip (f8ebdff).

## What this pass changed (Re-spec 2)

- `e2e/packs-api.spec.ts`:
  - `configured` is now typed `string` (it was `string | undefined`).
  - Deleted the test "an unset or blank PACKS_PASSWORD is 503 packs_unavailable whatever password is sent".
  - Deleted the `test.skip(configured === undefined, …)` guards in the wrong-password test and the right-password test, plus the `configured!` non-null assertions they made necessary.
  - Every other assertion is kept as it was, including the `["classics"]` id list as it stands on the base.
- `e2e/packs-classics.spec.ts`:
  - `configured` is now typed `string`.
  - Deleted the describe-level `test.skip(configured === undefined, …)`.
  - Every assertion is kept, including the `["classics"]` list.
- `e2e/prompt-packs.spec.ts:55`:
  - `expect((await retried).status()).toBe(403);` became `await retried;`. It is now a wait that only orders the next check, with no assertion.
  - The first wrong-password Enter still asserts 403 at line 42.

## Files touched (whole branch against `origin/main`)

- `src/components/prompt-pack-picker.tsx` (new, `"use client"`): the picker. Locked and unlocked states, the inline error, the busy state, Enter handling, and focus moved through a container ref.
- `src/components/create-room-form.tsx`: `packCards` (the pure card-replacement function), `loadPack`, the `unlock` prop, and the `PromptPackPicker` render with `confirm` and `disabled`.
- `src/components/prompt-pack-fixture.ts` (new): local two-pack test fixture.
- `src/components/prompt-pack-picker.test.tsx` (new): picker unit tests.
- `src/components/create-room-form.test.tsx`: the `unlockPacks` mock entry, the optional `unlock` argument on `renderPrompts`, and the pack rows.
- `e2e/packs-password.ts` (new): the shared `PACKS_PASSWORD` constant. The file has no imports.
- `e2e/prompt-packs.spec.ts` (new): the end-to-end flow at 375 px.
- `e2e/packs-api.spec.ts`, `e2e/packs-classics.spec.ts`: the Re-spec 2 edits above.
- `playwright.config.ts`: `PACKS_PASSWORD` in `webServer.env`.
- `README.md`: the "Prompt packs" create-form paragraph and the Browser-tests sentence. Both are unchanged from f8ebdff.

## Tests run

- Unit suite `npm test`: 49 files; 1693 passed, 63 skipped, 0 failed. The skips are the existing Redis and env-gated tests.
  - `src/app/api/packs/route.test.ts` passed, unedited.
  - `src/lib/packs/unlock.test.ts` passed, unedited.
  - Together they cover the 503 path.
- Acceptance setup: `npx playwright install chromium`, run through run.sh in the task checkout.
- Full acceptance run (the harness config changed). Command: `timeout 580 npm run test:e2e -- --reporter=list`, run through run.sh in the task checkout.
  - Result: **83 passed, 0 skipped, 0 failed**.
  - `e2e/packs-api.spec.ts`: 7 tests, all passed, none skipped. That is 4 request-validation tests, the length-limit test, the wrong-password 403 test, and the right-password test.
  - `e2e/packs-classics.spec.ts`: 4 tests, all passed, none skipped.
  - All of these ran against the harness password.
- Acceptance spec edited in this pass: `e2e/prompt-packs.spec.ts`. It ran inside the full run above, which is the run the ticket asks for, and passed.
  - Each mutation check below also ran it alone with `npx playwright test e2e/prompt-packs.spec.ts --reporter=json`.
- Invariants the tests encode (unchanged from f8ebdff):
  - Pack content reaches the client only through the unlock response.
  - The `createRoom` payload has exactly `password`, `prompts`, and `timerSeconds`.
  - Loaded card ids are fresh, numbered from the counter.
  - The pack buttons are disabled while drafting or submitting, while the input and Unlock stay enabled.
  - Enter in the pack input is default-prevented and does not submit the form.

## Pre-existing tests edited

- `src/components/create-room-form.test.tsx`:
  - The `vi.mock("@/lib/client/api")` factory gains `unlockPacks`.
  - `renderPrompts` gains an optional `unlock` argument; existing callers pass nothing.
  - No assertion changed. Rule: the minimum-setup-change rule; Scope names the factory edit.
- `e2e/packs-api.spec.ts`:
  - `configured` now reads the shared constant and is typed `string`.
  - Test "an unset or blank PACKS_PASSWORD is 503 packs_unavailable whatever password is sent" is deleted.
  - In "a wrong password is 403 wrong_password, including one of a different byte length" and "the right password, padded with spaces, returns the shipped pack list with no-store", the skip guards and the `configured!` non-null assertions are removed.
  - Rule: Scope Re-spec 2 bullets 1-3, and criterion 17.
- `e2e/packs-classics.spec.ts`:
  - `configured` now reads the shared constant and is typed `string`.
  - The describe-level skip guard is deleted.
  - Rule: Scope Re-spec 2 bullets 1 and 3.

## Doc claims

- No doc or comment sentence was added or changed in this pass.
- The sentences that remain from f8ebdff were listed and checked in `SCH-055-implementer-5.md` (Doc claims), and the code they describe is unchanged.
- I reread the comment "playwright.config.ts gives the dev server this PACKS_PASSWORD." in both pack API specs. It is still true: `playwright.config.ts` `webServer.env` sets `PACKS_PASSWORD`, imported from `e2e/packs-password.ts`.

## Pinned outputs

None.

## Mutation checks

**Setup**
- All checks ran in the `mutate-SCH-055` scratch: `checkout.sh scratch "$PROJECT_DIR" mutate-SCH-055 sch-055-pack-picker sch-055-pack-picker`, at b9ad559.
- The task tree was clean and fully committed, so nothing needed copying into the scratch.
- Provisioning commands, run in the scratch through run.sh: `npm ci` and `npx playwright install chromium`. No codegen is configured.

**Tree records**
- `tree-record.sh` on the task checkout before the scratch: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, with an empty status listing.
- After `checkout.sh remove … mutate-SCH-055`: the same hash, with an empty listing. They match.

**Method**
- A script made one break at a time, ran the named test file, and recorded the failing line in that test file for each failure.
- Unit files ran under vitest with the JSON reporter. The spec ran alone under Playwright with the JSON reporter.
- After each break the script ran `git checkout -- <file>` and then `git diff --exit-code`. Every break reset clean.
- No break had a missing find string, and none produced no failure.

`mutation-items.sh <task checkout> origin/main`, run after the last edit, prints items only in the three files below. The pack API specs' edits are deletions plus the type change, and the script prints no items for them. I added rows for the loop assertions FT:1087 and FT:1317 because the test names claim those cases.

Legend:
- Production code: PK = `src/components/prompt-pack-picker.tsx`, CF = `src/components/create-room-form.tsx`, CA = `src/components/room/confirm-action.tsx`, PC = `playwright.config.ts`.
- Tests: PT = `src/components/prompt-pack-picker.test.tsx`, FT = `src/components/create-room-form.test.tsx`, ES = `e2e/prompt-packs.spec.ts`.
- Production-code line numbers are as of b9ad559; those files are unchanged since f8ebdff.

### Picker unit tests (PT)

| item | break | failing assertion |
|---|---|---|
| PT:70 test | rows PT:72-81 | PT:72-81 |
| PT:72 | PK:93 `type="password"` → `"text"` | PT:72 |
| PT:73 | PK:80 drop `aria-labelledby` from the section | PT:73 |
| PT:75 | PK:108 → `disabled={busy}` | PT:75 |
| PT:77 (whitespace counts as blank) | PK:108 → `password === ""`, untrimmed (the rejected alternative) | PT:77 |
| PT:79 | PK:108 → `password.trim().length < 20` | PT:79 |
| PT:81 | PK:96 onChange ignores `""` | PT:81 |
| PT:84 row "blank" | PK:60 Enter guard drops the blank check | PT:93 |
| PT:84 row "whitespace-only" | PK:60 guard → `password === ""` | PT:93 (that row only) |
| PT:93 | as the two rows above | PT:93 |
| PT:96 test, PT:104 | PK:99 drop `e.preventDefault()` | PT:104 |
| PT:105 | PK:100 drop `void tryUnlock()` from keydown | PT:105 |
| PT:108 test, PT:112 | PK:111 always shows "Unlocking…" | PT:112 |
| PT:115 | PK:108 → `disabled={password.trim() === ""}` | PT:115 |
| PT:116 | PK:111 always shows "Unlock" | PT:116 |
| PT:117 | PK:94 add `disabled={busy}` to the input | PT:117 |
| PT:119 | PK:96 onChange ignored while busy | PT:119 |
| PT:125 | PK:60 drop the `inFlight` guard | PT:125 |
| PT:128 | PK:66 drop `setBusy(false)` | PT:128 |
| PT:129 | PK:111 → `busy \|\| error !== null ? "Unlocking…"` | PT:129 |
| PT:132 test, PT:135 | PK:94 add `disabled={disabled}` to the input | PT:135 |
| PT:136 | PK:108 → `disabled \|\| busy \|\| …` | PT:136 |
| PT:141 row wrong_password | PK:23 → "Try again." | PT:160 |
| PT:141 row packs_unavailable | PK:24 → `return error.message` | PT:160 |
| PT:141 row network_error | PK:25 add `network_error` → "Network problem." | PT:160 |
| PT:141 row store_unavailable | PK:25 generic text unless `network_error` | PT:160 |
| PT:160 | as the four rows | PT:160 |
| PT:161 | PK:73 add `setPassword("")` on error | PT:161 |
| PT:162 | PK:66 move `setBusy(false)` into the ok branch | PT:162 |
| PT:163 | PK:115 add `role="alert"` | PT:163 |
| PT:165 | PK:72 drop the wrong_password focus | PT:165 |
| PT:166 | PK:55 drop `select()` | PT:166 |
| PT:168 | PK:72 focus the input on every error | PT:168 (the other three rows) |
| PT:173 | PK:63 drop `setError(null)` | PT:173 |
| PT:174 | PK:60 first press after an error only clears it | PT:174 |
| PT:180 row plain | PK:140 aria-label → `Load ${name}` | PT:188 |
| PT:180 row confirm | PK:128 `subject` → `pack.name` | PT:188 |
| PT:186 | PK:84 render the locked and unlocked states together | PT:186 (both rows) |
| PT:188 (response order, not alphabetical) | PK:69 sort the packs by name (the rejected alternative) | PT:188 (both rows) |
| PT:190 | PK:31 drop the name span | PT:190 |
| PT:191 | PK:32 drop the theme span | PT:191 |
| PT:192 | PK:33 "prompts" → "prompt" | PT:192 |
| PT:194 | PK:68 drop the first-pack focus | PT:194 (both rows) |
| PT:194, the confirm row's claim (a ConfirmAction trigger) | PK:140/52 focus `[data-pack]`, set only on plain buttons | PT:194 (confirm row only) |
| PT:197 test, PT:199 | PK:84 render both states | PT:199 |
| PT:200 | PK:122 drop the empty-list message | PT:200 |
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
| FT:1085 | CF:62 `[...prompts].reverse().map(` | FT:1085 |
| FT:1086 | CF:291 drop the focusAfterRender of the first card | FT:1086 |
| FT:1087 (ids no earlier card used) | CF:63 `newCard(i, …)`, numbering from the card's index as `toDrafts` does | FT:1087 |
| FT:1089 | CF:63 `draft: "idle"` | FT:1089 |
| FT:1090 | CF:63 `formatAnswerLines(p.answers.slice(0, 1))` | FT:1090 |
| FT:1094 | CF:63 answers joined without aliases | FT:1094 |
| FT:1099 test, FT:1106 | PK:38 default `unlock` → a local stub | FT:1106 |
| FT:1107 | PK:123 render only the first pack | FT:1107 |
| FT:1110 test, FT:1113 | CF:417 drop `unlock={unlock}` | FT:1113 |
| FT:1114 | PK:64 also call the client `unlockPacks` | FT:1114 |
| FT:1117 test, FT:1126 | PK:99 drop `preventDefault` | FT:1126 |
| FT:1127 | PK:100 drop `tryUnlock` from keydown | FT:1127 |
| FT:1128 | PK:100 add `e.currentTarget.form?.requestSubmit()` | FT:1128 |
| FT:1131 row "every card blank" | CF:414 `confirm={true}` | FT:1152 |
| FT:1131 row "whitespace-only" (whitespace counts as blank) | CF:201 untrimmed `p.text !== "" \|\| p.answers !== ""` | FT:1152 |
| FT:1131 row "prompt text" | CF:201 checks answers only | FT:1155 |
| FT:1131 row "answers only" | CF:201 checks text only | FT:1155 |
| FT:1148 | CF:417 drop `unlock={unlock}` | FT:1148, through its `loadButton` helper (FT:56): "Load Zebra pack" not found, in every row |
| FT:1152 | as the asks=false rows | FT:1152 |
| FT:1155 | as the asks=true rows | FT:1155 |
| FT:1161 | CA:33 drop `setOpen(false)` | FT:1161 |
| FT:1161, Escape iteration | CA:56 `"Esc"` | FT:1161 |
| FT:1161, Cancel iteration | CA:73 Cancel no-op | FT:1161 |
| FT:1162 | CA:33 cancel calls `onConfirm()` | FT:1162 |
| FT:1163 | CA:28 drop the trigger focus | FT:1163 |
| FT:1167 | PK:131 `onConfirm` no-op | FT:1167 |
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
| FT:1231 | CF:71 targets any card with text | FT:1231 |
| FT:1232 | CF:521 `> MAX_PROMPTS` | FT:1232 |
| FT:1234 | CF:63 `draft: "idle"` (no regenerate) | FT:1234 |
| FT:1236 | CF:284 also mark the new ids removed | FT:1236 |
| FT:1239 | CF:232 remove the next card | FT:1239 |
| FT:1240 | CF:521 count `nextPromptId.current` | FT:1240 |
| FT:1244 | CF:414 `confirm={false}` | FT:1244 |
| FT:1246 | CF:281 ignore a repeat pick of the same pack (ref) | FT:1246 |
| FT:1247 | CF:292 keep each position's old answers | FT:1247 |
| FT:1250 test, FT:1258 | CF:285 set `inFlight.current = true` on load | FT:1258 |
| FT:1260 (exact keys) | CF:337 `createRoom({ ...parsed.data, pack: true })` | FT:1260 |
| FT:1261 | CF:63 answers joined without aliases | FT:1261 |
| FT:1264 row "a draft is in flight" | CF:415 `disabled={submitting}` | FT:1294 |
| FT:1264 row "the form is submitting" | CF:415 `disabled={drafting}` | FT:1294 |
| FT:1290 | PK:94 input `disabled={disabled}` | FT:1290 (both rows) |
| FT:1291 | PK:108 Unlock `disabled \|\| …` | FT:1291 (both rows) |
| FT:1294 | as the rows | FT:1294 |
| FT:1296 (draft row) | CF:415 disabled while any card is drafted | FT:1296 |
| FT:1296 (submitting row) | CF:415 disabled while `formError !== null` | FT:1296 |
| FT:1311 test, FT:1314 | CF:61 `cards.slice(1).map(...)`, which drops the first current id | FT:1314 |
| FT:1316 | CF:63 `newCard(nextId, …)` | FT:1316 |
| FT:1317 (ids from the counter, not the index) | CF:63 `newCard(i, …)`, the `toDrafts` numbering (the rejected alternative); also `newCard(nextId + i - 2, …)` | FT:1317 |
| FT:1318 | CF:65 `nextId: nextId` | FT:1318 |
| FT:1319 | CF:63 `pending: "queue"` | FT:1319 |
| FT:1321 (the objectContaining inside FT:1319) | CF:63 `pending: "queue"`; also `draft: "idle"` | FT:1319 |

### Acceptance spec (ES)

| item | break | failing assertion |
|---|---|---|
| ES:13 | PK:99 skip `preventDefault` when Room password has a value, so a valid form submits | ES:13 (via the second `expectNotSubmitted`, ES:56) |
| ES:14 | PK:100 Enter also runs `history.replaceState(…, "/packs")` | ES:14 |
| ES:15 | PK:99 drop `preventDefault`, so the invalid form submits | ES:15 |
| ES:16 | PK:115 give the error `role="alert"` | ES:16 |
| ES:19 test | rows below | — |
| ES:33 | PK:87 label "Pack password" → "Packs password" | ES:33 |
| ES:34 | PK: add "Includes Classics" text in the locked state | ES:34 |
| ES:35 (locked no-overflow call) | PK:89 input row `style={{ minWidth: 600 }}` | `e2e/helpers.ts:54` through ES:35 |
| ES:42 (`.env.local` cannot change the result) | PC:30 drop `PACKS_PASSWORD` from `webServer.env` (server answers 503) | ES:42 |
| ES:43 | PK:23 → "Try again." | ES:43 |
| ES:44 | PK:55 drop `select()` | ES:44 |
| ES:44 (second break) | PK:72 drop the wrong_password focus | ES:44 |
| ES:53-55 (the `retried` wait) | none; it is a wait that only orders the next check, and it carries no assertion (Scope, Re-spec 2) | — |
| ES:61 | PK:68 drop the first-pack focus | ES:61 |
| ES:62 | PK:84 render both states | ES:62 |
| ES:63 (unlocked no-overflow call) | PK:121 packs div `style={{ minWidth: 600 }}` | `e2e/helpers.ts:54` through ES:63 |
| ES:67 | CF:414 `confirm={true}` | ES:67 |
| ES:68 | CF:416 `onPick={() => {}}` | ES:68 |
| ES:70 | CF:63 card text `""` | ES:70 |
| ES:79 | PK:129 drop `question` | ES:79 |
| ES:81 | CA:33 drop `setOpen(false)` | ES:81 |
| ES:82 | CA:33 cancel calls `onConfirm()` | ES:82 |
| ES:83 | CA:28 drop the trigger focus | ES:83 |
| ES:87 | PK:131 `onConfirm` no-op | ES:87 |
| ES:90 | CF:63 answers `""` | ES:90 |
| ES:91 | CF:292 a load starts a draft of card 1 | ES:91 |
| ES:97 | CF:311 submit drops the first card | ES:97 |
| ES:106 | CF:311 submit reverses the cards | ES:106 |

## Codegen, build, lint

- codegen: not configured.
- `npm run build`: passes.
- `npm run lint && npm run typecheck`: zero issues, test files included.
- `git diff --stat origin/main` lists only the 11 files above. There are no lockfile, formatting, editor, or cache changes.
- Every stage ran; I skipped none.

## Invariant check

- **No answer shown before the reveal**: upheld. No room view changed.
- **One server-side matching function**: upheld. `hasContent` checks only for blank fields.
- **Room password gates the room**: upheld. Neither `src/lib/client/api.ts` nor any route changed.
- **Prompts stay hidden until played**: upheld, under the pack exception.
  - The client modules import only types from `src/lib/packs/types.ts`.
  - `server-only-boundary.test.ts` and the build pass.
  - The `createRoom` exact-keys test (FT:1260) proves no pack field reaches `/api/rooms`.

## Unverified assumptions added

None.

## Out-of-scope findings

- `e2e/packs-classics.spec.ts:32` and `e2e/packs-api.spec.ts:50` assert that the unlocked id list is exactly `["classics"]`.
  - These now run on every acceptance run.
  - Sibling SCH-054 must change them, as Scope notes; whichever ticket merges second takes the other's lines.
- Cosmetic: `ConfirmAction` applies one `className` to the trigger, Confirm, and Cancel, so the pack picker's Confirm and Cancel use the pack-button style. `ConfirmAction` belongs to SCH-052; noted in report 5.

## Verdict
verdict: needs_review
tip: b9ad5592a6c059fd510ae00c27c06790cbd4cda5
