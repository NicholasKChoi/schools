# SCH-060 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-060-voice-pass.md

Summary: "Voice pass for loading, errors, join, create, and confirm labels, plus the README tone guide". Component web-app, Feature, M5, risk standard, about 65 business-logic lines. Depends on SCH-057 (BubbleLoader, LoadingStatus, e2e helpers) and SCH-058 (service.ts). It covers:
- Both loading lines use LoadingStatus "Finding the tank…".
- The reconnect, not-found, and removed-notice lines.
- The join button ("Dive in"/"Diving in…", accessible name "Join" in both states) and the two server messages (`wrong_password`, `name_taken`).
- The create button ("Filling the tank…" with BubbleLoader), the per-card draft status, and the index-cycled placeholders.
- `ConfirmAction` gains `confirmLabel` and `cancelLabel`. End game uses "Yes, end it"/"Never mind". Remove uses "Remove them"/"Never mind" and keeps the name `Confirm remove <name>`.
- The host line "A school of one is just a fish."
- How to play and the layout description lose the drinking mention. The PR flags the wording for the owner.
- README `## Tone`.
- New `e2e/look-copy.spec.ts` and `src/app/layout.test.ts`.

Design questions rows 1 to 4 are applied as the plan's readings, so there are no open questions. Row 3's two replacement lines are given as "proposed wording" in Scope. The criteria test the property (no "drink", still says schooled), because no owner answer fixes that text.

Diagrams: none (single component, no control loop).

Open questions: none.

Overlap and ordering:
- SCH-059 owns `page.tsx`, `page.test.tsx`, and `look-home.spec.ts`; this ticket edits none of them. SCH-059 is not written yet, so I could not check its Scope for overlap.
- `src/app/page.test.tsx` imports `metadata` from layout. Its starter-wording check still holds after the description change. The description test goes in a new `src/app/layout.test.ts`. SCH-064 (fonts) must stub `next/font` for that file too. Its vitest alias already covers every importer of `layout.tsx`.
- SCH-062, SCH-063, and SCH-064 edit `lobby-view.tsx`, `room-screen.tsx`, and `layout.tsx` after this ticket.

Self-check notes:
- The ticket-lint run (`--spec`) produced no errors. It gave one warning, "review-only", on the README `## Tone` criterion. That is intended: it is a doc with no runnable form.
- I read the code only at `origin/main`. No scratch checkout was made, and no criterion names a command to run.
- Nothing started a process.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-060-voice-pass.md
risk: standard
questions: 0
