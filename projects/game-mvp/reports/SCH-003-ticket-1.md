# SCH-003 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-003-add-typecheck-script.md

Summary: "Add a typecheck script to package.json". Chore, web-app, low risk, about 1 LOC (one script line plus an optional README line). Depends on SCH-001 (both edit the package.json scripts block). Criteria cover: the script exits 0 on a clean tree and non-zero on a deliberate type error, existing scripts (including SCH-001's `test`) are kept, lint and build still pass, and the README does not contradict the scripts. The CI workflow is left to SCH-002. On merge: `REPO.md commands.lint: npm run lint && npm run typecheck`.

Diagrams: none (single-component, no diagram required).
Open questions: none.
Overlap: SCH-002 keeps `npx tsc --noEmit` spelled out, so it is unaffected. SCH-001 shares package.json, hence the dependency. A possible README overlap with SCH-001 is handled conditionally in Scope.

Notes: ticket-lint ran against origin/main with no errors or warnings. The criterion that runs a command (`npm run typecheck`) was not executed, because the script does not exist at the base. The command it wraps is already in `commands.lint`. Low-ticket spec items 1-15 and 17 were reviewed by hand and not enumerated one by one.
