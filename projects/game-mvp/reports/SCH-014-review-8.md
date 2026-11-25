# SCH-014 review (8)

- Branch: `sch-014-round-countdown-reveal-views`, tip `a641703a821f99f2dd34ce5044cf699e2ad960d5`, base `origin/main` (2562055). Full review, not delta mode.
- Scratch: `worktrees/review-sch-014-round-countdown-reveal-views` (removed after this report).
- **Verdict: REQUEST CHANGES**. There is one blocking `convention` finding in two test files: the same setup is repeated across test blocks instead of going through a helper. The production code is correct against the contract, and every invariant holds.

## Blocking findings

1. `src/components/room/round-view.test.tsx:304-307, 321-324, 338-341, 351-354` (and the same sequence in the error table at `:239-242`) - convention - Five test blocks repeat the same "start a pending submit" setup: `const call = pending(); const { rerender | unmount } = renderRound(makeView(...)); type("Pizza"); fireEvent.submit(answerForm());`.
   - Why it matters: common.md Tests requires setup shared by three or more tests to go in a helper, and the Bar makes this blocking. The nearest siblings do this: `src/components/create-room-form.test.tsx:47` `fillValid()`, `:52` `submit()`, and `src/lib/client/use-room-state.test.tsx:76` `setup()`.
   - Direction: add one helper to `round-view.test.tsx`, for example `startSubmit(view = makeView(), text = "Pizza")`. It calls `pending()`, `renderRound(view)`, `type(text)`, and `fireEvent.submit(answerForm())`, and returns `{ call, rerender, unmount }`. Use it in the time's-up reset test, the three late-result tests, and the error table (`text` "?!").
   - Keep every assertion as it is. The only change is the setup.
2. `src/components/room/host-controls.test.tsx:118-122, 148-150, 164-167, 182-184` - convention - Four test blocks repeat the same "start a pending advance" setup: `const call = pending(); const { rerender } = renderControls(view); fireEvent.click(button()!);`. Two of them put one assertion before the click.
   - Why it matters: this is the same rule and the same sibling helpers as finding 1.
   - Direction: add `startAdvance(view)` to `host-controls.test.tsx`. It calls `pending()`, `renderControls(view)`, and `fireEvent.click(button()!)`, and returns `{ call, rerender }`.
   - Two assertions run before the click: `:120` (`disabled` is false) and `:166` (label "Next prompt"). Either keep them by passing an optional `beforeClick` callback, or render, assert, and then call a `click()` helper. Do not drop either assertion: `:120` is the only item that H25 fails, and `:166` is one of H02's items.

For both findings, the implementer re-runs the mutation breaks recorded against the touched blocks on the new setup and records them in the next implementer report. Those are R-breaks for `:304-360` and `:246-249`, and H-breaks for `:120-191`. The changed tests no longer match the recorded breaks.

## Spec gaps (NEEDS_SPEC)

None.

## Acceptance criteria

