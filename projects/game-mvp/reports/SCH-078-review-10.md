# SCH-078 review (n=10)

- Branch `sch-078-saved-packs-form`, tip `d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1`, base `origin/main` (c397f29). This is a full review after Rework 1. Review-8 bounced `74fbb692`.
- Rework delta `74fbb692..d2ccd2e`: only `src/components/create-room-form.test.tsx` changed. It adds one line (1510) and renames one test (1529). Nothing else changed.
- Full diff: `README.md`, `e2e/saved-packs.spec.ts`, `src/components/create-room-form.tsx`, `src/components/create-room-form.test.tsx`.

## Rework 1 Required fixes

1. 1510 `expect(savedNames()).toEqual(["Other"]);` directly after `save("Fresh")`: **landed verbatim**. The implementer recorded a failing break for it in both rows. This was the break review-8 named (save only the valid cards), and the store held `["Fresh", "Other"]`.
2. 1529 rename to `"keeps a shown password error on a failed save and focuses the card field, not the password"`: **landed verbatim**. The body is unchanged, and the new name claims only what 1536 and 1537 assert.

## Blocking findings

1. `src/components/create-room-form.test.tsx:1512`, `:1513`, `:1517` - test - stale mutation rows.
   - What: these items are in the `it.each` test at 1502, which the rework changed by inserting the assertion at 1510 above them. Their only rows are in implementer-7 (as 1511, 1512, 1516), and those breaks ran against the old test body. Implementer-9 re-ran only the 1510 break. For the other rows it states "that table's rows stand with line numbers +1", which no run backs.
   - Rule: a row stops matching once the item's test changes after the row was recorded. So these three items, in both table rows, have no valid record.
   - Why it matters: an assertion inserted above other items can make a break fail at the new line instead of the item's own. The implementer hit exactly that the other way round with the first placement of 1510.
   - My expectation: none of the three breaks writes to storage, since the failure path still returns `null`. So I expect 1510 to pass under each of them and the result to stand. But the rule asks for a run, not a reading.
   - Direction: in a `mutate-SCH-078` scratch at the current tip, re-run these three implementer-7 breaks, both `it.each` rows each:
     - `validateCards` failure shows `{ fields: {}, form: ... }`, expected to fail at 1512;
     - `document.getElementById(first)?.focus()` replaced by `void first` in `showErrors`, expected to fail at 1513;
     - the save failure maps every message to `"x"`, expected to fail at 1517.
   - Record each failing `file:line` in the Mutation checks. No test or code change is needed if each fails on its own line.

## Acceptance criteria

1. No "Your packs" with zero packs, the section between the timer and "Prompt packs", Save as pack after Add prompt and before Create room: **pass**. The unit test at 1399-1416 checks the order of all nine elements in the document. The e2e spec checks zero packs at 43 and the section's removal at 92.
2. A saved load gives the same result as a ready-made load: **pass**. 1419-1449 compares `formState()` across both loads. The rate-limit notice is cleared by the shared `loadPrompts` (`create-room-form.tsx:301`).
3. Confirm over content, immediate load over blank cards, Load disabled while submitting or drafting: **pass**. Covered at 1459-1471 and 1473-1488. Cancel is covered in `saved-pack-list.test.tsx`.
4. (respec 1) Save validation, including "writes nothing": **pass**. 1510 now checks that the store is unchanged. The message, focus and Create-room match are checked at 1512-1517, the collapsed card at 1520-1527, the kept password error and focus at 1529-1538, and the blank password at 1540-1546. The record for 1512, 1513 and 1517 is stale (finding 1). That is a record problem, not a criterion failure. The `|` alias and invalid-timer examples cannot occur through the form, as review-8 already noted.
5. (respec 1) A successful save clears card errors and the form error and keeps the password error; a later Create room replaces everything: **pass**. Covered at 1548-1564. `showErrors` save mode is at `create-room-form.tsx:319-324`. Typing never clears field errors (the only `setFieldErrors` calls are at 299, 320 and 367), so 1563 can fail.
6. (respec 1) The prefill follows saved loads and is cleared by a ready-made load, and a save does not remount the control: **pass**. Covered at 1568-1580 and 1582-1587. The form passes no `onSaved`, and `key={loadCount}` changes only in `loadPrompts`.
7. Deleting the only pack focuses Save as pack and leaves the cards: **pass**. Unit test 1591-1599, e2e 93.
8. Load, Save over a stored name, and Delete update the list without a reload: **pass**. Unit test 1601-1608, e2e 87-88 and 92.
9. (respec 2) Create room after a saved load sends the form's password and timer and the pack's prompts, and the stored pack is unchanged: **pass**. Covered at 1611-1623.
10. (respec 1) The ready-made pick is unchanged and pre-existing assertions are unchanged: **pass**. The only pre-existing change is `localStorage.clear()` in `afterEach`, which Scope allows. 104 tests pass in the file.
11. README saved-packs section: **pass**. Unchanged since review-8, which read it against the code. It quotes no number other than the limit constants.
12. `e2e/saved-packs.spec.ts`: **pass**, judged by reading the spec and implementer-7's run and mutation record. The spec is unchanged since then, and I did not run it.
13. Type check, lint and build pass, with no server-only import: **pass**. I ran lint and typecheck clean. The build is per implementer-7, and production code has not changed since.
14. No INVARIANTS.md regressions: **pass**.

