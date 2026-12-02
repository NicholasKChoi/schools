# SCH-078 review (n=12)

- Branch `sch-078-saved-packs-form`, tip `d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1`, base `origin/main` (c397f29).
- This is a full review after Rework 2. The tip is unchanged from review-10. Implementer-11 made no code or test change and re-ran the three stale mutation breaks.
- Full diff: `README.md`, `e2e/saved-packs.spec.ts`, `src/components/create-room-form.tsx`, `src/components/create-room-form.test.tsx`.
- Delta `74fbb692..d2ccd2e` (Rework 1) touches only `create-room-form.test.tsx`: 2 insertions and 1 deletion, which are the 1510 assertion and the 1529 rename.

## Rework 2 Required fix

The fix was to re-run the three implementer-7 breaks for 1512, 1513 and 1517 in both `it.each` rows. **Landed.**
- Implementer-11 records the same three breaks review-10 named, run against the current test.
- Each break fails at the item's own line in both rows: "an over-long alias" and "an empty prompt text".
  - 1512 fails because `.toMatch` received a non-string, since no error element exists.
  - 1513 fails because the active element is `save-pack-name`.
  - 1517 fails because `'x'` is not the real message.
- The 1510 assertion passed under all three breaks, as expected, so no break was caught at the new line.
- `tree-record.sh` gave the same output before and after: an empty listing and hash `6d9b3f28...`.

## Blocking findings

None.

## Acceptance criteria

1. No "Your packs" section with zero packs. The section sits between the timer and "Prompt packs". Save as pack sits after Add prompt and before Create room. **pass**
   - The unit test at 1399-1416 checks the document order of all nine elements.
   - The e2e spec checks zero packs at 43 and the section's removal at 92.
2. A saved load gives the same result as a ready-made load. **pass**
   - 1419-1449 compares `formState()` across both loads over the same starting cards, with errors shown, password typed and timer 90.
   - The shared `loadPrompts` clears field errors, the form error and the rate-limit notice (`create-room-form.tsx:299-301`).
3. Confirm over content, immediate load over blank cards, Load disabled while submitting or drafting. **pass**
   - Covered at 1459-1471 and 1473-1488.
   - Cancel is covered in `saved-pack-list.test.tsx`.
4. (respec 1) Save validation. **pass**
   - Writes nothing: 1510.
   - The Create room message, focus and match: 1512, 1513 and 1517.
   - The collapsed card opens: 1520-1527.
   - The password error is kept and focus does not go to the password: 1529-1538.
   - A blank password is not checked: 1540-1546.
   - The `|` alias example cannot be produced from the form, because `parseAnswerLines` splits on `|`. The invalid-timer example cannot be produced either, since the timer is a select. Reviews 8 and 10 noted the same.
5. (respec 1) A successful save clears card errors and the form error and keeps the password error. A later Create room replaces the whole error set. **pass**
   - Covered at 1548-1564.
   - Save mode is `showErrors` at `create-room-form.tsx:319-324`. Success calls it with `{ fields: {}, form: null }` (343).
6. (respec 1) The prefill follows saved loads and is cleared by a ready-made load. A save does not remount the control. **pass**
   - Covered at 1568-1580 and 1582-1587.
   - `key={loadCount}` changes only in `loadPrompts` (303), and the form passes no `onSaved`.
7. Deleting the only pack focuses Save as pack and leaves the cards. **pass**
   - Unit test at 1591-1599, e2e at 93.
8. Load, Save over a stored name, and Delete each update the list without a reload. **pass**
   - Unit test at 1601-1608, e2e at 87-88 and 92.
9. (respec 2) Create room after a saved load sends the form's password and timer and the pack's prompts, and the stored pack is unchanged. **pass**
   - 1621 checks the exact `createRoom` argument. 1622 compares `readSavedPacks()` with the value read before the load.
10. (respec 1) The ready-made pick is unchanged and pre-existing assertions are unchanged. **pass**
    - The only pre-existing edit is `localStorage.clear()` in `afterEach`, which Scope allows.
    - All 104 tests in the file pass.
11. README saved-packs section. **pass**
    - I read it against the code. The key is `SAVED_PACKS_KEY = "schools:packs"`. The limits are `MAX_SAVED_PACKS` and `SAVED_PACK_NAME_MAX_LEN` in `limits.ts`. Storage `parseStored`/catch returns empty, and writes go through `writePacks`.
    - It quotes no number other than the limit constants.
12. `e2e/saved-packs.spec.ts`. **pass**
    - I judged this from reading the spec and from implementer-7's run (3 passed) and its mutation record. The spec is unchanged since then.
    - I did not run it.
13. Type check, lint and build pass, with no server-only import. **pass**
    - Lint and typecheck are clean here.
    - The build is per implementer-7. Production code has not changed since.
    - The "use client" form imports only `zod`, `next/navigation`, `@/lib/client/*`, `@/lib/game/*` and components.
