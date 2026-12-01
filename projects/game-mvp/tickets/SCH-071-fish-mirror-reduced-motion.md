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

`Fish` with both `flip` and `bob` gets only the class `motion-safe:animate-bobflip` and no mirror class, so the mirror exists only inside the `bobflip` keyframes; under `prefers-reduced-motion: reduce` the `motion-safe:` variant does not apply and the fish is drawn unmirrored (the lobby tank's flipped spot in `src/components/room/lobby-tank.tsx` is the live caller). The same design means the `bob` keyframes set `transform`, which overrides any `transform` a caller passes in `style` while the animation runs. The unit table in `fish.test.tsx` only asserts class names (jsdom applies no CSS) and the e2e reduced-motion checks only count running animations, so neither saw a mirror lost.

Docs: none, `Document the Fish component's flip and bob props`

## Scope

- `src/components/fish/fish.tsx`, `Fish`: `flip` adds the mirror class on its own whatever `bob` is, and `bob` adds only the plain bob animation class (still `motion-safe:`). Drop the "bob keyframes carry their own mirror" comment and the `animate-bobflip` branch.
- `src/app/globals.css`: the `bob` keyframes move the fish with the standalone `translate` property instead of `transform`, so the mirror (the `scale` property from the utility) and a caller's inline `transform` both compose with it. Remove the `bobflip` keyframes and the `--animate-bobflip` theme variable (nothing else uses them: `git grep bobflip` finds only `fish.tsx`, `globals.css`, `fish.test.tsx`, `e2e/look-home.spec.ts`). The `bob` keyframes are also used by the probe in `e2e/look-home.spec.ts`, so keep their name.
- Tests, by rule: the `Fish` unit table in `src/components/fish/fish.test.tsx` (the flip/bob row set, which names `animate-bobflip`) gets the new expected classes; the keyframe-name list in `e2e/look-home.spec.ts` (`KEYFRAMES`) drops `bobflip`. Any other test keeps its assertions.
- Add acceptance coverage (see criteria) in the existing e2e spec that already renders the lobby tank or the header fish.
- Docs: a search of the docs and the code's comments found no statement about `bobflip`, flip, or bob beyond the `Fish` comment removed above; the Docs line proposes a doc item.

**Out of scope:** changing which fish flip or bob, the bob distance or timing, any other keyframe, the reduced-motion backstop rule in `globals.css`.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] A `Fish` with `flip` and `bob` renders the mirror class and the plain bob animation class together, and no `bobflip` class; a `flip`-only fish keeps the mirror class and a `bob`-only fish has no mirror class (unit table; the `flip` + `bob` row fails at the base, which renders only the bobflip class).
- [ ] Acceptance, reduced motion: a flipped, bobbing fish (the lobby tank's flipped spot) has a mirrored computed transform under `reducedMotion: "reduce"`, and no running animation; a test fails if the mirror depends on the animation running (the base renders it unmirrored here).
- [ ] Acceptance, no motion preference: the same fish is mirrored while its animation runs, and an unflipped bobbing fish is not mirrored.
- [ ] Acceptance: an inline `transform` set on a bobbing fish (for example the header fish) still shows in its computed style while the animation runs; a test fails if the `bob` keyframes set `transform` (the base overrides it).
- [ ] The `bobflip` animation is gone: the keyframe-name check in `e2e/look-home.spec.ts` lists only keyframes that exist and passes, and the unit table asserts a `flip` + `bob` fish carries no bobflip class.
- [ ] No INVARIANTS.md regressions

## Open questions

none
