# SCH-078 ticket report 3 (re-spec 1)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-078-saved-packs-form.md

## Summary

"Wire saved packs into the create form, document them, and add the saved-packs acceptance spec". Component web-app, M6, Feature, risk standard, ~80 business-logic lines. Depends on SCH-076 and SCH-077 (unchanged). I folded in both gaps from spec-gate report 2 and its two notes:

- Gap 1 (post-save prefill): SCH-077 does not say what the name field shows when it is reopened after a successful save. The form's post-save prefill cannot be done wholly in SCH-078 either: bumping the key on save would remount the control and drop its "Saved <name>." status line. So I took the option that needs no SCH-077 change. The form passes no `onSaved` and keeps no post-save prefill state. Only a load sets the prefill or bumps the remount counter. Criterion 62 now covers the load prefill and its clearing by a ready-made load, plus a no-remount-on-save case: the status line is still shown after a save.
- Gap 2 [mechanical]: criterion 66 is rewritten as behavior. Picking a ready-made pack still gives collapsed, drafted cards with that pack's prompts, and the picker and `packCards` tests pass with unchanged assertions. A search of the ticket found no other criterion that quotes `loadPack`. Scope mentions of `loadPack` are pointers to today's code.
- Note (packButtons): Scope now says the base helper `packButtons` (`/^Load .* pack$/`) also matches "Load <name> saved pack". A new test that renders saved and ready-made packs together uses exact names or a narrower pattern that excludes saved-pack names. Existing users of `packButtons` keep it.
- Note (two modes): Scope now pins how the extracted error-apply function behaves in each mode.
  - Submit mode replaces every field error, as today.
  - Save mode replaces only the `prompt-*` errors and keeps the password and timer entries.
  - In both modes the form error is replaced, and focus (or opening a collapsed card) considers only the errors this call produced.
  - Criteria 60 and 61 are tagged `(respec 1)`. They add a test case where a failed save with a password error already shown focuses the card, and one where a later submit still replaces the whole error set.

Diagram: the existing client-only flowchart, with the `onSaved` edge removed.

## For the manager

- Design deviation: design/M6.md (Save as pack, "prefill after load" row) says "a successful save makes the saved name the next prefill". This ticket no longer implements that in the form. Whether it holds now depends on SCH-077's in-mount behavior on a reopen after success, which SCH-077 does not pin. If the designer wants that row guaranteed, SCH-077 or the design needs a follow-up (for example, "a reopen after a success shows the saved name"). I edited neither, per the launch.
- ticket-lint: no errors. One warning stands: criterion 67 (README section) is review-only, because it covers doc text that no test can run.
- Self-check of spec-gate items skipped: the ticket is `standard`, so spec-gate runs it.
- Overlap: none beyond the dependencies already recorded.

Open questions: none.

## Verdict

verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-078-saved-packs-form.md
risk: standard
questions: 0
