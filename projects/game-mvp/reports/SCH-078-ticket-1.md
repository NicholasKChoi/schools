# SCH-078 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-078-saved-packs-form.md

Summary: "Wire saved packs into the create form, document them, and add the saved-packs acceptance spec" (Feature, M6, web-app, standard risk, ~80 business-logic lines, Depends on SCH-076, SCH-077). Scope: `create-room-form.tsx` (`loadPack` becomes `loadPrompts(prompts, source)`, prefill and load-counter state, `validateCards` through `PromptListSchema` with the error-apply block extracted from `handleSubmit` and shared, render order, props for `SavedPackList` and `SavePackControl`, `onEmptied` focusing `SAVE_PACK_BUTTON_ID`), a README saved-packs section, new form tests, and `e2e/saved-packs.spec.ts`. Criteria cover M6.1 (card errors match Create room, password and timer untouched), M6.2 (load like a ready-made pack, confirm, order), M6.3 (replace, delete, focus, no reload), and M6.4 (reload keeps packs, fresh context has none, room from a pack hides prompts, unchanged request).

Diagram: one Mermaid flowchart (client-side component flow). No state machine or control loop changes.

Open questions: none.

Overlap: none with open tickets. SCH-078 is the only M6 ticket that edits `create-room-form.tsx`, as planned. SCH-076 and SCH-077 each depend on SCH-075 only, so SCH-078 reaches SCH-075 through them.

Lint: `ticket-lint.py --graph --spec` gave no errors. One `review-only` warning stands, on the README criterion. That criterion is on doc text, which the rules allow to stay review-checked. SCH-078 has no TASK-GRAPH row yet, and the manager adds it.

Notes:
- On merge adds a CONTEXT.md Design docs row for M6 (the table has no M4 or M5 rows either). Drop it if you do not want it.
- Existing tests: searched the form tests and e2e specs for what the change alters. Only picker-driven tests go through `loadPack`, and they pass through `loadPrompts(…, null)` unchanged. No test counts the form's buttons or regions. `create-room-form.test.tsx` needs an `afterEach` that clears `localStorage`, and Scope says so.
- Dependency end states are taken from the SCH-076 and SCH-077 Scope sections. Scope says a mismatch is a re-spec.
- No scratch checkout was made, and no command-style criteria exist beyond the lint run.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-078-saved-packs-form.md
risk: standard
questions: 0
