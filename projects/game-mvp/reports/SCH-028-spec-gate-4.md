# SCH-028 spec gate 4

Ticket: tickets/SCH-028-reveal-review-controls-and-rejected-section.md (risk standard, M2, Depends on SCH-025). Re-spec 1 after owner answer Q28 B.
Read at origin/main (63ee338, SCH-022 and SCH-023 integrated); SCH-025 names read from its ticket file and design/M2.md (not integrated). No scratch checkout made.
ticket-lint (`--graph --spec origin/main`): clean, no errors or warnings.

## Verdict: READY

## Prior gaps (spec-gate-2) folded in

1. Whole-row-text host-view tests: folded. Scope names them as a rule with examples that match the base tests (`sectionNames(tacos)`, `ol > li` "MiaPizza"/"BobPIZZA", the phrases test); AC "Pre-existing tests keep their expected values" lists the allowed edits.
2. AC wording "on neither the no-answer nor the rejected section": folded.
3. Dependency on the route (owner): resolved by the owner answer (ship first, fail until SCH-027). The ticket states what the host sees (`network_error` shows a client not-saved text, selection kept, reveal and Next prompt intact), has a criterion for it, and lists the missing-route 404 under Unverified assumptions.
4. Escape note: folded (document `keydown` listener, with the test dispatching on `document`).

## Checks

- Scope grounding: `groupRuns`/`sameRun` at origin/main compare only answer nullness and `group`, so a rejected entry (answer non-null, group null) would join a schooled branch as the ticket says. `AdvanceButton`, `useMounted`, `HostControls` exist as described. The `reveal-view.test.tsx` mock lists only `advanceRoom` and its role table uses `queryByRole("button")`. The `room-screen.test.tsx` assertions (name-matched Next/End, `queryByRole("button")` null in `ended`) stay true.
- Unverified assumption holds by the code: `request` in `src/lib/client/api.ts` calls `res.json()` inside the try (an HTML 404 throws, giving `network_error`), and a JSON body that fails `ErrorBodySchema` also gives `network_error`.
- Contracts: op shapes `{type:"merge", groups}`, `{type:"split", group}`, `{type:"reject"|"unreject", playerId}`, `RevealEntry.rejected`/`merged`, `reviewRound(roomId, session, { roundIndex, op })` match design/M2.md and the SCH-025 ticket. Rejected placement (last, group null, schooled true, own phrase) matches SCH-025's order rule.
- Risk standard: no invariant behavior changed, UI only, no critical paths, no trigger hit. Unverified assumptions, Diagrams, On merge none, Docs (README and AGENTS.md have no reveal or review text), input validation (none at a boundary), rule exceptions (none), throwaway work (SCH-027 and later tickets do not touch `reveal-view.tsx`): all fine.
- Open questions: none.

## Notes (non-blocking)

- Existing tests that may trip on markup choices: `container.querySelectorAll("ol > li > section p")` must have length 0 for a no-phrase reveal, and `screen.queryByText(/phrase/i)` must be null. The implementer should not render an inline error or control label as a `p` inside a section, or word a label with "phrase". `tacos.textContent` must not match `/tacos|Taco/` (case-sensitive), so control labels built from the heading "taco" pass only in lowercase; the implementer will see it when the test runs.
- SCH-025 is still `needs_spec` in the graph. SCH-028's names rest on its ticket text; if SCH-025's op or field names change at its own gate, re-check this ticket.
