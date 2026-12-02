# SCH-077 implementer report 3

- Ticket: SCH-077 Save as pack control
- Branch: sch-077-save-pack-control (base origin/main, which holds SCH-075)
- Tip: 030af2a6975875d93ac1fecf48250753db271c0b (one commit on top of origin/main)
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-077-save-pack-control
- The checkout did not exist before the call, so no own-commit check applied.

## Files touched
- `src/components/save-pack-control.tsx` (new, 171 lines): `SavePackControl`, `SavePackControlProps`, `SAVE_PACK_BUTTON_ID`.
- `src/components/save-pack-control.test.tsx` (new, 18 tests): rendered inside a `<form>`, `openField(name?)` helper, `it.each` tables for Enter, hide, name errors and accepted names, `localStorage` cleared per test and seeded through the real `savePack`.

## Tests
- `npx vitest run src/components/save-pack-control.test.tsx`: 18 passed.
- `npm test` (full suite): 65 files passed, 1974 tests passed, 63 skipped (Redis environmental skips).
- Invariants encoded:
  - The field and its error are tied together (`aria-invalid`, `aria-describedby`).
  - The name is checked before the cards, and cards are checked only at Confirm for a matching name.
  - Replace keeps the id and uses the typed (trimmed) name.
  - Errors keep the field open and the typed name.
  - Busy state disables the field, Save and Confirm.
  - Escape in the confirm closes only the confirm.
- No acceptance spec added or edited. No pre-existing test edited.
- Enter "never submits" is asserted through `fireEvent.keyDown` returning `false` (default prevented). jsdom does not perform implicit form submission on a keydown, so a submit-handler spy could not fail. I dropped that assertion and the spy; the form wrapper stays.

## Doc and comment claims
Comments added: two doc comments in `SavePackControlProps`.
- `/** Prefill for the name field; read once, when the control mounts. */` is true: `useState(initialName)` in `save-pack-control.tsx:SavePackControl` reads it once.
- `/** Checks the form's cards only, shows their field errors, and returns the prompts or null. */` is the contract the component relies on (`validateCards` is called in `save()` and null returns without saving).

## Pinned outputs
None.

## Mutation checks
- Built from `mutation-items.sh` line `at 030af2a6975875d93ac1fecf48250753db271c0b 52d810c121e0ddb0`. The final-tip run gives the same hash, so no test file changed after the table was built.
- Ran in the `mutate-SCH-077` scratch (removed afterward). Provisioning: `npm ci`, run through run.sh. Codegen is not set.
- `tree-record.sh` of the task checkout before and after: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times. They match.
- Breaks were made in `src/components/save-pack-control.tsx` in the scratch and reset after each. The runner is `/tmp/claude-1000/implementer-SCH-077/mut.py`.
- Where two rows or tests fail with the same message, vitest prints the stack once, so the other row's line shows as `?` in the runner. The failing line is the shared assertion, and each such row failed in its own test.
- Source lines of the breaks are omitted here; each is the change described in the table, in the named component function.

