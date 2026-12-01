# SCH-076 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-076-saved-pack-list.md

Summary: "Add the 'Your packs' list with Load and Delete". Feature, web-app, M6 (M6.2, M6.3), standard risk, ~90 LOC (one new file, `src/components/saved-pack-list.tsx`, plus its test). Depends on SCH-075 (`useSavedPacks`, `deleteSavedPack`, `SavedPack`, described as end state). Criteria cover: render nothing at zero packs, newest-first rows with name and singular/plural count, accessible names distinct from ready-made packs, Load with and without confirm, Delete confirm and cancel, focus after delete (next, previous, `onEmptied`), disabled, live update, no server-only import. `create-room-form.tsx`, `prompt-pack-picker.tsx` and `ConfirmAction` are untouched; `secondaryButtonClass` is imported from the picker.

Diagrams: none (single component).
Open questions: none.
Overlap: none. SCH-075 is a dependency; no sibling ticket touches `saved-pack-list.tsx`.
Lint: `ticket-lint.py --graph --spec origin/main` printed no errors or warnings.
Docs search: no README or docs mention saved packs; the form ticket documents the feature.
Scratch checkout: none made. Self-check items 1-15, 17 not run (standard risk, spec-gate runs).

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-076-saved-pack-list.md
risk: standard
questions: 0
