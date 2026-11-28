# SCH-047 review 4

Branch sch-047-shared-e2e-helpers, tip 7ce530090644a5397d3ce15894aade083a1cce6c, base origin/main (33a3bc6). Full review (first review gate for this ticket). Type: Chore.

## Blocking findings
None.

## Acceptance criteria
1. No local copies: pass. A grep of `e2e/*.ts` outside helpers.ts finds no `e2e-password` literal, `Bearer` string, `scrollWidth`, `VIEWPORT_WIDTH =`, or local `bearer`/overflow definition. The remaining `/api/rooms` hits are `page.route`/`waitForRequest` matchers and the reject-case POST in `answer-aliases.spec.ts`, which uses the shared `roomBody`. Lint and typecheck are clean (run by me on the tip in the task checkout).
2. `createRoom` typed request and response: pass. `RoomBody` is `Pick<CreateRoomRequest,"prompts"> & Partial<CreateRoomRequest>`, `roomBody` returns `CreateRoomRequest`, and the result is `CreateRoomResponse`. There is no `as` on the request body.
3. `expectNoHorizontalOverflow` mutation check: pass. Report 3 records both breaks, with failing lines helpers.ts:53 and :54. `helpers.ts` is unchanged since, and the rebase touched only `merge-suggestions.spec.ts`. I ran no mutation.
4. Full acceptance run: pass per record (65 passed, 0 failed). I did not rerun it, per the gate rules. No test names changed. I diffed the test files across the branch: the only assertion changes are the `clientWidth` equality, which the ticket names for `answer-aliases.spec.ts` and which also applies to `draft-answers-form.spec.ts`, and the added 201/200 status asserts in the join/advance helpers. Both strengthen an assertion and delete none.
5. helpers.ts not collected: pass per the full-run record (no "no tests found" or duplicate-title error). The name does not match `*.spec.ts`.
6. Lint, typecheck, and `npm test`: lint and typecheck pass (my run). Unit tests are not rerun; I rely on the implementer's record (1567 passed). The diff touches only `e2e/`.
7. Invariants: nothing under `src/` changed and the helpers import only types. The three listed invariants still hold.

Mutation-record check: `mutation-items.sh . origin/main` prints no items, so no test, row, or assertion is added or changed. The merge-suggestions assertions equal main's.

## Bot reconciliation
`REPO.md` has no `reviewBot` block. Skipped.

## Non-blocking notes
- `room-page.spec.ts:6` keeps a local `createRoom(request)` that returns the room id. It delegates to the shared `createRoom`, so it is a thin wrapper and not a copy of the POST. A reader could still expect none, so inline it if it is touched again.
- `answer-correction.spec.ts` and `long-text-wrap.spec.ts` keep the browser join local, and `startRound` does not cover them. The implementer's report gives the reason: the page player joins between creation and the API join.
- Doc claim checked: the `startRound` doc comment ("Creates a room, joins one API player per name in order, and advances out of the lobby") matches the code.
- Sibling comparison: the helpers follow the spec files' existing style (`expect(status)`, `as` casts on JSON responses, as in `answer-correction-api.spec.ts` at the base).

## Coverage
Reviewed all 10 changed files under `e2e/`. The REPO.md "Every diff" checklist steps (Next.js API use, Suspense, `"use client"`) do not apply, since no app code changed. No UI changed, so no UI inspection was run. The scratch checkout was used for diff reading. Lint and typecheck ran in the task checkout, which was clean at the tip.

## Verdict
verdict: APPROVE
tip: 7ce530090644a5397d3ce15894aade083a1cce6c
