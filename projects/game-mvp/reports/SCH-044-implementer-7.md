# SCH-044 implementer report (7)

- Ticket: SCH-044, Draft answers from the create form, with collapsed drafted cards and one open at a time (Feature, risk high)
- Branch: `sch-044-draft-answers-form`, stacked on `sch-043-draft-answers-server` (db9945dd60e9d7a6d6ee7ee15eab5684aff1528c)
- Tip: `8c67c275f93992888853b8ca9957a43b6811929a` (one commit on top of the base)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-044-draft-answers-form`
- Own-commit check: skipped. The task checkout did not exist before the `checkout.sh task` call (`created`).

## Files touched

- `src/components/create-room-form.tsx`: new `PromptDraft` fields (`draft`, `regenerated`, `requested`, `regenerateStatus`), a Draft answers button with a queue capped at `DRAFT_CONCURRENCY`, the per-card result rules, collapsed and open drafted cards (`openPromptId`, Edit with `aria-expanded`, Regenerate once), the form-level rate-limit message, Create gated while drafting, and the submit path opening a collapsed card that has an answers error. The diff is +217/-32 lines; roughly 185 of them are business logic and JSX.
- `src/components/create-room-form.test.tsx`: the api mock gains `draftAnswers`, plus 41 new test cases (rows included) under six new `describe` blocks.
- `e2e/draft-answers.spec.ts`: a new UI test, "a full form of drafted prompts stays collapsed and fits a phone width". This file already existed on the base (SCH-043 created it for the endpoint tests). I moved its file-level `test.skip(ANTHROPIC_API_KEY)` into the `POST /api/drafts` describe so that it skips only those tests, not the stubbed UI test.

## Tests run

- `npx vitest run src/components/create-room-form.test.tsx`: 56 passed, 0 failed.
- `npm test` (full suite): 42 files, 1457 passed, 63 skipped, 0 failed.
- Acceptance spec `e2e/draft-answers.spec.ts`:
  - Setup was `npx playwright install chromium` with `PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-1000/ms-playwright`, because the sandbox makes the default `~/.cache/ms-playwright` read-only.
  - Command: `PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-1000/ms-playwright npx playwright test e2e/draft-answers.spec.ts` (through run.sh).
  - Result: 11 passed (10 existing endpoint tests plus the new UI test), on the final tip.
- Invariants the unit tests encode:
  - **Queue:** at most `DRAFT_CONCURRENCY` calls in flight, in prompt order, each `{prompt, regenerate:false}`; every outcome (success, failure, removed card) frees its slot. Regenerate runs at once outside the queue and does not displace a queued target.
  - **Targets:** a target has non-blank (trimmed) text, blank answers, `idle`, and was never requested. A `MAX_PROMPTS` form makes exactly `MAX_PROMPTS` draft calls and none on a later tap (drafted, failed, and ignored-then-cleared cards included), plus one Regenerate per drafted card.
  - **Collapsed cards:** no textarea, an entry count from the current text (entries, not forms), and Edit with `aria-expanded`. One card is open at a time, focus moves to its textarea, and the same button collapses it. Removing a collapsed card keeps the open one open, and removing the open card leaves none open. Typed and given cards keep their textarea.
  - **Result rules:**
    - A late result after the host typed is ignored and the card is never retargeted.
    - A changed prompt text still fills the card.
    - A removed card's result changes no card, and a queued card removed before its turn is never requested.
    - `draft_unavailable`, `network_error` and `invalid_request` leave the card `failed`, with an editable textarea, and it is not retargeted.
  - **Rate-limit message:** one element, not the `role="alert"`, cleared by the next tap, a successful draft, or a successful Regenerate.
  - **Regenerate:** sends the current text with `regenerate:true` and replaces the answers on success. On failure the answers stay and a status shows. It is disabled from the click on. It is disabled for blank or over-length trimmed text, enabled at exactly `PROMPT_MAX_LEN` (trimmed), and editing the text to something invalid does not spend it.
  - **Create:** disabled while a draft or a Regenerate is in flight, a submit event sends nothing, and prompt text stays editable during that time.
  - **Validation:** an answers error on a collapsed card opens that card, closes the open one, focuses the rendered textarea and shows the error. The error on another collapsed card stays visible.
  - **Payload:** each card sends its current text through `parseAnswerLines`, whether it is collapsed or open.

## Pre-existing tests edited

- `src/components/create-room-form.test.tsx`, module mock: `vi.mock("@/lib/client/api", ...)` gains `draftAnswers: vi.fn()`, and `beforeEach` gives it a deferred implementation. Rule: Scope says "the mock gains `draftAnswers`". No pre-existing assertion changed. "starts with one empty prompt…" still asserts that no label matches `/name/i`; the new accessible names (`Draft answers`, `Edit prompt N answers`, `Regenerate`) do not match it.
- `e2e/draft-answers.spec.ts`, all ten `POST /api/drafts` tests: the `test.skip(Boolean(process.env.ANTHROPIC_API_KEY), …)` moved from file level into that describe, unchanged. Their assertions are unchanged. Reason: the ticket names this file for the new UI spec, and the UI test stubs `/api/drafts`, so it must not stand down when a key is set.

## Doc claims (comments added)

- `create-room-form.tsx:PromptDraft.requested`: "Set when Draft answers targets the card and never cleared, so no card is drafted twice by it." `draftAll` sets `requested: true`, only `newCard` writes `false`, and `isDraftTarget` requires `!p.requested`.
- `create-room-form.tsx:canRegenerate`: "Mirrors the draft request schema's prompt bounds, so the one Regenerate is never spent on a prompt the server rejects." The schema is `DraftAnswersRequestSchema.prompt = z.string().trim().min(1).max(PROMPT_MAX_LEN)` (`schemas.ts:15,103`); `canRegenerate` trims, then requires non-empty and `<= PROMPT_MAX_LEN`. I narrowed this comment after the mutation run; the change is comment-only, and lint was rerun afterwards.
- `create-room-form.test.tsx:drafts`: "Every draftAnswers call in call order, each settled by the test." The `beforeEach` mock pushes each call.
- `create-room-form.test.tsx:draftCards`: "Renders one card per result, taps Draft answers, and settles each draft in prompt order." It settles `drafts[i]` in index order; the queue starts calls in prompt order.
- `e2e/draft-answers.spec.ts:entryCount`: "Prompt 1 drafts the largest list a draft can hold; prompt n > 1 drafts n entries." Prompt 1 gets `DRAFT_MAX_ENTRIES` entries with `MAX_ALIASES_PER_ENTRY` aliases, each form padded to `ANSWER_MAX_LEN`; the others get n entries.
- I added no user-facing doc.

## Pinned outputs

None. The ticket pins no engine-returned value.

## Mutation checks

The checks ran in the `mutate-SCH-044` scratch (`checkout.sh scratch … mutate-SCH-044 sch-044-draft-answers-form sch-044-draft-answers-form sch-043-draft-answers-server`).

- **Provisioning:** `npm ci --cache /tmp/claude-1000/npm-cache`, plus `PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-1000/ms-playwright npx playwright install chromium`. Codegen is not set.
- **Tree records:** `tree-record.sh` printed `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` with an empty status listing both before the final scratch was created and after it was removed. The two match.
- **Why the run was repeated:** I edited tests in the task checkout during a first scratch round. So I committed, removed that scratch, took a new record, made a fresh scratch at the new tip `85138c1`, and reran every break. The results below are from that fresh run.
- **Method:** each break was applied by `/tmp/claude-1000/mut/run.mjs` (unit) or `run-e2e.mjs` (e2e). The tool ran the test file, then `git checkout -- <file>` and `git diff --exit-code`, so breaks never stacked and each file was reset.
- **Line numbers:** test lines are in `create-room-form.test.tsx` at `85138c1`. The final tip differs only by the one-line production comment above, so the lines are unchanged.

Production lines are in `src/components/create-room-form.tsx` unless noted. "Test L" is the assertion line that failed.

| break | file:symbol | alternative or break | test, row or assertion (test L) |
|---|---|---|---|
| m01 | `startQueuedDrafts` loop cap | all targets at once | queue order 471; slot rows precondition 494 |
| m02 | `finishDraft` drops `startQueuedDrafts()` | queue stops after first batch | queue 476; Regenerate-full 508 |
| m03 | `startQueuedDrafts` `shift`→`pop` | reverse order | queue 471; slot rows (a)(b) 499 |
| m04 | `finishDraft` pumps only on success | failure keeps its slot | slot row (a) 498 |
| m05 | `finishDraft` returns early for removed id | removed card keeps its slot | slot row (b) 498 |
| m06 | `regenerate` increments/decrements `activeDrafts` | Regenerate takes a slot (chosen alternative) | Regenerate-full 516 |
| m07 | `regenerate` waits until a slot is free | Regenerate waits for a slot (chosen alternative) | Regenerate-full 512 |
| m83 | `regenerate` shifts the queue | Regenerate displaces a queued target | Regenerate-full 517 |
| m24 | `regenerate` sends `regenerate:false` | — | Regenerate-full 513; MAX_PROMPTS 609; Regenerate success 840; blank-row 881 |
| m82 | `isDraftTarget` drops text check | — | button-until-text 524; only-targets 578 |
| m08 | `isDraftTarget` untrimmed text | raw text, not trimmed (choice) | button-until-text 526; only-targets 578 |
| m09 | Draft button `|| true` | — | button-until-text 528 |
| m10 | `drafting` ignores draft state | — | disabled row "draft" 567; Create row "draft" 904 |
| m11 | `drafting` ignores Regenerate | — | disabled row "Regenerate" 567; Create row "Regenerate" 904 |
| m12 | Draft button drops `submitting` | — | disabled row "submitting" 567 |
| m14 | `applyDraft` success stays `drafting` | — | disabled row "draft" 569; Create row "draft" 914; typed/given precondition 683 (`editButton(3)` lookup throws) |
| m13 | Regenerate success keeps `running` | — | disabled row "Regenerate" 569; Regenerate success 845; Create row "Regenerate" 914 |
| m15 | `handleSubmit` failure keeps `submitting` | — | disabled row "submitting" 569 |
| m16 | `isDraftTarget` drops blank-answers check | — | only-targets 578 |
| m18 | failed draft re-queued | retry failed cards | MAX_PROMPTS 589 |
| m22 | `draftStatus` drops failed line | — | MAX_PROMPTS 590; failure rows 779; rate one-element 795 |
| m23 | `applyDraft` drops typed-answers check | late result overwrites typed text | MAX_PROMPTS 591; late-typed 735 |
| m17 | `isDraftTarget` drops `!p.requested` | — | MAX_PROMPTS 599; late-typed 741 |
| m19 | `failed` cards retargeted | — | MAX_PROMPTS 599; failure rows 786 |
| m20 | cleared `drafted` cards retargeted | — | MAX_PROMPTS 599; counts-edited 662 |
| m21 | `canRegenerate` drops `!p.regenerated` | — | MAX_PROMPTS 608; Regenerate success 846; Regenerate failure 855 |
| m74 | textarea only when open | — | collapsed precondition 618; typed/given (helper lookup) |
| m25 | textarea always rendered | — | collapsed 624; remove-open 673; validation precondition 714 |
| m26 | count = entries + aliases | forms, not entries (choice) | collapsed 625 |
| m27 | count hard-coded 3 | — | collapsed 625 (fruits row) |
| m28 | `aria-expanded={!open}` | — | collapsed 626; open 634 |
| m32 | fill joins with `, ` | not `Name \| alias` | open 635 |
| m29 | open does not focus | — | open 636 |
| m30 | per-card open set | several open at once (choice) | open 639; validation 714 |
| m84 | `aria-expanded={openPromptId !== null}` | — | open 640 |
| m85 | focus only when nothing was open | — | open 641 |
| m31 | same button does not collapse | — | open 644 |
| m33 | count stored from draft result | result count, not current text (choice) | counts-edited 653 |
| m86 | summary hidden at 0 entries | — | counts-edited 658 |
| m34 | cleared drafted card reverts to `idle` | — | counts-edited (Edit lookup at 657 throws: card no longer drafted) |
| m35 | open tracked by index | index, not id (choice) | remove-open 670 |
| m36 | removing open card opens a neighbor | — | remove-open 673 |
| m37 | any card with answers collapses | — | typed/given 686 |
| m87 | typed cards get summary and Edit | — | typed/given 687 |
| m38 | collapsed cards send `[]` | — | payload 699; validation 718 |
| m39 | open card sends `[]` | — | payload 699 |
| m40 | `if (false && collapsed)` (the base behavior) | — | validation 719 |
| m41 | focus before render | — | validation 720 |
| m43 | textarea loses `errorProps` | — | validation 721 |
| m88 | validation reveals via a separate state | does not close the open card | validation 722 |
| m42 | answers error only inside open block | — | validation 723 |
| m89 | late result after typing sets `drafted` | — | late-typed 735 |
| m90 | late result overwrites but stays `idle` | — | late-typed 736 |
| m52 | late result keeps `drafting` | — | late-typed 737 |
| m44 | result dropped if text changed | must match prompt text (choice) | text-changed 751 |
| m45 | results applied by index | index, not id | removed 762 |
| m46 | queue not filtered on remove | — | removed 765 |
| m50 | no Drafting line while queued | — | failure rows 775 |
| m49 / m47 / m48 | `draft_unavailable` / `network_error` / `invalid_request` left `idle` | — | failure rows 779, each its own row |
| m53 | failed card hides textarea | — | failure rows (`type()` lookup at 780 throws) |
| m93 | failed card's answers locked | — | failure rows 781 |
| m54 | any failure sets rate limit | — | failure rows 782 |
| m55 | message rendered per card | per card, not form-level (choice) | rate one-element 793 |
| m56 | message set as `formError` | the Create alert, not separate (choice) | rate one-element 794 |
| m57 | `rate_limited` left `idle` | — | rate one-element 795 |
| m75 | rate limit never shown | — | clear rows precondition 827; rate one-element |
| m58 / m59 / m60 | tap / draft success / Regenerate success do not clear | — | clear rows 829, each its own row |
| m61 | Regenerate sends the drafted-from text | not the current text (choice) | Regenerate success 840 |
| m51 | no Drafting line during Regenerate | — | Regenerate success 841 |
| m62 | success keeps old answers | — | Regenerate success 844 |
| m76 | Regenerate always disabled | — | Regenerate failure 852 |
| m65 | `regenerated` set on success only | — | Regenerate failure 855 |
| m63 | failure clears answers | — | Regenerate failure 858 |
| m64 | failure shows no status | — | Regenerate failure 859 |
| m77 | failure resets `regenerated` | a failed Regenerate grants another (choice) | Regenerate failure 860 |
| m66 / m67 / m68 | blank allowed / over-length allowed / `<` bound | — | prompt-bounds rows blank / over / at-max 873 |
| m69 | length measured untrimmed | untrimmed, not trimmed (choice) | rows "once trimmed" and blank 873 |
| m78 | click guard measures untrimmed | — | row "once trimmed" 875 |
| m70 | invalid text spends Regenerate | — | rows blank and over 879 |
| m79 | Create always disabled | — | Create rows 901 |
| m73 | Create not disabled while drafting | — | Create rows 904 |
| m71 | submit guard drops `drafting` | — | Create rows 908 |
| m72 | prompt input `disabled={drafting}` | — | Create rows 909 |
| m80 | prompt edits dropped while drafting | — | Create rows 911 |
| m81 | Create blocked once any card was requested | — | Create rows 916 |
| m91 | `limits.ts` `DRAFT_CONCURRENCY = 7` | — | constant preconditions 466, 490 |
| m92 | `limits.ts` `DRAFT_CONCURRENCY = 6` | — | constant precondition 503 |

Notes on the table:

- m24 also lists the "at PROMPT_MAX_LEN" row as expected. That row returns before the Regenerate-request check, so the expectation itself was wrong; the row is matched by m68.
- No new assertion is left unmatched. While checking, I deleted assertions that no break could fail on their own: Q1's final full-request list, Q3's final list, D2's card-2 value and its post-collapse `aria` check, D4's value and post-remove `aria` checks, D5's summary-text check, R3's per-card value loop and final count, R4's "Drafting… gone", R5's duplicate `queryByRole("alert")`, and G2's click-after-failure count.

E2E breaks (run with `-g "a full form"`):

| break | alternative or break | assertion line that failed |
|---|---|---|
| e1 | count hard-coded | 134 |
| e2 | `aria-expanded` inverted | 135 |
| e3 | drafted card keeps textarea | 137 |
| e4 | summary row `min-w-[480px]` | 114 (from overflow check 138) |
| e5 | Edit does not open | 141 |
| e6 | open textarea `min-w-[480px]` | 114 (from overflow check 142) |
| e7 | second open ignored | 145 |
| e8 | per-card open set | 146 |
| e9 | `playwright.config.ts` viewport 400 | 113 (`clientWidth` check from 138) |

## Codegen, build, lint

- Codegen: not set.
- `npm run lint && npm run typecheck`: clean, rerun after the final comment change.
- `npm run build`: compiled successfully.
- No stage was skipped. `git status` is clean, and `git diff --stat` against the base shows only the three files above.

## Invariant check

- **No answer shown before the reveal:** upheld. The form is the host's create page and shows no player answers.
- **One server-side matching function:** upheld. The client only counts parsed entries (`parseAnswerLines(...).length`) and never compares answers.
- **Prompts stay hidden until played:** upheld. Prompt text goes only to the server `/api/drafts` from the host's own page, and no player view changes.
- **Room password gates the room:** upheld. No new endpoint and no room read.
- **`"use client"` imports:** the form adds `draftAnswers` from `@/lib/client/api` and the type `DraftAnswersResponse`, so nothing server-only is imported.

## Unverified assumptions added

None. The unit tests fake the in-repo client wrapper `draftAnswers`, and the e2e spec stubs the in-repo `/api/drafts`. Neither is an external behavior.

## Environment notes

- The sandbox makes `~/.npm/_cacache` and `~/.cache/ms-playwright` read-only. Installs used `--cache /tmp/claude-1000/npm-cache` and `PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-1000/ms-playwright` (download host allowed in the sandbox). acceptance-test will need the same browsers path, or a writable default cache.
- No server is left running: port 3100 is free, and Playwright's `webServer` started and stopped its own server.
- The first commit message was passed to `git commit` through a heredoc. That is a shell-shape lapse, with no effect on the result.

## Out-of-scope findings

- The ticket calls `e2e/draft-answers.spec.ts` "(new)", but SCH-043 already created it with the endpoint tests. I added to it rather than replacing it (see Pre-existing tests edited).

## Status

`needs_review`
