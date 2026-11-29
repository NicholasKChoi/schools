# SCH-055 review 6

- Branch `sch-055-pack-picker`, tip f8ebdff, base `origin/main` (SCH-051/052/053 merged there; not stacked). Full review (first review of this ticket).
- Diff: 11 files: `src/components/prompt-pack-picker.tsx` (new), `create-room-form.tsx`, `prompt-pack-fixture.ts` (new), the two unit test files, `e2e/prompt-packs.spec.ts` (new), `e2e/packs-password.ts` (new), `e2e/packs-api.spec.ts`, `e2e/packs-classics.spec.ts`, `playwright.config.ts`, `README.md`.

## Blocking findings

1. `e2e/packs-api.spec.ts:5-6` and `:33-34` - test (spec gap) - The ticket requires `PACKS_PASSWORD` in `playwright.config.ts` `webServer.env`. So the server always has a password. The pre-existing acceptance test "an unset or blank PACKS_PASSWORD is 503 packs_unavailable whatever password is sent" now always skips through `test.skip(configured !== undefined, ...)`, and its assertions never run. Without the `configured` edit it fails instead, because the server answers 403. Either way the change must break this test. The ticket's only rule for existing tests is "a minimum setup change keeps its assertions", and it does not cover this case.
   - Also: `configured` is now typed `string | undefined` only so the dead `configured === undefined` skip guards in both specs still compile. A maintainer reads those as live branches.
   - The 503 path keeps unit and route coverage (`src/app/api/packs/route.test.ts:66`, `src/lib/packs/unlock.test.ts:36`). The implementer reported this under out-of-scope findings.
   - Direction: the spec must decide (see Spec gaps).
2. `e2e/prompt-packs.spec.ts:55` - test - `expect((await retried).status()).toBe(403)` has no failing break on its own line. The implementer's row for ES:55 (break: PK:65 never resets `inFlight`) fails at ES:53, as a `waitForResponse` timeout, not at the status assertion. No realistic break can change the status of a retry that sends the same wrong password, so the assertion restates server behavior.
   - Direction: drop the status assertion and keep the wait as setup (`await retried;`), so the `expectNotSubmitted` check at line 56 still runs after the retry's response. Alternatively, record a break that fails line 55 on its own line.

## Acceptance criteria

| # | Criterion | Verdict | Evidence |
|---|---|---|---|
| 1 | Locked: input, Unlock, blank/whitespace disabled, Enter on blank sends nothing | pass | PT:70-82 (type then clear), PT:84-94 table; PK:108 trims |
| 2 | In flight: Unlock disabled, busy text, input editable, no second request | pass | PT:108-130 holds the promise; PK:60 `inFlight` guard |
| 3 | 200: buttons in response order with name/theme/"7 prompts"; input gone; focus on first (both modes) | pass | PT:180-195, Zebra before Apple; PK:52 container ref |
| 4 | `packs: []`: message, unlocked, no input | pass | PT:197-201; PK:122 |
| 5 | Error table: 403 select+focus, 503, other; error cleared on retry | pass | PT:141-176, one row per code plus `store_unavailable`; PK:22-26, PK:72 |
| 6 | (respec 1) Enter default-prevented, one unlock, zero `createRoom` | pass | FT:1117-1129; PK:99 |
| 7 | Blank vs content: confirm or not; Cancel/Escape keep cards and return focus; names | pass | FT:1131-1169 table (whitespace row included); PT:222-239 |
| 8 | (respec 1) After load: cards, collapsed, answers, new DOM ids, focus, kept password/timer/section, errors cleared | pass | FT:1170-1222 with `expectLoaded`; CF:281-293 |
| 9 | (respec 1) `packCards` direct unit test, non-contiguous ids | pass | FT:1299-1330, ids [9,3,5] and counter 12 |
| 10 | Pack buttons disabled while submitting/drafting; input and Unlock enabled | pass | FT:1264-1298 table |
| 11 | Drafted behaviour after load; same pack again asks and resets | pass | FT:1224-1248 |
| 12 | (respec 1) `createRoom` exact keys, prompts equal the pack's | pass | FT:1250-1262 |
| 13 | Form passes `unlock`; default is client `unlockPacks` | pass | FT:1099-1115 |
| 14 | No import of packs index/unlock/pack file; boundary test and build pass | pass | type-only imports at PK:5, CF:25; `server-only-boundary.test.ts` passed in my run; implementer's build passed; PT:243 |
| 15 | e2e flow at 375 px, including (respec 1) the Enter no-submit check for invalid and valid forms | pass | `e2e/prompt-packs.spec.ts`; implementer's single-file run passed (1 passed); mutation rows ES:13-16 |
| 16 | `PACKS_PASSWORD` in `webServer.env`; wrong value gets 403 | pass | `playwright.config.ts:30`; ES:42 (break: drop the config value, fails with 503) |
| 17 | Existing tests keep their assertions except minimum setup changes; lint/typecheck/test/acceptance pass | fail (spec gap) | lint and typecheck are clean in my run, and the implementer's suites passed. But the `packs-api.spec.ts` 503 test's assertions no longer run (finding 1). |
| 18 | README statements accurate | pass | Read against `playwright.config.ts:24-31`, PK:38/123, CF:201/281-293; the unlock is only React state |
| 19 | (respec 1) No invariant regressions | pass | see Invariants |

