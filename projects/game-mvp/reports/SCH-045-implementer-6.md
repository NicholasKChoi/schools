# SCH-045 implementer report (Rework 1, review)

- Ticket: SCH-045 (Feature, risk high), Rework 1: one Required-fixes item.
- Branch: `sch-045-draft-button-per-card`. It is two commits on `origin/main` (6eb2456): `83bf394` from the first pass, plus `57798eb` from this pass.
- Tip: `57798eba78e72c0747cd77b6fb4aeec55dba9f32`
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-045-draft-button-per-card`
- Own-commit check: skipped. The existing checkout had no `origin/sch-045-draft-button-per-card` ref before the call (common.md Skips).
  - Pre-call tip: `83bf394`.
  - `checkout.sh task` printed `reused ... 83bf394be5990cd2b5251220fef82d1a20116601`, so the tip did not move.

## Rework items applied

- `src/components/create-room-form.test.tsx:1002`: applied as written.
  - The table title is now `"with %s prompt text: enabled is %s"`.
  - The lines `await pressCard(1); expect(drafts).toHaveLength(enabled ? 1 : 0); if (enabled) return;` became `if (enabled) { await pressCard(1); expect(drafts).toHaveLength(1); return; }`.
  - The item is ticked in the ticket.

## Files touched (this pass)

- `src/components/create-room-form.test.tsx`: the bound table has the new title, and only its enabled rows press the button and check that one request was sent.

Files on the whole branch: `src/components/create-room-form.tsx`, `src/components/create-room-form.test.tsx`, `e2e/draft-answers-form.spec.ts`. They are unchanged from implementer-4 apart from the edit above.

## Tests run

- `npx vitest run src/components/create-room-form.test.tsx`: 72 passed, 0 failed.
- `npm test` (full suite): 44 files, 1567 passed, 63 skipped, 0 failed.
- Acceptance spec `e2e/draft-answers-form.spec.ts`:
  - Not edited in this pass. It was rerun at the new tip with `bash /home/choin/git/code-factory/scripts/run.sh <task checkout> "timeout 400 npx playwright test e2e/draft-answers-form.spec.ts --reporter=line"`.
  - Result: 10 passed.
  - `acceptanceSetup` had already been run (browser present under `$TMPDIR/ms-playwright`). It was also run in the scratch.

What the changed table encodes:
- The card button is enabled exactly when the trimmed prompt text is non-blank and at most `PROMPT_MAX_LEN` long.
- On an enabled row, a press sends one request.
- On a disabled row, fixing the text enables the button, and a press sends `{ prompt: "Name a city", regenerate: false }`.

The other invariants are unchanged from implementer-4.

## Pre-existing tests edited

None in this pass. The table edited here was written by this ticket (the rewritten Regenerate bound table). The implementer-4 list still stands.

## Doc claims

None added or changed in this pass. The commit message is: "Check the card button's prompt-length bounds by press only on enabled rows. React fires no click on a disabled button, so pressing it proved nothing."
- This matches the review finding, and the code now presses only in the `if (enabled)` branch.

## Pinned outputs

None.

## Mutation checks

Where and how they ran:
- Every break ran in the `mutate-SCH-045` scratch at tip `57798eb`, created with `checkout.sh scratch "$PROJECT_DIR" mutate-SCH-045 sch-045-draft-button-per-card sch-045-draft-button-per-card`.
- The task tree was clean and committed, so nothing was copied in.
- Provisioning through run.sh: `npm ci --no-audit --no-fund`, then `npx playwright install chromium` (acceptanceSetup). There is no codegen.
- Runner: `$TMPDIR/implementer-SCH-045/mutate.py`. It applies one break from its table to `src/components/create-room-form.tsx`, runs the unit file or the spec file alone with JSON reporters, then resets with `git checkout -- <file>` and `git diff --exit-code`.

Tree record (`tree-record.sh` on the task checkout):
- Before the scratch: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- After the scratch was removed: identical.

Every unit break and every e2e break was rerun at this tip. The break ids are the ones defined in implementer-4's Breaks table; the runner and the component are unchanged.

### Unit items, `src/components/create-room-form.test.tsx`

| item | break | failing line |
|---|---|---|
| :504 test (card-button draft at once, no slot) | M26 (card takes a slot) | :517 |
| :504 test, rejected alternative "through the queue" | M27 | :513 |
| :589 test, claimed "failed ... cards" | M3 | :606 |
| :589 test, claimed "ignored cards" | M2 (base `requested` mark) | :606 |
| :606 | M38 | :606 |
| :747, row "top button once the answers are cleared" | M2 | :747 |
| :752, row "its own button over the typed answers" | M1 | :752 |
| :797 (3 rows) | M3 | :797 each row |
| :800 test / :807 | M25 | :807 |
| :866 test / :869 | M20 | :869 |
| :872 | M4 | :872 |
| :875 | M18 | :875 |
| :876 | M19 | :876 |
| :881 | M21 | :881 |
| :884 test, claimed "more than once" | M51 (once-only mark, the rejected alternative) | :889 |
| :889 | M4 | :889 |
| :891 | M41 | :891 |
| :894 | M16 | :894 |
| :904, rows "typed before" and "edited while" | M8 | :904 both rows |
| :904, row "typed while" | M35 | :904 |
| :907 (3 rows) | M4 | :907 each row |
| :911, row "typed before" | M1 | :911 |
| :911, rows "typed while" and "edited while" (rejected alternative: only the pre-press text is overwritten) | M31 | :911 both rows |
| :912 (3 rows) | M32 | :912 each row |
| :927 (rows blank, typed) | M23 | :927 both rows |
| :928, row "typed answers" | M22 | :928 |
| :929 (both rows) | M24 | :929 both rows |
| :932 test / :934 | M17 | :934 |
| :939 | M14 | :939 |
| :940 | M13 | :940 |
| :943 | M15 | :943 |
| :946 test, claimed "own button ... twice" | M51 | :954 |
| :946 test, claimed "top button ... twice" | M2 and M3 | :954 |
| :952 | M23 | :952 |
| :954 | M3 | :954 |
| :955 | M4 (also M40) | :955 |
| :958 | M18b | :958 |
| :966 (rows success, failure) | M35 | :966 both rows |
| :969 (both rows) | M5 | :969 both rows |
| :970 (both rows) | M6 | :970 both rows |
| :973, row "failure" | M33 | :973 |
| :973, row "success" | M34 | :973 |
| :976 test / :981 | M5 | :981 |
| :982 | M6 | :982 |
| :984 | M34 | :984 |
| :987 test / :994 | M7 | :994 |
| :992 | M52 | :992 |
| :1006, row "blank" | M9 (also M12) | :1006 |
| :1006, row "over PROMPT_MAX_LEN" | M10 | :1006 |
| :1006, row "at PROMPT_MAX_LEN" | M11 | :1006 |
| :1006, row "at PROMPT_MAX_LEN once trimmed" (claimed: trimmed, not raw length) | M12 (rejected alternative: raw length) | :1006 |
| :1009 (enabled rows; this pass's fix) | M36 (request never sent) | :1009 both enabled rows ("expected [] to have a length of 1 but got +0") |
| :1014 (disabled rows) | M35 | :1014 both disabled rows |
| :1016 (disabled rows) | M4 | :1016 both disabled rows |
| added row "a card-button draft is in flight" (top-button table) | M28 | :575 |
| added row "a card-button redraft is in flight" (top-button table) | M28 | :575 |
| added row "a successful card-button redraft" (rate-limit table) | M30 | :861 |
| added row "a successful card-button draft after a rate-limited one", show check | M29 | :859 |
| same row, clear check | M30 | :861 |
| added rows "a card-button draft" and "a card-button redraft" (Create while drafting) | M28 | :1039 both rows |

### E2E items, `e2e/draft-answers-form.spec.ts` (rerun at this tip)

| item | break | failing line |
|---|---|---|
| :53 | M47b | :53 |
| :103 | M3 | :103 |
| :105 | M53 | :105 |
| :108 test, claimed "redrafts a card twice" | M51 | :147 |
| :143 | M21 | :143 |
| :145 | M19 | :145 |
| :147 | M35 | :147 |
| :149 | M5 | :149 |
| :150 | M36 | :150 |
| :151 | M4 | :151 |
| :153 | M41 (also M1, M32) | :153 |
| :170 test, claimed "can be redrafted again" | M51 | :193 |
| :180 | M9 | :180 |
| :182 | M10 | :182 |
| :184 | M35 | :184 |
| :190 | M14 | :190 |
| :193 | M51 | :193 |
| :196 | M39 | :196 |
| :198 | M41 | :198 |
| :199 | M42 | :199 |
| :202 test, claimed "drafts it again after a failure" | M51 | :217 |
| :206 | M20 | :206 |
| :209 | M36 | :209 |
| :210 | M4 | :210 |
| :211 | M5 | :211 |
| :212 | M6 | :212 |
| :215 | M23 | :215 |
| :217 | M51 | :217 |
| :220 | M40 | :220 |
| :222 | M18b | :222 |
| :223 | M43 | :223 |
| :224 | M19 | :224 |
| :227 test (overwrite of typed answers) | M1 | :240 |
| :231 | M37 (also M53) | :231 |
| :233 | M8 | :233 |
| :235 | M36 | :235 |
| :236 | M4 | :236 |
| :240 | M1 | :240 |
| :242 | M32 | :242 |
| :245 test (full form at 375 px) | M47b | :53 (the helper's assertion, called from this test) |
| :256 | M19 and M20 | :256 |
| :257 | M45 | :257 |
| :260 | M46 | :260 |
| :264 test, claimed "card-button redraft clears" | M30 | :284 |
| :281 | M4 | :281 |
| :298 | M3 | :298 |
| :300 | M48 | :300 |

### Assertion deleted this pass

- Unit `expect(drafts).toHaveLength(0)` after pressing a disabled button (the disabled rows of the old :1008).
  - React fires no click on a disabled button, so no break could make this assertion fail on its own.

## Codegen, build, lint

- codegen: not set.
- build (`npm run build`): passes.
- lint (`npm run lint && npm run typecheck`): eslint reports 0 issues, and `next typegen && tsc --noEmit` is clean.
- `git diff --stat origin/main` names only the three files on the branch. The working tree is clean, and no tool made changes.
- Runtime: node v24. The repo declares no `engines`, `.nvmrc` or `.tool-versions`.
- No stage was skipped. Nothing is still running, and port 3100 is free.

## Invariant check

- No answer shown before the reveal: upheld. This pass changes a test only.
- One server-side matching function: upheld. This pass changes a test only.
- Prompts stay hidden until played: upheld. This pass changes a test only.

## Unverified assumptions added

None.

## Out-of-scope findings

None new. The implementer-4 findings still stand:
- The column-order title bug in the old base table.
- The `isDraftTarget` `pending === null` clause cannot be observed through the UI.

## Verdict
verdict: needs_review
tip: 57798eba78e72c0747cd77b6fb4aeec55dba9f32
