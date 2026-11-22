# SCH-015 spec gate (report 2)

Ticket: tickets/SCH-015-http-api-route-handlers.md. Base: origin/main (scaffold only). Depends-on tickets (SCH-013, SCH-010, SCH-009, SCH-004) read as ticket text; none is integrated.

`ticket-lint.py` printed no errors or warnings.

## Verdict: NEEDS_SPEC

## Gaps

1. **Contracts / On merge (item 9, 13) - `RouteContext<...>` needs generated types that the factory's lint gate never generates.** The ticket has the handlers use the global `RouteContext<"/api/rooms/[roomId]/join">` helper. That type exists only after `next typegen`, `next dev`, or `next build` writes `.next/types` (it is gitignored, and `tsconfig.json` includes it). `REPO.md` has `commands.lint = "npm run lint && npx tsc --noEmit"` and `commands.codegen = ""`. SCH-003's On merge keeps that shape (`npm run lint && npm run typecheck`). In a fresh scratch or task checkout, the implementer and review gates that run `commands.lint` hit `Cannot find name 'RouteContext'`. Only the ticket's own criterion (`npx next typegen && npx tsc --noEmit`) and CI (`ci.yml` runs typegen before tsc) handle it. The implementer has to guess how to make the factory's gate pass. Fix, either one:
   - (a) Type the context inline as `{ params: Promise<{ roomId: string }> }` and drop the dependence on the generated helper. This also removes the third Unverified assumption. Next's own build-time route validator accepts it.
   - (b) Keep `RouteContext` and set `On merge: REPO.md commands.codegen: npx next typegen`. The unit and lint gates then provision the types, and the ticket then has a non-`none` On merge.

2. **Acceptance criteria, first bullet (item 2) - "`npm run build` ... proves ... that `state/route.ts` is not prerendered" has no observable outcome.** A passing build does not show how the route was classified. A prerendered `GET` would also build. Fix: require that the build output's route table lists `/api/rooms/[roomId]/state` as dynamic (request-time), and that the implementer records that line in the ticket or report. Alternatively, drop the "proves" claim and leave the assumption under Unverified assumptions only.

## Checks that passed

- **Grounded scope:** every file is new and says so. The dependency end states match the SCH-004, SCH-009, and SCH-010 tickets (`errorResponse(err: unknown): Response` sets `Cache-Control: no-store`, maps `ZodError` to 400 and a plain error to 500; `parseAuthHeader(header: string | null)`; `getRoomStore(): RoomStore`; `GameDeps`, `AuthInput`). The design's Service signatures are quoted accurately.
- **Next docs:** a `GET` that reads request data runs at request time under `cacheComponents`. `dynamic` and `dynamicParams` are removed with `cacheComponents`. `RouteContext` is global and typegen-generated.
- **Handler order, status table, error table, and the join/auth orderings:** match design/M1.md. Body-before-auth is covered by tests for every POST route. A null auth result, `getGameDeps` inside the `try`, and the per-request store lookup each have a test that can fail.
- **Invariants:** the four listed are the ones the paths touch. Secrecy and password-gate criteria are tested at HTTP level with substring searches.
- **Risk `high`:** correct (invariants, order of operations). The hotspots are each pinned by a criterion with a test: body-before-auth, null auth passed through, store lookup per call, `no-store` on success, and no extra field or store-doc forwarding.
- **Input validation:** the handlers use the SCH-004 schemas; no hand-rolled validator.
- **Existing tests:** at the base only `src/components/harness-fixture.test.tsx` exists, unrelated to routes.
- **Rule exceptions:** none added. **Throwaway work:** none, since no other ticket replaces these files.
- **Open questions:** none.

## Notes

- The secrecy criterion says "any prompt other than the current round's". In `ended` the design keeps the last round, so "current" there means the last round. A one-clause clarification is worth adding.
- The title mentions `getGameDeps`, while the TASK-GRAPH title says "runtime deps". Harmless.
