# SCH-055 review 10

- Branch `sch-055-pack-picker`, tip b9ad559, base `origin/main` (ce2060e; SCH-051/052/053 integrated; not stacked).
- This is a full review after Re-spec 2. The earlier review, review 6 at f8ebdff, was NEEDS_SPEC.
- The ticket has no `Rework` section, so there is no Required-fixes list to check. Review 6 had two findings, and I checked that the Re-spec 2 edits resolve both:
  - Finding 1 (spec gap): the unset-password 503 acceptance test and the configured-password skip guards. Resolved. `e2e/packs-api.spec.ts` deletes the 503 test and both per-test `test.skip` guards, and drops the `configured!` assertions. `e2e/packs-classics.spec.ts` deletes the describe-level guard. In both files `configured` is typed `string` from the shared constant. Every other assertion is unchanged (checked against `git diff origin/main...HEAD`).
  - Finding 2: the status assertion at `e2e/prompt-packs.spec.ts:55`. Resolved. It is now `await retried;`, a wait with no assertion, as review 6 directed and Scope (respec 2) states. The first 403 is still asserted at ES:42.
- Diff: 11 files: `src/components/prompt-pack-picker.tsx` (new), `create-room-form.tsx`, `prompt-pack-fixture.ts` (new), `prompt-pack-picker.test.tsx` (new), `create-room-form.test.tsx`, `e2e/prompt-packs.spec.ts` (new), `e2e/packs-password.ts` (new), `e2e/packs-api.spec.ts`, `e2e/packs-classics.spec.ts`, `playwright.config.ts`, `README.md`.

## Blocking findings

None.

## Acceptance criteria

| # | Criterion | Verdict | Evidence |
|---|---|---|---|
| 1 | Locked: input, Unlock, blank/whitespace disabled, type then clear, Enter on blank sends nothing | pass | PT:70-82 (types, then clears), PT:84-94 table; PK:108 trims |
| 2 | In flight: Unlock disabled and busy, input editable, no second request | pass | PT:108-130 holds the promise; `inFlight` guard at PK:60 |
| 3 | 200: response order, name/theme/"7 prompts", input gone, focus on first (plain and ConfirmAction) | pass | PT:180-195 (Zebra before Apple, both modes, `document.activeElement`); container ref at PK:52 |
| 4 | `packs: []`: no throw, unlocked, message, no input | pass | PT:197-201; PK:122 |
| 5 | Error rows: 403 select and focus, 503 enabled, other shows API message, cleared on retry | pass | PT:141-176, one row per code (plus `store_unavailable`); PK:22-26, PK:63, PK:72 |
| 6 | (respec 1) Enter default-prevented, one unlock, zero `createRoom` | pass | FT:1117-1129, PT:96-106; PK:99 |
| 7 | Blank vs content: confirm or not; Cancel and Escape keep cards and return focus; names | pass | FT:1131-1168 table (whitespace row included); PT:222-239 |
| 8 | (respec 1) After load: pack prompts, collapsed, answers, new DOM ids, focus, password/timer/section kept, errors cleared | pass | FT:1170-1222 with `expectLoaded` (FT:1083-1096); `loadPack` at CF:281-293 |
| 9 | (respec 1) Direct `packCards` test over non-contiguous ids | pass | FT:1299-1330: ids [9,3,5], counter 12 |
| 10 | Pack buttons disabled while submitting or drafting; input and Unlock enabled | pass | FT:1264-1298 table; it checks the opposite state after release |
| 11 | Drafted behaviour after load; the same pack again asks and resets | pass | FT:1224-1248 |
| 12 | (respec 1) `createRoom` gets exactly `password`, `prompts`, `timerSeconds`, and prompts equal the pack's | pass | FT:1250-1262 |
| 13 | Form passes `unlock`; the default is the client `unlockPacks` | pass | FT:1099-1115 |
| 14 | No import of the packs index, unlock, or a pack file; boundary test and build pass | pass | Type-only import from `@/lib/packs/types` (PK:7, CF:25). `server-only-boundary.test.ts` passed in my `npm test`. `npm run build` passed in my scratch. Classics prompt text is absent from `.next/static`. PT:243 |
| 15 | e2e flow at 375 px, including (respec 1) Enter no-submit for invalid and valid forms | pass | Read `e2e/prompt-packs.spec.ts` against each clause. Implementer's full acceptance run: 83 passed. Mutation rows ES:13-16 |
| 16 | `PACKS_PASSWORD` in `webServer.env`; a wrong value gets 403 | pass | `playwright.config.ts:30`; ES:42 (break: drop the config value, server answers 503) |
| 17 | (respec 2) Existing tests keep their assertions, except the named edits; 503 unit tests unchanged and passing; lint, typecheck, test, acceptance pass | pass | Pre-existing test edits are only the ones the ticket allows (see Contract). `route.test.ts` and `unlock.test.ts` are not in the diff and passed. Lint and typecheck are clean. `npm test`: 1693 passed, 63 skipped (pre-existing env-gated skips). Acceptance: the implementer's run, 83 passed, 0 skipped |
| 18 | (respec 2) Zero skips in `packs-api.spec.ts` and `packs-classics.spec.ts` | pass | No `test.skip` is left in either file (grep). Implementer's run: 7 and 4 tests passed, none skipped |
| 19 | (respec 2) Every `prompt-packs.spec.ts` assertion has an own-line break; the order-only wait carries no assertion | pass | Every ES item `mutation-items.sh` prints has a row in report 9 that fails on its own line; ES:55 is now a bare wait |
| 20 | README statements accurate | pass | See Contract, README |
| 21 | (respec 1) No invariant regressions | pass | See Invariants |

