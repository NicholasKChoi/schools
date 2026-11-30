## Summary
Adds the chalkboard look foundation: color tokens (green board in light, slate board in dark, chalk text on both), font tokens with fallback stacks, motion keyframes with a global reduced-motion backstop, and a `BubbleLoader`/`LoadingStatus` component. Every existing component moves off the default Tailwind palette and `dark:` variants onto the token classes. No copy or layout change; the loader is not placed on any screen yet, and the font faces are not loaded yet (the font tokens fall back to named families until they are).
Non-goals: font loading, placing the loader, a theme toggle.

## Merge risk
**low** - CSS and class-name changes only: a revert fully undoes it, no API, schema, CLI, or config surface changes, no `criticalPaths` entry, and e2e and unit tests pin the tokens, fonts, keyframes, and reduced-motion rule.

## Review focus
No hotspots: styling-only change; the font `var()` fallback, the reduced-motion backstop, the dark-subset override, and the palette guard each have an e2e or unit assertion on the computed result.

## Preview checks
- [ ] Open the home page: the heading renders in a chalk-style display font (or Chalkboard SE/Comic Sans fallback), not the browser default serif.
- [ ] Switch the OS between light and dark: the board turns green then slate, and text stays legible on both.
- [ ] Enable reduced motion in the OS: no element on the home page or join form animates.

## Reviewer guide
Reviewable change: +191/-45 LoC (non-test source; e2e specs and unit tests excluded)
- [`src/app/globals.css`](https://github.com/NicholasKChoi/schools/pull/53/files#diff-4f206759c961f544a48464ad2ee231adc87e72593d03a0004b68c17771f7a412) - tokens, dark overrides, fonts, keyframes, reduced-motion rule, base rules; verify the dark block overrides only its subset
- [`src/components/fish/bubble-loader.tsx`](https://github.com/NicholasKChoi/schools/pull/53/files#diff-eeece15a184e0420ecff169a67d6c21141633f3a2106d2d6573a997fef7ae9a1) - new loader; animates only under `motion-safe:`
- [`src/components/room/review-controls.tsx`](https://github.com/NicholasKChoi/schools/pull/53/files#diff-d4496dd620fb11652e4b89490c9b55ea543fb674c636d9d5e24171daf62b94c7) - button and pressed-state classes moved to tokens
- [`src/components/create-room-form.tsx`](https://github.com/NicholasKChoi/schools/pull/53/files#diff-e878efce88b564cb0108d874ae9182017b7394c37cf315cddcaee054402145e5) - largest class swap among components

## Invariants and scope
Invariants touched: none. No data, prompt, or answer rendering changes.

<!-- cf-stack -->
### Stack

Merge bottom-up (this PR marked `->`):

- -> #53
