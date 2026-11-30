# SCH-064 spec gate (report 2)

Base: origin/main. ticket-lint: no errors. It gave sibling-overlap warnings against SCH-061 and SCH-062 (README.md, e2e/, e2e/helpers.ts, src/). The ticket edits no README. It only imports e2e/helpers.ts and adds its own new spec. Nothing in SCH-061 or SCH-062 touches layout.tsx or vitest.config.mts, so they can run in parallel. That is not a gap.

Checked and fine: layout.tsx, vitest.config.mts (the `server-only` alias is the model for the new alias), src/test/server-only-stub.ts and src/app/page.test.tsx (it imports `./layout`, so it needs the stub) all exist as described. No README, AGENTS.md or code comment names fonts or `next/font` at the base, so no stale doc. The weights match design/M5.md (Cabin Sketch 400/700, Atkinson Hyperlegible 400/700, Caveat 600/700, 5.3.0). The ticket is standard risk, with no criticalPaths symbol changed. Open questions: none. Unverified assumptions are listed.

## Notes

- Criterion 4: a family that is declared but unused on the home page never fetches its file. "Each family's file loads from the app's own origin" can only be checked for the h1 and body faces. Check the `src` URLs of the declared faces (or the requests actually made) instead.
- The base `src/app/layout.tsx` has no `next/font` import, so there is nothing to remove.

## Spec gaps

- Acceptance criterion 4 - "`document.fonts` holds three generated families ... exactly {400,700}, {400,700}, {600,700}" - `next/font/local` defaults `adjustFontFallback` to `'Arial'` (installed `font.md`, `adjustFontFallback`). Each call therefore also emits a "<family> Fallback" `@font-face` family (a `local(Arial)` source with size-adjust), so `document.fonts` holds six families. The implementer must guess whether to set `adjustFontFallback: false`, filter the fallback faces out, or accept six. Those faces also sit in the computed `font-family` after the first entry, which criterion 3 reads. Proposed fix: have Scope item 2 state the `adjustFontFallback` choice (a decision on layout shift against a simpler stack). Reword criterion 4 to count only the faces whose source is a `.woff2` file under the app's origin, grouped by family, and criterion 3 to name the first entry of the computed stack.

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=0
