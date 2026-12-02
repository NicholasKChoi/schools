# SCH-076 review 8

- Branch `sch-076-saved-pack-list`, tip `2f535dc73116bfabe4976ff8adf0fff616a63c24`, base `origin/main` (f2cb0c7, which already holds SCH-075). Full review, first review of this ticket.
- Diff: `src/components/saved-pack-list.tsx` (new, 97 lines), `src/components/saved-pack-list.test.tsx` (new, 220 lines).

## Blocking findings

1. `src/components/saved-pack-list.test.tsx:108` - test - The test is named "Confirm on Delete removes the row from the DOM and storage without loading", but it never checks storage: only `rowNames()` (line 112). Commit f0aeeaa removed the `readSavedPacks()` assertion. Criterion 5 asks for exactly that check ("gone from both the DOM and `readSavedPacks()`"). - The name claims a check the test does not make, and the storage half of criterion 5 is untested. A component that hid the row in local state without deleting the pack would pass. - Direction: after line 112, add `expect(readSavedPacks().map((p) => p.name)).toEqual(["Old"]);`. It fails on this production change: at `saved-pack-list.tsx:37`, replace `deleteSavedPack(pack.id)` with a local `useState<string[]>` of hidden ids that the `packs.map` at line 54 filters out. The row still leaves the DOM, but storage reads `["New", "Old"]` before and after the change instead of `["Old"]` (precondition: two seeded packs, so storage starts with both). Record the break in Mutation checks.
2. `src/components/saved-pack-list.test.tsx:58` - test - The mutation record's row for item 58 (`expect(rows[1]).toContain("1 prompt")`) reads "58, 59 (singular) ... (58 holds, 59 is the item)", failing line 59. So item 58 has no failing break at its own line. - Each assertion needs its own failing break; line 59 alone passes when the count text is missing, so line 58 carries real weight but is unproven. - Direction: run and record a break that fails line 58 itself. Example: at `saved-pack-list.tsx:58`, change `"1 prompt"` to `"one prompt"`. Row 2 then reads `Middleone prompt...`, so line 58 fails and line 59 still holds.
3. `src/components/saved-pack-list.test.tsx:141` - test - Criterion 6 requires "a test checks `document.activeElement` for each of the three cases and fails if focus is lost to `body`". The only-row case (lines 141-147) checks `onEmptied` and the section but never `document.activeElement`. - Criterion 6 fails for its third case: no test shows that focus ends somewhere other than `body` after the only row is deleted. - Direction: in this test, append an outside `<button>` to `document.body` (remove it at the end of the test), and set `onEmptied.mockImplementation(() => outside.focus())`. Before the final Confirm click, assert `document.activeElement` is the open "Confirm delete Solo saved pack" button (not `outside`). After the click, assert `expect(document.activeElement).toBe(outside)`. This fails when the `onEmptied()` call at `saved-pack-list.tsx:40` is dropped: focus then falls to `body` when the Confirm button unmounts, instead of landing on `outside`.
4. `src/components/saved-pack-list.test.tsx:71` - test - The test is named "wraps a 30-character name instead of overflowing", but its only assertion is `className` containing `wrap-anywhere` (line 75). jsdom loads no CSS and measures no layout, so the test cannot see wrapping or overflow. - The name claims a check its assertions do not make (common.md Tests: a class meant to cause a visual state is not the state). - Direction: rename the test to say what it checks, `it("gives the pack name the wrap-anywhere class", ...)`, and keep the assertion. The real no-overflow check at 375 px belongs to the form's acceptance spec (design M6.md "no horizontal overflow with a 30-char name").

## Acceptance criteria

1. Nothing with zero packs; heading and one row per pack: **pass** (tests at lines 45 and 50; with the `if (false)` break, the region shows up).
2. Newest first; "1 prompt" vs "<n> prompts"; seeded out of order: **pass** for the code (storage order oldest to newest, rendered reversed; break-checked at line 55). Item 58's record is missing; see finding 2.
3. Accessible names; a saved pack named like a ready-made pack does not match "Load <name> pack": **pass** (line 63, using the fixture name `ZEBRA_PACK.name`).
4. Load at once with `confirm: false`; with `confirm: true`, the question appears, Confirm loads, and Cancel calls nothing: **pass** (lines 78 and 86).
5. Delete question; Cancel keeps the pack; Confirm removes it from the DOM and `readSavedPacks()` and calls no `onLoad`: **fail**. No test checks the storage half (finding 1). Cancel passes on the DOM, since rows come from storage through `useSavedPacks`.
6. Focus to the next row, the previous row, or `onEmptied`, checked with `document.activeElement` in all three cases and under both `confirm` values: **fail**. The next and previous cases pass under both `confirm` values (lines 117 and 130); the only-row case has no `activeElement` check (finding 3).
7. `disabled` disables every Load and Delete control, and re-enabling restores them: **pass** (line 172 under both `confirm` values; line 186 covers the open Confirm button).
8. A pack saved after mount appears without a reload: **pass** (line 195, with a precondition at line 197; a `useState` snapshot break fails it).
9. The module loads and renders with `server-only` throwing: **pass** (line 206, in the `PromptPackPicker imports` style; an added `import "server-only"` fails it).
10. Type check and lint pass: **pass**. I ran `npm run lint && npm run typecheck` in the review scratch: zero issues.
11. No INVARIANTS.md regressions: **pass** (see below).

## Invariants touched

- No answer shown before the reveal (`src/components/**`): **holds**. The component renders only the phone's own saved pack names and counts, never room state.
- One server-side matching function (`src/**`): **holds**. Nothing here compares answers.
- Prompts stay hidden until played (`src/**`): **holds**. The component reads `localStorage` on the host's own phone and sends no room payload. Each row shows only the name and count, never prompt text.
- Room password gates the room: not touched (no route, action, or `src/lib/**` change).

