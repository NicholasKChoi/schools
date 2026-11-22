# SCH-015 spec gate (report 4)

Ticket: tickets/SCH-015-http-api-route-handlers.md (re-spec 1). Base: origin/main (scaffold only). Depends-on tickets read as ticket text; none is integrated.

`ticket-lint.py` printed no errors or warnings.

## Verdict: READY

## Re-spec 1 check (the two gaps from report 2)

- RouteContext gap: closed. Scope types the context inline as `{ params: Promise<{ roomId: string }> }`, and the first criterion runs `npm run lint && npx tsc --noEmit` in a checkout with no `.next`, matching REPO.md `commands.lint` with `codegen` empty. The third Unverified assumption is gone. On merge stays `none`, which is correct.
- Unobservable build claim: closed. A new criterion requires the build route table to show `/api/rooms/[roomId]/state` as `ƒ` and the report to quote the line. The Next docs (`node_modules/next/dist/docs/01-app/02-guides/building.md`) define `ƒ` as "renders the route on demand", so the outcome is observable. `next.config.ts` has `cacheComponents: true`, and the remaining unverified assumption is listed.
- Secrecy criterion now says "current round" means the last round in `ended`.

## Checks that passed

- Grounded scope: all files are new and say so. Dependency end states match the design Contracts (`GameDeps`, `getRoomStore`, `errorResponse`, `ERROR_STATUS`, `parseAuthHeader`). Next 16.4.6 and vitest are in package.json.
- Criteria are observable. None pins a stale count or a list of today's tests. Expected statuses come from `ERROR_STATUS`. No search criterion over code.
- Existing tests: only `src/components/harness-fixture.test.tsx` exists at the base, unrelated.
- Open questions: none. Body-before-auth matches design/M1.md (HTTP API, error table, and ordering rows).
- Invariants: the four listed match the touched paths, and no criterion contradicts them.
- Risk `high` is correct (password gate, order of operations). Hotspots each have a failing-capable test criterion: body before auth, null auth passed through, `getGameDeps` inside the `try`, per-call store lookup, `no-store` on success, no store doc or extra field forwarded.
- Input validation: handlers reuse the SCH-004 zod schemas; no hand-rolled validator. Docs: no statement becomes untrue. Rule exceptions and throwaway work: none.
- Size: about 150 LOC of business logic.

## Notes

- The title says "getGameDeps" and the TASK-GRAPH row says "runtime deps". Harmless.
- The unit tests run on `npm test`. The route table check depends on `npm run build` with the dependency tickets integrated, so it is only runnable once SCH-013 and SCH-009 are in the stack.
