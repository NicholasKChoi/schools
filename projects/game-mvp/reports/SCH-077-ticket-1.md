# SCH-077 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-077-save-pack-control.md

Summary: "Add the Save as pack control" (Feature, M6, web-app, standard risk, ~130 LOC, depends on SCH-075). One new client component, `src/components/save-pack-control.tsx`, exporting `SavePackControl`, `SavePackControlProps` and `SAVE_PACK_BUTTON_ID`, plus its test file. It covers the name field with prefill, focus and Enter/Escape/Cancel handling; the name checks; card validation through a `validateCards` prop; the replace confirm through `ConfirmAction` (Enter clicks its trigger via a wrapper ref, `ConfirmAction` unchanged); the success status line; the `too_many_packs` and `storage_failed` errors; and the disabled state. It does not edit `create-room-form.tsx`. Criteria are M6.1 and M6.3.

Diagrams: none (single component, no core loop).

Open questions: none.

Overlap: none. SCH-076 touches no shared file. SCH-078 (the form) consumes the props and `SAVE_PACK_BUTTON_ID`. The README and docs are left to SCH-078; no doc names saved packs today.

Notes:
- The "Replace <name>?" question uses the stored pack's name, as plans/M6.md outline C says.
- Wording of the `too_many_packs` and `storage_failed` errors is left to the implementer (the design does not fix it).
- The pack-load remount (`key={loadCount}`) is SCH-078's job.
- Lint ran clean against `origin/main` with `--graph` and `--spec`, with no warnings.
- No scratch checkout was made.
- Self-check items 1 to 15 and 17 were not run, since this is a standard ticket and spec-gate runs them.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-077-save-pack-control.md
risk: standard
questions: 0
