# SCH-070 review 3

Tip reviewed: 4e1809f5dbb8c3ec45a21191526b67f36c6d447b (Docs ticket, diff `origin/main...HEAD`: README.md only, +6 lines after the Tone table, nothing else edited).

## Blocking findings

None.

## Doc claims checked against code

- Join button named by "Dive in" / "Diving in…" with no `aria-label`: `src/components/room/join-form.tsx:121-127` renders `{submitting ? "Diving in…" : "Dive in"}`. No `aria-label` on the button, and the only `aria-` attributes in the file are on inputs (lines 82, 83, 106, 107). True.
- Rationale sentence (speech control, name contains visible text): consistent with the code, because the name comes from the content.
- Unit test in `src/components/room/join-form.test.tsx` queries the button by role and name in both states: lines 105-116 use `getByRole("button", { name: "Dive in" })` and `{ name: "Diving in…" }`. True.
- No claim about other buttons. The file and symbols named all exist.

## Acceptance criteria

1. Join button named by visible text in idle and submitting states, no overriding `aria-label`: pass.
2. Reason given and the pinning unit test named: pass.
3. No claim about other buttons, and no existing README text edited (the diff is pure addition): pass.
4. Every file and symbol named exists: pass.

## Invariants

The diff touches only `README.md`. No INVARIANTS.md entry applies.

## Other checks

- Linter: no Markdown lint in `commands.lint`; nothing to run for a docs-only change.
- Review bot: not run. The docs-only diff has no code for it.
- Chore, Bug, and mutation checks do not apply to a Docs ticket.
- UI inspection: not applicable, because there is no UI change.

## Non-blocking notes

None.

## Coverage

Reviewed README.md diff, join-form.tsx, and join-form.test.tsx. Nothing was left unreviewed.

verdict: APPROVE
tip: 4e1809f5dbb8c3ec45a21191526b67f36c6d447b
