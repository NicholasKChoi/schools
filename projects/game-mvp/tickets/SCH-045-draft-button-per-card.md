# SCH-045: Add a per-card draft button to the create form and drop the once-only Regenerate

- **Type**: Chore
- **Component**: web-app
- **Milestone**: none
- **Priority**: medium
- **Risk**: high
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 90 (create-room-form.tsx: PromptDraft state, applyDraft, draft start/finish paths, per-card button; drops canRegenerate, the `requested` and `regenerated` marks)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md item, owner via session, 2026-11-28 (create form: per-card draft button)

## Context

The create form drafts answers only from the top Draft answers button, once per card, and offers a separate once-only Regenerate on an open drafted card. The owner wants every card to carry one draft button (first draft or redraft) with unlimited retries, bounded only by the server's hourly rate limit. Unlimited retries is a current implementation fact, not an invariant, and is not written to INVARIANTS.md.

## Scope

`src/components/create-room-form.tsx` (`CreateRoomForm`, `PromptDraft`, `newCard`, `isDraftTarget`, `canRegenerate`, `applyDraft`, `draftStatus`, `draftAll`, `startQueuedDrafts`, `finishDraft`, `regenerate`):

- Each prompt card gets ONE draft button, visible whether or not the card is drafted and whether or not it is open. It sends `regenerate: false` when the card is not drafted and `regenerate: true` when it is drafted, with the card's current prompt text. It replaces the Regenerate button, which is removed. The button's accessible name identifies the card (as the Edit button's does) so tests and users can tell cards apart.
- A card button runs at once, outside the `DRAFT_CONCURRENCY` queue and without taking a queue slot, as Regenerate does today. It is disabled while that card has a request in flight (queued or running), and when the card's trimmed prompt text is blank or longer than `PROMPT_MAX_LEN` (the existing bound check, kept so no request the server rejects is sent). It is not disabled by another card's request, by submitting, or by the card's prior failures.
- The top Draft answers button stays. It is disabled while submitting or while any draft request (top button or card button) is in flight, or when no card is a target. A target is a card with non-blank text, blank answers, not drafted, and no request in flight. It drafts every target through the `DRAFT_CONCURRENCY` queue with `regenerate: false`.
- Remove the never-retarget `requested` mark and the once-only `regenerated` mark. A card whose draft failed, and a card whose late result was ignored (the host typed answers first), can be drafted again by either button, any number of times.
- Keep the result rules: a successful result on a drafted card replaces its answers; a failed redraft of a drafted card leaves the answers unchanged and the card drafted, with a status that says the answers are unchanged; a failed first draft shows the existing could-not-draft status; a result for a removed card is dropped without touching state; a rate-limited failure shows the form's rate-limit message and any later success clears it; a first-draft result arriving after the host typed answers is ignored and the card goes back to not drafted. `draftStatus` and the per-card status type are reworked as needed to carry these without a separate `regenerateStatus` field if that is simpler.
- Keep: at most one drafted card open at a time, the Edit button, the submit guard that blocks Create room while any draft is in flight, and the collapsed-card reopen on a validation error.
- Tests: `src/components/create-room-form.test.tsx` and `e2e/draft-answers-form.spec.ts` (and `e2e/draft-answers.spec.ts` only if a step depends on the changed form; it currently tests the API only, so likely untouched). Every test that clicks "Regenerate", asserts a card is never retargeted, asserts one Regenerate per card, or asserts a failed card is not drafted again is rewritten to the new rule (examples: the Regenerate describe block, the "MAX_PROMPTS calls on the first tap, none on a later one" test, the in-flight disabled-state tables, the "Regenerate at once while the queue is full" test, and the e2e tests "regenerates once", "a failed Regenerate ... cannot be clicked again", and the rate-limit message test). Other tests keep their assertions.
- Docs: README.md "Answer drafting" describes only the server (a regenerate request skips the cache) and stays true; grep README.md, AGENTS.md, and comments in `create-room-form.tsx` for the once-only Regenerate and the `requested` mark and fix any hit. The M3 design rows for the form are factory state, not repo docs, and are not edited here.

**Out of scope:** server, `/api/drafts`, `draftAnswers` client wrapper, `DRAFT_CONCURRENCY` and other limits, INVARIANTS.md, a client-side retry cap, changing the rate limit.

## Diagrams

Per-card draft state, the core path this changes:

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> drafting: card or top button (regenerate false)
    failed --> drafting: card or top button (regenerate false)
    drafting --> drafted: ok, answers blank
    drafting --> idle: ok, host typed answers (result ignored)
    drafting --> failed: error
    drafted --> redrafting: card button (regenerate true)
    redrafting --> drafted: ok (answers replaced) or error (answers unchanged, status shown)
    drafting --> [*]: card removed (result dropped)
    redrafting --> [*]: card removed (result dropped)
```

`drafting` and `redrafting` both count as in flight; the top button's disabled state and the submit guard read both.

## Acceptance criteria

- [ ] A not-drafted card's button sends `regenerate: false` with the card's current text; a drafted card's button sends `regenerate: true`; the same button serves both and no Regenerate button exists. Tests in `create-room-form.test.tsx` cover both and fail if the flag is inverted.
- [ ] A card's button is disabled while that card's request is in flight and enabled again after success or failure, and is disabled for blank text and for text over `PROMPT_MAX_LEN`; another card's in-flight request does not disable it. A test fails if the button stays enabled during flight or is disabled by another card's flight.
- [ ] The top Draft answers button is disabled while any draft is in flight, including one started from a card button, and is enabled again afterwards when a target remains.
- [ ] A card whose draft failed can be drafted again by its own button and by the top button, and a card whose late result was ignored can be drafted again; a drafted card can be redrafted more than once. Tests do each repeat at least twice and fail if a mark blocks the second attempt.
- [ ] The top button still drafts every card with non-blank text and blank answers that is not drafted and not in flight, in prompt order, at most `DRAFT_CONCURRENCY` at a time, and skips cards that are drafted, in flight, blank-text, or have typed answers.
- [ ] A card button's request does not occupy a queue slot: with the queue full, a card button request starts at once and the queued targets still start as slots free.
- [ ] A failed redraft leaves the drafted card's answers unchanged and the card drafted, with a status saying so; a successful redraft replaces the answers; a result for a card removed in flight changes nothing; a rate-limited failure shows the rate-limit message and a later success clears it.
- [ ] A first-draft result that arrives after the host typed answers is ignored (typed answers kept, no summary shown) and the card is draftable again.
- [ ] Create room stays blocked while any draft, from either button, is in flight.
- [ ] `e2e/draft-answers-form.spec.ts` covers, in a browser, a card button drafting a not-drafted card with `regenerate: false`, redrafting it with `regenerate: true`, and a failed card drafted again by its button; run per the implementer's single-file acceptance procedure.
- [ ] Pre-existing tests of behavior this ticket does not change (open one card at a time, Edit, collapsed-card reopen on a validation error, submit payload) keep their assertions.
- [ ] No INVARIANTS.md regressions

## Open questions

- owner: what does the card button do on a not-drafted card whose answers box already has text? The disable list does not cover it, but a first-draft result is ignored when the box is non-blank. Options: disable the button, overwrite the text, or send the request and ignore the result as today. The criteria are silent on this case until the owner picks one.
