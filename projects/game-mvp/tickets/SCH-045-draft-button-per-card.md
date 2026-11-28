# SCH-045: Add a per-card draft button to the create form and drop the once-only Regenerate

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M3
- **Priority**: medium
- **Risk**: high
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 110 (create-room-form.tsx only: `PromptDraft` state, `applyDraft` split by request source, the draft start and finish paths, the per-card button; drops `canRegenerate`, `regenerate`, and the `requested` and `regenerated` marks)
- **Depends on**: none
- **On merge**: design/M3.md Create form (host) table: rewrite the rows that state the `requested` mark, never-retarget, a failed card not retargeted, Regenerate, and "at most 7 drafts plus one Regenerate each" to the per-card draft button rules, and the Decisions bullet "Regenerate ... Once per card is a client rule only"; MILESTONES.md M3 Safety and contracts: replace "(a host may regenerate a prompt once)" with the per-card button rule (unlimited, bounded by the server's hourly rate limit)
- **Source**: BACKLOG.md item, owner via session, 2026-11-28 (create form: per-card draft button); owner answer board Q42 (2026-11-28: the card button overwrites typed answers)

## Context

The create form (M3.4) drafts answers only from the top Draft answers button, once per card, and offers a separate once-only Regenerate on an open drafted card. The owner wants every card to carry one draft button (first draft or redraft) with unlimited retries, bounded only by the server's hourly rate limit, and an explicit press on a card whose answers box already holds typed text overwrites that text with the draft (Q42). This owner decision supersedes the M3 design's once-only Regenerate, `requested` mark, and never-retarget rows (see On merge); unlimited retries is a current implementation fact, not an invariant, and is not written to INVARIANTS.md.

## Scope

`src/components/create-room-form.tsx` (`CreateRoomForm`, `PromptDraft`, `newCard`, `isDraftTarget`, `canRegenerate`, `applyDraft`, `draftStatus`, `draftAll`, `startQueuedDrafts`, `finishDraft`, `regenerate`):

- Each prompt card gets ONE draft button, visible whether or not the card is drafted and whether or not it is open. It sends `regenerate: false` when the card is not drafted and `regenerate: true` when it is drafted, with the card's current prompt text. It replaces the Regenerate button, which is removed. The button's visible label says it drafts that card's answers (the implementer picks the wording, and may word the drafted and not-drafted states differently). Its accessible name identifies the card by prompt number, as the Edit button's does, and must not collide with existing locators: it does not contain the top button's name "Draft answers" as a substring (Playwright's `getByRole` name match is a case-insensitive substring by default, as in `e2e/draft-answers.spec.ts` and `e2e/draft-answers-form.spec.ts`) and does not start with "Edit" (the unit tests query `/^Edit/`).
- A card button runs at once, outside the `DRAFT_CONCURRENCY` queue and without taking a queue slot, as Regenerate does today. It is disabled while that card has a request in flight (queued or running), and when the card's trimmed prompt text is blank or longer than `PROMPT_MAX_LEN` (the bound check `canRegenerate` does today, kept so no request the server rejects is sent). It is not disabled by another card's request, by submitting, by the card's prior failures, or by non-blank typed text in a not-drafted card's answers box (Q42).
- Card-button result rule (Q42): a successful card-button result replaces the card's answers with the draft and the card becomes drafted (collapsed to its summary, unless it is the open card), whatever the answers box holds when the result arrives: blank, text typed before the press, or text the host typed or edited while the request was in flight. This is the explicit-press rule and matches how Regenerate's result replaces the answers today. A failed card-button result never touches the answers: on a not-drafted card it shows the existing could-not-draft status and the card is not drafted; on a drafted card the card stays drafted with the existing answers-unchanged status.
- Top-button result rule (unchanged): a first-draft result from the top Draft answers button (the queue) that arrives after the host typed answers into the box is ignored; the typed answers are kept and the card goes back to not drafted. The rule that decides a result's outcome therefore depends on which button started the request; the per-card state carries that.
- The top Draft answers button stays. It is disabled while submitting or while any draft request (top button or card button) is in flight, or when no card is a target. A target is a card with non-blank text, blank answers, not drafted, and no request in flight (blank answers only: a card with typed answers is never a top-button target; only its own button overwrites it). It drafts every target through the `DRAFT_CONCURRENCY` queue with `regenerate: false`.
- Remove the never-retarget `requested` mark and the once-only `regenerated` mark, with their doc comments. A card whose draft failed, and a card whose top-button result was ignored, can be drafted again by either button, any number of times; a drafted card can be redrafted any number of times.
- Keep the other result rules: a result for a removed card is dropped without touching state; a rate-limited failure from either button shows the form's rate-limit message and any later success clears it. `draftStatus` and the per-card status type are reworked as needed to carry these without a separate `regenerateStatus` field if that is simpler.
- Keep: at most one drafted card open at a time, the Edit button, the submit guard that blocks Create room while any draft is in flight, and the collapsed-card reopen on a validation error.
- The new button and the status lines render no user-entered text. Any element this change adds that does render user-entered text (a prompt, an answer) follows the LESSONS.md wrap rule (`wrap-anywhere`, never `break-all`). The card's button row (summary, Edit, the draft button) wraps rather than overflowing at 375 px.
- Tests, by rule: a test of behavior this ticket changes (clicking Regenerate, a card never retargeted after a failure or an ignored result, one Regenerate per card, Regenerate disabled after use, a once-only cap) is rewritten to the new rule; every other test keeps its assertions. Examples the search found in `src/components/create-room-form.test.tsx`: the "CreateRoomForm Regenerate" describe block, "makes MAX_PROMPTS calls on the first tap, none on a later one, and one Regenerate per drafted card", the in-flight disabled-state tables that start a Regenerate, "runs a Regenerate at once while the queue is full ...", the "never retargets that card" half of "ignores a result that arrives after the host typed answers ...", "...: marks the card failed, keeps its textarea, and never retargets it", and the rate-limit table row "a successful Regenerate". Examples in `e2e/draft-answers-form.spec.ts`: "a drafted form opens one card at a time, regenerates once, and creates a room ...", "a failed Regenerate keeps the answers, shows a status, and cannot be clicked again", "rate limited drafts show one form message that a successful Regenerate clears", and the "never requested again" assertion in the failed-and-removed test. Examples of tests that keep their assertions: "counts the edited text, shows 0 entries once cleared, and never retargets a cleared card" (a cleared drafted card is still drafted, so the top button still skips it), and `e2e/draft-answers.spec.ts` (its form test clicks "Draft answers" by name and passes unchanged under the naming rule above).
- Acceptance specs run through `bash /home/choin/git/code-factory/scripts/run.sh <dir> "<command>"`, so `commands.shellSetup` redirects the read-only npm and Playwright caches in a sandboxed session; `commands.acceptanceSetup` first.
- Docs: README.md "Answer drafting" describes only the server (a regenerate request skips the cache and replaces the entry) and stays true. No other repo doc (README.md, AGENTS.md; there is no `docs/`) mentions Regenerate or the create form's draft rules. The comments in `create-room-form.tsx` that state the once-only rules (the `requested` field's doc comment, `canRegenerate`'s doc comment) go with those symbols. The M3 design rows and MILESTONES.md line are factory state, handled under On merge.

