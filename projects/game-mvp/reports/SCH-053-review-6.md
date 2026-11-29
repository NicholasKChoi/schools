# SCH-053 review 6

- Branch `sch-053-classics-pack`, tip `1601907d5605f1d5363d0c99d03e8b99a50fb98c`, base `origin/main` (SCH-051 integrated). Full review (first review of this ticket).
- Scratch: `review-sch-053-classics-pack` (`npm ci` in the scratch). Diff: `git diff origin/main...HEAD`, 5 files, +182/-4.
- **Owner hold:** this PR adds pack content (`src/lib/packs/classics.ts`), so under PROJECT.md Decisions 2026-11-28 (M4.4) it goes to the owner for manual merge and is never auto-merged. The manager logs `needs-you` when it opens or updates the PR.

## Blocking findings

None.

## Acceptance criteria

1. PASS. `classics.ts:4-8` sets id `classics`, name `Classics`, and the theme "Everyday categories like planets, states, and months" (52 chars, one line). The 7 prompt texts match Scope in order; `packs.test.ts:195-197` checks this. `index.ts:5` sets `PROMPT_PACKS = [CLASSICS_PACK]`, and `packs.test.ts:190-193` asserts `toContain` and `getPack("classics")` `toBe` it.
2. PASS. `packs.test.ts:172-176` runs `checkPack` and `checkPackList` over `PROMPT_PACKS`. It passes in my `npm test` run, and it covers every rule the criterion lists. I also checked the forms against `normalizeAnswer` by hand: the implementer's dropped "Jun" (both "Jun" and "June" normalize to `jun`) and "Ore" (both "Ore" and "OR" normalize to `or`) are real collisions.
3. PASS. `packs.test.ts:173` (`length >= 1`) runs before the loop. The mutation record has `PROMPT_PACKS = []` failing at :173.
4. PASS. `packs.test.ts:180-202` is a table keyed by prompt text with one row for each of the 7 prompts, and the sizes match Scope (8, 7, 50, 12, 7, 12, 7). `find` by text plus `toHaveLength` fails on a missing or extra entry. A renamed prompt gives `undefined`, which fails `toHaveLength`, so the row fails instead of being skipped. The order test at :196 also catches a rename.
5. PASS (owner review pending). The boundary cases follow Scope: no Pluto; Oceania is an alias of Australia, not an entry; no D.C. and no territories; Indigo is an entry; no Ophiuchus; the 1937 film's dwarfs. The implementer report lists every prompt's entries and aliases for the owner. Content notes are below.
6. PASS. `server-only-boundary.test.ts:20` lists `src/lib/packs/classics`, `classics.ts:1` is `import "server-only"`, and the boundary test passes.
7. PASS. `route.test.ts:39` expects `packs: PROMPT_PACKS`, guarded non-empty at :36. The existing wrong-password test (:59-61, 403) and the unset/blank `PACKS_PASSWORD` test (:63-69, 503) are unchanged and pass.
8. PASS. The only importers outside tests are `index.ts` -> `unlock.ts` -> `app/api/packs/route.ts`. `schemas.ts` imports only the type from `types.ts`. The boundary test passes, and `npm run build` passes in the scratch.
9. PASS. Implementer report 5 states the owner hold under Decisions 2026-11-28 and lists the 7 texts with entry counts.
10. PASS. `npm run lint` and `npm run typecheck` are clean. `npm test` gives 48 files: 1661 passed, 63 skipped, 0 failed. The only pre-existing assertion changed is the empty-list pin in `route.test.ts:35-42`, which Scope names. `unlock.test.ts` is unchanged.
11. PASS. Invariants are covered below.

## Invariants touched

