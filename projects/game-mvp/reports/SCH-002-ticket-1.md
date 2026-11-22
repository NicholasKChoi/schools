# SCH-002 ticket report

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-002-add-github-actions-ci.md

Summary: Chore, component web-app, Milestone none, Risk standard (spec-gate runs), about 30 LOC (one new YAML file), Depends on none. Adds `.github/workflows/ci.yml`: triggers on pull_request and push to main; one ubuntu-latest job with checkout, setup-node (Node 24), `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm run build`, then `npm run test --if-present` (no-op until SCH-001 adds a `test` script, so there is no dependency and no package.json edit). Also read-only permissions, concurrency cancellation, major-version pinned actions. Criteria cover trigger, step order and failure propagation, the test-step conditional, permissions, and that only `.github/workflows/` changes.

Diagrams: none (single-component, one-line sentence).
Open questions: none.
Overlap: none (tickets dir was empty; SCH-001 touches package.json, this does not; SCH-003 may later swap `npx tsc --noEmit` for a script, optional).
Lint: ticket-lint exit 0, no output.

Note for the manager: On merge sets REPO.md `babysit: true` and `autoMerge.requireChecks: true` per the BACKLOG item; REPO.md currently has requireChecks false as an owner choice, so apply it only if that choice is superseded. The required-check name will be the workflow's job name. README has no CI statement, so no doc edits.
