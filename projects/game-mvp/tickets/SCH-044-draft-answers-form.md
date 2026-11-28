# SCH-044: Draft answers from the create form, with collapsed drafted cards and one open at a time

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M3
- **Priority**: high
- **Risk**: high
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played; Room password gates the room
- **Unverified assumptions**: none
- **LOC estimate**: 260 (`create-room-form.tsx`: draft queue with the concurrency cap 60, per-card state, the requested mark and result rules 65, the form-level rate-limit message 10, collapsed and open card UI 90, Create gating and opening a collapsed card on a validation issue 30; tests and `e2e/draft-answers.spec.ts` excluded). One component; if the form passes ~500 lines the drafting state may move to a hook file in the same ticket.
- **Depends on**: SCH-040, SCH-043
- **On merge**: none
- **Source**: M3 criterion M3.4 (`design/M3.md` Behavior rules "Create form (host)", Criteria map row M3.4); `plans/M3-20261127.md` outline F and Manager notes

## Context

The create form makes the host type every prompt's accepted list. This ticket adds one Draft answers button that drafts every empty prompt through the client `draftAnswers` call (SCH-043) and keeps the result from overloading the host: a drafted list can hold up to 250 entries with 5 aliases each, so a drafted card shows only a summary with its entry count, and at most one drafted card shows its textarea at a time. Rooms hold at most 7 prompts (`MAX_PROMPTS` 7, SCH-040) and Draft answers requests each card at most once, so a form makes at most 7 drafts plus one Regenerate per card, and there is no separate draft cap; the request queue and the rules for results that arrive late are the behavior at stake.

## Scope

Grounded in `origin/main`; SCH-040 and SCH-043 are not integrated, so their end state is used: `formatAnswerLines`, alias-aware `parseAnswerLines`, the new answers label and `toDrafts` (SCH-040); the client wrapper `draftAnswers(req: DraftAnswersRequest): Promise<ApiResult<DraftAnswersResponse>>` in `src/lib/client/api.ts`, no session argument, where `req` is `{ prompt, regenerate }` (`DraftAnswersRequestSchema`) and the errors are `rate_limited` and `draft_unavailable` beside the existing client codes; `DRAFT_CONCURRENCY` and `DRAFT_MAX_ENTRIES` in `src/lib/game/limits.ts` (SCH-043). Names are the design's, exactly.

