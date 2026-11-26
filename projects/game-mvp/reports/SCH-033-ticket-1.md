# SCH-033 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-033-how-to-play-explainer.md

Summary: Chore, web-app, milestone none, priority low, risk low, about 50 lines, Depends on none. One new static component (collapsed `<details>` "How to play") with the four rules, rendered on the home page (`src/app/page.tsx`) and once in `RoomScreen`/`RoomGate` (`src/components/room/room-screen.tsx`) so it covers the join gate and every phase. This leaves the phase views that SCH-022, SCH-028, SCH-030 and SCH-032 edit alone. It is a conflict-only overlap, so no dependency. Criteria: four rules shown on home, present on room join and every phase, collapsed by default with no links/images, pre-existing tests keep assertions.

Test-impact search: `src/app/page.test.tsx` asserts no links or images on home; `room-screen.test.tsx` queries by role and name. Scope states a rule for both.
Adjacent invariants listed: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played (by `src/**` paths).
Diagrams: none (one-line statement). Open questions: none. Lint (ticket-lint --spec): no output, no errors or warnings. Scratch checkout: none made.
Self-check (low ticket), items 1-15 and 17: no item needed a change (searches for tests, docs, and rule statements done as above).
Size: well under 400 lines, no design needed; file kept.