## Invariants touched

- No answer shown before the reveal (`src/components/**`): **holds**. The list shows only names and prompt counts, on the host's create form.
- One server-side matching function: **holds**. No answer comparison was added.
- Prompts stay hidden until played: **holds**. Saved packs stay in `localStorage`, and the room request is the unchanged `createRoom`. The e2e spec at 71 checks the player page for the other prompt.
- Room password gates the room: none of its paths are touched. Note that `src/components/**` is not in its Paths.

I checked the spec-checklist items (Contracts, Scope, Naming, Game rules), and the diff violates none of them. The names `loadPrompts`, `SAVE_PACK_BUTTON_ID` and `schools:packs` match design/M6.md.

## Mutation record

- I ran `mutation-items.sh` on the task checkout against `origin/main`. It printed `at d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1 35c7fa40b5a9b1ad`, which equals the hash quoted in implementer-9. No acceptance-test report exists for this ticket.
- The new item 1510 has a row in implementer-9 that fails on its own line in both rows.
- Every other unit item matches an implementer-7 row, with line +1 from 1511 on, and their tests did not change. The exceptions are 1512, 1513 and 1517, whose test changed (finding 1).
- 1536 and 1537 sit in the renamed test. Only the title changed and the body did not, so I treat their rows as still valid.
- The e2e items (14) match implementer-7 rows, and the spec is unchanged.

## UI inspection

Not re-run. The production code and markup at `d2ccd2e` are byte-identical to `74fbb692`: the delta touches only the unit test file. Review-8 ran the inspection at 375 and 1280 px on that same UI and found no overflow, overlap, or unintended mid-word wrap.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so no bot ran.

## Non-blocking notes

- `create-room-form.tsx:448`: the explicit `(pack: SavedPack)` annotation is the only use of the `type SavedPack` import. The sibling `onPick` at 455 relies on inference.
- `create-room-form.test.tsx:1395`: `focusedLabel` holds whether the first prompt text field has focus. `firstTextFocused` would say what it holds.
- `create-room-form.test.tsx:1503-1507`: the `it.each` body repeats the seed, load and Edit steps of `loadOtherAndEditAnswers` (1492).
- `validateCards` (340) and `handleSubmit` (357-360) build the same `prompts` mapping twice.

## Coverage

- I reviewed all four changed files: the full diff, plus the rework delta line by line. I also checked `schemas.ts` (`PromptListSchema`, `CreateRoomRequestSchema`), the form's `collectErrors` and `fieldOrder`, and the implementer-7 and implementer-9 reports.
- I ran `npm ci`, `npm run lint` and `npm run typecheck` (clean), and `vitest run` on `create-room-form.test.tsx`, `saved-pack-list.test.tsx` and `save-pack-control.test.tsx` (142 passed). I also ran `mutation-items.sh`. I ran no acceptance or e2e tests, per my role.
- REPO.md checklist:
  - Every diff: no Next.js API use, no request-data reads, and the "use client" form imports only `@/lib/game/*`, `@/lib/client/*` and components.
  - App UI: does not apply.
  - Shared code: its only item concerns `next.config.ts`, which the diff does not change.
- `REVIEW.md` does not exist, LESSONS.md has no entries, and the LSP tool was not available.

## Required fixes

- [ ] src/components/create-room-form.test.tsx:1512 - re-run implementer-7's three breaks against the current test, in both `it.each` rows, and record each failing `file:line` in the Mutation checks. The breaks are: `validateCards` failure shows `{ fields: {} }` (expected 1512); `document.getElementById(first)?.focus()` replaced by `void first` in `showErrors` (expected 1513); the save failure maps every message to `"x"` (expected 1517). The rows for 1512, 1513 and 1517 are stale because the 1510 insertion changed their test after implementer-7 recorded them. No code or test change is needed if each break fails on its own line.

## Verdict
verdict: REQUEST_CHANGES
tip: d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1
text-only: no
