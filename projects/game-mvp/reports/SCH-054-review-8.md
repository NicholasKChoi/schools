# SCH-054 review 8

- Branch `sch-054-pop-culture-pack`, tip `dc6c60600ad8659d642838f9db8c4fa87a057302`, base `origin/main` (ce2060e), not stacked. Full review (first review of this ticket).
- Diff: `src/lib/packs/pop-culture.ts` (new), `src/lib/packs/index.ts`, `src/lib/packs/packs.test.ts`, `src/lib/game/server-only-boundary.test.ts`.

## Blocking findings

1. `e2e/packs-api.spec.ts:59` - contract - the spec "the right password, padded with spaces, returns the shipped pack list with no-store" still asserts `body.packs.map((p) => p.id)` equals `["classics"]`. This branch makes `PROMPT_PACKS = [CLASSICS_PACK, POP_CULTURE_PACK]`, so with `PACKS_PASSWORD` set the spec now fails. The spec is on the base (added by c736c33 and ce2060e). The ticket's existing-test rule (Scope: "a test that pins one shipped pack (... the id list `["classics"]` ...) now expects both packs") covers it. The implementer's report says "No test pinned a one-pack list", which is wrong. Direction: expect `["classics", "pop-culture"]`. This is an implementer-edited acceptance spec, so: run `commands.acceptanceSetup`, then run this file alone with `PACKS_PASSWORD` set (without it the test is skipped and cannot fail), mutation-check it, and list it in the report as a one-pack pin. Break to record: `src/lib/packs/index.ts:6` back to `[CLASSICS_PACK]`. Before the break the ids are `["classics", "pop-culture"]`; after it they are `["classics"]`, and the spec fails at :59.
2. `e2e/packs-classics.spec.ts:31,33` - contract - the spec "the unlocked list holds exactly one pack, Classics, ..." asserts `packs.map((p) => p.id)` equals `["classics"]`. It is on the base, it fails on this branch when `PACKS_PASSWORD` is set, and the same ticket rule covers it. Its name also claims "exactly one pack", which is no longer true. Direction: rename the test to "the unlocked list holds Classics first, with a theme and the seven prompts in order" and expect `["classics", "pop-culture"]` at :33. The `packs[0]` and `const [pack]` reads still select Classics, so they need no edit. Run, mutation-check, and record this file the same way as finding 1. Use the same break (`index.ts:6` to `[CLASSICS_PACK]`), which turns `["classics", "pop-culture"]` into `["classics"]` and fails at :33.

## Acceptance criteria

