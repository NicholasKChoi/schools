# SCH-079 review 8

- Branch: sch-079-short-answer-typo-suggestion, tip 42e570f7549ab08fff72bb79896e1538dbbdf20a, one commit on origin/main (2937be5).
- Full review (first review, not delta mode). Scratch: `worktrees/review-sch-079-short-answer-typo-suggestion` (removed after).
- Ticket type Bug, risk standard.

## Blocking findings

1. `SCH-079-implementer-7.md` Mutation checks - test - stale record. `mutation-items.sh <checkout> origin/main` at the tip prints `at 42e570f7549ab08fff72bb79896e1538dbbdf20a 39f74623a29254ff`; the report's table was recorded at `at 352c7c8fc8ef7f744c4cf2a2666c0d225d6bb8ae 440c422a4097f2dd`. The report itself says test files changed after the table's run (two `match.test.ts` rows added, an `isClose` row deleted, lines 82/83 renumbered to 81/82). No acceptance-test report of SCH-079 exists, so the hash comparison applies and the difference is one blocking finding; rows were not checked line by line. Direction: re-run the mutation check at the final tip for every item `mutation-items.sh` prints (fuzzy.test.ts:38, 39, 42 and its claim rows, 43, 44, 66, 67, 81, 82) and quote the `at` line whose hash matches the tip's range.

2. `src/lib/game/fuzzy.test.ts:76` - test - the row name `an article and punctuation are not counted` claims a punctuation check its input `"the cat"` does not make: the input holds no punctuation, only an article and a space. A `typedAnswer` that kept punctuation characters (but dropped the article) gives `cat` = 3 for this input and the row still passes. The punctuation claim is already checked by the next row (`a typed 3 with punctuation`, `Cat!`/`cart`, line 77). Direction: rename the row so its name claims only what it checks: `["an article is not counted", "the cat", "cart", false],`.

3. `src/lib/game/match.ts:64` - contract (text) - the `closePairs` doc comment still reads "Every pair of unlisted groups whose normalized answers are close". Closeness now takes each group's typed length besides its normalized key (`formOf`, line 70; `isClose`), so `bleu`/`blue` (keys `bleu`/`blu`) is a pair here although the normalized answers alone allow 0 edits; the comment states the exact key-only model the bug came from. The implementer's Doc claims list says this comment was changed to "whose answers are close", but the change is not at the tip. Direction: replace the line with exactly
   `/** Every pair of unlisted groups whose answers are close, each once with a < b, sorted. */`
   Facts kept: every pair, unlisted groups, each once with a < b, sorted.

4. `README.md:215` - contract (text) - the At the reveal paragraph says the reveal records pairs of unlisted groups "whose normalized answers are close", the same key-only statement as finding 3, now contradicted by `closePairs` passing typed lengths to `isClose`. Direction: replace line 215 with exactly
   `groups, meaning groups that match no listed entry or alias, whose answers are close by `isClose`. A`
   Facts kept: pairs are of unlisted groups; "unlisted" means matching no listed entry or alias; the sentence that follows ("A listed group is never in a pair.") is untouched.

## Acceptance criteria

