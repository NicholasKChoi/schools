# SCH-079 review 10

- Branch: sch-079-short-answer-typo-suggestion, tip 1bd048456e56da0a46427652da72495c0a3b218e, two commits on origin/main (42e570f, 1bd0484).
- Full review of the rework (Rework 1 required fixes plus a fresh pass over `git diff origin/main...HEAD`). Scratch: `worktrees/review-sch-079-short-answer-typo-suggestion`, removed after.
- Ticket type Bug, risk standard.

## Rework 1 required fixes

1. Mutation record re-run at the final tip: done. `mutation-items.sh <checkout> origin/main` (run on both the review scratch and the task checkout) prints `at 1bd048456e56da0a46427652da72495c0a3b218e bfe0e6f2849915fe`, which matches the line quoted in implementer report 9. Rows checked line by line (below).
2. `src/lib/game/fuzzy.test.ts:76`: now exactly `["an article is not counted", "the cat", "cart", false],`. Landed verbatim.
3. `src/lib/game/match.ts:64`: now exactly `/** Every pair of unlisted groups whose answers are close, each once with a < b, sorted. */`. Landed verbatim; facts kept (every pair, unlisted groups, each once with a < b, sorted).
4. `README.md:215`: now exactly ``groups, meaning groups that match no listed entry or alias, whose answers are close by `isClose`. A``. Landed verbatim; facts kept (pairs of unlisted groups, "unlisted" defined, the following "A listed group is never in a pair." untouched).

`git diff 42e570f..HEAD` touches only those three lines (3 files, 3+/3-).

## Blocking findings

None.

## Acceptance criteria

1. `bleu` -> `blue`, either case: pass. `suggest.test.ts` rows "a typed 4 that keys to 3" and "..., in capitals" (`BLEU`); base run (report 7, base 2937be5) records both failing on the row assertion.
2. `blue`/`bleu` merge suggestion from `computeReveal`: pass. `match.test.ts` row "a typed 4 pair that keys to 3"; recorded failing at base.
3. No unrelated short collisions; fails under the longer typed length: pass. Suggest and match rows for `cat`/`bat`, `red`/`rod`, `cat`/`cart`; with `Math.max`, `cat`/`cart` gets 1 edit at key distance 1 and the `cart` rows fail (M1 recorded).
4. Multiword and punctuated: pass. `the bleu` -> `blue` fails at base (keys `bleu`/`blu`). `the cat` and `Cat!` against `cart` return null; counting the article (`thecat` = 6) or punctuation (`Cat!` = 4) gives 1 edit at key distance 1, so those rows fail (M5, M10 recorded).
5. `cats`/`bats` at 4 typed: pass. Suggest and reveal rows, recorded failing at base (keys 3).
6. 8-character boundary: pass. `pinguens`/`penguins`, keys 7 at distance 2, typed 8 gives 2 edits; suggest and reveal rows, recorded failing at base.
7. `krillions`/`krillin` pinned: pass. Typed 9/7, shorter 7, 1 edit; same result at base. Rows in suggest, match, fuzzy tests.
8. Listed name never corrected, exact alias wins: pass. No existing `suggest.test.ts` row edited; suite passes.
9. README and `maxEdits` comment: pass. README:188-190 states the tolerance by typed length with only the 4-character floor; `fuzzy.ts` `maxEdits` comment ("by the shorter typed length: none under 4, one under 8, else two") is true of its body.
10. Lint, typecheck, `npm test`: pass. Run here: `npm run lint` and `npm run typecheck` clean; `npm test` 66 files, 2057 passed, 63 skipped (Redis, environmental per REPO.md).
11. No INVARIANTS.md regressions: pass (below).

## Invariants

- One server-side matching function: holds. `isClose` is the one closeness decision; `suggest.ts` (`closenessForm`) and `match.ts` (`GroupHead` + `formOf`) both build forms from `normalizeAnswer(text)` and `typedAnswer(text).length` of the same text. `normalizeAnswer` is `contentWords(text).map(singularize).join("")`, identical to the old body, so grouping and listed matching are unchanged. All touched modules are `server-only`.
- Prompts stay hidden until played: holds. `suggestEntry` still returns one entry's `text` or null.
- Room password gates the room: holds. No route, action, or read path changed.

