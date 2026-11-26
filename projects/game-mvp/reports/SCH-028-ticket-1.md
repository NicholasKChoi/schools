# SCH-028 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-028-reveal-review-controls-and-rejected-section.md

Summary: New Feature ticket (M2, M2.2), component web-app, risk standard, ~250 LOC of UI logic, Depends on SCH-025 (draft sibling, read from its ticket file; SCH-022 and SCH-023 names taken from their ticket files). Scope is `reveal-view.tsx` only: `groupRuns`/`sameRun` also gather rejected entries into one run; a Rejected section after No answer (client heading, phrase once, struck-through `del` answers, schooled marker once); host-only, revealed-only controls (select toggles, Merge at 2+ selected, Split only on sections whose entries carry `merged`, Reject, Undo) sending SCH-025's `ReviewOp` via `reviewRound`; shared in-flight, success, `stale_state`, `invalid_request`, other-error handling; stale selected groups dropped; Escape clears the selection; reset on round change. Criteria cover gating, each op's payload, the Rejected section, in-flight, each result code, the dropped-group case, Escape, and that the client does no sameness work or server-only import.

Diagrams: none (single component, no core loop change).

Open questions: none.

Overlap: none with open tickets. Depends transitively on SCH-023 and SCH-022 through SCH-025. Touches `reveal-view.tsx` sections that SCH-022 and SCH-023 change, so it must not start before SCH-025 (and so those) integrates.

Notes for the manager:
- Existing tests affected, named in Scope as examples: the `reveal-view.test.tsx` "RevealView role" table (`queryByRole("button")` throws when the host has several buttons) and the `vi.mock("@/lib/client/api")` factories in `reveal-view.test.tsx` and `room-screen.test.tsx` (add `reviewRound`).
- Judgment calls: the Rejected section carries the schooled marker once (rejected entries are `schooled: true` and cost a drink); strike-through is asserted through a `del` element so the check does not depend on Tailwind in jsdom; selection is cleared after every success, `stale_state` and `invalid_request`, kept on other errors.
- Lint (`ticket-lint.py --graph --spec origin/main`): first run flagged the missing "Room password gates the room" invariant (schemas.ts path) and `review.ts` not at base; both fixed; second run printed nothing (pass). Risk is standard, so no spec-gate self-check list is required of this author. The `CONTEXT.md`/M1 design doc update for the RevealView row is a manager state-dir edit after merge.
- No scratch checkout was made; no runnable-command criteria that needed mutation checks.
