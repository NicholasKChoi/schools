# SCH-005 implementer report (6)

- Ticket: SCH-005, Add answer normalization and the one matching function
- Branch: `sch-005-answer-matching` (base `origin/main` at 93a2e02, which contains SCH-004)
- Tip: `50ec6bc27d79cd2cd4e8d6edeb4a0e81fd35df30` (one commit)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-005-answer-matching`
- Own-commit check: skipped. The checkout did not exist before the `checkout.sh task` call.

## Files touched

- `src/lib/game/normalize.ts` (new, 30 lines): `import "server-only"`, then `normalizeAnswer` with the design's 9 steps.
- `src/lib/game/match.ts` (new, 85 lines): `import "server-only"`, then `AnswerIndex` (`ReadonlyMap<string, number>`), `RevealInput`, `buildAnswerIndex`, `answerKey`, `computeReveal`.
- `src/lib/game/normalize.test.ts` (new): the sample table, a table with one row per step, the non-match table, and the repeat/interleave test.
- `src/lib/game/match.test.ts` (new): tables for `buildAnswerIndex`, `answerKey`, and equal keys, the `computeReveal` table, and tests for ordering, display text, ghost ids, and leaks.
- `src/lib/game/server-only-boundary.test.ts` (new): checks that each module's first statement is `import "server-only"`, has a client-import checker with its own row table, and scans `src/**/*.{ts,tsx}` on disk.

Business logic is about 115 lines, close to the 110 estimate.

## Tests

`npm test`: 8 files and 158 tests, all passed. The three new files hold 49 tests: 16 in normalize, 22 in match, 11 in the boundary test.

Invariants the tests encode:
- **Normalization:** the step order is checked by these rows:
  - apostrophe is removed before punctuation becomes a space
  - `&` becomes ` and ` before punctuation is stripped
  - the article rule applies only when 2+ words remain, and only to the first word
  - singularization applies to words of 3+ characters, measured before any suffix step
  - the suffix steps run in the order `s`, `ie`, `e`
  - NFKD compatibility folding
  - `\p{L}` and `\p{N}` survive
- **Determinism:** repeated and interleaved calls return the same result. The documented non-matches stay non-matches.
- **Matching:**
  - The index keeps the lower index and skips `""`.
  - `answerKey` normalizes exactly once, on both the text and the list side (`Bus`/`Buses` in both directions).
  - `answerKey` is total: `?!` gives `n:`.
  - Equal normalized texts get the same key whether listed or not.
- **Reveal:**
  - Group numbering follows first appearance in join order.
  - Entry order: schooled entries by group, then join order within a group; then answered unschooled entries; then no-answer entries.
  - An unschooled answer still gets a group number, and that number is not reused.
  - Answers that normalize to `""` form an ordinary schooled group.
  - Display text is trimmed with inner whitespace collapsed.
  - The input is not mutated.
  - Answers from ids not in the round are ignored.
  - No key or accepted-answer text appears in the result. The prompt lists `Lhotse` and `K2`, which no player gave, and players give `Kilimanjaro`, which is not on the list.
- **Server-only boundary:** both modules start with the marker, and no `"use client"` file imports either module by alias or relative path, including `export ... from`.

No acceptance spec was added or edited (`acceptanceHarness` is empty).

## Pre-existing tests edited

None.

## Doc claims

- `match.ts:AnswerIndex`: "Normalized accepted-answer text to the lowest list index that normalizes to it."
  - `buildAnswerIndex` sets only when `!index.has(normalized)`, iterating in list order, and skips `""`.
- `match.ts:RevealInput.players`: "The round's players in join order." This is the caller's contract. `computeReveal` uses `input.players` in the order given.
- `match.ts:RevealInput.answers`: "Player id to the stored answer text." This matches the field type and `storedAnswer`.
- `match.ts:computeReveal`: "The sort is stable, so members of a group stay in join order."
  - `Array.prototype.sort` has been required to be stable since ES2019. The input to the sort is `entries`, which is in `input.players` order.
- `server-only-boundary.test.ts` top comment: "Vitest aliases "server-only" to a stub, so only this test notices a dropped marker or a client import."
  - The alias is in `vitest.config.mts`.
  - Lint does not check these files: the `eslint.config.mjs` file list names only the shared modules.
  - "Only" holds inside the unit-test gates. `next build` would also reject a client bundle that pulls in the real `server-only` package, which is why the ticket scopes the claim to test/lint/typecheck.
- Commit message: the body describes the two modules and the boundary test. It contains no ids.

## Pinned outputs

None beyond the design's samples. These step rows pin values derived from the design rules:
- `"The"` gives `"th"`: a lone article is kept, then `e` is dropped.
- `"Beauty and the Beast"` gives `"beautyandthbeast"`.
- `"Yes"` gives `"y"`.
- `"Us"` gives `"us"`.

## Mutation checks

All breaks ran in the scratch checkout `mutate-SCH-005`, created by `checkout.sh scratch ... mutate-SCH-005 sch-005-answer-matching sch-005-answer-matching`.
- **Provisioning:** `npm ci`, run through `run.sh`. There is no codegen and no acceptanceSetup.
- **Copying:** none needed. The task checkout was clean and committed, so the scratch held the same tree.
- **Driver:** `/tmp/claude-1000/sch005/mutate.py`. It applies one break, runs `npx vitest run <file> --reporter=json`, then runs `git checkout -- <file>`, `git diff --exit-code`, and an empty `git status --porcelain` before the next break. No reset failed.
- **Baseline:** a run after all the breaks showed 0 failures.

**tree-record:** before the scratch was created, the status listing was empty and the content was `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. After the scratch was removed, the listing was empty and the hash was `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. They match.

The scratch was created twice. I edited `match.test.ts` after the first creation (I deleted a `buildAnswerIndex` "empty list" row that no plausible break could fail, and moved the JSON leak check before `toEqual` so each assertion has its own break). So I amended the commit, removed the first scratch with no breaks run in it, took the record again (same hash), and created a fresh scratch.

| break (file:line) | item it covers | failing assertion |
|---|---|---|
| N1 drop `e` rule (normalize.ts:14) | sample "leading article and plural" (Beatles), sample "es plural" (Shoes) | `expected 'beatle' to be 'beatl'`, `expected 'shoe' to be 'sho'` |
| N2 join with `" "` (normalize.ts:29) | sample "hyphen as a word break" | `expected 'spider man' to be 'spiderman'` |
| N3 keep combining marks (normalize.ts:21) | sample "accent folded" | `expected 'pokmon' to be 'pokemon'` |
| N4 no `ss` guard (normalize.ts:12) | sample "trailing ss kept" | `expected 'glas' to be 'glass'` |
| N5 no `ie` rule (normalize.ts:13) | sample "ies to y" (also the s-then-ie order) | `expected 'cherri' to be 'cherry'` |
| N6 apostrophe to space, the rejected alternative (normalize.ts:24) | sample "apostrophe removed, not spaced" | `expected 'macys' to be 'macy'` |
| N7 `&` replaced after punctuation strip, the rejected order (normalize.ts:23) | sample "ampersand to and" | `expected 'rockroll' to be 'rockandroll'` |
| N8 no punctuation-to-space step (normalize.ts:25) | sample "punctuation only" | `expected '?!' to be ''` |
| N9 article dropped even from a single word (normalize.ts:28) | "a lone article is kept" | `expected '' to be 'th'` |
| N10 articles dropped anywhere (normalize.ts:28) | "an inner article is kept" | `expected 'beautyandbeast' to be 'beautyandthbeast'` |
| N11 singularize from 2 chars (normalize.ts:7) | "a 2-character word ending in s is unchanged" | `expected 'u' to be 'us'` |
| N12 length measured at each suffix step, the rejected alternative (normalize.ts:13) | "length is measured before singularizing" | `expected 'ye' to be 'y'` |
| N13 NFD instead of NFKD (normalize.ts:20) | "a compatibility character folds" | `expected 'ｎｙｃ' to be 'nyc'` |
| N14 `[^a-z0-9]` instead of `\p{L}\p{N}` (normalize.ts:5) | "a non-Latin word survives" | `expected '' to be '東京'` |
| N15 letters only (normalize.ts:5) | "digits survive" | `expected '' to be '1984'` |
| N16 singularize to a fixed point (normalize.ts:29) | "does not match virus and viruses" | `expected 'viru' not to be 'viru'` |
| N17 irregular-plural dictionary `mice` to `mouse` (normalize.ts:11) | "does not match mouse and mice" | `expected 'mous' not to be 'mous'` |
| N18 `nyc` alias (normalize.ts:22) | "does not match NYC and New York City" | `expected 'newyorkcity' not to be 'newyorkcity'` |
| N19b article check through a hoisted global `/g` regex `.test` (normalize.ts:6) | "returns the same value for repeated and interleaved calls" | `expected [ 'beatl', 'thbeatl', … ] to deeply equal [ 'beatl', 'beatl', … ]` |
| M1 later duplicate wins, the rejected alternative (match.ts:21) | bAI "equal entries keep the lower index"; answerKey "duplicate listed text takes the lower index" | `expected [ [ 'newyork', 1 ] ] to deeply equal [ [ 'newyork', +0 ] ]`; `expected 'a:2' to be 'a:1'` |
| M2 empty key kept (match.ts:21) | bAI "an entry normalizing to empty is skipped" | `expected [ [ '', +0 ], [ 'boston', 1 ] ] …` |
| M4 answer text normalized twice (match.ts:27) | answerKey "answer normalized once, not twice" | `expected 'a:0' to be 'n:bus'` |
| M5 listed entries normalized twice (match.ts:20) | answerKey "listed entries normalized once, not twice" | `expected 'a:0' to be 'n:bu'` |
| M6 lookup defaults to index 0 (match.ts:28) | answerKey "unlisted text", "empty list" | `expected 'a:0' to be 'n:boston'`, `expected 'a:0' to be 'n:newyork'` |
| M7 empty normalized text special-cased with a throw (match.ts:28) | answerKey "text normalizing to empty" | `Error: empty answer` |
| M8 lowercase-and-trim comparison instead of `normalizeAnswer` (match.ts:27) | answerKey "listed text"; "gives equal listed texts the same key"; "gives equal unlisted texts the same key" | `expected 'n:new york!' to be 'a:1'`; `expected 'n:new york' to be 'n:new-york'`; `expected 'n:pizza!' to be 'n:pizza'` |
| C1 schooled ignores group size (match.ts:69) | reveal rows "unlisted different answers", "NYC against listed New York City" | `expected [ [ 'p1', 'Pizza', +0, true ], …] …` / `[ 'p1', 'NYC', +0, true ]` |
| C2 group by raw text (match.ts:53) | reveal rows "listed match", "duplicate accepted entries"; display test (groups padded text) | row tuple mismatch |
| C2b only listed answers group, unlisted keys made per player (match.ts:53) | reveal rows "unlisted identical match", "zero accepted answers" | `expected [ [ 'p1', 'Pizza', +0, false ], …] to deeply equal [ [ 'p1', 'Pizza', +0, true ], …]` |
| C3 missing answer treated as `""` (match.ts:42) | reveal row "a player without an answer" | row tuple mismatch (`p2` gets `""`, group 1) |
| C4 empty-normalizing answer treated as no answer (match.ts:52) | reveal row "answers normalizing to empty" | `expected [ [ 'p2', 'Pizza', +0, false ], …] to deeply equal [ [ 'p1', '?!', +0, true ], …]` |
| C5 groups renumbered in entry order, the rejected alternative (match.ts:83) | ordering test, first assertion (line 139) | entry tuple mismatch |
| C6 within-group order by playerId, ignoring join order (match.ts:75) | ordering test, first assertion | `expected [ [ 'bea', 'sushi', +0, true ], …] to deeply equal [ [ 'mia', 'Sushi', +0, true ], …]` |
| C7 groups numbered by alphabetical key, the rejected alternative (match.ts:47) | ordering test, first assertion | `expected [ [ 'lou', 'Pizza', +0, true ], …] …` |
| C9 raw text as display (match.ts:61) | display test, first assertion | entry tuple mismatch |
| C10 display text written back into `input.answers` (match.ts:61) | display test, "input unchanged" assertion | `expected { roundIndex: +0, …(3) } to deeply equal …` |
| C10b input players reversed in place after computing (match.ts:81) | ordering test, second-call assertion | failure stack at `match.test.ts:140` (the second `expect`) |
| C11 answers of ids outside the round counted (match.ts:50) | "ignores answers from ids not in the round" | `expected [ [ 'p1', 'Pizza', +0, true ] ] to deeply equal [ [ 'p1', 'Pizza', +0, false ] ]` |
| C12 `key` field added to entries (match.ts:69) | leak test, JSON `not.toContain` loop | `expected '{"roundIndex":3,…' not to contain 'a:0'` |
| C13 accepted list added to the reveal (match.ts:82) | leak test, JSON loop | `… not to contain 'Lhotse'` |
| C14 `roundIndex: 0` (match.ts:82) | leak test, `toEqual` | `expected { roundIndex: +0, … } to deeply equal { roundIndex: 3, … }` |
| B1 marker removed from normalize.ts (normalize.ts:1) | first-statement row `src/lib/game/normalize` | `expected 'const COMBINING_MARKS …' to match /^import\s*(["'])server-only…/` |
| B2 marker moved below the import in match.ts (match.ts:1) | first-statement row `src/lib/game/match` | `expected 'import { normalizeAnswer } from "./no…' to match …` |
| B3 temporary `src/components/leak.tsx` (`"use client"`, imports `normalizeAnswer` by alias); file deleted afterwards | source-tree test, `toEqual([])` | `expected [ 'src/components/leak.tsx' ] to deeply equal []` |
| R1 `@/` alias not resolved (boundary test:20) | checker rows "client importing the normalizer by alias", "client re-exporting the matcher by alias" | `expected [] to deeply equal [ 'src/components/a.tsx' ]` |
| R2 only `import … from` scanned (boundary test:14) | row "client re-exporting the matcher by alias" (export-from) | same |
| R2b double-quoted directive only (boundary test:13) | the same row (uses `'use client'`) | same |
| R3 relative path joined from `src` (boundary test:22) | rows "parent-relative path", "same directory" | `expected [] to deeply equal [ 'src/components/room/a.tsx' ]` / `[ 'src/lib/game/a.ts' ]` |
| R3b leading comments not skipped (boundary test:11) | row "parent-relative path" (has a leading comment) | `expected [] …` |
| R5 directive filter removed (boundary test:29) | row "server file importing both" | `expected [ 'src/lib/game/service.ts' ] to deeply equal []` |
| R6 any `src/lib/game/` import flagged (boundary test:33) | row "client importing an unrelated module" | `expected [ 'src/components/a.tsx' ] to deeply equal []` |
| R7 prefix match on module path, the rejected alternative to whole path (boundary test:33) | row "a module whose name starts like the matcher" | same |
| R8 `"use client"` anywhere in the file, the rejected alternative to first statement (boundary test:29) | row "use client below another statement is not a directive" | same |
| R9 non-recursive scan (boundary test:41) | source-tree test, `toContain('src/lib/game/match.ts')` | `expected [] to include 'src/lib/game/match.ts'` |

- N19, a non-hoisted regex-literal break, did not fail because a regex literal is recreated on each evaluation, so it is not stateful. It is not counted. N19b is the real stateful-regex break.
- A row I deleted: bAI "an empty list resolves nothing". It is covered instead by answerKey "empty list", which M6 fails.
- Every remaining row, claimed case, and assertion is matched in the table above.

## Codegen, build, lint

- codegen: not set.
- build: `npm run build` passed. It needed the `fonts.googleapis.com` sandbox allowance for `next/font` in `layout.tsx`, which this change does not affect. Without network access the build fails fetching Geist.
- lint: `npm run lint && npm run typecheck` passed, with zero issues.
- unit: `npm test` passed, 158 of 158.
- `git diff --stat origin/main`: only the five new files. Tools made no stray changes.

## Invariant check

- **One server-side matching function:** upheld.
  - Both modules start with `import "server-only"`.
  - `computeReveal` compares only through `answerKey` over one `buildAnswerIndex` per call.
  - The boundary test guards the marker and checks for client importers. It checks direct imports and re-exports only; transitive imports are not scanned. The real `server-only` package already fails `next build` for any client bundle that reaches the modules transitively.
- **Prompts stay hidden until played:** upheld. `computeReveal` returns only `roundIndex` and `RevealEntry` fields. The leak test proves this for unchosen accepted answers and for keys.
- **Room password gates the room:** not affected. These are pure modules with no room state.

## Unverified assumptions added

None.

## Out-of-scope findings

- `npm run build` fetches Google Fonts at build time (`src/app/layout.tsx`, `next/font/google` Geist). The build fails without network access, so sandboxed or offline builds need that allowance.
- `vitest` warns that `vite-tsconfig-paths` is redundant (`resolve.tsconfigPaths`). This is cosmetic, in `vitest.config.mts`.

## Status

`needs_review`
