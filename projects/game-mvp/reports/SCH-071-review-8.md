# SCH-071 review 8

Branch `sch-071-fish-mirror-reduced-motion`, tip `d95afe5ee302640dbf4dcc35f480c047bb0ac4d6`, base `origin/main` (077219f). First review of this ticket (full branch, not delta mode).

The fix matches the ticket. `Fish` now adds `-scale-x-100` whenever `flip` is set and only `motion-safe:animate-bob` for `bob`. The `bob` keyframes move the fish with `translate`. `bobflip` is gone from the CSS, the theme variable, the code and the tests. Lint and typecheck are clean, and the UI inspection shows the mirror holds under reduced motion. There are two blocking findings, both in the test evidence or the test code. The production code has none.

## Blocking findings

1. `e2e/look-lobby-round.spec.ts:138-141,155-156` - convention - The test adds its own `running()` helper and an inline "emulate reduce, then count running animations is 0" block. These copy two helpers this spec already uses: `expectStillUnderReducedMotion` from `e2e/helpers.ts:65`, used by the sibling tests at `e2e/look-lobby-round.spec.ts:75` and `:91`, and the file's own `runningAnimationNames` (`:43`), used by the sibling bob test at `:100` (`expect(await runningAnimationNames(page, "[data-testid=lobby-tank] svg")).toContain("bob")`). The `e2e/helpers.ts` exemplar says a spec imports these helpers and never keeps a local copy. With two copies of one check, the next change to the reduced-motion check reaches only one of them. Also, the local copy counts only the fish's animations, while the shared helper checks the whole document. - Direction: delete `running`. Replace `:141` with `expect(await runningAnimationNames(page, "[data-testid=lobby-tank] svg")).toContain("bob");`. Replace `:155-156` with `await expectStillUnderReducedMotion(page);`, which already sets `reducedMotion: "reduce"`. Re-run the mutation rows for the changed lines (`:141` breaks on `fish.tsx` `bob && ""`; the helper line breaks on an unprefixed `animate-bob` plus a deleted backstop line, as in the current `:156` row).
2. `src/components/fish/fish.test.tsx:72`, `src/components/room/reveal-view.test.tsx:129`, `e2e/look-lobby-round.spec.ts:120` - test - This is a Bug ticket, but nothing records the regression tests failing at the base. The implementer's report says "I ran no separate `regress-` scratch at the base. The mutation checks stand in for it". common.md (Processes) requires an acceptance spec the implementer adds on a Bug ticket to be run at the base. The Bug rule requires a record of the regression test failing at the base on the assertion that names the bug. The stand-in mutations are not the base: `flip && !bob && "-scale-x-100"` renders the plain bob class, where the base renders only `motion-safe:animate-bobflip`, and "keyframes back to `transform`" keeps the new `-scale-x-100` class. - Direction: in a scratch, check out the base's `src/` with the branch's tests, then run `fish.test.tsx`, `reveal-view.test.tsx`, and the new lobby acceptance test alone. Record each failing `file:line` and its message under a `## Bug regression` section, with the base SHA. Expected results: the unit row fails at `fish.test.tsx:77` (missing `-scale-x-100`), and `reveal-view.test.tsx` fails at `:129`. The acceptance test is expected to fail at `:143`: at the base, computed `scale` is `none` on every fish, so the count is 0, not 1. That line is the mirror check, so it counts as failing on the bug. If you want the base run to hit the reduced-motion assertion first, run the `reduce` block before the `no-preference` block. That order is optional.

## Acceptance criteria

1. pass - `fish.test.tsx:69-72`: the flip+bob row expects `-scale-x-100` and `motion-safe:animate-bob` and lacks bobflip. The flip-only and bob-only rows are unchanged and match. Mutation rows fail on `:77` and `:78`.
2. pass - `look-lobby-round.spec.ts:155-158` checks, under `reduce`, zero running animations and exactly one fish with a negative `scale` x. The mutation `motion-safe:-scale-x-100` fails `:158`. Inspection: lobby slot 3 under `reduce` has computed `scale: -1 1` and `animation-name: none`.
3. pass - `:140-143` checks, with no motion preference, that animations run and exactly one of the four bobbing fish has a negative `scale` x. The other three fish also bob (`lobby-tank.tsx:52-57` passes `bob` to every fish), so "exactly one" covers the unflipped case. Inspection: the three unflipped fish have `scale: none`.
4. pass - `:145-153` sets `rotate(10deg)` on the flipped fish's own element. It polls until the animation leaves its 1.11 s delay, then matches the rotate matrix. The mutation "keyframes use `transform`" fails `:153`.
5. pass - `reveal-view.test.tsx:128-131`. Mutation rows fail on `:129`, `:130` and `:131`. Inspection: the reveal lone-answer fish has `scale: -1 1` under both motion settings.
6. pass - `look-home.spec.ts:9` `KEYFRAMES` drops `bobflip`. `git grep bobflip` at the tip finds it only in test `lacks` lists. The unit row asserts no bobflip class.
7. pass - see Invariants.

## Invariants touched

- No answer shown before the reveal (`src/app/**`, `src/components/**`): holds. Only class names and keyframes changed; nothing new is rendered.
- One server-side matching function (`src/**`): holds. No comparison code changed.
- Prompts stay hidden until played (`src/**`): holds. No payload changed.
- Room password gates the room: not affected (no route or lib change).

