# Tech-lead report: batch SCH-064-SCH-064

Decision: no blockers, no untested hotspots. Opened one draft PR.

## PR
- https://github.com/NicholasKChoi/schools/pull/59 - base main - new - head 52f4365351f4fd17fc3a049d45d6e718ef04e85b

### Merge risk
**low** - a revert undoes it; no public API, schema, or config surface changes; no `criticalPaths` symbol; unit and e2e tests pin the three variable classes, the loaded faces, the weights, and the same-origin font files.

### Review focus
No hotspots: the root layout change is three declarative `localFont` calls; the `.woff2` paths and weights are checked by the build and by `e2e/look-fonts.spec.ts` (face weights, `display: swap`, same-origin files, no `local(` face), and the class list by `src/app/layout-fonts.test.tsx`.

## Reviewed
Range 2825dc9..52f4365 (2 commits), 8 files, +207/-4: src/app/layout.tsx, src/test/next-font-local-stub.ts, vitest.config.mts, package.json, package-lock.json, e2e/look-fonts.spec.ts, e2e/look-home.spec.ts, src/app/layout-fonts.test.tsx.

Checks: no invariant touched (no answer, prompt, or matching code). Fonts are devDependencies imported by path at build time; the build emits the files (suite PASS). No secrets, no schema change, no concurrency. Stack check: single task, no base-only branch. No PR touches src/lib/packs.

## Notes (non-blocking)
- Fonts live in devDependencies; a host that installs only production dependencies before building would fail. Vercel installs dev dependencies by default.
- `adjustFontFallback: false` may shift layout when a face swaps in (the ticket accepts this).

## Verdict
verdict: OPENED
pr: SCH-064 59 52f4365351f4fd17fc3a049d45d6e718ef04e85b new
