# SCH-071 review 10 (rework 1)

Branch `sch-071-fish-mirror-reduced-motion`, tip `bbb76b20d8b31bfa93879c7726f538b66f403d73`, base `origin/main` (077219f). I reviewed the full branch diff `origin/main...HEAD`, as the manager asked, and checked both Required fixes from review 8.

Both fixes landed. The production code (`fish.tsx`, `globals.css`) has not changed since review 8, which found no defect in it. I found no blocking findings.

## Rework 1 Required fixes

- [x] `e2e/look-lobby-round.spec.ts:138`: the local `running` helper is gone (diff `d95afe5..HEAD`).
  - `:139` is now `expect(await runningAnimationNames(page, "[data-testid=lobby-tank] svg")).toContain("bob");`, word for word.
  - The old `:155-156` is now `await expectStillUnderReducedMotion(page);` at `:153`. It is imported from `./helpers` (`:10`).
  - The Mutation checks were re-run, and the report quotes the new `at` hash.
  - The commit changes nothing else (`git diff --stat d95afe5..HEAD`: only this file, +2/-5).
- [x] Bug regression: implementer report 9 has a `## Bug regression` section for base 077219f93d. It records three failures:
  - `fish.test.tsx:77`: the flip+bob row is missing `-scale-x-100`.
  - `reveal-view.test.tsx:129`: the received class is `... motion-safe:animate-bobflip`.
  - `e2e/look-lobby-round.spec.ts:141`: expected length 1, received 0, because no fish has a negative computed `scale`.

  `:141` is the ticket's expected `:143`, shifted by this pass's edit. It is the mirror assertion, so it names the bug. The bob-running precondition at `:139` passed at the base, so the failure did not come from setup or another assertion.

## Blocking findings

None.

## Acceptance criteria

1. **pass.** The `fish.test.tsx:72` row expects `-scale-x-100` and `motion-safe:animate-bob`, and lacks `motion-safe:animate-bobflip`. The flip-only (`:70`) and bob-only (`:71`) rows are unchanged and still pass against `fish.tsx:33-34`. The base fails at `:77`. Mutation rows fail at `:77` and `:78`.
2. **pass.** `look-lobby-round.spec.ts:153-155` sets `reduce` through the shared helper. The helper asserts that no animation runs in the whole document (`helpers.ts:70`). Exactly one of the four fish has a negative computed `scale` x. Mutation `motion-safe:-scale-x-100` fails `:155`, so the test fails if the mirror depends on the animation.
3. **pass.** `:138-141`: with no motion preference, `bob` runs and exactly one of four bobbing fish has a negative `scale` x. `lobby-tank.tsx:54` passes `bob` to every fish, so the other three are the unflipped bobbing fish (`scale` none, read as 1). The base fails at `:141`.
4. **pass.**
   - `:143-151` sets `rotate(10deg)` inline on the flipped fish's own element.
   - It polls until the animation has left its delay (`lobby-tank.tsx:56` staggers delays).
   - It then matches the rotate matrix, where cos 10deg = 0.98 and sin 10deg = 0.17.
   - The mutation that puts the keyframes back on `transform` fails `:151`.
5. **pass.** `reveal-view.test.tsx:128-131`. The base fails at `:129`. The mutation rows fail at `:129`, `:130` and `:131`.
6. **pass.** `look-home.spec.ts:9` `KEYFRAMES` no longer lists `bobflip`. At the tip, `git grep bobflip` finds it only in the test `lacks`/`not.toContain` checks (`fish.test.tsx:69-72,80`, `reveal-view.test.tsx:131`). The `@keyframes bobflip` block and `--animate-bobflip` are gone from `globals.css`.
7. **pass.** See Invariants touched.

## Invariants touched

- **No answer shown before the reveal** (`src/components/**`, `src/app/**`): holds. Only CSS classes and keyframes changed, and nothing new is rendered.
- **One server-side matching function** (`src/**`): holds. No comparison code changed.
- **Prompts stay hidden until played** (`src/**`): holds. No payload changed.
- **Room password gates the room:** the diff touches none of its paths.

## spec-checklist

