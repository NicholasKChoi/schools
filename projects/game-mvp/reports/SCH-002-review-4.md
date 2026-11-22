# SCH-002 review 4

- Branch sch-002-github-actions-ci, tip de67c3111859d536fa41bd18674621363c6a1d1f, base origin/main (not stacked). Full review, not delta mode.
- Scratch: worktrees/review-sch-002-github-actions-ci (fresh clone at the tip, `npm ci` run in it; removed after this report).

## Verdict: REQUEST CHANGES

## Blocking findings

1. `.github/workflows/ci.yml:27` - correctness - The `npx tsc --noEmit` step fails on every fresh CI checkout. `src/app/layout.tsx:20` uses the global `LayoutProps<"/">`, which Next.js generates into `.next/types` and `next-env.d.ts` (both gitignored, both in tsconfig `include`). Only `next dev`, `next build`, or `next typegen` writes them, and the workflow runs the type check before `npm run build`. In this review's fresh clone, after `npm ci` and `npm run lint` (exit 0), `npx tsc --noEmit` printed `src/app/layout.tsx(20,50): error TS2304: Cannot find name 'LayoutProps'.` and exited 2. The implementer's local exit 0 came from a task checkout that already had `.next/types` and `next-env.d.ts` left over from an earlier build. Why it matters: the job goes red on its first run, so criterion 1 ("the CI job running and green") cannot pass. Direction: generate the route types in the type-check step so the step order stays install, lint, type check, build, tests. Change line 27 to `- run: npx next typegen && npx tsc --noEmit`. The Next.js docs at `node_modules/next/dist/docs/01-app/03-api-reference/06-cli/next.md:176-209` recommend exactly this for CI. I checked it in the scratch: `npx next typegen && npx tsc --noEmit` exits 0.

2. `.github/workflows/ci.yml:12-13` - contract - The criterion says "a run for a push to `main` is never cancelled by a later one", and the workflow does not meet it. Every push to `main` shares the group `ci-refs/heads/main`. With `cancel-in-progress: false`, GitHub still lets a group hold only one running and one pending run. A newly queued run cancels any run already pending in the group. So with three quick pushes to `main`, the second push's run is cancelled while it waits. Why it matters: a `main` commit can end up with no CI result, which is the case the criterion rules out. Direction: give push runs their own group and keep PR runs grouped per ref. Change line 12 to `group: ci-${{ github.event_name == 'pull_request' && github.ref || github.run_id }}` and keep line 13 as it is. The PR behavior does not change: one group per PR ref, newer push cancels older. Scope's wording "Concurrency group per ref" names a means, and the sentence that contains it states the goal ("so a push to `main` is never cancelled"). This fix meets that goal, so I treat it as REQUEST CHANGES, not NEEDS_SPEC. If the manager reads "per ref" as binding for `main` too, this becomes NEEDS_SPEC for the ticket author: the per-ref group and the criterion cannot both hold under GitHub's pending-run replacement.

## Spec gaps

None blocking. See finding 2 for the conditional NEEDS_SPEC reading.

## Acceptance criteria

1. Valid YAML and workflow; the PR shows CI running and green: **fail**. The YAML parses (python yaml), and `actionlint` is not installed. The type-check step fails on a fresh checkout (finding 1), so the job cannot be green. A PR run is unverified: the branch is not pushed yet.
2. Triggers on pull requests and pushes to `main`: **pass** (lines 3-6).
3. Steps in order (install from lockfile, lint, type check, build, tests), any failure fails the job, no `continue-on-error`: **pass** on order and failure semantics (lines 25-29, no `continue-on-error`). The type-check step itself is broken (finding 1).
4. Test step runs `test` when it exists and passes when it does not: **pass**. `npm run test --if-present` exited 0 in the scratch, where `package.json` has no `test` script. That npm runs a present script and propagates its failure is standard npm behavior; not exercised here.
5. Workflow and job both named `ci`: **pass** (lines 1, 16-17).
6. Read-only contents permission; newer PR push cancels the older run; a `main` push run is never cancelled: **fail**. Permissions pass (lines 8-9) and PR cancellation passes. The `main` push part fails (finding 2).
7. No file outside `.github/workflows/`: **pass** (`git diff --stat origin/main...HEAD` shows only `.github/workflows/ci.yml`).
8. No INVARIANTS.md regressions: **pass**. No invariant's `Paths:` matches the diff, and the YAML cannot affect any of them.

Chore check: no app behavior changes and no test assertions change (there are no tests). Pass.

## Invariants touched

None. All four invariants guard `src/**` paths. The diff touches only `.github/workflows/ci.yml`.

## Spec checklist

- Contracts (Key surfaces): CONTEXT.md Key surfaces is empty. The workflow and job name `ci` matches the ticket and its On merge note. Pass.
- Scope: nothing out of scope is implemented. No deploy steps, no `.next` cache, no `package.json` or `REPO.md` edit. Pass.
- Open questions: none answered with an invented constant. Node 24 is the version the ticket names. Pass.
- Naming: pass.
- Game rules items: paths not touched.

## Linter

`commands.lint` = `npm run lint && npx tsc --noEmit`, run in the fresh scratch. `npm run lint` passed (exit 0). `npx tsc --noEmit` failed with TS2304 `LayoutProps`, the same failure as finding 1. That error is in code `main` already has, not in the diff, but it is exactly the command the new workflow runs, so it counts against this diff as finding 1. With `next typegen` run first, both pass.

## Bot reconciliation

REPO.md has no `reviewBot` block. Skipped.

## UI inspection

Not run: the diff changes no UI.

## Non-blocking notes

- `actions/checkout@v4` and `actions/setup-node@v4` declare the Node 20 action runtime, which GitHub is retiring on hosted runners in 2026. `@v5` of both runs on Node 24. A bump to `@v5` would avoid deprecation warnings and still pins a major tag as the ticket asks. Not blocking: the ticket asks only for a major pin.
- `npm run build` fetches Geist from Google Fonts (`src/app/layout.tsx`, `next/font/google`), so a fonts outage fails CI. The implementer noted this too. Acceptable.

## Out-of-scope findings (for the manager)

- REPO.md `commands.lint` (`npm run lint && npx tsc --noEmit`) fails in any fresh checkout that has no `.next/types`: TS2304 `LayoutProps` at `src/app/layout.tsx:20`. Every gate that runs it in a fresh scratch, and every implementer's "lint passed" record, depends on a leftover build. Suggest changing it to `npm run lint && npx next typegen && npx tsc --noEmit`.

## Coverage

- Reviewed `.github/workflows/ci.yml` (the whole diff) against the ticket, `package.json`, `tsconfig.json`, `.gitignore`, `src/app/layout.tsx`, and the Next.js CLI docs for `typegen`.
- REPO.md Review checklist: the `### Every diff` items do not apply (no Next.js API use, no `"use client"` files). The `App UI` and `Shared code` sections' paths are not touched.
- LESSONS.md has no entries, `exemplars` is empty, and there is no REVIEW.md at the repo root.
- Not verified: the workflow running on GitHub (the branch is not pushed), and `actionlint` validation (not installed).
