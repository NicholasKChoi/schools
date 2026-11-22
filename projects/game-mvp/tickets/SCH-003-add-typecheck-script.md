# SCH-003: Add a typecheck script to package.json

- **Type**: Chore
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: none
- **Unverified assumptions**: none
- **LOC estimate**: 1 (one `package.json` script line; no application logic)
- **Depends on**: SCH-001
- **On merge**: REPO.md commands.lint: npm run lint && npm run typecheck
- **Source**: BACKLOG.md item "Add a `typecheck` script (`tsc --noEmit`) to package.json so lint gates and CI call one named command"

## Context

Type checking is only spelled out as `npx tsc --noEmit` inside `REPO.md` `commands.lint`, and otherwise happens only inside `next build`. A named `typecheck` script gives the gate and CI one command to call. This changes no behavior the owner sees.

## Scope

This is a Chore: it changes no behavior the owner sees, and no existing test asserts on the `package.json` script list (the search of the repo's tests found none, as none exist at the base).

- `package.json`: add a `typecheck` script that runs the TypeScript compiler with `--noEmit` over the project's `tsconfig.json`. Edit the script block in place and keep the scripts SCH-001 adds (its `test` script); this ticket depends on SCH-001 because both edit the same block.
- `README.md` Development section: if SCH-001 has added a command list there, add the typecheck command beside it; otherwise leave the README alone (the base README lists only `npm install` and `npm run dev` and states nothing the new script contradicts).

**Out of scope:** editing `.github/workflows/` (the CI ticket owns it and keeps `npx tsc --noEmit` spelled out); editing `REPO.md` (done by the manager on merge per On merge); changing `tsconfig.json`; fixing type errors beyond what is needed (none are expected: the command is the one `commands.lint` already runs).

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `npm run typecheck` exits 0 on a clean tree and exits non-zero when a file contains a type error (checked once by the implementer with a deliberate error and recorded in the report, then removed); it writes no build output.
- [ ] The scripts SCH-001 adds, and `dev`, `build`, `start`, and `lint`, are still defined with their prior commands.
- [ ] `npm run lint` and `npm run build` still pass.
- [ ] No README statement contradicts the scripts `package.json` defines.
- [ ] No INVARIANTS.md regressions

## Open questions

none
