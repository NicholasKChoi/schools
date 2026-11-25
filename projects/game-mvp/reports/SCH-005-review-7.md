# SCH-005 review (7)

- Branch: `sch-005-answer-matching`, tip `50ec6bc27d79cd2cd4e8d6edeb4a0e81fd35df30`, one commit on `origin/main` (93a2e02)
- Mode: full review (first review of this ticket)
- Scratch: `worktrees/review-sch-005-answer-matching` (removed after this report)

**Verdict: REQUEST CHANGES** (one text-only finding; the code and tests are otherwise approvable)

## Blocking findings

1. `src/lib/game/server-only-boundary.test.ts:7` - contract (text) - The comment says "only this test notices a dropped marker or a client import". `next build` also rejects a client import when a route reaches it. I checked this in the scratch: I added a `"use client"` `src/components/probe.tsx` that imports `normalizeAnswer` and rendered it from `src/app/page.tsx`. `npm run build` then failed with `./src/lib/game/normalize.ts:1:1 Error: 'server-only' cannot be imported from a Client Component module`. The probe was reverted and `git diff --exit-code` was clean afterwards. Why it matters: a comment the toolchain contradicts. A reader who trusts "only" may think the build guard does not exist, or delete it. The ticket Scope sentence ("otherwise breaks no test, lint, typecheck, or build") makes the same overstatement, but the shipped comment is what a maintainer reads. Direction: replace the line with this exact text:
   `// Vitest aliases "server-only" to a stub, so no other test notices a dropped marker or a client import; \`next build\` catches a client import only when a route's module graph reaches it.`
   Facts kept: (a) Vitest aliases "server-only" to a stub; (b) this test is what notices a dropped marker; (c) this test is what notices a client import. Fact corrected: "only this test" for a client import, which `next build` also catches when the import is reachable. A dropped marker is still caught by no other gate: lint's `server-only` rules cover only the five shared files in `eslint.config.mjs`, and the build does not check for the marker.

## Spec gaps

None blocking. The ticket's Re-spec 2 rationale ("breaks no test, lint, typecheck, or build") overstates the gap for client imports that a route reaches (see finding 1). The boundary test is still justified: it covers a dropped marker and an unreachable or new client file, which the build does not catch. Nothing needs re-spec.

## Acceptance criteria

| # | Criterion | Verdict | Evidence |
|---|---|---|---|
| 1 | Design samples and documented non-matches | pass | `normalize.test.ts:6-18`: all 9 sample rows, both inputs of each pair checked. `:32-38`: virus/viruses, mouse/mice, NYC/New York City. Breaks N1-N8 and N16-N18 recorded failing. |
| 2 | One row per step that a wrong implementation fails | pass | Apostrophe removed, not spaced: N6. `&` before strip: N7. Lone article and inner `the`: N9, N10. 2-char word: N11. Length measured before singularizing (`Yes`): N12. NFKD versus NFD: N13. `\p{L}\p{N}` versus ASCII: N14, N15. The s/ie/e order has no explicit permutation break in the record, so I worked through all five other orders by hand. Each fails `Cherries` or `Shoes`: (ie,s,e) and (s,e,ie) give `cherri`; (e,s,ie) and (e,ie,s) give `shoe`; (ie,e,s) gives `cherri` and `shoe`. See note 1. |
| 3 | Repeated and interleaved calls are stable | pass | `normalize.test.ts:40-48`. Break N19b (hoisted global `/g` `.test`) fails it. |
| 4 | `buildAnswerIndex` rows | pass | Lower index (M1) and empty skipped (M2), both in `match.test.ts:26-31`. The "empty list resolves nothing" case is covered by the `answerKey` row "empty list" (`:39`, M6). |
| 5 | `answerKey` rows, total, normalized exactly once | pass | `match.test.ts:35-53`: listed, unlisted, equal keys listed and unlisted, `?!` gives `n:`, and Bus/Buses in both directions (M4, M5). Matches `match.ts:26-30`. |
| 6 | `computeReveal` table with the design's inputs | pass | `match.test.ts:57-122`: all 8 rows, including `?!` and `...` as one schooled `n:` group with display text. Each row has a failing break (C1, C2, C2b, C3, C4). |
| 7 | Order and numbering | pass | `match.test.ts:124-141`: 6 players, two schooled groups whose members interleave in join order (mia, lou, eve, bea), an unschooled player with group 1 that is not reused, and a no-answer player. C5 (entry-order numbering), C6 (playerId order) and C7 (alphabetical key) fail the first assertion. C10b fails the second call. |
| 8 | Display text, no input mutation, ghost ids | pass | `match.test.ts:143-166`. C9, C10 and C11 fail. |
| 9 | `roundIndex`, RevealEntry fields only, no leak | pass | `match.test.ts:168-187`. The prompt lists `Lhotse` and `K2`, which no player gave. The players give `Kilimanjaro`, which is not listed. C12, C13 and C14 fail. |
| 10 | Server-only boundary test fails when the invariant breaks | pass | B1 removes the marker from `normalize.ts`. B2 moves the marker below the import in `match.ts`; removing it outright leaves the same first statement, so the same check fails. B3 adds a temporary client importer. The checker rows (R1-R8) cover alias, re-export, parent-relative, same-dir, server file, unrelated module, prefix name, and a non-directive `"use client"`. All three files start with `// @vitest-environment node`. |
| 11 | test, lint, typecheck, build | pass | Run in the scratch: `npm test` 8 files and 158 tests passed; `npm run lint` clean; `npm run typecheck` (`next typegen && tsc --noEmit`) clean; `npm run build` passed. The build needs network access to `fonts.googleapis.com`, which is pre-existing. |
| 12 | No INVARIANTS.md regressions | pass | See below. |

