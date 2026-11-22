# SCH-008 spec gate (report 4)

Verdict: READY

ticket-lint (`--graph`, `--spec`, `origin/main`): no errors, no warnings.

Checked against design/M1.md (Modules, Errors, HTTP API, Client contracts), the SCH-004 ticket (the dependency, still a draft, so read from its ticket), INVARIANTS.md, REPO.md and PROJECT.md. At the base, `src/lib/` does not exist and the only test is the Vitest smoke test, so "no existing test depends on this" holds.

Gap closure since report 2:
- The error-body check is now a zod schema. `code` must be an own key of `ERROR_STATUS`, `message` a string, and anything else gives `network_error` with status 0. Criterion 4 covers unknown code, inherited name (`toString`), non-string message, `{}`, and a JSON string. This closes the Input validation gap.
- Room-id encoding now has a row in criterion 2.
- Criterion 8 keeps only the review-against-diff check. That is acceptable at `standard` risk.

Item notes:
1. Grounded: every new file is marked new. The SCH-004 modules and names (`ERROR_STATUS`, `ErrorCode`, `ApiError`, `formatAuthHeader`, `Session`, request types) match the SCH-004 ticket and the design.
2. Criteria are observable and none is a code search. No stale counts or lists.
3. No open questions.
4. Invariants named are the matching ones, and no criterion contradicts them.
5. Contracts: `ApiResult`, the session key, and the `ClientErrorCode` definition match the design. The design's Modules table does not list `ClientErrorCode` under api.ts, but Errors defines it, so the export is reasonable.
6. Dependency is SCH-004 only. Business logic is about 160 lines.
10. Risk `standard` is right: `criticalPaths` is empty and no `strongModelTriggers` item applies (new contract the design specifies by name).
12. zod is used for the nested error body; the session check is flat with 3 fields or fewer.
13. Correct: the design says `store_unavailable` is 503, and the wire format matches.
15. Unverified assumptions list the `fetch` and `localStorage` behaviors the tests fake.
17. No rule-exception clauses.
Remaining items (7, 8, 9, 11, 14, 16) have no gap: no diagram trigger, no contradicting decision, `On merge: none`, no doc made untrue, no overlap with SCH-012 (consumer only), and risk is not `high`.

## Gaps

None.

## Notes (non-blocking)

- The ticket relies on SCH-004 adding zod, `errors.ts`, and `auth-header.ts`. The graph shows SCH-004 as needs_spec, so SCH-008 cannot start until SCH-004 merges. That is stated in Depends-on.
- "Outside the browser" (`window` undefined) has no dedicated criterion. The throwing-storage test covers it in practice.
