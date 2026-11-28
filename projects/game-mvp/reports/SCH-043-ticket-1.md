# SCH-043 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-043-draft-answers-server.md
Suggested branch: sch-043-draft-answers-server. Base origin/main. Depends on SCH-040.

## Summary

"Draft answers server: POST /api/drafts, Claude generator, Redis cache and rate counter". Feature, web-app, M3.4, risk high (over 250 lines; order of cache read, rate counter and Claude call). About 370 business lines, one unit: the draft store (memory and Redis), `getDraftStore` sharing the room store's Redis client, `draftAnswers`/`promptKey`/client-key helper, `createClaudeGenerator`, `getDraftDeps`, the route (`maxDuration` 150), the client `draftAnswers` wrapper (only that edit in `api.ts`), new limits and error codes, a README section, and the `@anthropic-ai/sdk` dependency (the implementer loads the `claude-api` skill). `MAX_DRAFTS_PER_ROOM` is not defined. Criteria cover the cache-hit, regenerate and rate-limit ordering with off-by-one and window-reset cases, fail-closed and fail-open rows, sanitize table, cache-key sharing, corrupt cache values, store suite on memory and Redis, one shared Redis client, SDK parameters (mocked), env key handling, client-key derivation, the route's status mapping, and the boundary list.

Diagram: one Mermaid flowchart (read, act, record phases across route, store, and Claude).

## Open questions

- designer: a prompt whose `promptKey` is empty (for example `???`) would share one cache key with every other such prompt. The design is silent. Candidate rules: reject with `invalid_request` before any store or Claude call, or skip the cache. Lint warns only that Open questions is not `none`. The edge is not the main path, but the manager should either get the designer's answer before spec-gate or accept the gap.

## Overlap and notes

- SCH-040 (dependency) and this ticket both edit `limits.ts` and `schemas.ts` (different lines) and `server-only-boundary.test.ts` (`SERVER_ONLY_MODULES` additions; the ticket says to add only, not reorder). SCH-041 edits `api.ts` (`submitAnswer`, `isAnswerSuggestion`); this ticket adds only `draftAnswers`.
- `getDraft` validates with `AcceptedAnswerSchema` from SCH-040's end state; read from its ticket, not code.
- Unverified assumptions list the Anthropic SDK structured-output behavior (refusal and `max_tokens` detection, timeout options, model id), Upstash JSON deserialization and `eval` return types, and Vercel's `x-forwarded-for`.
- On merge: CONTEXT.md Key surfaces gets the endpoint, modules, and `ANTHROPIC_API_KEY`.
- M3.5 (set the key and the spend limit) remains the owner's ops task and is out of scope.
- Redis draft-store tests may not run locally (the plan noted the Docker daemon was unreachable); the criterion has the implementer record whether they ran.

## Lint

`ticket-lint.py --spec` printed only the Open questions warning above. No scratch checkout was made; no criterion runs a command against the code. Risk is high, so the low-risk self-check list does not apply.
