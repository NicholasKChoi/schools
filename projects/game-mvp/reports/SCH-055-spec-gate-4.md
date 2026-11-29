# SCH-055 spec gate 4

Base: origin/main. Dependencies SCH-051, SCH-052 and SCH-053 are not integrated and have no branches, so I read their tickets.

## Lint

`ticket-lint.py` reported no errors and one warning, a review-only note on criterion 83 (README statements). A README is text no test can run, so a reviewer may confirm it. That is acceptable.

## Re-spec 1 gaps from spec-gate-2

- Late-draft and `removedIds` hotspot: closed. The replacement decision is now a pure exported function with a direct unit test (every old id marked removed, new ids from the counter, cards drafted). The ticket states the `removedIds` and `draftQueue` steps are defensive and unreachable through the UI. The observable for "id is new" is the card text-input DOM id.
- Enter criterion: closed. The unit test checks the `fireEvent` result for a default-prevented keydown, one `unlock` call and zero `createRoom` calls. The e2e spec asserts no `/api/rooms` request, no navigation and no validation error.
- Invariants criterion: closed. The exact-keys test on the `createRoom` payload (`password`, `prompts`, `timerSeconds`) plus the server-only-boundary test and the build replace the review-only wording.

## Items

- Item 1: the files named in Scope exist at base: `create-room-form.tsx` (`newCard`, `toDrafts`, `nextPromptId`, `focusAfterRender`, `draftQueue`, `removedIds`), `playwright.config.ts` `webServer.env`, `e2e/helpers.ts` (`bearer`, `advanceFromLobby`, `joinPlayer`, `expectNoHorizontalOverflow`). New files are marked new.
- Item 2: each criterion has an observable outcome a test can check. No count or list goes stale. The existing-test search from spec-gate-2 still holds:
  - the `fieldset` count in `answer-aliases.spec.ts` and the `alert` count in `draft-answers-form.spec.ts` are covered by the "not a fieldset, no `role="alert"`" rule;
  - `getByLabel("Room password")` does not match "Pack password";
  - the only forced edit to an existing test is the `vi.mock` factory in `create-room-form.test.tsx`, which Scope names.
- Item 3: Open questions is `none`.
- Item 4: Invariants are named and no criterion contradicts them.
- Item 5: names match design/M4.md Contracts (`PromptPackPickerProps`). They also match the SCH-051 ticket (`unlockPacks`, `UnlockPacksRequest`, `UnlockPacksResponse`, `src/lib/packs/types.ts` `PromptPack`, `packs_unavailable` 503). They match the SCH-052 ticket (`ConfirmAction` `children` and `question`, with the trigger name `label` plus `subject`). So label "Load" with subject "<name> pack" gives "Load <name> pack".
- Item 6: LOC is 170 with a breakdown, under the limit. Dependencies are stated.
- Item 7: a diagram is present.
- Item 8: the body agrees with the design.
- Item 9: `On merge: none` is correct.
- Item 10: risk `high` is correct.
- Item 11: README is in Scope. No other doc found.
- Item 12: the unlock request has one field, so the schema rule does not apply.
- Item 13: quoted names match the base.
- Item 14: no overlap with another open ticket.
- Item 15: `Unverified assumptions: none` is acceptable. Unit tests inject `unlock` and the e2e spec uses the real route.
- Item 16: every hotspot has a failing test.
  - Pack-content boundary: the exact-keys test plus the server-only-boundary test and the build.
  - Replacement ids and `removedIds`: the pure function test.
  - Enter submit: the unit default-prevented check plus the e2e check.
  - Disabled while a draft is pending: its own criterion.
- Item 17: the ticket adds no rule exception.

## Notes

- `PACKS_PASSWORD` in `playwright.config.ts` and the spec constant: the ticket already requires a shared constants module with no `@playwright/test` import.

## Verdict
verdict: READY
