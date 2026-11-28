# SCH-045 review 5 (first pass, full review)

- Branch `sch-045-draft-button-per-card`, tip `83bf394be5990cd2b5251220fef82d1a20116601`, base `origin/main` (6eb2456).
- Scratch: `worktrees/review-sch-045-draft-button-per-card`.
- Diff: `src/components/create-room-form.tsx` (+104/-), `src/components/create-room-form.test.tsx`, `e2e/draft-answers-form.spec.ts`.

## Blocking findings

1. `src/components/create-room-form.test.tsx:1002` (assertion at :1008) - test - the table's title claims "a disabled click sends nothing", but for the two disabled rows ("blank", "over PROMPT_MAX_LEN") `expect(drafts).toHaveLength(enabled ? 1 : 0)` cannot fail on its own. React fires no `onClick` on a disabled `<button>`, so any break that lets the click through has already failed `:1006` (`cardButton(1).disabled`). The implementer's record covers `:1008` for the enabled rows only (M36), and their report deletes the same kind of assertion elsewhere for this exact reason ("a disabled button fires no click"). Why it matters: a claimed case with no failing break is a test that cannot fail (Bar), and the edited title keeps the claim. Direction: drop the claim and keep the press only where it can fail. Retitle to `"with %s prompt text: enabled is %s"`, and replace lines 1007-1009 with:
   ```ts
   if (enabled) {
     await pressCard(1);
     expect(drafts).toHaveLength(1);
     return;
   }
   ```
   The rest stays as it is: re-type `"Name a city"`, expect enabled, press, and expect `drafts[0].req` to be `{ prompt: "Name a city", regenerate: false }`.
   - Breaks: in the enabled rows, the length check fails when `draftCard` never sends the request (M36, `create-room-form.tsx:261`), going from 0 before the press to 0 instead of 1 after it. The bounds at `create-room-form.tsx:65` (M9-M12) still fail at `:1006`.
   - Precondition: `drafts` is empty after a fresh render, which is why the enabled rows expect 0 before the press and 1 after it.

## Acceptance criteria

1. (respec 1) Flag by state, same button, no Regenerate; typed answers do not disable: PASS. The code is `draftCard:261` `regenerate: card.draft === "drafted"`. Tests: unit :866-882 (M4 fails :872/:880) and :904 (M8). E2E :143, :210, :233.
2. (respec 1) A card-button success overwrites typed text, before or during flight: PASS. `applyDraft:73` ignores a non-blank box only for `pending === "queue"`. Unit :897-915, three rows (M1, M31, M32). E2E :227-242.
3. (respec 1) A late top-button result is ignored, then either button drafts the card: PASS. Code: `applyDraft:73`, and `isDraftTarget` no longer has a mark. Unit :726-753 (M1, M2).
4. (respec 1) A failed first draft leaves the box exactly as it was, with the could-not-draft status. A failed redraft keeps the card drafted with an unchanged-answers status. A successful redraft replaces the answers: PASS. Code: `applyDraft:71`, `draftStatus:80`. Unit :917-944, :884-895. E2E :170-200.
5. The card button is disabled during its own flight and for bad bounds, and not by another card: PASS. Code: `canDraftCard:65`. Unit :961-985, :997-1015. E2E :180-184, :211-212.
6. The top button is disabled during any flight, card button included: PASS. `drafting:185` reads `pending !== null`. Unit table :543-558 (M28).
7. (respec 1) Repeats are never blocked by a mark: PASS. Unit :946-959 (twice per button), :884 (two redrafts). E2E :108 (two redrafts) and :170.
8. (respec 1) Top-button targets: PASS. Code: `isDraftTarget:58`. Unit :580, :606. E2E :231 (typed card not a target, M37).
9. A card button takes no queue slot: PASS. `draftCard` never touches `activeDrafts` or the queue. Unit :504-519 (M26, M27).
10. Removed in flight; rate limit from either button: PASS. Code: `settleDraft:225`. Unit :800-808 (M25) and the rate-limit table :819-862. E2E :264.
11. Create is blocked during a card-button flight: PASS. Unit :1019-1050, rows "a card-button draft" and "a card-button redraft".
12. (respec 1) E2E coverage at 375 px: PASS on reading.
   - Card draft with `regenerate: false`: :202.
   - Two redrafts: :108.
   - Failed card redrafted: :202.
   - Typed answers overwritten: :227.
   - `MAX_PROMPTS` form with an open `ANSWER_MAX_LEN` token, no horizontal scroll: :245.
   - The implementer ran the spec file alone (10 passed) and mutation-checked each item. I did not run e2e (not permitted to review).
