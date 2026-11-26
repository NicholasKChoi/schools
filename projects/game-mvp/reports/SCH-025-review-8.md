# SCH-025 review (8)

- Branch: `sch-025-host-review-core`, tip `794d7e555c54a154881f1334267ad133ab15487f`, base `origin/main` (ae02fbb), not stacked. Full review.
- Scratch: `worktrees/review-sch-025-host-review-core` (`npm ci` there).
- **Verdict: REQUEST CHANGES**

## Blocking findings

1. `src/lib/game/review.test.ts:218-234` - test - The merged-cluster heading test cannot tell cluster order (raw group number, then raw order) from plain raw order. In every fixture where a merged cluster is schooled, the two orders agree: row 1, row 2, "loses a whole raw group", "two single answers" and the restore test. The rule is the one Re-spec 2 and the Q27 answer settled. Raw order is the obvious alternative implementation: `computeReveal` lays out schooled groups first, so a lower-numbered unschooled single can come after a higher-numbered schooled group.
   - Evidence: I ran a probe in my scratch. I changed `reviewedCluster` (review.ts:37) to take the heading from `list[0]`, the cluster's first non-rejected member in raw order before the group sort at review.ts:82, and kept the sorted display order. All 39 tests in `review.test.ts` still pass. The probe below fails with `'lima'` where `'rome'` is expected. I then reverted the probe and confirmed the tree was clean.
   - Direction: add a case where the two orders differ. Example: answers `[["a","Rome"],["b","Lima"],["c","lima"]]`, merge `[0, 1]`, reject `["c"]`, expected heading `"rome"`. It can be a row of the `it.each` (two kept members, and `normalizeAnswer("rome")` is `"rom"`, so the existing guards hold). Put the precondition in the test, in a separate `it` or a row guard: assert `ids(raw)` is `["b", "c", "a"]` and groups are `[1, 1, 0]`, so raw order puts b (group 1) before a (group 0).
   - Production change it fails on: review.ts:37/80-86, the heading taken from the cluster's first member in raw order (`list[0]`) instead of the group-sorted `members[0]`. Before (correct): `"rome"` on a and b. After the break: `"lima"`.
   - Record the break in the implementer's Mutation checks.

2. `src/lib/game/review.test.ts:314` and `:349` - test - Two assertions the diff adds have no failing break in the mutation record (`SCH-025-implementer-7.md`):
   - `:314`, `(thrown as GameError).code` `toBe("invalid_request")` in the op table. Every recorded invalid-row break (N9 to N14c) fails first on `toBeInstanceOf(GameError)` at :313. No break throws a `GameError` with another code.
   - `:349`, `expect(first).toEqual(review([[0, 1, 4], [3, 5]], ["c", "f"]))` in "gives the same review for the same edits in any order". N18 (click order) is cited against `toEqual(review(...))`, but it cannot fail this line. The first run rejects c and then f, and that click order equals raw order (`["c", "f"]`). N18 fails only `:350` (`second` toEqual `first`, `["f","c"]` vs `["c","f"]`).
   - Direction: record a failing break for each. For :314, `review.ts:111`, `invalid` builds `new GameError("stale_state", message)`; the invalid rows then fail at :314 only. For :349, `review.ts:136`, `[...union]` without `.sort(...)`; the first run then gives `[[3, 5], [4, 1, 0]]`. No code change is needed if both breaks fail as stated.

3. `src/lib/client/api.test.ts:261-282` - convention - The new tests "posts the request to the room's review path with the host's Bearer header" and "resolves the parsed view on success" re-implement, for one call, the shared `calls` table (`api.test.ts:72-160`) and its `request shape` (`:162-178`) and `responses` (`:186-191`) tests. `removePlayer`, the latest call before this one, joins the table as a row (`api.test.ts:136-142`). These are cases that differ only in input and expected value, written as separate blocks (common.md, Tests: "Write each test once").
   - Direction:
     - define `const reviewReq = { roundIndex: 2, op: { type: "merge" as const, groups: [0, 3] } };` next to `removeReq` (`:32`);
     - add a `calls` row `{ name: "reviewRound (host)", run: () => reviewRound("room1", host, reviewReq), method: "POST", path: "/api/rooms/room1/review", body: reviewReq, session: host }`;
     - delete the two duplicated tests.
   - Keep "maps an error body to its code" and "resolves network_error when fetch rejects", either in the `reviewRound` describe or folded into `responses` like the `removePlayer` `it.each` at `:205-215`. Re-record the breaks A1 to A7 against the new row.

