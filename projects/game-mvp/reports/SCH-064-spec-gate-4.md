# SCH-064 spec gate (report 4)

Base: origin/main. ticket-lint: no errors. It gave sibling-overlap warnings against SCH-061 and SCH-062 (README.md, e2e/, e2e/helpers.ts, src/). The ticket edits no README, only imports e2e/helpers.ts, and adds its own new spec. Neither sibling touches layout.tsx or vitest.config.mts, so they can run in parallel. That is not a gap.

The gap from report 2 is closed. Scope 2 sets `adjustFontFallback: false` and says why. Criterion 3 reads the first entry of the computed stack and rejects a generated Fallback entry. Criterion 4 counts only `@font-face` rules with a same-origin `.woff2` source, grouped by family, forbids a `local(` source, and checks origin only for files the page fetches.

Checked:
- `src/app/layout.tsx` has no `next/font` import and has the `metadata` export and `<html className="h-full antialiased">`.
- `vitest.config.mts` has the `server-only` alias that the new `next/font/local` alias sits beside.
- `src/test/server-only-stub.ts` exists.
- `src/app/page.test.tsx` imports `./layout`, so it needs the stub, and Scope 3 covers it.
- No README, AGENTS.md, or code comment names fonts or `next/font`, so no stale doc.
- No existing test at the base pins a computed font family. SCH-057's `look-home.spec.ts` does, and Scope 5 handles it as a rule.
- Weights and the 5.3.0 pin match design/M5.md.
- Risk is standard: no criticalPaths symbol changes and no strongModelTriggers item applies.
- Open questions: none.
- Unverified assumptions are listed. That includes the fontsource file names, which I could not check because the sandbox's read-only filesystem made `npm view` fail.

## Notes

- The generated family name from `next/font/local` is read at runtime in the spec, so criterion 3 correctly avoids quoting it.
- The Caveat face is declared but not used on the home page, so it is never fetched. Criterion 4 already accounts for this.

## Verdict
verdict: READY
