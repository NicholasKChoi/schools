# SCH-077 spec-gate report (2)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-077-save-pack-control.md
Base: origin/main (fetched). SCH-075 not integrated; its end state was read from its ticket and design/M6.md Contracts. No scratch checkout was made.

Lint: `ticket-lint.py --graph ... --spec ... origin/main` gave no errors and one warning, sibling-overlap with SCH-076 on `src/components/room/confirm-action.tsx`. Judged fine: both tickets only use `ConfirmAction` and neither edits it (SCH-077 and SCH-076 both say so), so they can run in parallel.

## Checks

1. Grounded scope: `confirm-action.tsx`, `prompt-pack-picker.tsx` (`secondaryButtonClass`, pack-password Enter handler with `preventDefault`, `packsRef` first-button lookup), `create-room-form.tsx` (`wrap-anywhere`, `aria-invalid`, `aria-describedby`, `<form onSubmit>`), `session.test.ts` (localStorage setup) all exist at origin/main and match the descriptions. `Prompt` exists in `src/lib/game/types.ts`. New files are marked new.
2. Testable criteria: every criterion has an observable outcome. The "no existing test depends" claim holds (`git grep` for `Save as pack`, `Pack name`, `schools:packs` under `src` and `e2e` finds nothing). Message strings ("Name your pack.", the 30-character message, "Saved <name>.", "Replace <name>?") come from design/M6.md. Error wording for the two storage errors is left to the implementer, with the required content stated in Scope, as the design's Left to tickets allows.
3. Open questions: none in the ticket. PROJECT.md has none that decide this path (design says "Owner decisions: None open").
4. Invariants: listed three are adjacent (the component lives under `src/components/**`); no criterion contradicts them.
5. Contracts: the props, `SAVE_PACK_BUTTON_ID`, and `SavePackControlProps` match SCH-078's description of them exactly. `savePack`, `SavePackResult`, `normalizePackName`, `useSavedPacks`, and the limits match design Contracts and SCH-075.
6. Size: about 130 LOC, one component. Dependency stated.
7. Diagrams: none needed.
8. Decisions: agrees with the design Behavior rules (check order, replace confirm, focus, busy state, Enter handling).
9. On merge: `none`, valid.
10. Risk: standard fits. No critical path or strong-model trigger is touched (client-only component, nothing renders it).
11. Docs: no doc names saved packs today; SCH-078 owns the README. No stale doc.
12. Input validation: one text field, no nesting; checked through `normalizePackName`.
13. Correct as written: `ConfirmAction` takes `label`, `question`, `disabled`, `className`, `onConfirm`; with no `subject` or children the trigger's accessible name is "Save" and the open Confirm button reads "Confirm", as the criteria assume. Escape inside the open confirm is handled on the confirm's own span, so it does not reach an Escape handler on the input; the ticket's Escape criterion is achievable. It is a Feature, so output changes are allowed.
14. No throwaway work: SCH-078 only wires the control; no overlap.
15. Unverified assumptions: listed and sufficient.
16 and 17: not applicable (standard risk; the ticket adds no rule exceptions).

## Notes (non-blocking)

- Enter in the field while the replace confirm is already open: the wrapper-ref lookup of the first button would land on the open Confirm button, so Enter would confirm the replace. The ticket does not say; either outcome is acceptable, but the implementer should pick one deliberately and a test may pin it.
- The Cancel button inside an open `ConfirmAction` is never disabled by `ConfirmAction` (it ignores `disabled`); the ticket only requires the field, Save, and Confirm to disable, so this matches.

## Verdict
verdict: READY