## Invariants touched

- **No answer shown before the reveal**: holds. No room view changed.
- **One server-side matching function**: holds. `hasContent` (CF:201) checks only for blank fields and compares no answers.
- **Room password gates the room**: holds. No route and no `src/lib/client/api.ts` change.
- **Prompts stay hidden until played**: holds, under the pack exception:
  - Pack content reaches the browser only in the 200 response of `POST /api/packs`, after the password.
  - `createRoom` receives exactly `password`, `prompts`, `timerSeconds` (FT:1260).
  - The client modules import only types from `src/lib/packs/types.ts`.

## Contract

- `PromptPackPickerProps` matches design/M4.md:92-96 exactly.
- `loadPack` follows design/M4.md:182. The ticket moves the replacement decision into `packCards`.
- The `pickPrompts` seam (design:213) stays open: `onPick` hands over the whole pack.
- No Out-of-scope item is implemented (nothing stored in sessionStorage, no rate limit, no pack-file or `ConfirmAction` change).
- No open question is answered with a constant.
- Spec-checklist: names match Key surfaces, there is no client sameness logic, and `/api/rooms` gets no new field. Pass.
- Pre-existing test edits:
  - The `vi.mock` factory and the `renderPrompts` optional argument (FT:433) are allowed by the minimum-setup rule. No assertion changed.
  - The `configured` change in the two pack specs is a setup change; finding 1 covers what it leaves behind.
- Mutation record:
  - I ran `mutation-items.sh` on `origin/main..HEAD` and checked every printed item against the tables in `SCH-055-implementer-5.md`.
  - Every item has a row that fails on its own line, except ES:55 (Blocking finding 2).
  - Helper-routed failures (FT:1148 through the `loadButton` helper, ES:35/63 through `e2e/helpers.ts:54`) fail on the item's own call.

## Linter

`npm run lint && npm run typecheck` in the scratch: zero issues. Unit runs of `prompt-pack-picker.test.tsx`, `create-room-form.test.tsx`, and `server-only-boundary.test.ts`: 141 passed.

## Review bot

`REPO.md` has no `reviewBot` block, so this section was skipped. No bot findings to reconcile.

## Conventions

- The error paragraph PK:115 uses the same classes and `aria-describedby` association as `errorText` (CF:354-358).
- The fixture file follows `src/components/room/room-view-fixture.ts`.
- The tests use helpers (`renderPicker`, `unlockWith`, `holdUnlock`, `unlockInForm`, `pick`, `expectLoaded`) and `it.each` tables in the style of `round-view.test.tsx`.
- The e2e spec imports the shared helpers from `e2e/helpers.ts`.
- No departures that block.

## Correctness

