# SCH-064 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-064-chalkboard-fonts.md

Summary: "Load the three chalkboard font faces with next/font/local". Feature, M5, web-app, standard risk, about 35 LOC. Depends on SCH-057 (font tokens) and SCH-060 (layout.tsx metadata edit, `layout.test.ts`). Scope:
- Add the three @fontsource packages pinned exact 5.3.0 as devDependencies.
- Three module-scope `localFont` calls in `layout.tsx` (display swap, `variable` per `--font-*-face`, weights 400/700, 400/700, 600/700, latin only). Their variable classes go on `<html>`.
- A Vitest alias and stub for `next/font/local` beside the `server-only` stub in `vitest.config.mts`. The outline said `vitest.config.ts`; the file at origin/main is `.mts`.
- New `e2e/look-fonts.spec.ts`.

Criteria cover: pinned deps and `npm ci`; the face variables set on the root; h1 and body resolving to a loaded FontFace instead of the literal fallback name; the weight sets and `display: swap` per family; no request to Google hosts; a unit test that `RootLayout` applies all three variable classes; and the full gates.

Catch worth knowing: once the face variables are set, the computed `font-family` starts with next/font's generated name, not "Cabin Sketch". SCH-057's `look-home.spec.ts` font criterion (computed family contains "Cabin Sketch") would break. Scope item 5 tells the implementer to update that assertion while keeping the `Chalkboard SE` fallback check.

Diagrams: none (single-component change).

Open questions: none.

Unverified assumptions (listed in the ticket):
- `next/font/local` can take `src` paths into node_modules and emits the files with the build.
- The generated family list replaces the `var()` fallback.
- The 5.3.0 file names are `files/<pkg>-latin-<weight>-normal.woff2`. I could not read the package contents, because the npm cache is read-only here; `npm view` confirmed version 5.3.0 exists.

Overlap: none with open tickets. It edits `layout.tsx` after SCH-060 and touches SCH-057's `look-home.spec.ts` font assertion, hence the Depends on.

Lint: `ticket-lint.py --spec` passes with no output.

No scratch checkout was made.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-064-chalkboard-fonts.md
risk: standard
questions: 0