1. Id, name, theme, prompts, order; `PROMPT_PACKS` order; `getPack("pop-culture")`: **pass**. Evidence: `pop-culture.ts:5-8`; the 7 texts match Scope in order (`packs.test.ts:223`); `index.ts:6`; `packs.test.ts:218-219`. The theme is one line and passes the 80-character bound. No prompt text changed.
2. `checkPack` over `PROMPT_PACKS`, both packs pass every rule: **pass**. `packs.test.ts:173-177` passes. I ran it (106 tests across `src/lib/packs`, the boundary test, and `src/app/api/packs`, all passed).
3. A test fails with fewer than 2 packs: **pass**. The `>= 2` check at `packs.test.ts:174` runs before the loop. The implementer's record breaks `index.ts` to `[CLASSICS_PACK]` and it fails at :174.
4. Set-size table keyed by prompt text: **pass**. `packs.test.ts:207-229` sizes are 4, 5, 6, 5, 7, 6, 9, matching Scope. The table is keyed by text through `find`. The order test at :223 catches a reordered or renamed prompt. The record covers a dropped entry, an added entry, and a changed text.
5. Owner-reviewed content: **unverified (owner's call)**. From reading the data: the boundary cases are handled as Scope fixes them. There is no Pete Best or Sutcliffe. The Spice nicknames are aliases. There are no recurring Friends characters and no Grandpa. Cursed Child, Fantastic Beasts, Rogue One, Solo, and the animated films are absent. The Bonds are the six Eon actors. No entry has more than 4 aliases (`MAX_ALIASES_PER_ENTRY` is 5). The implementation report lists every entry and states the Bond set is "as of the current cast".
6. `pop-culture` in `SERVER_ONLY_MODULES`, file starts with `import "server-only"`: **pass**. Evidence: `server-only-boundary.test.ts:22` and `pop-culture.ts:1`. The boundary test passes, and only `index.ts` and the test import the module.
7. `POST /api/packs` returns both packs; wrong or unset password returns no content: **pass** at the unit level. `route.test.ts:39` compares to `PROMPT_PACKS`, and the route and gate are unchanged. The e2e specs that pin the old one-pack list are findings 1 and 2.
8. Pack content only through `POST /api/packs`: **pass**. No room payload or `/api/rooms` file changed, no client file imports the packs, and the boundary test passes. I did not run the build; the implementer reports `npm run build` passing.
9. PR left for the owner's manual merge, report lists texts and counts: **pass**. See implementer-7, "Content for the owner".
10. Lint, typecheck, unit suite; pre-existing tests keep their assertions except one-pack pins, listed: **fail**. Lint and typecheck are clean (I ran them). The changed unit tests pass. But two pre-existing one-pack pins (findings 1 and 2) were neither updated nor listed. The one listed edit (`packs.test.ts:174`, `>= 1` to `>= 2`) is allowed by Scope.
11. No INVARIANTS.md regressions: **pass** (see below).

## Invariants touched

- No answer shown before the reveal (`src/app/**`, `src/components/**`): not touched. Holds.
- One server-side matching function: no matching code changed. Holds.
- Room password gates the room: no route or room read changed. Holds.
- Prompts stay hidden until played: the new pack is server-only and reaches the browser only through `PROMPT_PACKS` -> `unlock.ts:12` -> `POST /api/packs` (the M4 pack exception). No room payload includes it. Holds.

## Spec checklist

- Contracts (Key surfaces names): no new field, API, or metric name. Holds.
- Scope (Out of scope, invented constants): no picker UI, no format or gate change, no generated content, no open question answered. Holds.
- Naming: `POP_CULTURE_PACK` and `pop-culture` follow `CLASSICS_PACK` and `classics`. Holds.
- Game rules items: the diff changes no component, comparison, route, or room payload. Holds.

## Mutation record check

`mutation-items.sh` on `origin/main` printed 8 items: `packs.test.ts` :174, :217, :218, :219, :222, :223, :226, :228. Every one has a row in implementer-7's Mutation checks with a failing `file:line` that is its own assertion.

## Bot reconciliation

`REPO.md` has no `reviewBot` block. Skipped.

## Non-blocking notes

- Coordination with SCH-055 (manager's question): the specs are on this branch's base, so SCH-054 must update them now. That is findings 1 and 2, blocking. SCH-055 (`sch-055-pack-picker`) reportedly also pins these two specs to exactly `["classics"]`. Whichever of the two merges second must list `pop-culture` in both specs; flag it to whoever rebases SCH-055.
- Implementer-7 says the Friends, Harry Potter, and Bond rows of the set-size table were not broken one by one. The script does not print data rows as items. Each row runs the same `toHaveLength` assertion with its own text and size, so a dropped or added entry in any of those lists fails its row. I count them as live, but a per-row break would make the record complete.
- `packs.test.ts:218` pins the full id list `["classics", "pop-culture"]`. That is criterion 1's order check, but the next pack ticket will have to edit it.
- Bond entries are ordered by familiarity rather than the ticket's chronological listing. That is allowed ("most common first") and is the owner's content call.

## Coverage

- Reviewed all four changed files, against `classics.ts`, `index.ts`, `unlock.ts`, `route.test.ts`, `unlock.test.ts`, every e2e spec that mentions packs, README "Prompt packs", design/M4.md content rules, INVARIANTS, spec-checklist, LESSONS (empty), and AGENTS.md.
- Ran `npm run lint && npm run typecheck` (clean) and vitest on `src/lib/packs`, the boundary test, and `src/app/api/packs` (106 passed). I did not run the full unit suite or the build; the implementer reports both passing.
- UI inspection: not run, because the diff changes no UI.
- REPO.md Review checklist: Every diff applies (no Next.js API use, no `"use client"` file changed). Shared code: no `next.config.ts` change. App UI: not touched.
- LSP not used. I found callers of `PROMPT_PACKS` and `getPack` with a repo-wide search instead.

## Required fixes

- [ ] e2e/packs-api.spec.ts:59 - expect `["classics", "pop-culture"]`. Run `commands.acceptanceSetup` and then this file alone with `PACKS_PASSWORD` set, mutation-check it by setting `src/lib/packs/index.ts:6` to `[CLASSICS_PACK]` (it must fail at :59), and list it in the report as a one-pack pin under the ticket's existing-test rule.
- [ ] e2e/packs-classics.spec.ts:31 - rename the test to "the unlocked list holds Classics first, with a theme and the seven prompts in order" and expect `["classics", "pop-culture"]` at :33. Run this file alone with `PACKS_PASSWORD` set, mutation-check it with the same `index.ts:6` break (it must fail at :33), and list it in the report as a one-pack pin.

## Verdict
verdict: REQUEST_CHANGES
tip: dc6c60600ad8659d642838f9db8c4fa87a057302
text-only: no
