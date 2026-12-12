# Backlog


- (milestone) Guests join by scanning a QR code on the host's phone: the lobby's RoomLink (src/components/room/lobby-view.tsx) shows only a text link and Copy; Kahoot offers QR join. Open design question: the QR carries the link only, the host still reads out the password. Recommended: milestone. Priority: medium. Source: discovery milestone 2026-11-28, standard. Report: discovery/milestone-2026-11-28-1.md
- (milestone) The same group can play again without rebuilding the room: summary-view.tsx has no next step and joinRoom rejects an ended room with game_ended. Needs a design for carrying players across without accounts. Recommended: milestone. Priority: medium. Source: discovery milestone 2026-11-28, standard. Report: discovery/milestone-2026-11-28-1.md
- (milestone) The host can move hosting to another device (e.g. create on a computer, run the game from a phone) by scanning a QR code: today host identity is only the host token in the creating browser's localStorage (src/lib/client/session.ts, saved in src/components/create-room-form.tsx), and no flow hands it to a second device. Shape: the host's lobby shows a "Host from another device" QR/link carrying the token (e.g. in the URL fragment so it never reaches the server logs); opening it saves a host session and both devices can host. Open design questions: anyone who sees the code becomes host, so keep the code behind a tap and off the shared lobby screen, and decide whether to rotate the token or let the first device keep hosting; saved packs stay on the creating device. Shares QR rendering with the QR-join milestone above. Priority: medium. Source: owner request 2026-12-11.


- (chore) The doc comment on typedAnswer (src/lib/game/normalize.ts:40) says it skips plural and trailing-e stripping but it skips all of singularize, including the ie-to-y rewrite [follow-up SCH-081]

- The host gets no notice when a player joins after the game has started: the name just appears in the player list on the host phone. Seen locally 2026-12-12 in a Playwright run. (owner via session, 2026-12-12)
