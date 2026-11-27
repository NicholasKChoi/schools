# Backlog

- (milestone) Hosts can start a game from a ready-made, editable prompt pack (hand-curated prompts with accepted-answer lists, no AI), instead of authoring every prompt (M1.1). Evidence: Jackbox and Kahoot ship content. Recommended: milestone. Source: discovery milestone 2026-11-21, standard. Report: discovery/milestone-2026-11-21-1.md


- (standalone bug) Priority: low [follow-up SCH-026] src/lib/game/service.ts:removePlayer: when finalizeRound loses all three compare-and-swap attempts, the removal still lands on a round that is already due, and the next reveal omits the removed player's no-answer entry (rare race). Evidence: reports/SCH-026-review-8.md row 4, reports/SCH-026-spec-gate-2.md item 16. Triage: Q36 answer A.

- (standalone chore) Priority: low. round-view.test.tsx, reveal-view.test.tsx and host-controls.test.tsx define their own ROOM_ID and makeView; build their views from src/components/room/room-view-fixture.ts (makeRoomView) instead, assertions unchanged. Evidence: 5 reworks for copied test setup (projects/game-mvp/retros/20261126.md pattern D). Source: retro 2026-11-26, standard.

- (standalone chore) Priority: medium. Add @playwright/test as a devDependency (with its browser install documented for CI) so review's UI inspection can run, and set up a minimal acceptance harness: one spec that creates a room and loads /r/<id> at 375x667; then set REPO.md commands.acceptance, commands.acceptanceSetup and acceptanceHarness under On merge. Evidence: SCH-035 shipped a column overlap review predicted but could not observe; no UI review in M1 or M2 ran its inspection (projects/game-mvp/retros/20261126.md pattern E). Source: retro 2026-11-26, standard.
