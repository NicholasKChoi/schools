# SCH-079: Offer a "did you mean" for a one-edit typo of a short answer

- **Type**: Bug
- **Component**: web-app
- **Milestone**: none
- **Priority**: medium
- **Risk**: standard
- **Invariants**: One server-side matching function (Paths `src/**`; the change alters the closeness decision `suggestEntry` and `computeReveal` share, and must stay one function applied identically to every pair); Prompts stay hidden until played (the suggestion still returns only the one entry name); Room password gates the room (Paths `src/lib/**`; no read or auth path changes)
- **Unverified assumptions**: none
- **LOC estimate**: ~50 (a typed-form helper next to `normalizeAnswer` in `src/lib/game/normalize.ts`, the allowance input in `src/lib/game/fuzzy.ts`, and the two call sites in `suggest.ts` and `match.ts`)
- **Depends on**: none
- **On merge**: CONTEXT.md Key surfaces: update the `fuzzy.ts` line to name the closeness exports as merged and say the edit allowance follows the typed length
- **Source**: BACKLOG.md "(standalone bug) A one-edit typo of a short answer gets no did-you-mean suggestion (owner via session, 2026-12-11)"

## Context

With `blue` listed, a player typing `bleu` gets the unlisted-answer warning instead of `bleu -> blue`, and the host gets no merge suggestion for the pair at the reveal. Cause: `singularize` in `src/lib/game/normalize.ts` strips a trailing `e`, so `blue` is keyed `blu` (3 chars), and `maxEdits` in `src/lib/game/fuzzy.ts` allows 0 edits when the shorter key is under 4 chars, so `isClose("bleu", "blu")` is false; the 4-char tolerance the design gives `blue` is lost because closeness measures the key after the suffix stripping shortened it. Tests did not catch it because `fuzzy.test.ts` feeds `isClose` literal keys and no suggest or reveal test uses a word that loses a letter in `singularize`. The same defect affects every answer whose key is shorter than its words (a trailing `s`, `e`, or `ie`) and the same `isClose` call in `closePairs` (`match.ts`), which finds close unlisted groups for the host.

Docs: `README.md` Answer correction (the "At submit" bullets that describe `isClose` and "very short answers are never close")

## Scope

