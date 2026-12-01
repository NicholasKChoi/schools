# SCH-071: Keep a flipped, bobbing fish mirrored under reduced motion

- **Type**: Bug
- **Component**: web-app
- **Milestone**: none
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played
- **Unverified assumptions**: Tailwind 4.3.3's `-scale-x-100` utility sets the standalone CSS `scale` property (not `transform`), and a keyframe on the standalone `translate` property composes with it and with an inline `transform`; unit tests (jsdom) cannot see either, so only the acceptance run shows it
- **LOC estimate**: 15 (the motion line in `Fish` in `src/components/fish/fish.tsx`, the `bob` keyframes and `--animate-bobflip` in `src/app/globals.css`)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG standalone bug: `src/components/fish/fish.tsx:31`, found in review 8 inspection (implementer-7, reveal screen)

## Context

`Fish` with both `flip` and `bob` gets only the class `motion-safe:animate-bobflip` and no mirror class, so the mirror exists only inside the `bobflip` keyframes; under `prefers-reduced-motion: reduce` the `motion-safe:` variant does not apply and the fish is drawn unmirrored (two live callers: the lobby tank's flipped spot in `src/components/room/lobby-tank.tsx`, and the lone-answer card in `src/components/room/reveal-view.tsx`, which renders `<Fish flip bob />`). The same design means the `bob` keyframes set `transform`, which overrides any `transform` a caller passes in `style` while the animation runs. The unit table in `fish.test.tsx` only asserts class names (jsdom applies no CSS) and the e2e reduced-motion checks only count running animations, so neither saw a mirror lost.

Docs: none, `Document the Fish component's flip and bob props`

## Scope

- `src/components/fish/fish.tsx`, `Fish`: `flip` adds the mirror class on its own whatever `bob` is, and `bob` adds only the plain bob animation class (still `motion-safe:`). Drop the "bob keyframes carry their own mirror" comment and the `animate-bobflip` branch.
- `src/app/globals.css`: the `bob` keyframes move the fish with the standalone `translate` property instead of `transform`, so the mirror (the `scale` property from the utility) and a caller's inline `transform` both compose with it. Remove the `bobflip` keyframes and the `--animate-bobflip` theme variable (nothing else uses them: `git grep bobflip` finds only `fish.tsx`, `globals.css`, `src/components/fish/fish.test.tsx`, `src/components/room/reveal-view.test.tsx`, `e2e/look-home.spec.ts`). The `bob` keyframes are also used by the probe in `e2e/look-home.spec.ts`, so keep their name.
- Tests, by rule: the `Fish` unit table in `src/components/fish/fish.test.tsx` (the flip/bob row set, which names `animate-bobflip`) gets the new expected classes; the keyframe-name list in `e2e/look-home.spec.ts` (`KEYFRAMES`) drops `bobflip`; the lone-answer card assertion in `src/components/room/reveal-view.test.tsx` (the fish class check that names `animate-bobflip`) expects the mirror class plus the plain bob class. Any other test keeps its assertions. `e2e/look-reveal.spec.ts` is unaffected.
- Add acceptance coverage (see criteria) in the existing e2e spec that already renders the lobby tank or the header fish. The mirror is read from the computed `scale` property, since the utility does not set `transform`. The lobby tank's flipped spot is slot 3, so the test needs four joined players (the `joinPlayer` helper in the e2e specs). The inline-`transform` test sets it on the bobbing fish's element itself in the page.
- Docs: a search of the docs and the code's comments found no statement about `bobflip`, flip, or bob beyond the `Fish` comment removed above; the Docs line proposes a doc item.

**Out of scope:** changing which fish flip or bob, the bob distance or timing, any other keyframe, the reduced-motion backstop rule in `globals.css`.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] A `Fish` with `flip` and `bob` renders the mirror class and the plain bob animation class together, and no `bobflip` class; a `flip`-only fish keeps the mirror class and a `bob`-only fish has no mirror class (unit table; the `flip` + `bob` row fails at the base, which renders only the bobflip class).
- [ ] (respec 1) Acceptance, reduced motion: a flipped, bobbing fish (the lobby tank's flipped spot) has a computed `scale` property (read with `getComputedStyle`) with a negative x component under `reducedMotion: "reduce"`, and no running animation; a test fails if the mirror depends on the animation running (the base renders it unmirrored here).
- [ ] (respec 1) Acceptance, no motion preference: the same fish has a computed `scale` with a negative x component while its animation runs, and an unflipped bobbing fish has no such `scale` (absent or non-negative x).
- [ ] (respec 1) Acceptance: the test sets an inline `transform` on the bobbing fish's own element (no existing bobbing fish carries one), then reads that element's computed `transform` while the animation runs and finds the inline value still present; a test fails if the `bob` keyframes set `transform` (the base overrides it).
- [ ] (respec 2) The lone-answer card's fish in the reveal view carries the mirror class and the plain bob class and no bobflip class (`reveal-view.test.tsx`; fails at the base, which renders only the bobflip class).
- [ ] The `bobflip` animation is gone: the keyframe-name check in `e2e/look-home.spec.ts` lists only keyframes that exist and passes, and the unit table asserts a `flip` + `bob` fish carries no bobflip class.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-30

- Underspecified: criteria 2 and 3 asked for a mirrored computed `transform` although the mirror is the standalone `scale` property; criterion 4 left the inline-transform fixture to the implementer.
- Changed: criteria 2 to 4 now assert the computed `scale` x component and set the inline `transform` on the fish's own element; Scope notes the four-player setup and the `scale` reading.
- Existing branch work: none yet; Scope for `fish.tsx`, `globals.css`, and the unit and keyframe-list tests is unchanged.

## Re-spec 2 - 2026-11-30

- Underspecified: the `git grep bobflip` list and test rule missed `reveal-view.test.tsx`, which asserts the bobflip class on the lone-answer fish (a second live flipped, bobbing caller in `reveal-view.tsx`).
- Changed: Scope lists that test as updated, Context names the second caller, and a criterion covers it.
- Existing branch work: none; other Scope unchanged.

## Rework 1 - 2026-11-30 (review)

Source: reports/SCH-071-review-8.md; passed tips: none; bounced tip: d95afe5ee302640dbf4dcc35f480c047bb0ac4d6

### Findings

- `e2e/look-lobby-round.spec.ts:138-141,155-156` copies `runningAnimationNames` and `expectStillUnderReducedMotion`, which the spec and `e2e/helpers.ts` already provide.
- No record shows the new tests failing at the base (077219f).

### Required fixes

- [ ] e2e/look-lobby-round.spec.ts:138 - Delete the local `running` helper. Replace `:141` with `expect(await runningAnimationNames(page, "[data-testid=lobby-tank] svg")).toContain("bob");`. Replace `:155-156` with `await expectStillUnderReducedMotion(page);` from `./helpers`. Re-run the mutation rows for the changed lines and update Mutation checks with the new `at` hash.
- [ ] src/components/fish/fish.test.tsx:72 - Run the branch's `fish.test.tsx`, `reveal-view.test.tsx`, and the new lobby acceptance test against the base's `src/` (077219f). Record each failing `file:line`, the message, and the base SHA in the report's Bug regression section. Expected: `fish.test.tsx:77` (missing `-scale-x-100`), `reveal-view.test.tsx:129`, and `look-lobby-round.spec.ts:143`.
