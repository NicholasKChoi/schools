# SCH-064 ticket re-spec (report 3)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-064-chalkboard-fonts.md

## Summary

SCH-064 "Load the three chalkboard font faces with next/font/local" (web-app, M5, standard risk, about 38 business-logic lines, depends on SCH-057, SCH-059, SCH-060, SCH-063). This is Re-spec 1. It folds in spec-gate-2's one untagged gap. Checked against the next 16.4.6 package (the version `package.json` pins at origin/main), fetched with `npm pack` into scratch:
- `dist/docs/.../font.md` says the `next/font/local` default for `adjustFontFallback` is `'Arial'`.
- `postcss-next-font.js` shows that a non-false value emits a `"<family> Fallback"` `@font-face` with a `local("<fallbackFont>")` source, and puts that family into the variable right after the loaded face.

design/M5.md does not decide `adjustFontFallback`, but its token contract (`var(--font-*-face)` followed by the mockup's fallback stack) only holds if that stack can be reached.

What changed:
- **Scope 2** now sets `adjustFontFallback: false` on all three calls and gives the reason. With the default, size-adjusted Arial would come before Chalkboard SE and the rest of the mockup stack, so that stack would never show, neither during swap nor for non-latin characters. The cost is a possible layout shift when a face swaps in.
- **Criterion 3 (respec 1)** reads the first entry of the computed h1 and body stacks. It requires a loaded FontFace for that entry. It also requires that no generated `Fallback` family is in the stack and that `Chalkboard SE` stays in the h1 stack, so the spec fails if `adjustFontFallback` is left at its default.
- **Criterion 4 (respec 1)** counts only `@font-face` rules whose `src` is a same-origin `.woff2` file, grouped by family. It still expects the weight sets {400,700}, {400,700}, {600,700} and `font-display: swap`, and it forbids any `local(` face. Following the gate's note, the same-origin load check now covers only the files the page actually fetches (the h1 and body faces), and no request may go to a Google font host.
- **Unverified assumptions**: added that Turbopack's loader behaves like the webpack loader that was read.
- **LOC estimate**: 35 to 38.

All other content is unchanged.

Searches (spec-gate items 2, 11, 17):
- `git grep` at origin/main over `e2e/`, `src/`, `README.md`, `AGENTS.md` for `font-family`, `fontFamily`, `next/font`, `adjustFontFallback` finds only the old `body` font rule in `src/app/globals.css`. SCH-057 replaces that rule; this ticket does not touch it.
- No test or doc beyond Scope 5's `look-home.spec.ts` rule depends on the change, so Scope 5 and 6 stand.
- No rule exception is involved.

Diagrams: none (single component, outside the core control loop; the template's one-line sentence stands).

Open questions: none.

Overlap: ticket-lint `--graph --spec` printed no errors. It printed the same sibling-overlap warnings spec-gate-2 noted, against SCH-061 and SCH-062 (`README.md`, `e2e/`, `e2e/helpers.ts`, `src/`, `origin/main`). They stand because:
- SCH-064 edits no README.
- It only imports `e2e/helpers.ts` and adds its own new spec `e2e/look-fonts.spec.ts`.
- `origin/main` and `src/` match only because the Scope preamble names them.
- Neither SCH-061 nor SCH-062 touches `src/app/layout.tsx` or `vitest.config.mts`, so they can run in parallel.

No ticket deletes or replaces code this ticket changes.

Scratch: the npm tarball was unpacked under `$TMPDIR/ticket-SCH-064/pkg`. No checkout was created.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-064-chalkboard-fonts.md
risk: standard
questions: 0
