# SCH-077 review 6

- Branch: sch-077-save-pack-control, tip cb0111a3c232eab99987e51c4bab05993b6aeb1d (two commits on origin/main: 030af2a feature, cb0111a test fix)
- Base: origin/main (SCH-075 already merged; not stacked)
- Mode: full review, as the manager asked (Rework 1 after review 4)
- Diff: `src/components/save-pack-control.tsx` (new, 171 lines) and `src/components/save-pack-control.test.tsx` (new, 270 lines). The rework delta 030af2a..cb0111a adds one line, test line 244.

The Rework 1 fix landed verbatim. Line 244 adds `expect(screen.queryByText(/could not save/)).toBeNull();` after the "Name your pack." assertion. The implementer's report 5 records a break that fails on that line: a second storage-message state rendered in its own `<p>`. That is the break review 4 asked for. The rest of the branch is unchanged since review 4. I re-read the whole branch against the ticket, the M6 design, the invariants, and the sibling components, and found no blocking findings.

## Blocking findings

None.

## Acceptance criteria

1. pass: test 59 covers the id, no field before the click, the `initialName` prefill, and focus. Test 68 covers `disabled` true, then false after a rerender.
2. pass: the Enter table (77-87) covers a new name and a matching name. For each, `fireEvent.keyDown` returns `false` (default prevented), and the test checks the outcome: saved, or the confirm opens. jsdom does not submit a form when Enter is pressed, so a submit spy could never fail. Preventing the default is what stops a browser from submitting. Every button in the control is `type="button"`. This substitution was accepted in review 4.
3. pass: the hide table (91-100) covers Escape and Cancel. Each hides the field, focuses the button, and the field reopens with the typed name, not `initialName`.
4. pass: the name-error table (104-116) checks each message, `aria-invalid`/`aria-describedby`, nothing stored, and `validateCards` not called. The accept table (118-126) covers a 30-character name and a name that fits only after whitespace collapse.
5. pass: test 145.
6. pass: test 130 covers the trimmed name, the prompts, first place in `readSavedPacks`, the hidden field, the `role="status"` text, focus, `onSaved` with the pack, and one `validateCards` call.
7. pass: test 159 covers " friday " against a stored "Friday". It checks the "Replace Friday?" prompt, no write before Confirm, Cancel leaving the bytes identical, and Confirm keeping the id and leaving one pack. The new-name tests (lines 78 and 134) save with no confirm.
8. pass: line 115 (name checked before cards), line 167 (no cards check before Confirm), lines 190-191 (`null` at Confirm writes nothing), line 142 (one cards check per Save).
9. pass: test 195.
10. pass: tests 209 and 227. Line 244 now also checks that the storage error is gone when a name error replaces it.
11. pass: test 249 checks the enabled state first for the field, Save, and Confirm, then the disabled state.
12. pass: I ran `npm run lint && npm run typecheck` and both are clean. Line 61 ties `SAVE_PACK_BUTTON_ID` to the id the button renders with.
13. pass: see Invariants.

## Invariants touched

- No answer shown before the reveal (`src/components/**`): holds. The control renders only the host's own pack name, its errors, and its status.
- One server-side matching function (`src/**`): holds. The only comparison is a pack-name `nameKey` match through `normalizePackName`. No answer sameness is computed.
- Prompts stay hidden until played (`src/**`): holds. Prompts go from the host's form into the host's own `localStorage` through `savePack`. Nothing reaches a room payload.
- Room password gates the room: not touched (no route, server action, or `src/lib/**` change).

## spec-checklist

- Contracts:
  - The names match the ticket and design/M6.md Modules and Callers: `SavePackControl`, `SavePackControlProps`, `SAVE_PACK_BUTTON_ID`, the props shape, `savePack`, and `SavePackResult`.
  - The control follows each design row it covers: rows 140-147 and 157-158, including "a successful save makes the saved name the next prefill" (line 80).
