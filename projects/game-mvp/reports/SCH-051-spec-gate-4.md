# SCH-051 spec-gate report (4)

Checked at origin/main. The ticket has no Depends-on. `ticket-lint.py` exited 0 with no errors or warnings.

## Notes

- The three gaps raised in report 2 are closed:
  - `errors.test.ts` is in Scope.
  - The code-search criterion is gone.
  - The secrecy hotspot and the client-safety of `types.ts` and `schemas.ts` now have tests in `server-only-boundary.test.ts`.
- Items 1, 3 to 5, 7 to 15, and 17 pass.
  - The files and helpers Scope names exist at the base: the drafts route and `getDraftDeps` as models, `trimmedText`, `PASSWORD_MAX_LEN`, the unexported `PromptSchema`, the `ERROR_STATUS` record with `wrong_password: 403`, and the `server-only-boundary.test.ts` helpers.
  - No `packs` or `PACKS_PASSWORD` string exists in `src` or the README, so nothing goes stale.
  - The request has one field, so hand-written validation is fine.
- Item 16 passes. Each hotspot has a failing test:
  - the env check runs before the compare;
  - the byte-length check runs before `timingSafeEqual`, including a multi-byte password;
  - both sides are trimmed;
  - the pack list does not leak outside the packs route.

## Spec gaps

- Scope (`server-only-boundary.test.ts` pack-import boundary) and the source-tree criterion - the new check flags every file outside `src/lib/packs/` and `src/app/api/packs/` that imports the packs `index` or `unlock` modules, "client or server alike". `sourceFilesOnDisk()` also reads `src/lib/game/server-only-boundary.test.ts` itself. Its table rows must hold `import ... from "@/lib/packs/index"` inside template-string sources. `MODULE_SPECIFIER` matches those, so the source-tree assertion flags the boundary test file and fails. The existing check does not hit this, because it only looks at files that start with `"use client"`. The implementer must guess a fix: exempt the test file, which weakens the check, or build the fixture sources so the regex misses them. Fix: state the rule. The source-tree assertion skips `server-only-boundary.test.ts`, or the scan ignores specifiers inside string literals. Add a criterion that the source-tree assertion passes with the table rows present. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=1
