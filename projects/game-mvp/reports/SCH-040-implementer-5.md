# SCH-040 implementer report (5)

- Ticket: SCH-040, branch `sch-040-aliases-and-fuzzy-closeness`, tip `3cdebd4a008a3ec16f722f7351a4596619f68009` (one commit on `origin/main` 8f6681c).
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-040-aliases-and-fuzzy-closeness`
- Status: needs_review

## Files touched
- `src/lib/game/types.ts`: `AcceptedAnswer` gains optional `aliases`.
- `src/lib/game/limits.ts`: `MAX_PROMPTS` 7, `MAX_ACCEPTED_PER_PROMPT` 250, new `MAX_ALIASES_PER_ENTRY` 5.
- `src/lib/game/schemas.ts`: exported `AcceptedAnswerSchema` (`answerForm` refuses `|`), `PromptSchema.answers` uses it.
- `src/lib/game/parse-answer-lines.ts`: alias-aware `parseAnswerLines` (doc comment rewritten), new `formatAnswerLines`.
- `src/lib/game/match.ts`: `buildAnswerIndex` maps name then aliases per entry, first wins; `AnswerIndex` doc updated.
- `src/lib/game/fuzzy.ts` (new, server-only): `editDistance`, `maxEdits`, `isClose`.
- `src/components/create-room-form.tsx`: `toDrafts` uses `formatAnswerLines`; label reworded; `describeIssue` delegates answer issues to `describeAnswerIssue` (alias-count, `|`, too-long, entry-count messages, naming the entry).
- Tests: `fuzzy.test.ts` (new), `match.test.ts`, `schemas.test.ts`, `parse-answer-lines.test.ts`, `server-only-boundary.test.ts`, `create-room-form.test.tsx`.

## Tests run
- Full `npm test` at the final tip: 37 files passed, 1298 passed, 58 skipped (pre-existing skips), 0 failed.
- Invariants encoded: first-wins across entries for names and aliases, aliases group with the entry and school, alias-less prompts group as before, schema rejects `|`/empty/over-long alias/6th alias and keeps aliases through the parse, format/parse round trip, fuzzy thresholds (4, 8), swap cost 1, form payload omits `aliases` when empty.
- No acceptance spec file added or edited.

## Pre-existing tests edited
- `parse-answer-lines.test.ts`: table now compares to `AcceptedAnswer[]` (`{text}` objects); row "other separators kept as text" no longer contains `|` (now splits). Rule: test of changed behavior.
- `create-room-form.test.tsx`: `answersLabel` helper has the new label; test "is labeled optional and not used yet" became "is labeled optional and names the | alias separator" (asserts `|`, no "not used yet"). Rule: test of changed behavior. The payload test's `["text"]` key assertion is untouched.
- `server-only-boundary.test.ts`: `src/lib/game/fuzzy` added to `SERVER_ONLY_MODULES`.
- `schemas.test.ts` and "disables Add prompt at MAX_PROMPTS": untouched (they read the constants).

## Doc claims
- `parse-answer-lines.ts:parseAnswerLines`: "One accepted entry per line, trimmed with inner whitespace collapsed. `|` splits a line into the entry name (first non-empty part) and its aliases; empty parts are dropped and a line with no part is skipped." True per the parser and its table.
- `match.ts:AnswerIndex`: "Normalized entry name or alias to the lowest entry index that lists it." True per `buildAnswerIndex` and the first-wins rows.
- `fuzzy.ts:editDistance`: "Optimal-string-alignment distance: insert, delete, substitute or swap adjacent characters, each cost 1." The `ca`/`abc` row (3, not Damerau's 2) pins OSA.
- `fuzzy.ts:maxEdits`: "Edits allowed between two keys, by the shorter key's length."
- Form label: "Prompt N accepted answers, one per line (optional); separate aliases with |".

## Pinned outputs
None the ticket asked to pin from an engine. `limits match the design values` pins 7, 250, 5 as the ticket requires.

## Mutation checks
All in scratch `mutate-SCH-040` (provisioned with `npm ci` using a scratchpad npm cache, since `~/.npm/_cacache` is read-only in the sandbox). Each break reset with `git checkout -- <file>` and `git diff --exit-code`. Scratch removed afterwards.
tree-record output: before (clean listing) `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`; after, same listing and hash. Note: after taking the before record I deleted two dead rows (below) and amended the commit, so the tracked state differs from the scratch only in those rows; the tree is clean both times, so the uncommitted-state hash is identical.

- `fuzzy.ts`: swap cost 2 (fails `newyrok`/`newyork` rows and `ab`/`ba`); swap disabled; drop `a !== b` (fails equal-keys row); thresholds 4 to 5 and 4 to 3, 8 to 9 and 8 to 7 (each fails the maxEdits rows and the matching isClose rows at the boundary); `<=` to `<`; 8+ allows 3, 2, 1, 0; 4-7 allows 2; `max` instead of `min` (the rejected alternative to the shorter-key rule); always 2; isClose ignores distance (fails `ohio`/`iowa`); substitution cost 2; init row/column; delete cost 0; cost always 1; full Damerau-Levenshtein instead of OSA (fails only `ca`/`abc`).
- `parse-answer-lines.ts`: no filter of empty parts; aliases key always present; no `|` split; empty line kept; no trim; no inner collapse; extra separators `/`, `=`, `,;` (each fails its own "kept as text" row); line dedupe; alias dedupe and cap 5 (rejected alternatives to keep-as-typed; fail their rows); LF-only split with space-only trimming (fails both CRLF rows; a plain `split("\n")` is equivalent because trim removes `\r`); format separator `|`, `\r\n`, ` |`, aliases dropped.
- `match.ts`: aliases ignored; later entry wins; aliases before name; names of all entries first, then all aliases (the rejected alternative to entry-order first-wins; fails the cross-entry rows); empty-form skip dropped; everything groups (fails "alias and unrelated unlisted do not group"); raw-text key for unlisted (fails "as before"); schooled threshold 2.
- `schemas.ts`: no `|` refine; aliases without the refine; alias cap +1, -1, none; alias length uncapped, cap -1; aliases stripped; empty/untrimmed alias allowed; name uncapped; entries and prompts cap +1 and -1; `.min(1)` on aliases; aliases required.
- `limits.ts`: each of the three constants changed (fails the named design-values test).
- `fuzzy.ts` without `import "server-only"`: fails `src/lib/game/fuzzy starts with import "server-only"`.
- `create-room-form.tsx`: `toDrafts` names only and with another separator; payload drops aliases; alias-count branch removed; message names first entry; entry-count branch removed; label keeps "not used yet"; label drops `|`; Add-prompt cap `>`; too-long message replaced by the alias-count message. Schema alias cap -1 fails "accepts exactly the maximum number of aliases".
- Deleted after checks (no break could fail them): `fuzzy.test.ts` row `"" / "" = 0`; `match.test.ts` rows "an alias equal to its own name maps once" and "empty aliases list like none".
- Breaks that did not fail, not counted as checks: dropping `allowed > 0` in `isClose` (redundant once `a !== b`, kept to match the design's formula exactly); hardcoding `5` for the alias message (same value as the constant); removing `fuzzy` from the boundary list (the data entry itself, the item that fails is the per-module row under the `import` break).

## Codegen, build, lint
- codegen: not set. `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`: pass.

## Invariant check
- One server-side matching function: aliases go through `buildAnswerIndex`/`answerKey` only; the form and parser do not compare answers. Upheld.
- Room password gates / Prompts hidden / No answer before reveal: no route, view, or payload changed. Upheld.
- `fuzzy.ts` is server-only and listed in the boundary test; no client imports it.

## Unverified assumptions added
None.

## Out-of-scope / notes
- `describeAnswerIssue`'s `|` branch (the form cannot produce a `|`, the parser splits on it) has no test: `describeIssue` is not exported and no UI input reaches it. It is covered by lint/type only.
- Spec-gate note handled: `describeAnswerIssue` re-parses the answers text to get the entry name (`parseAnswerLines(answersText)[answerIndex]`), the same parse the submit used, so indexes align.
- The normalizer strips a trailing plural `s`, so alias `Big Apples` normalizes to `bigappl`; tests use `Gotham` to avoid it.
