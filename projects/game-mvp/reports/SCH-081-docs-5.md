# SCH-081 docs report

- Ticket: SCH-081. Branch: `sch-081-fuzzy-design-doc-typed-length`. Tip: `5efcf29ebc6feb07318ad47a0ddc04dad473f9ef` (the origin/main base; the branch holds no new commit).
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-081-fuzzy-design-doc-typed-length`
- Important: `design/M3.md` lives in the state dir, not the code repo. I edited it in place at `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/design/M3.md` (uncommitted there; the state commit tracks it). The code checkout has no diff, which satisfies "no source, test, or README file is in the diff". The manager must commit the state change.

## Docs touched

- `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/design/M3.md`: module table row, Fuzzy section, Submit correction intro and step 3, `computeReveal` pairs row, Defaults Threshold line, M3.3 task-table surface list.

## Doc claims

- Module table: "closeness of two answers" with exports `ClosenessForm`, `editDistance(a, b)`, `maxEdits(a, b)`, `isClose(a, b)`. `fuzzy.ts` exports `ClosenessForm`, `editDistance`, `maxEdits`, `isClose`.
- "`editDistance` takes two `normalizeAnswer` keys. `maxEdits` and `isClose` take `ClosenessForm`s: `{ key, typedLength }`..." `fuzzy.ts:editDistance(a: string, b: string)`, `fuzzy.ts:ClosenessForm`, `fuzzy.ts:maxEdits`, `fuzzy.ts:isClose`.
- "`typedAnswer` is `normalizeAnswer` without the plural and trailing-`e` stripping: the same folding and leading-article rule, the words joined." `normalize.ts:typedAnswer` is `contentWords(text).join("")`. `normalizeAnswer` is `contentWords(text).map(singularize).join("")`. `singularize` strips a trailing `s` and `e`.
- "an answer whose key is shorter than what the player typed (`blue` has the key `blu`) is not held to the shorter key." `normalize.ts:singularize` turns `blue` into `blu`. `fuzzy.ts:maxEdits` reads `typedLength`.
- "`maxEdits(a, b)` uses `m = min(a.typedLength, b.typedLength)`. It is 0 when `m < 4`, 1 when `4 <= m <= 7`, and 2 when `m >= 8`." `fuzzy.ts:maxEdits`.
- "`isClose(a, b)` is `a.key !== b.key && maxEdits(a, b) > 0 && editDistance(a.key, b.key) <= maxEdits(a, b)`: the allowance comes from the typed lengths, the distance from the keys." `fuzzy.ts:isClose`.
- Samples: `krillion`/`krillin` (typed lengths 8 and 7, m=7, d=1). Both keys equal the typed text (no trailing `s` or `e`). `blue`/`bleu` (keys `blu`/`bleu`, typed lengths 4 and 4, m=4, d=1; "by key length (3) it would be allowed no edits"). `cat`/`bat` (typed lengths 3 and 3, m=3). I traced these by hand from `singularize`, `typedAnswer` and `maxEdits`. I ran no code.
- Submit correction intro: `n` is the typed answer's `ClosenessForm`, each entry form is a `ClosenessForm`, and forms with an empty key are skipped. `suggest.ts:closenessForm`, `suggestionTargets` (filters `form.key !== ""`).
- Step 3: "`isClose(n, f)` (typed lengths set the allowance, keys the distance): the entry with the smallest `editDistance` between keys." `suggest.ts:suggestEntry` calls `isClose(typed, form)` and `editDistance(typed.key, form.key)`.
- `computeReveal` pairs row: "whose `ClosenessForm`s (normalized key and typed length of each group's first answer) are `isClose`". `match.ts:closePairs` and `formOf`, with `GroupHead.typedLength` set from the first member (`typedAnswer(text).length`).
- Defaults Threshold: "...read on the shorter of the two answers' typed lengths (`typedAnswer`, before plural and trailing-`e` stripping)." `fuzzy.ts:maxEdits`.
- M3.3 row surface list adds `ClosenessForm`, `typedAnswer`. Both are exported at the merged code.

## Removed claims

- "All three functions take `normalizeAnswer` keys." `maxEdits` and `isClose` take `ClosenessForm`s (`fuzzy.ts`).
- `m = min(a.length, b.length)` and the key-based `isClose` formula. `fuzzy.ts` uses `typedLength`.
- "closeness of two normalized keys" in the module table, "whose normalized keys are `isClose`", and "(normalized)" in the Threshold line. All restated above.

## Checked, no change

- Extension-points row "tuning closeness": `maxEdits` is still the only threshold (`fuzzy.ts`).
- Search of the design docs (M1 to M7) and CONTEXT.md for `maxEdits`, `isClose`, `min(a.length`, "key length", "normalized keys", "very short": only M3.md matched in design. CONTEXT.md matched in the first search; I did not edit it, since its `fuzzy.ts` line is SCH-079's On merge. `plans/M3-20261127.md` also matches; it is a plan, not a design doc, and I left it.

## CONTEXT.md Design docs rows

None to add or change (no doc moved or renamed).

## Checks

- Lint, codegen, and links: not run. `commands.codegen` is empty. The change is Markdown in the state dir, which `npm run lint` does not cover. I added no relative links.
- Code checkout `git status`: clean.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: 5efcf29ebc6feb07318ad47a0ddc04dad473f9ef