## spec-checklist

Contracts: no field, API or metric names changed. Scope: no Out of scope item is implemented. The bob distance and timing, the other keyframes and the backstop rule are unchanged. No open question is answered with a constant. Naming: no new names. Game rules items (all four): hold. No answer rendering, matching, password or payload code is touched.

## Mutation record check

`mutation-items.sh` over `origin/main..HEAD` gives `at d95afe5 b333999c09b716c7`, which matches the implementer report's quoted hash. No acceptance-test report exists for this ticket. All 11 items have a row whose failing line is the item's own (row items fail on the row's `has`/`lacks` assertions at `:77`/`:78`). The `look-home.spec.ts` `KEYFRAMES` deletion is not an item.

## Pre-existing tests edited

The only edits are `fish.test.tsx:72`, `reveal-view.test.tsx:128-131`, and `look-home.spec.ts:9`. The ticket's Scope test rule names all three. No other assertion changed.

## Doc claims

None added. The removed comment ("The bob keyframes carry their own mirror...") is gone with the branch it described.

## Lint

`npm run lint && npm run typecheck`, run in the task checkout: clean.

## Review bot

`REPO.md` has no `reviewBot` block, so this section was skipped. There are no bot findings to reconcile.

## UI inspection

Ran it. The preview (`npm run dev`, in-memory store) was served from the task checkout on port 3217 by `serve.sh` and stopped afterwards (port free). The script is `inspect.cjs` with the task checkout's Playwright.

- Views and widths:
  - Home header fish (bob, no flip): 375 and 1280 px, `no-preference` and `reduce`.
  - Lobby tank with 3 players: 375 and 1280 px, both motion settings.
  - Lobby tank with 4 players (flipped slot 3): 375 px, both motion settings.
  - Host reveal with four lone answers (`<Fish flip bob />`): 375 and 1280 px, both motion settings.
- Overflow (clipped content in the tank or the reveal list, and document horizontal scroll): none in any view.
- Mid-word wraps: none seen in the screenshots read.
- Computed styles:
  - The flipped fish has `scale: -1 1` under both `no-preference` and `reduce`. With motion it also has `translate: 0px -0.92px` from the animation; under `reduce`, `translate: none` and `animation-name: none`.
  - Unflipped fish have `scale: none`.
  - Reveal lone fish: `scale: -1 1` in all four runs.
  - Home fish: `scale: none`, bobbing via `translate`.
- Screenshots read: `lobby4-375-reduce.png` (the slot-3 fish faces the other way, still), `reveal-375-reduce.png` (four mirrored lone fish), and `home-375-no-preference.png`. Nothing was clipped, overlapping or broken.

## Repo review checklist

- Every diff:
  - No Next.js API use changed.
  - No `"use client"` file changed (`fish.tsx` has no directive; `lobby-tank.tsx` is unchanged).
  - No request-data reads were added.
- App UI (`src/app/globals.css`): no new game state; no answer normalization.
- Shared code (`src/components/**`): no `next.config.ts` change.

## Non-blocking notes

- `fish.test.tsx:79` (`expect(classes).not.toContain("animate-bob")`) checks an array of exact class names, so it can never fail. It is pre-existing and outside the unit; the implementer flagged it too. It is a candidate for BACKLOG.
- `reveal-view.test.tsx:130` matches `motion-safe:animate-bob` as a substring of the class string, so it would also match a bobflip class. `:131` closes that gap, so no change is needed.
- Call sites: no `Fish` caller passes a `translate-*` or `scale-*` utility, so the animation's `translate` and the mirror's `scale` do not override any caller. The only caller that sets an inline `transform` is `reveal-view.tsx:183`, which does not bob.

## Coverage

- Reviewed: `src/components/fish/fish.tsx`, `src/app/globals.css`, `src/components/fish/fish.test.tsx`, `src/components/room/reveal-view.test.tsx`, `e2e/look-home.spec.ts`, and `e2e/look-lobby-round.spec.ts`. Read for context: `lobby-tank.tsx`, `reveal-view.tsx`, and `e2e/helpers.ts`.
- Not present: `LESSONS.md` has no entries, `REVIEW.md` does not exist, and the ticket has no design doc (Milestone none).
- Not run: per the review rules, no acceptance or unit tests were run.

## Required fixes

- [ ] e2e/look-lobby-round.spec.ts:138 - Delete the local `running` helper. Replace `:141` with `expect(await runningAnimationNames(page, "[data-testid=lobby-tank] svg")).toContain("bob");`. Replace `:155-156` with `await expectStillUnderReducedMotion(page);` from `./helpers`. Re-run the mutation rows for the changed lines and update Mutation checks with the new `at` hash.
- [ ] src/components/fish/fish.test.tsx:72 - Run the branch's `fish.test.tsx`, `reveal-view.test.tsx`, and the new lobby acceptance test against the base's `src/` (077219f). Record each failing `file:line`, the message, and the base SHA in the report's Bug regression section. Expected: `fish.test.tsx:77` (missing `-scale-x-100`), `reveal-view.test.tsx:129`, and `look-lobby-round.spec.ts:143` (or the reduced-motion negative-`scale` line, if the `reduce` block is moved first).

## Verdict
verdict: REQUEST_CHANGES
tip: d95afe5ee302640dbf4dcc35f480c047bb0ac4d6
text-only: no
