# SCH-008 spec gate (report 2)

Verdict: NEEDS_SPEC

ticket-lint (`--graph`, `--spec`, `origin/main`): no errors, no warnings.

Checked against design/M1.md (Modules, Errors, HTTP API, Client contracts), the SCH-004 ticket (the dependency, still a draft with no branch, so read from its ticket), INVARIANTS.md, REPO.md and the base tree. At the base, `src/lib/` does not exist, and the only test is `src/components/harness-fixture.test.tsx`. That matches the ticket's "no existing test depends on this change".

## Gaps

1. **Input validation / testable criteria (Scope, "non-2xx ... has the design's wire error shape")**
   - What is missing: the ticket does not say how the error body is recognised, or what makes a code acceptable.
   - Why an implementer would guess:
     - `ApiError` is `{ error: { code: ErrorCode; message: string } }`, which is a nested object. common.md Input validation requires `schemaLibrary` (zod, set by SCH-004 on merge) for any nested structure. Scope only says the session check is hand-written. It is silent on this check, so one implementer hand-rolls it and another uses zod.
     - It is unstated whether `{ error: { code: "bogus", message: "x" } }` counts as the wire shape. Scope promises "callers never see a code the server did not send", which implies the code must be one of the 16 `ErrorCode` values. No criterion pins it. A shape-only check would pass the code through as a `ClientErrorCode` it is not.
     - Criterion 4 lists `{}` and a string as the not-the-shape examples, so an unknown code is untested.
   - Proposed fix:
     - Scope: the error body is validated with a small zod schema that nests `{ error: { code, message } }`. `code` must be a key of `ERROR_STATUS` from `errors.ts`, or the `ErrorCode` set. `message` must be a string. Any other body gives `network_error`, status 0. Or state that the hand-written check is deliberate, and why it is allowed past the nesting threshold.
     - Criterion 4: add a non-2xx response whose body is `{ error: { code: "not_a_real_code", message: "x" } }` and one whose `message` is not a string. Each resolves `network_error` with status 0.

## Notes (non-blocking)

- Scope requires the `roomId` to be URL-encoded in the path, but no criterion exercises it. Add a row to the wrapper table with an id containing a reserved character, for example `a/b` or `a b`, asserting the encoded path. Without it the encoding can be dropped unnoticed.
- Criterion 7 says "the typecheck and tests pass without the `server-only` alias". After SCH-004 the alias exists in `vitest.config.mts`, so this cannot be shown. Drop the clause and keep the review-against-diff check, which is fine for a `standard` ticket.
- The ticket turns a non-2xx response with a non-ApiError JSON body into `network_error`. The design only says "fetch rejected or response not JSON". The choice is reasonable and the ticket states it, but it extends the design. Consider one sentence in the design's Errors section, or accept it as is.
- No criterion covers "outside the browser" (`window` undefined). The try/catch around storage access covers it in practice. Fine as is.
- Items checked with no gap:
  - Contracts match the design and SCH-004: `Session`, `CreateRoomResponse`, `JoinRoomResponse`, `RoomView`, the request types, `formatAuthHeader`, `ErrorCode` and `ApiError`.
  - Risk `standard` is right (`criticalPaths` is empty).
  - Invariants listed are the matching ones.
  - Unverified assumptions are listed.
  - `On merge: none` is correct.
  - No docs go stale.
  - Size is under 400 LOC.
  - No overlap with SCH-012 (it consumes `fetchRoomState`).
  - No rule-exception clauses.
