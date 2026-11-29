# SCH-053: Add the Classics prompt pack

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M4
- **Priority**: high
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 200 (`classics.ts` is almost all data: 7 prompts, each a closed set of at most 60 entries, ~190 lines; `index.ts` 2 lines; `SERVER_ONLY_MODULES` 1 line; `packs.test.ts` ~2 lines)
- **Depends on**: SCH-051
- **On merge**: none
- **Source**: plans/M4.md outline C; design/M4.md Layouts (a pack file), Per-prompt content rules; M4.3; M4.4; PROJECT.md Decisions 2026-11-28

## Context

M4 ships ready-made prompt packs behind the pack password. SCH-051 builds the format, the gate, and the checker with `PROMPT_PACKS` empty; this ticket adds the first pack, Classics (everyday categories), so the route returns real content. **This PR is held for the owner's review and manual merge** (PROJECT.md Decisions 2026-11-28, M4.4): the manager never auto-merges it and logs `needs-you` when it opens or updates the PR; pack content is what the owner reads.

## Scope

Base: the SCH-051 branch (`sch-051-pack-format-and-unlock-endpoint`), whose end state provides `PromptPack`, `PACK_MAX_ENTRIES`, `PROMPT_PACKS` (empty, in `src/lib/packs/index.ts`, new in SCH-051), `getPack`, `unlockPacks`, and the `checkPack` checker in `src/lib/packs/packs.test.ts`.

- `src/lib/packs/classics.ts` (new): starts with `import "server-only"`, then `import type { PromptPack } from "./types"`, and exports `CLASSICS_PACK: PromptPack` in the shape of design/M4.md Layouts "A pack file": id `classics`, name `Classics`, a one-line theme about everyday categories (the owner reads the theme string in the PR), and exactly `MAX_PROMPTS` (7) prompts.
- The 7 prompt texts this ticket proposes, played in this order (the implementer keeps them unless a content rule below forces a change, and then says which in the report). Each is a closed answer set that fits within `PACK_MAX_ENTRIES`:
  1. Name a planet in our solar system
  2. Name a continent
  3. Name a US state
  4. Name a month of the year
  5. Name a color of the rainbow
  6. Name a zodiac sign
  7. Name one of the Seven Dwarfs
- The lists are written directly by the implementer (no AI call, no script), following the in-app drafter's rules in `src/lib/draft/claude.ts` `SYSTEM_PROMPT`: each entry's usual name as `text`, up to `MAX_ALIASES_PER_ENTRY` (5) aliases of other names, spellings, or abbreviations a player might type, entries most common first, every form short, no `aliases` key when there are none. Each list covers its whole set (all 50 states, all 12 months, and so on) and every alias is a form a player might really type, not padding. The ticket's content rules are those of design/M4.md "Per-prompt content rules" as `checkPack` enforces them.
- `src/lib/packs/index.ts` (new in SCH-051): import `CLASSICS_PACK` and set `PROMPT_PACKS = [CLASSICS_PACK]`.
- `src/lib/game/server-only-boundary.test.ts`: add `src/lib/packs/classics` to `SERVER_ONLY_MODULES`.
- `src/lib/packs/packs.test.ts` (new in SCH-051): assert `PROMPT_PACKS.length >= 1` before the loop that runs `checkPack` over `PROMPT_PACKS` (the check the plan puts in C, so an emptied list fails instead of passing over nothing).
- Existing tests that SCH-051 wrote for the empty list: the route test that calls `POST /api/packs` with the real `PROMPT_PACKS` and expects `packs` equal to `[]` now expects the shipped list (examples to search: `src/app/api/packs/route.test.ts`, `src/lib/packs/unlock.test.ts` where it uses `getPacksDeps().packs`). A test of that changed behavior gets the new expected value; any other test keeps its assertions and passes its own fixture list.
- Docs: a search of README.md, `docs/`, and design/M4.md for statements that `PROMPT_PACKS` is empty or that no pack ships found none that the code would contradict once SCH-051's README text is in place; the implementer re-searches README for "empty" and `packs` and fixes any such statement.

**Out of scope:** `pop-culture.ts` and the "at least 2 packs" guard; the picker UI and `e2e/prompt-packs.spec.ts`; any change to the pack format, `checkPack` rules, the unlock route, or the password gate; AI-drafted or scripted content generation; the `PACKS_PASSWORD` value in any environment (owner action, M4.5).

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `CLASSICS_PACK` has id `classics`, name `Classics`, a non-empty one-line theme about everyday categories, and exactly the 7 prompt texts listed in Scope, in that order; `PROMPT_PACKS` holds `CLASSICS_PACK` and `getPack("classics")` returns it.
- [ ] `packs.test.ts` runs `checkPack` over `PROMPT_PACKS` and the shipped pack passes every rule (room-create prompt rule, 1..`PACK_MAX_ENTRIES` entries, no two forms in a prompt sharing a `normalizeAnswer` key, no empty `aliases` key, `parseAnswerLines(formatAnswerLines(answers))` round-trip, exactly `MAX_PROMPTS` distinct prompts, id rules, name and theme bounds).
- [ ] A test fails when `PROMPT_PACKS` is empty: the `>= 1` assertion runs before the loop, so `PROMPT_PACKS = []` makes `packs.test.ts` fail where the loop alone would pass.
- [ ] Each of the 7 lists covers the whole closed set its prompt names (every planet, continent, US state, month, rainbow color, zodiac sign, and dwarf; none missing, none repeated under another spelling as a separate entry), with entries most common first and at most 5 aliases each. Review reads this against the lists in the PR; the owner reviews the same content before merge.
- [ ] `src/lib/packs/classics` is in `SERVER_ONLY_MODULES`, and `server-only-boundary.test.ts` passes: the file starts with `import "server-only"` and no `"use client"` file reaches it.
- [ ] `POST /api/packs` with the right password returns 200 with `packs` equal to `PROMPT_PACKS` (the route test's expected value is the shipped list, not `[]`); with a wrong password or an unset `PACKS_PASSWORD` it still returns no pack content.
- [ ] Pack content reaches a response only through `POST /api/packs`: no room payload, `/api/rooms` response, or client file imports `classics.ts` or `index.ts` (the boundary test and `npm run build` pass).
- [ ] The PR is left for the owner's manual merge: the implementation report states that it holds pack content under PROJECT.md Decisions 2026-11-28 and lists the 7 prompt texts and each list's entry count for the owner.
- [ ] Lint, typecheck, and the unit suite pass; every pre-existing test keeps its assertions except the one that pinned the empty `PROMPT_PACKS`.
- [ ] No INVARIANTS.md regressions

## Open questions

none
