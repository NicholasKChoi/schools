# SCH-080 spec-gate report 2

Read at origin/main after fetch. ticket-lint printed no errors or warnings.

## Checks

1. Grounded scope: `finalizeRound`, `roundIsDue`, `storeReveal`, `skipPrompt`, `SWAP_ATTEMPTS`, `skip/route.ts`, `host-controls.tsx` (`skipIndex`, `ConfirmAction` End game), `api.test.ts` `Route` union and route map, `client/api.test.ts` `calls` table all exist as the ticket describes. New files are marked new.
2. Testable criteria: every criterion is a unit, component, or acceptance test. The force-index criterion carries a mutation. No searched or pinned lists; the existing-test rule covers the host button list. Tests that depend on the host `answering` button list: `src/components/room/host-controls.test.tsx` (rows near lines 111-112, the in-flight disabled test near 296-303), `src/components/room/round-view.test.tsx:151`. Both are named in Scope or fall under its rule. The e2e specs using "Never mind" (`confirm-action-focus`, `voice-pass`) open only End game, so they are unaffected (`confirm-action-focus` already uses `.last()`).
3. Open questions: none; PROJECT.md and design agree.
4. Invariants: all four relevant entries named; no criterion contradicts them.
5. Contracts: schema, `endRound`, route, client wrapper, and `finalizeRound` options match design/M7.md Contracts. The On merge field covers the CONTEXT.md additions.
6. Size: LOC about 90, no dependencies.
7. Diagrams: state and flow diagrams present.
9. On merge: valid `; `-free item list, names what it changes in CONTEXT.md.
10. Risk: high matches a new phase transition under compare-and-swap.
11. Docs: grep of `*.md`, app, and How to play found no text on when a round ends or on host buttons. CONTEXT.md lines 12, 17, 19, 69 list routes and service functions and are covered by On merge.
12. Input validation: 1 flat field; the ticket uses zod.
13. Correct as written: `roundIsDue` / `finalizeRound` / `skipPrompt` behavior matches the ticket's description. Forced finalize returning the re-read doc on an index mismatch gives `stale_state` in `endRound`, so the force-index and lost-swap criteria can fail at the base design.
14. No throwaway work: no overlap; M7 holds only this ticket.
15. Unverified assumptions: store `closeRound` / `putReveal` first-wins is listed.
16. Hotspots: order of operations (non-forced first), index-bound force, lost swaps leaving the round closed, repeat with no write, non-host with no write, and the submit-before-close answer all have a failing-test criterion. The removal-between-putReveal-and-swap window is the same residual the timer path accepts, and existing removal and reveal tests in `service.test.ts` cover the view filter; no new gap.
17. Rule exceptions: none added.

## Notes

- The "Pencils down" confirm leaves `question` unset, so the dry teacher voice lives only in the labels. The design leaves this to the ticket. It is not blocking.

## Verdict
verdict: READY