- `src/components/create-room-form.tsx` (the only production file):
  - `PromptDraft` gains `draft: "idle" | "drafting" | "drafted" | "failed"` and `regenerated: boolean`, plus a mark that the card has been requested by Draft answers (an internal form field; its name is the implementer's). `toDrafts` and `addPrompt` create cards `idle`, not regenerated, and not requested. A form-level `openPromptId` (a card id or none) holds the one open drafted card.
  - (respec 1) One **Draft answers** button above the prompt list. Enabled when not submitting, no draft or Regenerate is in flight, and at least one card is a target: non-blank prompt text, blank answers, `draft` `"idle"`, and never requested. A tap targets those cards, in prompt order, marks each requested, and runs their `draftAnswers({ prompt, regenerate: false })` calls through a queue (design Behavior rules rows "Draft answers tap" and "Draft answers queue") with at most `DRAFT_CONCURRENCY` calls in flight. (respec 2) A call that succeeds, fails, or whose card was removed while it was in flight frees its slot and starts the next queued target, so the queue never stalls on a failure or a removed card. Regenerate is outside the queue: it runs at once, takes no slot, and neither delays nor displaces a queued target, and it does not count toward the `DRAFT_CONCURRENCY` cap. Targeted cards show a "Drafting…" status line while queued or in flight, and their prompt text input stays editable.
  - (respec 1) Result rules, per card: a success that arrives while the card's answers are still blank fills the textarea value with `formatAnswerLines` of the result and sets `drafted` (the card is collapsed, not open), even when its prompt text changed meanwhile; a success that arrives after the host typed answers is ignored and the card returns to `idle` but keeps its requested mark, so it is never a Draft answers target again, also after the host clears its answers; a result for a removed card is ignored, and a queued card that is removed before its turn is not requested; a failure sets `failed`, shows a status line, and keeps the textarea visible for the host to type. A `failed` card is never a Draft answers target again.
  - (respec 1) Form-level rate-limit message: any `rate_limited` result (a draft or a Regenerate) shows one form-level message, rendered as a single element however many cards were rate limited. Its text differs from the per-card status lines and it is not the Create-failure `role="alert"` element (`formError`), so a test finds it by its text and gets exactly one match. It clears on the next Draft answers tap and on any successful draft or Regenerate.
  - A `drafted` card stays `drafted` for good, also when the host clears its answers (the summary then shows 0 entries): it is never a Draft answers target again, and Regenerate is its only way to draft again.
  - Drafted card, not open: the answers textarea is not rendered; a summary line shows the entry count (computed from the card's current answers text with `parseAnswerLines`, so it follows edits and clearing) and an **Edit** button with `aria-expanded`. A drafted card with an answers error keeps that error visible beside the summary.
  - (respec 1) Drafted card, open: at most one card is open. Opening a card closes the previously open one and focuses its textarea, which shows the list as `formatAnswerLines` text; the same button collapses the open card. **Regenerate** is shown on an open drafted card: it calls `draftAnswers({ prompt, regenerate: true })` with the card's current prompt text, replaces the answers on success, and on failure leaves them unchanged and shows a status. A card can Regenerate once: the control is disabled from the click on, so a failed Regenerate does not grant a second one. Regenerate is also disabled while the card's trimmed prompt text is blank or longer than `PROMPT_MAX_LEN` (the request schema's bounds), so the one Regenerate is never spent on an `invalid_request`; it enables again when the text is valid and the card has not regenerated. While it runs the card shows the drafting status and counts as in flight. Removing the open card clears `openPromptId`.
  - A card never drafted (typed by the host, or given in `initialPrompts`) keeps its textarea always visible, as today.
  - Create is disabled while any draft or Regenerate is in flight, and a submit event during that time sends nothing.
  - A validation issue on a collapsed drafted card's answers (the submit path in `handleSubmit`, `collectErrors`, `fieldOrder`) opens that card, closing any other, and moves focus to its textarea once it is rendered (the textarea does not exist when `getElementById(first).focus()` runs today, so focus waits for the render as `focusAfterRender` does), where the error shows as for any field.
  - The Draft answers button and the Regenerate and Edit controls follow `secondaryButtonClass` styling and fit a 375 px viewport.
- (respec 1) `e2e/draft-answers.spec.ts` (new), shaped like `e2e/room-page.spec.ts` (375 px viewport from `playwright.config.ts`, an `expectNoHorizontalOverflow` check): it stubs `/api/drafts` with `page.route` (no real Claude call), fills a form with `MAX_PROMPTS` prompts, taps Draft answers, and checks that every drafted card is collapsed, shows its entry count, and the page has no horizontal scroll. The stub returns a list at `DRAFT_MAX_ENTRIES` entries with `MAX_ALIASES_PER_ENTRY` aliases each for at least one prompt so the check bounds a worst-case result. The spec reads `MAX_PROMPTS`, `DRAFT_MAX_ENTRIES`, `MAX_ALIASES_PER_ENTRY` and `ANSWER_MAX_LEN` by a relative import of `src/lib/game/limits.ts` (`../src/lib/game/limits`), not through the `@/` alias, which no existing e2e spec uses; `limits.ts` imports nothing, so Playwright's loader compiles it alone. The limits are not copied as literals, so a later tuning changes no test.
- Existing tests that depend on the change (searched `src/components/create-room-form.test.tsx`, `e2e/`, `src/app/page.tsx`, README, `how-to-play.tsx`): `create-room-form.test.tsx` mocks `@/lib/client/api` with only `createRoom`, so the mock gains `draftAnswers`; a test of the changed behavior gets the new expected value and any other keeps its value and pins the old setting in its setup. Example: "starts with one empty prompt, adds with focus, and keeps at least one" asserts that no label matches `/name/i`, so the new controls' accessible names must not match it, or the test is edited. No README, usage text, or other doc names the create form's controls, and no other e2e spec touches the create form.
- New unit tests in `src/components/create-room-form.test.tsx` (or a sibling file beside it) with `draftAnswers` mocked, reusing its `field`, `button`, `type`, `submit` helpers. The queue test only discriminates when the form holds more targets than `DRAFT_CONCURRENCY`, so it asserts that precondition from the constants.

**Out of scope:** the server endpoint, the client wrapper, and the limits (SCH-043); the list format and the answers label (SCH-040); a per-form draft cap (dropped with `MAX_DRAFTS_PER_ROOM`); retargeting a cleared drafted card, a card whose late result was ignored, or a `failed` card; auto-drafting on typing; the room page, the host controls, and any change under `src/lib/`.

## Diagrams

The per-card draft states are a new state machine in the form (every card a tap targets is marked requested at the tap, and a requested card is never targeted again):

```mermaid
stateDiagram-v2
  [*] --> idle
  idle --> drafting: Draft answers tap targets it (only if never requested; marks it requested)
  drafting --> drafted: result arrives, answers still blank
  drafting --> idle: result arrives after the host typed answers (ignored; stays requested, never retargeted)
  drafting --> failed: draftAnswers fails (frees its queue slot)
  drafted --> drafted: Regenerate (once, prompt text valid) succeeds or fails
  drafted --> drafted: host clears answers (summary shows 0 entries)
  failed --> failed: host types the list; never retargeted
  drafting --> [*]: card removed (result ignored, frees its queue slot)
  drafted --> [*]: card removed
```

## Acceptance criteria

- [ ] (respec 1) With more empty prompts than `DRAFT_CONCURRENCY` and a mocked `draftAnswers`, a tap on Draft answers requests them in prompt order with at most `DRAFT_CONCURRENCY` calls in flight, each called with `{ prompt: <that card's text>, regenerate: false }`; when one resolves the next starts. A test fails if every target is requested at once or the queue stops after the first batch.
- [ ] (respec 2) Slots are freed on every outcome, per the design row "Draft answers queue". With more targets than `DRAFT_CONCURRENCY`: (a) a call that fails starts the next queued target; (b) a card removed while its call is in flight starts the next queued target (and its late result changes no card); (c) a Regenerate on an open drafted card while the queue is full starts at once, without waiting for a slot, and does not delay or displace a queued target: the queued targets are still requested in prompt order as slots free. A test per case fails if the queue stalls after a failure or a removal, or if Regenerate waits for or takes a slot.
- [ ] (respec 1) Draft answers is enabled only when not submitting, no draft or Regenerate is in flight, and some card has non-blank text, blank answers, `idle`, and has never been requested; a test covers each disabling condition, and that a card with typed answers, a blank-text card, a `drafted` card, a `failed` card, and a card whose late result was ignored are not requested.
- [ ] (respec 1) A form of `MAX_PROMPTS` empty prompts makes exactly `MAX_PROMPTS` draft calls on the tap and none on any later tap, whatever the results were (drafted, failed, or ignored after the host typed and then cleared the answers); each drafted card can then make one more call through Regenerate and no further call (a test fails if a later tap, or a second Regenerate on one card, calls `draftAnswers`).
- [ ] A drafted card is collapsed: its answers textarea is absent from the DOM, and a summary shows the entry count of its list and an Edit button with `aria-expanded` false. For a result of several entries with aliases, the count is the number of entries, not lines or forms; the test asserts the count for two different lists, so a hard-coded count fails.
- [ ] Edit opens that card: `aria-expanded` is true, its textarea is rendered holding the list as `Name | alias` lines, and it has focus. Opening a second drafted card closes the first (its textarea is gone, its Edit has `aria-expanded` false), so at most one drafted card shows a textarea at any time. The same button collapses an open card.
- [ ] The summary count follows edits: after the host changes an open card's text and collapses it, the count matches the new text; after the host clears the answers, the summary shows 0 entries, the card is still `drafted`, and a Draft answers tap does not request it. A test fails if a cleared drafted card is retargeted.
- [ ] (respec 1) A result that arrives after the host typed answers into that card is ignored: the typed text is kept, the card has no summary, its textarea stays visible, and after the host clears the answers a Draft answers tap still does not request it (a test fails if the ignored card is retargeted). A result for a removed card is ignored and changes no other card, and a queued card removed before its turn is never requested. A result for a card whose prompt text changed while drafting still fills it when its answers are blank.
- [ ] (respec 1) A failed draft (`draft_unavailable`, `network_error`, and an `invalid_request` for a prompt the server cannot draft) leaves that card `failed`: a status line is shown, the textarea stays visible and editable, and a later Draft answers tap does not request it. A `rate_limited` result also shows the form-level message: with several rate-limited cards, a query by its text finds exactly one element, and it is not the `role="alert"` Create-failure element. The message is gone after the next Draft answers tap and after a successful draft or Regenerate; a test fails if it stays.
- [ ] (respec 1) Regenerate appears on an open drafted card, calls `draftAnswers` with `{ prompt: <the card's current prompt text>, regenerate: true }`, and replaces the answers on success. On failure the answers are unchanged and a status is shown. After one click the control is disabled, also when the call failed (a test fails if a failed Regenerate can be clicked again). While the card's prompt text is blank or over `PROMPT_MAX_LEN`, Regenerate is disabled and a click sends nothing; once the text is valid it is enabled again if the card has not regenerated (a test fails if a blank-text Regenerate calls `draftAnswers` or spends the card's Regenerate).
- [ ] Create is disabled while any draft or Regenerate is in flight, and a submit event in that window sends nothing (`createRoom` not called); it is enabled again once all settle. The prompt text inputs stay editable while drafting.
- [ ] A validation error on the answers of a collapsed drafted card (an entry or alias over its length cap in the card's text) sends nothing, opens that card (closing any other open card), and moves focus to its rendered textarea, which shows the error. A test fails if the error is set but the card stays collapsed or focus is lost. An error on another collapsed card stays visible beside its summary.
- [ ] Removing the open card leaves no card open; removing a collapsed card leaves the open card open.
- [ ] A card the host typed, and a card given in `initialPrompts`, keep an always-visible textarea and show no summary, whether or not other cards were drafted.
- [ ] The payload `createRoom` receives for a form with drafted cards is the same shape as for typed ones: each card's current answers text parsed with `parseAnswerLines`, whether the card is collapsed or open.
- [ ] (respec 1) `e2e/draft-answers.spec.ts` passes at 375 px with `/api/drafts` stubbed by `page.route`: a form of `MAX_PROMPTS` prompts shows every drafted card collapsed with its entry count, the page has no horizontal scroll (`scrollWidth <= clientWidth`) before and after opening one card, and opening a card shows its textarea while the previously open one collapses. A stub list at `DRAFT_MAX_ENTRIES` entries with `MAX_ALIASES_PER_ENTRY` aliases each, for at least one prompt, is part of the spec, so the no-overflow check covers the worst case. The spec takes the limits from `src/lib/game/limits.ts` by a relative import and runs under `npm run test:e2e` without an alias resolution error.
- [ ] Pre-existing tests of the create form keep their assertions except where Scope's rule changes them; the implementer's report lists each edited test.
- [ ] `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-27

- Underspecified: Risk was `standard` though the request queue and the late-result rules meet the concurrency / order-of-operations trigger; the `draftAnswers` call shape, when the rate-limit message clears and how a test finds it, Regenerate on blank prompt text, retargeting a card whose late result was ignored, and how the e2e spec reads the limits were left open.
- Changed: Risk `high`; the design's client signature is used in the call-argument criteria; a requested mark makes the 7-drafts bound strict; the rate-limit message clears on the next tap or a successful draft and is found by its text as one element; Regenerate is disabled on blank or over-length prompt text; the e2e spec imports `limits.ts` relatively, not through `@/`.
- Branch work: none; the branch was not created.

## Re-spec 2 - 2026-11-27

- Underspecified: whether Regenerate counts toward `DRAFT_CONCURRENCY`, and that a failed call or a card removed in flight frees its queue slot; no criterion tested either.
- Changed: Scope states the design's queue rule (slots freed on success, failure, or removal; Regenerate outside the queue) and cites the design rows, which now carry the requested mark; a new criterion with tests for a failed call, a removed in-flight card, and Regenerate during a full queue.
- Branch work: none; the branch was not created.