13. (respec 1) Pre-existing tests keep their assertions: PASS.
   - Every edited pre-existing test falls under the ticket's rule for tests of changed behavior (Regenerate, never-retarget, once-only), as the implementer's report lists.
   - E2E "the rate limit message goes away on the next Draft answers tap" is outside the example list, but its edited assertion was a failed-card-never-retargeted check, which the rule covers.
   - Still unchanged: one card open at a time, Edit, collapsed reopen, the submit payload, "never retargets a cleared card", and `e2e/draft-answers.spec.ts`.
14. No INVARIANTS.md regressions: PASS (below).

## Invariants touched

- No answer shown before the reveal (`src/components/**`): holds. This is the host's create form, and no player answers are rendered.
- One server-side matching function: holds. The client only tests blankness (`trim() !== ""`), as before. No sameness comparison is added.
- Prompts stay hidden until played: holds. One prompt goes to `/api/drafts`, as Regenerate sent it. No player payload changes.
- Room password gates the room: not touched (no route or `src/lib` change).
- spec-checklist:
  - Key surfaces: `draftAnswers` and `regenerate` are unchanged.
  - Out of scope (server, limits, retry cap): untouched.
  - No invented constants.
  - Names: `pending: "queue" | "card"` and `redraftFailed` state intent, and no dead enum values (`"drafting"` was removed).
  - The game-rules items hold.

## Contract notes

- The M3 design rows (Create form table rows 337-341, 344, 348, 350, and the Decisions bullet at 388) contradict the new behavior. The ticket supersedes them and lists their rewrite under On merge, so this is not a finding.
- Wording changes:
  - The failed-redraft status changes from "Could not regenerate. The answers are unchanged." to "Could not redraft. The answers are unchanged.". The ticket says "the existing answers-unchanged status". The fact the sentence states is kept, and the old word names a removed button, so I accept it.
  - The button label is "Draft/Redraft prompt N answers". It does not contain "Draft answers" as a substring, does not start with "Edit", and is distinct from the answers label locator `/accepted answers/`. It meets the naming rule.
- Doc claims checked against the code:
  - `PromptDraft.pending` (:31): true. `applyDraft:73` only ignores for `"queue"`.
  - `canDraftCard` (:62): true. The schema's `trimmedText(PROMPT_MAX_LEN)` is `trim().min(1).max(200)`, and the code mirrors trim, non-empty, and `<=`.
  - e2e :102 comment: true. A removed card is gone from state, and cards 2-6 are drafted.
- Removal criteria: Regenerate is absent per the unit test at :881 (`/regenerate/i` count 0, M21) and e2e :143. `requested`, `regenerated`, and `regenerateStatus` are gone, as the typecheck confirms.

## Linter

`npm run lint && npm run typecheck` (in the scratch after `npm ci`): eslint reports 0 issues, and `next typegen && tsc --noEmit` is clean. I also ran the unit file `src/components/create-room-form.test.tsx`: 72 passed.

## Review bot

REPO.md has no `reviewBot` block, so this section was skipped.

## Conventions

- Test layout follows the exemplar `round-view.test.tsx`: the action helper `pressCard` replaces the old `click`, and the `it.each` tables match the file's style (e.g. :819 rate-limit table, :532 disabled table).
- No copied blocks qualify as a table candidate. The bound, rate-limit, and in-flight cases are tables already.
- Siblings: the component keeps its own patterns. `settleDraft` factors the shared removed-check, `noteRateLimit`, and `applyDraft` sequence that `finishDraft` and the old `regenerate` each carried.
- The button reuses `secondaryButtonClass` in the existing `flex flex-wrap` row.
- No user text is rendered in new elements, so the LESSONS wrap rule needs nothing new. The row wraps at 375 px (inspection below).
- No input at a trust boundary is added.

## Correctness

