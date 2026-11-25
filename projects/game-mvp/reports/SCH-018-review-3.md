# SCH-018 review (3)

Verdict: **APPROVE**

Branch sch-018-local-font-offline-build, tip fa41f17be7e923b6be23480f0827bfa80b3d789d, base origin/main. Full review (first review of this ticket). Scratch: worktrees/review-sch-018-local-font-offline-build (removed after this report).

## Blocking findings

None.

## Spec gaps

None.

## Acceptance criteria

- `npm run build` completes with fonts.googleapis.com unreachable: **pass**. I ran `npm run build` in the sandboxed scratch, which has no route to fonts.googleapis.com, and it succeeded (`/` and `/_not-found` prerendered). The implementer report records the base build failing in the same environment with "Failed to fetch Geist Mono from Google Fonts".
- The layout calls no `next/font` module, and `font-sans`/`font-mono` resolve to non-empty stacks: **pass**. `src/app/layout.tsx` has no `next/font` import, and `git grep -i -E "geist|next/font|font-geist"` returns nothing at the tip. In the built CSS (`.next/static/chunks/*.css`, `@layer theme`), `--font-sans` is `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, ...` and `--font-mono` is `ui-monospace, SFMono-Regular, Menlo, ...`. `--default-font-family` and `--default-mono-font-family` point at them.
- Tests that import the layout pass without the font mock, and pre-existing tests keep their assertions: **pass**. `src/app/page.test.tsx` is the only importer, and the only change there removes the `vi.mock("next/font/google")` block. No assertion changed. `vi` is still used by the `next/navigation` mock. `npm test`: 21 files passed, 502 passed, 58 skipped.
- `npm run lint`, `npm run typecheck`, and `npm test` pass: **pass** (I ran all three in the scratch, and all were clean).
- No doc or comment says the app loads Google Fonts or Geist: **pass** (the repo-wide `git grep` above has no hits, which covers README.md and the code).
- No INVARIANTS.md regressions: **pass** (see below).

## Ticket type (Chore)

- Behavior: The only change a user could see is the root `html` font-family that Tailwind preflight sets (`--default-font-family`), which moves from Geist to the system stack. The `body` rule `font-family: Arial, Helvetica, sans-serif` (`src/app/globals.css:23`) is unchanged and still overrides it for all page content. Monospace elements fall back to the system mono stack. The ticket's Scope allows this typeface change.
- Pre-existing test assertions: none changed. The removed mock is covered by the ticket's rule: "Any test, mock, or comment that refers to `next/font/google` ... remove it".
- Scope: only the three files the ticket names. `next.config.ts`, REPO.md, and CI are untouched, and the `body` font-family is left alone.

## Invariants touched

`src/app/layout.tsx` and `src/app/globals.css` match the `Paths:` of the following invariants.
- No answer shown before the reveal: holds. The diff renders no game state.
- One server-side matching function: holds. The diff has no comparison code.
- Room password gates the room: not applicable. The diff adds no route handler, action, or lib code.
- Prompts stay hidden until played: holds. The diff touches no payload.

spec-checklist.md: Contracts, Scope, and Naming all hold (the diff adds no new names, and nothing from Out of scope or the open questions appears). Each Game rules item holds or does not apply, for the same reasons as above.

## Bot reconciliation

REPO.md has no `reviewBot` block, so I skipped this section.

## UI inspection

Did not run. Playwright is not a dependency of the repo (it is not in the task checkout's `node_modules`). I judged the UI from the code instead. `body` still sets Arial, and no source file uses the `font-sans` or `font-mono` utilities (`grep` of `src`), so page text renders the same as before the change.

## Non-blocking notes

- The commit subject uses `fix:`. The ticket is a Chore, and the repo's chore commits (`6728b92`, `ebfea87`, `5538b6c`) use `chore:`. The squash title at PR time could use `chore:`. This changes no behavior.
- The ticket's Context says `src/app/page.tsx` uses `font-sans`/`font-mono`. At the tip, nothing in `src` uses either utility. This has no effect on the change.

## Coverage

- Reviewed: `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.test.tsx`, and the built CSS.
- Ran in the scratch: `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` (offline).
- Implementer mutation record: not needed. The diff adds no tests, table rows, or assertions.
- Review checklist, Every diff: the diff has no Next.js API use beyond removing `next/font/google`, which needs no `next.config.ts` change. No `"use client"` file and no request-data reads changed.
- App UI section: the diff adds no game state or answer matching.
- Shared code section: not touched.
- LESSONS.md: empty. Exemplars: none set.
- LSP: not available.