- Scope: `create-room-form.tsx`, `ConfirmAction`, `prompt-pack-picker.tsx`, and the SCH-075 modules are untouched. There is no docs change.
- Open questions: none. The only constants are `SAVED_PACK_NAME_MAX_LEN` and `MAX_SAVED_PACKS`, both imported.
- Naming and the game-rule items: hold.

## Mutation record check

- `mutation-items.sh <scratch> origin/main` at the tip prints `at cb0111a3c232eab99987e51c4bab05993b6aeb1d cfd79a945597a4c2`. That equals the hash quoted in the newest implementer report (SCH-077-implementer-5.md), so the record is not stale. No acceptance-test report exists for this ticket.
- Item 244 has its row in report 5 (a second storage-message state; fails at 244).
- Items 59-243 match report 3's rows at the same line numbers.
- Items 253-268 are report 3's rows 252-267. Inserting line 244 shifted them down by one, and neither the tests nor the component changed. Each row's item text identifies its assertion, and the failing line is still that assertion's own.
- Every printed item has a row.

## Bot reconciliation

REPO.md has no `reviewBot` block. Skipped.

## UI inspection

Not run. Nothing renders `SavePackControl` yet: a search of `src/` and `e2e/` finds only its own two files, and SCH-078 does the wiring. Judged from the code instead:
- The error and status paragraphs use `wrap-anywhere`.
- The input has the pack-password classes, without `flex-1`, inside a `flex-col` parent.
- The Save/Cancel row is `flex-wrap`, so the open replace confirm wraps at 375 px.

## Non-blocking notes

- SCH-077-implementer-5.md says "Every other item's line and text are unchanged". The text is unchanged, but every item after line 244 moved down one line. This does not affect the record, as described above.
- Carried from review 4, still applies: when `validateCards` returns `null` or `savePack` fails after Confirm, the Confirm button unmounts and focus drops to `<body>`. The ticket does not specify focus on these paths. SCH-078 may want to focus the field or the first card error.
- Carried from review 4: tests 159, 182, and 195 repeat seed, open, and click Save before reaching the confirm. Each step already goes through a helper, so this is not filed as a finding.
- `save-pack-control.tsx:103`: Enter in the field while the replace confirm is already open clicks the slot's first button, which is Confirm. Confirm takes focus when it opens, so reaching this needs the user to move focus back to the field first. The ticket does not specify the case.

## Coverage

- Reviewed in full: `src/components/save-pack-control.tsx` and `src/components/save-pack-control.test.tsx`.
- Read against:
  - `src/components/room/confirm-action.tsx` (Escape scoped to the open pair, autoFocus Confirm)
  - `src/components/prompt-pack-picker.tsx` and `src/components/create-room-form.tsx` (siblings: Enter `preventDefault`, `useLayoutEffect` focus, field-error `aria-*` and `wrap-anywhere` classes, `secondaryButtonClass`)
  - `src/lib/client/saved-packs.ts` and `src/lib/client/use-saved-packs.ts`
  - `normalizePackName`/`foldName` in `src/lib/game/schemas.ts`, and `limits.ts`
  - the design/M6.md Behavior rules
- Commands run in my scratch (`npm ci` first):
  - lint and typecheck: clean.
  - `npx vitest run src/components/save-pack-control.test.tsx`: 18 passed.
  - I did not run the full suite.
- REPO.md Review checklist:
  - Every diff: no Next.js routing, caching, or request-data APIs are used, so no Suspense or `"use cache"` scope applies. The `"use client"` file imports only client-safe modules: react, `prompt-pack-picker`, `confirm-action`, `saved-packs`, `use-saved-packs`, `limits`, `schemas` (zod), and types. It reads no `process.env`.
  - App UI: not applicable (no `src/app/**` change).
  - Shared code: no `next.config.ts` change.
- LESSONS.md has no entries. No review bot is configured.

## Verdict
verdict: APPROVE
tip: cb0111a3c232eab99987e51c4bab05993b6aeb1d
