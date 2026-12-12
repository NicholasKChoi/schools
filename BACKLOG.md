# Backlog


- (milestone) Guests join by scanning a QR code on the host's phone: the lobby's RoomLink (src/components/room/lobby-view.tsx) shows only a text link and Copy; Kahoot offers QR join. Open design question: the QR carries the link only, the host still reads out the password. Recommended: milestone. Priority: medium. Source: discovery milestone 2026-11-28, standard. Report: discovery/milestone-2026-11-28-1.md
- (milestone) The same group can play again without rebuilding the room: summary-view.tsx has no next step and joinRoom rejects an ended room with game_ended. Needs a design for carrying players across without accounts. Recommended: milestone. Priority: medium. Source: discovery milestone 2026-11-28, standard. Report: discovery/milestone-2026-11-28-1.md


- (chore) The doc comment on typedAnswer (src/lib/game/normalize.ts:40) says it skips plural and trailing-e stripping but it skips all of singularize, including the ie-to-y rewrite [follow-up SCH-081]

- (docs) Document that a removed player's name can be reused: after the host removes a player, that name is free for a new join; removed records stay stored and still count toward the player cap and fish colors (src/lib/game/service.ts joinRoom/removePlayer, src/lib/store/types.ts RoomStore.addPlayer) [follow-up SCH-082]
