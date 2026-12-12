# SCH-081 review 7 (delta, text-only rework)

Both Required fixes of review-6 were applied verbatim.

- design/M3.md:144: the sentence reads "`typedAnswer` is `normalizeAnswer` without its `singularize` step (no trailing-`s` stripping, `ie`-to-`y` rewriting, or trailing-`e` stripping): the same folding and leading-article rule, the words joined." This matches the replacement text exactly. Code check against origin/main normalize.ts: `singularize` strips a trailing `s` (not `ss`), rewrites `ie` to `y`, and strips a trailing `e`. `typedAnswer` is `contentWords(text).join("")`, so it uses the same folding and leading-article rule with the words joined. True.
- design/M3.md:383: the Threshold line reads "(`typedAnswer`, before `singularize`: no plural, `ie`-to-`y`, or trailing-`e` rewriting)". This matches the replacement text exactly and is true of the code.

The diff touches nothing beyond the earlier-reviewed content. The facts the two sentences already stated are kept: the same folding and leading-article rule, the words joined, and the 0/1/2 thresholds.

Acceptance criteria: the fixes touch no criterion, and none are re-checked in this delta. Invariants: none touched. No code, lint, or bot checks apply to a text-only delta.

## Verdict
verdict: APPROVE
tip: 5efcf29ebc6feb07318ad47a0ddc04dad473f9ef