spec-checklist.md: Key surfaces (`SavedPackList`, `SavedPackListProps`, design M6.md Modules) match exactly. Nothing from Out of scope is implemented: `prompt-pack-picker.tsx`, `ConfirmAction`, and the form are untouched. There are no invented constants, and the game-rules items hold as above.

## Mutation record

- `mutation-items.sh` over `origin/main..HEAD` prints `at 2f535dc73116bfabe4976ff8adf0fff616a63c24 8ff1e3fced560525`, the same hash the implementer report quotes. There is no acceptance-test report for this ticket.
- Every printed item has a row, and each row fails at the item's own line, except item 58 (finding 2).

## Bot reconciliation

REPO.md has no `reviewBot` block, so no bot ran.

## UI inspection

Not run. The diff changes no view: `SavedPackList` is rendered nowhere until the form ticket wires it in (ticket Context), so `commands.preview` has no page that shows it. I judged the layout from the code instead.

- The name span carries `wrap-anywhere` inside an `items-start` flex column. That lowers its min-content width, so a 30-character name fits the row width and wraps instead of overflowing.
- Controls sit in a `flex-wrap` span.

## Non-blocking notes

- `saved-pack-list.tsx:38`: when storage refuses a delete (`setItem` throws), `ConfirmAction` closes and its Confirm button unmounts, so focus falls to `body`. The design's row ("nothing changes; the pack remains listed, no message") does not say where focus goes, and the component cannot reach the Delete trigger. Worth a design note for the form ticket.
- `saved-pack-list.tsx:31`: if the neighbor row's Load `ConfirmAction` is open when a delete is confirmed, `wrapper.querySelector("button")` focuses that open Confirm button rather than a trigger. This is a reasonable target, but it is not the "Load control" the ticket names.
- `saved-pack-list.tsx:16`: the `onEmptied` doc says "the section is gone". The call happens in the click handler, before the re-render that removes the section. Storage no longer holds the pack at that point, so the sentence describes the outcome correctly.
- `saved-pack-list.test.tsx:99`: the Cancel test no longer compares the stored string (removed in f0aeeaa). Rows come from storage, so the DOM check covers "keeps the pack".

## Checklist and conventions

- Next.js `"use client"` imports: `prompt-pack-picker` (client), `confirm-action`, `saved-packs`, `use-saved-packs`, and the `schemas` type. None is server-only, and test line 206 proves it.
- There is no request data and no Suspense concern, since this is a client-only leaf.
- App UI checklist: not applicable (no `src/app/**` change).
- Shared code: no `next.config.ts` change.
- Conventions match the siblings:
  - Section, heading, and static heading id follow `prompt-pack-picker.tsx:80-83`.
  - The layout-effect focus through a wrapper ref follows `prompt-pack-picker.tsx:51-60`.
  - `secondaryButtonClass` is reused.
  - The `renderList`/`rerender` helper and query helpers follow `prompt-pack-picker.test.tsx:19-41`.
  - The imports test follows `prompt-pack-picker.test.tsx:242-251`.
  - Fixture use: `ZEBRA_PACK` comes from `prompt-pack-fixture.ts`.
  - `@/` alias imports are used throughout.
- No `Paths:` lessons apply (LESSONS.md has no entries).
- The unit file runs 20/20 passing in the scratch. Not a test I ran for acceptance; I ran it only to confirm the tip.

## Coverage

- Reviewed in full: `src/components/saved-pack-list.tsx` and `src/components/saved-pack-list.test.tsx`.
- Read for context: `src/components/prompt-pack-picker.tsx`, `src/components/prompt-pack-picker.test.tsx`, `src/components/room/confirm-action.tsx`, `src/components/prompt-pack-fixture.ts`, `src/lib/client/saved-packs.ts`, `src/lib/client/use-saved-packs.ts`, and design M6.md Behavior rules and Modules.
- LSP was not available. The new symbols have no callers yet.
- The UI inspection did not run (no view renders the component).
- REPO.md Review checklist: the "Every diff" section applied; "App UI" did not (no `src/app/**` change); "Shared code" applied only for `next.config.ts`, which is unchanged.

## Required fixes

- [ ] src/components/saved-pack-list.test.tsx:112 - Add `expect(readSavedPacks().map((p) => p.name)).toEqual(["Old"]);` after the `rowNames()` assertion. Record its break: at `saved-pack-list.tsx:37`, replace `deleteSavedPack(pack.id)` with a local `useState` set of hidden ids filtered out of the rendered rows. Storage then stays `["New", "Old"]`.
- [ ] src/components/saved-pack-list.test.tsx:58 - Run and record a break that fails line 58 at its own line. Example: at `saved-pack-list.tsx:58`, change `"1 prompt"` to `"one prompt"`. The current row records only line 59.
- [ ] src/components/saved-pack-list.test.tsx:141 - In the only-row delete test:
  - Append an outside `<button>` to `document.body` and remove it at the end of the test.
  - Make `onEmptied` focus it (`onEmptied.mockImplementation(() => outside.focus())`).
  - Before Confirm, assert `document.activeElement` is the open "Confirm delete Solo saved pack" button.
  - After Confirm, assert `expect(document.activeElement).toBe(outside)`.
  - Record the break: drop the `onEmptied()` call at `saved-pack-list.tsx:40`, so focus falls to `body`.
- [ ] src/components/saved-pack-list.test.tsx:71 - Rename the test to `it("gives the pack name the wrap-anywhere class", ...)`, since jsdom cannot observe wrapping or overflow. Keep the assertion at line 75.

## Verdict
verdict: REQUEST_CHANGES
tip: 2f535dc73116bfabe4976ff8adf0fff616a63c24
text-only: no