## Ticket-type checks (Bug)

- Regression record: present (report 7, base 2937be5; 8 new suggest/match rows fail there on their row assertion). Report 9 changed no production code.
- Fix at the cause: yes. `maxEdits` takes the allowance from typed lengths; key distance unchanged.
- Pre-existing tests edited: `fuzzy.test.ts` `maxEdits` and key-row `isClose` tables changed input shape only, expected values unchanged; allowed by the ticket's rule for those tables.

## Mutation record

Hash equal (`bfe0e6f2849915fe`), no acceptance-test report of SCH-079 exists, so rows were checked line by line against report 9's table:

- :38 A1 -> :38 (3/10 gives 2, expected 0). :39 A2 -> :39 (:38 passes with a=3, :39 gets 2). :43 A3 -> :43. :44 M4 -> :44 (:43 still passes under M4). :66 A1 -> :66 (`cat`/`cats` row). :67 A2 -> :67. :81 A1/A3/M1/M2/M4 -> :81. :82 A2 -> :82 (`cat`/`cart` reversed).
- :42 test "follows the typed length, not the key length": claim rows "follows the typed length" (M2 -> :43) and "not the key length" (M4 -> :44; :44 checks typed 8 vs key 7, so it checks the claim). Both rows point at assertions of this test.
- Renamed row :76 "an article is not counted": M5 (article counted) fails :81 on that row.
- Every item printed has a row; no row is empty or points elsewhere.

## Bot reconciliation

- No `reviewBot` block in REPO.md; section skipped.

## Spec checklist

- Key surfaces: `fuzzy.ts` exports keep `editDistance`, `maxEdits`, `isClose`; new `ClosenessForm` and `typedAnswer` are covered by the ticket's On merge line for CONTEXT.md:61.
- Out of scope: thresholds, `normalizeAnswer`, typed-3 fuzziness, M3 design doc, warning copy all untouched.
- No invented constants.
- Naming: `typedAnswer`, `ClosenessForm`, `typedLength` state intent.
- Game rules: closeness and sameness decided server-side only; no client code changed.

## Repo review checklist

- Every diff: no Next.js API, caching, or `"use client"` file touched.
- App UI: not touched; its answer-matching item checked anyway (both comparisons go through the same normalize functions and `isClose`).
- Shared code: no `next.config.ts` change.

## UI inspection

Not run: the diff changes no UI (`src/lib/game/*`, tests, README).

## Non-blocking notes

- `README.md:190`: the rewrapped bullet line is about 168 characters while the paragraph wraps near 100. Renders the same.
- `match.ts`: a group's typed length is its first member's (join order), as the ticket specifies; a group headed by `blu` measures 3 and would not pair with `bleu`, while the reverse join order pairs. Ticket-specified.
- `suggest.ts` `closenessForm` and `match.ts` `formOf` + `GroupHead.typedLength` build the same form two ways; they agree (same two functions on the same text). A shared builder could be a follow-up.
- `normalize.ts:40` `typedAnswer` comment says "without the plural and trailing-e stripping"; it also skips the `ie` -> `y` rewrite, which is part of singularize's plural handling, so the comment holds.
- The M3 design doc Fuzzy section is now untrue; reported by the implementer for the designer.

## Coverage

Reviewed: `README.md`, `src/lib/game/fuzzy.ts`, `fuzzy.test.ts`, `match.ts`, `match.test.ts`, `normalize.ts`, `suggest.ts`, `suggest.test.ts`; the rework delta `42e570f..1bd0484`. Implementer reports 7 and 9 Mutation checks. LESSONS.md has no entries. No acceptance spec added or edited; `e2e/merge-suggestions.spec.ts` untouched and not run. LSP not used.

## Verdict
verdict: APPROVE
tip: 1bd048456e56da0a46427652da72495c0a3b218e
