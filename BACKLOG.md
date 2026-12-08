# Backlog


- (milestone) Guests join by scanning a QR code on the host's phone: the lobby's RoomLink (src/components/room/lobby-view.tsx) shows only a text link and Copy; Kahoot offers QR join. Open design question: the QR carries the link only, the host still reads out the password. Recommended: milestone. Priority: medium. Source: discovery milestone 2026-11-28, standard. Report: discovery/milestone-2026-11-28-1.md
- (milestone) The same group can play again without rebuilding the room: summary-view.tsx has no next step and joinRoom rejects an ended room with game_ended. Needs a design for carrying players across without accounts. Recommended: milestone. Priority: medium. Source: discovery milestone 2026-11-28, standard. Report: discovery/milestone-2026-11-28-1.md


- (milestone) The host can close a round early and reveal what is in: while answering, host-controls.tsx (endFrom/advanceFrom) offers only Skip prompt (discards the round) and End game; advancedDoc in src/lib/game/service.ts advances only from lobby or revealed. One slow phone holds the room up to 2 min. AhaSlides has "End now". Open rule: late answerers count as no answer (schooled, 2026-11-24) unless softened. Recommended: milestone. Priority: medium. Source: discovery milestone 2026-12-07, standard. Report: discovery/milestone-2026-12-07-1.md
