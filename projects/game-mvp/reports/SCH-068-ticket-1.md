# SCH-068 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-068-document-screen-awake.md

Summary: Docs ticket (web-app, ~15 lines, risk low) adding one README.md section next to "Phone screen fit". It documents the SCH-067 behavior. `useWakeLock` is called from `useRoomState` and holds the lock only while the phase is `answering`, for players and the host. It re-requests the lock when the tab becomes visible, releases it on leaving `answering` or unmount, and does nothing without Screen Wake Lock. Claims were checked against the SCH-067 branch tip in its task checkout. Depends on SCH-067 (code not on main) and SCH-060 (it also adds a README section, a `## Tone` section, so the two must not edit README.md in parallel).

Diagrams: none (no diagram required).

Open questions: 0.

Lint: no errors. Warnings that stand:
- `path` warnings for `use-wake-lock.ts` and its test: they are new files from SCH-067, and the ticket says so.
- `sibling-overlap` with SCH-059, 061, 062, 063, 064 on `README.md` and `docs/`: those tickets only mention README in "docs searched" prose, and the SCH-061, SCH-062, SCH-063 and SCH-064 text says it stays unchanged. Only SCH-060 edits it, so only SCH-060 is a dependency.
- `review-only`: expected for a Docs ticket's criteria.

Self-check items: not run (risk low; the spec check was done through the lint plus searches of README, `docs/`, and sibling tickets). Item numbers not individually listed.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-068-document-screen-awake.md
risk: low
questions: 0
