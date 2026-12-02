# SCH-078 review (n=8)

- Branch `sch-078-saved-packs-form`, tip `74fbb692a0e37ecd67b91ea7858d7d0da847797e`, base `origin/main` (c397f29). Full review (first review of this ticket).
- Diff: `README.md`, `e2e/saved-packs.spec.ts`, `src/components/create-room-form.tsx`, `src/components/create-room-form.test.tsx`.

## Blocking findings

1. `src/components/create-room-form.test.tsx:1502` - test - the `it.each` name claims "... and writes nothing", but neither row asserts anything about storage after the failed save (only the message, the focus, and the message match against Create room). The implementer's Mutation checks list no row or claimed case for "writes nothing". Criterion 60 requires "writes nothing", and nothing tests it from the form's side. Why it matters: a `validateCards` that shows the errors but still returns the cards that parse (a plausible "save what you can" implementation) would pass this test. Direction: after `save("Fresh")` (line 1509), add `expect(savedNames()).toEqual(["Other"]);`. Before the save the store holds `["Other"]` (seeded at 1504). With the correct code it still holds `["Other"]` after the save. This assertion fails on this break at `create-room-form.tsx:346-347`: replace `return null` with `const bad = new Set(parsed.error.issues.map((i) => i.path[1])); return prompts.filter((_, i) => !bad.has(i)).map((p) => ({ text: p.text, answers: parseAnswerLines(p.answers) }));`, which returns the valid cards only. Precondition: card 2 of the seeded pack ("Mine two", no answers) is valid in both rows, so the filtered list is non-empty, passes `savePack`'s `PromptListSchema`, and the store becomes `["Fresh", "Other"]`. Record the break's failing line in the Mutation checks for both rows.
2. `src/components/create-room-form.test.tsx:1528` - test - the name claims the save "neither checks nor clears the password and timer". The test asserts only that a password error already shown stays shown (1535) and where focus goes (1536). It never sets up or checks a timer error, and it cannot test "checks" because the password error exists before the save. The timer is a `<select>` over `TIMER_OPTIONS` (`create-room-form.tsx:429-441`), so no timer error can be shown through the form. The "does not check a blank password" claim is tested separately at 1539-1544. Why it matters: the name claims checks the assertions do not make. Direction: rename the test to what it asserts: `it("keeps a shown password error on a failed save and focuses the card field, not the password", ...)`.

## Acceptance criteria

1. No "Your packs" with zero packs, section between timer and "Prompt packs", Save as pack after Add prompt and before Create room: **pass**. Unit 1399-1416 checks the document order of all nine elements. The e2e spec checks zero packs at 43 and the section's removal at 92.
2. A saved load matches a ready-made load (collapsed, drafted, counts, Edit, focus, errors cleared, password and timer kept): **pass**. 1419-1449 compares `formState()` for both loads over the same starting cards, and 1451-1457 checks Edit. The rate-limit notice is cleared in the shared `loadPrompts` (`create-room-form.tsx:301`) but not asserted for the saved path (see notes).
3. Confirm over content, immediate load over blank cards, Load disabled while submitting or drafting: **pass**. Covered by 1459-1471 and 1473-1488. "Cancel keeps the cards" is covered by `saved-pack-list.test.tsx:86` ("Cancel calls nothing").
4. (respec 1) Save validation (same message, focus, open collapsed card, writes nothing, password and timer untouched, focus not on the password): **fail**. "Writes nothing" is not asserted (finding 1). The rest passes: 1502-1517, 1519-1526, 1528-1537, 1539-1545. The "alias containing `|`" example cannot occur from the form, because `parseAnswerLines` splits on `|`. The timer half cannot occur either (finding 2).
5. (respec 1) A successful save clears card errors and the form error and keeps the password error; a later Create room replaces everything: **pass** (1547-1563). In the code, `showErrors` save mode is at `create-room-form.tsx:320-324` and submit mode is `errors.fields`.
6. (respec 1) Prefill follows the last saved load, a ready-made load clears it, and a save does not remount: **pass**. Covered by 1567-1579 and 1581-1586. The form passes no `onSaved`, and `key={loadCount}` changes only in `loadPrompts`.
7. Deleting the only pack focuses Save as pack and leaves the cards: **pass** (1590-1598, e2e 93).
8. Load, Save over a stored name, and Delete update the list without a reload: **pass**. Covered by unit 1600-1607 and e2e 87-88 and 92. Keeping the `id` on replace belongs to `savePack` (SCH-075).
9. (respec 2) Create room after a saved load sends the form's password and timer and the pack's prompts, and the stored pack is unchanged: **pass** (1610-1622).
10. (respec 1) Ready-made pick still loads collapsed, drafted cards, and the pre-existing tests keep their assertions: **pass**. The pre-existing test diff is only the `localStorage.clear()` line in `afterEach`, which Scope allows. All 104 tests in the file pass in the review scratch.
11. README saved-packs section: **pass**. Each sentence was read against `saved-packs.ts`, `schemas.ts` (`foldName`, `SavedPackSchema`), `limits.ts`, `saved-pack-list.tsx` and `save-pack-control.tsx`. It quotes no number other than the constant names.
12. `e2e/saved-packs.spec.ts` (reload, fresh context, room hides the other prompt, replace changes the count and leaves one pack, delete removes the section, 30-character name in both themes): **pass**, judged by reading the spec and the implementer's run (3 passed) and mutation record. I did not run it.
13. Type check, lint and build pass, and no server-only import: **pass**. I ran lint and typecheck clean in the scratch. The build is per the implementer's record. The form imports only `@/lib/game/*` (client-safe), `@/lib/client/*`, and components.
14. No INVARIANTS.md regressions: **pass** (see below).

