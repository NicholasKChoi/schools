# SCH-078 spec-gate report 2

Ticket: tickets/SCH-078-saved-packs-form.md (M6, standard, depends on SCH-076 and SCH-077, neither integrated). Read at origin/main plus the SCH-076 and SCH-077 ticket end states and design/M6.md.

ticket-lint: no errors. One warning, criterion 67 (README, review-only). That is text no test can run, so it may stay reviewer-confirmed.

## Checked and fine

- Grounded scope: `create-room-form.tsx` `loadPack`, `packCards`, `handleSubmit`, `collectErrors`, `describeIssue` and `fieldOrder` exist at base as described. `secondaryButtonClass` and `PromptPackPicker` exist. `e2e/helpers.ts` exports `expectFitsBothThemes` and `expectNoHorizontalOverflow`.
- Contracts: the props of `SavedPackList` and `SavePackControl` match the SCH-076 and SCH-077 tickets and design/M6.md. `loadPrompts` and the `key={loadCount}` remount match the design.
- Existing-test search: no test counts the form's buttons or regions, and no e2e spec depends on form order or on a Tab sequence. Only the test helper noted below touches the new names.
- Docs: README `### Prompt packs` stays true. No other doc mentions `loadPack`, apart from design/M6.md, which already names the change.
- Invariants, risk (standard is right: no critical path, no trust-boundary input), diagrams, On merge (a single item) and open questions are fine. The input is `localStorage` only, and the card validation reuses the existing zod schema.

## Notes

- `src/components/create-room-form.test.tsx` line 1089 defines `packButtons = queryAllByRole("button", { name: /^Load .* pack$/ })`. That regex also matches the new "Load <name> saved pack" buttons. Existing tests never seed saved packs, so they are unaffected. The new test that loads a saved pack and a ready-made pack over the same cards must not use that helper unchanged. Use an exact name or a narrower pattern.
- Criterion 60 and Scope should say plainly that on success only the `prompt-*` field errors are cleared, which Scope already implies. The extracted shared function therefore has two modes: replace all errors (submit) and merge card errors only (save). Focus must consider only the card errors from the save, not an old password error. Implementable as written.

## Spec gaps

- Acceptance criterion 62 and Scope "State for the prefill" - the `onSaved` prefill wiring may be untestable. SCH-077 says the control prefills with `initialName` on each open, and keeps the typed name after Escape or Cancel while it stays mounted. It does not say what a reopen after a successful save shows: the typed name or the current `initialName`. If the typed name is kept, "after a successful save the next open of the field shows the saved name" holds without `onSaved`, so no test can fail on the form's wiring and the prefill state is dead. If a success resets the field to `initialName`, the wiring matters, but SCH-077 must say so. The implementer would guess, and SCH-077 may already have been built the other way. Proposed fix: pin in SCH-077 (or here, as a dependency end-state note) that a success resets the field to the control's current `initialName`, and make criterion 62 a test where the typed name differs from the stored name (typed " friday ", stored "Friday"). Otherwise drop `onSaved` and the post-save prefill from this ticket.
- Acceptance criterion 66 - "`loadPrompts` with `null` produces the same cards `loadPack` produced" quotes a function that no longer exists after this change, so it states no behavior a test can confirm. Fix: in criterion 66, replace the quoted function names with the behavior. Picking a ready-made pack still replaces the cards with collapsed, drafted cards, and the existing picker and `packCards` tests pass with unchanged assertions. [mechanical]

## Verdict

verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=1
