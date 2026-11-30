# SCH-066 implementer report 2

- Ticket SCH-066, branch `sch-066-lint-acceptance-specs`, tip `1a12e2d9757ea0d0a6dc358c7c98597d7c072493`, base abdc15a.
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-066-lint-acceptance-specs`

## Files touched
- `package.json`, `package-lock.json`: added devDependency `eslint-plugin-playwright` `^2.12.2` (installed via npm under run.sh; lockfile diff is only the plugin and its deps, 30 lines).
- `eslint.config.mjs`: imports the plugin and adds a block `files: ["e2e/**"]`, `plugins: { playwright }`, `rules: { "playwright/no-skipped-test": "error" }`, placed before `globalIgnores`.
- `e2e/draft-answers.spec.ts`: one added line above the `test.skip(...)`: `// eslint-disable-next-line playwright/no-skipped-test -- skipped only to keep these tests from calling the external Anthropic API`.

## Tests
No tests added or edited, so no mutation checks apply (mutation-items has nothing to list). No acceptance spec added or edited beyond the one comment line. `npm test`: 61 files passed, 1858 passed, 63 skipped (the 63 skips are pre-existing Vitest skips, not in scope).

## Acceptance evidence (ran in the task checkout, all reverted afterward; `git status` clean)
- Criterion 1: `npm run lint && npm run typecheck` pass at the end state (no output errors).
- Criterion 3: with the disable comment deleted, `eslint e2e src/lib/game` reported `e2e/draft-answers.spec.ts 28:3 error Unexpected use of the .skip() annotation playwright/no-skipped-test`. Reverted with `git checkout -- e2e`.
- Criterion 2: a scratch `e2e/zz-demo.spec.ts` with a conditional `test.skip(Boolean(process.env.X), "r")` and an unconditional `test.skip("b", ...)` gave errors at 3:1 and 4:6, both `playwright/no-skipped-test`. File removed. This also confirms the unverified assumption that the rule flags a conditional skip with default options, and that the flat config loads under ESLint 9 with eslint-config-next.
- Criterion 5: in the same run, scratch `src/zz-demo.test.ts` with `it.skip` and `describe.skip` produced no report. File removed.
- Criterion 4: the disable comment names "the external Anthropic API".
- Criterion 6: spec diff is the one added comment line; `npm test` passes.

## Doc claims
- Comment in `e2e/draft-answers.spec.ts`: "skipped only to keep these tests from calling the external Anthropic API", true per the adjacent `test.skip(Boolean(process.env.ANTHROPIC_API_KEY), ...)`.

## Pinned outputs
None.

## Codegen, build, lint
Codegen not set. `npm run build` passed. `npm run lint && npm run typecheck` passed with zero issues. Full `npm test` passed. Diff stat reviewed: only the four files above; no tool-made changes.

## Invariant check
No invariants listed on the ticket; no behavior changed.

## Unverified assumptions added
None beyond the ticket's; both listed ones were exercised for real (not faked) in the lint runs above.

## Out-of-scope findings
None. No other skip site was flagged by lint at the end state.

## Verdict
verdict: needs_review
tip: 1a12e2d9757ea0d0a6dc358c7c98597d7c072493
