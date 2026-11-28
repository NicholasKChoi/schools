# SCH-044 ticket re-spec 1

File: `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-044-draft-answers-form.md`

## Summary

SCH-044 "Draft answers from the create form, with collapsed drafted cards and one open at a time" (web-app, M3.4) now has `Risk: high`. It is about 260 business lines, all in `src/components/create-room-form.tsx`, plus a new `e2e/draft-answers.spec.ts`. It depends on SCH-040 and SCH-043. The criteria cover:
- the queue cap and the rule that each finished call starts the next one;
- when the Draft answers button is enabled, and which cards it targets;
- the strict bound of `MAX_PROMPTS` drafts plus one Regenerate per card;
- collapsed and open cards, the entry count, and the Edit button with `aria-expanded`;
- late, removed and queued results;
- failures and the form-level rate-limit message;
- Regenerate once, and Regenerate disabled on invalid prompt text;
- the Create gate, and opening a collapsed card with focus when its answers fail validation;
- the payload shape;
- the 375 px e2e check.

## What changed (each finding)

1. **Risk**: set to `high`, which matches the graph row.
2. **Client signature**: Scope uses the design's `draftAnswers(req: DraftAnswersRequest): Promise<ApiResult<DraftAnswersResponse>>` in `src/lib/client/api.ts`, with no session argument. The call-argument criteria (1 and 9) assert `{ prompt, regenerate }`.
3. **Rate-limited message**:
   - Any `rate_limited` result, from a draft or a Regenerate, shows a single form-level element.
   - Its text differs from the per-card status lines, and it is not the `formError` `role="alert"` element.
   - The test finds it by its text and expects exactly one match.
   - It clears on the next Draft answers tap and on any successful draft or Regenerate.
4. **Regenerate**: disabled while the card's trimmed prompt text is blank or longer than `PROMPT_MAX_LEN` (the bounds of `DraftAnswersRequestSchema`), so the one Regenerate is never spent on an `invalid_request`. It enables again once the text is valid and the card has not regenerated.
   - I added the over-length bound myself. The form has no `maxLength` on the prompt input, so over-length text is possible.
5. **Strict bound**:
   - Every card a tap targets gets a "requested" mark, an internal `PromptDraft` field whose name is left to the implementer.
   - A card whose late result was ignored goes back to `idle` but keeps the mark.
   - The target rule excludes marked cards, so Draft answers never targets the card again, even after the host clears its answers.
   - I updated the Context, the state diagram, and criteria 2, 3 and 7.
   - This narrows the design's target row (`idle` plus blank answers plus non-blank text) to make true the design's own claim of "at most 7 drafts plus one Regenerate each". No contract name changes, because the mark is internal to the form.
6. **e2e imports**:
   - The spec reads `MAX_PROMPTS`, `DRAFT_MAX_ENTRIES`, `MAX_ALIASES_PER_ENTRY` and `ANSWER_MAX_LEN` with a relative import, `../src/lib/game/limits`. It does not use the `@/` alias, and it does not copy the values as literals.
   - At the base, `limits.ts` imports nothing, and no e2e spec imports from `src`.
   - A criterion requires the spec to run under `npm run test:e2e` without an alias error.
   - The worst-case stub is now `DRAFT_MAX_ENTRIES` entries with `MAX_ALIASES_PER_ENTRY` aliases each.
7. **Queue test**: from the spec-gate note, the queue criterion now says "more empty prompts than `DRAFT_CONCURRENCY`", and the test asserts that precondition from the constants.

The lint run also made me add `Room password gates the room` to Invariants, because its `Paths: src/lib/**` matches the `src/lib/client/api.ts` pointer in Scope. It is adjacent only: the form calls an unauthenticated endpoint and reads no room.

I appended `## Re-spec 1 - 2026-11-27`, and every changed criterion and Scope line is tagged `(respec 1)`.

## Lint

The `ticket-lint.py --graph ... --spec /home/choin/git/schools origin/main <ticket>` run:
- first run: one error, the missing `Room password gates the room` invariant;
- after the fix: no output (clean).

I skipped the self-check of spec-gate items, because the ticket is `high` and spec-gate runs it. The searches behind items 2, 11 and 17 still hold from the last pass:
- the test mock, the `/name/i` label assertion, and no other e2e spec that touches the form;
- no README or how-to-play text;
- no rule exceptions.

## Diagrams

A Mermaid state diagram of the per-card draft states. I updated it with the requested mark and the never-retargeted transition after an ignored late result.

## Open questions

none

## Overlap

None new. SCH-043 is being re-specced in parallel. This ticket relies only on the client contract the design fixes, and on `DRAFT_CONCURRENCY` and `DRAFT_MAX_ENTRIES` from SCH-043's limits.
