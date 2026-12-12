# SCH-080 review 4

- Ticket: SCH-080 (Host ends an answering round early with "Pencils down"), Feature, risk high
- Branch: `sch-080-pencils-down`, tip `b6d3f72a758fbe0cad644b226411b8b4a4d12fd0`, base `origin/main`
- Mode: full review (first review of this ticket)
- Scratch: `worktrees/review-sch-080-pencils-down` (created by `checkout.sh scratch`, `npm ci` there)

## Blocking findings

None.

## Acceptance criteria

1. Not-due round revealed by `endRound`, silent player no answer + schooled + one drink once locked, answerer revealed: **pass**. `service.test.ts:3078` (doc becomes `revealed` at version+1, Cy `{answer:null, group:null, schooled:true}`, drinks `{cy:1}` after advance). `expectNotDue` asserts the precondition.
2. Due round revealed by the non-forced path first, no second write: **pass**. `service.test.ts:3127` table. The "later index" rows prove the normal path runs before the index check (reveal of round 0 in 1 swap, then `stale_state`).
3. Non-host / bad host token: `not_host` / auth error, nothing written: **pass**. `service.test.ts:3140`, on a *due* round, so a finalize ordered before auth or the role check would write. `writes()` covers the doc, the reveal, and the swap and close counts.
4. Repeat at the same index returns 200 with the revealed view, no swap: **pass**. `service.test.ts:3152-3160`, three rows: a first endRound, all answered, and the timer.
5. lobby / ended / later / earlier index each `stale_state`, no write: **pass**. `service.test.ts:3202` table, four rows. The close count is included, so a close-first implementation fails.
6. Submit after `endRound` gets `round_closed`, answers unchanged: **pass**. `service.test.ts:3205`. The store-level `round_closed` at 3213 checks the close itself, not just the phase guard.
7. Answer stored before `closeRound` is in the reveal: **pass**. `service.test.ts:3217`, with a hook on `closeRound`.
8. `SWAP_ATTEMPTS` lost swaps: `stale_state`, 3 swaps, closed, still `answering`, retry reveals: **pass**. `service.test.ts:3236`.
9. Force bound to the requested index across an interleaved skip: **pass**. `service.test.ts:3260`. The implementer's record lists the named mutation (force on the re-read index), and `expectNotDue` at ST:3072 caught it. I traced it: with `current.round.index` in place of `force.roundIndex`, round 1 is revealed and 3072 fails.
10. Existing `finalizeRound` callers unchanged; a state read does not reveal a not-due round: **pass**. No pre-existing service test assertion was edited (diff adds only lines after 3048). `service.test.ts:3100` covers the read. `getRoomView`, `submitAnswer`, `removePlayer`, `skipPrompt`, and `endGameEarly` all still call `finalizeRound(deps, roomId, doc)` with no options.
11. Route: 200 + view, body validation, Bearer, `not_host` 403, `stale_state` 409: **pass**. `api.test.ts` adds the end-round rows to the bad-body, room-id, failure-path, 200, and skip/end error tables.
12. `EndRoundRequestSchema` accept/reject table: **pass**. `schemas.test.ts:241-252`.
13. Client `endRound` row in `calls`: **pass**. `client/api.test.ts:186`.
14. Host answering buttons Skip prompt, Pencils down, End game (last prompt included); none for players; absent in revealed, lobby, and ended: **pass**. `host-controls.test.tsx:110-121`. The UI inspection confirms the order at 375 and 1280 px, and that the player sees no Pencils down.
15. Confirm flow, no request before confirm, sends index and applies view, Escape returns focus, all disabled in flight, `stale_state` refreshes, other errors in the alert line: **pass**. `host-controls.test.tsx:372-421` plus the "Pencils down" row of the pending table (`:296-314`). `ConfirmAction` closes on confirm, so the in-flight check covers the Pencils down trigger itself.
16. Both confirmations open at once, each "Never mind" scoped: **pass**. `host-controls.test.tsx:424` (`pairOf` scopes each).
17. Acceptance spec `e2e/end-round.spec.ts`: **pass** (judged by reading it and by the implementer's run record: 2 passed at the tip, with a mutation row for every item). It covers host plus two players, one answer, Pencils down then confirm, the reveal on the host phone with Blake as no answer / Schooled!, the silent phone reaching the reveal, a late submit getting 409 `round_closed`, and the API case (player 403 `not_host`, host 200 revealed).
18. Lint, typecheck, build, unit suite pass; `SERVER_ONLY_MODULES` unchanged: **pass**.
    - `npm run lint` and `npm run typecheck`: I ran both in the scratch, zero issues.
    - The 7 touched test files plus `server-only-boundary.test.ts`: I ran them, 766 passed.
    - Build and the full unit suite: from the implementer's record (build lists `/api/rooms/[roomId]/end-round`; 2077 passed, 63 Redis skips per Tooling gaps).
    - `server-only-boundary.test.ts` is not in the diff.
19. No INVARIANTS.md regressions: **pass** (below).

## Invariants touched

- **No answer shown before the reveal** (`src/components/**`): holds. The only UI change is a host button. The reveal it triggers is the normal `revealed` phase via `markRevealed`. `buildView`/`answeringInput` are unchanged while `answering`.
- **One server-side matching function** (`src/**`): holds. The reveal is built only in `storeReveal` -> `computeReveal`. No client code compares answers.
- **Room password gates the room** (`route.ts`, `src/lib/**`): holds. The route parses the Bearer header. `endRound` calls `authenticate` before any read of state beyond the auth load and before any write. The api.test rows cover no header, a wrong token, a removed player, and an unknown room.
- **Prompts stay hidden until played** (`src/**`): holds. The response is the existing `RoomView` from `buildView`. No new payload.

spec-checklist items: Contracts, Scope, Naming, and the four Game rules items all hold.
- Names match the design Contracts. The design's `{ force?: boolean }` became `{ force?: { roundIndex } }`, which the ticket explicitly leaves to the implementer.
- No out-of-scope feature: no minimum time, no `advance` reuse.
- No invented constant.

## Contract and correctness trace

- `finalizeRound` (`service.ts:352`): with `force`, `ready` is `current.phase === "answering" && current.round?.index === force.roundIndex`, evaluated on every attempt against the re-read doc. A revealed, ended, or moved-on doc returns as is, so `markRevealed` can never be called on a non-answering doc.
- `endRound` (`service.ts:605`) follows the ticket's order: auth, host check, non-forced finalize, forced finalize, phase/index check.
  - A revealed doc at the same index returns `buildView` with `reveal` null, so `revealInput` reads the stored reveal and nothing is written.
  - Any other result throws `stale_state`.
  - Lost swaps leave the round closed by `storeReveal`.
- Concurrency cases I traced:
  - skip between forced attempts: tested.
  - end from answering during the forced swap: the stored reveal is for a discarded round, which `revealInput` already ignores.
  - submit after the close: the store returns `round_closed`, and the non-forced finalize is not due.
  - removal: the residual window the ticket accepts.
- No new lock, timer, or resource.
- Route (`end-round/route.ts`) is line-for-line the `skip/route.ts` shape (`parseBody` before auth, `errorResponse` in catch). Next.js checklist: no new routing convention, `params` awaited as in siblings, no `"use cache"`.
- `host-controls.tsx` is `"use client"`. Its new import is `endRound` from `@/lib/client/api`, which is client-safe and already imported by this file for the other calls.

## Tests and mutation record

- Pre-existing tests edited:
  - `host-controls.test.tsx` "buttons in %s" rows and the pending table.
  - `round-view.test.tsx:151`.
  - `api.test.ts` tables.
  - `client/api.test.ts` `calls`.
  - Each is covered by the ticket's rule for tests pinning the host's answering list, or by the Scope's named rows.
  - The pending-table restructure (mock and confirm label per row) changes setup only; its assertion still sums every mock to 1.
- `mutation-items.sh` over `origin/main..HEAD`: `at b6d3f72a758fbe0cad644b226411b8b4a4d12fd0 9243a2f68a2cf989`. That matches the hash quoted in `SCH-080-implementer-3.md`. There is no acceptance-test report for this ticket.
- Every printed item (E:22-77, HT:314-438, round-view:151, SCT:250, ST:3072-3270) has a row. Every row's failing `file:line` is the item's own assertion, or for a test or claim row an assertion in it, or its helper (`expectGameError` ST:88/89, `expectNotDue` ST:3072, `expectError` AT:93) that checks that claim.
- Every test-name claim (including the `it.each` names the script does not print) has an assertion that checks it.
- No test can only pass. Preconditions are asserted before the action (`expectNotDue`, `before.doc.phase === "revealed"`, `hook.before` null, blake page shows no "No answer" before the tap).

## UI inspection

The inspection served the task checkout with `npm run dev` on port 3471, and `inspect.cjs` ran with the repo's Playwright.

- Views and states: per width (375 and 1280 px), a fresh room with host, Avery (answered), and Blake (silent). Host answering view, Pencils down confirm open, Pencils down and End game confirms both open, host revealed after "Yes, pencils down", Blake's phone revealed.
- Button order: `Skip prompt, Pencils down, End game` at both widths. The player saw 0 Pencils down buttons.
- Overflow: none in any answering or confirm state.
  - In the revealed states it flagged the reveal list `ol` and the `strong "Schooled!"`.
  - The screenshot `w375-revealed.png` shows the No answer card mid-entry-animation, offset right.
  - That is the pre-existing reveal view (`reveal-view.tsx`, not in the diff), taken right after the card appeared. Non-blocking note below.
- Overlap: only SVG `path`/`circle` siblings inside icons (by design).
- Mid-word wraps: none.
- At 375 px, End game wraps to a second row under Skip prompt and Pencils down. The two open confirmations render as separate, distinguishable pairs ("Yes, pencils down"/"Never mind", "Yes, end it"/"Never mind").
- Screenshots read: `w375-answering.png`, `w375-both-open.png`, `w375-revealed.png`, `w1280-both-open.png`.
- The server is stopped (`serve.sh status 3471`: stopped), and the task checkout status is clean.

## Lint

`npm run lint && npm run typecheck` in the scratch: no issues.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## Conventions

- `endRound` mirrors `skipPrompt`/`endGameEarly` (`service.ts:566-597`, `:631`): auth, host check with a `not_host` message in the same voice, finalize first, `staleState()`.
- Test helpers `endRoundAs`/`writes`/`passGrace` sit beside `skip`/`endFrom` (`service.test.ts:2573-2576`). They reuse `setup`, `reviewRoom`, `setupInterleaved`, `snapshot`, and `expectGameError`.
- Component tests reuse `room-view-fixture` via `makeView`, plus the file's `pending`/`failure`/`named` helpers.
- The e2e spec imports `startRound` from `e2e/helpers.ts`. Its local `openAs` matches siblings (`e2e/look-reveal.spec.ts:22`, `e2e/merge-suggestions.spec.ts:120`), since `helpers.ts` has no shared session-page helper.
- Tables are used where cases differ only in input. No AGENTS.md rule is broken. LESSONS.md has no entries.

## Non-blocking notes

- `src/lib/game/service.ts:341`: the edited `finalizeRound` doc line runs to about 130 characters while the rest of the block wraps near 100. Separately, the untouched clause "a later request closes the round" is loose: `storeReveal` has already closed it, and a later request *reveals* it. That clause predates the diff.
- `design/M7.md` Contracts still says `finalizeRound` takes `{ force?: boolean }`. The code carries the index (`{ force?: { roundIndex } }`), as the ticket allowed. The design doc could be brought in line when M7 closes.
- The reveal view at 375 px clips the No answer card during its entry animation (`w375-revealed.png`). This is pre-existing `reveal-view.tsx` behavior, not this diff, and the frame is mid-animation.
- `e2e/helpers.ts` has no shared "open page with session" helper, and at least four specs now each define one. This is a backlog candidate, outside this ticket.

## Coverage

- Reviewed every file in the diff:
  - `e2e/end-round.spec.ts`
  - `src/app/api/rooms/[roomId]/end-round/route.ts`
  - `src/app/api/rooms/api.test.ts`
  - `src/components/room/host-controls.tsx`
  - `src/components/room/host-controls.test.tsx`
  - `src/components/room/round-view.test.tsx`
  - `src/lib/client/api.ts`
  - `src/lib/client/api.test.ts`
  - `src/lib/game/schemas.ts`
  - `src/lib/game/schemas.test.ts`
  - `src/lib/game/service.ts`
  - `src/lib/game/service.test.ts`
- Also read for context: `confirm-action.tsx`, `rules.ts` (`markRevealed`, `shouldCloseRound`), and the service test helpers.
- Not run, per role: the acceptance spec and the full e2e suite. The spec was judged by reading it and by the implementer's run and mutation record.
- REPO.md Review checklist: the "Every diff" steps were applied. "App UI" applies to the new route: no new game state, and matching is unchanged. "Shared code" has no `next.config.ts` change.
- No REVIEW.md in the repo. No reviewBot configured. The LSP tool was not available; callers of `finalizeRound` were found by grep (6 call sites, all reviewed).

## Verdict

verdict: APPROVE
tip: b6d3f72a758fbe0cad644b226411b8b4a4d12fd0
