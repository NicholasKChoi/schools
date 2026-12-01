# SCH-069 acceptance-test report

## Tests written
- `e2e/join-button-name.spec.ts` "every button in the join form is named by its visible text, idle and after a wrong password": in a real browser, every button in the join form has a computed accessible name equal to its visible text, on the idle form and after a wrong_password error. The implementer's specs and unit tests already cover the idle-to-Diving-in transition (`e2e/voice-pass.spec.ts`) and the unit "leaves no button" case, so only this browser-level check was added.

## Results
- Harness ran: `npx playwright install chromium` then `npx playwright test` in one run.sh command. Ran `join-button-name`, `voice-pass`, `room-page`, `look-copy`, `answer-correction`, `answer-correction-api`, `long-text-wrap`, `wake-lock`, `look-lobby-round`, `look-report-card`.
- First run: 37 passed, 2 failed. One failure was my spec before it waited for hydration (fixed: it now waits for the password field to be visible). The other was `look-lobby-round.spec.ts:95` (fish drift count), which does not touch the join button. It passed on rerun, so it is flaky and not tied to this diff. Rerun of `join-button-name` + `look-lobby-round`: 9 passed.
- Commit: b8483afabbf820608f4692310f373d75f68c9b4c (tests only). Lint and typecheck pass.
- Skipped tests: none.

## Mutation checks
All in scratch `mutate-SCH-069` (provisioned with `npm ci`, `npx playwright install chromium`).
- `src/components/room/join-form.tsx` submit button, add `aria-label="Join"` (the base behavior): fails at spec line 12, the idle check, `toHaveAccessibleName`, with unexpected value "Join". Reset with `git checkout -- src`, `git diff --exit-code` clean.
- Same button, `aria-label={formError !== null ? "Join" : undefined}`: the idle check passes and the post-error check fails (spec line 32 via line 12). This pins the "with a field error" half. Reset and clean.
- No stated-choice alternative applies (the name is the visible text; a fixed `aria-label="Dive in"` is the same observable outcome in these two states and is caught by `voice-pass.spec.ts`).
- tree-record before and after on the task checkout: `?? e2e/join-button-name.spec.ts`, hash abf43baa83456cc43a8f06a53c27b31c95be4ead. The two outputs match.

## Failures
None attributable to the diff.

## Criteria not expressible
None.

## Verdict
verdict: PASS
tip: b8483afabbf820608f4692310f373d75f68c9b4c
