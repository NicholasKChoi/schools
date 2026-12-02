# SCH-076 spec-gate 4

Read at origin/main; SCH-075 read as its ticket's end state (branch not integrated). ticket-lint: one warning (sibling-overlap with SCH-077 on `confirm-action.tsx`). Both tickets use `ConfirmAction` as is and neither edits it, so they can run in parallel. No gap.

## Notes

- The 375px no-overflow rule sits in Scope with no criterion, and jsdom cannot measure layout. The form ticket's acceptance spec covers it (design M6 Acceptance), so it is not a gap here.
- Checked against code at the base. `ConfirmAction` gives the names "Load <name> saved pack" and "Delete <name> saved pack" from `label` and `subject` with children left unset. `secondaryButtonClass` is exported by `prompt-pack-picker.tsx`. The `PromptPackPicker imports` test exists as described. Scope and criteria match design M6 (Behavior rules rows for list, Load, Delete, focus, `onEmptied`, accessible names). The risk, invariants, and diagram fields are fine.
- Items 3, 5 to 9, 11 to 17 raise no gap. Unverified assumptions `none` holds: no external service is called beyond SCH-075's storage.

## Spec gaps

- Acceptance criteria 10 (the server-only import test) - the criterion names the test file as `src/components/promp.pack-picker.test.tsx`, which does not exist; the real file is `src/components/prompt-pack-picker.test.tsx` (as Scope's Tests line spells it) - an implementer could look for or create the wrong file - correct the file path in that criterion to `src/components/prompt-pack-picker.test.tsx` [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=1
