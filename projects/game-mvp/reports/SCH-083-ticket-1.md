# SCH-083 ticket report

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-083-document-removed-player-name-reuse.md

Summary: "Document that a removed player's name can be reused", Type Docs, Milestone none, Risk low, component web-app, no code change. It edits `README.md` only (there is no `docs/` directory; the milestone designs state no removed-name rule and nothing SCH-082 makes untrue). It adds a short joining/removal section, suggested next to "Player name colors". It makes four claims, each tied to SCH-082 tip code (`joinRoom`, `removedIds`, `RoomStore.addPlayer`, memory store, Redis `ADD_PLAYER`, `normalizeName` in `schemas.ts`, `MAX_PLAYERS`):
- A removed player's name is free for a new join, matched ignoring case and spacing.
- The new join is a new player, and the removed player's old token still gets `player_removed`.
- The taken-over name is then held by the new player, so a further join gets `name_taken`.
- Removed records stay stored and still count toward `MAX_PLAYERS` and the fish color slots.

Depends on SCH-082 (needs_review, branch tip read in its task checkout). LOC estimate is 0 business logic.

Diagrams: none (single-component, no diagram required).
Open questions: none.
Overlap: SCH-082 is the only sibling. Its Scope says no doc states the rule and edits no README, so the two tickets share no file and `Depends on` only orders them.
Lint: `ticket-lint.py --graph --spec` reports no errors. Two `review-only` warnings stand: the doc-text criteria are checked by review, as allowed for docs.
Fixed during lint: the `Invariants` field now names the three entries guarding `src/lib/game/` paths, and `normalizeName` is cited at `schemas.ts`, not `types.ts`.
No scratch checkout was made.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-083-document-removed-player-name-reuse.md
risk: low
questions: 0