14. No INVARIANTS.md regressions. **pass**

## Invariants touched

- **No answer shown before the reveal** (`src/components/**`): **holds**. The list shows only pack names and prompt counts, on the host's create form.
- **One server-side matching function**: **holds**. No answer comparison was added. Pack-name matching is the existing `normalizePackName` in SCH-077's control.
- **Prompts stay hidden until played**: **holds**.
  - Saved packs stay in `localStorage`.
  - The room request is the unchanged `createRoom`.
  - e2e line 71 checks that the player page never contains the other prompt.
- **Room password gates the room**: its paths are not touched.

Spec-checklist:
- Contracts: `loadPrompts`, `SAVE_PACK_BUTTON_ID`, `schools:packs` and the `loadPrompts(prompts, source)` signature match design/M6.md lines 72, 90 and 152-155.
- Scope: the diff does not edit `saved-pack-list.tsx`, `save-pack-control.tsx`, `saved-packs.ts`, `prompt-pack-picker.tsx` or any server code. Nothing out of scope in CONTEXT.md or PROJECT.md is implemented, and no invented constants were added.
- Naming: no issues found.
- Game rules: no answers are rendered, there is no client sameness check, and no new route.

## Mutation record

- I ran `mutation-items.sh` on the task checkout against `origin/main`. It printed `at d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1 35c7fa40b5a9b1ad`. This equals the hash quoted in implementer-11, the newest implementer report. No acceptance-test report exists for this ticket.
- **1510**: covered by the implementer-9 row, which fails at 1510 in both rows.
- **1512, 1513, 1517**: covered by the implementer-11 rows, which fail on their own lines in both rows.
- **Other items in the `describe` before 1510** (1415, 1428, 1439, 1440, 1456, 1464, 1469, 1470, 1477, 1480, 1486): each matches an implementer-7 row at the same line.
- **Items after 1517**: each matches an implementer-7 row at line +1. The tests holding these items did not change after implementer-7 recorded them; only the inserted line above shifted them. The items are 1523, 1525, 1526, 1533, 1536, 1537, 1544, 1545, 1551, 1552, 1556, 1557, 1558, 1563, 1573, 1577, 1579, 1586, 1597, 1598, 1607, 1621 and 1622.
- **1536 and 1537**: these sit in the renamed test, whose body is unchanged.
- **E2E items** 36, 37, 43, 47, 48, 70, 71, 81, 87, 88, 92, 93, 101 and 102: each matches an implementer-7 row. The spec is unchanged.
- Every claimed case in a test name maps to a row (implementer-7 "Claimed cases"). Each rejected alternative was written as a working implementation.

## UI inspection

Not re-run.
- The production code and markup at `d2ccd2e` are byte-identical to `74fbb692`. `git diff --stat 74fbb692 d2ccd2e` shows only the unit test file.
- Review-8 ran the inspection on that same UI at 375 and 1280 px and found no overflow, overlap, or unintended mid-word wrap.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so no bot ran.

## Non-blocking notes

These carry over from review-10.
- `create-room-form.tsx:448`: the explicit `(pack: SavedPack)` annotation is the only use of the `type SavedPack` import. The sibling `onPick` at 455 relies on inference.
- `create-room-form.test.tsx:1395`: `focusedLabel` holds whether the first prompt text field has focus. `firstTextFocused` would say what it holds.
- `create-room-form.test.tsx:1503-1507`: the `it.each` body repeats the seed, load and Edit steps of `loadOtherAndEditAnswers` (1492).
- `validateCards` (340) and `handleSubmit` (357-360) build the same `prompts` mapping twice.

## Coverage

- I reviewed all four changed files in the full `origin/main...HEAD` diff. I also checked:
  - `collectErrors`, `describeIssue` and `fieldOrder` in the form;
  - `limits.ts` and `saved-packs.ts` for the README claims;
  - design/M6.md names;
  - implementer reports 7, 9 and 11, and reviews 8 and 10.
- Commands run in the scratch checkout:
  - `npm ci`.
  - `npm run lint` and `npm run typecheck`: clean.
  - `vitest run` on `create-room-form.test.tsx`, `saved-pack-list.test.tsx` and `save-pack-control.test.tsx`: 142 passed.
  - `mutation-items.sh`.
- I ran no acceptance or e2e tests, per my role.
- REPO.md review checklist:
  - Every diff: no Next.js API use and no request-data reads. The "use client" imports are checked above.
  - App UI: does not apply, since no `src/app/**` or `public/**` file changed.
  - Shared code: its only item concerns `next.config.ts`, which the diff does not change.
- `REVIEW.md` does not exist, LESSONS.md has no entries, and the LSP tool was not available.

## Verdict
verdict: APPROVE
tip: d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1
