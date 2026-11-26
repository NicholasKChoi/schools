# SCH-028 review 8

Verdict: **REQUEST CHANGES**

Branch `sch-028-reveal-review-controls`, tip 264c986b72c2a7369641bac91004a809d6a39b8d, base `origin/main`. This is the review of rework 1. I reviewed the delta a1fa237..264c986 in full against review 6's Required fixes. I also re-read the whole branch diff for regressions: `review-controls.tsx`, `reveal-view.tsx` and every test in `reveal-view.test.tsx`.

The code fixes are correct. Fixes 1, 2, 4, 5 and 6 landed as asked. Fix 3's new test can now fail for the right reason. Two problems block approval, both in the tests this rework added: assertions with no failing break in the implementer's record, and one assertion that no single break can fail.

## Blocking findings

1. `src/components/room/reveal-view.test.tsx:228-230` - test - **Three assertions in the new table "does not group a rejected entry into %s that has the same group" have no failing break, and line 230 cannot fail.** Implementer report 7, break 3, records only `expected [] to have a length of 1`, which is the line 227 assertion. Review 6 asked for a recorded break for each assertion in this case.
   - Line 230, `expect(rejected[0].textContent).not.toContain(neighbour.name)`, is dead. In this fixture the neighbour comes first. The only way the neighbour can enter the rejected run is by joining it, and then `run[0]` is the neighbour. `runHeading` and `EntryRun` (`reveal-view.tsx:37,132`) then render a schooled section or an unschooled row, and no "Rejected" heading appears. Line 227 fails first. No single change to production code gets past 227 and still fails 230. **Direction:** delete line 230. Alternative: keep it, add rows where the rejected entry comes before the neighbour (`[rejectedEntry(... "Ray", "Spam", 4), neighbour]`), and record the break that fails it. Under `reveal-view.tsx:15` → `if (a.rejected && b.rejected) return true;`, Ray heads the run, so the section is "Rejected" with names `["Ray","Sue"]`. Line 228 and line 230 then both fail while line 227 passes.
   - Line 228, `sectionNames(rejected[0])` equal to `["Ray"]`, needs a recorded break. One that fails it while 227 passes: swap the name `<span>` and the `<del>` in `RejectedSection` (`reveal-view.tsx:51-52`). `sectionNames` then reads `["Spam"]`.
   - Line 229, `container.textContent` containing the neighbour's name, needs a recorded break for each row. Schooled row: render nothing for the name in `SchooledSection` (`reveal-view.tsx:105`, `<span>{entry.name}</span>` → `<span />`). Unschooled row: the same at `UnschooledRow` (`reveal-view.tsx:119`). Lines 227-228 still pass and 229 fails. If no break fails it, delete it.

2. `src/components/room/reveal-view.test.tsx:336` - test - **The new check before the click, `expect(toggle("Select taco").textContent).toBe("Select")`, has no failing break in the record.** Break 1 in implementer report 7 forces the text to the constant "Select", which fails line 339 ("Selected"), not line 336. **Direction:** run and record a break that fails line 336. For example, `review-controls.tsx:142` → `{isSelected ? "Selected" : "Selected"}` (constant "Selected"). Before the click the toggle reads "Selected", not "Select", so line 336 fails.

## Required fixes from review 6, checked

| # | Fix | Landed | Evidence |
|---|-----|--------|----------|
| 1 | Pressed style and "Selected" text, with a test of the text | yes | `review-controls.tsx:128-143`. `PRESSED_CLASS` uses Tailwind 4 `aria-pressed:` variants. I confirmed `pressed` is in the built-in `aria` variant list in `node_modules/tailwindcss/dist/lib.js`. The attribute selector is more specific than the base and `dark:` border classes, so the pressed look wins. The text is "Selected" when pressed. The test at `:336,339` checks it. The `aria-label` is unchanged, so the name lookups still work. The `:336` record gap is finding 2. |
| 2 | Group numbers unequal to list positions | yes | Fixture groups 3/5/8 (`:257-261`). Expected ops are `[3, 8]` (`:351`), `{ split, group: 3 }` (`:367`) and `[3, 5]` (`:507`). Implementer break 2 records the run-index alternative failing all three. |
| 3 | Rejected entry next to a same-group neighbour | yes (test); finding 1 for the record | The new table at `:217-231` uses a schooled row (Sue, group 4) and an unschooled row (Uma, group 4), each followed by rejected Ray with group 4. Under the review 6 mutation, Ray joins the neighbour's run, which has no Rejected heading, so `:227` fails. Implementer break 3 records this. |
| 4 | Three unmutated assertions made to fail, or deleted | yes | "keeps Next prompt enabled": the `<fieldset disabled={busy}>` break fails `:411`. Network_error: the `Schooled!` count was deleted, and the `disabled={busy \|\| error !== null}` break fails `:469`. Player Rejected heading: the break that filters rejected entries for a player fails `:320`. `nextPromptDisabled` uses `matches(":disabled")`, which is true under a disabled fieldset ancestor, so the fieldset break can reach it. |
| 5 | Delete `not.toThrow()` | yes | Removed. `expect(remove).toHaveBeenCalledWith("keydown", handler)` remains. |
| 6 | `renderWithTwoSelected` helper | yes | `:278-283`, used by the five tests named (pending, success, the per-code table, network_error, Escape). |