| item (test file line) | break | failing line |
|---|---|---|
| 59 test; 61 button id | `id` set to a literal | 61 |
| 62 field absent before click | field always rendered (`{true && (`) | 62 |
| 64 value is `initialName` | `useState("")` | 64 |
| 65 field focused | drop `focusAfterRender = "field"` | 65 |
| 68 test; 70 disabled true | button `disabled={false}` | 70 |
| 72 disabled false after rerender | button `disabled={true}` | 72 |
| 78 row new name Enter | Enter with no match does nothing | 78 |
| 79 row matching name Enter | Enter calls `save()` directly, skipping the confirm (rejected alternative) | 79 |
| 85 Enter default prevented | drop `e.preventDefault()` | 85 |
| 92 row Escape; 97 field hidden | Escape does not hide | 97 |
| 93 row Cancel; 97 | Cancel handler no-op | 97 |
| 98 focus to button | hide drops focus return | 98 (Cancel row; Escape row shares the assertion) |
| 99 reopen shows typed name | hide resets name to `initialName` | 99 (Cancel row; Escape row shares it) |
| 105 row blank | blank message check forced false | 111 (message lookup) |
| 106 row 31 chars | message text changed | 111 (message lookup) |
| 112 aria-invalid | attribute dropped | 112 |
| 113 aria-describedby | attribute dropped | 113 |
| 114 nothing stored on name error | name-error path writes to storage | 114 |
| 115 `validateCards` not called | cards checked before the name | 115 |
| 119 row 30 chars | length >= 30 rejected | 125 |
| 120 row collapse to 30 | length checked on trimmed raw text before collapse (rejected alternative) | 125 |
| 125 saved names | same two breaks | 125 |
| 136 order, first entry | `savePack(..., 0)` so it sorts last | 136 |
| 137 prompts saved | other prompts saved | 137 |
| 138 field hidden after save | success does not close | 138 |
| 139 status text | no `setStatus` | 139 |
| 140 focus to button | no focus return on save | 140 |
| 141 `onSaved` | call removed | 141 |
| 142 `validateCards` once | called twice | 142 |
| 150 nothing stored on null | null result saves other prompts | 150 |
| 151 name kept on null | null clears name | 151 |
| 152 no storage error on null | null shows storage error | 152 |
| 153 no `aria-invalid` on null | `aria-invalid` always true | 153 |
| 154 `onSaved` not called on null | null calls `onSaved` | 154 |
| 166 "Replace Friday?" | match never found | 166 |
| 167 no `validateCards` before Confirm | `validateCards` called at render of the confirm | 167 |
| 168 storage unchanged before Confirm | write at render of the confirm | 168 |
| 171 Cancel leaves storage identical | Cancel inside the slot saves | 171 |
| 175 Confirm calls `validateCards` once | Confirm no-op | 175 |
| 177 one pack | replace saves under another name | 177 |
| 178 id kept, typed name | save under stored name (`match.name`) | 178 |
| 179 "Saved friday." | status uses the raw typed name | 179 |
| 190 once at Confirm | `validateCards` twice | 190 |
| 191 nothing written on null at Confirm | null saves | 191 |
| 192 field kept on null at Confirm | null closes field | 192 |
| 201 Escape closes confirm | Escape swallowed in the slot | 201 |
| 202 field stays open | Escape also hides the field | 202 |
| 215 too-many message | storage messages swapped | 215 |
| 216 storage unchanged | error path removes the item | 216 |
| 217 name kept | error path clears name | 217 |
| 218 no Saved status | error path sets a status | 218 |
| 223 matching name saves at cap | client-side cap check before `savePack` | 223 |
| 224 "Saved pack 3." | no `setStatus` | 224 |
| 236 storage-failed message | storage messages swapped | 236 |
| 237 stored unchanged | error path removes the item | 237 |
| 238 name kept | error path clears name | 238 |
| 239 no Saved status | error path sets a status | 239 |
| 243 name error replaces storage error | stale error kept | 243 |
| 252 field enabled when not busy | field `disabled={true}` | 252 |
| 253 Save enabled | Save `disabled={true}` | 253 |
| 256 field disabled when busy | field `disabled={false}` | 256 |
| 257 Save disabled when busy | Save `disabled={false}` | 257 |
| 258 name kept when busy | value blanked while busy | 258 |
| 263 Confirm enabled (opposite state first) | ConfirmAction `disabled={true}` | 263 (via `confirmButton()` in the line) |
| 265 Confirm disabled when busy | ConfirmAction `disabled={false}` | 265 |
| 267 Confirm enabled again | Confirm stays disabled after busy ends (latch) | 267 |

Stated choices: "name checked before cards" is the 115 break (cards before name). "Fits only after whitespace collapse" is the 120/125 rejected-alternative break. "Replace confirm before cards" is the 167 break.

Tests and assertions deleted because no break could fail them: a submit-handler spy (jsdom does not submit on keydown), an `alert` role query (the control renders no alert role), `field() not null` after a name error (the error text already requires the open field), `length === MAX` after a replace at the cap (redundant with the pack assertions), and "no could-not-save text after a name error" (single error state).

## Codegen, build, lint
- Codegen: not set.
- `npm run build`: passes.
- `npm run lint && npm run typecheck`: zero issues.

## Invariant check
- No answer shown before the reveal: not touched.
- One server-side matching function: not touched. Pack-name matching reuses `normalizePackName`; no answer comparison.
- Prompts stay hidden until played: not touched. Packs live in the host's own `localStorage`.

## Unverified assumptions added
None. The ticket's field covers the throwing `setItem` fake. jsdom `localStorage` stands in for the browser's, and `savePack` and `useSavedPacks` are real code in the tests.

## Out-of-scope findings
None.

## Verdict
verdict: needs_review
tip: 030af2a6975875d93ac1fecf48250753db271c0b
