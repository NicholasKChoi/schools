# SCH-054 review 10

- Branch `sch-054-pop-culture-pack`, tip `bace791de1deda8938a35c52fa6d22e81c3d754c`, base `origin/main`, not stacked (SCH-053 is integrated). This is a re-review after Rework 1. I bounced the task in review-8, so this gate ran the full review again, not delta mode.
- Diff `origin/main...HEAD` covers `src/lib/packs/pop-culture.ts` (new), `src/lib/packs/index.ts`, `src/lib/packs/packs.test.ts`, `src/lib/game/server-only-boundary.test.ts`, `e2e/packs-api.spec.ts`, and `e2e/packs-classics.spec.ts`.
- Since dc6c606, the last tip I reviewed, only the two e2e specs changed. `git diff dc6c606..HEAD` is 3 lines in `e2e/`.

## Blocking findings

None.

## Review-8 required fixes

1. `e2e/packs-api.spec.ts:59` now expects `["classics", "pop-culture"]`. **Landed.** The implementer ran this file alone with `PACKS_PASSWORD` set. The `index.ts` break back to `[CLASSICS_PACK]` failed it at :59. Both are recorded in implementer-9.
2. `e2e/packs-classics.spec.ts:31,33` is fixed. :33 expects `["classics", "pop-culture"]`. The test was renamed to "the unlocked list holds Classics then Pop culture, Classics with a theme and the seven prompts in order". The new name is not the one review-8 proposed, but it is accurate. The id-order assertion at :33 checks "Classics then Pop culture", and :34-36 check Classics' name, theme, and prompts in order. **Landed.** The same break failed it at :33, as recorded in implementer-9.

## Acceptance criteria

