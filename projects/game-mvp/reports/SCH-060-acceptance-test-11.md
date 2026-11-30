# SCH-060 acceptance-test 11

Branch `sch-060-voice-pass`, tip reviewed `69aaf18ab9faba9102b8427eabdf8a41a3c3cc74`, new tip `f34dd84538a1b83652ba30ad137e9552c0ed8083` (one added file, `e2e/voice-pass.spec.ts`). Harness: Playwright, chromium 375x667, dev server on 3100 (ran; port free afterwards).

## Tests written (`e2e/voice-pass.spec.ts`)

The implementer's `e2e/look-copy.spec.ts` already covers the not-found screen, the two join errors, the removed notice, and the loading line, each with the fit checks. These tests cover what it leaves out.

1. Prompt placeholders of cards 1 to 4 cycle state, pizza topping, sea creature, state (criterion 10).
2. Create button reads "Filling the tank…" while submitting, with its accessible name exactly that text, and is disabled (criterion 8).
3. A pending draft shows "Making a list of acceptable answers…" and no "Drafting…" (criterion 9).
4. Join button is named "Join" in both states, reads "Dive in" idle and "Diving in…" while submitting, and is disabled (criterion 5).
5. `wrong_password` focuses the password field and `name_taken` (different case) focuses the name field, each with the new server message (criteria 6 and 7 through the browser).
6. The removed notice (both sentences) shows after the host removes the player, and is gone after the player joins again (criterion 4).
7. The host's too-few-players line shows with N from `MIN_PLAYERS_TO_START`, is gone once enough players join, and Start game becomes enabled (criterion 13).
8. The open End game confirmation shows "Yes, end it" and "Never mind"; the open Remove confirmation shows "Remove them" and "Never mind" with the button still named `Confirm remove <name>` (criterion 12).
9. The reconnect line shows when the state request fails with no view yet (criterion 2, no-view placement; the banner placement stays with the unit tests).
10. The page meta description is the new text, and How to play has the new matching bullet, keeps the "No answer counts as schooled too." bullet, and contains no "drink" (criterion 14).

## Results

Run: `voice-pass.spec.ts`, `look-copy.spec.ts`, `confirm-action-focus.spec.ts`, `room-page.spec.ts`, `draft-answers-form.spec.ts`: 32 passed, 0 failed. `npm run lint && npm run typecheck`: clean. `commands.acceptanceSetup` ran. The API message and status criterion is already pinned by the implementer's `api.test.ts` table, so it was not repeated.

Two of my own first-run failures were test defects, fixed before commit: clicking Create room was intercepted at 375 px by the dev-tools badge (the test now submits with Enter on the button), and How to play is collapsed, so the test reads `textContent`.

## Mutation checks

Run in scratch `mutate-sch-060` (made with `checkout.sh scratch`; my spec copied in and committed there). Provisioned with `npm ci` and `npx playwright install chromium` through `run.sh`. Each break was made, the named test run, the failing assertion read, then `git checkout -- <file>` and `git diff --exit-code` (RESET-OK each time). The scratch was removed with `checkout.sh remove`.

| Break | Test | Assertion that failed |
|---|---|---|
| create-room-form.tsx placeholder index `i % PROMPT_PLACEHOLDERS.length` to `i % 2` (rejected alternative: a cycle of the wrong length) | placeholders cycle | `toEqual` of the four placeholders |
| create-room-form.tsx submitting text "Filling the tank…" to "Creating room…" | create button | `toBeDisabled` on the exact-name button (not found) |
| create-room-form.tsx loader replaced by `<span role="img" aria-label="Loading">` (loader read into the name) | create button | exact-name button not found |
| create-room-form.tsx create button `disabled` removed | create button | `toBeDisabled` received enabled |
| create-room-form.tsx `draftStatus` pending text to "Drafting…" | pending draft | `toBeVisible` of the new line |
| create-room-form.tsx pending text "...answers… Drafting…" | pending draft | `getByText("Drafting…")` `toHaveCount(0)` received 1 |
| join-form.tsx `aria-label="Join"` removed (name follows visible text) | join button | `toHaveText("Dive in")` on the role-name "Join" locator, not found |
| join-form.tsx submitting text to "Joining…" | join button | `toHaveText("Diving in…")` received "Joining…" |
| join-form.tsx idle text "Dive in" to "Join" | join button | `toHaveText("Dive in")` received "Join" |
| join-form.tsx `disabled={submitting}` removed | join button | `toBeDisabled` received enabled |
| join-form.tsx `wrong_password` focuses name field | focus | password `toBeFocused` inactive |
| join-form.tsx `name_taken` focuses password field | focus | name `toBeFocused` inactive |
| service.ts wrong_password message to "Wrong password." | focus | message `toBeVisible` not found |
| service.ts name_taken message to "Name taken." | focus | message `toBeVisible` not found |
| room-screen.tsx removed notice drops "You can join again with a new name." | removed notice | second-sentence `toBeVisible` |
| room-screen.tsx notice drops "Hall pass revoked." | removed notice | first-sentence `toBeVisible` |
| room-screen.tsx active room renders a stale "Hall pass revoked." line | removed notice | `notice` `toHaveCount(0)` received 1 |
| host-controls.tsx too-few line literal 3 instead of `MIN_PLAYERS_TO_START` | too-few line | line `toBeVisible` |
| host-controls.tsx drops "A school of one is just a fish." | too-few line | line `toBeVisible` |
| host-controls.tsx line always rendered | too-few line | `toHaveCount(0)` received 1 |
| host-controls.tsx Start game `disabled ... \|\| true` | too-few line | `toBeEnabled` received disabled |
| host-controls.tsx End game `confirmLabel` removed | confirm labels | "Yes, end it" `toBeVisible` |
| host-controls.tsx End game `cancelLabel` removed | confirm labels | "Never mind" `toBeVisible` (line 135) |
| player-list.tsx Remove `confirmLabel` removed | confirm labels | `toHaveText("Remove them")` received "Confirm" |
| player-list.tsx Remove `cancelLabel` removed | confirm labels | "Never mind" `toBeVisible` (line 142) |
| room-screen.tsx reconnect text to "Reconnecting." | reconnect line | `toHaveText` |
| layout.tsx description to "A party drinking game: ..." | description/How to play | description `toBe` |
| how-to-play.tsx "You got schooled." to "You drink." | description/How to play | matching-bullet `toContain` |
| how-to-play.tsx drops "No answer counts as schooled too." | description/How to play | `toContain` of that bullet |
| how-to-play.tsx adds "Drink up." | description/How to play | `not.toContain("drink")` |

Two assertions no break could fail on their own were deleted: the "Create room button count 0" check after submitting (a button cannot be both names) and the "Confirm button count 0" check after opening End game (the label break fails the earlier line first). A mutation script call for `"Filling the tank…"` with quotes did not match and applied no break; the unquoted retry is the one tabled.

Task checkout `tree-record.sh`: before the scratch, `?? e2e/voice-pass.spec.ts`, hash `95054222d1ebf2bbe2bfc47410a3cb191c2063ea`; after, same listing with hash `5f8fab3bd8431ee10c6b90230a076cc902118658`. The hashes differ only because I edited my own new spec between the two records (deleted the two dead assertions and renamed one test); no production file in the task checkout changed. Both listings hold only the new spec.

## Failures

None.

## Not expressible

The reconnect line as a banner over an existing view (the state request fails only after a view arrived) has no stable hook in the e2e harness; the unit tests cover it. Server-render identity of the placeholders is a unit-level check.

## Verdict

verdict: PASS
tip: f34dd84538a1b83652ba30ad137e9552c0ed8083
