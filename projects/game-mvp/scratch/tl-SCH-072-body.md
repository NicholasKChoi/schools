## Summary
Documents the `Fish` component's `flip` and `bob` props in the README: each works independently, and under reduced motion the fish does not bob but a flipped fish stays mirrored. Documentation only; no code, CSS, or test change.

## Merge risk
**low** - README-only change; a revert fully undoes it and no public surface or critical path is touched.

## Review focus
No hotspots: documentation only, no runtime behavior changes.

## Reviewer guide
Reviewable change: +17/-0 LoC (README only)
- [`README.md`](https://github.com/NicholasKChoi/schools/pull/66/files#diff-b335630551682c19a781afebcf4d07bf978fb1f8ac04c6bf87428ed5106870f5) - new "Fish motion props" section; verify each claim against `src/components/fish/fish.tsx` and the `bob` keyframes in `src/app/globals.css`.

## Invariants and scope
Invariants touched: none

<!-- cf-stack -->
### Stack

Merge bottom-up (this PR marked `->`):

- -> #66

🤖 Generated with [Claude Code](https://claude.com/claude-code)
