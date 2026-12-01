# SCH-075 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-075-saved-pack-storage.md

Summary: "Add saved-pack schema, phone storage module, and useSavedPacks hook". Feature, web-app, M6, standard risk, about 175 business-logic lines, no dependencies. It covers M6.1, M6.3 and M6.4:
- limits, `PromptListSchema`, `SavedPackSchema`, `SavedPacksFileSchema` and `normalizePackName`;
- the `schools:packs` storage module (read, save, delete, subscribe), with the design's Behavior rules turned into criteria that fail at the base;
- `useSavedPacks`.

The ticket names `crypto.getRandomValues` hex ids, with a criterion that stubs `crypto.randomUUID` away. `CreateRoomRequestSchema` is proven unchanged by its existing tests keeping their assertions.

Diagrams: none. The ticket uses the single-component "no diagram required" sentence.

Risk note: I kept `standard` as in the plan. The save path's read-modify-write-notify order is a possible "order of operations" trigger. It is synchronous and spelled out in the design, and a criterion covers a re-read after another tab wrote. The schema swap keeps the same accepted inputs and issue paths.

Searches: no existing test pins the export set of `schemas.ts` or `limits.ts`. No doc names saved packs or `localStorage` packs, so no doc is made untrue. The form ticket documents the feature.

Invariants: named three entries (Prompts stay hidden until played; One server-side matching function; Room password gates the room). Lint accepted the field.

Lint: `ticket-lint.py --graph --spec` exits with no output (no errors or warnings).

Open questions: none. Overlap with other tickets: none. Scratch checkout: none made.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-075-saved-pack-storage.md
risk: standard
questions: 0
