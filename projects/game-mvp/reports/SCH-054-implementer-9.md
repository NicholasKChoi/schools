# SCH-054 implementer 9 (Rework 1)

- Ticket SCH-054, branch `sch-054-pop-culture-pack`, tip `bace791de1deda8938a35c52fa6d22e81c3d754c`, checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-054-pop-culture-pack`.

## Files touched
- `e2e/packs-api.spec.ts:59`: unlocked ids now `["classics", "pop-culture"]`.
- `e2e/packs-classics.spec.ts:31,33`: test renamed to "the unlocked list holds Classics then Pop culture, Classics with a theme and the seven prompts in order"; ids now `["classics", "pop-culture"]`.

## Required-fixes checklist
- [x] Both specs expect `["classics", "pop-culture"]`; the "exactly one pack" test is renamed.
- [x] Each spec run alone with `PACKS_PASSWORD` set, and each fails with `index.ts` set back to `[CLASSICS_PACK]`.
- [x] SCH-055's changes untouched; a trivial merge adjustment is expected on these two specs.

## Acceptance specs run
Command: `PACKS_PASSWORD=testpw npx playwright test <spec> --reporter=line` through run.sh.
- Task checkout, both specs together: 11 passed, 1 skipped (the unset-password 503 test skips when the password is set).
- One-pack pins listed: `e2e/packs-api.spec.ts:59` and `e2e/packs-classics.spec.ts:33`.

## Pre-existing tests edited
- `e2e/packs-api.spec.ts:59` and `e2e/packs-classics.spec.ts:33`: the pinned id list changed from `["classics"]` to both packs. Allowed by Scope "Existing tests... a test that pins one shipped pack now expects both packs" and the Rework 1 fix list.

## Mutation checks
Ran in the `mutate-054` scratch (removed afterward). It was provisioned with `npm ci`. Break: `src/lib/packs/index.ts` `PROMPT_PACKS` set to `[CLASSICS_PACK]`.

| Item | Break | Failing assertion |
|---|---|---|
| `e2e/packs-api.spec.ts:59` | `index.ts` `PROMPT_PACKS = [CLASSICS_PACK]` | `e2e/packs-api.spec.ts:59` (expected ids differ by one, 1 failed, 6 passed) |
| `e2e/packs-classics.spec.ts:31,33` | same break | `e2e/packs-classics.spec.ts:33` (1 failed, 3 passed) |

- `tree-record.sh` of the task checkout before and after: status ` M e2e/packs-api.spec.ts`, ` M e2e/packs-classics.spec.ts`, hash `f91ccab1a45714452228ddefe3b5b5bcc63b4cfe` both times, so they match.
- Not a Bug ticket, so there is no base regression run.

## Doc claims
- Test name in `e2e/packs-classics.spec.ts:31`: "holds Classics then Pop culture". It is true per `src/lib/packs/index.ts` `PROMPT_PACKS`, and the spec passes.

## Codegen, build, lint
- Lint and typecheck (`npm run lint && npm run typecheck`): clean.
- Not run: `build`, and the unit suite. This pass changed only two e2e spec files, which the unit suite does not load. Both ran last pass.

## Invariant check
No production code touched. Pack content still reaches a response only through `POST /api/packs`.

## Unverified assumptions added
None.

## Out-of-scope findings
None.

## Verdict
verdict: needs_review
tip: bace791de1deda8938a35c52fa6d22e81c3d754c
