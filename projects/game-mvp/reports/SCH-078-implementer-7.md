# SCH-078 implementer report (n=7)

- Ticket: SCH-078, branch `sch-078-saved-packs-form`, base `origin/main` (c397f29)
- Tip: `74fbb692a0e37ecd67b91ea7858d7d0da847797e` (one commit on top of c397f29)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-078-saved-packs-form`
- First pass (no rework). Checkout created fresh, so no own-commit check applied.

## Files touched

- `src/components/create-room-form.tsx`: `loadPack` becomes `loadPrompts(prompts, source)`; prefill and load-counter state; `validateCards()`; `showErrors(errors, "submit" | "save")` extracted from `handleSubmit` and shared with `validateCards`; renders `SavedPackList` (between Answer timer and "Prompt packs") and `SavePackControl` (`key={loadCount}`, `initialName={prefillName}`, no `onSaved`, after Add prompt); `onEmptied` focuses `SAVE_PACK_BUTTON_ID`.
- `src/components/create-room-form.test.tsx`: `afterEach` clears `localStorage`; new `describe("CreateRoomForm saved packs")` (pre-existing tests untouched).
- `e2e/saved-packs.spec.ts`: new Playwright spec, 3 tests (helpers imported from `e2e/helpers.ts`).
- `README.md`: new `### Saved packs` section beside `### Prompt packs`.

## Tests

- `npm test`: 66 files passed, 2010 tests passed, 63 skipped (the Redis skips REPO.md names as environmental).
- `create-room-form.test.tsx`: 104 passed.
- Invariants encoded: section/control render order; a saved load equals a ready-made load over the same starting cards (cards, counts, focus, errors cleared, password and timer kept); confirm only when cards hold content; Load disabled while submitting or drafting; save validation shows the same message as Create room and focuses the first invalid card field (collapsed drafted card is opened); a save never checks or clears password or timer errors and focus never goes to the password; a successful save clears card errors but keeps password error, and a later failed Create room replaces the whole set; prefill follows the last load and a ready-made load clears it; a save does not remount the control; deleting the only pack focuses Save as pack and leaves cards; create room after a saved load sends the form's password, timer, and the pack's prompts and leaves the stored pack unchanged.
- Acceptance spec `e2e/saved-packs.spec.ts`: command `timeout 400 run.sh <checkout> "npx playwright install chromium && npx playwright test e2e/saved-packs.spec.ts"` (earlier) and `npx playwright test e2e/saved-packs.spec.ts` at the final tip: 3 passed. No skips.
- Not testable through the UI: the criterion's "an alias containing `|`" example, because `parseAnswerLines` splits on `|`, so a card can never hold one. Over-long alias and empty prompt text are tested.

## Pre-existing tests edited

None. Only an `afterEach` line (`localStorage.clear()`) was added to the existing hook, as the ticket's Scope allows.

## Doc claims

README `### Saved packs` (code that makes each true):
- "Saved packs live only in that phone's browser storage (`localStorage`, key `schools:packs`). Nothing is sent to the server until a room is created from one": `src/lib/client/saved-packs.ts` `SAVED_PACKS_KEY`, no network call in it; room creation is the unchanged `createRoom` in the form.
- "shows a 'Your packs' list, with Load and Delete for each pack, once at least one is saved, and a 'Save as pack' button under the cards": `saved-pack-list.tsx` (returns null at zero packs), `create-room-form.tsx` render order.
- "Load replaces the cards (it asks first when any card holds text or answers); Delete asks first and leaves the cards alone": `confirm={hasContent}`, `ConfirmAction` in `saved-pack-list.tsx`; form test "Delete of the only pack ... leaves the cards".
- "A save holds the prompts and their accepted answers only, not the room password or the timer": `savePack(name, prompts)` signature, `SavedPackSchema`.
- "the cards must pass the same checks as Create room": `PromptListSchema` is what `CreateRoomRequestSchema.prompts` uses.
- "1 to `SAVED_PACK_NAME_MAX_LEN` characters ... at most `MAX_SAVED_PACKS` ... (both in `src/lib/game/limits.ts`)": `limits.ts`, `SavedPackSchema.name`, `savePack` `too_many_packs`.
- "Saving under the name of an existing pack, ignoring case and spacing, replaces that pack after a confirm": `normalizePackName` nameKey match in `savePack`, `ConfirmAction` "Replace <name>?" in `save-pack-control.tsx`.
- "A stored value the app cannot read, or one written by another version, reads as no saved packs; the next save or delete writes it afresh": `parseStored` returns `[]` on bad JSON or `v !== 1`; `savePack`/`deleteSavedPack` rewrite via `writePacks`.
- Code comment added: `/** "submit" replaces every field error; "save" replaces only the card errors and keeps the password and timer ones. */` on `showErrors` (`create-room-form.tsx`, the `mode` ternary).

