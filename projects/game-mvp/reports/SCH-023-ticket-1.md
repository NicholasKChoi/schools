# SCH-023 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-023-fun-phrase-per-schooled-group.md

Summary: "Give each schooled group on the reveal a fun phrase picked from a fixed list". Chore, web-app, Milestone none, Priority medium, Risk standard, about 60 LOC plus the hand-written list. Depends on SCH-022 (written against its end state, which in turn builds on SCH-021). The server picks the phrase once per schooled group in `computeReveal` (`src/lib/game/match.ts`), using a deterministic seeded hash of room id, round index and group. The reveal is stored once by `storeReveal` (`src/lib/game/service.ts`), so every phone and poll sees the same value. `RevealInput` gains the room id, and `storeReveal` passes it. The contract field is optional because reveals stored for open rooms lack it. `RevealView` shows the phrase once per section. Criteria cover determinism (no randomness or clock), each seed component, the no-answer run, the list's validity, the room id passed by `storeReveal`, the same phrase for all viewers and polls, rendering and the stored-reveal fallback, and unchanged matching, order and heading.

Judgment calls: the no-answer run counts as a schooled group (SCH-021) and gets a phrase, seeded with a fixed marker because its `group` is null. The list module's name and location are left to the implementer, but it sits next to `match.ts`.

Diagrams: none (single-component, no diagram required).
Open questions: none.
Overlap: touches the same `computeReveal` and section markup as SCH-022, hence the dependency. No code is thrown away.
Lint: `ticket-lint.py --graph --spec` printed no errors or warnings.
Checkouts: none created.