- Fix at the cause. The edit allowance for a pair comes from the answers' typed lengths, not their key lengths; the edit distance is still measured between the two `normalizeAnswer` keys, and the thresholds (0 under 4, 1 for 4 to 7, 2 for 8 or more) do not change.
- Typed length rule: an answer's typed length is the length of its typed form, which is `normalizeAnswer`'s processing without the suffix stripping. The text is folded (accents removed, lower-cased, `&` read as `and`), apostrophes are dropped, and every other non-letter, non-digit character (punctuation, spaces) separates words. A leading `the`/`a`/`an` is dropped when more than one word remains, as `normalizeAnswer` does. The remaining words are joined with no spaces, and `singularize` is not applied. So `Bleu!` and `the bleu` are 4, `the cat` and `Cat!` are 3, and `ice cream` is 8. The pair's allowance comes from the shorter of the two typed lengths. A pair whose shorter typed length is under 4 characters stays not close (`cat`/`bat`, `red`/`rod`, `cat`/`cart`).
- `src/lib/game/normalize.ts`: add the typed form as an export next to `normalizeAnswer`, built from the same `words` and article rule so the two cannot drift. `normalizeAnswer` itself does not change, so grouping and listed-answer matching (`answerKey`, `buildAnswerIndex`) do not change.
- `src/lib/game/fuzzy.ts`: the closeness decision takes the typed lengths (or typed forms) of the pair besides the keys. The implementer picks the signature of `maxEdits`/`isClose`, keeping `editDistance` as is. Update the `maxEdits` doc comment ("Edits allowed between two keys, by the shorter key's length"), which becomes untrue, and add one to `isClose` only if the new signature needs it.
- `suggestEntry` in `src/lib/game/suggest.ts` (its `suggestionTargets` keep each name's and alias's typed length next to its key) and `closePairs` in `src/lib/game/match.ts` (its `GroupHead` carries the typed length of the group's first answer) both call the same closeness decision, so submit-time correction and reveal suggestions agree. Ranking in `suggestEntry` still uses `editDistance` on keys.
- The new rule makes some pairs close that were not close before, and every test below must cover them. Examples: 4-character answers that lose a trailing letter in `singularize` (`cats`/`bats`, `bleu`/`blue`), and pairs that are 8 characters as typed with a 7-character key at key distance 2 (`pinguens`/`penguins`).
- Docs that become untrue:
  - `README.md` Answer correction. The "At submit" bullet's "very short answers are never close" is no longer the whole rule. State it by the answer's typed length (the answer as typed, before plural or trailing-`e` stripping), with no new numbers beyond the existing 4-character floor.
  - The `maxEdits` doc comment in `fuzzy.ts`.
  - `CONTEXT.md` line 61 names the `fuzzy.ts` exports and is in the state dir, so it is handled under On merge.
  - The M3 design doc (the project's M3 design, Fuzzy section: "All three functions take `normalizeAnswer` keys", `maxEdits` by `min(a.length, b.length)`) is also in the state dir. The implementer does not edit it; the report notes it for the designer.
- Existing tests: a test of the changed closeness gets the new expected value, and any other test keeps its assertions. The search found these tests to check:
  - `src/lib/game/fuzzy.test.ts`: the `maxEdits` and `isClose` tables, for example the `shorter key under 4` and `lengths differ, shorter key 3` rows, whose inputs change shape if the signature changes.
  - `src/lib/game/suggest.test.ts`.
  - The `suggestions` table in `src/lib/game/match.test.ts`.
  - `e2e/merge-suggestions.spec.ts`.

  None of them uses a word that `singularize` shortens across the 4- or 8-character step, so none should change its expected result. The implementer lists every test it edits.

**Out of scope:** changing the 4/8 character thresholds; any change to `normalizeAnswer` or to who is grouped or listed; making answers that are 3 characters as typed fuzzy; the M3 design doc edit; the copy of the unlisted-answer warning.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] With `blue` listed, `suggestEntry` returns the entry `blue` for the typed text `bleu`, in either letter case; a test fails at the base (where it returns null).
- [ ] The same pair at the reveal: two unlisted answers `blue` and `bleu` appear as one merge suggestion from `computeReveal`; a test fails at the base.
- [ ] No unrelated short answers collide (respec 1): `suggestEntry` and `computeReveal` give no suggestion for `cat`/`bat` or `red`/`rod`, and none for a 3-character answer against a different 4-character answer (`cat`/`cart`). A test fails if the allowance is taken from the longer typed length of the pair instead of the shorter.
- [ ] Multiword and punctuated answers follow the typed length rule (respec 1): with `blue` listed, `suggestEntry` returns `blue` for `the bleu`, and a test fails at the base. (respec 2) With `cart` listed, `suggestEntry` gives no suggestion for `the cat` or `Cat!` (typed length 3, so no allowance), and that test fails if the leading article or the punctuation is counted in the typed length.
- [ ] Trailing-`s` boundary at 4 typed characters (respec 1): with `bats` listed, `suggestEntry` returns `bats` for `cats`, and two unlisted answers `cats` and `bats` appear as one merge suggestion from `computeReveal`; a test fails at the base, where each key is 3 characters.
- [ ] 8-character boundary (respec 1): a pair that is 8 characters as typed on its shorter side, has a 7-character key, and is at key distance 2 is close. With `penguins` listed, `suggestEntry` returns `penguins` for `pinguens`, and the two as unlisted answers appear as one merge suggestion from `computeReveal`; a test fails at the base, where the 7-character key allows 1 edit.
- [ ] The allowance still follows the typed length for longer words: an answer that singularize shortens within the 4 to 7 band (for example `krillions` against `krillin`) keeps its current result; a test pins the existing `krillion`/`krillin` behavior.
- [ ] A listed name is still never corrected, and an exact alias still wins over a close match (the existing `suggest.test.ts` cases pass unchanged).
- [ ] `README.md` Answer correction no longer states that very short answers are never close without the typed-length qualification, and the `maxEdits` doc comment in `fuzzy.ts` no longer says the allowance is by the shorter key's length (respec 1).
- [ ] Lint, typecheck, and `npm test` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-11

- Underspecified: "typed length" had no rule for multiword, article-led, or punctuated answers. Criterion 3 was vague. The two boundaries where the rule changes results (4 typed characters with a trailing `s`, 8 typed characters with a 7-character key) had no criteria. The `maxEdits` comment and CONTEXT.md's `fuzzy.ts` line were missing from the docs to update.
- Changed: Scope states the typed-form rule (normalizeAnswer's folding and article drop, words joined, no suffix stripping, shorter of the pair) and adds a typed-form export in `normalize.ts`. Criterion 3 now names `cat`/`cart` and the shorter-versus-longer mutation. New criteria cover the multiword case and the two boundaries. The docs criterion covers the `maxEdits` comment, and On merge covers CONTEXT.md.
- Branch work: no implementation exists on `sch-079-short-answer-typo-suggestion` yet; nothing to keep or discard.

## Re-spec 2 - 2026-12-11

- Underspecified: the multiword criterion listed `bat` (3 characters), so counting the article or punctuation still gave allowance 0 and the mutation could not fail.
- Changed: that criterion lists the 4-character answer `cart` for the `the cat` and `Cat!` cases.
- Branch work: no implementation exists yet; nothing to keep or discard.

## Rework 1 - 2026-12-11 (review)

Source: reports/SCH-079-review-8.md; passed tips: none; bounced tip: 42e570f7549ab08fff72bb79896e1538dbbdf20a

### Required fixes

- [ ] SCH-079-implementer-7.md Mutation checks - re-run the mutation check at the final tip for every item `mutation-items.sh <checkout> origin/main` prints (fuzzy.test.ts:38, 39, 42 with its claim rows, 43, 44, 66, 67, 81, 82, at the line numbers of the new tip after the fixes below) and quote the `at` line whose hash matches the final tip's range.
- [ ] src/lib/game/fuzzy.test.ts:76 - rename the row so its name claims only the article: `["an article is not counted", "the cat", "cart", false],`
- [ ] src/lib/game/match.ts:64 - (text) replace the line with exactly `/** Every pair of unlisted groups whose answers are close, each once with a < b, sorted. */`
- [ ] README.md:215 - (text) replace the line with exactly `groups, meaning groups that match no listed entry or alias, whose answers are close by `isClose`. A`
