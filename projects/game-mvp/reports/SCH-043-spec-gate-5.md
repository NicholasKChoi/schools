# SCH-043 spec-readiness gate (report 5)

Read at origin/main (fetched), plus SCH-040's ticket for its end state, `design/M3.md`, and report 3. ticket-lint exited 0 with no errors or warnings. The `@anthropic-ai/sdk` package is not installed, so the SDK's retry loop and structured-output shape could not be read; the ticket already lists both as Unverified assumptions and tells the implementer to read the installed version.

## Verdict: READY

## Confirmation of report 3's six gaps

1. maxDuration vs retries: closed. Scope and criterion 99 bound the whole call with one `DRAFT_TIMEOUT_MS` `AbortSignal` created at call start. Criterion 99 fails on a per-attempt deadline or a lone SDK `timeout`. The Vercel plan cap is now in Unverified assumptions, and the signal-across-retries behavior is listed as something to record.
2. Rate boundary: closed. Criterion 88 says the `DRAFT_RATE_PER_HOUR`-th call reaches `generate` and the next throws. Scope's `> DRAFT_RATE_PER_HOUR` rule matches the design.
3. Fail-closed counter: closed. Scope's rate check and criterion 89 cover zero, a negative, a fraction, `NaN`, a numeric string and `null`, all giving `draft_unavailable` with no `generate` and no `putDraft`.
4. Key layers: closed. `draftAnswers` builds `draft:v1:<sha256 hex>` and the stores use it verbatim. `hitRate` forms its own key. Criterion 93 observes both with a recording store and a stub Redis client.
5. Shared suite versus Redis clock: closed. Redis reads `Date.now()`, TTL expiry and hour rollover rows are memory-only, and Redis asserts positive TTLs with a fresh client key per test (criterion 95).
6. Atomic counter and raw-address wording: closed. Criterion 96 requires exactly one `eval` carrying `INCR` and `EXPIRE 3600`. Criterion 102 uses a recording store and `console` spies over a success and a failure path.

The report 3 notes are folded in: forms that normalize to empty, the empty first `x-forwarded-for` value, `getDraftDeps()` inside the route's `try`, and the script behavior on real Redis.

## Items checked

- Grounded scope (1): `parseBody`, `jsonResponse`, `errorResponse`, `guarded` (not exported today, so "export it" is right), `getRoomStore` and its `globalThis` flags, the client `request` helper (null session sends no `Authorization`), `ErrorBodySchema` derived from `ERROR_STATUS`, `server-only-boundary.test.ts`'s `SERVER_ONLY_MODULES`, and the README Room store section all exist as the ticket says. `src/app/api/rooms/route.ts` calls `getGameDeps()` inside its `try`, as the ticket claims.
- Existing tests (2): `errors.test.ts` (`designStatus` and its count) is the only test that pins the code set. `api.test.ts` uses `ERROR_STATUS` as a lookup only, and `api.ts` derives its enum from it. `store/index.test.ts` mocks `Redis` with only `eval` and cleans two `globalThis` keys; the ticket adds the new key to that list. Nothing else enumerates routes or limit exports.
- Open questions (3): none. Invariants (4): the four listed are the ones touched or adjacent. Contracts (5): names match `design/M3.md` and SCH-040's end state, and SCH-044's ticket uses the same client wrapper signature and limit names. Size (6): 385 LOC, under 400. Diagram (7): present and matches Scope. Decisions (8): consistent. On merge (9): well-formed. Risk (10): `high` is right (order of operations and cost-bearing concurrency; `criticalPaths` is empty). Docs (11): README is in Scope and CONTEXT.md is under On merge; no other doc names the Redis store, env keys, `maxDuration`, or the error set (README and `playwright.config.ts` are the only hits). Input validation (12): zod for the nested draft output and stored value, and the request has 2 fields. No throwaway work (14): SCH-041, 042 and 044 do not touch the same lines, and SCH-044 builds on this ticket. Rule exceptions (17): none added.
- Unverified assumptions (15): the happy path (structured output parses, model id accepted, signal aborts attempt, wait and retry, `eval` returns a number, Redis script behavior, `x-forwarded-for`, plan `maxDuration`) is listed.
- Untested hotspots (16): each has a failing-test criterion. Cache before counter before generate is criteria 85 to 87. A hit is not counted: 85. Off-by-one and window reset: 88. Counter fails closed: 89. Key layering and corrupt cache overwrite: 93 and 94. Atomic counter expiry: 96, with the real-Redis TTL in 95 where the suite can run. The one deadline over retries: 99. The raw address never stored or logged: 102. `maxDuration` above the deadline: 103. None rests on "review reads the diff".

## Notes (non-blocking)

- Criterion 99 mocks the SDK, so it proves the generator's one signal and its deadline, not the real SDK's retry loop. In the Stainless-style SDKs the retry sleep is usually not abortable, so the real rejection can land a backoff (about a second) after the signal fires. That is well inside `maxDuration` 150 s, and the implementer is already told to read and record the loop. A `Promise.race` against the signal in the generator would make "rejects no later than `DRAFT_TIMEOUT_MS`" hold exactly.
- The sanitize empty-key rule runs before the cut. A form whose key becomes empty only after the cut (80 leading punctuation characters followed by letters) would survive. This is an edge with no source-of-truth in the design; the implementer can re-check the key after the cut.
- When an entry is dropped because its name repeats an earlier form, its aliases go with it. The design is silent; the ticket's wording implies it. Fine as is.
- `store/index.test.ts` mocks `Redis` with only `eval`. The new `getDraftStore` rows only construct the store, so this works; a row that calls `getDraft` needs `get` on the mock.
- The `@anthropic-ai/sdk` version must support zod 4 if the implementer uses a zod helper for the output format. The ticket says to derive the JSON schema from `DraftOutputSchema` and the skill gives the call shape, so no change is needed.