## Spec gaps (NEEDS_SPEC)

None.

## Acceptance criteria

| # | Criterion | Verdict | Evidence |
|---|-----------|---------|----------|
| 1 | Role and phase gating | pass | Unchanged since review 6. Gating test with the player Rejected-heading break recorded. Gate at `reveal-view.tsx:161`. |
| 2 | (respec 1) Select and Merge | pass | The fixture groups now differ from run positions, and the run-index break is recorded as failing. Merge sends `[...selected]` (`review-controls.tsx:114`). |
| 3 | Split only on a merged section | pass | `reveal-view.tsx:92`. The Split row expects group 3. |
| 4 | Reject and Undo | pass | Unchanged. |
| 5 | Rejected section | pass (code and line 227); the record for lines 228-230 is finding 1 | `sameRun` at `reveal-view.tsx:15` keeps rejected entries out of schooled sections and unschooled rows. The new table fails under the review 6 mutation. |
| 6 | In-flight | pass | Unchanged apart from the helper. |
| 7 | Results | pass | Unchanged apart from the helper. |
| 8 | (respec 1) Failing before the route exists | pass | `review-controls.tsx:99-100`. Next prompt still enabled (`:469`, break recorded). Reveal still rendered: the Reject-button lookup at the second tap works. |
| 9 | Vanished group dropped | pass | Expects `[3, 5]`. |
| 10 | (respec 1) Escape | pass | Document listener with cleanup (`review-controls.tsx:61-67`). The dead `not.toThrow` check was removed. Round reset via `key={roundIndex}`. |
| 11 | Client does not decide sameness | pass | The delta adds no comparison or import. |
| 12 | Existing behavior unchanged | pass | The delta touches no pre-existing test or markup apart from the toggle text and class. |
| 13 | (respec 1) Pre-existing tests keep values | pass | The delta edits only tests this ticket added. |
| 14 | No INVARIANTS.md regressions | pass | See below. |

## Invariants touched

- One server-side matching function: **holds**. No answer comparison. The ops carry the server's group numbers and player ids.
- No answer shown before the reveal: **holds**. The delta does not change it.
- Prompts stay hidden until played: **holds**. The payload is unchanged.
- Room password gates the room: **holds**. No route added.

## Spec checklist

All items hold. The names match the Contracts (`reviewRound`, `ReviewOp`), nothing out of scope was added, no constants were invented, and no client code compares answers.

## Lint

I ran these in the review scratch after `npm ci`. `npm run lint`: 0 issues. `npm run typecheck`: 0 errors. `vitest run src/components/room`: 8 files, 139 tests passed. The unit run was only a check.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this step was skipped.

## UI inspection

**Did not run.** Playwright is not installed in the task checkout: `node_modules` has no `playwright` or `@playwright`. I judged the pressed state from the code: the `aria-pressed:` variants and the "Selected" text give the two states different looks.

## Non-blocking notes

- `review-controls.tsx:128`: `PRESSED_CLASS` is declared between `ReviewState` and `SelectToggle`, while `BUTTON_CLASS` sits at the top of the file (`:12`). Putting it next to `BUTTON_CLASS` would match the file's layout.
- Commit message 264c986 has no ticket ids or factory pointers.

## Coverage

- Files reviewed: the delta in `review-controls.tsx` and `reveal-view.test.tsx`, the full `reveal-view.tsx` and `review-controls.tsx` at the tip, and `reveal-view.test.tsx:1-260` plus the delta hunks.
- Records checked: `reports/SCH-028-implementer-7.md` Mutation checks, against each assertion the delta adds or changes.
- REPO.md review checklist:
  - "Every diff": no Next.js API use; the `"use client"` imports are unchanged.
  - "App UI": the selection is still client-local, with no answer comparison.
  - "Shared code": not touched.
- `REVIEW.md` is absent, LESSONS.md has no entries, and `exemplars` is empty.
