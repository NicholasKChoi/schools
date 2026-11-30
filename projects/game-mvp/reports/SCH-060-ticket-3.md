# SCH-060 ticket author report (re-spec 1)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-060-voice-pass.md

## Summary

SCH-060, "Voice pass for loading, errors, join, create, and confirm labels, plus the README tone guide". Feature, web-app, M5, risk standard, about 65 business-logic lines, Depends on SCH-057 and SCH-058. Type unchanged. I re-specced it in place to fix the blocking gap in `reports/SCH-060-spec-gate-2.md` and two of the gate's non-blocking notes. I checked everything against `origin/main` after a fetch.

- **Blocking gap: How to play.** Scope 9 now states a content rule. The bullet about matching another player's answer must contain "schooled" and must not contain "drink". The "No answer counts as schooled too." bullet stays.
  - The proposed bullet is now "Match someone and you joined a school. You got schooled." It keeps the first sentence from discovery A1 and replaces A1's "You drink." to meet owner decision (f). The earlier "That costs you one." was the plan's own wording, not a fixed owner text. The owner still reads the line in the PR.
  - Acceptance criterion 13, tagged `(respec 1)`: `how-to-play.test.tsx` finds the matching bullet and asserts it contains "schooled" and no "drink". This replaces the old `/matches someone else.*schooled.*drink/i` row, which I confirmed exists at the base.
  - Scope 11 now names that row as being replaced.
  - A search of the unit and e2e tests found no other test that depends on the How to play wording.
- **Note: the e2e loading step.** At the base, `RoomGate` in `room-screen.tsx` shows the join form when no session is stored. Only a stored session reaches the active branch, where `<Loading />` shows while the room-state request is open.
  - Scope 12 and the look-copy criterion now require seeding the `schools:session:<roomId lowercase>` local-storage key with `page.addInitScript` before the page loads.
  - That is the approach `e2e/confirm-action-focus.spec.ts` uses at the base, and SCH-061's `look-reveal.spec.ts` uses it too.
- **Note: README Tone section.** Scope 10 and the Tone criterion now say the section governs in-game copy. The README product line ("A party drinking game ... Drink.") stays and is not read as breaking the rule.
- **Not changed.** The "Join" accessible name against the visible "Dive in" is left as it was, per the manager and discovery B1.
- **History.** I appended `## Re-spec 1 - 2026-11-29`. It is the first Re-spec section in the ticket. No task branch exists, so there is no branch work to keep.

Diagrams: none. The ticket keeps its "no diagram required" line.

Open questions: none.

## Overlap

No new overlap. `ticket-lint.py --graph --spec` printed no errors and 16 warnings, the same set spec-gate 2 already judged fine:

- **15 sibling-overlap warnings** against SCH-059, SCH-061 and SCH-062:
  - `README.md`, `docs/` and `origin/main` come from the ticket's prose: Scope's "read at `origin/main`" line and the note that `docs/` does not exist.
  - `e2e/helpers.ts` is imported, not edited.
  - `e2e/confirm-action-focus.spec.ts` is edited by SCH-060 and named only as an example by SCH-061.
  - `src/app/page.test.tsx` is explicitly not edited.
  - The `room-screen.test.tsx` and `long-text-wrap.spec.ts` overlaps are mechanical, or the file is read only.
- **1 review-only warning** on the README `## Tone` criterion. That text is a doc no test can run, so the review-checked form is allowed.

The self-check of items 1 to 15 and 17 is skipped because the ticket is standard risk; spec-gate runs it.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-060-voice-pass.md
risk: standard
questions: 0
