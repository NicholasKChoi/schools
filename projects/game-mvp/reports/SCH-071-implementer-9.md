# SCH-071 implementer report 9 (rework 1)

- Ticket SCH-071, branch `sch-071-fish-mirror-reduced-motion`, tip `bbb76b20d8b31bfa93879c7726f538b66f403d73`, base 077219f93d091e9889e743432050e45b3aee22cf.
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-071-fish-mirror-reduced-motion`
- `checkout.sh task` reused the checkout with no `origin/<branch>` ref, so no own-commit check applied. Tip was unchanged by the call (d95afe5).

## Required fixes (Rework 1)
- [x] `e2e/look-lobby-round.spec.ts:138` - local `running` helper deleted; `:139` is now `expect(await runningAnimationNames(page, "[data-testid=lobby-tank] svg")).toContain("bob");`; `:153` is now `await expectStillUnderReducedMotion(page);` (already imported from `./helpers`). Mutation rows re-run (below) with the new hash.
- [x] Branch's `fish.test.tsx`, `reveal-view.test.tsx`, and the lobby acceptance test run against base (see Bug regression).

## Files touched
- `e2e/look-lobby-round.spec.ts`: reuse `runningAnimationNames` and `expectStillUnderReducedMotion`; no other file changed this pass.

## Tests
- Acceptance spec `e2e/look-lobby-round.spec.ts`, command `npx playwright install chromium >/dev/null 2>&1 && npx playwright test e2e/look-lobby-round.spec.ts -g 'flipped fish stays mirrored'` (via run.sh): 1 passed at the tip.
- No pre-existing test edited this pass. Unit files unchanged since the last report (full suite passed there: 61 files, 1870 passed, 63 Redis skips).

## Doc claims
None added.

## Pinned outputs
None.

## Bug regression
Base 077219f93d091e9889e743432050e45b3aee22cf, in the `regress-SCH-071` scratch (branch test files copied in, `npm ci`, scratch removed afterward).
- `npx vitest run src/components/fish/fish.test.tsx src/components/room/reveal-view.test.tsx`: 2 failed, 81 passed.
  - `src/components/fish/fish.test.tsx:77` (flip true, bob true row): `expected [ 'inline-block', 'shrink-0', …(2) ] to include '-scale-x-100'`.
  - `src/components/room/reveal-view.test.tsx:129`: `expected 'inline-block shrink-0 align-middle mo…' to contain '-scale-x-100'`; received `inline-block shrink-0 align-middle motion-safe:animate-bobflip`.
- `npx playwright test e2e/look-lobby-round.spec.ts -g 'flipped fish stays mirrored'`: failed at `e2e/look-lobby-round.spec.ts:141` `expect(bobbing.filter((x) => x < 0)).toHaveLength(1)`; expected length 1, received 0 (no fish has a negative computed `scale` x at the base). The ticket expected `:143`; the line is 141 after this pass's edit (the bob-running assertion at 139 passed at base).

## Mutation checks
`at bbb76b20d8b31bfa93879c7726f538b66f403d73 7d9839373d7e7aa7` (final tip run gives the same hash; no test file changed after).
Ran in the `mutate-SCH-071` scratch. `tree-record.sh` of the task checkout before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, empty status listing, identical. Provisioning: `npm ci`, `npx playwright install chromium`, via run.sh.

| Item | Break | Failing assertion |
|------|-------|-------------------|
| look-lobby-round.spec.ts:120 (test) | globals.css `bob` keyframes back to `transform: translateY` (base's mechanism) | look-lobby-round.spec.ts:151 |
| look-lobby-round.spec.ts:128 | lobby-tank.tsx `MAX_FISH = 3` | :128 |
| look-lobby-round.spec.ts:139 | fish.tsx `bob && ""` | :139 |
| look-lobby-round.spec.ts:141 | fish.tsx `flip && !bob && "-scale-x-100"` (rejected alternative: mirror dropped when bobbing, as base) | :141 |
| look-lobby-round.spec.ts:151 | keyframes use `transform` | :151 |
| look-lobby-round.spec.ts:153 (helper call; fails inside it at helpers.ts:70 `expect(running).toBe(0)`) | fish.tsx `bob && "animate-bob"` (no `motion-safe:`) plus `animation: none !important` deleted from globals.css | helpers.ts:70, called from :153 |
| look-lobby-round.spec.ts:155 | fish.tsx `flip && "motion-safe:-scale-x-100"` (mirror depends on motion preference) | :155 |
| fish.test.tsx:72 row | `flip && !bob && ...` | fish.test.tsx:77 |
| fish.test.tsx:72 row, bobflip absent | bob class gains `motion-safe:animate-bobflip` | fish.test.tsx:78 |
| fish.test.tsx:72 row, plain bob present | bob class `motion-safe:animate-bobx` | fish.test.tsx:77 |
| reveal-view.test.tsx:129 | `flip && !bob && ...` | :129 |
| reveal-view.test.tsx:130 | `bob && ""` | :130 |
| reveal-view.test.tsx:131 | bob class gains `motion-safe:animate-bobflip` | :131 |

## Codegen, build, lint
Codegen none set. `npm run lint` and `npm run typecheck` clean this pass; build and full unit suite unchanged since the last pass (a spec-only change since).

## Invariant check
Upheld: only an e2e spec changed this pass.

## Unverified assumptions
No additions; the ticket's Tailwind `scale` / standalone `translate` assumption is exercised by the spec in chromium.

## Out-of-scope findings
- `src/components/fish/fish.test.tsx:79` `not.toContain("animate-bob")` on an exact-name class array can never fail (pre-existing, untouched).

## Verdict
verdict: needs_review
tip: bbb76b20d8b31bfa93879c7726f538b66f403d73
