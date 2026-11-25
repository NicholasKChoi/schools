# SCH-018 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-018-local-font-for-offline-build.md

Summary: "Build without fetching Google Fonts", Chore, web-app, standalone (Milestone none), Priority low, Risk low, about 10 LOC. It removes `next/font/google` (`Geist`, `Geist_Mono`) from `src/app/layout.tsx` and the `--font-sans` and `--font-mono` mappings to the removed Geist variables in `src/app/globals.css`, so Tailwind's default system stacks apply. I chose the system font stack over `next/font/local` because no font binary exists in the repo or `node_modules`, and a local font would need one vendored. The one visible change is the typeface. Criteria: the build passes with fonts.googleapis.com unreachable and fails at the base in the same environment, the built CSS still resolves `font-sans` and `font-mono`, tests that import the layout pass without the `next/font/google` mock, lint, typecheck, and tests pass, and no doc or comment mentions Google Fonts or Geist.

Status: not too big, needs no design. Not a design decision, so no owner question. If the owner wants Geist's look kept, that is a different ticket that vendors a woff2 and uses `next/font/local`.

Dependency and overlap: Depends on SCH-011 (spec_ready, not integrated). It edits the metadata in `src/app/layout.tsx` and says to keep the fonts. It also notes that a test importing the layout must `vi.mock("next/font/google")`. This ticket removes that mock, so it should run after SCH-011. SCH-011's "keep the fonts" line is not a conflict, because it only keeps them within its own scope.

Docs: a search of the base for "font" and "Geist" found only `src/app/layout.tsx`, `src/app/globals.css`, and `src/app/page.tsx` (it uses the `font-sans` and `font-mono` utilities and needs no change). README.md and CONTEXT.md do not mention fonts.

Diagrams: none (single-component, outside the core loop).

Open questions: none.

Next docs read: the fonts guide and the `font` API page under `node_modules/next/dist/docs/01-app/`. They confirm `next/font/google` downloads the files at build time and `next/font/local` needs a file.

Lint: `ticket-lint.py --spec` exits 0 after I listed the three path-adjacent invariants (`src/app/layout.tsx` matches their `Paths:`). Self-check items 1-15 and 17: 1 ok, 2 ok (no search criteria over code; the test rule is stated as a rule), 3 ok, 4 ok, 5 n/a, 6 ok, 7 n/a, 8 ok, 9 ok (`none`), 10 ok (low: one component, no public surface), 11 ok (docs search listed in Scope), 12 n/a, 13 ok, 14 ok (overlap with SCH-011 handled by the dependency), 15 ok (lists the Tailwind default-stack assumption), 17 n/a.

Not run: I did not run `npm run build`, either offline or at the base. The "fails at the base" claim comes from reading `layout.tsx` and from the follow-up item.
