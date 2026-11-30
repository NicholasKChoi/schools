# SCH-060 spec gate

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-060-voice-pass.md (standard risk, Feature, M5). Code read at `origin/main`, after `git fetch`. SCH-057 and SCH-058 are `draft` and not integrated, and no task branch for either exists. I read their tickets for the contracts this ticket uses: `LoadingStatus({ label })`, `BubbleLoader`, `expectFitsBothThemes` and `expectStillUnderReducedMotion`. They match what SCH-060 assumes.

`ticket-lint.py` gave no errors. It gave 15 sibling-overlap warnings and one review-only warning.

- Sibling-overlap warnings (SCH-059, SCH-061, SCH-062 on `README.md`, `docs/`, `e2e/helpers.ts`, `room-screen.test.tsx` and similar): these are mechanical or read-only overlaps. SCH-059 owns the home page, which SCH-060 does not edit. SCH-062 hands `host-controls.tsx` and `player-list.tsx` to SCH-060. Judged fine.
- Review-only warning on the README `## Tone` criterion: the text is a doc no test can run, so reviewer confirmation is allowed.

## Checks that passed

- **Scope.** Every named file and function exists at the base, or is marked new. I confirmed the current strings, props and branches in `room-screen.tsx`, `confirm-action.tsx`, `host-controls.tsx`, `join-form.tsx`, `create-room-form.tsx` and `service.ts`. `draftStatus` returns "Drafting…". The `wrong_password` message is "That password is not right." (`service.ts:168`). The `name_taken` message is "Someone in this room has that name." (`service.ts:192`). The pack unlock message is a separate sentence in `unlock.ts`.
- **Existing tests.** I searched unit and e2e tests for every string the ticket changes. The ticket's rule plus its examples cover every hit.
  - Strings pinned in tests: "Room not found", "Loading room…", "Creating room…", "Drafting…", "Joining…" and `/^(Join|Joining…)$/`, the how-to-play drink pattern, the `/removed you/i` notice, and the End game and Remove "Confirm" and "Cancel" queries.
  - Queries that keep passing: the `/at least \d+ players/` query in `host-controls.test.tsx` still matches the new line.
  - Not affected: the `"That name is taken."` row in `api.test.ts:248` is a client passthrough fixture. No service or API test pins the two changed server messages, so the "through the route handlers" criterion needs new rows. `prompt-packs.spec.ts` and `prompt-pack-picker.test.tsx` use the pack picker's "Cancel" and "Confirm", which are unchanged. No test pins the prompt-text placeholder.
- **Contracts.** `confirm-action.tsx` produces the accessible name `Confirm <label lowercased> <subject>`, as the ticket states. The Cancel button has no aria-label today.
- **Copy sources.** Each quoted line matches the mockup copy table or discovery A1, A2, B1, H1 and I1. The owner decisions of 2026-11-28 are consistent with the ticket.
- **Other items.**
  - Open questions: none.
  - Invariants: only wording changes, none read an answer, prompt or password.
  - Risk `standard` fits: `criticalPaths` is empty and no `strongModelTriggers` item applies.
  - Size ~65 LOC, well under the limit.
  - Diagrams: not required.
  - Docs: README `## Tone` is the only doc edit. The README line-3 product line is excluded on purpose.
  - Input validation, throwaway work and rule exceptions: no issue found.
  - Unverified assumptions: none needed.
  - `On merge: none`: valid.

## Notes (non-blocking)

- The join button's accessible name "Join" differs from its visible text "Dive in". This is a deliberate owner choice (discovery B1) but breaks the label-in-name guideline for voice-control users. Say so in the PR if the owner has not accepted it.
- The e2e loading-line step ("room-state request held open") needs a joined session in localStorage so that `RoomGate` reaches the active branch. SCH-061 seeds the `schools:session:<roomId lowercase>` key with an init script; reuse that approach. The ticket leaves this implicit.
- SCH-064's Vitest stub of `next/font` must cover the new `src/app/layout.test.ts`. SCH-064 already lists it.
- The README product line ("party drinking game ... Drink.") now contradicts the new Tone rule on drinking. The ticket keeps it deliberately as docs. Have the `## Tone` section say that it governs in-game copy.
- SCH-060 and SCH-061 both edit `room-screen.test.tsx`. The conflicts are mechanical and the rebase agent handles them.

## Spec gaps

- Acceptance criterion 13 and Scope 9 (How to play) - the criterion says How to play "still says that matching someone means being schooled", but the proposed second bullet ("Match someone and you joined a school. That costs you one.") has no "schooled". The only remaining "schooled" is "No answer counts as schooled too." The implementer must either use the proposal and write a test that cannot check what the criterion states, or change the proposal and guess a new wording. The existing `how-to-play.test.tsx` row (`/matches someone else.*schooled.*drink/i`) also needs a new pattern, and the ticket gives none. Fix: state the required content, not today's text. For example: the bullet that covers matching another player's answer says the player got schooled, and the test asserts that bullet contains "schooled" and no "drink". Then make the Scope proposal contain "schooled", or loosen the criterion to match the proposed sentence.

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=0
