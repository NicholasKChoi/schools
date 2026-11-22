# Tech-lead: batch SCH-004-SCH-004

## Decision

**APPROVE**: one draft PR opened. No blockers and no untested hotspots.

## PRs

- SCH-004: https://github.com/NicholasKChoi/schools/pull/4
  - Base: `main`
  - Kind: `new`
  - Head pushed: `6bca72cc59c446c6c70b4d2ba795a6f45575f000`
  - Title: set by `pr.sh create`
  - Body: written with `pr.sh body` (`body #4 rewritten`)

### Merge risk
**low** - a revert fully undoes it. It adds new modules nothing imports yet, no route, schema in use, or `criticalPaths` symbol. The only config changes are dev tooling. Tests pin the schemas, `normalizeName`, `errorResponse`, and `parseAuthHeader`.

### Review focus
No hotspots: these are contracts with no production caller yet, and table tests pin every bound, the trimming order, the name rule, the error mapping, and the auth header split.

## What I reviewed

- Commit range: `ebfea87..6bca72c` (2 commits: 24c8eb4, 6bca72c), on top of `origin/main` = `ebfea87`.
- Files: 15 files, +644/-5.
- Reviewable change: +323/-3 LoC (excluded: unit tests, `package-lock.json`).
  - New modules: `src/lib/game/{types,limits,schemas,errors,auth-header}.ts`
  - New stub: `src/test/server-only-stub.ts`
  - Config: `eslint.config.mjs`, `vitest.config.mts`, `tsconfig.json`, `package.json`
- Tests read: `src/lib/game/{schemas,errors,auth-header}.test.ts` and `src/test/server-only-alias.test.ts`. Their assertions are tables of exact expected values.
- Invariants checked against the diff:
  - **One server-side matching function**: no matching code here.
  - **Room password gates the room**: no read path or route added.
  - **Prompts stay hidden until played**: `RoomView` has no prompt list, accepted answers, or hashes.
  - **No answer shown before the reveal**: `RoundView` carries answered ids only.
  - No violations.
- Irreversibility: none. No migration and no data. `zod` moves from a transitive dev dependency to a direct runtime dependency.
- Security: no secrets. `parseAuthHeader` matches the design: exact `Bearer ` prefix, split at the first `.`, id allowlist. `errorResponse` does not echo the message of an unknown error in the 500 body.
- Open questions: none answered here. Timer options and the name/normalization rules come from the design.
- Stack check: one member on `main`, and the diff holds only this task. No existing PR, so it was created new. The graph's dependency chain has no open PRs (SCH-001 is integrated), so the stack footer lists only #4.
- Issue line: the SCH-004 ticket names no GitHub issue, so the PR has none.

## Non-blocking notes

- `package.json` adds `zod` as `^4.6.7`. The other runtime dependencies are pinned exactly, so this is a version-policy inconsistency, not a risk.
- `normalizeName` checks length before NFKC, so `nameKey` can be longer or shorter than `name`. This follows the design, which keys uniqueness on `nameKey`, and it only matters once the join service lands.
- `parseAuthHeader` becomes security-relevant when the route handlers wire it in. Those later PRs should carry the auth focus.
