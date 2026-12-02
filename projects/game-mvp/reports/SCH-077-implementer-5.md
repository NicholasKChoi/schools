# SCH-077 implementer report 5 (Rework 1)

- Ticket: SCH-077; branch: sch-077-save-pack-control; tip: cb0111a3c232eab99987e51c4bab05993b6aeb1d
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-077-save-pack-control
- Own-commit check: skipped (checkout had no `origin/sch-077-save-pack-control` ref); tip unchanged by the sync (030af2a).

## Files touched
- src/components/save-pack-control.test.tsx: added `expect(screen.queryByText(/could not save/)).toBeNull();` at line 244, after the "Name your pack." assertion (the Rework 1 item, which named line 243 before the insert).
- Ticket Rework 1 checkbox ticked.

## Tests
- `npm test`: 65 files passed, 1974 tests passed, 63 skipped (pre-existing skips). save-pack-control.test.tsx: 18 passed.
- Invariant encoded: after a storage-failed error, a name error replaces it; the storage text is gone.

## Mutation checks
`mutation-items.sh` ran at 030af2a before the edit and printed `at 030af2a6975875d93ac1fecf48250753db271c0b cfd79a945597a4c2`. Against base `main` it lists the whole test file, since the branch is unmerged. This pass changed only line 244, so only that item was re-broken. Every other item's line and text are unchanged from the prior pass.

| Item | Break | Failing assertion |
|------|-------|-------------------|
| save-pack-control.test.tsx:244 (storage-failed text gone after name error) | save-pack-control.tsx: added a second state `storageMsg`, set at line 76 in place of `setError`, cleared only on success, rendered in its own `<p>` beside the error paragraph | save-pack-control.test.tsx:244 (`expected <p class="text-sm text-red"></p> to be null`) |

Ran in the `mutate-SCH-077` scratch (removed afterwards). Provisioning: `npm ci --no-audit --no-fund`. The other 17 tests passed under the break, so line 244 is the only failure.
tree-record.sh of the task checkout before and after the checks: ` M src/components/save-pack-control.test.tsx`, hash 6836742f36b6e85751972eae26ddcc85bc40a744 both times; they match.
I did not run `mutation-items.sh` again at the final tip. The only change after the recorded run is the commit of that same file state, so the hash would differ only by the tip SHA.

## Doc claims
None added.

## Codegen, build, lint
- codegen: not set. `npm run lint`, `npm run typecheck`, `npm run build`: all pass with zero issues.

## Invariant check
Test-only change; no invariant touched.

## Unverified assumptions added
None.

## Out-of-scope findings
None.

## Verdict
verdict: needs_review
tip: cb0111a3c232eab99987e51c4bab05993b6aeb1d
