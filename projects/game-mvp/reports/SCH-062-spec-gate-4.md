# SCH-062 spec-gate report 4

Base `origin/main` (fetched). Dependencies SCH-058 and SCH-059 are not integrated. I read them through their tickets and design/M5.md Contracts, as in report 2. `ticket-lint.py` printed no errors. It printed only `sibling-overlap` warnings against SCH-060, SCH-061, SCH-063 and SCH-064. They are the same set as in report 2. The overlap is on names this ticket only reads or mentions in its docs paragraph: `README.md`, `e2e/helpers.ts`, `PlayerView.color`, `fish.tsx`, `view.players`. The one shared edited file is `e2e/long-text-wrap.spec.ts`. SCH-062 edits the own-answer assertions and SCH-060 and SCH-061 edit other parts of it, so the tickets can run in parallel.

## Re-check of report 2's gap

- Mechanism: Scope 3 now names CSS (`hidden motion-safe:block`) for the bubbles. It says no `matchMedia` call is made in `Countdown`, so a missing `matchMedia` is not a case there. It says the bubbles are in the DOM but not displayed under reduced motion.
- Criterion: the new (respec 1) e2e criterion says no bubble is visible under reduced motion. With no preference, three bubbles are displayed and have a running animation. A test can fail on it.
- Scope 5 now states how unit tests query the slip: by the answer element plus the surrounding words, never one `getByText` on the whole sentence. This was the note in report 2.
- Nothing else in the ticket changed. The checks from report 2 still hold: grounded scope, the dependent-test search, contracts, risk standard so item 16 does not apply, size about 195 LOC, no open questions, On merge `none`, invariants named, and no rule exceptions added.

## Notes

- Criteria 57 and 58 need the fill fraction and the calm or urgent state readable from the DOM. Criterion 52 needs fish positions readable from the DOM. Scope leaves the mechanism to the implementer (a data attribute or inline style). This is acceptable.

## Verdict

verdict: READY