## Pinned outputs

None.

## Mutation checks

Quoted line (`mutation-items.sh` at the final tip): `at 74fbb692a0e37ecd67b91ea7858d7d0da847797e cb3288e2d6258ab8`. It was run at this same tip before the breaks and again after; the hash matches.

Breaks ran in the `mutate-SCH-078` scratch (never the task checkout), provisioned with `npm ci` through run.sh (no codegen set). `tree-record.sh` on the task checkout before the scratch and after removing it: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match). Driver script (scratchpad, `mut.py`) applies one break, runs `npx vitest run src/components/create-room-form.test.tsx` or `npx playwright test e2e/saved-packs.spec.ts` via run.sh, prints the failing lines, then `git checkout -- .` and `git diff --exit-code`.

Unit items (`create-room-form.test.tsx`; break in `create-room-form.tsx` unless noted; the failing line is the item's own, first failure in its test):

| item | break | failing line |
|------|-------|--------------|
| 1415 order | `SavedPackList` block moved after `PromptPackPicker` | 1415 |
| 1428 errors exist before load | submit mode sets `{}` field errors (`showErrors` ternary) | 1428 |
| 1439 saved equals ready-made | field errors cleared only when `source === null` in `loadPrompts` | 1439 |
| 1440 saved result values | `setPassword("")` added in `loadPrompts` | 1440 |
| 1456 Edit shows pack answers | `onLoad` loads prompts with `answers: []` | 1456 |
| 1464 asks over content | `SavedPackList confirm={false}` | 1464 |
| 1469 no ask over blank | `confirm={true}` | 1469 |
| 1470 blank load fills cards | `onLoad={() => {}}` | 1470 |
| 1477 enabled initially | `disabled={true}` on the list | 1477 |
| 1480 disabled while submitting | `disabled={drafting}` on the list | 1480 |
| 1486 disabled while drafting | `disabled={submitting}` on the list | 1486 |
| 1511 message shown | `validateCards` failure shows `{fields: {}}` | 1511 |
| 1512 focus first invalid | `document.getElementById(first)?.focus()` replaced by `void first` | 1512 |
| 1516 same message as Create room | save failure maps every message to "x" | 1516 |
| 1522 collapsed before save | `toggleOpen` never closes | 1522 |
| 1524 collapsed card opened | `if (false && collapsed)` | 1524 |
| 1525 focus on opened answers | `focusAfterRender` line for `collapsed.id` removed | 1525 |
| 1532 password error precondition | submit mode sets `{}` | 1532 |
| 1535 password error kept by failed save | save mode replaces all errors (`true ? errors.fields`) | 1535 |
| 1536 focus not on password | first-invalid search also matches existing `fieldErrors` | 1536 |
| 1543 blank password not checked | `validateCards` parses the whole `CreateRoomRequestSchema` | 1543 |
| 1544 valid cards, blank password, saved | `validateCards` returns null when password is blank | 1544 |
| 1550 password error precondition | submit mode sets `{}` | 1550 |
| 1551 card error precondition | submit mode keeps only password/timer errors | 1551 |
| 1555 save succeeds | success path `return null` | 1555 |
| 1556 card error cleared | success path no longer calls `showErrors` | 1556 |
| 1557 password error kept | success path `setFieldErrors({})` (clears all) | 1557 |
| 1562 Create room replaces all | submit mode merges `{...prev, ...errors.fields}` | 1562 |
| 1572 prefill "Mine" | `initialName=""` | 1572 |
| 1576 ready-made load closes the field | counter bumped only for saved loads | 1576 |
| 1578 ready-made load clears prefill | `source?.savedPackName ?? prefillName` | 1578 |
| 1585 no remount on save | `setLoadCount` bumped in `validateCards` success | 1585 |
| 1596 emptied focuses Save as pack | `onEmptied={() => {}}` | 1596 |
| 1597 cards untouched | `onEmptied` replaces cards with one blank card | 1597 |
| 1606 replace updates count | `validateCards` returns the prompts doubled | 1606 |
| 1620 create room request | `onLoad` loads `pack.prompts.slice(0, 1)` (also `setPassword("")` fails it) | 1620 |
| 1621 stored pack unchanged | `onLoad` calls `savePack(pack.name, pack.prompts.slice(0, 1))` | 1621 |

Claimed cases in test names: "loads over blank cards at once" is 1469/1470; "neither checks nor clears" is 1535/1543; "does not remount" is 1585; "ready-made load clears it" is 1578. Rejected alternatives written as working implementations: save mode replacing all errors (1535), the whole-request parse (1543), the remount on save (1585), prefill kept across a ready-made load (1578).

E2E items (`e2e/saved-packs.spec.ts`; the spec's own failing line):

| item | break | failing line |
|------|-------|--------------|
| 36 list after reload | `SavedPackList` block removed | 36 |
| 37 "2 prompts" | `validateCards` returns the first prompt only | 37 (and 81 in the replace test) |
| 43 fresh context lists none | `saved-pack-list.tsx` `if (packs.length === 0) return null` removed | 43 |
| 47 load fills card 1 | `onLoad` no-op | 47 |
| 48 load fills card 2 | `onLoad` loads `slice(0, 1)` | 48 |
| 70 player sees current prompt | `handleSubmit` sends prompts reversed | 70 |
| 71 player never sees the other prompt | `handleSubmit` appends prompt 2 text to every prompt text | 71 |
| 81 "2 prompts" before replace | `validateCards` first-only | 81 |
| 87 count changes after replace | `saved-packs.ts` `savePack` keeps the old prompts on replace | 87 |
| 88 one pack after replace | `savePack` matches by exact name (append) and `parseStored` stops de-duplicating by name key | 88 |
| 92 delete removes section | `saved-pack-list.tsx` `deleteSavedPack(pack.id)` removed | 92 |
| 93 focus to Save as pack | `onEmptied={() => {}}` | 93 |
| 101 list visible | list removed | 101 |
| 102 name visible | list shows `pack.name.slice(0, 10)` | 102 |
| overflow (helper call `expectFitsBothThemes`, line 103) | list name span gets `whitespace-nowrap` | 103 |

Note: the single break "exact-name match in `savePack`" alone does not fail item 88, because `parseStored` de-duplicates by name key and hides the extra pack; the table row uses the two-part break above. `body { overflow-wrap: anywhere }` in `globals.css` already wraps a long name, so dropping the list span's own `wrap-anywhere` cannot fail the overflow check; `whitespace-nowrap` is the realistic break.

## Codegen, build, lint

- codegen: not set. `npm run lint` (eslint) and `npm run typecheck`: zero issues. `npm run build`: passes. `create-room-form.tsx` imports no server-only module (it imports only `src/lib/game/schemas`, `limits`, `src/lib/client/*`, components).
- `git diff --stat origin/main`: README.md, e2e/saved-packs.spec.ts, create-room-form.test.tsx, create-room-form.tsx only. No lockfile or tool-made changes.

## Invariant check

- No answer shown before the reveal: no answers rendered anywhere new (saved list shows name and prompt count only).
- One server-side matching function: no matching or comparison of answers added; pack-name matching is the existing `normalizePackName` in the control.
- Prompts stay hidden until played: the e2e spec proves a player's page never contains the other prompt; the request through `POST /api/rooms` is unchanged; no server code touched.

## Unverified assumptions added

None.

## Out-of-scope findings

- `e2e/helpers.ts` `advanceFromLobby` returns 409 with a single player, so the spec joins two players; no code change needed, noted for later specs.
- The ticket's criterion 60 example "an alias containing `|`" cannot be produced from the form (see Tests); the criterion text could drop it.
- The `CONTEXT.md` Design docs row for `design/M6.md` (the ticket's "On merge") is left for the manager.

## Verdict
verdict: needs_review
tip: 74fbb692a0e37ecd67b91ea7858d7d0da847797e
