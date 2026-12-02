# SCH-078 implementer report 9 (Rework 1)

- Ticket SCH-078, branch `sch-078-saved-packs-form`, tip `d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1`, checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-078-saved-packs-form`.
- Checkout call: the checkout existed with no `origin/sch-078-saved-packs-form` ref, so no own-commit check applied (skip case). Tip was unchanged by the call (`74fbb692`).

## Files touched

- `src/components/create-room-form.test.tsx`: the only file changed (one added assertion, one test renamed).

## Required fixes (Rework 1)

- [x] `create-room-form.test.tsx:1510` - added `expect(savedNames()).toEqual(["Other"]);` right after `save("Fresh")` in the `it.each` "shows the Create room message, focuses the field, and writes nothing" test. It sits before the message and focus checks, not after them: under the required break the control grabs focus, so the focus assertion (1513) fails first and the new line would never be reached if it came later.
- [x] `create-room-form.test.tsx:1529` - renamed to `it("keeps a shown password error on a failed save and focuses the card field, not the password", ...)`.

## Tests

`npx vitest run src/components/create-room-form.test.tsx`: 104 passed. Full `npm test`: 2010 passed, 63 skipped (pre-existing skips), 66 files. `npm run lint` (eslint plus typecheck): zero issues. No production code changed, so build and codegen (unset) were not rerun.

Invariant encoded by the new assertion: a failed save writes nothing to `schools:packs`.

## Doc claims

None added. The renamed test title states only what its assertions check (password error kept at 1533/1536 context lines, focus on the card field).

## Mutation checks

Quoted line (`mutation-items.sh` main, at the final tip): `at d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1 35c7fa40b5a9b1ad`. The items for this rework are the new assertion at line 1510 and nothing else (the rename changes no assertion). Every assertion after 1510 moved down one line; their text and breaks are unchanged from the SCH-078-implementer-7 table, so that table's rows stand with line numbers +1 from 1511 on.

Breaks ran in the `mutate-SCH-078` scratch, never in the task checkout. Provisioning: `npm ci` through run.sh (no codegen set).

| item | break | failing line |
|------|-------|--------------|
| `create-room-form.test.tsx:1510` (`savedNames()` equals `["Other"]`, both `it.each` rows: over-long alias, empty prompt text) | `create-room-form.tsx` `validateCards` failure path: `return null` replaced by `const bad = new Set(parsed.error.issues.map((i) => i.path[1])); return prompts.filter((_, i) => !bad.has(i)).map((p) => ({ text: p.text, answers: parseAnswerLines(p.answers) }));` (the ticket's break, the realistic alternative of saving only the valid cards) | 1510 in both rows (store is `["Fresh", "Other"]`, expected `["Other"]`) |

First attempt with the assertion placed after the focus check failed at 1512 (the earlier focus assertion), not at the new line, so the assertion was moved up to 1510 and the break rerun; the table is from the rerun. The scratch file was reset (`git checkout -- <file>`, `git diff --exit-code` clean) and the scratch removed.

`tree-record.sh` on the task checkout before creating the scratch: ` M src/components/create-room-form.test.tsx`, `hash 5bb02ad4978a5f889589fba8f2aed456a03b5e0a`. After the scratch was removed: same status listing, `hash eb9080d8bf1dc0d63c7d3c719b7a74b7133bfa68`. The hashes differ only because I moved the new assertion above the message check in the task checkout between the two records (a deliberate edit, copied into the scratch and committed there before the 1510 break run); the scratch held the final test file for the reported break. The tracked diff was otherwise untouched by the breaks.

## Codegen, build, lint

Codegen unset. Lint and typecheck: zero issues. Build not rerun (test-only change).

## Invariant check

No production code touched; invariants unaffected.

## Unverified assumptions added

None.

## Out-of-scope findings

None new. Earlier notes (CONTEXT.md row under On merge left for the manager; criterion 60 `|` alias example not producible from the form) stand.

## Verdict
verdict: needs_review
tip: d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1