**Out of scope:** server, `/api/drafts`, the `draftAnswers` client wrapper, `DRAFT_CONCURRENCY` and other limits, INVARIANTS.md, a client-side retry cap, changing the rate limit, making a card with typed answers a top-button target.

## Diagrams

Per-card draft state, the core path this changes:

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> queued: top button (blank answers only)
    failed --> queued: top button (blank answers only)
    idle --> cardDraft: card button (regenerate false, any answers)
    failed --> cardDraft: card button (regenerate false, any answers)
    queued --> drafted: ok, answers blank
    queued --> idle: ok, host typed answers (result ignored)
    queued --> failed: error
    cardDraft --> drafted: ok (answers replaced, whatever the box holds)
    cardDraft --> failed: error (answers untouched)
    drafted --> redrafting: card button (regenerate true)
    redrafting --> drafted: ok (answers replaced) or error (answers unchanged, status shown)
    queued --> [*]: card removed (result dropped)
    cardDraft --> [*]: card removed (result dropped)
    redrafting --> [*]: card removed (result dropped)
```

`queued`, `cardDraft`, and `redrafting` all count as in flight; the card's own button, the top button's disabled state, and the submit guard read all three. `cardDraft` and `redrafting` take no queue slot.

## Acceptance criteria

- [ ] (respec 1) A not-drafted card's button sends `regenerate: false` with the card's current text, also when its answers box holds typed text; a drafted card's button sends `regenerate: true`; the same button serves both and no Regenerate button exists. Tests in `create-room-form.test.tsx` cover both states and fail if the flag is inverted or if the button is disabled on a not-drafted card with typed answers.
- [ ] (respec 1) A successful card-button result on a not-drafted card whose answers box holds typed text replaces the typed text with the draft and the card becomes drafted; the same holds when the host types or edits the box while that card-button request is in flight. A test fails if the card-button result is ignored because the box is non-blank, or if only the pre-press text is overwritten.
- [ ] (respec 1) A top-button result that arrives after the host typed answers is still ignored (typed answers kept, no summary shown, card not drafted), and the card can then be drafted again by either button. A test fails if the queued result overwrites the typed answers, or if a mark blocks the later draft.
- [ ] (respec 1) A failed card-button first draft leaves the answers box exactly as it was (blank or typed) with the could-not-draft status; a failed redraft leaves the drafted card's answers unchanged and the card drafted, with the status saying so; a successful redraft replaces the answers.
- [ ] A card's button is disabled while that card's request is in flight and enabled again after success or failure, and is disabled for blank text and for text over `PROMPT_MAX_LEN`; another card's in-flight request does not disable it. A test fails if the button stays enabled during flight or is disabled by another card's flight.
- [ ] The top Draft answers button is disabled while any draft is in flight, including one started from a card button, and is enabled again afterwards when a target remains.
- [ ] (respec 1) A card whose draft failed can be drafted again by its own button and by the top button, and a drafted card can be redrafted more than once. Tests do each repeat at least twice and fail if a mark blocks the second attempt.
- [ ] (respec 1) The top button drafts every card with non-blank text and blank answers that is not drafted and not in flight, in prompt order, at most `DRAFT_CONCURRENCY` at a time, and skips cards that are drafted, in flight, blank-text, or have typed answers. A test fails if a card with typed answers is targeted.
- [ ] A card button's request does not occupy a queue slot: with the queue full, a card button request starts at once and the queued targets still start as slots free.
- [ ] A result for a card removed in flight changes nothing; a rate-limited failure from either button shows the rate-limit message and a later success clears it.
- [ ] Create room stays blocked while any draft, from either button, is in flight.
- [ ] (respec 1) `e2e/draft-answers-form.spec.ts` covers, in a browser at 375 px: a card button drafting a not-drafted card with `regenerate: false`; the same card redrafted twice with `regenerate: true`; a failed card drafted again by its button; a card button on a card with typed answers replacing them with the draft; and a form of `MAX_PROMPTS` cards, drafted and not, each showing its draft button, with an open card holding an `ANSWER_MAX_LEN`-character unbroken answer, with no horizontal scroll. Each new or edited test is run singly per the implementer's acceptance procedure and mutation-checked.
- [ ] (respec 1) Pre-existing tests of behavior this ticket does not change (one card open at a time, Edit, collapsed-card reopen on a validation error, submit payload, a cleared drafted card skipped by the top button, `e2e/draft-answers.spec.ts`) keep their assertions.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-28

- Underspecified: the card button on a not-drafted card with typed answers was an open owner question, and the ticket was typed Chore although it changes what the host sees (new button, unlimited retries, overwrite of typed text).
- Changed: folded Q42 (the card button overwrites typed text, including text edited while its request is in flight; the top button keeps blank-answers targets and its ignore-late-result rule); retyped to Feature in M3 (covers M3.4) with an On merge for the stale M3 design and milestone lines; added accessible-name collision rules, the wrap and 375 px checks, the shellSetup note, and e2e coverage of the overwrite.
- No branch exists yet; no work to keep or discard.

## Rework 1 - 2026-11-28 (review)

Bounced at tip 83bf394be5990cd2b5251220fef82d1a20116601 (review REQUEST_CHANGES, not text-only; no other gate had run).

### Findings

- `src/components/create-room-form.test.tsx:1002` (assertion at :1008): the table's "a disabled click sends nothing" claim cannot fail in the disabled rows, since React fires no click on a disabled button; the enabled-only mutation record leaves it unproven.

### Required fixes

- [x] src/components/create-room-form.test.tsx:1002 - Retitle the table to `"with %s prompt text: enabled is %s"` and replace lines 1007-1009 (`await pressCard(1); expect(drafts).toHaveLength(enabled ? 1 : 0); if (enabled) return;`) with `if (enabled) { await pressCard(1); expect(drafts).toHaveLength(1); return; }`. The disabled rows' "a disabled click sends nothing" claim cannot fail, because React fires no click on a disabled button. The enabled rows' length check then fails when `draftCard` (create-room-form.tsx:261) never sends the request: 0 before the press, 1 expected after.