## Invariants touched

- **No answer shown before the reveal**: holds. No room view changes.
- **One server-side matching function**: holds. `hasContent` (CF:201) checks only whether fields are blank and compares no answers.
- **Room password gates the room**: holds. No route, and no change to `src/lib/client/api.ts`.
- **Prompts stay hidden until played** (pack exception): holds.
  - Pack content reaches the browser only in the 200 from `POST /api/packs`.
  - `createRoom` gets exactly three keys (FT:1260).
  - The client modules import only types from the packs module.
  - The built client bundle has no pack text.

## Contract

- `PromptPackPickerProps` matches design/M4.md exactly: `confirm`, `disabled`, `onPick`, optional `unlock`. The default is the client `unlockPacks`.
- `loadPack` follows design/M4.md Behavior rules, with the replacement in `packCards` as the ticket directs. It computes the result outside any `setPrompts` updater.
- The `pickPrompts` seam stays open, because `onPick` hands over the whole pack.
- Scope:
  - None of the Out-of-scope items is implemented: no sessionStorage, no rate limit, no pack-file, `ConfirmAction`, API, or schema change.
  - No open question is answered with a constant.
- Spec-checklist:
  - Names match Key surfaces.
  - No client code compares answers.
  - No new route.
  - `/api/rooms` gets no new field.
  - Pass.
- Pre-existing test edits:
  - `create-room-form.test.tsx`: the `vi.mock` factory gains `unlockPacks`, and `renderPrompts` gains an optional `unlock`. Both are minimum setup changes, and no assertion changed.
  - `packs-api.spec.ts` and `packs-classics.spec.ts`: exactly the Re-spec 2 edits. No other assertion changed, and the id list `["classics"]` is as on the base.
- Mutation record:
  - I ran `mutation-items.sh` on `origin/main..HEAD` and checked every printed item (PT, FT, ES) against the tables in `SCH-055-implementer-9.md`. Report 9 re-ran every break at b9ad559.
  - Every item has a non-empty row whose failing line is the item's own. Rows that fail through a helper call fail on the item's own call:
    - FT:1148, through `loadButton`;
    - ES:13, through the second `expectNotSubmitted`.
  - No item is missing a row.
- README:
  - "with a test `PACKS_PASSWORD` (`e2e/packs-password.ts`) in place of any value a `.env` file sets" is true. `webServer.env` sets it, and Next does not override an env var that is already set.
  - The "Prompt packs" paragraph matches PK and CF. It says the section unlocks through `POST /api/packs`, that a pick replaces all cards and asks when any card holds text or answers, and that the unlock is held only in React state.
- Doc and comment claims I checked against the code:
  - the `packCards` doc (CF:58);
  - the `confirm` prop doc (PK:10);
  - the `playwright.config.ts` env comment;
  - the `packs-password.ts` comment;
  - the "gives the dev server this PACKS_PASSWORD" comment in both pack specs;
  - the two explanatory comments in the e2e spec.

  All hold.

## Linter

- `npm run lint && npm run typecheck` in the scratch: zero issues, test files included.
- `npm test`: 49 files passed.
- `npm run build`: passed.

