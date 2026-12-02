Re-spec 2 of SCH-078 (tickets/SCH-078-saved-packs-form.md). Mechanical fix only.

- Criterion 65 now reads (respec 2): Create room after a saved-pack load sends the form's current room password and timer (kept across the load) and the loaded pack's prompts, in the same `createRoom` request shape as a hand-typed room; `readSavedPacks()` afterwards returns the pack unchanged.
- No Scope line stated the same claim. The README Scope line already says a save holds prompts and answers only.
- Appended `## Re-spec 2 - 2026-12-01`.
- ticket-lint: 0 errors. One warning, review-only on criterion 67 (the README criterion), which stands because it is doc text that no test can run.

verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-078-saved-packs-form.md
risk: standard
questions: 0
