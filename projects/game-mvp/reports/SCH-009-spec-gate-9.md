# SCH-009 spec-gate report (9)

Verdict: READY

ticket-lint (--graph --spec, origin/main): no output, so no errors or warnings. Read at origin/main plus the earlier gate-7 report. `.github/workflows/ci.yml` exists at base with job `ci` and the steps the ticket says stay unchanged (checkout, setup-node, npm ci, lint, typegen+tsc, build, test). SCH-006 is not integrated, so there is no `src/lib/store` at base; judged from file reads, no scratch checkout.

## Gaps

None.

Re-spec 4 changes checked:
- Local Redis behind `hiett/serverless-redis-http` replaces the hosted database. The gate names are test-only (`REDIS_TEST_URL`, `REDIS_TEST_TOKEN`) and the test must not read `KV_REST_API_*`; this is observable through the skip criterion.
- CI: the service containers, the two env names on the test step, readiness before the test step and pinned versions are all stated. The observable outcome is the Redis suite with zero skipped in the CI log. The "CI workflow changes beyond..." exclusion in Out of scope is consistent with that.
- Unverified assumptions now name SRH translation and the standalone-Redis limit on cluster slot rules, so the happy path is not left unlisted.
- The Open questions section is `none`, and no Human action remains. This removes the owner-credential gap from gate 7's environment note.
- README (Development section) is in Scope and in the criteria. `On merge: none` is correct. No rule exception is added.

## Notes (non-blocking)

- Implementer hint, not spec: the SRH service container needs env (`SRH_MODE=env`, a token, `SRH_CONNECTION_STRING` pointing at the redis service host name). GitHub service containers take no command arguments, so env configuration is the route. Check that the SRH image has whatever the health check needs; a wait loop in a workflow step is the fallback the ticket allows.
- The contract suite generates its own room ids and cannot be edited. Wrap the store passed to `runRoomStoreContract` to record room ids and delete their keys in `afterAll`. A fixed-id suite would be a finding for SCH-006.
- The mutation list should include one non-atomic (read-then-write) variant of `submitAnswer` or `createRoom`, since a split write may pass a REST race by luck.
- Standalone Redis does not enforce cluster slot rules, so the `{<roomId>}` tag is checked only by the stub key-name tests. The ticket says this under Unverified assumptions.