- I found no inverted conditions, off-by-ones, or leaks.
- `tryUnlock` resets `inFlight` and `busy` on every result path. `unlock` resolves to an `ApiResult`, so there is no rejection path.
- `loadPack` computes the replacement outside any `setPrompts` updater.
- Layout-effect focus runs after commit.
- Repo review checklist:
  - Every diff: no Next.js API in the diff. Client imports: `confirm-action` (client), `@/lib/client/api`, zod schemas (shared), and `@/lib/packs/types` (type-only). None is server-only.
  - App UI: not touched.
  - Shared code: no `next.config.ts` change.

## UI inspection

- Setup:
  - Served the task checkout with `PACKS_PASSWORD=inspect-pass npm run dev -- --port 3187` (serve.sh), then stopped it; port 3187 is free.
  - Ran `inspect.cjs` at 375 and 1280 px.
- States loaded:
  - locked;
  - Unlock disabled vs enabled;
  - wrong password (403 from the real route);
  - a 136-char single-word API error (mocked);
  - unlocked: real Classics plus a mocked 43-char no-space pack name;
  - confirm open over a typed card;
  - loaded;
  - a redraft held open (pack buttons disabled).
- Results:
  - No horizontal scroll, no clipped overflow, and no sibling overlaps in any state at either width.
  - Mid-word wraps appear only inside my synthetic unbreakable strings: the 136-char word, and the no-space name at 375 px. This is the required `overflow-wrap: anywhere` fit, not a defect. Real Classics text does not wrap mid-word.
  - Distinguished states differ in computed style: Unlock disabled opacity 0.4 vs 1, pack button enabled 1 vs disabled 0.4.
- Screenshots read:
  - `w375-wrong`: the error under the input, the text selected.
  - `w375-confirm`: the question, Confirm and Cancel, the second pack below it.
  - Both look correct.

## Non-blocking notes

- PK:52: when the unlock lands while `disabled` is set (a draft in flight), `focus()` on the disabled first pack button does nothing. The Unlock button that had focus unmounts, so focus falls to `<body>`. The ticket allows unlocking while disabled, and criterion 3 is tested only with `disabled` false.
- PK:76-77 `buttonClass` repeats the form's `secondaryButtonClass` string (CF:362-363) verbatim. A shared constant would keep them from drifting.
- `e2e/packs-classics.spec.ts:31` and `e2e/packs-api.spec.ts:59` now run on every acceptance run and assert the pack list is exactly `["classics"]`. A later pack ticket must update them (the implementer noted this).

## Coverage

- Reviewed: all 11 changed files in full.
- Neighbours read: `confirm-action.tsx`, `create-room-form.tsx` render and `errorText`, `e2e/helpers.ts` usage, design/M4.md contract rows.
- Not run (per role): acceptance and e2e tests. The e2e spec is judged by reading it and by the implementer's run and mutation record.
- `REVIEW.md` does not exist. LESSONS.md has no entries.

## Spec gaps

- Scope (tests) and criterion 17: the ticket's `webServer.env` `PACKS_PASSWORD` makes the pre-existing acceptance test `e2e/packs-api.spec.ts` "an unset or blank PACKS_PASSWORD is 503 packs_unavailable…" unable to run. It fails against the server, or with the shared constant it is skipped forever behind a dead `configured === undefined` guard. No rule in the ticket covers deleting or permanently skipping an existing test. The spec must choose one of two fixes:
  - remove that acceptance test and the now-dead `configured === undefined` skip guards in both pack specs, relying on the 503 coverage in `src/app/api/packs/route.test.ts` and `src/lib/packs/unlock.test.ts`;
  - keep 503 acceptance coverage through a second Playwright web server or project with `PACKS_PASSWORD` blank, which is a harness change.

  The ticket author or spec-gate decides. The ticket must then also name the edits to `packs-api.spec.ts` and `packs-classics.spec.ts` in its existing-tests rule.

## Verdict
verdict: NEEDS_SPEC
tip: f8ebdff6034f29816355e66a7ef29c0bb2c8ce21
