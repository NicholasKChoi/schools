# SCH-068: Document that the phone screen stays awake while a round is being answered

- **Type**: Docs
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: One server-side matching function; Room password gates the room; Prompts stay hidden until played (all `src/**`; the ticket edits only `README.md` and changes no code)
- **Unverified assumptions**: none
- **LOC estimate**: ~15 (one README section; no code)
- **Depends on**: SCH-067, SCH-060, SCH-059, SCH-061, SCH-064, SCH-062
- **On merge**: none
- **Source**: BACKLOG.md item "Document that the phone screen stays awake while a round is being answered"; SCH-067 ticket

## Context

SCH-067 adds a client hook that keeps a phone's screen on while a round is being answered, so the countdown is not missed to an auto-lock. No doc describes it, and a later change to the room hooks could drop the behavior or widen it to other phases without anyone noticing. SCH-060 also adds a section to `README.md` (a `## Tone` section), so this ticket waits for it to avoid two edits to one file.

## Scope

1. `README.md`: add one section under Development, next to the existing "Phone screen fit" section (it is the sibling phone-behavior section), titled for the screen staying awake. It states these claims, each checked against the code at SCH-067's end state:
   - `useWakeLock` (a new file SCH-067 adds, `src/lib/client/use-wake-lock.ts`) requests a screen wake lock while its `active` argument is true; `useRoomState` in `src/lib/client/use-room-state.ts` calls it with whether the room's current phase is `answering`. So the lock is held for players and the host alike, and only while a round is being answered: not in the lobby, after the reveal, or on the ended screen.
   - A browser drops the lock when the tab is hidden and a dropped lock cannot be reused, so the hook requests a new lock when the tab becomes visible again while the phase is still `answering`.
   - The lock is released when the phase leaves `answering` or the room screen unmounts.
   - On a browser without the Screen Wake Lock API, or when the request or release is refused, nothing happens and nothing is shown to the player.
   - Say where the behavior is tested (a new test file from SCH-067, `src/lib/client/use-wake-lock.test.tsx`, and the phase-following case in `src/lib/client/use-room-state.test.tsx`); jsdom has no wake lock, so those tests use a fake.
2. Docs searched (`README.md`, `docs/`, comments in `use-room-state.ts`): no existing statement becomes untrue. "Phone screen fit" is about layout and stays accurate. Mention no browser versions or support percentages, which change.

**Out of scope:** any code or test change; a user-facing setting or message; a Tone-guide edit (SCH-060's section).

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `README.md` has a section that names `useWakeLock` (`src/lib/client/use-wake-lock.ts`) and its call from `useRoomState`, and states that the screen is kept on only while the room phase is `answering`, for players and the host. Review reads it against the SCH-067 code.
- [ ] The section states that the lock is requested again when the tab becomes visible, and that it is released when the phase leaves `answering` or the room screen unmounts.
- [ ] The section states that on a browser without Screen Wake Lock, or when a request is refused, nothing happens and no message is shown.
- [ ] Every file and symbol the section names exists at SCH-067's end state, and the section sits beside "Phone screen fit" without editing that section's text or SCH-060's Tone section.
- [ ] No code, test, or config file changes; `npm test`, `npm run lint`, and `npm run typecheck` pass unchanged.
- [ ] No INVARIANTS.md regressions

## Open questions

none
