# SCH-071 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-071-fish-mirror-reduced-motion.md

Summary: Bug, web-app, standalone (Milestone none), Priority medium, Risk standard, ~15 LOC, Depends on none. `fish.tsx` is already on origin/main, so SCH-061 is not needed. The cause is in `Fish` (`src/components/fish/fish.tsx`). A fish with `flip` and `bob` gets only `motion-safe:animate-bobflip`, so the mirror lives only in the `bobflip` keyframes and is lost under reduced motion. The live caller is the lobby tank's flipped spot in `lobby-tank.tsx`. The `bob` keyframes set `transform`, which is why an inline `transform` on a bobbing fish is overridden.

Fix direction: `flip` always adds the mirror class. Tailwind v4's `-scale-x-100` uses the `scale` property, so it does not conflict with `transform`. `bob` animates the standalone `translate` property. The `bobflip` keyframes and `--animate-bobflip` are removed. Criteria cover:
- a unit class table row that fails at the base;
- acceptance computed-style checks under reduce and under no-preference;
- an inline `transform` surviving a bob;
- removal of `bobflip`.

The unit and acceptance tests that depend on the change are the `Fish` flip/bob table in `fish.test.tsx` and the `KEYFRAMES` list in `e2e/look-home.spec.ts`. Scope states both as rules.

Diagrams: none (single-component).

Open questions: none.

Unverified assumptions: Tailwind 4.3.3 emits the `scale` property for `-scale-x-100`, and a keyframe on `translate` composes with it. I did not run this. Only the acceptance run shows it, and the ticket lists it.

Docs line: `Docs: none`. No README or docs text covers the Fish flip or bob props.

## Proposed docs item

Title: Document the Fish component's flip and bob props. The code is `src/components/fish/fish.tsx:Fish` (props `flip`, `bob`). The claim to add: `flip` mirrors the fish and `bob` bobs it, each independent of the other. Under reduced motion the fish does not bob but stays mirrored.

Overlap: ticket-lint `sibling-overlap` warnings for SCH-061, SCH-068 and SCH-070 came from README.md and e2e/helpers.ts named in my Scope. I removed those mentions, and lint is now clean. There is no real file overlap with SCH-068, SCH-069 or SCH-070. SCH-061 is not yet merged, and its `Fish` use on the reveal screen is unaffected, because the `Fish` props are unchanged.

Self-check: not run (Risk is standard, so spec-gate runs it).

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-071-fish-mirror-reduced-motion.md
risk: standard
questions: 0
