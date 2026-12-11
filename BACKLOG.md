# Backlog


- (milestone) Guests join by scanning a QR code on the host's phone: the lobby's RoomLink (src/components/room/lobby-view.tsx) shows only a text link and Copy; Kahoot offers QR join. Open design question: the QR carries the link only, the host still reads out the password. Recommended: milestone. Priority: medium. Source: discovery milestone 2026-11-28, standard. Report: discovery/milestone-2026-11-28-1.md
- (milestone) The same group can play again without rebuilding the room: summary-view.tsx has no next step and joinRoom rejects an ended room with game_ended. Needs a design for carrying players across without accounts. Recommended: milestone. Priority: medium. Source: discovery milestone 2026-11-28, standard. Report: discovery/milestone-2026-11-28-1.md


- (docs) The M3 design doc Fuzzy section (keys only, maxEdits by min(a.length, b.length)) is untrue after SCH-079: edit allowance now comes from the shorter typed length via typedAnswer in src/lib/game/normalize.ts. Source: [follow-up SCH-079]. Report: projects/game-mvp/reports/SCH-079-implementer-7.md
