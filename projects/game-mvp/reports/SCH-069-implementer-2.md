# SCH-069 implementer report (2)

Ticket SCH-069, branch `sch-069-join-button-label-in-name`, tip `7738bbfc03a9a50cbac2286a995422d9b614326e` (one commit on `origin/main` 077219f), checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-069-join-button-label-in-name`. SCH-060/061/062 are integrated on main, so base is `origin/main`.

## Files touched
- `src/components/room/join-form.tsx`: removed `aria-label="Join"` from the submit button.
- `src/components/room/join-form.test.tsx`: `button()` helper finds the button by `/^(Dive in|Diving in…)$/`; the Enter-submit line uses `button()`; the pending test is renamed and asserts name and text in idle and submitting; new test "leaves no button whose accessible name differs from its visible text, idle or with a field error".
- `src/components/room/room-screen.test.tsx` (3 clicks), `e2e/room-page.spec.ts`, `e2e/answer-correction.spec.ts`, `e2e/answer-correction-api.spec.ts`, `e2e/long-text-wrap.spec.ts`, `e2e/look-copy.spec.ts` (2 lines), `e2e/look-lobby-round.spec.ts`, `e2e/look-report-card.spec.ts`, `e2e/wake-lock.spec.ts`: name "Join" becomes "Dive in" (found by search, per the ticket's "a rule, not a closed list").
- `e2e/voice-pass.spec.ts`: 3 click queries changed to "Dive in"; the test "the join button is named Join while its visible text changes to Diving in" is renamed "the join button's accessible name follows its visible text from Dive in to Diving in" and now clicks "Dive in", then finds "Diving in…" by name and asserts text and disabled.

## Tests
- `npm test`: 61 files passed, 1871 passed, 63 skipped (Redis env skips, environmental per REPO.md).
- Invariants encoded: the name equals the visible text idle and while submitting; no button in the form (idle, with a field error) has a name that differs from its text.
- Acceptance spec edited: `e2e/voice-pass.spec.ts`. Command: `npx playwright install chromium; npx playwright test e2e/voice-pass.spec.ts` via run.sh. Result: 10 passed. The other edited e2e specs are one-line name changes; I did not run them (the full suite is acceptance-test's).
- Pre-existing tests edited, under the ticket's scope rule 2: `join-form.test.tsx` `button` helper, "sends the password and name exactly as typed..." (query only), "reads Dive in, then Diving in…..." (renamed, asserts name); `room-screen.test.tsx` three join clicks (lines 119, 183, 254); the e2e specs listed above (queries only). No assertion on behavior changed.

## Doc claims
None added; no shipped doc or comment changed.

## Bug regression
Base (077219f) has `aria-label="Join"`. I did not create a `regress-` scratch; the mutation break below that re-adds `aria-label="Join"` to the final code is the base behavior, and it fails the new test at `join-form.test.tsx:110` (idle name is "Join", not "Dive in").

## Mutation checks
`mutation-items.sh` line: `at b355b6ba93ec2291d8ffbbd62518c2ed53b2a093 b8df48deee6d5b38`. Afterwards I deleted one dead assertion (`expect(buttons.length).toBeGreaterThan(0)`, which `getAllByRole` already guards, so no break could fail it) and amended; the final run is `at 7738bbfc03a9a50cbac2286a995422d9b614326e 78d659d8d90a5d7c`. Lines below after the deletion shift down by 1 (125 to 124, 129 to 128, 132 to 131); text is unchanged, so I did not rerun them.

Ran in scratch `mutate-sch-069` (removed after). Provisioning: `npm ci`, `npx playwright install chromium`. `tree-record.sh` of the task checkout before: clean listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` (tip b355b6b); after scratch removal the task checkout is unchanged apart from my own amend (final record `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, clean, identical).

| Item | Break (join-form.tsx) | Alternative | Failing line |
|---|---|---|---|
| join-form.test.tsx:110 | add `aria-label="Join"` (base behavior) | | join-form.test.tsx:110 |
| join-form.test.tsx:113 | add fixed `aria-label="Dive in"` | name matches idle only | join-form.test.tsx:113 |
| join-form.test.tsx:116 | delete `setSubmitting(false)` (line 50) | | join-form.test.tsx:116 |
| join-form.test.tsx:105 (test) | same as 110/113/116 | | 110, 113, 116 |
| join-form.test.tsx:119 (test) / 123 (now 124) | add `aria-label="Join"` | | join-form.test.tsx:125 (now 124) |
| join-form.test.tsx:129 (now 128) | render the password error unconditionally | | join-form.test.tsx:129 |
| join-form.test.tsx:132 (now 131) | never render the password error | | join-form.test.tsx:132 |
| e2e/voice-pass.spec.ts:51 (test) | add `aria-label="Join"` | | e2e/voice-pass.spec.ts:57 |
| e2e/voice-pass.spec.ts:60 | add fixed `aria-label="Dive in"` | | e2e/voice-pass.spec.ts:60 |
| e2e/voice-pass.spec.ts:61 | drop `disabled={submitting}` | | e2e/voice-pass.spec.ts:61 |
| e2e/look-copy.spec.ts:34 | `aria-label="Join"` (name query finds nothing); also visible text "Join" with `aria-label="Dive in"` | | e2e/look-copy.spec.ts:34 |

Not failed by the fixed `aria-label="Dive in"` alternative: the "leaves no button" test, since that label equals the text in the idle and error states it covers; the "Diving in…" test above catches that alternative.

## Codegen, build, lint
Codegen not set. `npm run build` passes. `npm run lint && npm run typecheck` pass with zero issues.

## Invariant check
No answer, prompt, or password code touched; all invariants upheld.

## Unverified assumptions
None added.

## Out-of-scope findings
None.

## Verdict
verdict: needs_review
tip: 7738bbfc03a9a50cbac2286a995422d9b614326e
