# SCH-055 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-055-pack-picker.md

Summary: "Add the password-gated pack picker to the create form". Feature, web-app, M4, risk high (order of operations in `loadPack`; the only client path pack content takes, per the invariant's pack exception). About 160 business-logic lines: `src/components/prompt-pack-picker.tsx` (new), `create-room-form.tsx` (`unlock` prop, `loadPack`, the `confirm`/`disabled` derivation), plus `playwright.config.ts` env, README, the picker and form unit tests, and `e2e/prompt-packs.spec.ts`. Depends on SCH-051, SCH-052, SCH-053. Names are taken from those tickets' end states; none is integrated, so I read the three ticket files, design/M4.md, and `origin/main` (the dependency branches are not in the checkouts).

Criteria cover: locked state and Unlock enablement, the in-flight busy state, 200 order and focus, an empty-list 200, each error code (an `it.each` table), Enter never submitting the form, pick with and without confirm and the accessible names, `loadPack` end state and focus, late draft results dropped, `disabled` scope, behavior after a load, the created room's payload, the `unlock` pass-through, the server-only boundary, the 375 px acceptance flow, `PACKS_PASSWORD` in the Playwright env, existing tests, and the invariants.

Diagram: one flowchart in read, act, record phases (unlock, pick, `loadPack`, submit).

Findings from exploring the code, written into Scope:
- `create-room-form.test.tsx` mocks `@/lib/client/api` with only `createRoom` and `draftAnswers`, so the form's default `unlock` would throw. Scope has the factory gain `unlockPacks`.
- `e2e/answer-aliases.spec.ts` counts `fieldset` elements against `MAX_PROMPTS`, and `draft-answers-form.spec.ts` counts the form's `alert` roles. The picker must use neither a `fieldset` nor `role="alert"`.
- The README "Phone screen fit" and "Browser tests" sections are the doc sites; both are named in Scope.

Readings taken that the manager should know:
- The empty-list 200 (`packs: []`) is not stated in design/M4.md. I took the reading: stay unlocked, show a visible "no packs available" message, do not throw. The wording is left to the implementer.
- A late draft result cannot be produced through the UI, because the pack buttons are disabled while a draft is in flight. The criterion requires a test that proves `loadPack` marks the old ids in `removedIds`, and requires the implementer to record how the case was reached. If this proves impossible to test, that is a designer-level question.
- The Playwright password is one shared constant (for example in `e2e/helpers.ts`) used by both the config and the spec. I left the location to the implementer.

Lint: `ticket-lint.py` printed no errors. One warning stands: the README accuracy criterion is review-checked, which is allowed because it is a doc.

Open questions: none. Overlap with other tickets: none found. SCH-052 owns `ConfirmAction`, SCH-051 the route and client wrapper, and SCH-053 the Classics pack the spec unlocks. This ticket changes none of them.

## Verdict
verdict: WRITTEN
ticket: tickets/SCH-055-pack-picker.md
risk: high
questions: 0