## Invariants touched

- No answer shown before the reveal (`src/components/**`): **holds**. The list shows only names and prompt counts, on the host's create form.
- One server-side matching function: **holds**. No answer comparison was added. Pack-name matching uses `normalizePackName`, which compares pack names, not answers.
- Prompts stay hidden until played: **holds**. Saved packs stay in the host's `localStorage`. `POST /api/rooms` is the unchanged `createRoom(parsed.data)`. The e2e spec (70-71) checks that the player page holds no unplayed prompt.
- Room password gates the room: the diff touches none of its paths.

The spec-checklist items (Contracts, Scope, Naming, Game rules) were all checked, and none is violated. The names (`loadPrompts`, `SAVE_PACK_BUTTON_ID`, `schools:packs`) match design/M6.md Contracts. Nothing out of scope is implemented, and no constant was invented.

## Mutation record

`mutation-items.sh` over `origin/main..HEAD` gives `at 74fbb692a0e37ecd67b91ea7858d7d0da847797e cb3288e2d6258ab8`, which matches the hash quoted in implementer-7. Every printed assertion item (37 unit, 14 e2e) has a row whose failing line is the item's own. There is no row for the "writes nothing" case that the 1502 name claims (finding 1).

## UI inspection

I served the task checkout with `npm run dev -- --port 3471` (serve.sh) and ran `inspect.cjs` with the checkout's Playwright, at 375 px and 1280 px. The view was `/`, seeded with two saved packs, one named with 30 `W`s. The states were the list, the Load confirm over typed cards, the Save as pack field open after a load (30-character prefill), the Replace confirm, and the saved status. Screenshots are in `/tmp/claude-1000/review-SCH-078/`.

- Overflow: none. The only flag is the name `<input>` scrolling its own 30-character value at 375 px, which is normal input behavior. The document is not wider than the viewport at either width.
- Overlap: none.
- Mid-word wraps: only the 30-character unbroken `W` name (list name span, Replace question, Saved status). It is a single token wider than the column, and `wrap-anywhere` breaks it on purpose. These elements come from SCH-076 and SCH-077.
- Screenshots read: list-375, saved-1280, replace-confirm-375. The order is correct (password, timer, Your packs, Prompt packs, Draft answers, cards, Add prompt, Save as pack, Create room), and nothing is clipped. The server was stopped (port 3471 free).

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so there was no bot run.

## Non-blocking notes

- `create-room-form.tsx:448` annotates `(pack: SavedPack)`, and the `type SavedPack` import (24) exists only for that annotation. The sibling `onPick={(pack) => ...}` at 455 relies on inference.
- `create-room-form.test.tsx:1395`: the `formState` key `focusedLabel` holds whether the first prompt's text field has focus. A name like `firstTextFocused` would say what it holds.
- `create-room-form.test.tsx:1503-1507`: the `it.each` body repeats the seed, load and Edit steps of `loadOtherAndEditAnswers` (1492) instead of sharing a helper.
- `validateCards` (340) and `handleSubmit` (357-360) build the same `prompts` mapping twice. It is short, so this is only worth a look.
- Criterion 2's "clears the rate-limit notice" is not asserted for a saved load. It is covered by the shared `loadPrompts` line that the picker path also uses.
- README: "the next save or delete writes it afresh" holds in practice, because a store that reads as empty offers no Delete. `deleteSavedPack` writes only when the id exists.

## Coverage

- I reviewed all four changed files in full, plus `saved-pack-list.tsx`, `save-pack-control.tsx`, `saved-packs.ts`, `use-saved-packs.ts`, `schemas.ts` (saved-pack parts), `limits.ts`, `e2e/helpers.ts` (`expectFitsBothThemes`), and design/M6.md Contracts and Behavior.
- Ran: `npm run lint` and `npm run typecheck` (clean), `vitest run src/components/create-room-form.test.tsx` (104 passed), `mutation-items.sh`, and the UI inspection. No acceptance or e2e run, per my role.
- REPO.md checklist: under "Every diff", the diff adds no Next.js API use and no request-data reads (`localStorage` goes through `useSyncExternalStore` with a server snapshot), and the "use client" form imports nothing server-only. "App UI" does not apply (no `src/app/**` change). "Shared code" applies, but its only item is about `next.config.ts`, which the diff does not change.
- `REVIEW.md` does not exist, and LESSONS.md has no entries. LSP was not available.

## Required fixes

- [ ] src/components/create-room-form.test.tsx:1509 - after `save("Fresh")`, add `expect(savedNames()).toEqual(["Other"]);` so the "writes nothing" claim in the test name is checked. Then mutation-check it with this break at `create-room-form.tsx:346-347`: replace `return null` with `const bad = new Set(parsed.error.issues.map((i) => i.path[1])); return prompts.filter((_, i) => !bad.has(i)).map((p) => ({ text: p.text, answers: parseAnswerLines(p.answers) }));`. The store goes from `["Other"]` to `["Fresh", "Other"]`, so the assertion fails in both rows. Record the failing lines in the Mutation checks.
- [ ] src/components/create-room-form.test.tsx:1528 - rename the test to `it("keeps a shown password error on a failed save and focuses the card field, not the password", ...)`, since its assertions check only that the password error is kept (1535) and where focus goes (1536). No timer error can be shown through the form.

## Verdict
verdict: REQUEST_CHANGES
tip: 74fbb692a0e37ecd67b91ea7858d7d0da847797e
text-only: no
