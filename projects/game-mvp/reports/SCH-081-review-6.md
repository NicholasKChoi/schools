# SCH-081 review 6

Ticket: SCH-081 (Docs, standalone, risk standard). Branch `sch-081-fuzzy-design-doc-typed-length`, with no commits past `origin/main` (`5efcf29`). The deliverable is the uncommitted edit to `projects/game-mvp/design/M3.md` in the state dir (`git -C $FACTORY_DIR diff -- projects/game-mvp/design/M3.md`). I checked it against `src/lib/game/fuzzy.ts`, `normalize.ts`, `suggest.ts` and `match.ts` at `5efcf29` in the scratch `review-sch-081-fuzzy-design-doc-typed-length`.

## Blocking findings

1. `projects/game-mvp/design/M3.md:144` - contract (text) - "`typedAnswer` is `normalizeAnswer` without the plural and trailing-`e` stripping" says that `ie`-to-`y` is the only other step `typedAnswer` would still apply. The code does not match this. `normalizeAnswer` is `contentWords(text).map(singularize).join("")`, and `typedAnswer` is `contentWords(text).join("")` (`normalize.ts:36-43`). So `typedAnswer` drops all of `singularize`, and that includes the `ie` -> `y` rewrite at `normalize.ts:13`. Example: `brie` has the key `bry`. The doc's wording gives a typed form of `bry` (3 characters, 0 edits allowed), but the code's typed form is `brie` (4 characters, 1 edit allowed). This affects any answer ending in `ie`. The design doc is the authority for this contract, so a reader who works out the allowance from it gets a wrong value. Direction: replace that sentence with exactly this:
   "`typedAnswer` is `normalizeAnswer` without its `singularize` step (no trailing-`s` stripping, `ie`-to-`y` rewriting, or trailing-`e` stripping): the same folding and leading-article rule, the words joined."
   Facts the replacement must keep: no plural (trailing-`s`) stripping, no trailing-`e` stripping, same folding, same leading-article rule, words joined. The fact it adds: no `ie`-to-`y`.

2. `projects/game-mvp/design/M3.md:383` - contract (text) - The Defaults Threshold line's "(`typedAnswer`, before plural and trailing-`e` stripping)" has the same gap. The typed length is measured before every `singularize` rewrite, including `ie` -> `y` (`normalize.ts:13`, `fuzzy.ts:27-30` reads `typedLength`). Direction: replace the parenthetical with exactly this:
   "(`typedAnswer`, before `singularize`: no plural, `ie`-to-`y`, or trailing-`e` rewriting)"
   Facts the replacement must keep: the length is `typedAnswer`'s, and it is taken before plural and trailing-`e` stripping. Everything else on the line stays the same ("fuzzy closeness is 0 edits under 4 characters, 1 for 4–7, and 2 for 8 or more, read on the shorter of the two answers' typed lengths", "This was picked over a ratio-based score.").

## Acceptance criteria

