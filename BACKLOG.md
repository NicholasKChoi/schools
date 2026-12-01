# Backlog


- (milestone) Guests join by scanning a QR code on the host's phone: the lobby's RoomLink (src/components/room/lobby-view.tsx) shows only a text link and Copy; Kahoot offers QR join. Open design question: the QR carries the link only, the host still reads out the password. Recommended: milestone. Priority: medium. Source: discovery milestone 2026-11-28, standard. Report: discovery/milestone-2026-11-28-1.md
- (milestone) The same group can play again without rebuilding the room: summary-view.tsx has no next step and joinRoom rejects an ended room with game_ended. Needs a design for carrying players across without accounts. Recommended: milestone. Priority: medium. Source: discovery milestone 2026-11-28, standard. Report: discovery/milestone-2026-11-28-1.md


- (standalone chore) Priority: low. State-dir .gitignore misses agent scratch: append `scratch/`, `scratch-*/` and `projects/*/scratch/` to $FACTORY_DIR/.gitignore (it holds only `worktrees/`), then untrack the 15 committed scratch files with `git rm -r --cached projects/game-mvp/scratch scratch-implementer-5`. Evidence: projects/game-mvp/scratch/implementer-SCH-062/ (11 files) and scratch-implementer-5/ committed in eb3ce74 and d366a33 (2026-11-29); engine side is code-factory#291. Source: retro 2026-12-01, high. Report: projects/game-mvp/retros/20261201.md
