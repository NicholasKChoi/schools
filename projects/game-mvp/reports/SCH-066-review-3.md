# SCH-066 review 3

Tip reviewed: 1a12e2d9757ea0d0a6dc358c7c98597d7c072493 (full review, Chore, risk low).

## Blocking findings
None.

## Acceptance criteria
1. Lint and typecheck pass at the end state: pass. I ran `npm run lint && npm run typecheck` in the task checkout through run.sh, and both exited clean.
2. A `test.skip` without a disable comment fails lint: pass, by the implementer's recorded run (errors at 3:1 and 4:6, both `playwright/no-skipped-test`). The config scopes the rule to `e2e/**` at `error`, so that run is consistent with it. I did not re-run the break.
3. Removing the disable comment fails lint on the `draft-answers` skip: pass, by the implementer's recorded run (28:3). The exemption is the only thing keeping lint green, since the rule is `error` and the lint run is clean with the comment.
4. The comment names the Anthropic API: pass. It reads "skipped only to keep these tests from calling the external Anthropic API", and it sits directly above `test.skip(Boolean(process.env.ANTHROPIC_API_KEY), ...)`, which matches the code.
5. The rule applies only to acceptance specs: pass. The block has `files: ["e2e/**"]`, and the implementer recorded that `it.skip` and `describe.skip` in a `src/` file were not reported.
6. Pre-existing tests keep their assertions: pass. The spec diff is the one added comment line, and no other test file is touched. `npm test` was run by the implementer and I did not re-run it.
7. Invariants: none are listed on the ticket, and no behavior changed. No regression.

## Chore check
No owner-visible behavior changes and no assertion changes. The diff is four files: the config block, one comment line, `package.json`, and the lockfile (+30 lines).

## Bot reconciliation
No `reviewBot` is configured, so this section is skipped.

## Conventions
The new block sits in the `defineConfig` array next to the other file-scoped blocks. It is registered in flat-config form and adds only the one rule, as the ticket asks. The version is a caret range like its neighbours. The disable comment follows the `-- reason` form.

## Non-blocking notes
- `files: ["e2e/**"]` also covers non-spec helpers such as `e2e/helpers.ts`. That is harmless and matches the ticket.
- I did not re-run the break demos for criteria 2, 3 and 5. They rest on the implementer's record, which is plausible and consistent with the config.

## Coverage
Reviewed `eslint.config.mjs`, `e2e/draft-answers.spec.ts`, `package.json`, and the lockfile summary. The UI inspection does not apply, because there is no UI change. Mutation checks do not apply, because the diff adds no tests. A review scratch checkout was created and has no installed dependencies, so lint was run in the task checkout without writing to it.

## Verdict
verdict: APPROVE
tip: 1a12e2d9757ea0d0a6dc358c7c98597d7c072493
