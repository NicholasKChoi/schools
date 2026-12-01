# Backlog


- (milestone) Hosts can make, save, and reuse their own prompt packs (prompts plus accepted-answer lists, with aliases) from the create form, alongside the built-in password-gated packs from M4, instead of re-entering prompts every party. Needs a design: where custom packs live (Redis, per host?), how a host is identified without accounts (PROJECT.md: players anonymous, no accounts), whether custom packs share PACKS_PASSWORD or get their own, and the edit/delete flow. Builds on M4's PromptPack type, PROMPT_PACKS, and the unlockPacks seam (design/M4.md Extension points: per-pack passwords). Source: owner via session, 2026-11-28.
- (milestone) Guests join by scanning a QR code on the host's phone: the lobby's RoomLink (src/components/room/lobby-view.tsx) shows only a text link and Copy; Kahoot offers QR join. Open design question: the QR carries the link only, the host still reads out the password. Recommended: milestone. Priority: medium. Source: discovery milestone 2026-11-28, standard. Report: discovery/milestone-2026-11-28-1.md
- (milestone) The same group can play again without rebuilding the room: summary-view.tsx has no next step and joinRoom rejects an ended room with game_ended. Needs a design for carrying players across without accounts. Recommended: milestone. Priority: medium. Source: discovery milestone 2026-11-28, standard. Report: discovery/milestone-2026-11-28-1.md


- (docs) Document that player names take the player's fish color: `src/components/room/player-list.tsx:PlayerList`, `reveal-view.tsx:Names`, `round-view.tsx:ProgressList`, `summary-view.tsx:Row` via `fish-color.ts:fishColorVar`; a removed player gets the id-derived fallback color. Source: SCH-073 ticket report.
