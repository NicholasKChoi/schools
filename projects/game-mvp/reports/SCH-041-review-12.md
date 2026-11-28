# SCH-041 review 12

- Ticket: SCH-041 (Feature, risk high), Rework 1
- Branch: `sch-041-submit-time-correction`, tip `31cbda08b6ab26b6b8c1571283e04c427f5b4766` (one commit, 31cbda0, on top of 2b32345)
- Mode: delta, against tip 2b32345, which I bounced in review 10. I checked only that each Rework 1 Required fix landed as directed and that the change touches nothing else.
- Delta: `git diff 2b32345..HEAD`, 2 files, +2/-1

## Verdict: APPROVE

## Blocking findings

None.

## Required fixes

| Fix | Landed | Evidence |
|---|---|---|
| Add `expect(applyView).not.toHaveBeenCalled();` to the unmount test, with a recorded failing break | yes, verbatim | `round-view.test.tsx:374`, right after the `refresh` assertion in "does not refresh for a suggestion that settles after unmount". The record in implementer-11 is the prescribed break: an ok result passed to `applyView` at the top of the `!mounted.current` branch. With it, the test failed at line 374 on the new assertion, with 1 call `{ suggestion: "Krillin" }`, while line 373 still passed. So the break was caught by the item under check, not by another assertion. The test and code have not changed since that record. |
| Add `wrap-anywhere` to the suggestion line's classes | yes, verbatim | `round-view.tsx:150` `className="min-h-5 wrap-anywhere text-sm"`. It matches the utility `create-room-form.tsx:205` uses. |

Nothing else changed. The delta is exactly these two lines, and no other file is touched. Across the whole branch, the delta changes only `round-view.test.tsx` among test files, and only by adding that one assertion. No test was removed or weakened.

## Spec gaps

None.

## Acceptance criteria

These criteria were re-checked for this delta. All others stand as passed in review 10, on code the delta does not touch.

- 12 (unmount does nothing observable): **pass**. The test now asserts both no `refresh` and no `applyView`, and the record above shows the new assertion can fail.
- 16 (lint, typecheck, test, build): **pass**. In the scratch I ran:
  - `npm run lint`: 0 issues.
  - `npm run typecheck`: ok.
  - `npx vitest run src/components/room/round-view.test.tsx`: 34 passed.

  I did not rerun the full `npm test` or `npm run build`. Implementer-11 records both passing at this tip (1349 passed, 58 skipped), and the delta is one class string and one assertion.

## Invariants touched

The delta changes no payload, server code, or matching logic. All invariants hold as recorded in review 10.

## UI inspection

The delta changes UI, so I ran the inspection.

- Setup:
  - Served the task checkout at 31cbda0 with `serve.sh` (`npm run dev -- --port 3219`).
  - Ran `inspect.cjs` with the repo's Playwright. Its pinned chromium 1255 was not installed, so I launched the installed headless shell 1248 through `executablePath`.
  - Used a room whose prompt has the entries `Krillin` and `a`x79+`b`, at 375x800 and 1280x800.
- Results:

| State | 375 | 1280 |
|---|---|---|
| suggestion (`krillion`) | line "krillion -> Krillin", 343 px wide, 20 px tall, one line; no page scroll, no clipped overflow | 416 px, 20 px tall; nothing flagged |
| long suggestion (`a`x80 -> `a`x79+`b`) | line 343x80 px, `scrollWidth == clientWidth`, right edge 359 = parent right edge; **no horizontal page scroll** (it did scroll in review 10); `overflow-wrap: anywhere` | 416x80 px, inside the column; nothing flagged |

- Screenshots: I read the 375 screenshots for both states.
  - The long tokens wrap inside the column. Breaking a token wider than the column is the intended effect of the fix.
  - The normal suggestion renders on one line, unchanged.
- The script's mid-word wrap check was a stub and examined nothing. I judged wrapping from the screenshots instead.
- The server was stopped (`stopped: port 3219 free`), and the task checkout's `git status` is clean.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## Non-blocking notes

- Review 10's notes still stand: the input is not disabled while a send is in flight, the live region is always rendered, and there is small helper overlap in `service.test.ts`.

## Coverage

- Reviewed `git diff 2b32345..HEAD`: `src/components/room/round-view.tsx` and `src/components/room/round-view.test.tsx` (the unmount test in full).
- Also reviewed the stat of test-file changes across the whole branch, and implementer-11's Required fixes and Mutation checks.
- I ran no acceptance or e2e specs.
- The scratch `review-sch-041-submit-time-correction` was removed.
