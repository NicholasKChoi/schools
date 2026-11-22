# SCH-016 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-016-room-screen.md

Summary: "Add the room screen: route page, join form, lobby, player list, ended screen". Feature, web-app, M1, Risk standard (matches outline K; no invariant behavior changed, no strong-model trigger), LOC ~250 UI. Depends on SCH-012,SCH-014 (SCH-008 and SCH-004 arrive transitively). Adds `src/app/r/[roomId]/page.tsx` (params awaited inside Suspense, no I/O), `RoomScreen`, `JoinForm`, `LobbyView` (host link plus Copy), `PlayerList`, the reconnecting banner, the not-found screen, and the ended screen (Game over heading, RevealView, link home). Criteria cover: bad id with no request, no session -> JoinForm with no polling, session read only after mount (renderToString test), unauthorized -> clearSession once + JoinForm, room_not_found -> clearSession + not-found, join -> saveSession then poll, transient error banner, phase table, JoinForm validation/focus/errors, LobbyView re-render with an added player, room link and Copy with the clipboard absent or rejecting, PlayerList order, and import hygiene.

Diagram: Mermaid state diagram of RoomScreen (new state machine).
Open questions: none.
Overlap: none. SCH-011 pushes to `/r/<roomId>` and is unaffected. SCH-014 builds HostControls and the phase views, and this ticket only mounts them (no throwaway code).

Notes:
- Nothing is integrated at the base, so every import is described as its end state from SCH-004, SCH-008, SCH-012, and SCH-014, read from their ticket files.
- Next docs read: dynamic-routes.md, page.md, and the cache-components migration guide ("Await params inside Suspense"). The ticket lets the implementer choose between a Suspense-wrapped await and `useParams`.
- Lint (`ticket-lint.py --graph --spec`) passes with no output after I marked the not-yet-existing paths as new in their tickets.
- No scratch checkout was made and no mutation criteria were run; all criteria are test-behavior criteria, with no search or command criteria.
- The sibling prop shapes (SCH-014) are implementer-chosen, so the ticket tells the implementer to read SCH-014's end state when wiring.
