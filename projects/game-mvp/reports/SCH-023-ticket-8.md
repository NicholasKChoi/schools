# SCH-023 re-spec 4 report

File: tickets/SCH-023-fun-phrase-per-schooled-group.md

- Milestone set to M2 (criterion M2.1); Source adds the design/M2.md contract.
- Scope fixes exports: `phraseSeed(roomId, roundIndex, group | "none" | "rejected")`, `pickPhrase(seed, list)`, `SCHOOLED_PHRASES` (answered groups and the no-answer run, one list as design allows), `REJECTED_PHRASES` (defined here, no reader in this ticket).
- Seed criterion now covers the `"none"` and `"rejected"` markers (respec 3, respec 4 tags).
- List criterion covers both lists: more than one entry, non-blank, unique, none containing `K2`, `Lhotse`, `a:0`.
- Determinism criterion gained a `pickPhrase` list-argument case.
- Re-spec 4 section appended. No branch exists, no work to keep.
- Lint: one error remains, `Milestone 'M2' disagrees with the graph row ('none')`. Expected: the graph is not touched per instructions; the manager must set the SCH-023 row milestone to M2.
- Diagrams: none required. Open questions: none. Overlap: none.
