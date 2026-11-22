# SCH-003 implementer report 2

- Ticket: SCH-003. Branch: sch-003-typecheck-script. Tip: 164495d144b8b7d8b1fe4609bacf9c72d6bb192b.
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-003-typecheck-script
- Base: origin/main (ebfea87). The local `main` is stale; origin/main already holds SCH-001 (vitest, `test` script) and the CI workflow, so the dependency is satisfied.

## Files touched
- `package.json`: added `"typecheck": "next typegen && tsc --noEmit"` after `lint`. `dev`, `build`, `start`, `lint`, `test` unchanged.
- README untouched: SCH-001 added no command list, so per Scope it stays as is.

## Deviation from the literal ticket (reported per the manager note)
On a fresh checkout `npx tsc --noEmit` failed with `src/app/layout.tsx(20,50): error TS2304: Cannot find name 'LayoutProps'` (confirmed). The script therefore runs `next typegen` first. This matches the CI workflow line `npx next typegen && npx tsc --noEmit` (.github/workflows/ci.yml:27). `typegen` writes only the gitignored `.next/types`; `tsc --noEmit` writes only the gitignored `tsconfig.tsbuildinfo` (incremental). Nothing tracked is produced.

## Verification
- `npm run typecheck` on a clean tree (`.next` and tsbuildinfo deleted first): exit 0.
- Deliberate error `src/bad.ts`: `export const bad: number = "x";` gave `TS2322`, exit 2. File removed; tree shows only package.json modified.
- `npm run lint`: exit 0.
- `npm run build`: exit 0 (needed network to fonts.googleapis.com; first sandboxed attempt failed on the font fetch, passed with the host allowed).
- `npm test`: 1 file, 1 test passed.
- `npm ci` needed to run outside the sandbox (npm cache is on a read-only path in the sandbox).
- codegen: not set in REPO.md.

## Other required sections
- Pre-existing tests edited: none.
- Doc claims: none added (no comments or docs).
- Pinned outputs: none.
- Mutation checks: not applicable; no test was written (config-only one-line change, no logic). The acceptance check is the clean/deliberate-error run above.
- Invariants: none apply (package.json only).
- Unverified assumptions added: none.
- Out-of-scope findings: `REPO.md` `commands.lint` still reads `npx tsc --noEmit`, which fails on a clean tree without typegen; the On merge update to `npm run lint && npm run typecheck` fixes that. `npm run build` requires outbound access to Google Fonts (src/app/layout.tsx), so it fails offline.

Status: needs_review