1. `bleu` -> `blue`, either case: pass. `suggest.test.ts` rows `a typed 4 that keys to 3` and `..., in capitals` (`BLEU`); the implementer's base run records both failing at 2937be5 on the row assertion.
2. `blue`/`bleu` merge suggestion from `computeReveal`: pass. `match.test.ts` row `a typed 4 pair that keys to 3`; recorded failing at base.
3. No unrelated short collisions; fails under the longer typed length: pass. `suggest.test.ts` and `match.test.ts` rows for `cat`/`bat`, `red`/`rod`, `cat`/`cart`. Traced: with `Math.max`, `cat`/`cart` gets allowance 1 and key distance 1, so the `cart` rows go to a suggestion and fail.
4. Multiword and punctuated answers: pass. `the bleu` -> `blue` (`suggest.test.ts`), fails at base (keys `bleu`/`blu`, shorter 3). `the cat` and `Cat!` against `cart` return null; traced: counting the article gives `thecat` = 6, counting raw text gives `Cat!` = 4, both give allowance 1 at key distance 1, so both rows fail under those implementations.
5. `cats`/`bats` at 4 typed characters: pass. Suggest row and reveal row; keys `cat`/`bat` at base, recorded failing.
6. 8-character boundary: pass. `pinguens`/`penguins`: keys `pinguen`/`penguin` (7), key distance 2, typed 8 gives 2 edits. Suggest and reveal rows, recorded failing at base.
7. `krillions`/`krillin` pinned: pass. Typed 9/7, shorter 7, 1 edit; same result at base (keys 8/7). Rows in suggest, match, and fuzzy tests.
8. Listed name never corrected, exact alias wins: pass. No existing `suggest.test.ts` row was edited (diff adds rows only) and the suite passes.
9. README and `maxEdits` comment: pass. README:188-190 now states the tolerance by typed length with only the 4-character floor; `fuzzy.ts:26` comment states the typed-length rule and is true of lines 27-30. (README:215 and match.ts:64 are findings 3 and 4, outside this criterion's named text.)
10. Lint, typecheck, `npm test`: pass. Run here: `npm run lint` and `npm run typecheck` clean; `npm test` 66 files, 2057 passed, 63 skipped (Redis, environmental per REPO.md).
11. No INVARIANTS.md regressions: pass (below).

## Invariants

- One server-side matching function: holds. `isClose` is the one closeness decision; both call sites (`suggest.ts:38`, `match.ts:77`) pass forms built from `normalizeAnswer(text)` and `typedAnswer(text).length` of the same text. `normalizeAnswer`, `answerKey`, and `buildAnswerIndex` are unchanged (`normalizeAnswer` is `contentWords(...).map(singularize).join("")`, identical to the old body). All files are `server-only`.
- Prompts stay hidden until played: holds. `suggestEntry` still returns one entry's `text` or null.
- Room password gates the room: holds. No route, action, or read path changed.
- No answer shown before the reveal: not touched (no `src/app/**` or `src/components/**` change).

## Ticket-type checks (Bug)

- Regression record: present. Base SHA 2937be5, test files copied to a base scratch, 8 failures, each on the row assertion of the missing suggestion. `fuzzy.test.ts` excluded because its calls do not compile against the base signature; acceptable since the suggest and match rows cover every criterion that must fail at base.
- Fix at the cause: yes. The allowance now comes from the typed length in `maxEdits` (`fuzzy.ts:28`), the cause the ticket's Context names; key distance is unchanged.
- Pre-existing tests edited: `fuzzy.test.ts` `maxEdits` and key-row `isClose` tables changed input shape only, expected values unchanged; allowed by the ticket's "inputs change shape if the signature changes". No other existing assertion changed.

## Mutation record

- `mutation-items.sh` over `origin/main..HEAD`: 9 items, all in `fuzzy.test.ts` (38, 39, 42 test, 43, 44, 66, 67, 81, 82). Hash differs from the record (finding 1), so rows were not checked line by line.

## Bot reconciliation

- No `reviewBot` block in REPO.md; section skipped.

## Spec checklist

- Key surfaces: `fuzzy.ts` exports keep the names `editDistance`, `maxEdits`, `isClose`; new `ClosenessForm` type and `typedAnswer` are handled by the ticket's On merge line for CONTEXT.md.
- Out of scope: nothing from CONTEXT.md, PROJECT.md, or the ticket's Out of scope (thresholds, `normalizeAnswer`, typed-3 fuzziness, M3 design doc, warning copy) is changed.
- No invented constants: thresholds 4 and 8 are unchanged.
- Naming: `typedAnswer`, `ClosenessForm`, `typedLength` state intent.
- Game rules: every sameness/closeness decision goes through `isClose`/`normalizeAnswer` on the server; no client code changed.

## Repo review checklist

- Every diff: no Next.js API, caching, or `"use client"` file touched.
- App UI: not touched. Its answer-matching item checked anyway: both closeness comparisons build forms through the same two normalize functions.
- Shared code: no `next.config.ts` change.

## UI inspection

Not run: the diff changes no UI (only `src/lib/game/*`, tests, README).

## Non-blocking notes

- `README.md:190`: the rewrapped bullet line is 168 characters while the paragraph wraps near 100. Renders the same; rewrap when touching findings 3/4.
- `match.ts:105`: a group's typed length is its first member's (join order), as the ticket specifies. A group whose first member is `blu` and later member `blue` measures 3 typed characters, so `bleu` would not pair with it, while the reverse join order pairs. Ticket-specified, noted for awareness.
- `suggest.ts:10` builds forms with a local `closenessForm(text)`, while `match.ts` assembles the same form from `GroupHead` fields. Both read `normalizeAnswer` and `typedAnswer` of the same text, so they agree; a shared builder would be a follow-up, not required.
- The M3 design doc Fuzzy section is now untrue; the implementer reported it for the designer.

## Coverage

Reviewed: `README.md`, `src/lib/game/fuzzy.ts`, `fuzzy.test.ts`, `match.ts`, `match.test.ts`, `normalize.ts`, `suggest.ts`, `suggest.test.ts`; caller `src/lib/game/service.ts:393` (`suggestEntry`, signature unchanged). Sibling comparison: `suggest.ts`/`match.ts` against each other and `normalize.ts:readableAnswer` doc style. LESSONS.md has no entries. No acceptance spec was added or edited, so no implementer spec run to check; `e2e/merge-suggestions.spec.ts` untouched and not run (acceptance-test's).

## Required fixes

- [ ] SCH-079-implementer-7.md Mutation checks - re-run the mutation check at the final tip for every item `mutation-items.sh <checkout> origin/main` prints (fuzzy.test.ts:38, 39, 42 with its claim rows, 43, 44, 66, 67, 81, 82, at the line numbers of the new tip after the fixes below) and quote the `at` line whose hash matches the final tip's range.
- [ ] src/lib/game/fuzzy.test.ts:76 - rename the row so its name claims only the article: `["an article is not counted", "the cat", "cart", false],`
- [ ] src/lib/game/match.ts:64 - (text) replace the line with exactly `/** Every pair of unlisted groups whose answers are close, each once with a < b, sorted. */`
- [ ] README.md:215 - (text) replace the line with exactly `groups, meaning groups that match no listed entry or alias, whose answers are close by `isClose`. A`

## Verdict
verdict: REQUEST_CHANGES
tip: 42e570f7549ab08fff72bb79896e1538dbbdf20a
text-only: no
