# SCH-018 implementer report (2)

Ticket SCH-018, branch sch-018-local-font-offline-build, tip fa41f17be7e923b6be23480f0827bfa80b3d789d, checkout /home/choin/git/schools/.claude/code-factory/worktrees/sch-018-local-font-offline-build (base origin/main 2562055).

## Files touched
- src/app/layout.tsx: removed next/font/google import, geistSans/geistMono, and their variable classes; `h-full antialiased` kept on html.
- src/app/globals.css: removed `--font-sans` and `--font-mono` mappings from `@theme inline`; body rule untouched.
- src/app/page.test.tsx: removed the `vi.mock("next/font/google")` block; no assertion changed.

## Tests
- `npm test`: 21 files passed, 502 passed, 58 skipped (skips pre-existing).
- `npm run lint`: clean. `npm run typecheck`: clean. `npm run build`: passes.
- No test added; no table row or assertion added or changed, so no mutation checks (no mutate scratch created).
- Pre-existing test edited: src/app/page.test.tsx top-level, removed the font mock the ticket says to remove; all assertions intact.

## Acceptance evidence
- Base, fonts.googleapis.com blocked by the sandbox: `npm run build` failed with "Failed to fetch Geist Mono from Google Fonts" (sandbox denied fonts.googleapis.com:443).
- After the change, same environment: build succeeded (routes / and /_not-found prerendered).
- Built CSS (grep of `.next`): `--font-sans:-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", Arial, sans-serif, ...` and `--font-mono:ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace`. Both non-empty, so the Unverified assumption holds in the real build.
- Doc search for "Geist", "next/font", "font-geist" (excluding node_modules, .next, lockfile) found only the files above; README.md, CONTEXT.md, and design/ had no mentions in the checkout.

## Doc claims
None added.

## Notes
- The sandbox's npm cache was read-only; I ran `npm ci --cache $TMPDIR/npmcache`. No lockfile change (git status showed only the 3 files).
- The post-change build output still carried a sandbox_violations block naming fonts.googleapis.com. The build exited successfully and nothing imports a font module now, so I read it as the tool echoing the earlier denials; I did not verify the source.

## Invariant check
No answer, matching, prompt, or room-state code touched; all upheld.

## Unverified assumptions added
None.

## Out-of-scope findings
None.

Status: needs_review
