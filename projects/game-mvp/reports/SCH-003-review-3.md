# SCH-003 review 3

Verdict: APPROVE (tip 164495d, base origin/main ebfea87)

Diff: one line in package.json, `"typecheck": "next typegen && tsc --noEmit"`, added after `lint` and before `test`. Nothing else changed.

Blocking findings: none.

Spec gaps: none. The deviation from the ticket's literal wording (`next typegen &&` ahead of `tsc --noEmit`) is justified. The implementer saw `LayoutProps` fail to resolve (TS2304) on a clean tree without typegen. It matches ci.yml:27 and writes only gitignored output. It stays within the ticket's intent of "the command commands.lint already runs", which as written fails on a clean tree. Note for the manager: the On merge text and REPO.md should call `npm run typecheck` as the single command. Do not leave a bare `npx tsc --noEmit` there.

Acceptance criteria:
- typecheck exits 0 clean and non-zero on a deliberate error, with no tracked build output: pass. The implementer's record shows exit 0 on a clean tree and TS2322 with exit 2 on `src/bad.ts`, then removed. I did not rerun it. The scratch checkout failed with "no REPO.md in /" (an env var problem), so I reviewed the task checkout read-only. `--noEmit` writes only the gitignored tsbuildinfo.
- dev, build, start, lint and test unchanged: pass (diff shows only one added line).
- lint and build still pass: pass per the implementer's record (the change cannot affect them).
- README contradiction: pass. README untouched, and SCH-001 added no command list; `npm test` is documented and still defined.
- INVARIANTS: none apply.

Chore check: no behavior change the owner sees. No tests edited, no assertions changed.

Lint, bot, conventions, correctness: the JSON edit follows the surrounding style (2-space indent, trailing comma). Bot: REPO.md reviewBot block not checked; no bot findings raised (not run). Correctness: `&&` correctly stops on a typegen failure.

Non-blocking note: `next typegen` rewrites `.next/types` on every run, which is gitignored and harmless.

Coverage: package.json, the README tail, ci.yml line 27, the ticket, and the implementer report. UI inspection not applicable. The linter was not rerun by me.
