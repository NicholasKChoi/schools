# SCH-055 ticket 7 (re-spec 2)

File: `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-055-pack-picker.md`

## Summary

"Add the password-gated pack picker to the create form" (web-app, M4, Feature, high risk, ~170 business LOC, depends on SCH-051, SCH-052, SCH-053, all integrated on `origin/main`). I folded in the two blocking findings from `reports/SCH-055-review-6.md`:

1. **The 503 acceptance test (preferred fix).** The `webServer.env` `PACKS_PASSWORD` means the server always has a password. So a new Scope sub-bullet sets these edits to `e2e/packs-api.spec.ts` and `e2e/packs-classics.spec.ts`:
   - Delete the acceptance test "an unset or blank PACKS_PASSWORD is 503 packs_unavailable whatever password is sent".
   - Delete every `test.skip` guard on whether a password is configured: the per-test guards in packs-api and the describe-level guard in packs-classics. The non-null assertions those guards made necessary go too.
   - Read the password from the shared constant, typed `string` with no `undefined`.
   - Keep every other assertion.
   - The 503 path stays covered by the unit tests "returns 503 packs_unavailable when PACKS_PASSWORD is %s" in `src/app/api/packs/route.test.ts` and "throws packs_unavailable when the configured password is %s" in `src/lib/packs/unlock.test.ts`. The ticket does not edit them.
   - No harness change.
2. **The retried-Enter assertion.** A `/api/packs` response wait that only orders the next check (the retried Enter with the same wrong password) is now setup only: the spec awaits it and asserts no status. The first wrong-password 403 assertion stays, because it is the `webServer.env` criterion's proof.

**SCH-054 overlap.** Sibling SCH-054 (Pop culture pack) changes the expected unlocked id list in both pack API specs. The ticket no longer sets that list: it stays as the base has it at merge time, and whichever ticket merges second takes the other's lines on rebase. I did not add a dependency.

Criteria changed or added, each tagged `(respec 2)`:
- The existing-tests rule now names the pack-spec edits as allowed exceptions and requires the 503 unit tests to stay unchanged and passing.
- New: the recorded acceptance run shows zero skipped tests in the two pack API specs. A leftover 503 test or skip guard shows up as a skip.
- New: every assertion in `e2e/prompt-packs.spec.ts` has a recorded break that fails it on its own line, and a wait that only orders the next check carries no assertion.

The Scope "Base" line now says `origin/main` with the three dependencies integrated, replacing the stacked-branch wording. I appended `## Re-spec 2 - 2026-11-28`.

**Branch work that stands (f8ebdff):** the picker, the form, the unit tests, README, the config, `e2e/packs-password.ts`, and the spec except the retried status assertion. The two pack API specs need the deletions above.

## Diagrams

Kept the existing read/act/record flowchart. No change needed.

## Open questions

none

## Overlap

- **SCH-054** (status `rework`) edits the same lines in `e2e/packs-api.spec.ts` and `e2e/packs-classics.spec.ts`: the expected id list and the "holds exactly one pack" test name. The ticket handles this as described above.
- **Note for SCH-054:** its rework criterion says the two specs "skip without" `PACKS_PASSWORD`. Once SCH-055 merges, they always run under the harness password, so that wording goes stale. SCH-054 itself is unaffected otherwise.

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/schools origin/main <ticket>` printed one warning and no errors. The warning is `review-only` on the README criterion. It stands, because that criterion covers doc text no test can run. The spec-gate self-check is skipped because the ticket is high risk; spec-gate runs it.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-055-pack-picker.md
risk: high
questions: 0