1. Id, name, theme, the 7 prompt texts in order, the `PROMPT_PACKS` order, and `getPack("pop-culture")`: **pass**. Evidence: `pop-culture.ts:5-8`, `index.ts:6`, and `packs.test.ts:218,219,223`. No prompt text changed.
2. `checkPack` runs over `PROMPT_PACKS` and both packs pass every rule: **pass**. `packs.test.ts:173-177`. I ran vitest on `src/lib/packs`, the boundary test, and `src/app/api/packs`: 4 files, 106 tests, all passed.
3. The `>= 2` check runs before the loop and fails when fewer than 2 packs ship: **pass**. `packs.test.ts:174`. Implementer-7's record shows the `[CLASSICS_PACK]` break failing at :174.
4. Set-size table keyed by prompt text: **pass**. `packs.test.ts:207-229` holds the sizes 4, 5, 6, 5, 7, 6, 9, which match Scope. :223 catches a renamed or reordered prompt.
5. Owner-reviewed content: **unverified (owner's call)**. From reading the data, the boundary cases are handled as Scope fixes them:
   - Pete Best and Stuart Sutcliffe are not entries.
   - The Spice nicknames are aliases.
   - No recurring Friends characters are listed, and Grandpa is not.
   - Cursed Child, Fantastic Beasts, Rogue One, Solo, and the animated films are absent.
   - The six Eon Bonds are listed.

   Implementer-7 lists every entry and states that the Bond set is as of the current cast.
6. `pop-culture` is in `SERVER_ONLY_MODULES` and the file starts with `import "server-only"`: **pass**. Evidence: `server-only-boundary.test.ts:22` and `pop-culture.ts:1`. The boundary test passes.
7. `POST /api/packs` returns both packs, and a wrong or unset password returns no content: **pass**. `route.test.ts:39` compares the response to `PROMPT_PACKS`. The e2e pins now expect both ids, and the implementer ran them with the password set: 11 passed, 1 skipped (the unset-password 503 test). The route and the password gate are unchanged.
8. Pack content reaches a response only through `POST /api/packs`: **pass**. Only `index.ts` and the tests import `pop-culture`, no client file reaches it, and the boundary test passes. I did not run the build. Implementer-7 reports `npm run build` passing, and no production code changed since then.
9. The PR is left for the owner's manual merge, and the report lists the prompt texts and entry counts: **pass**. See implementer-7, "Content for the owner".
10. Lint, typecheck, and the unit suite pass; one-pack pins are listed: **pass**.
    - Lint and typecheck are clean (I ran them).
    - The pre-existing tests edited are `packs.test.ts:174` (`>= 1` to `>= 2`, which Scope allows) and the two e2e one-pack pins. Implementer-9 lists the pins under Scope's existing-test rule.
    - `route.test.ts` and `unlock.test.ts` compare to `PROMPT_PACKS` and were not edited, as Scope says.
    - A repo-wide search finds no other `"classics"` id pin.
11. No INVARIANTS.md regressions: **pass** (see below).
12. Rework 1 criterion: both specs expect `["classics", "pop-culture"]`, and the "exactly one pack" test is renamed: **pass**. Evidence: `packs-api.spec.ts:59` and `packs-classics.spec.ts:31,33`.

## Invariants touched

- **No answer shown before the reveal:** no `src/app/**` or `src/components/**` file changed. Holds.
- **One server-side matching function:** no matching code changed. Holds.
- **Room password gates the room:** no route or room read changed. Holds.
- **Prompts stay hidden until played:** the pack is server-only. It reaches the browser only through `PROMPT_PACKS` -> `unlock.ts:12` -> `POST /api/packs`, which is the M4 pack exception, and never through a room payload. Holds.

## Spec checklist

- **Contracts:** no new field, API, or metric name.
- **Scope:** no picker UI, no format or gate change, no generated content, and no open question answered with an invented constant.
- **Naming:** `POP_CULTURE_PACK` and `pop-culture` follow `CLASSICS_PACK` and `classics`.
- **Game rules items:** no component, comparison, route, or room payload changed.

All items hold.

## Mutation record check

`mutation-items.sh <task checkout> origin/main` printed 11 items. Each one has a row whose failing `file:line` is its own:

| Item | Report | Failing line |
|---|---|---|
| `e2e/packs-api.spec.ts:59` | implementer-9 | :59 |
| `e2e/packs-classics.spec.ts:31` (test) and :33 | implementer-9 | :33 |
| `packs.test.ts:174` | implementer-7 | :174 |
| `packs.test.ts:217` (test) and :218 | implementer-7 | :218 |
| `packs.test.ts:219` | implementer-7 | :219 |
| `packs.test.ts:222` (test) and :223 | implementer-7 | :223 |
| `packs.test.ts:226` (test) and :228 | implementer-7 | :228 |

The `packs.test.ts` items and the code their breaks ran against have not changed since implementer-7 recorded them.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so I skipped this section.

## Non-blocking notes

- **Merge with SCH-055:** SCH-055 also edits these two specs (the password constant). Whichever ticket merges second must keep `["classics", "pop-culture"]` at both pins.
- **Untested row breaks:** implementer-7 did not break the Friends, Harry Potter, and Bond rows of the set-size table one by one. They run the same `toHaveLength` assertion as the rows that were broken, so I count them as live.
- **Next pack ticket:** `packs.test.ts:218` and the two e2e pins pin the full id list. The next pack ticket will edit all three.
- **Owner review:** this PR changes a pack file, so it is never auto-merged (PROJECT.md Decisions 2026-11-28). The owner reviews the content.

## Coverage

- **Files reviewed:** all six changed files. I compared the two e2e specs against the rest of each file. The `packs[0]` and `const [pack]` reads still select Classics.
- **Other checks:**
  - I searched the repo-wide e2e and src for other one-pack pins and found none.
  - README's "Prompt packs" section states no pack count.
  - I checked INVARIANTS, spec-checklist, and LESSONS (empty).
- **Commands run:** `npm run lint && npm run typecheck` (clean) and vitest on the pack-related tests (106 passed). I ran these in the task checkout, which is still clean. I did not run the full unit suite or the build, because the delta touches only e2e files. I ran no e2e specs; that is the implementer's record.
- **UI inspection:** not run, because the diff changes no UI.
- **REPO.md Review checklist:**
  - Every diff: no Next.js API use, and no `"use client"` file changed.
  - App UI and Shared code: no matching path or `next.config.ts` change.
- **LSP:** not used. I found callers with a repo-wide search instead.

## Verdict
verdict: APPROVE
tip: bace791de1deda8938a35c52fa6d22e81c3d754c
