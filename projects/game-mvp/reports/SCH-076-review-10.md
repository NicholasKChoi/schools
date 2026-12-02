# SCH-076 review 10

- Branch `sch-076-saved-pack-list`, tip `2c8c7812c1d0a224f7f23a539759002b374e13cb`. Base `origin/main`; SCH-075 is already on main, so the task is not stacked.
- This is a full review after Rework 1 (the bounce came from review 8, at tip `2f535dc`).
- Diff: `src/components/saved-pack-list.tsx` (new, 97 lines, unchanged since review 8) and `src/components/saved-pack-list.test.tsx` (new, 228 lines).
- The rework delta (`2f535dc..2c8c781`) touches only the test file.

## Blocking findings

None.

## Rework 1 required fixes: landed

1. `:112` storage assertion: **landed** at line 113 (`expect(readSavedPacks().map((p) => p.name)).toEqual(["Old"])`). It has a recorded break: a local hidden-id set replaces `deleteSavedPack`, and the test fails at 113.
2. `:58` own-line break: **landed**. The break changes `"1 prompt"` to `"one prompt"` and fails at 58.
3. `:141` only-row focus: **landed** (lines 145-154).
   - An outside button is appended.
   - `onEmptied` is mocked to focus it.
   - Line 149 asserts the open Confirm button has focus before Confirm.
   - Line 153 asserts `outside` has focus after Confirm. The value changes: it is `confirmButton` before and `outside` after.
   - The implementer recorded a blur-after-`onEmptied()` break for 153. Dropping `onEmptied()` fails the earlier line 151 first, so a different break was needed. The blur break fails 153 at its own line while 151 and 152 pass. That is acceptable.
4. `:71` rename: **landed**. The test is now `"gives the pack name the wrap-anywhere class"`, and the assertion at 75 is kept.

## Acceptance criteria

1. Nothing with zero packs; heading and one row per pack: **pass** (tests at 45 and 50).
2. Newest first; "1 prompt" vs "<n> prompts", with packs seeded out of order: **pass** (line 55 checks the order; lines 57-60 check the counts, each with its own break).
3. Accessible names, and no match for the ready-made "Load <name> pack": **pass** (line 66, using `ZEBRA_PACK.name`; lines 67-68).
4. Load at once with `confirm: false`; question, Confirm, and Cancel with `confirm: true`: **pass** (lines 78 and 86).
5. Delete question; Cancel keeps the pack; Confirm removes it from the DOM and `readSavedPacks()` and calls no `onLoad`: **pass** (line 99; lines 112-114).
6. Focus goes to the next row, the previous row, or through `onEmptied`, checked with `document.activeElement`, under both `confirm` values: **pass**.
   - Next and previous rows: lines 125, 127, and 138, each under both `confirm` values.
   - Only row: lines 149 and 153. Focus moving to `body` fails line 153.
7. `disabled` disables every control, and re-enabling restores them: **pass** (line 180 under both `confirm` values; line 194 for the open Confirm button).
8. A pack saved after mount appears without a reload: **pass** (line 203, with a precondition at 205).
9. The module loads and renders with `server-only` throwing: **pass** (line 214, in the `PromptPackPicker imports` style).
10. Type check and lint pass: **pass**. I ran `npm run lint && npm run typecheck` in the review scratch: eslint printed no issues and tsc exited 0.
11. No INVARIANTS.md regressions: **pass** (see below).

## Invariants touched

- No answer shown before the reveal (`src/components/**`): **holds**. The component renders only the phone's own saved pack names and counts, never room state.
- One server-side matching function: **holds**. No answer comparison.
- Prompts stay hidden until played: **holds**. The component reads only the host's own `localStorage` and sends no payload. Rows show only the name and the count, never prompt text.
- Room password gates the room: not touched (no route, action, or `src/lib/**` change).