Mutation-record check (Contract): every item in the implementer's tests has a failing break in `SCH-005-implementer-6.md`:
- normalize: 9 sample rows, 7 step rows, 3 non-match rows, and the repeat test
- match:
  - 2 `buildAnswerIndex` rows
  - 7 `answerKey` rows and 2 equal-key rows
  - 8 reveal rows
  - the ordering test (both assertions)
  - the display test (both assertions)
  - the ghost test
  - the leak test (JSON loop and `toEqual`)
- boundary: 2 first-statement rows, 8 checker rows, and the source-tree test (`toContain` R9, `toEqual([])` B3)

No item is missing. No break failed on setup or on another row. The tree-record hashes match.

Type is Feature, so the Bug and Chore checks do not apply. No pre-existing test was edited.

## Invariants touched

- **One server-side matching function** (`src/**`): holds.
  - Both modules start with `import "server-only"`.
  - `computeReveal` compares texts only through `answerKey` over one `buildAnswerIndex` per call (`match.ts:46,53`). There is no other comparison of answer texts.
  - No `"use client"` file exists, and the boundary test guards both the marker and client importers.
- **Prompts stay hidden until played** (`src/**`): holds. `computeReveal` returns `{ roundIndex, entries }`. Each entry is built from exactly the five `RevealEntry` fields (`match.ts:64-70`), and no prompt text or accepted answer is copied in.
- **Room password gates the room** (`src/lib/**`): not affected. These are pure modules with no room state, route, or action.
- **No answer shown before the reveal** (`src/app/**`, `src/components/**`): not touched.

spec-checklist:
- Contracts: export names match design/M1.md Modules and Matching (`normalizeAnswer`, `buildAnswerIndex`, `answerKey`, `computeReveal`, `AnswerIndex`, `RevealInput`). Types come from `types.ts`.
- Scope: no fuzzy matching, aliases, irregular plurals, service, store, or UI.
- Open questions: none answered with a constant. `MIN_SINGULARIZE_LENGTH = 3` is the design's rule.
- Naming: fine.
- Game rules: the sameness item holds. The payload item holds (no accepted-answer list in the reveal). The password item does not apply.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## Non-blocking notes

1. The mutation record has no explicit break for the rejected s/ie/e suffix orders, which criterion 2 asks for. My manual check under criterion 2 shows the `Cherries` and `Shoes` rows fail every other order, so I did not count it as blocking.
2. `normalize.ts:10` measures word length in UTF-16 code units. The design says "3+ chars", so a 2-character word containing an astral-plane letter (CJK Extension B) would be singularized. This is a practical non-issue, since such words rarely end in `s`/`e`.
3. `match.ts:33` `displayText` repeats the whitespace collapse in `schemas.ts:55` (`normalizeName`). It is a one-line expression with no shared helper to import, so this is fine as is.
4. The boundary checker matches direct imports and re-exports only, not transitive ones. The ticket allows this ("transitive only if cheap"), and `next build` catches a client import that a route reaches (see finding 1).
5. Pre-existing: Vitest warns that `vite-tsconfig-paths` is redundant (`vitest.config.mts`). `next build` fetches Google Fonts, so it needs network access.

## Conventions

- The tests follow siblings `schemas.test.ts:20-31` (arrow-function builders at the top of the file, `it.each<[name, …]>` tables with `"%s"` names) and `auth-header.test.ts:8-36`. Each starts with `// @vitest-environment node`, like `schemas.test.ts:1`.
- The modules use relative imports within `src/lib/game/`, like `schemas.ts:2-10`.
- No logging or error handling is involved.
- The `exemplars` list is empty. LESSONS.md has no entries.
- Style sources: `AGENTS.md` (no Next.js API in the diff), `eslint.config.mjs` (clean), `tsconfig.json` (clean at the ES2017 target).

## Correctness

- `normalize.ts`: the steps run in the design's order. Every regex is used only with `replace`, which resets `lastIndex`, so none keeps state between calls. Whitespace becomes a space at step 5, so `split(" ")` is equivalent to splitting on whitespace.
- `match.ts`:
  - `hasOwnProperty` guards prototype keys, such as an `answers` id of `__proto__` or `toString`.
  - Group numbers are assigned in join order.
  - The sort is by group only and is stable (ES2019+), so the join order within a group holds.
  - The three output partitions are disjoint and together cover every entry.
  - The input is not mutated.
- No resources, locks, or async code.
- REPO.md Review checklist:
  - Every diff: no Next.js API, `cacheComponents` scope, or `"use client"` file in the diff.
  - Shared code: no `next.config.ts` change.
  - App UI: the answer-matching item holds (one normalization function, one key function).

## Coverage

- Files reviewed: all 5 in the diff (`normalize.ts`, `match.ts`, `normalize.test.ts`, `match.test.ts`, `server-only-boundary.test.ts`).
- Also read: `types.ts`, `schemas.ts`, `schemas.test.ts`, `auth-header.test.ts`, `src/test/server-only-alias.test.ts`, `eslint.config.mjs`, `vitest.config.mts`, `tsconfig.json`, and design/M1.md (Modules, Domain types, Normalization, Matching, Behavior rules > Matching).
- Commands run in the scratch: `npm ci`, lint, typecheck, test, build. I also ran one build probe to check finding 1, then reverted it.
- UI inspection: not run. The diff changes no UI.
- LSP: not used. The new modules have no callers yet.
