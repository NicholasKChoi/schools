# SCH-077 review 4

- Branch: sch-077-save-pack-control, tip 030af2a6975875d93ac1fecf48250753db271c0b (one commit on origin/main)
- Base: origin/main (SCH-075 already merged; not stacked)
- Mode: full review (first review of this ticket)
- Diff: `src/components/save-pack-control.tsx` (new, 171 lines), `src/components/save-pack-control.test.tsx` (new, 269 lines)

The control matches the M6 design's Behavior rules and the ticket's Scope. Lint and typecheck are clean, and the mutation record is complete against `mutation-items.sh` with a matching hash. There is one blocking finding. One test's name claims more than its assertions check.

## Blocking findings

1. `src/components/save-pack-control.test.tsx:227` (assertion at 243) - test - The test is named "shows the storage-failed error when the write throws, then a name error replaces it". After the second Save it asserts only that "Name your pack." is on screen (line 243). It never asserts that the storage-failed text has gone, so the "replaces it" half of the name is not checked. The ticket's Scope requires that "a name error and a storage error are never shown together". A realistic wrong implementation would keep the storage error in its own state and clear it only on a successful save. That puts both messages on screen, and this test still passes. The implementer's "stale error kept" break (row 243) fails only because the name error never shows, so it does not cover the replace claim. - Direction: after line 243, add `expect(screen.queryByText(/could not save/)).toBeNull();`. Precondition: line 236 has already shown the storage-failed text on screen (present before the second Save). The expected value after the second Save is null. Production change it fails on, in `src/components/save-pack-control.tsx`: keep the storage message in a second state set at line 76 (`setStorageMsg(storageError(result.code))`), cleared only on success at line 79. Render it in its own `<p>` beside the `error` paragraph at lines 139-143. The storage text is then still present after the name error, and the new assertion fails. Record that break in the Mutation checks table.

## Acceptance criteria

1. pass: test at line 59 covers the id, field absent before the click, `initialName` prefill, and focus. Test at line 68 covers disabled true, then false after rerender.
2. pass, with a substituted mechanism. The Enter table (77-87) asserts `fireEvent.keyDown` returns `false` (default prevented) for a new name and for a matching name, and checks each outcome (saved, or the replace confirm opens). jsdom performs no implicit submission on keydown, so a `<form onSubmit>` spy could never fail here. A default-prevented keydown is exactly the condition under which a browser skips implicit submission, and the implementer's break (drop `preventDefault`) fails at line 85. Every button in the control is `type="button"`, so no other submit path exists. See notes.
3. pass: hide table (91-100). Both Escape and Cancel hide the field, focus the button, and reopen with "Typed", not the "Start" prefill.
4. pass: name-error table (104-116) checks both messages, `aria-invalid` and `aria-describedby`, nothing stored, and `validateCards` not called. The accepted table (118-126) covers 30 chars and a 31-char name that collapses to 30.
5. pass: test at line 145.
6. pass: test at line 130 covers the trimmed name, prompts, first in `readSavedPacks`, field hidden, status text, focus, `onSaved` with the pack, and `validateCards` called once. `role="status"` is queried by role.
7. pass: test at line 159 covers " friday " against stored "Friday": "Replace Friday?", no write before Confirm, Cancel byte-identical, Confirm replaces keeping the id, one pack left. "No confirm for a non-matching name" holds because the new-name tests save directly with a single click or Enter (lines 78 and 134).
8. pass: line 115 (name before cards), line 167 (no cards check before Confirm), line 190 with 191 (null at Confirm writes nothing), line 142 (once per Save).
9. pass: test at line 195.
10. pass: tests at lines 209 and 227. Both errors render in the same `<p id=ERROR_ID>` under the input, tied by `aria-describedby`.
11. pass: test at line 248 checks the opposite state first for the field, Save, and Confirm.
12. pass: `npm run lint && npm run typecheck` is clean (run by me). Line 61 ties `SAVE_PACK_BUTTON_ID` to the rendered id.
13. pass: see Invariants.

## Invariants touched

- No answer shown before the reveal (`src/components/**`): holds. The control renders only the host's own pack name and status; no answers.
- One server-side matching function (`src/**`): holds. The only client comparison is a pack-name `nameKey` match through `normalizePackName`; no answer sameness is computed.
- Prompts stay hidden until played (`src/**`): holds. Prompts go from the host's own form into the host's own `localStorage` via `savePack`; nothing reaches a room payload.
- Room password gates the room: not touched (no route, action, or `src/lib/**` change).

## spec-checklist

- Contracts, Key surfaces: the names `SavePackControl`, `SavePackControlProps`, `SAVE_PACK_BUTTON_ID`, the props shape, and the `savePack`/`SavePackResult` use match the ticket and design/M6.md Modules and Contracts. CONTEXT.md Key surfaces names nothing here.
- Scope: nothing out of scope is implemented. `ConfirmAction`, `prompt-pack-picker.tsx`, the SCH-075 modules, and `create-room-form.tsx` are untouched.
- Open questions: none. The only constants are `SAVED_PACK_NAME_MAX_LEN` and `MAX_SAVED_PACKS`, both imported.
- Naming: fine.
- Game rules items: hold (see Invariants).