spec-checklist.md:
- `SavedPackList` and `SavedPackListProps` match design M6.md Modules and the ticket's Scope exactly.
- Nothing from Out of scope is implemented. `prompt-pack-picker.tsx`, `ConfirmAction`, and the form are untouched; the diff names only the two new files.
- No invented constants.
- The game-rules items hold as above.

## Mutation record

- `mutation-items.sh <task checkout> origin/main` prints `at 2c8c7812c1d0a224f7f23a539759002b374e13cb 9888a5ed4d473bb3`. That is the same line implementer report 9 quotes. There is no acceptance-test report for this ticket.
- Every printed item, and both rows of each `it.each` table, has a row in report 9's table, and each row fails at the item's own line or inside the item's own test.
- The break for line 149 is the removal of `autoFocus` in `confirm-action.tsx`. That file is outside the diff, but the break shows the precondition assertion can fail.

## Bot reconciliation

REPO.md has no `reviewBot` block, so no bot ran.

## UI inspection

Not run. `SavedPackList` is rendered on no page until the form ticket wires it in (ticket Context), so `commands.preview` has no view to load. The delta is also test-only. The layout reading from review 8 still holds: the name span uses `wrap-anywhere` in an `items-start` column, and the controls sit in a `flex-wrap` span.

## Non-blocking notes

- `saved-pack-list.test.tsx:71`: there is no space after the comma (`"...class",() => {`). It is the only such occurrence in `src/`, and eslint does not flag it. Worth a one-character fix when the branch is next touched.
- `saved-pack-list.test.tsx:154`: `outside.remove()` runs only when every assertion before it passes. A failure leaves the button in `document.body` for later tests in the file. A `try`/`finally` would keep a failure from cascading into the other tests.
- `saved-pack-list.test.tsx:180`: the `it.each` call is on one long line, while the sibling tables at 118 and 131 are wrapped. This is cosmetic, carried over from `2f535dc`.
- Carried from review 8, still applicable:
  - `saved-pack-list.tsx:38`: focus falls to `body` when storage refuses a delete.
  - `saved-pack-list.tsx:31`: an open Load Confirm button in the neighbor row receives focus instead of its trigger.
  - `saved-pack-list.tsx:16`: the `onEmptied` doc says "the section is gone", but the section leaves the DOM on the re-render right after the call, not before it.

## Checklist and conventions

- Every diff:
  - The only Next.js-specific item is the `"use client"` directive.
  - The component imports `prompt-pack-picker` (client), `room/confirm-action`, `lib/client/saved-packs`, `lib/client/use-saved-packs`, and the `lib/game/schemas` type. None is server-only, and the test at 214 proves it.
  - It reads no request data, so there is no Suspense concern.
- App UI: not applicable (no `src/app/**` change). Shared code: no `next.config.ts` change.
- Conventions:
  - The section, heading, and focus-through-wrapper-ref follow `prompt-pack-picker.tsx:51-60` and `:80-83`.
  - The test helpers follow `prompt-pack-picker.test.tsx:19-41`, and the imports test follows `prompt-pack-picker.test.tsx:242-251`.
  - The fixture comes from `prompt-pack-fixture.ts`, and imports use the `@/` alias.
  - Repeated cases are `it.each` tables (118, 131, 180).
- LESSONS.md has no entries.
- The test file passes 20/20 at the tip in the scratch (a unit run only, to confirm the tip).

## Coverage

- Reviewed in full: `src/components/saved-pack-list.tsx` and `src/components/saved-pack-list.test.tsx`.
- Read for context: `src/components/room/confirm-action.tsx`, implementer report 9, review 8, and design M6.md Behavior rules and Modules.
- LSP was not available. The new symbols have no callers yet.
- The UI inspection did not run, for the reason above.
- REPO.md Review checklist: "Every diff" applied; "App UI" and "Shared code" (`next.config.ts`) did not apply.

## Verdict
verdict: APPROVE
tip: 2c8c7812c1d0a224f7f23a539759002b374e13cb
