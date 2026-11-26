# SCH-027 review (6)

- Branch: `sch-027-review-and-drinks`, tip `7517fe8c704d8a2e4284144d68f3ec4b9b787cdc`, base `origin/main` (not stacked; SCH-025 and SCH-026 are on main)
- Mode: full review, the first review of this ticket
- Scratch: `worktrees/review-sch-027-review-and-drinks`

## Verdict: APPROVE

No blocking findings.

## Blocking findings

None.

## Spec gaps

None.

## Acceptance criteria

| # | Criterion (short) | Verdict | Evidence |
|---|---|---|---|
| 1 | reviewRound stores the review, bumps version by 1, the host view shows the edit, and the player view shows the same reveal | pass | `service.ts:458-489`; test "stores the edit with one version bump..." (whole-doc `toEqual`, `cyEntry` rejected, `seen.reveal` equals the host's for Ann and Cy). Breaks b36, b20, b21 |
| 2 | stale_state outside revealed or with a stale index, not_host for a player, writes nothing | pass | guard `service.ts:476-478` runs on every attempt; host check `:466`; stale table (lobby, answering, ended, stale index, player token) with a `roomState` equality check. Breaks b26-b29, b81, b82 |
| 3 | A no-op returns 200 and the current view, no swap | pass | `service.ts:480-485` (identity, or a fresh empty review when `current` is null or for another round; matches `nextReview`'s contract in `review.ts`); no-op table with three rows asserts the `swapRoom` count. Breaks b23-b25 |
| 4 | An invalid edit gives invalid_request and writes nothing; a stale index beats an invalid op | pass | `nextReview` throws before any swap; invalid table (5 rows) plus `roomState` equality; "gives stale_state, not invalid_request". Breaks b30, b31, b60-b62 |
| 5 | Concurrent ops both land, SWAP_ATTEMPTS loss gives stale_state, the guard is honored on retry | pass | the loop re-reads the doc and calls `nextReview` again on each attempt; "reviewRound swap retries" block (two rows, 3-swap count, advance between attempts). Breaks b33-b35 |
| 6 | The raw reveal is never changed; a null review shows the raw reveal | pass | by code: `reviewRound` and `advancedDoc` only read reveals (`getReveal`), `putReveal` is set-once, and `applyReview` returns `raw` for a null review (`review.ts`). The view half is tested ("starts the next round": `first.reveal` equals raw; the existing "getRoomView after a reveal" test). The implementer removed the stored-reveal equality check because no break could fail it. That is correct per common.md Tests |
| 7 | (respec 1) Drinks across three rounds, values computed by hand, a late edit is stale_state | pass | the three-round test's values follow from its inputs (I recomputed them: R0 1/1/1, R1 merged 2/2/1, R2 live 3/3/2, then 3/3/1 after rejecting Ann, ended 3/3/1). Breaks b40 (raw reveal), b05 (counted twice), b38, b39 |
| 8 | Live drinks only in revealed; ended shows locked drinks only | pass | `rules.ts:196-209`; rules drinks table (lobby, answering, revealed, ended, absent field) and the three-round ended view. Breaks b04, b05, b06 |
| 9 | Last-round advance locks drinks and ends in one swap, keeps the review; the next round clears the review and keeps drinks | pass | `service.ts:410-415`, `rules.ts:59`; "ends on the last round in one swap..." (version +1, review kept, merged and rejected entries, host and player drinks equal); "starts the next round with no review...". Breaks b41, b42, b48, b01, b02, b80 |
| 10 | (respec 1) A missing reveal gives internal and writes nothing (advance next, advance last, review) | pass | `rawReveal` `service.ts:214-228` throws before any swap; three-row table with a whole-doc `toEqual` that includes `drinks`. Breaks b44, b45 |
| 11 | Drinks locked at most once; a racing review is counted before the swap or stale after it | pass | `advancedDoc` recomputes from the doc read on each attempt; "adds a round's drinks once..." (5/1/2 on top of 4/0/2), "counts a review edit that lands before...", "honors an advance that lands between attempts". Breaks b43, b46, b47 |
| 12 | lockDrinks unit table | pass | `rules.ts:86-99`; rules.test rows: adds on top, starts from none, skips removed players, input not mutated, version and phase unchanged (whole `toEqual`), throws for answering, ended, and another round. Breaks b10-b16 |
| 13 | startRound clears the review; buildRoomView unit rows; reveal passed through | pass | rules.test "clears the previous round's review..." plus the drinks table plus "passes the reveal through..." (review rejects Ann, so re-applying it would drop Cy's live drink). Breaks b01, b02, b08, b09 |
| 14 | A pre-change doc (no review or drinks) works | pass | every read uses `?? null` / `?? {}`; table of two rows asserts `Object.hasOwn` false first. Breaks b50-b53 |
| 15 | A removed player's round drinks are never locked | pass | `lockDrinks` skips `removedIds`; "never locks a removed player's drinks...". Breaks b12, b54 |
| 16 | POST /review: 200 + no-store, error mapping, body validated before the store | pass | `review/route.ts` matches the advance and remove routes line for line; api.test rows in body validation, password gate, room id, and failure paths, plus "the review endpoint" block; `send` checks no-store on every response. Breaks b70-b76 |
| 17 | (respec 1) Every revealed or ended view shows the reviewed reveal; nothing is shown before the reveal | pass | `buildView` `service.ts:248-250` is the only view builder, and every operation passes through it; the existing secrecy and leak tests pass (I ran the unit suites for game, api, and room) |
| 18 | Pre-existing tests keep their assertions apart from the Scope rule edits | pass | see "Pre-existing test edits" below |
| 19 | No INVARIANTS.md regressions | pass | see Invariants |

## Pre-existing test edits

Each one falls under the ticket's "Existing tests" rule:
- `drinks` added to hand-built players: `rules.test.ts` (visibility `playersIn`, "lists players", "leaves removed players out"), `service.test.ts` lobby view, and the fixtures in `host-controls`, `reveal-view`, `round-view`, and `room-view-fixture`.
- `review: null` added to the expected `startRound` doc.
- `review` rows and the route type added in `api.test.ts`.

One title changed ("...with only playerId, name, and drinks") so that it stays true. No other assertion changed.

## Mutation record check

I checked every added test, row, and changed assertion against `SCH-027-implementer-5.md` Mutation checks:
- `rules.test.ts`: startRound, the lockDrinks rows and throw rows, visibility rows, per-phase rows, the drinks table rows, and pass-through.
- `service.test.ts`: every reviewRound, swap-retry, and drinks test and row, plus the lobby view edit.
- `api.test.ts`: every review row and the review endpoint block.

Each item has at least one break that failed on its own assertion. No item lacks an entry. Several breaks implement the rejected alternative a criterion names: b05 (live drinks in ended), b21 (host-only review), b30 (op validated before the round check), b40 (raw reveal), b46 (stale review), b48 (separate swap). The tree-record hashes before and after match.

## Invariants touched

- **Room password gate**: holds. `reviewRound` calls `authenticate` first (`service.ts:464`). The api password-gate review rows give 401.
- **No answer shown before the reveal**: holds. Nothing new reaches an answering view except locked drinks from rounds already left. `buildRoomView` still throws on a reveal outside revealed or ended.
- **One server-side matching function**: holds. Sameness still comes from `computeReveal`. The review is a host override, applied server-side by `applyReview` as the design specifies. No client code compares answers.
- **Prompts stay hidden until played**: holds. The only new view field is `PlayerView.drinks`, and the prompt-secrecy tests pass.

## spec-checklist

- Names match the design and ticket: `reviewRound`, `lockDrinks`, `RoomDoc.review`, `RoomDoc.drinks`, `PlayerView.drinks`, `/api/rooms/[roomId]/review`. The CONTEXT.md additions are in the ticket's On merge.
- Nothing out of scope is implemented: no skip or end, no UI, no store change.
- No open question is answered with a constant.
- The new route checks the session.

## Lint

`npm run lint && npm run typecheck` in the scratch: 0 issues.

Unit tests: `npx vitest run src/lib/game src/app/api src/components/room` gave 22 files, 763 passed.

## Bot reconciliation

REPO.md has no `reviewBot` block, so I skipped this section.

## Conventions

- `review/route.ts` is identical in shape to `advance/route.ts:8-21` and `remove/route.ts:8-21`.
- `reviewRound` follows the host-operation pattern of `advanceRoom` (`service.ts:430-452`) and `removePlayer` (`service.ts:492-520`): authenticate, host check, finalize, swap loop, then `staleState`.
- The tests reuse the file's existing helpers (`setupInterleaved`, `setup` overrides, `storedDoc`, `swap`, `expectGameError`, `lobbyRoom`) and its `it.each` table style.

## UI inspection

Not run. The diff changes no rendered UI: only component test fixtures gain `drinks: 0`.

## Non-blocking notes

1. `src/app/api/rooms/api.test.ts:231` - convention (cosmetic). The diff dropped the space after `=` on a pre-existing line it otherwise left unchanged: `type Room =Awaited<...>`. Restore it to `type Room = Awaited<ReturnType<typeof newRoom>> & { ann: Awaited<ReturnType<typeof join>> };`. Lint does not catch it.
2. `src/lib/game/types.ts:65-68` - the `PlayerView.drinks` doc does not use the wording of the ticket or design (`design/M2.md:75`, "Only ever counts up"). It says the locked part only counts up and that a review edit can lower the live part. The implementer's wording is the true one: rejecting one member of a pair unschools the other, and the three-round test shows Cy going from 2 to 1. The design sentence is the inaccurate one; the designer can correct `M2.md:75`.
3. `src/lib/game/rules.ts:90` - when the phase is `revealed` but the round index is wrong, the `lockDrinks` error says "cannot lock round 0 in phase revealed", which does not name the mismatch. This is a programmer-error path that is never reached in practice.
4. `reviewRound` builds its view from the `players` read in `authenticate`, while `advanceRoom` and `removePlayer` re-read players for each attempt. This has no material impact: a review does not change the player list.
5. Already reported by the implementer: `createRoom` does not write `review`, `drinks`, or `removedPlayerIds`, but `design/M2.md` Types says M2 code always writes all three. Every reader handles the absent fields, so only the design text is wrong.

## Coverage

- **Files reviewed:** all 11 changed files:
  - production code: `types.ts`, `rules.ts`, `service.ts`, `review/route.ts`;
  - tests and fixtures: `rules.test.ts`, `service.test.ts`, `api.test.ts`, `host-controls.test.tsx`, `reveal-view.test.tsx`, `round-view.test.tsx`, `room-view-fixture.ts`.
- **Context read:** `review.ts` (SCH-025 code the diff calls), and the `advance` and `remove` sibling routes.
- **Next.js:** checked the `params` Promise against the route-handler docs (`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`). The diff adds no `"use client"` file, no `cacheComponents`-relevant reads, and no `next.config.ts` change.
- **Checklist sections:** App UI and Shared code. The diff touches `src/app/**` only in a route handler. Drinks state is server-owned and reaches clients only through `RoomView`. Answer matching is not touched.
- **Not available:** no `REVIEW.md`, no exemplars, no LESSONS.md entries, and no LSP tool. I found callers with a grep instead: `buildRoomView`, `startRound`, `endGame`, and `rawReveal` are called only from `service.ts`.
