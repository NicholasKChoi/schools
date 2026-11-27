# SCH-038 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-038-shared-room-view-fixture-in-component-tests.md

Summary: Chore, web-app, Milestone none, Priority low, Risk low, ~60 LOC (test-only), no dependencies. The three tests (`round-view.test.tsx`, `reveal-view.test.tsx`, `host-controls.test.tsx`) keep thin local `makeView` wrappers (so call sites stay) built on `makeRoomView`, take `ROOM_ID` from `room-view-fixture.ts`, and `host-controls` swaps its `players()` for `makePlayers`. Where a test relies on a value the fixture defaults differently, the wrapper passes the old value explicitly. Assertions and test names unchanged. Docs/comments searched: none name the local builders. Other `ROOM_ID` copies (api.test.ts, lib/game tests) are a different layer and excluded.

Diagrams: none (single-component, no control loop).
Open questions: none. Overlap with existing tickets: none.
Lint: ticket-lint with --graph/--spec clean (rc=0) after listing three path-adjacent invariants.

Low-risk self-check (items 1-15, 17): not run item by item as a formal list; the ticket-lint mechanical checks passed. Searches done: tests importing the fixture (six siblings, none affected since fixture defaults are not changed), docs/README/AGENTS/CONTEXT for builder names (none). Item-level ok/n-a marks were not individually recorded.

Note: REPO.md exemplar `round-view.test.tsx` is one of the files edited; the exemplar's `startSubmit` helper and `it.each` table are untouched.
