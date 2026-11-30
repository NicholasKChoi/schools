# SCH-066 ticket report 1 (format fix applied)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-066-lint-acceptance-specs-against-skips.md

## Summary

"Lint acceptance specs against skipped tests": Chore, Milestone none, web-app, Priority low, Risk low, about 12 lines of business logic. Depends on: none. On merge: none.

Scope names only the files the ticket edits: `package.json`, `package-lock.json`, `eslint.config.mjs`, `e2e/draft-answers.spec.ts`. Statements that nothing else changes are now prose with no file paths.

What it does:
- Add `eslint-plugin-playwright` to devDependencies.
- Add an `e2e/**` block in `eslint.config.mjs` that turns on only `playwright/no-skipped-test` as an error.
- Put an `eslint-disable-next-line` comment naming the Anthropic API above the one existing skip.

Criteria: lint and typecheck pass; an unannotated `test.skip` in a spec fails lint; removing the disable comment fails lint; the comment names the Anthropic API; the rule applies only to the acceptance specs; assertions are unchanged.

Diagrams: none (single-component line).

## Existing skips the rule would flag

Exactly one: `test.skip(Boolean(process.env.ANTHROPIC_API_KEY), ...)` inside `test.describe("POST /api/drafts")` in `e2e/draft-answers.spec.ts`. A search of the specs for `.skip`, `.fixme`, `.only` and `test.fail` at `origin/main` found nothing else. The `PACKS_PASSWORD` skips from the retro are already gone.

## Lint

`ticket-lint.py --graph --spec` printed no errors. Four `sibling-overlap` warnings remain, for files the ticket really edits:
- SCH-064 also edits `package.json` and `package-lock.json`. It adds different devDependency lines, and the lockfile conflict is mechanical for the rebase agent.
- SCH-058 only mentions `eslint.config.mjs` and does not edit it.
- The `run.sh` match is the install instruction, not a shared file.

The ticket sets no dependency, so it can run in parallel.

## Self-check and assumptions

- I did not open spec-gate.md. I checked the ticket by hand against the Write and Lint rules in my instructions, so no spec-gate item numbers apply.
- The Docs line, diagrams and input validation do not apply to this Chore.
- Not run: lint with the plugin or any mutation check. `eslint-plugin-playwright` is not installed, so the ticket makes the implementer run and record those checks.
- Unverified assumptions, as listed in the ticket:
  - `no-skipped-test` flags a conditional `test.skip(cond, reason)` under default options.
  - The plugin's flat config loads under ESLint 9 with `eslint-config-next`.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-066-lint-acceptance-specs-against-skips.md
risk: low
questions: 0
