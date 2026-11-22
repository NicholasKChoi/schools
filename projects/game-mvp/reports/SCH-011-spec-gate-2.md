# SCH-011 spec gate (report 2)

Verdict: NEEDS_SPEC

ticket-lint (graph, spec, origin/main): no errors, no warnings.
Read at origin/main plus the SCH-004 and SCH-008 ticket texts (neither is integrated; their code is not on main).

## Gaps

1. Risk (item 10) - `Risk: standard` is understated. PROJECT.md strongModelTriggers includes "concurrency, or the order of operations a result depends on". The ticket's own Review focus names that order: `saveSession` must precede `router.push` so the room page finds the session, and validation must precede any request. The duplicate-submit guard (a create request that a revert cannot undo, since it makes a room) is the same class. Proposed fix: set `Risk: high`. Item 16 is already met by the existing criteria, so nothing else needs adding:
   - call order of `saveSession` and push: criterion 5;
   - no request sent on invalid input: criterion 4;
   - payload built through `parseAnswerLines` and the schema, with no extra key: criterion 2;
   - no second request while pending: criterion 6.
   Alternatively keep `standard` and add a line under Risk explaining why the ordering is not a trigger. The first option is simpler.

2. Testable criteria (item 2) - the server-only/node-import criterion ("imports nothing marked `server-only` and no `node:` module (checked by review against the diff)") is proven only by a reviewer reading the diff, and it is a search-style check over code. The vitest `server-only` alias, which a later M1 ticket adds, would hide a violation from tests. Proposed rewrite: "`npm run build` passes (Next fails a client bundle that imports `server-only` or a `node:` module), and `src/lib/game/parse-answer-lines.test.ts` runs under `// @vitest-environment node` with no stub". Keep the "uses the shared limits, schema, and client wrappers instead of redefining them" half; it is a reviewable property, not a count.

## Notes (non-blocking)

- Criterion 8 reads the `metadata` export in a test. `src/app/layout.tsx` imports `next/font/google`, which cannot run under vitest, so the test must `vi.mock("next/font/google")`. Say so in Scope, or let the build plus a page-level test carry the criterion.
- TASK-GRAPH row for SCH-011 has an empty Component column; the ticket says `web-app`. The manager should fill it in.
- `Depends on: SCH-008` covers SCH-004 transitively (SCH-008 depends on SCH-004). The form imports `CreateRoomRequestSchema` and limits directly, so naming SCH-004 as well would read clearer.
- Contracts match design/M1.md and the SCH-008 ticket: `createRoom(req)` returns `ApiResult<CreateRoomResponse>`, `saveSession(roomId, Session)`, and the limit names. Doc check: README does not mention the starter page or the SVGs; the only SVG references at the base are in `src/app/page.tsx` (`next.svg`, `vercel.svg`), so the deletion is safe. The one existing test, `harness-fixture.test.tsx`, is unaffected.
- Items 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 17 pass. Item 14: no other open ticket rewrites `page.tsx`, `layout.tsx`, or the form.
