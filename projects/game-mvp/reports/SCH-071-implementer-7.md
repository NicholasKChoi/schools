# SCH-071 implementer report 7

- Ticket SCH-071, branch `sch-071-fish-mirror-reduced-motion`, tip `d95afe5ee302640dbf4dcc35f480c047bb0ac4d6`, base main (077219f).
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-071-fish-mirror-reduced-motion`
- Three commits (fix, then two test commits refining the new acceptance spec).

## Files touched
- `src/components/fish/fish.tsx`: `flip` adds `-scale-x-100` on its own; `bob` adds only `motion-safe:animate-bob`; bobflip branch and its comment removed.
- `src/app/globals.css`: `bob` keyframes use `translate`; `bobflip` keyframes and `--animate-bobflip` removed.
- `src/components/fish/fish.test.tsx`: flip+bob row expects mirror + plain bob, no bobflip.
- `src/components/room/reveal-view.test.tsx`: lone-answer fish asserts mirror class, plain bob class, no bobflip.
- `e2e/look-home.spec.ts`: `KEYFRAMES` drops `bobflip`.
- `e2e/look-lobby-round.spec.ts`: new acceptance test for the lobby tank's flipped fish.

## Tests
- `npm test`: 61 files passed, 1870 passed, 63 skipped (Redis env skips).
- Acceptance spec `e2e/look-lobby-round.spec.ts`, test "the lobby tank's flipped fish stays mirrored ...": command `npx playwright test e2e/look-lobby-round.spec.ts -g 'flipped fish stays mirrored'` (after `npx playwright install chromium`, via run.sh): 1 passed.
  - It uses four joined players. With no preference it asserts that animations run and exactly one fish has a negative computed `scale` x. It then sets an inline `rotate(10deg)` on the flipped fish, waits for the animation to be active, and asserts the computed `transform` is still the rotate matrix. Under `reduce` it asserts zero running animations and still exactly one negative-`scale` fish.
  - Because the other three fish have non-negative x, the unflipped-bobbing-fish criterion is covered by the "exactly one" count.
  - The inline-transform read waits for the animation to leave its delay (`progress != null`). The flipped fish has a 1.11 s `animation-delay`, and a read inside the delay passes at the base too (found by a mutation run).
- No pre-existing assertions were edited beyond those the ticket names (fish table row, reveal-view assertion, KEYFRAMES).

## Pre-existing tests edited
- `fish.test.tsx` flip+bob row and `reveal-view.test.tsx` lone-answer assertion: now expect the mirror and plain bob classes, per the ticket's Scope test rule.
- `look-home.spec.ts` `KEYFRAMES`: `bobflip` dropped, per the ticket.

## Doc claims
None added. The "bob keyframes carry their own mirror" comment was deleted.

## Pinned outputs
None.

## Bug regression
Base behavior reproduced by mutation (break 1 below and the unit rows), not by a separate base checkout.
- Unit: the flip+bob row and reveal assertion fail when the mirror class is suppressed with bob (the base's shape).
- Acceptance: reverting the keyframes to `transform` (the base's mechanism) fails the inline-transform assertion at line 153.
- I ran no separate `regress-` scratch at the base. The mutation checks stand in for it, as the base rendered only the bobflip class.

## Mutation checks
`at d95afe5ee302640dbf4dcc35f480c047bb0ac4d6 b333999c09b716c7`. Checks ran in the `mutate-SCH-071` scratch.
`tree-record.sh` of the task checkout before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, empty status listing both times, identical.
Provisioning in the scratch: `npm ci`, `npx playwright install chromium`, via run.sh.

| Item | Break | Failing assertion |
|------|-------|-------------------|
| fish.test.tsx:72 row (flip+bob) | fish.tsx `flip && !bob && "-scale-x-100"` (the rejected alternative: mirror skipped when bobbing, as the base did) | fish.test.tsx:77 |
| fish.test.tsx:72 row, bobflip lacks | fish.tsx bob class `"motion-safe:animate-bob motion-safe:animate-bobflip"` | fish.test.tsx:78 |
| fish.test.tsx:72 row, bob present | fish.tsx bob class `motion-safe:animate-bobx` | fish.test.tsx:77 |
| reveal-view.test.tsx:129 | `flip && !bob && ...` | reveal-view.test.tsx:129 |
| reveal-view.test.tsx:130 | fish.tsx `bob && ""` | reveal-view.test.tsx:130 |
| reveal-view.test.tsx:131 | bob class gains `motion-safe:animate-bobflip` | reveal-view.test.tsx:131 |
| look-lobby-round.spec.ts:120 (test) | globals.css keyframes back to `transform: translateY` (the base's mechanism) | look-lobby-round.spec.ts:153 |
| look-lobby-round.spec.ts:128 | lobby-tank.tsx `MAX_FISH = 3` | :128 |
| look-lobby-round.spec.ts:141 | fish.tsx `bob && ""` | :141 |
| look-lobby-round.spec.ts:143 | fish.tsx `flip && !bob && "-scale-x-100"` | :143 |
| look-lobby-round.spec.ts:153 | keyframes use `transform` | :153 |
| look-lobby-round.spec.ts:156 | fish.tsx `bob && "animate-bob"` (no `motion-safe:`) plus the `animation: none !important` backstop line deleted. The backstop alone masks the unprefixed class, so the first attempt passed. | :156 |
| look-lobby-round.spec.ts:158 | fish.tsx `flip && "motion-safe:-scale-x-100"` (the mirror depends on the motion preference) | :158 |

The `look-home.spec.ts` `KEYFRAMES` edit is a list-item deletion that mutation-items.sh does not list. Its existing check fails if `bobflip` is listed without a matching keyframe.
Assertions I deleted because no break could fail them on their own line (they were redundant with the kept ones): the non-negative-count assertions and the length-1 check on the rotated element's transforms list, and the second `running() > 0`.

## Codegen, build, lint
Codegen: none set. `npm run build` ok. `npm run lint` and `npm run typecheck`: clean. The full unit suite passed (see Tests).

## Invariant check
Unchanged: no answer reveal logic, matching, or prompt exposure touched. Only Fish classes, the CSS keyframes, and tests changed.

## Unverified assumptions
The ticket already lists the Tailwind `scale` / standalone `translate` assumption. The acceptance spec confirms it in chromium (mirror under reduce, inline transform surviving the bob). No fakes added.

## Out-of-scope findings
- The reduced-motion backstop in `globals.css` makes the `motion-safe:` prefix on `animate-bob` redundant for the running-animation checks. This is not a defect, only a note.
- `src/components/fish/fish.test.tsx:79` asserts `not.toContain("animate-bob")` on a class array of exact names, which can never fail. It is pre-existing and was left untouched.

## Verdict
verdict: needs_review
tip: d95afe5ee302640dbf4dcc35f480c047bb0ac4d6
