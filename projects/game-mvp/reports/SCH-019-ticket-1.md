# SCH-019 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-019-vitest-drop-redundant-tsconfig-paths.md

Status: written, `ticket-lint.py --graph ... --spec ... origin/main` printed no errors or warnings. Not too big (about 3 lines of config, plus a dependency removal). No design needed. Open questions: none. No diagram needed (single-component chore). Depends on: none. No overlap with open tickets (no other ticket touches `vitest.config.mts`).

Summary: Chore, web-app, Milestone none, Priority low, Risk low. In `vitest.config.mts`, drop the `vite-tsconfig-paths` import and plugin entry and enable Vite's `resolve.tsconfigPaths` in the existing `resolve` block, keeping the `server-only` alias. Remove the `vite-tsconfig-paths` devDependency via the package manager. A search at `origin/main` found no other user of it: `vitest.config.mts`, `package.json`, and the lockfile only. `tsconfigPaths` appears nowhere else, and README and `docs/` do not mention it. The lockfile's `tsconfck` entry exists only for this plugin and should leave with it. ESLint's separate `tsconfig-paths` stays. Vite resolves to 8.3.8 in the lockfile.

Criteria: tests pass unchanged, including `@/` imports. No redundancy warning in `npm test` output. The dependency is gone and `npm ci`, lint, and build pass. The `server-only` alias still works.

Unverified assumption: Vite's `resolve.tsconfigPaths` resolves `@/*` under Vitest. I did not run it; the unit tests exercise it for real. The Next docs under `node_modules/next/dist/docs/` are not relevant, since this is Vitest and Vite config only.

Self-check (low risk), items 1-15 and 17:
- 1 ok.
- 2 ok: searched tests; only the config changes, and tests keep their assertions.
- 3 ok.
- 4 ok: no invariant `Paths:` match.
- 5 ok.
- 6 ok.
- 7 n/a.
- 8 ok.
- 9 ok: On merge is none.
- 10 ok: low risk, no triggers.
- 11 ok: no docs mention the plugin.
- 12 n/a.
- 13 ok.
- 14 ok.
- 15 ok: listed.
- 17 n/a: no exceptions.

No scratch checkout was made, and no mutation criterion was used. `git fetch` reported "unable to update local ref" for `origin/code-factory-state` only. `origin/main` was read fine.
