# Comment draft for NicholasKChoi/code-factory#215 (engine, high; evidence for an open issue, not a new issue)

The pattern continued in game-mvp's M3 window (2026-11-27). The `eng-162-mutation-items-script` branch is not merged yet.

Every one of the 4 review reworks in the window had a test-strength or mutation-record finding:

- SCH-037 Rework 1 (`reports/SCH-037-review-8.md`): the new test never asserted the pre-state (`phase` still `answering`), so the base passed it. The record listed breaks per test, with no row for the claimed case.
- SCH-040 Rework 1 (`reports/SCH-040-review-6.md`): 5 of 7 findings were record gaps. No break failed the round-trip rows without aliases; the `schemas.test.ts:57` row passed at the base; no break reached the keys assertion at `create-room-form.test.tsx:112`; `:239`'s only break failed first on `:238`, a shadowed assertion; and `:255`/`:256` could not fail.
- SCH-042 Rework 1 (`reports/SCH-042-review-8.md`): the precondition assertion at `reveal-view.test.tsx:580` had no failing break.
- SCH-041 Rework 1 (`reports/SCH-041-review-10.md`): the unmount test lacked the `applyView` assertion that the criterion required. This is a claimed case with no row.

The rework rate fell from 0.82 to 0.50 per ticket, but the cause is unchanged. With the item list from `mutation-items.sh`, the SCH-040 and SCH-042 gaps would have shown as empty rows before handoff, and so would the shadowed `:239`. The SCH-037 and SCH-041 cases need the claimed-case row the issue proposes.