1. Fuzzy section states the typed-length allowance, keys for `editDistance`, and unchanged thresholds: **fail**, only because of finding 1. Every other part matches the code. `maxEdits` uses `Math.min(a.typedLength, b.typedLength)` with the same 4/8 cut points (`fuzzy.ts:27-31`). `isClose` is `a.key !== b.key && allowed > 0 && editDistance(a.key, b.key) <= allowed` (`fuzzy.ts:33-36`). `editDistance(a: string, b: string)` (`fuzzy.ts:4`). The description of `typedAnswer` leaves out `ie` -> `y`.
2. No key-type or key-length statement left, samples by typed length, a key shorter than its typed form shown: **pass**. I traced each sample. `krillion`/`krillin`: neither is changed by `singularize`, typed lengths 8 and 7, m=7 (1 edit), d=1, close. `blue`/`bleu`: keys `blu`/`bleu` (`singularize` strips the `e` of `blue`), typed lengths 4 and 4, m=4 (1 edit), d=1, close. By key length min would be 3, so 0 edits. `cat`/`bat`: m=3, 0 edits. A grep of M3.md finds no remaining `min(a.length` or "normalized keys" statement.
3. (respec 1) Module table, Submit correction step 3, `computeReveal` pairs row, and Defaults Threshold line agree with the Fuzzy section: **fail** at the Threshold line's parenthetical (finding 2). The module row, the Submit correction intro, step 3 (`suggest.ts:30-44`: `isClose(typed, form)`, then `editDistance(typed.key, form.key)`, strict `<` so ties go to the lower index and the name before an alias), and the pairs row (`match.ts:65-83`, `formOf` from `GroupHead.normalized`/`typedLength`, set from the first member at `match.ts:100-106`) all match.
4. Every name used exists with that signature: **pass**. `ClosenessForm = { key: string; typedLength: number }` (`fuzzy.ts:24`), `editDistance(a, b)`, `maxEdits(a, b)`, `isClose(a, b)`, `typedAnswer(text)` (`normalize.ts:41`), `suggestEntry(prompt, text): string | null` (`suggest.ts:30`), `computeReveal`. All are exported at `5efcf29`.
5. Only design docs change: **pass**. `git diff origin/main...HEAD` in the code repo is empty. In the state dir the edit touches only `design/M3.md` (the other modified state files are the manager's, not this deliverable).
6. No INVARIANTS.md regressions: **pass** (see below).

## Invariants touched

- One server-side matching function: holds. The text describes server-only `fuzzy.ts` and gives no client any comparison role.
- Room password gates the room: holds. No access path is described or changed.
- Prompts stay hidden until played: holds. The Submit correction text still returns only the single entry `text`.
- No answer shown before the reveal: not affected.

spec-checklist: Contracts (the names match CONTEXT.md Key surfaces line 61: `ClosenessForm`, "the edit allowance follows the shorter typed length"), Scope (nothing from Out of scope; no constant invented, since the thresholds are the code's), Naming: all hold. The Game rules items have Paths `src/**`, and no source is touched.

## Bot reconciliation

REPO.md has no `reviewBot` block, so I skipped this section.

## Non-blocking notes

- `M3.md:160-161` (unchanged steps 1 and 2): the diff now defines `n` as a `ClosenessForm`, but "`n` equals the normalized `text`" and "`n` equals a normalized alias" still compare it to a string. The code compares `typed.key` (`suggest.ts:33-34`). "`n`'s key equals ..." would be more exact. A reader can still infer the meaning, so this is not blocking.
- `M3.md:151`: the `newyrok`/`newyork` sample states no allowance at all. It is not a key-length statement, so criterion 2 still holds. "(typed lengths 7 and 7, m=7, swap d=1)" would match the other samples.
- Out of scope (code): the doc comment on `typedAnswer` at `src/lib/game/normalize.ts:40` ("without the plural and trailing-e stripping") has the same `ie`-to-`y` gap as finding 1. It is a BACKLOG candidate for a code ticket. This Docs ticket cannot touch it.
- `plans/M3-20261127.md` still states the old key-based rule (the docs report notes this). It is a plan, not a design doc, so it is outside this ticket's scope.

## Coverage

- Reviewed: the whole `design/M3.md` diff; `fuzzy.ts`, `normalize.ts`, `suggest.ts`, and `match.ts` (`closePairs`, `computeReveal` heads) at `5efcf29`. I also grepped the design docs and CONTEXT.md for leftover statements of the rule. Only M3.md has them in design, and CONTEXT.md line 61 already states the typed-length rule.
- Not run: `commands.lint`, because the code repo diff is empty and lint does not cover Markdown in the state dir. Mutation-record check (`mutation-items.sh`): not applicable, since this is a Docs ticket with no tests and no implementer report. UI inspection: no UI change. LESSONS.md has no entries that apply. REPO.md's Review checklist "Every diff" steps (Next.js APIs, Suspense, `"use client"` imports) do not apply to a docs-only diff.

## Required fixes

- [ ] projects/game-mvp/design/M3.md:144 - (text) Replace the sentence "`typedAnswer` is `normalizeAnswer` without the plural and trailing-`e` stripping: the same folding and leading-article rule, the words joined." with:
  "`typedAnswer` is `normalizeAnswer` without its `singularize` step (no trailing-`s` stripping, `ie`-to-`y` rewriting, or trailing-`e` stripping): the same folding and leading-article rule, the words joined."
- [ ] projects/game-mvp/design/M3.md:383 - (text) In the Threshold line, replace "(`typedAnswer`, before plural and trailing-`e` stripping)" with:
  "(`typedAnswer`, before `singularize`: no plural, `ie`-to-`y`, or trailing-`e` rewriting)"

## Verdict
verdict: REQUEST_CHANGES
tip: 5efcf29ebc6feb07318ad47a0ddc04dad473f9ef
text-only: yes
