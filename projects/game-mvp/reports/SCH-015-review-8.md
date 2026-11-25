# SCH-015 review (8)

- Ticket: SCH-015, Feature, risk high. This is the delta re-review of Rework 1. The bounced tip `ce58434` was rejected by this gate in review 6, so only the Required fixes are checked here.
- Branch `sch-015-http-api-route-handlers`, tip `a1ab7f46d0832c06b0d0443af7ef9e526d62c76e`. `ce58434` is an ancestor of the tip, and the delta is one commit (`a1ab7f4 refactor: Import the shared room route helpers through the @ alias`).
- Scratch: `worktrees/review-sch-015-http-api-route-handlers`, with dependencies installed by `npm ci`.

**Verdict: APPROVE**

## Blocking findings

None.

## Required fixes

1. **deps.test.ts breaks: landed.**
   - `SCH-015-implementer-7.md` Mutation checks #1 records `store: { ...getRoomStore() }` at `deps.ts:7`. It fails at `deps.test.ts:26:21` (`toBe(first)`).
   - #3 records `now: () => Date.now() + 1`. It fails at `deps.test.ts:35:19`.
   - Both are the dictated breaks verbatim, and each fails the named line.
   - #2 adds a module-level cache break that fails `:27` while `:25` and `:26` pass. This closes the `:27` gap as well.
   - No test file changed in the delta, so the line numbers in the record match the tested code.
2. **errors.ts `jsonError` break: landed.**
   - #5 records the dictated break: `status: code === "store_unavailable" ? 500 : ERROR_STATUS[code]`.
   - All five 503 rows fail at `api.test.ts:360:24` (expected 500 to be 503).
   - `:357` passed, since execution reached `:360`.
3. **Four handler imports: landed verbatim.**
   - Each of `[roomId]/{advance,answer,join,state}/route.ts` now imports `from "@/app/api/rooms/http"`, with the same specifiers as before.
   - No `../` import remains in `src/`. The only `../` matches are a URL and a string fixture in `server-only-boundary.test.ts`.
4. **Lint, typecheck, and tests green: confirmed.**
   - I ran `npm run lint && npm run typecheck` in the scratch: eslint is clean, and `next typegen && tsc --noEmit` passes.
   - I ran `npx vitest run src/app/api/rooms src/lib/game/deps.test.ts`: 2 files, 73 tests passed.
   - Build: I did not run it again. The implementer records it passing with the store env unset, and every route shows `ƒ`. An import-specifier change cannot alter the route table.

The delta touches nothing else. The diff `ce58434..a1ab7f4` is 4 files with 4 insertions and 4 deletions, all import lines.

## Spec gaps

None.

## Acceptance criteria

The production behavior was approved in review 6, and the delta changes no behavior.

- Criteria 3 and 10, which failed in review 6 only for missing break records, now **pass**. Their breaks are recorded as above.
- Criteria 1, 2, and 4 to 9 and 11 to 13 still **pass**, as in review 6.

## Invariants touched

- The delta changes import paths only.
- The room password gate holds, as in review 6.
- Answer secrecy before the reveal holds.
- Prompt secrecy holds.
- The single matching function holds.

## Bot reconciliation

REPO.md has no `reviewBot` block, so this section was skipped.

## Non-blocking notes

- `src/app/api/rooms/route.ts:5` still imports `./http` from its own directory. Review 6 explicitly allowed it to stay.

## Coverage

- Reviewed:
  - the delta `ce58434..a1ab7f4`
  - the ticket's Required fixes
  - the `SCH-015-implementer-7.md` mutation record against the fixes dictated in review 6
- Ran:
  - lint and typecheck
  - the route and deps unit tests
- Not run:
  - `npm run build`: the delta only changes import specifiers.
  - UI inspection: there is no browser UI.
  - LSP: the tool is not available.