## Review bot

`REPO.md` has no `reviewBot` block, so I skipped this section. There are no bot findings to reconcile.

## Conventions

- The error paragraph at PK:115 uses the same classes and `aria-describedby` association as `errorText` (CF:354-358).
  - It deliberately sets no `aria-invalid`. That keeps the spec's `form [aria-invalid]` no-submit check meaningful.
- The fixture file follows `src/components/room/room-view-fixture.ts`.
- The tests use helpers (`renderPicker`, `holdUnlock`, `unlockWith`, `unlockInForm`, `pick`, `expectLoaded`) and `it.each` tables, after `round-view.test.tsx`.
- The e2e spec:
  - imports `e2e/helpers.ts`;
  - reads the session key the same way as `e2e/confirm-action-focus.spec.ts:9` and `e2e/merge-suggestions.spec.ts:123`.
- No commit message or shipped file contains a ticket id or a factory reference.

## Correctness

- I found no inverted conditions, off-by-ones, swallowed errors, or leaks.
- `tryUnlock` resets `inFlight` and `busy` on both result paths. `unlock` resolves to an `ApiResult`, so there is no rejection path.
- `packCards` numbers ids from the counter (`nextId + i`) and returns `nextId + length`.
- Repo checklist:
  - Every diff:
    - The diff uses no Next.js API.
    - `"use client"` imports are `confirm-action` (client), `@/lib/client/api`, zod schemas (shared), and a type-only `@/lib/packs/types`. None is server-only.
  - App UI: `src/app/**` is not touched.
  - Shared code: no `next.config.ts` change.

## UI inspection

- Setup:
  - Served the task checkout with `PACKS_PASSWORD=inspect-pass npm run dev -- --port 3187` through serve.sh.
  - Ran `inspect.cjs` at 375 and 1280 px.
  - Stopped the server; port 3187 is free.
- States loaded at each width:
  - locked;
  - Unlock disabled, then enabled;
  - wrong password (a real 403);
  - a long API error with a 120-char unbroken word (mocked);
  - unlocked: the real Classics, plus a mocked long-named pack with a long theme;
  - the confirm open over a typed card;
  - loaded;
  - a redraft held open, so the pack buttons are disabled.
- Results:
  - Sideways scroll, clipped overflow, sibling overlaps: none in any state at either width.
  - Mid-word wraps: only inside the synthetic 120-char unbroken word. That is the required `overflow-wrap: anywhere` fit, not a defect.
  - Focus lands on the first pack button after unlock.
  - Computed styles of the distinguished states differ:
    - Unlock disabled opacity 0.4, enabled 1;
    - pack button enabled 1, disabled 0.4.
- Screenshots read: `w375-unlocked`, `w375-confirm`, `w375-longerror`, `w375-loaded`. All render correctly.
  - The round "N" badge in them is Next's dev overlay, not app UI.

## Non-blocking notes

- PK:52: if the unlock lands while `disabled` is set (a draft in flight), focusing the disabled first pack button does nothing. The Unlock button that had focus unmounts, so focus falls to `<body>`. Criterion 3 is tested only with `disabled` false. (Carried from review 6.)
- PK:76-77: `buttonClass` repeats the form's `secondaryButtonClass` (CF:363-364) verbatim. A shared constant would keep the two from drifting.
- `e2e/packs-api.spec.ts` and `e2e/packs-classics.spec.ts` now run on every acceptance run, with the id list `["classics"]`. Sibling SCH-054 must reconcile those lines on merge, as Scope states.

## Coverage

- Reviewed all 11 changed files in full.
- Also read:
  - `confirm-action.tsx`;
  - the form's `errorText` and `useLayoutEffect` focus;
  - the `e2e/helpers.ts` exports;
  - sibling specs for the session-key pattern;
  - design/M4.md Contracts and Behavior rules;
  - CONTEXT.md, PROJECT.md, INVARIANTS.md, spec-checklist.md.
- Not run, per my role: acceptance and e2e tests. I judged the e2e specs by reading them and by the implementer's run and mutation record (report 9).
- `REVIEW.md` does not exist. LESSONS.md has no entries.
- REPO.md's App UI checklist section does not apply (no `src/app/**` change).

## Verdict
verdict: APPROVE
tip: b9ad5592a6c059fd510ae00c27c06790cbd4cda5
