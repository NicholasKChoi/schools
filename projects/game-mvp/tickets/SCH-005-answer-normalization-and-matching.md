# SCH-005: Add answer normalization and the one matching function

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M1
- **Priority**: high
- **Risk**: high
- **Invariants**: One server-side matching function (this ticket writes the function; both modules stay server-only and nothing client-side may import them); Prompts stay hidden until played (`src/**`; `computeReveal` takes one prompt and returns only the answers players gave, never the accepted-answer list); Room password gates the room (only because its `src/lib/**` path matches; the modules are pure and touch no room state)
- **Unverified assumptions**: none
- **LOC estimate**: 110 (business logic only: `normalize.ts` ~40, `match.ts` ~70; tests excluded)
- **Depends on**: SCH-004
- **On merge**: none
- **Source**: design/M1.md Normalization, Matching (Contracts) and Behavior rules > Matching, Criteria map M1.5; plans/M1.md outline B; M1.5

## Context

Whether two answers are "the same" is the core of the game and is decided in exactly one server-side place: `normalizeAnswer` turns text into a comparison string, and `computeReveal` groups a round's answers by it and marks the players who share a group as schooled. This ticket adds those two pure modules and their tests; the service finalize step (a later ticket) is their only caller, so no route, store, or view changes.

## Scope

Use the design's export names exactly. The types `Prompt`, `PlayerRecord`, `RoundReveal`, and `RevealEntry` come from `src/lib/game/types.ts` as SCH-004 adds it (not yet integrated). SCH-004 also adds the Vitest alias that resolves `import "server-only"` to a stub, which these modules and tests rely on.

- New `src/lib/game/normalize.ts`: first statement `import "server-only"`. Exports `normalizeAnswer(text: string): string` implementing design/M1.md "Normalization" in its stated order: NFKD and removal of combining marks, lowercase, `&` to ` and `, removal of the apostrophe characters `'`, `’`, `‘`, `` ` ``, every other character that is not a letter or number (`\p{L}`, `\p{N}`) to a space, split on whitespace and drop empties, drop a leading `the`/`a`/`an` only when more than one word remains, per-word singularization for words of 3+ characters (measured before singularizing: drop a trailing `s` unless it ends in `ss`; then `ie` to `y`; then drop a trailing `e`), join words with no separator. The design's sample list (Normalization, "Samples") is the starting test table. The regex forms with `\p{..}` and the `u` flag pass `tsc` at the repo's `ES2017` target (checked at the base).
- New `src/lib/game/match.ts`: first statement `import "server-only"`. Exports the types `AnswerIndex` and `RevealInput` and the functions of design/M1.md "Matching":
  - `buildAnswerIndex(prompt: Prompt): AnswerIndex`: a map from `normalizeAnswer(answer.text)` to the accepted-answer's list index; a key already present keeps the lower index; texts that normalize to `""` are skipped.
  - `answerKey(text: string, index: AnswerIndex): string`: normalizes the raw `text` once; `"a:<i>"` when the index holds that normalized text, else `"n:<normalized>"`. It is the single place a text becomes a key. It is total: a text that normalizes to `""` gets the key `n:` with no special case (the index never holds `""`, so it is never `a:`).
  - `computeReveal(input: RevealInput): RoundReveal` with `RevealInput = { roundIndex, prompt, players, answers }` (`players`: the round's `PlayerRecord`s in join order, used in the order given; `answers`: playerId to stored text). One entry per round player. `answer` is the player's text as display text (trimmed, inner whitespace collapsed, per the `RevealEntry` contract) or `null` when the player has no entry in `answers`; `group` is `null` iff `answer` is `null`, otherwise numbered from 0 in order of first appearance walking the players in join order, answered players only, one number per distinct key; `schooled` is true iff another entry has the same group. Entry order: schooled entries by group, then join order within a group; then answered unschooled entries by join order; then no-answer entries by join order. Entries in `answers` for ids not in `players` are ignored. The result is deterministic for the same input and does not mutate the input.
  - Grouping uses `answerKey` over a `buildAnswerIndex(input.prompt)` built once per call; no other comparison of answer texts exists in the module.
- New colocated tests `src/lib/game/normalize.test.ts` and `src/lib/game/match.test.ts`, each starting with `// @vitest-environment node`, written as tables per common.md Tests, helper builders in the file for `Prompt` and `PlayerRecord`.
- (respec 2) New node-environment test `src/lib/game/server-only-boundary.test.ts` (starts with `// @vitest-environment node`) guarding the one-matching-function invariant, since the Vitest `server-only` stub means dropping the marker or importing the modules from client code otherwise breaks no test, lint, typecheck, or build:
  - It reads the two new modules above from disk and asserts the first statement of each (after comments and blank lines) is `import "server-only"`.
  - It holds a small pure checker in the test file that takes `(path, source)` pairs and returns the client files (first statement `"use client"` or `'use client'`) that import either module, by the `@/lib/game/normalize` / `@/lib/game/match` alias or by a relative path resolving to `src/lib/game/normalize` or `src/lib/game/match` (direct imports and `export ... from`; transitive only if cheap). The checker gets its own table rows with in-memory sources, because the base has no `"use client"` file to exercise it; then the test runs it over every `src/**/*.{ts,tsx}` file on disk and asserts the list is empty.
