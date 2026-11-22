# SCH-009 ticket report 8 (re-spec 4)

File: projects/game-mvp/tickets/SCH-009-upstash-redis-store-and-env-store-selection.md

Folded in board Q20 (revises Q17):
- Scope: the Redis contract run and Redis-only rows use a local `redis` behind `hiett/serverless-redis-http` through the unchanged `@upstash/redis` client. They are gated by `REDIS_TEST_URL` / `REDIS_TEST_TOKEN`, and the tests never read `KV_REST_API_*` or `UPSTASH_REDIS_REST_*`. A new Scope bullet adds a committed compose file and start/stop commands. It also adds service containers and the two test env names in `.github/workflows/ci.yml` (job `ci`), with readiness waits and pinned versions.
- Criteria: the respec 3 criterion is now respec 4. It requires a skip without the test env, and the CI test log must show the Redis suite with zero skipped. The implementer's report quotes a local run, and `blocked` applies only to the local run. The script mutations run against the local Redis. The README criterion adds the test names and the container start steps.
- Out of scope: the CI-workflow exclusion is narrowed to the Redis service containers and the two env names. Tests against the hosted database are excluded.
- Unverified assumptions: now name the SRH proxy translation as the thing the contract run checks. They also state that standalone Redis does not exercise cluster hash-tag rules.
- The env-pull Human action (a "vercel env pull" step) no longer exists in the ticket. Risk stays high. Re-spec 4 history is appended.
- Lint: ticket-lint printed no errors or warnings.
- The `vercel env ls` confirmation bullet is unchanged.
- No diagrams changed; no open questions; no overlap with other tickets.
- Check: criteria that name commands (the git diff check) are unchanged.
