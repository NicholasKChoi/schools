# SCH-040 review (12)

- Branch `sch-040-aliases-and-fuzzy-closeness`, tip `a754a82f85b302e3a3f29aab631da4d12532678d`, base `origin/main`.
- Mode: delta review of `03e0a2f..a754a82` (one commit) against Re-spec 2. Review 8 bounced `03e0a2f` and passed everything else on the branch.
- Verdict: **APPROVE**

## Blocking findings

None.

## Delta checked

The delta touches two files and changes three lines:

- `src/components/create-room-form.tsx:205`: in `errorText`, the error `<p>` class `break-all` is now `wrap-anywhere`. Nothing else changed.
- `src/components/create-room-form.test.tsx:256-257`: the test "shows a different message for an alias or name that is too long" now asserts `toContain("wrap-anywhere")` and `not.toContain("break-all")`. The two exact-string checks before them are unchanged.

This is exactly the one fix that Re-spec 2 names. The test edit is allowed by Re-spec 2.

Tailwind 4.3 defines `wrap-anywhere` as `overflow-wrap: anywhere` (`node_modules/tailwindcss/dist/lib.js`). The browser confirms the computed style (UI inspection below).

## Mutation record (implementer report 11)

Each new or changed item in the test has a break that fails on its own assertion:

| Item | Break | Result |
|---|---|---|
| `toContain("wrap-anywhere")` | class removed from the `<p>` | failed on that assertion, after both exact-string checks passed |
| `toContain("wrap-anywhere")`, against the rejected alternative | `break-all` put back | failed on that assertion |
| `not.toContain("break-all")` | `wrap-anywhere break-all` | failed on the negative assertion alone |

The record includes the `tree-record` before/after hash. The rejected-alternative break is present, so the choice the criterion states is mutation-checked.

## Test files across the branch

`git diff 03e0a2f..HEAD` changes only this one test file. Every other test file is the same as at `03e0a2f`, where review 8 checked each one against the Bar. No test was deleted or weakened.

## Acceptance criteria

| Criterion | Verdict | Evidence |
|---|---|---|
| (respec 2) A long unbroken name wraps with no horizontal scroll at 375 px | pass | Browser, long-name state at 375 px: `documentElement.scrollWidth` 375, error `<p>` `scrollWidth == clientWidth` (317). Screenshot `longName-375.png`. |
| (respec 2) Ordinary words are never split at 375 or 1280 px | pass | Browser: no mid-word line break in any error `<p>` across 5 states × 2 widths. The only break inside a token is in the 81-character `x` token, which is the intended one. |
| (respec 2) The `<p>` carries `wrap-anywhere`, not `break-all` | pass | `create-room-form.tsx:205`; computed `overflow-wrap: anywhere`, `word-break: normal` |
| (respec 2) The test asserts both conditions; the class-removal break is recorded | pass | `create-room-form.test.tsx:256-257`; implementer 11 breaks 1-3 |
| Pre-existing tests keep their assertions except by the rule; edited tests listed | pass | One edit, listed in implementer 11 and allowed by Re-spec 2 |
| `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` | pass | Run here in the scratch: lint and typecheck clean; vitest on `src/lib/game` plus the form test gave 15 files and 729 passed. Full `npm test` (1296 passed) and `npm run build` come from implementer 11's record. |
| No INVARIANTS.md regressions | pass | A class change on an error paragraph cannot affect matching, passwords, prompt visibility, or answer visibility. |
| All other criteria | pass (unchanged) | Review 8 passed them at `03e0a2f`; the delta does not touch their code or tests. |

## Invariants touched

None by the delta. The four invariants that review 8 checked (one server-side matching function, room password gates the room, prompts stay hidden until played, no answer shown before the reveal) still hold: the delta changes no logic.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this step was skipped.

## UI inspection

- Setup:
  - Served the task checkout with `npm run dev -- --port 3472`. The server ran outside the command sandbox, because a sandboxed server cannot be reached by the next command.
  - Used the cached Chromium headless shell 1248. The repo's Playwright expects 1255, which is not installed, so the script points `executablePath` at 1248.
- States loaded at 375 and 1280 px:
  - empty submit (password and prompt-text errors);
  - long name (`x*81 | NYC`);
  - long alias (`New York | x*81`);
  - too many aliases;
  - too many entries (251 lines).
- Horizontal overflow: none. `documentElement.scrollWidth` equals the viewport in every state. Every error `<p>` has `scrollWidth == clientWidth`.
- Clipped or overlapping content: no element with hidden or clipped overflow overflows its box.
- Mid-word wraps: none in ordinary words. Lines measured per character:
  - 375 px, long name: "...at most " / "80 characters " / `("xxx…` / `…x").`
  - 375 px, long alias: "...at most " / `80 characters ("New York").`
  - 1280 px, long alias: "...at most 80 " / `characters ("New York").`
  - These are the lines review 8 predicted.
- Computed style on every error `<p>`: `overflow-wrap: anywhere`, `word-break: normal`.
- Screenshots read: `longName-375.png` (wraps inside the card) and `longAlias-1280.png`.
- The server was stopped and port 3472 is free. The task checkout's `git status` is clean.

## Non-blocking notes

- `create-room-form.test.tsx:256-257` checks a class name, which jsdom cannot lay out. The browser measurement above is the real evidence. The ticket prescribes this assertion.
- Notes carried from review 8 that still apply:
  - The `|` branch of `describeAnswerIssue` cannot be reached from the form and has no test.
  - In `match.test.ts`, the filler builder appears three times.
- The repo's Playwright expects Chromium 1255, which is not installed in the cache. This affects only local inspection, not the delta.

## Coverage

- Delta `03e0a2f..a754a82` reviewed line by line.
- Test-file diff checked across the branch.
- Checked against implementer report 11.
- Commands: lint, typecheck, and vitest on the changed areas, all run in a scratch checkout. No acceptance or e2e tests were run.
- REPO.md checklist:
  - "Every diff": no Next.js API use, and no import change in the `"use client"` file.
  - "Shared code": no `next.config.ts` change.
- LESSONS.md has no entries. No LSP tool was available.
