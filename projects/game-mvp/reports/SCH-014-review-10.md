# SCH-014 review (10)

- Branch: `sch-014-round-countdown-reveal-views`, tip `76db79c6065c60a8891d1bfde5e67b0c30e2acb8`, base `origin/main`.
- Mode: rework check of the tip review 8 bounced (`a641703`), where the production code was already approved. Reviewed `git diff a641703..76db79c` in full. I also confirmed that no test file in the branch changed outside that delta: `git diff --stat a641703..HEAD` lists only `round-view.test.tsx` and `host-controls.test.tsx`, so `countdown.test.tsx` and `reveal-view.test.tsx` are byte-identical to what review 8 checked.
- Scratch: `worktrees/review-sch-014-round-countdown-reveal-views`, removed after this report.
- **Verdict: APPROVE**

## Blocking findings

None.

## Required fixes (Rework 1)

1. `round-view.test.tsx` `startSubmit(view = makeView(), text = "Pizza")`, which returns `{ call, rerender, unmount }`: **landed**.
   - The helper is at `:104-110`. It calls `pending()`, `renderRound(view)`, `type(text)`, and `fireEvent.submit(answerForm())`, in the same order as the old inline setup.
   - All five blocks use it: the error table (`:247`, with `"?!"`), the per-round reset (`:309`), and the three late-result tests (`:323`, `:337`, `:347`).
   - Every assertion is unchanged; the diff removes only setup lines.
2. `host-controls.test.tsx` `startAdvance(view, beforeClick?)`: **landed**.
   - The helper is at `:80-86`. It calls `pending()`, `renderControls(view)`, `beforeClick?.()`, and then clicks.
   - It is used in the request table (`:126`), the error table (`:153`), and both late-result tests (`:167`, `:184`).
   - Both pre-click assertions survive and still run after render and before the click: `disabled` false (`:126`) and label "Next prompt" (`:168`).
3. Mutation breaks re-run: **landed**. Implementer report 9 re-ran all 50 R breaks and 27 H breaks at 76db79c, each confirmed reset.
   - I mapped every changed item to its recorded break at the new lines:
     - H25 at `:126`; H02 at `:168`; H26, H08, H09a, H10, H11, H27, H12, and H23 at `:128-143`.
     - H13 through H18 at `:154-161`; H21, H20, H19, and H22 at `:174-191`.
     - The R14 through R18 and R47 through R49 error rows at `:251-254`.
     - The reset checks at `:312-317`.
     - R38, R36, R37, R41, and R42 at `:331-353`.
   - Each changed item has a failing break on its own assertion.

The delta touches nothing else: no production file and no other test.

## Spec gaps (NEEDS_SPEC)

None.

## Acceptance criteria

No criterion is tagged `(rework N)` for this rework, and the delta changes only test setup. The verdicts from review 8 stand: criteria 1-18 all **pass**. I re-checked criterion 1 at this tip in the scratch:
- `npm run lint`: clean.
- `npm run typecheck` (`next typegen && tsc --noEmit`): clean.
- `npm test`: 25 files, 550 passed, 58 skipped, 0 failed.

Criteria 6, 10, 14, 15, and 16 are the ones whose tests the delta reshaped. They still pass: the assertions are unchanged, and the setup does the same work in the same order.

## Invariants touched

The delta changes no production code. All four invariants still hold, as review 8 recorded:
- No answer shown before the reveal.
- One server-side matching function.
- Room password gates the room.
- Prompts stay hidden until played.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## UI inspection

Not run: the delta changes no UI, only two test files.

## Non-blocking notes

- Implementer report 9 says R39 and R40 fail the round-view import test "at l.361". At 76db79c that test's `import` is at `:363` and its `expect` at `:364`. This looks like a stale line number. The test itself is unchanged since review 8, which matched these breaks.
- The review 8 notes still apply: the `groupRuns` adjacency assumption, the "Unknown player" fallback, and `doUnmock` running after the assertion.

## Coverage

- Files reviewed: the full delta (2 test files), both files read in full at the tip, ticket Rework 1, implementer report 9, and review report 8.
- Commands run in the scratch: `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`. I ran no acceptance, browser, or end-to-end tests.
- REPO.md Review checklist:
  - Every diff: the delta has no Next.js API use, no request data, and no `"use client"` change.
  - App UI: not touched.
  - Shared code: the delta touches `src/components/**` test files only, and the only item in that section is about `next.config.ts`, which is unchanged.
- Other sources: no REVIEW.md exists, LESSONS.md has no entries, and `exemplars` is empty. The LSP tool was not available.
