# SCH-028 ticket author 3 (re-spec 1)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-028-reveal-review-controls-and-rejected-section.md
Read at origin/main 63ee338 (SCH-022 and SCH-023 now integrated); SCH-025 and SCH-027 from their ticket files. No scratch checkout made.
ticket-lint (`--graph --spec /home/choin/git/schools origin/main`): clean, no errors or warnings.

## Summary

"Add the host's review controls and the Rejected section to the reveal", web-app, standard risk, ~260 LOC, Depends on SCH-025 (unchanged). Folded in the owner's Q28 answer (B: ship the controls before the server side; they fail until it lands): no flag or hiding gates the controls; `network_error` (what every review tap gets until SCH-027 adds `/review`, since the missing route's 404 body is not the API error shape and `api.ts` `request` maps it to `network_error`) shows a client "not saved, try again" text instead of the raw transport or JSON-parse message, re-enables the controls, keeps the selection, calls neither `refresh` nor `applyView`, and leaves the reveal and Next prompt working. New criterion "Failing before the route exists" pins that. Other server error codes keep showing the server's message. Unverified assumptions now names the Next.js 404 for the missing route.

Spec-gate-2 gaps:
1. (mechanical) Existing tests: Scope now states the rule for host-view tests in `reveal-view.test.tsx` that read whole-row or `li` textContent (examples: "renders one section per schooled group...", "renders an unschooled entry as name and answer...", "shows each group's server phrase once..."): keep expected values, read the name and answer elements, stay on the host view. The pre-existing-tests criterion names this exception.
2. (mechanical) Select and Merge criterion reworded to "on neither the no-answer nor the rejected section".
3. (owner) Dependencies: answered by Q28 B; Depends on stays SCH-025, the ticket states what the host sees until the route lands.
Notes also folded in: Escape is a `document` keydown listener while the controls render (criterion fires on `document`); Next prompt is not disabled during a review request (stale_state resolves races; out of scope to change).

Criteria covered: role and phase gating, select/Merge, Split on merged only, Reject/Undo, Rejected section, in-flight, results per code, pre-route failure, dropped selection, Escape and round reset, no client sameness, unchanged sections, pre-existing tests, invariants.

## Diagrams

None (single component, outside the core control loop).

## Open questions

none

## dependsOn change

None. SCH-028 keeps `dependsOn: SCH-025`.

## Overlap

None new. SCH-025 owns client `reviewRound` and `ReviewOp`; SCH-027 owns the route and service. SCH-032 (host controls UI) touches `host-controls.tsx` area but not the review controls.
