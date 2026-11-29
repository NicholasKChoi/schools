# SCH-055 acceptance-test report 11

Branch sch-055-pack-picker, reviewed tip b9ad5592a6c059fd510ae00c27c06790cbd4cda5, new tip ac3d6a107ca79d24cf63f0ad32150a9395954d4a.

## Tests written

New file `e2e/prompt-packs-loaded-cards.spec.ts` (375 px, shared helpers, shared `PACKS_PASSWORD`; the existing `e2e/prompt-packs.spec.ts` already covers unlock, error, confirm/cancel/escape, no drafts, lobby and round, so it is not duplicated):

1. a reload asks for the pack password again: nothing is stored (unlock criterion "a reload asks again").
2. loaded cards are drafted-state cards: 7 cards, Add prompt disabled, top "Draft answers" disabled, 7 Edit buttons, Redraft sends `regenerate: true` with the card's text, Remove frees a slot and re-enables Add.
3. picking the pack again over edited cards asks first, and Confirm resets every edit (a removed card and an edited card come back as the pack's 7 cards, no sideways scroll).
4. creating the room after a load sends exactly the keys `password`, `prompts`, `timerSeconds`, 7 prompts, the first equal to the card text on the page (no pack field reaches `/api/rooms`).

Not duplicated: spec files the diff already adds or edits (`prompt-packs.spec.ts`, `packs-api.spec.ts`, `packs-classics.spec.ts`) were run, not rewritten.

## Run

`npx playwright install chromium` ran. The run covered the new spec, `prompt-packs.spec.ts`, `packs-api.spec.ts`, `packs-classics.spec.ts`, `draft-card-button.spec.ts`, `confirm-action-focus.spec.ts` and `draft-answers-form.spec.ts`: 38 passed, 0 failed, 0 skipped (zero skips in both pack API specs). The final version of the new spec was rerun after the last edit: 4 passed. `npm run lint && npm run typecheck`: clean. I did not run the full acceptance suite or `npm test`.

Commit: ac3d6a107ca79d24cf63f0ad32150a9395954d4a (test file only).

## Mutation checks

All ran in scratch `mutate-SCH-055` (a clone of the task branch with the new spec committed). Provisioned with `npm ci` and `npx playwright install chromium`. Each break was reset with `git checkout -- src` plus `git diff --exit-code`, which printed no diff. Each break failed on the named assertion, not on setup.

- `create-room-form.tsx` Add `disabled`, `>= MAX_PROMPTS` changed to `> MAX_PROMPTS`: test 2, `addButton toBeDisabled` (line 42).
- `isDraftTarget` stripped to text-and-not-pending: test 2, top "Draft answers" `toBeDisabled` (line 43).
- `packCards` `draft: "drafted"` changed to `"idle"`: test 2, Edit button `toHaveCount(7)` got 0 (line 44).
- `draftCard` `regenerate: card.draft === "drafted"` changed to `false`: test 2, `toMatchObject({regenerate: true})`.
- `removePrompt` setPrompts made a no-op: test 2 `toHaveCount(6)` got 7, and test 3 setup removal count (line 61).
- `confirm={hasContent}` changed to `confirm={false}`: test 3, "Replace your prompts with Classics?" `toBeVisible`.
- `loadPack` keeps a card's edited text (a working "keep edits" implementation): test 3, `promptText 3 toHaveValue(original)` got "edited by the host".
- `loadPack` loads 6 cards when the form held 6: test 3, `toHaveCount(7)` got 6 (line 67).
- `createRoom({...parsed.data, pack: "classics"})`: test 4, exact-keys `toEqual` (line 87).
- `createRoom` with `prompts.slice(0, 6)`: test 4, `toHaveLength(7)` (line 88).
- `createRoom` with prompts reversed: test 4, first prompt text `toBe(firstPrompt)` (line 89).
- Unlock persisted in `sessionStorage` (the realistic alternative to "nothing is stored"): test 1, `Pack password toBeVisible` (line 27), three of three runs. The version without `networkidle` passed under this break because it asserted before hydration, so I added `waitForLoadState("networkidle")`.

Deleted as unbreakable or masked: test 1's "input gone before reload" and "load button count 0 after reload" assertions. The first is covered by `prompt-packs.spec.ts`'s `packInput toHaveCount(0)`. For the second, no realistic break reached it on its own check.

Two breaks were invalid and redone: one crashed the page (`prompts[1]` undefined on first load) and one failed in the shared `unlockAndLoad` setup, not on a claimed check. A reversed `packCards` order was not caught by my tests, since they read the first prompt off the page. `prompt-packs.spec.ts` already checks the round screen against that same text, so no assertion of mine depends on it.

Tree-record of the task checkout, taken before scratch creation: `?? e2e/prompt-packs-loaded-cards.spec.ts`, hash 096452267753fda235303935f7d14481b1b9ca2e. After removing the scratch: same listing, hash ab0ed09ddad0ca314519dff4ecc15b1bd1fae792. The hashes differ only because I edited my own untracked spec in the task checkout (the test-1 assertions above) after the first record; no other file changed (status showed that one file). The commit followed.

## Failures

None.

## Criteria not expressible in this harness

The following stay unit-only (jsdom): focus selection range (`selectionStart` and `selectionEnd`), `preventDefault` on the Enter keydown, and the pure `packCards` id tests.

## Verdict
verdict: PASS
tip: ac3d6a107ca79d24cf63f0ad32150a9395954d4a