| # | Criterion | Verdict | Evidence |
|---|-----------|---------|----------|
| 1 | Files and names; typegen/tsc, lint, test pass | pass | All four files are under `src/components/room/` and export `Countdown`, `RoundView`, `RevealView`, `HostControls`. I ran these in the scratch: `npm run lint` clean, `npm run typecheck` (`next typegen && tsc --noEmit`) clean, `npm test` 25 files, 550 passed, 58 skipped, 0 failed. |
| 2 | Host viewer test | pass | `round-view.test.tsx:130-146`: no input; progress, timer at 60; "Time's up" absent, then present at 0. Breaks R01, R02, R27, R43, R44. |
| 3 | Progress test | pass | `:152-172` covers host and player rows. Dashiell is in `players` but not in `playerIds`, so a row for him fails the `progressRows` equality. `myAnswer` is absent from the host's whole page and appears exactly once for the player. Breaks R03, R04, R05, R45, R01, R08, R46. |
| 4 | (respec 1) Player answer test | pass | `:176-203`: click and Enter rows; `maxLength` 80; disabled when empty and when spaces only; one call with `roundIndex: 3`; disabled while pending; `applyView` gets the returned view; "Your answer: Pizza" replaces the input. The second-click count is covered by the disabled check, because React fires no click on a disabled button. |
| 5 | (respec 1) Enter guard test | pass | `:205-231`: pending, whitespace, and time's-up rows. Breaks R09b, R10b, R11, R35. Production: `round-view.tsx:101` `if (!canSubmit) return` shares `canSubmit` with the button's `disabled` (`:145`). |
| 6 | Answer error test | pass | `:233-250`: a 4-row table covering refresh count, alert text, kept text, and no `applyView`. |
| 7 | Focus test | pass | `:254-267`. Production uses `autoFocus` on an input inside the panel keyed by `round.index`. |
| 8 | Mid-round joiner test | pass | `:271-278`. |
| 9 | (respec 2) Countdown test | pass | `countdown.test.tsx`: offset (60, not 65); a 4.2 s remainder gives `[5,4,3,2,1,0,0,0]`; not reported at deadline-1 ms; one report at +1 interval; one report on a mount past the deadline; re-arm shows 3 and reports again; timer count goes 1 to 0 on unmount. Breaks C01-C14. |
| 10 | (respec 1) Time's up test | pass | `round-view.test.tsx:282-316`: at 0, on a mount past the deadline, and the per-round reset (checks enabled, empty, no error, no "Time's up"). |
| 11 | `RevealView` test | pass | `reveal-view.test.tsx:58-80`: "Taco"/"tacos" share group 0 (schooled), "Pizza"/"PIZZA" are in groups 1 and 2 (unschooled), and a null answer. Checks order, name, answer or "no answer", the marker, and the group runs. Breaks V01 (rejected alternative: text regrouping) and V11. |
| 12 | `RevealView` role test | pass | `:83-95`: a 4-row table over phase and viewer. |
| 13 | `HostControls` label test | pass | `host-controls.test.tsx:85-111`: 6 label rows, plus lobby rows with minimum - 1 and the minimum. |
| 14 | (respec 2) `HostControls` request test | pass | `:113-139`: a lobby row (`roundIndex: null`) and a revealed-at-3 row. Checks `from`, disabled while pending, `applyView`, still disabled on a same-pair re-render, and enabled with the new label on a new pair. |
| 15 | `HostControls` error test | pass | `:142-159`. |
| 16 | (respec 2) Late result test | pass | `round-view.test.tsx:319-362` and `host-controls.test.tsx:162-192` match the criterion row by row. Rejected-alternative breaks R41, R42, and H22 fail them. |
| 17 | (respec 1) Import criterion | pass | Import tests at `round-view.test.tsx:364-374` and `reveal-view.test.tsx:97-107` follow the `use-room-state.imports.test.ts` pattern (a throwing `server-only` doMock). Breaks R39, R40, V12, V13 fail them. I read every import in the four files: `react`, `@/lib/client/api` (`submitAnswer`, `advanceRoom`, `ClientErrorCode`), type-only `RoomStateHook`, `@/lib/game/limits`, type-only `@/lib/game/types` and `AdvanceRequest`, and siblings. There is no `node:` module, no `src/lib/store/`, no `normalize`/`match`, and no `useRoomState` value import. |
| 18 | No INVARIANTS.md regressions | pass | See below. |

### Implementer mutation record

Every item of every added test has a failing break in `SCH-014-implementer-7.md`. I mapped each assertion line and table row of the four test files to its listed break; none is missing. Cycle 2 re-ran the host-controls and reveal-view breaks at this tip. The round-view and countdown tests are recorded as byte-identical between 34d0641 and a641703. No pre-existing test is edited (`git diff --stat` shows 8 new files only).

## Invariants touched

- **No answer shown before the reveal**: holds.
  - `ProgressList` (`round-view.tsx:154-167`) renders only the name and an answered/waiting status from `answeredPlayerIds`.
  - `myAnswer` is rendered only as "Your answer: …" for a player in the round. The wire type keeps it null for the host.
- **One server-side matching function**: holds.
  - `groupRuns` (`reveal-view.tsx:14-22`) compares only the numeric `group` of neighbouring entries, and `schooled` is rendered as sent.
  - Grouping adjacent runs matches the server's order: `match.ts:72-83` sorts schooled entries by group (stable), then unschooled (unique groups), then null.