4. `src/lib/game/types.ts:100-103` - contract (text) - The `RevealEntry.phrase` doc says "the no-answer entries share one" and makes an exception only for "raw reveals stored before it existed". `applyReview` contradicts it for a reviewed reveal built from such a raw reveal:
   - no-answer entries pass through unchanged (review.ts:67, :99), so they have no phrase;
   - schooled clusters get `phraseFor` (review.ts:41) and rejected entries get the rejected phrase (review.ts:105).

   Replace the comment body with exactly:

   "Picked on the server and only displayed by clients. Each schooled group (in a reviewed reveal, each schooled cluster) gets one from the schooled list, the no-answer entries share one, and the rejected entries share one from the rejected list. Absent on unschooled entries and on raw reveals stored before it existed; a reviewed reveal of such a raw reveal has it only on its schooled clusters and rejected entries."

   Facts kept from the current text:
   - picked on the server, only displayed by clients;
   - each schooled group (reviewed: cluster) gets one from the schooled list;
   - the no-answer entries share one;
   - the rejected entries share one from the rejected list;
   - absent on unschooled entries;
   - absent on raw reveals stored before it existed.

   Added: the reviewed-legacy case. Checked against review.ts:41, :67, :99-106.

## Spec gaps (NEEDS_SPEC)

None blocking. See the note on legacy phrases below; the ticket's rule is explicit, so the implementation follows the contract.

## Acceptance criteria

| # | Criterion | Verdict | Evidence |
|---|---|---|---|
| 1 | null or other-round review returns raw; frozen input | pass | review.ts:58 returns `raw`. Tests review.test.ts:88-113 run on deep-frozen input (M1, M2, M3 killed). |
| 2 | Rejected entries | pass | review.ts:99-106; test :115-140 (M4, M5, M6). |
| 3 | Reject composes with groups | pass | review.ts:34-35, :68; tests :142-155 (M7, M9e). |
| 4 | Merge composes with reject; unreject restores | pass | test :157-177 (M7b, M7c, M15). |
| 5 | (respec 1) Merged cluster losing a whole raw group stays merged | pass | `merged` comes from `clusterOf.has` (review.ts:84), i.e. from the merges. Test :179-186 (M8). |
| 6 | Merge of two singles | pass | test :188-203 (M11, M17b). |
| 7 | (respec 1) Heading of a schooled cluster | **fail (test)** | The code is right (review.ts:37-40 on group-sorted members; I confirmed `"rome"` with a probe). But no test separates cluster order from raw order: finding 1. The absent-heading and fallback parts pass (:206-216, row 2). |
| 8 | (respec 1) Phrase by room, round, cluster number | pass | review.ts:75-76, :41; test :237-248 (M12, M13, M13b, M13c). |
| 9 | `merged` only on merged schooled members | pass | test :250-257 (M14 to M17). |
| 10 | (respec 1) Four-run order | pass | review.ts:96-106; test :259-265 (M18 to M23). The interleaved merge `[2,3]` (c after g, k in raw order) and the reject order `n, m` against raw order `m, n` are both present. |
| 11 | `nextReview` op table | pass (code) / see finding 2 | Rows :288-302 cover every listed case. The `.code` assertion has no recorded break. |
| 12 | (respec 1) `nextReview` purity | pass | Frozen `raw` and `current` in every table row, the throwing ones included (N14, N14b, N14c). |
| 13 | (respec 1) Merge/reject arithmetic, order independence | pass (code) / see finding 2 | review.ts:127-160; tests :322-351. The `:349` assertion's recorded break cannot fail it. |
| 14 | Stale review starts empty | pass | review.ts:168-171; test :353-356 (N15). |
| 15 | Rejected group or player stays valid | pass | `requireRawGroup` and `requireRawPlayer` read `raw` only; test :358-364 (N16). |
| 16 | `roundDrinks` | pass | review.ts:190-196; test :367-375 (D1, D2, D3). |
| 17 | `ReviewRequestSchema` table; `ReviewOp` inferred | pass | schemas.ts:54-70; schemas.test.ts table of 15 rows (S1 to S14b). Typecheck passes with `nextReview(…, op: ReviewOp)`. |
| 18 | `reviewRound` | pass (behavior) / see finding 3 | api.ts:109-115; tests api.test.ts:261-298 (A1 to A9). The convention finding is about the layout, not coverage. |
| 19 | (respec 1) Boundary test | pass | `SERVER_ONLY_MODULES` gains `src/lib/game/review` (B1). The new alias row (B2) and the tree scan (B3) cover it. No existing assertion changed. |
| 20 | Pre-existing tests keep assertions; raw reveal unchanged | pass | The diff adds only describes, rows and imports to existing test files. `match.ts` is untouched. Nothing writes a reveal. |
| 21 | No INVARIANTS.md regressions | pass | See below. |