- Existing tests: none depends on this change (search of `src/` at the base finds only `harness-fixture.test.tsx`, unrelated). Docs: no doc becomes untrue (`README.md` covers setup and `npm test` only); the design is the contract reference.

**Out of scope:** the service finalize step, `submitAnswer`'s empty-answer check (the service calls `normalizeAnswer`; a later ticket), the store, `rules.ts`, any client or UI code, fuzzy matching or aliases (M2), a pluralization dictionary or irregular plurals (`mice`, `viruses` stay non-matches), and any edit to `REPO.md` or `BACKLOG.md`.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `normalizeAnswer` returns the design's sample results: every sample pair under "Normalization > Samples" (`The Beatles`/`beatles`, `Spider-Man`/`spider man`, `Pokémon`, `Glasses`/`glass`, `Cherries`/`cherry`, `Shoes`/`shoe`, `Macy's`/`Macy`, `Rock & Roll`/`rock and roll`, `?!`) yields the listed output, and the documented non-matches (`virus` vs `viruses`, `mouse` vs `mice`, `NYC` vs `New York City`) yield different strings.
- [ ] Each normalization step has a row a wrong implementation fails: an apostrophe is removed rather than turned into a space (`Macy's` vs `Macy`); `&` becomes `and` before punctuation is stripped (`Rock & Roll` vs `rock and roll`); a leading article is dropped only when more than one word remains (a lone `The` is not `""`) and only at the start (`Beauty and the Beast` keeps its inner `the`); singularization applies only to words of 3+ characters measured before singularizing (a 2-character word ending in `s` is unchanged); the three suffix rules apply in the order `s`, `ie`, `e` (`Cherries` and `Shoes` pin both orders); a compatibility character folds (fullwidth `ＮＹＣ` equals `nyc`); digits and non-Latin letters survive (a non-Latin word and a numeric answer do not normalize to `""`). A mutation check applies each rejected alternative as a working implementation and shows the named row fails.
- [ ] Repeated calls with the same input, interleaved with other inputs, return the same value (a test fails on a stateful global regex).
- [ ] `buildAnswerIndex` rows: a list with two entries that normalize equal (`New York`, `new york`) maps that key to the lower index; an entry that normalizes to `""` is skipped; an empty list gives an index that resolves nothing.
- [ ] `answerKey` rows: a text that normalizes to a listed text gets the `a:<index>` form with the listed entry's index; an unlisted text gets the `n:<normalized>` form; two texts equal after normalization get the same key whether listed or not. (respec 1) `answerKey` is total: a text that normalizes to `""` (`?!`) yields the `n:` key, no throw and no special case. `answerKey` applies `normalizeAnswer` to the raw text exactly once: a test uses a pair for which normalizing twice would change the outcome (for example a list entry `Bus` with the answer `Buses`, which differ after one pass and would match after two) and fails if the text or the listed entries are normalized a second time. No unit test of `answerKey` or `computeReveal` needs a store or a service.
- [ ] A `computeReveal` table covers, with the design's inputs: listed match (`New York` and `new york` against list `New York`: one group, both schooled); unlisted identical match (two equal answers to a prompt that lists none: one group, both schooled); unlisted different answers (not grouped, `schooled` false); `NYC` against a listed `New York City` (no match); duplicate accepted entries (both answers group together whichever entry they equal); a player with no entry in `answers` (`answer`, `group` null, `schooled` false); a prompt with zero accepted answers; answers that normalize to `""` (respec 1) (`?!` and `...`): an ordinary answer with key `n:`, shown as its display text, never a no-answer entry, the two grouped together and both schooled (a test fails if such an answer is given `answer: null`, dropped, or left unschooled).
- [ ] `computeReveal` order and numbering: a test with at least 5 players in join order mixing two schooled groups (their members interleaved in join order), an answered unschooled player, and a no-answer player asserts the exact entry order of the design (schooled by group then join order, then answered unschooled, then no-answer), that group numbers follow first appearance in join order (not entry order and not key order), that an unschooled answered player still receives a group number that is not reused, and that the result is the same when called twice on the same input. It fails if the sort ignores join order within a group or numbers groups by alphabetical key.
- [ ] `computeReveal` display text: an answer given with leading, trailing, or repeated inner spaces appears in the entry as trimmed with inner whitespace collapsed, and still groups with the equivalent clean answer; the `answers` input object and `players` array are unchanged afterwards. An entry in `answers` for a player not in `players` produces no entry.
- [ ] `RoundReveal.roundIndex` equals the input `roundIndex`, and the returned entries carry the fields of `RevealEntry` only (no normalized string or key leaks into the result; a test serializes the result and checks it holds neither the `a:`/`n:` key text of any answer nor the accepted-answer list of the prompt). (respec 2) The prompt in that test lists accepted answers no player gave and players give at least one answer that is not a listed text, so a leaked list or key is distinguishable from a player's own display text.
- [ ] (respec 2) The server-only boundary test fails when the invariant breaks: removing `import "server-only"` from either module, or moving it below another statement, fails the first-statement check; the checker's rows flag a `"use client"` source importing the normalizer or matcher by alias and by relative path, and do not flag a server file importing them or a client file importing an unrelated module; the scan of `src/` on disk finds no client importer at the end state. A mutation check removes the marker from each module, and adds a temporary `"use client"` file under `src/` importing `normalizeAnswer`, and shows the test fails each time. All test files of this ticket run under `// @vitest-environment node`.
- [ ] `npm test`, `npm run lint`, `npx next typegen && npx tsc --noEmit`, and `npm run build` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-22

