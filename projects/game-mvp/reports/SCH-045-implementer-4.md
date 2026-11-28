# SCH-045 implementer report

- Ticket: SCH-045 (Feature, risk high): one draft button per prompt card; the once-only Regenerate is gone
- Branch: `sch-045-draft-button-per-card`, one commit on `origin/main` (6eb2456)
- Tip: `83bf394be5990cd2b5251220fef82d1a20116601`
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-045-draft-button-per-card`
- Own-commit check: skipped. The checkout did not exist before the `checkout.sh task` call (common.md Skips).

## Files touched

- `src/components/create-room-form.tsx`: `PromptDraft` now has `draft: "idle" | "drafted" | "failed"`, `pending: "queue" | "card" | null` and `redraftFailed`, replacing `requested`, `regenerated` and `regenerateStatus`. `isDraftTarget` targets cards that are not drafted and have no request in flight. `canRegenerate` became `canDraftCard` (no request in flight, plus the length bounds). `applyDraft` ignores a non-blank box only for a `queue` result. `settleDraft` is shared by both buttons. `regenerate` became `draftCard`. Every card has a draft button row.
- `src/components/create-room-form.test.tsx`: the Regenerate tests are rewritten to the card-button rules, and new card-button tests are added.
- `e2e/draft-answers-form.spec.ts`: the Regenerate and never-retarget tests are rewritten, and four new browser tests are added (card draft, overwrite of typed answers, retry after failure, a full form at 375 px).

Business logic: about 104 changed lines in `create-room-form.tsx` (diff stat).

## Button wording

- Visible text, which is also the accessible name: `Draft prompt N answers` on a card that is not drafted, `Redraft prompt N answers` on a drafted one.
- It has no `aria-label`.
- It does not contain "Draft answers" as a substring, it does not start with "Edit", and it contains neither "accepted answers" nor "name". So the existing `getByRole`/`getByLabel` locators (`Draft answers`, `/^Edit/`, `/accepted answers/`, `/name/i`) do not collide with it.
- The row (summary, Edit, draft button) keeps `flex flex-wrap`. The button renders no user text.

## Tests run

- `npx vitest run src/components/create-room-form.test.tsx`: 72 passed, 0 failed.
- `npm test` (full unit suite): 44 files, 1567 passed, 63 skipped, 0 failed.
- Acceptance spec `e2e/draft-answers-form.spec.ts`:
  - Setup: `commands.acceptanceSetup` (`npx playwright install chromium`) through run.sh.
  - Command, the file alone: `bash /home/choin/git/code-factory/scripts/run.sh <checkout> "timeout 300 npx playwright test e2e/draft-answers-form.spec.ts --reporter=line"`.
  - Result: 10 passed, 0 failed, at the final spec content.
  - One earlier run also included the unchanged `e2e/draft-answers.spec.ts` (21 passed). That file passes unchanged under the naming rule.

Invariants the tests encode:
- The card button sends `regenerate: false` on a card that is not drafted and `true` on a drafted one, with the card's current text.
- A card-button success replaces the answers whatever the box holds, including edits made while the request is in flight.
- A top-button result that arrives after the host typed answers is ignored. The card goes back to not drafted, and either button can draft it again.
- A failed first draft leaves the box exactly as it was (blank or typed) and shows the could-not-draft status. A failed redraft keeps the card drafted with its answers, shows the redraft status, and the button can be pressed again.
- The card button is disabled only while its own card has a request in flight (card button or queue) and for blank or over-`PROMPT_MAX_LEN` trimmed text. Another card's request, submitting, earlier failures and typed answers do not disable it.
- The top button is disabled while any request is in flight, card button included. It targets only cards that have text, blank answers, are not drafted and have no request in flight.
- Repeat attempts (twice per button after a failure, two redrafts) are never blocked by a mark.
- A card-button request takes no queue slot.
- A result for a card removed in flight changes nothing.
- A rate-limited failure from either button shows the form message, and a later success from either button clears it.
- Create stays blocked during a card-button request.
- At 375 px a full `MAX_PROMPTS` form of drafted and undrafted cards, with an open card holding an `ANSWER_MAX_LEN`-character unbroken answer, has no horizontal scroll.

## Pre-existing tests edited

All of these fall under the ticket's Scope rule: "a test of behavior this ticket changes (clicking Regenerate, a card never retargeted after a failure or an ignored result, one Regenerate per card, Regenerate disabled after use, a once-only cap) is rewritten to the new rule".

- `create-room-form.test.tsx:"runs a Regenerate at once while the queue is full ..."`: renamed to "runs a card-button draft at once ...". Edit plus Regenerate is replaced by a press on card 1's button. The assertions are unchanged.
- `create-room-form.test.tsx:"is disabled while %s, with a target present, and enabled once it settles"`: the row "a Regenerate is in flight" is replaced by the rows "a card-button draft is in flight" and "a card-button redraft is in flight".
- `create-room-form.test.tsx:"makes MAX_PROMPTS calls on the first tap, none on a later one, and one Regenerate per drafted card"`: rewritten as "... and on a later one only the failed and ignored cards with blank answers". A later tap now requests the failed card 2 and the ignored card 3. The drafted-and-cleared card 1 is not requested. The Regenerate loop is dropped.
- `create-room-form.test.tsx:"ignores a result that arrives after the host typed answers, and never retargets that card"`: now an `it.each` "ignores a top-button result ..., then drafts the card by %s". Its rows are the top button once the answers are cleared, and its own button over the typed answers. The ignore assertions are kept.
- `create-room-form.test.tsx:"%s: marks the card failed, keeps its textarea, and never retargets it"`: now "... and retargets it once its answers are blank". The expected requests become `["Name a fruit", "Name a fruit", "Name a city"]`.
- `create-room-form.test.tsx:"clears the rate-limit message on %s"`: the row "a successful Regenerate" is replaced by "a successful card-button redraft" and "a successful card-button draft after a rate-limited one".
- `create-room-form.test.tsx` describe "CreateRoomForm Regenerate": replaced by "CreateRoomForm card draft button". The bound table is kept with the card button and the column order fixed, so its title prints the boolean.
- `create-room-form.test.tsx:"is disabled and sends nothing while %s is in flight"` (Create while drafting): the row "a Regenerate" is replaced by "a card-button draft" and "a card-button redraft".
- `create-room-form.test.tsx`: the helper `click`, used only for Regenerate, is replaced by `pressCard`.
- `e2e/draft-answers-form.spec.ts:"the draft queue keeps DRAFT_CONCURRENCY calls in flight ..."`: the final "never requested again / Draft answers disabled" assertion is replaced. The top button is now enabled, and exactly one more request is made (the failed prompt), so the removed prompt is not requested.
- `e2e/draft-answers-form.spec.ts:"a drafted form opens one card at a time, regenerates once, ..."`: now "... redrafts a card twice, ...". It redrafts twice with `regenerate: true` and checks that no Regenerate button exists.
- `e2e/draft-answers-form.spec.ts:"a failed Regenerate keeps the answers, shows a status, and cannot be clicked again"`: now "a failed redraft keeps the answers, shows a status, and can be redrafted again".
- `e2e/draft-answers-form.spec.ts:"rate limited drafts show one form message that a successful Regenerate clears"`: now "... a successful card-button redraft clears". It also checks `regenerate: true`.
- `e2e/draft-answers-form.spec.ts:"the rate limit message goes away on the next Draft answers tap"`: not in the ticket's example list, but it asserted that a failed card is never retargeted (it expected only prompt 2 on the next tap). That is the "card never retargeted after a failure" class the rule names. The next tap now requests prompts 1 and 2. The rate-limit assertions are unchanged.

Tests that keep their assertions: one card open at a time, Edit, collapsed-card reopen on a validation error, the submit payload, "counts the edited text, shows 0 entries once cleared, and never retargets a cleared card", and `e2e/draft-answers.spec.ts`.

## Doc claims

- `create-room-form.tsx:PromptDraft.pending`: "The button that started the card's in-flight request: a card-button result overwrites typed answers, a queued one does not."
  - True per `applyDraft`: `if (p.pending === "queue" && p.answers.trim() !== "") return { ...settled, draft: "idle" };`. Otherwise a success replaces `answers`.
  - `draftAll` sets `"queue"` and `draftCard` sets `"card"`.
- `create-room-form.tsx:canDraftCard`: "Mirrors the draft request schema's prompt length bounds, so the card button sends no request the server rejects for length."
  - `schemas.ts:DraftAnswersRequestSchema` has `prompt: trimmedText(PROMPT_MAX_LEN)`, and `trimmedText` is `z.string().trim().min(1).max(max)`. `canDraftCard` checks the trimmed text is non-empty and `<= PROMPT_MAX_LEN`.
  - The comment is narrowed to length because the server's letter-or-digit rule is not mirrored.
- `e2e/draft-answers-form.spec.ts` comment: "The failed prompt is the only target left; the removed prompt is never requested again."
  - The next line polls `held.length` to exactly `MAX_PROMPTS + 1` after one click. Cards 2 to 6 hold drafted answers and are not targets.
- Commit message: "Its result replaces whatever the answers box holds."
  - That is a card-button success: `applyDraft` for a `"card"` pending. A failure leaves the answers alone, and the message's next sentence covers the queue case.

No README or AGENTS.md change. README "Answer drafting" describes only the server, which this ticket does not change.

## Pinned outputs

None.

## Mutation checks

Where they ran:
- All breaks ran in the `mutate-SCH-045` scratch (`checkout.sh scratch ... mutate-SCH-045 sch-045-draft-button-per-card sch-045-draft-button-per-card`), never in the task checkout.
- The scratch was recreated whenever the branch tip moved. The final unit run was at tip `83bf394`.
- The final e2e runs used the same spec and component content as `83bf394`, in a scratch at `fa7a69c` whose only later change is the unit-table column order.

Provisioning in the scratch, through run.sh: `npm ci --no-audit --no-fund`, then `npx playwright install chromium` (acceptanceSetup). There is no `codegen`.

Tree record:
- `tree-record.sh` on the task checkout, before each scratch and after each removal, showed an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- The final before and after records are identical. The tree was clean and committed throughout.

Runner: `$TMPDIR/implementer-SCH-045/mutate.py`. It applies one break to `src/components/create-room-form.tsx`, runs the unit file or the spec file through JSON reporters, then runs `git checkout -- <file>` and `git diff --exit-code`.

### Breaks (all in `src/components/create-room-form.tsx`)

| id | location | break |
|---|---|---|
| M1 | `applyDraft:73` | `if (p.pending === "queue" && answers non-blank)` becomes `if (answers non-blank)`. Base behavior and the rejected alternative: a card result is ignored when the box is non-blank. |
| M2 | `isDraftTarget:58`, `draftAll:252` | re-adds the never-retarget `requested` mark (the base behavior) |
| M3 | `isDraftTarget:58` | `draft !== "drafted"` becomes `draft === "idle"` (failed cards are never retargeted) |
| M4 | `draftCard:261` | `regenerate: card.draft === "drafted"` becomes `!== "drafted"` (flag inverted) |
| M5 | `canDraftCard:65` | drop `p.pending === null` |
| M6 | JSX `disabled` :445 | add `\|\| drafting` (any card's flight disables) |
| M7 | JSX `disabled` | add `\|\| submitting` |
| M8 | JSX `disabled` | add `\|\| (!drafted && answers non-blank)` (typed answers disable) |
| M9 | `canDraftCard:65` | drop `text !== ""` |
| M10 | `canDraftCard:65` | drop `<= PROMPT_MAX_LEN` |
| M11 | `canDraftCard:65` | `<=` becomes `<` |
| M12 | `canDraftCard:64` | `p.text.trim()` becomes `p.text` |
| M13 | `applyDraft:71` and `draftStatus:79-80` | a redraft failure marks the card failed and the redraft status shows first |
| M14 | `applyDraft:71` | a redraft failure becomes a plain `draft: "failed"` |
| M15 | `canDraftCard:65` | disabled once `redraftFailed` |
| M16 | `applyDraft:74` | a redraft fills the reversed list (count kept) |
| M17 | `draftStatus:80` | the redraft status shows whenever the card is drafted |
| M18 | `applyDraft:74` | a card success leaves a card that was not drafted undrafted |
| M18b | `applyDraft:74` | a success on a failed card keeps it failed |
| M19 | JSX label :448 | always "Draft" |
| M20 | JSX label :448 | always "Redraft" |
| M21 | JSX :449 | add a Regenerate button on drafted cards |
| M22 | `applyDraft:71` | a card-button failure clears the answers |
| M23 | `applyDraft:71` | a failure sets `idle` (no status) |
| M24 | JSX Edit row :428 | Edit also on failed cards |
| M25 | `settleDraft:225` | drop the removed-card check |
| M26 | `draftCard:260,262` | the card button takes a queue slot (`activeDrafts++`, `finishDraft`) |
| M27 | `draftCard:261-262` | the card button goes through the queue |
| M28 | `drafting:185` | counts only `pending === "queue"` |
| M29 | `draftCard:262` | the card path never calls `noteRateLimit` |
| M30 | `draftCard:262` | the card path notes only failures |
| M31 | `draftCard:262` | a card result is ignored if the box changed during flight (only the pre-press text overwritten) |
| M32 | `applyDraft:74` | non-blank typed answers are kept but the card is marked drafted |
| M33 | `applyDraft:71` | a failure keeps `pending` |
| M34 | `applyDraft:74` | a success keeps `pending` |
| M35 | `canDraftCard:65` | always false |
| M36 | `draftCard:261` | the request never sent (a pending promise) |
| M37 | `isDraftTarget:58` | drop the blank-answers check |
| M38 | `isDraftTarget:58` | drop the not-drafted check |
| M39 | `draftCard:261` | a redraft after a failed redraft sends `regenerate: false` |
| M40 | `draftCard:261` | `regenerate: card.draft !== "idle"` (a failed card sends true) |
| M41 | `applyDraft:74` | a redraft success keeps the old answers |
| M42 | `applyDraft:69` | `redraftFailed` not cleared on settle |
| M43 | JSX :451 | the textarea is always visible |
| M45 | JSX Edit row :428 | Edit on every card |
| M46 | `applyDraft:74` | a success marks the card drafted without filling the answers |
| M47b | JSX row :427 and button class :446 | row `flex-nowrap whitespace-nowrap`, and the card button `min-w-[260px]` |
| M48 | `draftAll:248` | targets reversed |
| M51 | `draftCard:260`, `canDraftCard:65` | a once-per-card mark (the rejected once-only rule) |
| M52 | Create button `disabled` | drop `submitting` |
| M53 | `isDraftTarget:58` | target every card with text and no request in flight (drafted and typed included) |

### Items

Each row gives the item (and row or claimed case), the break, and the failing line (`file:line`, which is the item's own line).

Unit items, `src/components/create-room-form.test.tsx`:

| item | break | failing line |
|---|---|---|
| :504 test (card-button draft at once, no slot) | M26 | :517 (length 7, got 6) |
| :504 test, rejected alternative "through the queue" | M27 | :513 |
| :589 test, claimed "failed ... cards" | M3 | :606 |
| :589 test, claimed "ignored cards" | M2 (base mark) | :606 |
| :606 | M38 | :606 |
| :747, row "the top button once the answers are cleared" | M2 | :747 |
| :752, row "its own button over the typed answers" | M1 | :752 |
| :797 (3 rows) | M3 | :797 each row |
| :800 test / :807 | M25 | :807 |
| :866 test / :869 | M20 | :869 |
| :872 | M4 | :872 |
| :875 | M18 | :875 |
| :876 | M19 | :876 |
| :881 | M21 | :881 |
| :884 test, claimed "more than once" | M51 | :889 (second press sends nothing) |
| :889 | M4 | :889 |
| :891 | M41 (also M1) | :891 |
| :894 | M16 | :894 |
| :904, row "typed before" (and row "edited") | M8 | :904 |
| :907 (3 rows) | M4 | :907 each row |
| :911, row "typed before" | M1 | :911 |
| :911, rows "typed while", "edited while" (rejected alternative "only pre-press text overwritten") | M31 | :911 both rows |
| :912 (3 rows) | M32 | :912 each row |
| :927 (rows blank, typed) | M23 | :927 both rows |
| :928, row "typed answers" | M22 | :928 |
| :929 (both rows) | M24 | :929 both rows |
| :932 test / :934 | M17 | :934 |
| :939 | M14 | :939 |
| :940 | M13 | :940 |
| :943 | M15 | :943 |
| :946 test, claimed "own button ... twice" | M51 | :954 (i=2) |
| :946 test, claimed "top button ... twice" | M2 / M3 | :954 (i=1) |
| :952 | M23 | :952 |
| :954 | M3 | :954 |
| :955 | M4 (also M40) | :955 |
| :958 | M18b | :958 |
| :966 (rows success, failure) | M35 | :966 both rows |
| :969 (both rows) | M5 | :969 |
| :970 (both rows) | M6 | :970 |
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
| :1008 (enabled rows) | M36 | :1008 both enabled rows |
| :1012 (disabled rows) | M35 | :1012 both disabled rows |
| :1014 (disabled rows) | M4 | :1014 both rows |
| added row "a card-button draft is in flight" (top-button table) | M28 | :575 |
| added row "a card-button redraft is in flight" (top-button table) | M28 | :575 |
| added row "a successful card-button redraft" (rate-limit table) | M30 | :861 |
| added row "a successful card-button draft after a rate-limited one" | M29 | :859 (show) |
| same row, clear check | M30 | :861 (clear) |
| added rows "a card-button draft" and "a card-button redraft" (Create while drafting) | M28 | :1037 both rows |

E2E items, `e2e/draft-answers-form.spec.ts`:

| item | break | failing line |
|---|---|---|
| :53 | M47b | :53 |
| :103 | M3 | :103 |
| :105 | M53 | :105 |
| :108 test, claimed "redrafts a card twice" | M51 | :147 (second iteration) |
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
| :245 test (full form at 375 px) | M47b | :53 (the helper's assertion, called at :261) |
| :256 | M19 and M20 | :256 |
| :257 | M45 | :257 |
| :260 | M46 | :260 |
| :264 test, claimed "card-button redraft clears" | M30 | :284 |
| :281 | M4 | :281 |
| :298 | M3 | :298 |
| :300 | M48 | :300 |

### Assertions deleted because no break could fail them on their own

- unit `expect(drafts).toHaveLength(1)` after pressing a disabled button: a disabled button fires no click, so it fails only when the disabled check before it already has.
- unit removed-card `DRAFT_FAILED_TEXT` and prompt-text checks.
- e2e `clientWidth === 375`: a viewport fact no production break moves.
- e2e `waitForTimeout` plus exact-length and identity checks in test 1, already covered by the exact poll.
- e2e blank `toHaveValue("")` after a failure.
- e2e `toBeEnabled` after the redraft loop, covered by the next iteration's check.
- e2e `toBeVisible` on the card button: `getByRole` already excludes hidden buttons.

## Codegen, build, lint

- codegen: not set.
- build (`npm run build`): passes.
- lint (`npm run lint && npm run typecheck`): eslint reports 0 issues, and `next typegen && tsc --noEmit` is clean.
- `git diff --stat origin/main` names only the three files above. No tool-made changes; the working tree is clean.
- Runtime: node v24.22.2. The repo declares no `engines`, `.nvmrc` or `.tool-versions`.
- `acceptanceSetup` needed network access to `cdn.playwright.dev` and `storage.googleapis.com`, approved per command. The browser was installed under `$TMPDIR/ms-playwright` by `shellSetup`.

No stage was skipped. Every acceptance spec I edited was run.

## Invariant check

- No answer shown before the reveal: upheld. This is the host's create form and shows no player answers.
- One server-side matching function: upheld. No client comparison of answers was added; the form only tests whether the box is blank (`trim() !== ""`), as before.
- Prompts stay hidden until played: upheld. The prompt list stays in the host's form state, and the card button sends one prompt to `/api/drafts` as Regenerate did.
- LESSONS wrap rule: the new button and status lines render no user-entered text, and the row wraps (`flex-wrap`). The 375 px test with an `ANSWER_MAX_LEN` token passes, and M47b shows it fails when the row cannot wrap.

## Unverified assumptions added

None. The tests fake `draftAnswers` (unit, existing mock) and `/api/drafts` (e2e, existing `page.route` hold), both already used by this suite.

## Out-of-scope findings

- Pre-existing at base: `create-room-form.test.tsx`, the old Regenerate bound table's title `"with %s prompt text: enabled is %s ..."` printed the prompt text in place of the boolean because of its column order. It is fixed in the rewritten table only. No other test has this pattern in this file.
- `isDraftTarget`'s `p.pending === null` clause cannot be observed through the UI. The top button is already disabled while any request is in flight, so `draftAll` never runs with a card in flight. It is kept because the ticket defines a target that way; no test claims it.

## Verdict
verdict: needs_review
tip: 83bf394be5990cd2b5251220fef82d1a20116601
