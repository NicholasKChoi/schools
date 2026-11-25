# SCH-022 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-022-reveal-group-sections-with-answer-heading.md

Summary: "Show each schooled group on the reveal as one section headed by its shared answer". Chore, web-app, Milestone none, Priority medium, Risk standard, about 60 LOC. Depends on SCH-021. The server computes a heading for each answered schooled group in `computeReveal`: the matched accepted answer's text when the group key is a listed answer, otherwise the first member's display text. The client has no accepted answers and may not compute sameness, so it cannot derive this itself. `RevealView` renders one section per schooled group: an emphasized heading, then names only, with the schooled marker once per section. The no-answer run gets the fixed heading "No answer". Unschooled answered entries render as today. Stored reveals without the new field fall back to the first player's answer.

Dependency: SCH-021 changes the same code (`computeReveal` marks no-answer entries schooled; `groupRuns` makes no-answer runs). The ticket is written against SCH-021's end state, so it waits until SCH-021 is `integrated`.

Diagrams: none (single component, outside the core control loop).

Open questions: none. Design note for the manager, not a blocker: a schooled group's heading puts the matched accepted answer's text in the reveal payload for all players. The invariant "Prompts stay hidden until played" says accepted answers reach only the host. The ticket limits the leak to the matched answer of a schooled group, with no keys and no other list entries, and a criterion tests that. The M1 design doc (RevealEntry contract, computeReveal Behavior, RevealView row, accepted-answers-host-only statement) needs the manager's update after merge, as with SCH-021.

Lint: `ticket-lint.py --graph ... --spec` exits 0 after I added "Room password gates the room" to Invariants. I ran no criterion commands or mutation checks (all criteria are tests to be written). No scratch checkout was made.

Overlap: SCH-021 as above. The separate BACKLOG item for random group phrases will also touch the section markup; it should be ordered after this ticket.
