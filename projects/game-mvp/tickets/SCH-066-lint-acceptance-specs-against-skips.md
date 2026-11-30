# SCH-066: Lint acceptance specs against skipped tests

- **Type**: Chore
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: none
- **Unverified assumptions**: `eslint-plugin-playwright`'s `no-skipped-test` rule flags a conditional `test.skip(condition, reason)` call (not only an unconditional skip) with its default options, and the plugin's flat-config form loads under ESLint 9 with `eslint-config-next`
- **LOC estimate**: 12 (about 10 lines in `eslint.config.mjs`, 1 comment line in `e2e/draft-answers.spec.ts`; `package.json` and the lockfile are not counted)
- **Depends on**: SCH-058, SCH-064
- **On merge**: none
- **Source**: BACKLOG.md item "Lint acceptance specs against skips"; retro 2026-11-29 pattern 5 (`projects/game-mvp/retros/20261129.md`), evidence SCH-051, SCH-053, SCH-054 env-gated `PACKS_PASSWORD` skips (SCH-054 rework 1, SCH-055 re-spec 2)

## Context

Acceptance specs have twice been merged with env-gated `test.skip` calls that made them pass without running; nothing in `npm run lint` catches a skipped test in the acceptance specs. This adds a lint rule so a skip needs a visible, reasoned exemption. It changes no behavior the owner sees and no test assertion.

## Scope

This is a Chore: no rendered output, message, or test assertion changes.

- `package.json` and `package-lock.json`: add `eslint-plugin-playwright` to `devDependencies` through the repo's npm install under `run.sh`, at a version whose peer range accepts ESLint 9 and `@playwright/test` 1.x. Pin it the way the neighboring devDependencies are written (a caret range, like `@playwright/test`).
- `eslint.config.mjs`: add a config block for `e2e/**` that registers the plugin and sets `playwright/no-skipped-test` to `"error"`. Add only that rule, not the plugin's whole recommended set, which would flag existing specs for unrelated reasons. Place it in the existing `defineConfig([...])` array next to the other file-scoped block. Use the plugin's flat-config registration (`plugins: { playwright }`), not the legacy `.eslintrc` form.
- `e2e/draft-answers.spec.ts`: the one skip found at the base, the `test.skip(Boolean(process.env.ANTHROPIC_API_KEY), ...)` call inside `test.describe("POST /api/drafts")`, gets an `eslint-disable-next-line playwright/no-skipped-test` comment directly above it whose reason names the external API (Anthropic) the skip protects the suite from. The skip itself and the existing explanatory comment stay.
- Search found no other skip form at the base: a search of the acceptance specs for `.skip`, `.fixme`, `.only`, and `test.fail` matched only that line. The earlier `PACKS_PASSWORD` skips named in the retro are already gone. If the implementer's lint run flags any further site, give it the same treatment only when its reason is an external service; otherwise remove the skip and report it.
- Docs: a search of the repo's docs found no statement about lint rules for specs or about skipping them, so no doc becomes untrue.
- Existing tests: no unit or acceptance test depends on the lint config or on the plugin; none is edited.

**Out of scope:** other `eslint-plugin-playwright` rules (`no-focused-test`, `expect-expect`, and the rest); rules for Vitest files under `src/`; removing or rewriting the `ANTHROPIC_API_KEY` skip; any change to test assertions; CI workflow changes.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `npm run lint` and `npm run typecheck` pass at the end state, so the rule is registered, the config loads, and the `draft-answers` skip is exempted.
- [ ] An acceptance spec that calls `test.skip` (conditional or not) without an `eslint-disable` comment makes `npm run lint` fail with a `playwright/no-skipped-test` error. The implementer shows this by adding such a call to a spec, running lint, recording the error, and reverting; the report records it.
- [ ] Removing the `eslint-disable-next-line` comment from `e2e/draft-answers.spec.ts` makes `npm run lint` fail on that skip, shown the same way, so the exemption is what keeps lint green.
- [ ] The disable comment in `e2e/draft-answers.spec.ts` names the Anthropic API as the reason the skip is allowed.
- [ ] The rule applies only to the acceptance specs: a skipped test in a Vitest file under `src/` is not reported as `playwright/no-skipped-test`. The implementer records this in the same lint run.
- [ ] Pre-existing tests keep their assertions; the diff of the specs is only the added comment line, and `npm test` passes unchanged.
- [ ] No INVARIANTS.md regressions

## Open questions

none
