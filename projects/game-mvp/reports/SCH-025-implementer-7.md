# SCH-025 implementer report (7)

- Ticket: SCH-025, Add the host review core: reviewed reveal, review edits, round drinks (risk high, fresh implementation)
- Branch: `sch-025-host-review-core`, based on `origin/main` (ae02fbb)
- Tip: `794d7e555c54a154881f1334267ad133ab15487f` (one commit)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-025-host-review-core`
- Own-commit check: skipped. The checkout did not exist before the `checkout.sh task` call.
- Status: **needs_review**

## Files touched

- `src/lib/game/review.ts` (new): `import "server-only"` first; `applyReview`, `nextReview`, `roundDrinks`, and private helpers.
- `src/lib/game/review.test.ts` (new): 39 tests for the three functions.
- `src/lib/game/types.ts`: adds `RoundReview`, `RevealEntry.rejected?: true` and `RevealEntry.merged?: true`. Rewrites the `group`, `schooled`, `heading` and `phrase` doc comments to say what holds in the raw reveal and what holds after a review. `RoomView.reveal` is untouched.
- `src/lib/game/schemas.ts`: adds `ReviewRequestSchema`, `ReviewRequest` and `ReviewOp`, plus private `GroupNo` and `PlayerIdSchema`. `RemovePlayerRequestSchema` is untouched.
- `src/lib/game/schemas.test.ts`: new `ReviewRequestSchema` table (15 rows).
- `src/lib/client/api.ts`: `reviewRound(roomId, session, req)` sends a POST to `roomPath(roomId, "review")` through `request`.
- `src/lib/client/api.test.ts`: new `reviewRound` describe block (4 tests). No existing test changed.
- `src/lib/game/server-only-boundary.test.ts`: adds `src/lib/game/review` to `SERVER_ONLY_MODULES` and one new table row (see Pre-existing tests).

`eslint.config.mjs`, README.md and AGENTS.md are untouched. Business logic is about 230 lines (review.ts 196, schemas 19, api 9, types).

## Tests run

- `npx vitest run src/lib/game/review.test.ts`: 39/39 pass.
- `npm test` (full suite): 34 files, 929 passed, 58 skipped, 0 failed. The skipped tests were already skipped at base: the Redis-gated store tests.

Invariants the tests encode:
- `applyReview` with a null review or a review for another round returns the raw reveal unchanged. The test uses a hand-built raw reveal in a non-canonical order and a different phrase room, so any re-layout or re-phrase shows.
- `applyReview` never mutates a frozen raw reveal.
- Rejected entries: `group` null, `schooled` true, `rejected` true, answer kept, no heading. They all share one phrase, `pickPhrase(phraseSeed(room, round, "rejected"), REJECTED_PHRASES)`.
- Rejects and groups:
  - Rejecting 1 of 2 leaves an unschooled entry with exactly the five base keys.
  - Rejecting 1 of 3 leaves two schooled entries equal to their raw entries (raw heading and phrase).
  - In a merged pair, rejecting one member unschools the other; unrejecting restores the merged section.
  - A merged cluster that loses a whole raw group to rejects stays `merged` and keeps the merged heading rule.
- Merging two single answers gives one schooled cluster with the smallest group number, one heading, one phrase, and `merged` on both members.
- Heading:
  - An unmerged group keeps its raw heading. When the stored reveal has no heading, it stays absent.
  - A merged cluster takes `readableAnswer` of its first non-rejected member, in cluster order. It falls back to the answer text when that is empty (`"?!"`).
- Phrase: seeded by room, round and cluster number. An unmerged group keeps the phrase `computeReveal` gave it. A second room gives the second room's pick.
- `merged`: only on members of schooled clusters that join raw groups. No other entry has the key, and none has it set to `undefined`.
- Order is four runs:
  1. schooled clusters by number, members by raw group then raw order;
  2. unschooled entries by group;
  3. no-answer entries in raw order, unchanged;
  4. rejected entries in raw order, even when the review lists them in click order.
- `nextReview`:
  - The op table runs on frozen `raw` and `current`. A no-op returns `current` itself (`toBe`), and an invalid op throws `GameError` `invalid_request`.
  - Merge arithmetic: extend, union of two clusters, duplicates collapse, clusters sorted, split removes the whole cluster.
  - The same edits in two orders give equal reviews.
  - A review for another round starts empty.
  - A rejected player's group and id stay valid for later ops.
- `roundDrinks`: 1 per schooled entry, rejected and no-answer included. Unschooled players get no key.
- `ReviewRequestSchema`: accept and reject table per the criteria.
- `reviewRound`:
  - sends the method, path, Bearer header, content type and body;
  - resolves the parsed view on success;
  - maps a typed error;
  - resolves `network_error` when `fetch` rejects.
- Boundary: `review.ts` must start with `import "server-only"`, and a `"use client"` importer of it is flagged.

No acceptance spec was added or edited (`acceptanceHarness` is empty, and no criterion names a spec).

## Pre-existing tests edited

- `src/lib/game/server-only-boundary.test.ts`, `SERVER_ONLY_MODULES`: appended `"src/lib/game/review"` and wrapped the list over several lines. The ticket Scope names this edit.
- `src/lib/game/server-only-boundary.test.ts`, `clientImportersOfServerOnly` `it.each` table: one new row, "client importing the review module by alias", expected flagged. This covers the criterion "The boundary test fails when ... a `"use client"` file imports it". No existing row or assertion changed.
- `api.test.ts` and `schemas.test.ts`: only new `describe` blocks and imports. No existing test changed.

## Doc claims

- `types.ts` `RevealEntry.group`: "Raw reveal: null iff answer is null; 0..k-1 by first appearance in join order." This is the base text (`match.ts:computeReveal`). "Reviewed reveal: null iff answer is null or the entry is rejected; otherwise the number of the entry's cluster, the smallest raw group number it joins." Source: `review.ts:applyReview` (rejected entries get `group: null`; no-answer entries are passed through) and `review.ts:clusterNumbers` (`Math.min`) feeding `reviewedCluster`'s `group: clusterNumber`.
- `types.ts` `RevealEntry.schooled`: "Reviewed reveal: true iff the answer is null, the entry is rejected, or its cluster has another non-rejected entry." Source: `review.ts:reviewedCluster`, where `members` holds only non-rejected entries and `length < 2` means unschooled. Rejected entries get `schooled: true`; no-answer entries keep their raw `true`.
- `types.ts` `RevealEntry.heading`:
  - "Set by the server, and only displayed by clients, iff the entry has an answer, is schooled and is not rejected; the same on every entry of the group (in a reviewed reveal, of the cluster)." Source: `reviewedCluster` sets one `heading` per schooled cluster, and the rejected mapping uses `baseEntry`, which has no heading.
  - "Reviewed reveal: an unmerged group keeps its raw heading; a merged cluster takes the same rule from its first non-rejected member, by raw group number and then raw reveal order." Source: `reviewedCluster`'s `merged ? readableAnswer(first.answer) || first.answer : first.heading`, with members stable-sorted by raw group in `applyReview`.
  - "Absent on unschooled, no-answer and rejected entries, and on the unmerged groups of a reveal stored before it existed." Source: the same code. `first.heading` undefined makes the heading spread add nothing.
- `types.ts` `RevealEntry.phrase`: "Each schooled group (in a reviewed reveal, each schooled cluster) gets one from the schooled list, the no-answer entries share one, and the rejected entries share one from the rejected list. Absent on unschooled entries and on raw reveals stored before it existed." Source: `review.ts:applyReview` (`phraseFor` uses SCHOOLED_PHRASES; `rejectedPhrase` uses REJECTED_PHRASES) and `match.ts:computeReveal`.
- `types.ts` `RevealEntry.rejected` and `merged`: these are the design's comments. `merged` is narrowed to "belongs to a schooled cluster whose host merge joins 2+ raw groups". Source: `reviewedCluster` adds `merged` only in the schooled branch, when `clusterOf.has(clusterNumber)`, which comes from `review.merges`.
- `types.ts` `RoundReview` comments: this is the design text, with `rejected` changed to "each once, in raw reveal order". Source: `review.ts:setRejected` rebuilds `rejected` from `raw.entries` order through a Set.
- `review.ts` `clusterNumbers`: "Raw group number to the number of its cluster (the cluster's smallest raw group)." Source: `Math.min(...cluster)`.
- `review.ts` `applyReview`: "The reveal every phone shows: the stored raw reveal with the host's review applied." This states the intended use. No caller exists yet; a later ticket wires `buildView`.
- `review.ts` inline: "The sort is stable, so members of one raw group stay in raw order." `Array.prototype.sort` is stable (ES2019), and `list` is built in raw order.
- `review.ts` `nextReview`: "Returns `current` itself (or the fresh empty review when `current` is null or for another round) when the edit changes nothing, so a caller can detect a no-op by identity. Validity is judged on the raw reveal, whatever the review already rejects." Source: every no-op branch in `merge`, `split` and `setRejected` returns `review`. `requireRawGroup` and `requireRawPlayer` read only `raw`.
- `review.ts` `roundDrinks`: "One drink per schooled entry (rejected and no-answer entries are schooled); a player with none has no key." Source: the loop's `if (entry.schooled)`.
- `review.test.ts` comments describe the fixtures (raw order, group numbers). The tests "numbers the fixture's groups as documented" and the order test's first assertion check them.

## Pinned outputs

None. The phrase tests compute expected values with `pickPhrase(phraseSeed(...))`. They do not pin list strings.

## Mutation checks

All checks ran in the `mutate-SCH-025` scratch checkout (`checkout.sh scratch ... mutate-SCH-025 sch-025-host-review-core sch-025-host-review-core`). The task checkout was committed and clean, so no files needed copying in. Provisioning: `npm ci` through `run.sh` (codegen and acceptanceSetup are empty).

Each break was applied by a driver outside both checkouts (`/tmp/claude-1000/sch025mut/run.py` and `muts.py`). After each break the driver ran the one test file with `npx vitest run <file> --reporter=json` and reset with `git checkout -- <file>`, plus `git diff --exit-code` and an empty `git status --porcelain`. All 100 breaks reset clean.

`tree-record.sh` on the task checkout gave `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` with an empty status listing, both before the scratch was created and after it was removed. The two records match.

The scratch was created three times. After the first two rounds I tightened tests (identity for no-ops, and removed the post-freeze, redundant and dead assertions listed below), amended, removed the scratch, re-recorded and re-created it. The final round ran on tip 794d7e5 with all 100 breaks: 100 killed.

Each line below gives the break, then the test or row it ran against, then the failing assertion. All `file:line` refer to the tip.

### applyReview (review.ts)

- M1, review.ts:58, `review.roundIndex` check dropped → row "a review of another round" → `toStrictEqual(before)`.
- M2, review.ts:58, null treated as an empty review (rejected alternative) → row "a null review" → `toStrictEqual(before)`.
- M3, review.ts:66, `raw.entries.sort()` in place → "never mutates or reorders a frozen raw reveal" → `not.toThrow` (TypeError on frozen).
- M4, review.ts:101, rejected entries spread the raw entry, so the heading is kept → "gives rejected entries ..." → `toStrictEqual`.
- M5, review.ts:105, rejected phrase seeded by the raw group (alternative) → same test → `toStrictEqual` (c's phrase).
- M6, review.ts:92, rejected phrase drawn from SCHOOLED_PHRASES → same test → `toStrictEqual`.
- M7 and M7b, review.ts:34/63/68/85, rejected members counted toward the schooled size (alternative). Failed:
  - "leaves the other member of a pair unschooled" → `toStrictEqual(unschooledEntry)`;
  - "unschools a merged pair ..." → first `toStrictEqual`.
- M7c, review.ts:156, unreject does not remove the id → "unschools a merged pair ... restores it on unreject" → second `toStrictEqual`; also the table row "unreject".
- M8, review.ts:84, `merged` derived from the raw groups of the non-rejected members (alternative). Failed:
  - "keeps a merged cluster merged ... loses a whole raw group" → `toMatchObject`;
  - "marks merged only ..." → merged list.
- M9, review.ts:37, heading from the last member (a later member) → row "first non-rejected member's readable answer" → `expected 'rome' to be 'cats'`.
- M9b, review.ts:39, no fallback to the answer → row "the answer when its readable form is empty" → `expected '' to be '?!'`.
- M9c, review.ts:38, raw heading preferred, i.e. taken from the rejected first member (alternative) → row 1 → `expected 'the cats' to be 'cats'`.
- M9d, review.ts:3, strict normalized key used as the heading (alternative) → row 1 → `expected 'cat' to be 'cats'`.
- M9e, review.ts:38, merged rule used for unmerged groups → "keeps two of three ..." → `toStrictEqual([rawB, c])`.
- M10, review.ts:40, an absent heading filled with the readable form → "keeps an unmerged group's raw heading absent ..." → `not.toHaveProperty("heading")`.
- M11, review.ts:22, cluster number set to the largest group (alternative) → "schools a merge of two single answers as the smallest raw group" → `toStrictEqual`.
- M12, review.ts:76, seed without the room id (`""`) → "phrases a cluster by room ..." → q's phrase vs raw.
- M13, review.ts:47, phrase from each member's raw group (alternative) → same test → the c/g/k loop (`'Everyone hit the same wave' to be 'Same brain cell, different bodies'`).
- M13b, review.ts:76, room id hard-coded → same test → the other-room assertion.
- M13c, review.ts:41, unmerged clusters seeded off the cluster number → same test → q's phrase vs raw.
- M14, review.ts:48, `merged` on every schooled member → "marks merged only ..." → merged list `toEqual`.
- M14b, review.ts:48, `merged: undefined` on unmerged entries → same test → `every(!("merged" in e))` (`expected false to be true`).
- M15, review.ts:35, `merged` on an unschooled singleton of a merged cluster → "unschools a merged pair ..." → first `toStrictEqual`.
- M16, review.ts:104, `merged` on a rejected member of a merged group → "marks merged only ..." → merged list (n).
- M17, review.ts:67, `merged` on no-answer entries → "marks merged only ..." → merged list (e, i).
- M17b, review.ts:48, `merged` never set → "schools a merge of two single answers ..." → `toStrictEqual`.

### Order (review.ts)

All of these were run against "lays out schooled clusters, ... then rejected entries".

- M18, review.ts:82, cluster members kept in raw order (alternative) → `ids(out)` (g,k,c).
- M19, review.ts:98, unschooled entries in raw order (alternative) → `ids(out)` (h before b).
- M20, review.ts:100, rejected entries in rejection order (alternative) → `ids(out)` (n before m).
- M21, review.ts:78, clusters in descending order → `ids(out)`.
- M22, review.ts:67, no-answer entries stripped to base keys → final `toStrictEqual` of e and i.
- M23, review.ts:97-98, schooled and unschooled runs interleaved → `ids(out)`.

### Data guards in the tests, broken through the production code they read

- P1, match.ts:94, raw heading dropped. Failed the guards `rawB.heading` in "keeps two of three" and `entry(raw,"b").heading` in "keeps a merged cluster merged".
- P2, match.ts:115, raw layout changed. Failed:
  - "numbers the fixture's groups" → first `toEqual`;
  - the order test's `ids(raw)` guard.
- P4, review.ts:35, singletons schooled → the roundDrinks guard `[h.schooled, b.schooled]`.
- P5, review.ts:104, `rejected` flag dropped → heading row 1 → `kept toHaveLength(2)`.
- P6, normalize.ts:31, `normalizeAnswer` made the identity. Failed the guards `normalizeAnswer(heading) not.toBe(heading)` in both heading rows.
- P7, phrases.ts:52, `pickPhrase` returns a constant. Failed the rejected-phrase inequality guard and the phrase test's first guard (2 vs 3).
- P8, phrases.ts:52, pick returns a string outside the list → rejected test → `REJECTED_PHRASES toContain`.
- P9, match.ts:69, raw entries all schooled → two-singles guard `every(!schooled)`.
- P10, match.ts:69, raw pairs unschooled → pair guard `entry(raw,"b").schooled`.
- P11, match.ts:59, groups numbered from 1. Failed:
  - the rejected test's guard `[0, 1]`;
  - "numbers the fixture's groups" → second `toEqual` (groups).
- P12, phrases.ts:36, seed without the room id → phrase test → room guard `schooledPhrase(2) vs other room`.

### nextReview (review.ts)

Rows of the frozen-input op table:

- N1, review.ts:136, merge cluster not sorted → row "merge" → `toEqual`.
- N2, review.ts:144, split matches only a cluster's first element → row "split" → `toEqual`.
- N3, review.ts:159, rejected kept in click order (alternative) → row "reject" → `toEqual`.
- N4, review.ts:156, unreject never deletes → row "unreject" → `toEqual`.
- N5, review.ts:134, `alreadyOne` short-circuit dropped → row "merge of groups already in one cluster" → `toBe(frozenCurrent)`.
- N6, review.ts:134, `union.size < 1` → row "merge collapsing to one unmerged group" → `toBe`.
- N7, review.ts:145, split always returns a new object → row "split of an unmerged group" → `toBe`.
- N8 and N8b, review.ts:153, repeat guard dropped. Failed rows "reject of a rejected player" and "unreject of a player not rejected" → `toBe`.
- N9, review.ts:129, merge validation dropped → row "merge naming a group past the last" → `toBeInstanceOf(GameError)`.
- N10, review.ts:143, split validation dropped → row "split naming a group past the last" → `toBeInstanceOf`.
- N11, review.ts:121, an unknown player is accepted → rows "reject of an unknown player" and "unreject of an unknown player" → `toBeInstanceOf`.
- N12, review.ts:121, a null raw answer is accepted → row "reject of a player with no answer" → `toBeInstanceOf`.
- N13, review.ts:152, unreject skips validation → row "unreject of an unknown player" → `toBeInstanceOf`.
- N14, review.ts:155, `current.rejected` mutated → row "reject" → TypeError on frozen input.
- N14b, review.ts:129, `current.merges` mutated before the throw → row "merge naming a group past the last" → `toBeInstanceOf` (got TypeError).
- N14c, review.ts:115, raw sorted in place → row "split naming a group past the last" → `toBeInstanceOf` (got TypeError).

Other nextReview tests:

- N15, review.ts:172, a stale review is kept → "starts from an empty review when the current one is for another round" → `toEqual`.
- N16, review.ts:129, group validity judged on the reviewed entries (alternative) → "judges a rejected player's group and id on the raw reveal" → first expect (threw).
- N16b, review.ts:152, player validity judged on the reviewed entries → same test → second expect (threw).
- N17, review.ts:132, union of the listed groups only → arithmetic row "extends a cluster".
- N17b, review.ts:131, only the first touched cluster is used → row "unions two clusters".
- N17c, review.ts:136, duplicates kept → row "collapses duplicates".
- N17d, review.ts:137, clusters not sorted → row "keeps clusters sorted by first element".
- N17e, review.ts:144, split removes only the named group (alternative) → row "splits a whole cluster".
- N18, review.ts:159, click order → "gives the same review for the same edits in any order" → `toEqual(review(...))`.

### roundDrinks (review.ts)

All three were run against the roundDrinks test, whose `toStrictEqual` failed:

- D1, review.ts:194, once per section, not per member (alternative).
- D2, review.ts:195, unschooled entries counted.
- D3, review.ts:195, rejected entries skipped.

### ReviewRequestSchema (schemas.ts)

Each break below failed exactly the row it is listed against, on `safeParse(...).success`:

- S1, `.min(3)` → "merge of two groups".
- S2, `.max(MAX_PLAYERS - 1)` → "merge at the player limit".
- S3, split variant removed → "split".
- S4, reject `playerId` changed to `z.number()` → "reject".
- S5, unreject `playerId` changed to `z.number()` → "unreject".
- S6, `roundIndex` made optional → "no round index".
- S7, `.min(0)` dropped from `roundIndex` → "a negative round index".
- S8, `.int()` dropped from `roundIndex` → "a fractional round index".
- S9, `.min(1)` → "merge of one group".
- S10, `.max(MAX_PLAYERS + 1)` → "merge one past the player limit".
- S11, `GroupNo` without `.min(0)` → "a negative group".
- S12, `GroupNo` without `.int()` → "a fractional group".
- S14, `PlayerIdSchema` without the regex → "a player id outside the pattern" (and the unreject row).
- S14b, unreject without the pattern → "an unreject player id outside the pattern".

Exception: S13 (a union with a catch-all `{type: string}` added last) failed its own row "an unknown op type", and also 6 other reject rows.

### reviewRound (api.ts)

- A1, path changed to "advance" → "posts ..." → url `toBe`.
- A2, GET → method `toBe`.
- A3, no session → Authorization `toBe`.
- A4, no body → Content-Type `toBe`.
- A5, body altered → body `toEqual`.
- A6, `request` called twice → `toHaveBeenCalledTimes(1)`.
- A7, success data dropped → "resolves the parsed view" → `toEqual`.
- A8, error status zeroed → "maps an error body to its code" → `toEqual`.
- A9, api.ts:56, network message replaced → "resolves network_error when fetch rejects" → `toEqual`.

### Boundary

- B1, review.ts:1, `import "server-only"` removed → row `src/lib/game/review starts with import "server-only"` → `toMatch`.
- B2, `"src/lib/game/review"` removed from `SERVER_ONLY_MODULES` → row "client importing the review module by alias" → `toEqual([file])`.
- B3, a `"use client"` file importing `@/lib/game/review` added at `src/components/zz-mutation.tsx` → "source tree has no client file importing the server-only modules" → `toEqual([])`. The added file was removed afterwards.

### Assertions deleted in the earlier rounds

These were deleted because no break could fail them, or because they duplicated an earlier assertion in the same test:

- `expect(raw).toStrictEqual(before)` after `applyReview` and `nextReview` on frozen inputs. The freeze makes mutation throw instead.
- The second phrase-room guard (group 6).
- `entry(out,"r").phrase` (a duplicate of q's).
- The per-id `"merged" in` list (a duplicate of the `every` check).
- `drinks.h ?? 0` (pinned already by `toStrictEqual`).
- The unmerged raw-heading assertion in the absence test. "keeps two of three" covers it, and M9e fails it there.

## Codegen, build, lint

- codegen: not set.
- build: `npm run build` passes.
- lint: `npm run lint` shows 0 problems; `npm run typecheck` (`next typegen && tsc --noEmit`) passes. `ReviewOp` is the inferred type, and `nextReview` takes it.
- unit: `npm test` passes (34 files, 929 passed, 58 skipped).
- `git diff --stat origin/main` lists only the 8 files above. No lockfile changes, no stray reformatting, and AGENTS.md is unchanged.

## Invariant check

- **One server-side matching function:** upheld. `review.ts` is server-only, and the boundary test covers it. It never compares answer texts: sameness comes only from raw group numbers (`computeReveal`) and the host's merges. `readableAnswer` is used for display headings only.
- **No answer shown before the reveal:** not affected. Nothing renders or returns the reviewed reveal yet, and `RoomView.reveal` is unchanged.
- **Prompts stay hidden until played:** not affected. No prompt data is touched.
- **Room password gates the room:** not affected. No route or read path is added. `reviewRound` on the client targets a route a later ticket adds.

## Unverified assumptions added

None. The api test fakes `fetch` as the ticket says. No other external behavior is faked.

## Notes for review

- **Phrase on old stored reveals:** for a stored reveal that has no `phrase`, `applyReview` gives every schooled cluster, unmerged ones included, the phrase `pickPhrase(phraseSeed(room, round, cluster), SCHOOLED_PHRASES)`. That follows the ticket's Scope ("every member of a schooled cluster gets ..."). It does not follow the design line "Its unmerged groups keep what they have". The heading rule does keep an absent heading absent, as the ticket says.
- **No-op returns by identity:** a no-op `nextReview` returns the `current` object itself, which is stronger than "equal". The table test asserts it with `toBe`.
- **Unchecked raw entries:** `applyReview` treats an entry with `answer === null` or `group === null` as no-answer and passes it through unchanged, even if `review.rejected` lists it. `nextReview` never produces that.

## Out-of-scope findings

None.