- **Room password gates the room**: holds. The only calls are `submitAnswer` and `advanceRoom` with the given `Session`, and the diff adds no read path.
- **Prompts stay hidden until played**: holds. Only `view.round.prompt` is rendered.

spec-checklist: names match CONTEXT.md and design/M1.md (`RoundView`, `Countdown`, `RevealView`, `HostControls`, `ApiResult`, `ClientErrorCode`, `MIN_PLAYERS_TO_START`, `ANSWER_MAX_LEN`). The `RoundView` wire type is not imported under its own name (`round-view.tsx:10` uses `NonNullable<RoomView["round"]>`). Nothing out of scope is implemented. No open question is answered with an invented constant (the timer length comes from `round.deadline`). The Game rules items all hold, as above.

## Correctness notes (checked, no defect)

- `Countdown`:
  - With an empty dependency array plus `useEffectEvent`, it reads the latest `clockOffsetMs` on each tick.
  - The `reported` ref keeps StrictMode's effect double-run from reporting twice (refs persist across the simulated remount).
  - The interval is cleared on 0 and on unmount.
  - The key on `deadline` re-arms it.
- `RoundPanel` keyed by `round.index`, with the `mounted` ref:
  - An index change unmounts the old panel, so a settled submit there is stale.
  - A stale `ok`, `already_answered`, or `round_closed` calls `refresh()`; any other stale result is dropped with no state change.
  - The current-path branches match the Scope. `already_answered` refreshes and leaves the form busy until the fresh view replaces it, which is treated as a success.
- `AdvanceButton` keyed by `phase:roundIndex`: the current and stale branches match the Scope. `not_enough_players` re-enables per the lobby rule.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## UI inspection

Not run, for two reasons:
- No route renders these components. `RoomScreen` and `src/app/r/[roomId]/page.tsx` are out of scope for this ticket and do not exist on the branch, and the review must not write a page into the task checkout.
- Playwright is not installed: it is not in `package.json` or `node_modules`.

I judged the UI from the code:
- The marker is readable text ("Schooled!"), not color alone.
- The disabled states use native `disabled`.
- Error text uses `role="alert"`.
- The button and input classes match `create-room-form.tsx:309`.

## Non-blocking notes

- `RevealEntry.group`'s doc (`types.ts:74`) does not promise that same-group entries are adjacent. `groupRuns` relies on `computeReveal`'s sort for that. It is correct today; if the server order ever changes, the grouping silently splits.
- `round-view.tsx:216` invents the fallback text "Unknown player" for an id missing from `players`. The server builds `players` from the same records, so this should not show.
- Business logic and markup come to 379 lines against the 280 estimated. The Tailwind classes are minimal and copy `create-room-form.tsx`; that is not scope creep beyond what a usable view needs.
- The import tests sit inside the component test files, while the sibling `use-room-state.imports.test.ts` is a separate file. The ticket asks for one test file per component, so this is acceptable. Note that the file-level `vi.mock("@/lib/client/api")` means `api.ts` itself is not loaded by these import tests. It is an unchanged, already-guarded client module.
- `vi.doUnmock("server-only")` (`round-view.test.tsx:372`, `reveal-view.test.tsx:105`) runs after the assertion, so a failure skips it. It is harmless because it is the last test in each file.

## Coverage

- Files reviewed: all 8 files in the diff. I also read, for context, `src/lib/game/types.ts`, `src/lib/game/match.ts` (reveal order), `src/lib/client/api.ts` (exports and imports), `src/lib/client/use-room-state.ts` (`RoomStateHook`), `src/lib/client/use-room-state.imports.test.ts`, `src/components/create-room-form.tsx`, its test, `vitest.config.mts`, and the ticket, design/M1.md UI tables, and implementer report 7.
- Commands run in the scratch: `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`. I ran no acceptance, browser, or end-to-end tests.
- REPO.md Review checklist:
  - Every diff: no Next.js API use, so no `node_modules/next/dist/docs` guide applies. No component reads request data. The `"use client"` files import only client-safe modules and no `process.env`.
  - App UI (`src/app/**`): not touched.
  - Shared code: `src/components/**` is touched, but its only item is about `next.config.ts`, which is unchanged.
- No REVIEW.md exists. LESSONS.md has no entries. `exemplars` is empty. The LSP tool was not available.
