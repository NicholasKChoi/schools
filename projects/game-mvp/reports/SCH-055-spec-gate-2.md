# SCH-055 spec-gate report 2

Ticket: `tickets/SCH-055-pack-picker.md` (risk high). Read at `origin/main` after `git fetch`. The Depends-on tasks SCH-051, SCH-052 and SCH-053 have no branches, so I read their tickets. No scratch checkout was made.

`ticket-lint.py` printed one warning, at criterion 81 (the README criterion). That is text no test can run, so reviewer confirmation is acceptable and it is not a gap.

## Checked and fine

- Item 1: the files in Scope exist at base (`create-room-form.tsx`, `confirm-action.tsx`, `playwright.config.ts`, `e2e/helpers.ts`, README "Browser tests"). The new files are marked new.
- Item 3: no open question decides main-path behavior.
- Item 4: Invariants are named and the criteria do not contradict them.
- Item 5: names match design/M4.md Contracts and the SCH-051 and SCH-052 tickets (`PromptPackPickerProps`, `unlockPacks`, `UnlockPacksRequest` and `UnlockPacksResponse`, `ConfirmAction` `children` and `question`).
- Item 6: LOC is 160, under the limit.
- Item 7: a diagram is present.
- Item 8: the body agrees with the design.
- Item 9: `On merge: none` is correct.
- Item 10: risk `high` is correct, since the change touches the Prompts-stay-hidden invariant.
- Item 11: README is the only stale doc I found. It is in Scope. No README or `docs/` statement covers the create form's controls.
- Item 12: the unlock request has one field, so the schema-library rule does not apply.
- Item 14: no overlap with SCH-054 or any other open ticket.
- Item 15: `Unverified assumptions: none` is acceptable. Unit tests inject `unlock`, and the e2e spec uses the real route.
- Item 17: the ticket adds no rule exceptions.
- Item 13: the quoted facts match the base. `focusAfterRender`, `removedIds`, `draftQueue`, `nextPromptId`, `newCard`, `formatAnswerLines`, `errorText` and its `aria-describedby`, the `vi.mock` factory listing only `createRoom` and `draftAnswers`, and the README statements all exist. The README "Phone screen fit" section matches.
- Existing-test search for item 2:
  - Playwright `getByLabel("Room password")` is a substring match and does not match "Pack password". Unit tests use the exact label.
  - `answer-aliases.spec.ts` line 210 counts `fieldset` (Scope covers this).
  - `draft-answers-form.spec.ts` line 267 counts `alert` in the form (Scope covers this).
  - `create-room-form.test.tsx` line 328 uses `getByRole("alert")`, which is safe given the no-alert rule.
  - `page.test.tsx` renders the form with the real `api` module and needs no change.
  - I found no button-name regex that matches "Unlock" or "Load <name> pack".
  - The only existing test change needed is the `vi.mock` factory, which Scope names.

## Notes (non-blocking)

- Criterion 78 has the spec create the room through the UI and then call `advanceFromLobby`. The host token is then only in the browser's localStorage, under `schools:session:<roomId>` as JSON `{role:"host", token}` (see `src/lib/client/session.ts`). The spec has to read it from there. A competent implementer will find this.
- Criterion 78's "the spec fails if Enter in the pack input submits the form" holds only if the form is otherwise valid, or the spec asserts that no validation error appeared and no room was created. Otherwise a stray submit looks like a no-op.
- `playwright.config.ts` importing a constant from `e2e/helpers.ts` pulls in `@playwright/test` expect code. A tiny separate constants file is cleaner. The ticket says "for example", so the choice is free.

## Spec gaps

- Acceptance criteria 72, and Scope's `loadPack` (late draft results, `draftQueue`, new ids) - the criterion demands "a test fails if `loadPack` does not mark the old ids in `removedIds`", but the same criterion says the pack buttons are disabled while a draft is in flight. `ConfirmAction` also disables its Confirm button with the same `disabled` prop, and React does not fire `onClick` on a disabled button, so no UI order lets a load run while a draft is pending or queued. The same is true of "empty `draftQueue`", since `draftAll` sets `pending: "queue"` on every queued card. The remaining guard, "each card's id new", has no observable: ids are internal, and under a StrictMode double updater ids are skipped, not reused. The risk is high, `removedIds` and id allocation are hotspots, and the criterion cannot fail on any setup. "The implementer records in the report how the case was reached" is not a test, and the implementer would have to guess. Fix: put the replacement decision in a pure exported helper (for example one that takes the current cards and the pack and returns the ids to mark removed, the empty queue, and the new cards with fresh ids from a counter). Test it directly: every old id is marked removed, new ids are disjoint from all earlier ids, and the cards are drafted with `formatAnswerLines` answers. Alternatively, state in the ticket that the guard is defensive and unreachable through the UI, and replace the "test fails if" claim with that helper test. Say which, so the implementer does not invent one. In both cases name the observable for "id is new" (the loaded card's text-input DOM id differs from every id seen before).
- Acceptance criteria 69 - "a test fails if the `preventDefault` is removed, because the form then submits" cannot hold in the unit test. `package.json` has no `@testing-library/user-event`, and jsdom does not implicitly submit a form on `fireEvent.keyDown` Enter, so a test asserting only "`createRoom` called zero times" passes without `preventDefault`. An implementer would write a test that cannot fail. [mechanical] Fix: change the unit part of the criterion to the property a unit test sees: the Enter keydown on the pack input is default-prevented (the `fireEvent` dispatch returns false), exactly one `unlock` call is made, and `createRoom` is called zero times. Keep "the form then submits" as the reason only for the e2e spec, which must press Enter on an otherwise valid form (room password and prompt filled) and assert that no room was created and no navigation happened. [mechanical]
- Acceptance criteria 82 - "No INVARIANTS.md regressions: ... no `/api/rooms` request ... gains pack text" is met only by a reviewer reading the diff, on runnable code. Fix: add to criterion 75 that, after a load, the object passed to `createRoom` has exactly the keys `password`, `prompts` and `timerSeconds` (as the existing test near line 96 of `create-room-form.test.tsx` asserts), and drop the review-only wording from 82, leaving the server-only-boundary and build part (criterion 77). [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 3 owner=0 mechanical=2
