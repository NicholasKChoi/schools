# SCH-072 docs report

- Ticket: SCH-072
- Branch: sch-072-document-fish-flip-bob (from origin/main 57aee39, which includes SCH-070 and SCH-071)
- Tip: 2ad18812fe765c88d62f77601d712cd73ddc2d64
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-072-document-fish-flip-bob

## Docs touched

- `README.md`: new "Fish motion props" section after "Phone screen fit".

## Doc claims

- "`Fish` (`src/components/fish/fish.tsx`) takes two boolean props, both off by default": `flip = false, bob = false` in `Fish`.
- "`flip` mirrors the fish horizontally. It adds the `-scale-x-100` class, whatever `bob` is": `flip && "-scale-x-100"` in `Fish`; the four-combination table in `fish.test.tsx`.
- "`bob` ... adds the `motion-safe:animate-bob` class, whatever `flip` is": `bob && "motion-safe:animate-bob"`; same table.
- "The `bob` keyframes in `src/app/globals.css` animate the `translate` property, not `transform`, so the bob does not override a `transform` a caller passes in `style`": `@keyframes bob { from { translate: 0 0; } to { translate: 0 -3px; } }`.
- "any of the four combinations is valid": `fish.test.tsx` it.each over all four.
- "Under `prefers-reduced-motion: reduce` the fish does not bob, because the `motion-safe:` variant drops the animation and the reduced-motion rule ... sets `animation: none`": `motion-safe:` class in `Fish`; `@media (prefers-reduced-motion: reduce) { * { animation: none !important } }` in `globals.css`.
- "A flipped fish stays mirrored, since the mirror is a class and does not depend on an animation running": `-scale-x-100` is added independently of `bob`.
- "`fish.test.tsx` checks the four combinations": the it.each table.

## Removed claims

None. No existing doc mentioned `flip`, `bob`, or `bobflip`; `git grep bobflip` finds it only in tests that assert its absence.

## CONTEXT.md Design docs rows

None.

## Checks

- Lint, typecheck, and codegen: not run. The checkout has no node_modules, `commands.codegen` is empty, and the diff is one README section.
- Links: the section adds no links.
- Only README.md changed.

## Out-of-scope findings

- Not verified in a build: the section does not claim how Tailwind compiles `-scale-x-100` (no node_modules to inspect), so it makes no claim that flip leaves a caller's `transform` alone.

## Verdict
verdict: needs_review
tip: 2ad18812fe765c88d62f77601d712cd73ddc2d64
