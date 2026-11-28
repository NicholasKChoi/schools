# SCH-043 ticket author report 4 (re-spec 2)

File: `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-043-draft-answers-server.md`

## Summary

SCH-043, "Draft answers server: POST /api/drafts, Claude generator, Redis cache and rate counter" (web-app, M3.4, risk high, Feature). It is about 385 business-logic LOC, up from 370 for the deadline and the counter check. It depends on SCH-040, which is in progress; the ticket reads SCH-040's end state from its ticket. Read at origin/main 8f6681c. This pass folds in all six spec-gate-3 gaps, using the design answers the manager settled, plus the client signature and the three non-blocking edge cases. The changed criteria are tagged `(respec 2)`:

1. **Retry bound.** `maxRetries: 1` stays. Each generator call creates one `DRAFT_TIMEOUT_MS` deadline and passes its `AbortSignal` to the SDK, and a per-attempt `timeout` alone is called out as not enough. A new criterion asks for a test with fake timers or an injected clock showing that a timeout plus a retry rejects within `DRAFT_TIMEOUT_MS`. The test must fail when the bound is per attempt. Two new Unverified assumptions:
   - the SDK's signal also covers the wait before a retry and the retry itself;
   - the Vercel plan honors `maxDuration` 150.
   Confirming the plan cap is added to the owner's M3.5 ops task in Out of scope.
2. **Rate off-by-one.** The criterion now says the `DRAFT_RATE_PER_HOUR`-th call reaches `generate` and the next one is `rate_limited`.
3. **Fail closed.** If `hitRate` returns anything that is not a positive integer, the result is `draft_unavailable`, with no `generate` and no `putDraft` call. The criterion lists the cases (zero, a negative, a fraction, `NaN`, a numeric string, `null`). The check lives in `draftAnswers`, so it covers both stores.
4. **Key layers.** `draftAnswers` builds `draft:v1:<sha256 hex of promptKey>`, and `getDraft`/`putDraft` use it verbatim. A recording-store test checks the key `draftAnswers` passes. A stub-Redis test fails if the store hashes or prefixes the key again. `hitRate` forms `draft-rate:<clientKey>:<hour>` inside the store. The Redis store reads `Date.now()`; the memory store reads its injected `now`.
5. **Store suite.**
   - TTL expiry and hour rollover now run on the memory store only.
   - The Redis run checks `TTL`/`PTTL`: positive and at most the configured value for both the cache key and the counter key, using a fresh client key per test.
   - A separate stub-client criterion checks the key format, the hour following a faked system time, and the timeout mapping.
6. **Wording.**
   - Criterion 89 now says the first `hitRate` is exactly one `eval` carrying both INCR and EXPIRE, plus the Redis positive-TTL row.
   - The "no log line" check is now a route test: a chosen address, a recording store, and spied `console` methods, over a success path and a failure path.

Also folded in:
- **Client wrapper.** The signature is now `draftAnswers(req: DraftAnswersRequest): Promise<ApiResult<DraftAnswersResponse>>`, with no session argument, in both Scope and a criterion.
- **`getDraftDeps` throwing.** It runs inside the route's `try`, so `store_unavailable` maps to 503 through `errorResponse`. A criterion covers it.
- **Empty first `x-forwarded-for` value.** It falls through to `x-real-ip`, then to `"unknown"`.
- **Sanitizing.**
  - A form whose `normalizeAnswer` key is empty counts as an empty form, so such an alias is dropped and an entry with such a name is dropped. This is grounded in SCH-040's `buildAnswerIndex` skipping empty keys, so such a form could never match a player.
  - A cut form is trimmed again.
  - The repeat check runs on the cut forms.

## Searches (spec-gate items 2, 11, 17)

I searched `src/`, `e2e/`, and `README.md` at origin/main for these terms: draft names, `rate_limited`, `draft_unavailable`, `ANTHROPIC`, `maxDuration`, `AbortSignal`, `x-forwarded-for`, `x-real-ip`.
- The only match is `create-room-form.tsx`, whose `PromptDraft` form state is out of scope.
- `errors.test.ts` remains the only test that pins the error code set.
- `store/index.test.ts` `SHARED_KEYS` must gain the memory draft store's `globalThis` key. Scope now says so.
- I found no new rule exceptions.

## Self-check

This is a `high` ticket, so I skipped the spec-gate self-check; spec-gate runs it.

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/schools origin/main <ticket>` exited 0 with no errors or warnings.

## Diagrams

One Mermaid flowchart (read / act / record). It was updated with:
- the `getDraftDeps` 503 edge;
- the empty-`promptKey` 400 edge;
- the verbatim-key nodes;
- the not-a-positive-integer branch;
- the single deadline on `generate`.

## Open questions

None. The ticket decides one rule the design's sanitize row leaves implicit: a form whose `normalizeAnswer` key is empty is dropped like an empty form, and an entry with such a name is dropped. If the designer wants something else, for example promoting the first surviving alias to name, the design table should say so. I did not mark it as a question because the matching index already makes such a form unmatchable.

## Overlap

No new overlap. SCH-041 also edits `src/lib/client/api.ts`, `api.test.ts`, and `SERVER_ONLY_MODULES`, and the ticket scopes around those edits. SCH-044 depends on this ticket's client wrapper signature, which now matches the design exactly.

## Checkouts

None created.