## Mutation record check

- `mutation-items.sh <task checkout> origin/main` gives `at 030af2a6975875d93ac1fecf48250753db271c0b 52d810c121e0ddb0`. That matches the hash quoted in SCH-077-implementer-3.md. No acceptance-test report exists for this ticket.
- Every printed assertion and row item has a row whose failing line is the item's own line, or for table rows the shared body line within that row's case. Non-table test items are covered by their assertions' breaks, which fail inside them.
- The record's only gap is the claim-coverage issue in Blocking finding 1. That finding is about what the test name claims, not about a missing row.

## Bot reconciliation

REPO.md has no `reviewBot` block, so this section was skipped.

## UI inspection

Not run. Nothing renders `SavePackControl` yet: a search of `src/` for it and for `save-pack-control` finds only its own two files. The wiring is SCH-078's, so no preview view shows it. Judged from the code instead:
- The error and status paragraphs use `wrap-anywhere`.
- The input uses the pack-password input classes without `flex-1`, which is correct in a `flex-col` parent.
- The button row is `flex-wrap`, so Save, Cancel, and the open replace confirm wrap at 375 px.

## Non-blocking notes

- `src/components/save-pack-control.test.tsx:27`: the ticket's Tests line asks for a `<form onSubmit>` spy. The implementer dropped the spy because jsdom never submits on keydown, so it could not fail. The default-prevented assertion at line 85 replaces it, and the implementer's report records the reason. I accept this; the substitution is noted here for the record.
- Mutation row 263 ("ConfirmAction `disabled={true}`") fails at line 263 through `confirmButton()` not finding the button: a disabled trigger never opens the confirm. It does not fail on the `toBe(false)` value check. The line is the item's own, and a break of the Confirm button's own `disabled` would fail the value check, so this is not blocking. A tighter break would disable only the open Confirm button.
- `src/components/save-pack-control.tsx:72-77`: when `validateCards` returns null or `savePack` fails after Confirm, `ConfirmAction` closes. The Confirm button that held focus unmounts, so focus drops to `<body>`. The ticket does not specify focus on these paths. SCH-078's `validateCards` may move focus to the first card error. For the storage-error path, consider focusing the field.
- The tests at lines 159, 182, and 195 each repeat seed "Friday", render, open with a matching name, and click Save to open the confirm. Each step already goes through a helper (`seed`, `renderControl`, `openField`), so I am not filing this as a convention finding. An `openReplaceConfirm(typed)` helper would remove the repeated click.
- On success, `save()` sets the name to the saved (normalized) name (line 80). Reopening in the same mount therefore prefills the saved name and offers the replace confirm. This is consistent with design/M6.md row "a successful save makes the saved name the next prefill".

## Coverage

- Reviewed in full: `src/components/save-pack-control.tsx` and `src/components/save-pack-control.test.tsx`.
- Read against:
  - `src/components/room/confirm-action.tsx`, `src/components/prompt-pack-picker.tsx` (siblings: focus-after-render pattern, Enter `preventDefault`, input and error classes), `src/components/room/round-view.test.tsx` (exemplar test layout), and `src/lib/client/session.test.ts` (`localStorage` per-test clear).
  - `src/lib/client/saved-packs.ts`, `src/lib/client/use-saved-packs.ts`, and `normalizePackName`/`foldName` in `src/lib/game/schemas.ts`.
  - design/M6.md Behavior rules and the README `## Tone` section.
- Lint and typecheck: run, clean.
- Unit tests: not re-run by me; the implementer reports 18/18 in the file and a full suite of 65 files passing.
- REPO.md Review checklist:
  - Every diff: no Next.js routing, caching, or request-data APIs are used, so no Suspense or `"use cache"` scope is needed. The `"use client"` file imports only client-safe modules: react, `prompt-pack-picker` (client), `confirm-action`, `saved-packs`, `use-saved-packs`, `limits`, `schemas` (zod), and types. Nothing server-only, and no `process.env`.
  - App UI: not applicable (no `src/app/**` change).
  - Shared code: no `next.config.ts` change.
- LESSONS.md has no entries.
- No review bot is configured.

## Required fixes

- [ ] src/components/save-pack-control.test.tsx:243 - After line 243, add `expect(screen.queryByText(/could not save/)).toBeNull();` so the test checks the "replaces it" claim in its name. The storage-failed text is present at line 236 and must be null after the second Save. Verify it with the break of a second storage-message state set at `save-pack-control.tsx:76`, cleared only on success, and rendered in its own `<p>` beside the error paragraph (lines 139-143). Record that break in the Mutation checks table.

## Verdict
verdict: REQUEST_CHANGES
tip: 030af2a6975875d93ac1fecf48250753db271c0b
text-only: no
