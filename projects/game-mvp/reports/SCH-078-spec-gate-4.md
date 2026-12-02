# SCH-078 spec-gate report 4

Ticket: tickets/SCH-078-saved-packs-form.md (M6, standard, depends on SCH-076 and SCH-077, neither integrated). Read at origin/main, the SCH-076 and SCH-077 ticket end states, and design/M6.md.

ticket-lint: no errors. One warning, criterion 67 (README prose). That is text no test can run, so it may stay reviewer-confirmed.

## Checked and fine

- Re-spec 1 gaps from report 2 are closed. The form passes no `onSaved`, so no dead prefill wiring remains. Criterion 66 states behavior instead of quoting `loadPack`. The shared error-apply function has submit and save modes. The `packButtons` overlap is called out.
- Grounded scope: `loadPack`, `packCards`, `handleSubmit`, `collectErrors`, `describeIssue` and `fieldOrder` exist at base as described. `PromptListSchema` does not exist at base. It is added by SCH-075 and listed in design/M6.md Contracts.
- Contracts: `SavedPackList` props match SCH-076. `SavePackControl` props and `SAVE_PACK_BUTTON_ID` match SCH-077. The "Saved <name>." status and the reopen-keeps-typed-name behavior match SCH-077. The question text "Replace your prompts with <name>?" matches SCH-076. Names match design/M6.md.
- Existing tests: `packButtons` in `create-room-form.test.tsx` (about line 1089) also matches "Load <name> saved pack". The ticket already tells new tests not to use it unchanged.
- Invariants, risk (standard is right: no critical path), diagrams, On merge, open questions, and Unverified assumptions are fine.

## Spec gaps

- Acceptance criterion 65 - it says Create room after a saved-pack load "sends the pack's password, timer and prompts", but a saved pack holds prompts and accepted answers only (the Scope README line and design say so). The implementer would guess where the password and timer come from. Fix: reword the criterion so the request carries the form's current password and timer (kept across the load) and the loaded pack's prompts, in the same `createRoom` request shape as a hand-typed room. [mechanical]

## Verdict

verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=1
