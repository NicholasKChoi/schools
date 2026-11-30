# SCH-057 spec gate (report 2)

Read at `origin/main` after `git fetch`. Depends on: none.

ticket-lint: no errors. One warning, `sibling-overlap` with SCH-058 over `README.md`. It does not hold. SCH-057 only reads `README.md` under "Docs and tests searched" and lists the README tone guide as out of scope. SCH-058 says it makes no doc changes. The two tickets can run in parallel.

## Checks

1. Grounded scope: pass. A search of `src/` at the base finds default-palette and `dark:` classes in exactly the listed files. `countdown.tsx`, `summary-view.tsx` and `room-screen.tsx` hold none. The old `globals.css` defines the four properties the ticket removes. `e2e/helpers.ts` has `expectNoHorizontalOverflow` and `VIEWPORT_WIDTH`.
2. Testable criteria: pass.
   - The token values and the dark subset match the mockup's `:root` and dark block. Every dark-subset value differs from its light value.
   - The mockup's `.still` rule uses `!important`, as the ticket says.
   - No existing unit or e2e test asserts a color class, a `dark:` class, a font or `--background`. The grep found only word-break and `summary-view` computed-style checks, which this change does not touch.
3. Open questions: none.
4. Invariants: listed, and no criterion contradicts them.
5. Contracts: the helpers, `BubbleLoader`, `LoadingStatus`, the token keys and the keyframes match `design/M5.md` Contracts.
6. Size: about 145 LOC of logic, under the 400 limit.
7. Diagrams: the ticket states no diagram is required, which is correct for a single-component change.
8. Decisions: the body agrees with the design.
9. On merge: `none`, correct.
10. Risk: `criticalPaths` is empty, so `standard` stands.
11. Docs: grep of `README.md`, `AGENTS.md`, `docs` and `layout.tsx` finds nothing stale. The old palette, `--background`, `--foreground` and Arial are named nowhere.
12. Input validation: not applicable.
13. Correct as written: pass. `Chalkboard SE` is in the mockup's display stack. The `var(--font-*-face, "<name>")` fallback is listed under Unverified assumptions. The type is Feature, which is right for a visible restyle.
14. No throwaway work: one case. The `reveal-view.tsx` fun-phrase line is restyled here and a later reveal ticket removes it (SCH-061 is in the same milestone). The ticket says so, and the palette guard forces the swap. The cost is one line.
15. Unverified assumptions: the Tailwind `--animate-*` utility, the plain `@keyframes` reaching the built CSS, and the `var()` fallback are listed.
16. Hotspots: not applicable at `standard` risk.
17. Rule exceptions: none added.

## Notes (non-blocking)

- Scope item 6, the palette-guard unit test, names no file. `src/lib/game/server-only-boundary.test.ts` is a precedent for a file-scanning test (`// @vitest-environment node`, `readFileSync`, `REPO_ROOT`). The guard should follow it and exclude test files.
- Remind the implementer that the guard's palette-name list must not match token classes such as `bg-red-soft`, `text-red` or `--color-fish-1`. The criterion says a color name with a numeric shade, which already excludes them.
- SCH-061 removes the fun-phrase line in `reveal-view.tsx` that this ticket restyles.

## Verdict
verdict: READY