- Underspecified: `computeReveal` on an answer whose text normalizes to `""` (open question).
- Changed: designer decided it is an ordinary `n:` answer, grouped and schooled; `answerKey` is total. Added Scope sentence, an `answerKey` criterion, and a `computeReveal` table row (respec 1); question deleted.
- Stands: all other scope and criteria unchanged.

## Re-spec 2 - 2026-11-22

- Underspecified: the server-only / no-client-import invariant was checked only by review reading the diff; the Vitest `server-only` stub lets a dropped marker or a client import pass every gate.
- Changed: added Scope item and criterion for `src/lib/game/server-only-boundary.test.ts` (first-statement check plus a table-tested client-import checker run over `src/`, with a mutation check); the no-leak criterion now requires listed answers no player gave (respec 2).
- Stands: any branch work on `normalize.ts`, `match.ts`, and their tests; only the new boundary test file is added.

## Rework 1 - 2026-11-24 (review, text)

Gate bounced: review (REQUEST CHANGES) at tip 50ec6bc27d79cd2cd4e8d6edeb4a0e81fd35df30. No other gate had run.

### Findings

- `src/lib/game/server-only-boundary.test.ts:7` (text): the comment claims only this test notices a dropped marker or a client import. `next build` also rejects a client import when a route's module graph reaches it.

### Required fixes

- [x] (text) In `src/lib/game/server-only-boundary.test.ts:7`, replace the line with exactly: `// Vitest aliases "server-only" to a stub, so no other test notices a dropped marker or a client import; \`next build\` catches a client import only when a route's module graph reaches it.`