- **Prompts stay hidden until played** (`src/**`): holds. Pack content is reachable only through `POST /api/packs`, under the pack-password exception. No room payload, `/api/rooms` file, or client file imports `classics.ts` or `index.ts` (traced with grep, the boundary test, and the build).
- **One server-side matching function** (`src/**`): holds. The diff is data plus tests, with no comparison code. The checker uses `normalizeAnswer`.
- **Room password gates the room** (`src/lib/**`): holds. No room route or read path changed.
- **No answer shown before the reveal** (`src/app/**`, `src/components/**`): not touched (no UI change).

## spec-checklist

- Contracts: `PROMPT_PACKS`, `getPack`, and `src/lib/packs/*` match CONTEXT.md Key surfaces and design/M4.md "A pack file". The seam stays open: `getPack` keeps its `packs` parameter.
- Scope: nothing out of scope was added (no `pop-culture.ts`, no 2-pack guard, no picker or e2e work, no format, checker, route, or gate change). No open question was answered with an invented constant.
- Naming: `CLASSICS_PACK` and `SET_SIZES` state intent.
- Game rules: no component, sameness, or room-route change. The pack content is not a room payload.

## Mutation record check

`mutation-items.sh` on `origin/main` printed 11 items: `route.test.ts:35,36,39` and `packs.test.ts:173,190,191,192,195,196,199,201`. Each has a row in the implementer-5 Mutation checks table, and each row's failing `file:line` is the item's own (route:39 for test 35, packs:196 for test 195, packs:201 for test 199). No item is missing or empty.

## Bot reconciliation

REPO.md has no `reviewBot` block, so this section was skipped.

## Linter

`npm run lint` (eslint) and `npm run typecheck` (`next typegen && tsc --noEmit`) report zero issues.

## Conventions

- `classics.ts` follows the design/M4.md "A pack file" template exactly (imports, shape, export name).
- The new `packs.test.ts` describe block follows the file's existing `it.each` tuple-table style (`packs.test.ts:103`, `:163`, `:208`). It reuses `checkPack` and needs no fixture, because it reads the shipped constant.
- The `route.test.ts` edit keeps the test's structure and only drops "(empty)" from the title.
- REPO.md Every-diff checklist: no Next.js API use, no new or changed `"use client"` file, and no request-data component. Shared code: no `next.config.ts` change.

## Non-blocking notes

- Mutation table rows: the implementer recorded breaks only for the planet, continent, and dwarfs rows of `packs.test.ts:199`. The US state, month, rainbow, and zodiac rows have no recorded break of their own. Each row is the same keyed `find` and `toHaveLength` against a fixed size, so dropping any entry from that prompt fails it. None of the rows is dead, but future records should break every row.
- Content for the owner, none of it blocking:
  - "Australasia" as an alias of Australia names a wider region (it includes New Zealand), so it is not strictly another name for the continent.
  - "Evening star" (Venus) and "Terra" (Earth) are real other names that players will rarely type.
  - The zodiac aliases ("Fish", "Goat", "Ram") make a player who types the symbol match one who types the sign. That is probably what the owner wants, but it is the owner's call.
  - The implementer flagged that "most common first" is subjective for planets, months, zodiac, and dwarfs.

## Coverage

- Reviewed: `src/lib/packs/classics.ts`, `src/lib/packs/index.ts`, `src/lib/packs/packs.test.ts`, `src/app/api/packs/route.test.ts`, `src/lib/game/server-only-boundary.test.ts`. I also read `src/lib/game/normalize.ts`, the `src/lib/draft/claude.ts` `SYSTEM_PROMPT`, the README "Prompt packs" section (no "empty" or no-pack statement, no change needed), and design/M4.md Layouts and content rules.
- Ran: lint, typecheck, unit suite, build (all in the scratch).
- UI inspection did not run: the diff changes no UI.
- LSP was not used: there are no changed symbols with callers beyond `PROMPT_PACKS`, which I traced with grep.
- Review checklist: the "App UI" section is not touched. Every diff and Shared code were applied.

## Verdict
verdict: APPROVE
tip: 1601907d5605f1d5363d0c99d03e8b99a50fb98c