- In `applyDraft`, `settled` clears `pending` and `redraftFailed` on every settle. A failure on a drafted card keeps it drafted and sets `redraftFailed`; a failure on an idle or failed card sets it `failed`, and the answers are untouched in both cases. A success replaces the answers, except for a queued result over non-blank answers.
- The order of checks in `draftStatus` is safe: `redraftFailed` is only ever set on a drafted card, so it never competes with `failed`.
- In `draftCard`, the guard `canDraftCard(card)` plus the JSX `disabled` prevent a double request; a re-render happens between discrete clicks.
- The flag is read from the press-time `card.draft`.
- A result for a removed card is dropped before `noteRateLimit`.
- No slot leak: the card path never increments `activeDrafts`.
- No timers or subscriptions are added. No swallowed errors: a failure maps to status, as before.
- Review checklist:
  - Every diff: the diff uses no Next.js API, and `"use client"` `create-room-form.tsx` imports only `@/lib/client/api`, `session`, `@/lib/game/*` shared modules, and types. None is server-only.
  - App UI and Shared code: no new game state beyond the host-side `PromptDraft` fields, owned by the client form. No answer comparison. No `next.config.ts` change.

## UI inspection

- Setup:
  - Served the task checkout `worktrees/sch-045-draft-button-per-card` with `npm run dev -- --port 3217` (serve.sh). Stopped afterwards; the port is free.
  - Ran `$TMPDIR/review-SCH-045/inspect.cjs` with the task checkout's Playwright.
  - `/api/drafts` was stubbed with `page.route` to replies holding an 80-character unbroken `u` token.
- Loaded at 375 and 1280 px:
  - initial 7-prompt form;
  - card 1 button in flight;
  - card 1 failed with typed answers;
  - mixed form (odd cards typed, Draft label; even cards drafted, Redraft label) with card 2 open holding the token;
  - card 2 failed redraft.
- Findings in every state at both widths:
  - Overflow on clipped elements or past the viewport: none. `scrollWidth` equals `clientWidth` (375/375, 1280/1280).
  - Overlapping siblings: none.
  - Text broken mid-word: none.
- Distinguished states:
  - Enabled vs in-flight card button: opacity 1 vs 0.4. They differ.
  - Draft vs Redraft: different labels ("Draft prompt 1 answers" / "Redraft prompt 2 answers"), the same style. The ticket distinguishes these by wording only.
- Screenshots read: `w375-mixed-open2.png` and `w375-redraft-failed.png`. The rows "2 entries / Edit / Redraft prompt N answers" fit on one line at 375 px, and the token wraps inside the textarea. The orange "Cache disabled" badge is the Next dev overlay, not app UI.

## Non-blocking notes

- `e2e/draft-answers-form.spec.ts:105`: `expect.poll(() => held.length).toBe(MAX_PROMPTS + 1)` does not check which prompt was requested. It also has no settle wait like the one at :69, so in principle the poll could sample +1 between two concurrent over-target requests. Consider adding `expect(held[MAX_PROMPTS].prompt).toBe(`${promptText(1)} edited`)` after a short settle, matching :69-72. M53 failed it in the implementer's run.
- Commit message, "Its result replaces whatever the answers box holds.": strictly, only a successful result does. Consider "A successful result replaces whatever the answers box holds."
- `isDraftTarget`'s `p.pending === null` clause cannot be observed while the top button is disabled during any flight. The ticket's target definition requires it, and the implementer notes it.

## Coverage

- Reviewed in full: `src/components/create-room-form.tsx`, the diff of `src/components/create-room-form.test.tsx` and its helpers (:398-465), and `e2e/draft-answers-form.spec.ts`.
- Profile read: REPO.md, LESSONS.md, CONTEXT.md, INVARIANTS.md, spec-checklist.md, PROJECT.md, design/M3.md Create form section, AGENTS.md.
- The implementer's Mutation checks table was compared against `mutation-items.sh` output. Every printed item has a row whose failing line is its own, except the disabled rows of :1008 (finding 1). For the test item :245, the failure lands in its helper assertion at :53, which the test itself calls (:261); I accept that.
- Not reviewed by running: e2e and acceptance specs (not permitted), judged by reading and the implementer's run record.
- REPO.md Review checklist sections exist and were applied.

## Required fixes

- [ ] src/components/create-room-form.test.tsx:1002 - Retitle the table to `"with %s prompt text: enabled is %s"` and replace lines 1007-1009 (`await pressCard(1); expect(drafts).toHaveLength(enabled ? 1 : 0); if (enabled) return;`) with `if (enabled) { await pressCard(1); expect(drafts).toHaveLength(1); return; }`. The disabled rows' "a disabled click sends nothing" claim cannot fail, because React fires no click on a disabled button. The enabled rows' length check then fails when `draftCard` (create-room-form.tsx:261) never sends the request: 0 before the press, 1 expected after.

## Verdict
verdict: REQUEST_CHANGES
tip: 83bf394be5990cd2b5251220fef82d1a20116601
text-only: no