- Contracts: no field, API or metric names changed.
- Scope:
  - No Out of scope item is touched. The bob distance (-3px) and timing (2.4s) are unchanged, no other keyframe changed, and the reduced-motion backstop at `globals.css:109-111` is unchanged.
  - No open question is answered with a constant.
- Naming: no new names.
- Game rules: all four items hold.

## Mutation record check

- I ran `mutation-items.sh` over `origin/main..HEAD`. It gives `at bbb76b20d8b31bfa93879c7726f538b66f403d73 7d9839373d7e7aa7`, the same hash implementer report 9 quotes. No acceptance-test report exists for this ticket.
- The script prints 10 items: spec `:120` (test), `:128`, `:139`, `:141`, `:151`, `:155`, `fish.test.tsx:72` (row), and `reveal-view.test.tsx:129`, `:130`, `:131`. Each item has a row, and each row's failing line is the item's own.
- The `:153` helper call is not a script item. It has a row anyway: it fails inside the helper at `helpers.ts:70`.

## Pre-existing tests edited

`fish.test.tsx:72`, `reveal-view.test.tsx:128-131` and `look-home.spec.ts:9` were edited. The ticket's Scope test rule names all three. No other pre-existing assertion changed.

## Doc claims

None added. The removed `fish.tsx` comment described the `bobflip` branch, which is also gone.

## Lint

I ran `npm run lint` and `npm run typecheck` in the task checkout at `bbb76b2`, with a clean tree. Both are clean.

## Review bot

`REPO.md` has no `reviewBot` block, so this step was skipped. There are no bot findings to reconcile.

## Conventions

- The new test now uses the spec's own `runningAnimationNames` (`look-lobby-round.spec.ts:43`, also used at `:103`) and the shared `expectStillUnderReducedMotion` (`e2e/helpers.ts:65`, also used at `:76` and `:92`). This matches the `e2e/helpers.ts` exemplar.
- `joinMany`, `joinThroughForm` and `tank` are the file's existing helpers.
- The class-array style in `fish.tsx:31-38` uses `filter(Boolean).join(" ")`, as the previous line did.

## UI inspection

Not re-run. Review 8 ran it at `d95afe5`, and `git diff --stat d95afe5..HEAD` changes only `e2e/look-lobby-round.spec.ts`. No `src/` file has changed since `d8d4834`, so the rendered UI is the same one review 8 inspected. That inspection found:

- The lobby slot-3 fish and the reveal lone fish have `scale: -1 1` under both motion settings.
- The unflipped fish have `scale: none`.
- Nothing overflows, overlaps or breaks mid-word, at 375 and 1280 px.

## Repo review checklist

- Every diff:
  - No Next.js API use changed.
  - No `"use client"` file changed.
  - No request-data reads were added.
- App UI (`src/app/globals.css`): no new game state and no answer normalization.
- Shared code (`src/components/**`): no `next.config.ts` change.

## Non-blocking notes

- `fish.test.tsx:79` (`not.toContain("animate-bob")` on an array of exact class names) can never fail. It is pre-existing and outside the unit, and both the implementer and review 8 flagged it. It is a BACKLOG candidate.
- The test reads the mirror at `:140` before the poll at `:147` shows the flipped fish's animation is active (it may still be in its delay). The animation does not set `scale`, and a regression that moved the mirror into the keyframes would read `none` during the delay and fail. So this does not weaken the check.

## Coverage

- Reviewed:
  - `src/components/fish/fish.tsx`
  - `src/app/globals.css`
  - `src/components/fish/fish.test.tsx`
  - `src/components/room/reveal-view.test.tsx`
  - `e2e/look-home.spec.ts`
  - `e2e/look-lobby-round.spec.ts`
- Read for context: `e2e/helpers.ts`, `src/components/room/lobby-tank.tsx`, `playwright.config.ts`, review 8, implementer report 9.
- Not present:
  - `LESSONS.md` has no entries.
  - `REVIEW.md` does not exist.
  - There is no design doc (Milestone none).
- Not run, per the review rules: unit, acceptance and browser tests.

## Verdict
verdict: APPROVE
tip: bbb76b20d8b31bfa93879c7726f538b66f403d73