## Invariants touched

- **One server-side matching function:** holds. `review.ts` starts with `import "server-only"`, and the boundary test now covers it. Sameness comes only from raw group numbers and host merges; no answer text is compared. `readableAnswer` is used for the heading only (review.ts:39). The client `api.ts` imports only the type `ReviewRequest`.
- **Prompts stay hidden until played:** holds. No prompt data is touched.
- **Room password gates the room:** holds. No route or read path is added. `reviewRound` targets a route a later ticket adds, and sends the session's Bearer header.
- **No answer shown before the reveal:** holds. Nothing renders or returns the reviewed reveal yet, and `RoomView.reveal` is unchanged.

The spec-checklist items (Contracts, Scope, Naming, Game rules) were all checked. Names match the design (`applyReview`, `nextReview`, `roundDrinks`, `ReviewRequestSchema`, `ReviewOp`, `RoundReview`, `rejected`, `merged`). Nothing out of scope was added: no `RoomDoc.review` or `drinks`, no route, no service, no UI. No open question is answered with an invented constant (`MAX_PLAYERS` is the design's bound).

## Lint and checks

- `npm run lint`: 0 problems.
- `npm run typecheck`: passes.
- `npx vitest run src/lib/game src/lib/client`: 17 files, 610 passed.

## Bot reconciliation

`REPO.md` has no `reviewBot` block; skipped.

## Non-blocking notes

- **Phrase seeding on legacy reveals (implementer's flag).** For a stored reveal with no `phrase`, `applyReview` gives every schooled cluster, unmerged ones included, `pickPhrase(phraseSeed(room, round, cluster), SCHOOLED_PHRASES)`.
  - That matches the ticket Scope ("phrase: every member of a schooled cluster gets …") and criterion 8's formula. The ticket carves out legacy only for the heading ("absent stays absent").
  - It departs from design/M2.md:116 ("Its unmerged groups keep what they have").
  - A visible quirk: a legacy reveal shows no phrases under a null review, and every schooled group gains one at the host's first edit.
  - Rooms live 1 day and SCH-023 is already on main, so the window is small. If the owner prefers the design line, that is a re-spec of the phrase bullet, not an implementer fix. Either way, the design amendment in On merge should reconcile line 116 with the ticket.
- `schemas.ts:54` adds `PlayerIdSchema`, but `RemovePlayerRequestSchema` (`schemas.ts:71-73`) still inlines the same `z.string().regex(PLAYER_ID_PATTERN)`. That is acceptable because the ticket keeps Remove untouched; reusing the helper there is a later cleanup.
- `applyReview` returns the raw no-answer entry objects themselves (review.ts:67, :99), and returns `raw` itself for a null review. Callers that later mutate the reviewed reveal would mutate the stored raw one. No caller exists yet; the wiring ticket should treat the result as read-only.
- `server-only-boundary.test.ts` adds one `clientImportersOfServerOnly` row beyond the edit the ticket names. It is additive, no existing assertion changed, and B2 covers it.

## Coverage

- Files reviewed (all 8 in the diff):
  - `src/lib/game/review.ts`
  - `src/lib/game/review.test.ts`
  - `src/lib/game/types.ts`
  - `src/lib/game/schemas.ts`
  - `src/lib/game/schemas.test.ts`
  - `src/lib/client/api.ts`
  - `src/lib/client/api.test.ts`
  - `src/lib/game/server-only-boundary.test.ts`
- Read for context:
  - `match.ts`, `phrases.ts`, `normalize.ts`, `match.test.ts` (sibling test style), `service.ts` (error helper style);
  - design/M2.md (Types, Reviewed reveal, Review edits, Drinks, Requests);
  - the ticket, implementer report 7, CONTEXT.md, INVARIANTS.md, spec-checklist.md, LESSONS.md (empty), AGENTS.md, eslint.config.mjs.
- The mutation record was checked item by item against every test, row and assertion the diff adds. Gaps are in finding 2.
- Not run:
  - UI inspection: no UI change.
  - LSP: not available.
  - Acceptance tests: there is no harness.
- REPO.md review checklist: the "Every diff" Next.js items do not apply (no Next.js API, no `"use client"` file changed). "App UI" does not apply (no `src/app/**` path). "Shared code" applies only to `next.config.ts`, which is unchanged.
- No REVIEW.md; `exemplars` is empty.
