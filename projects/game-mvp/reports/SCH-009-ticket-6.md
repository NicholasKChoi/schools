# SCH-009 ticket report (6), re-spec 3

File: tickets/SCH-009-upstash-redis-store-and-env-store-selection.md

Folded owner answer Q17 (real Upstash DB via the Vercel integration):
- Scope (redis.test.ts): contract and Redis-only rows run over `new Redis({url, token})` against a real Upstash DB, skipped via `describe.skipIf` unless both `KV_REST_API_URL` and `KV_REST_API_TOKEN` are set in the process env (test reads no env file; the run exports them, e.g. from `vercel env pull`). Unique room ids per run and key cleanup, since the DB is shared. No local Redis path.
- Criterion 2 (respec 3): merge requires a non-skipped run with both vars set; the report names the DB host (no token) and quotes pass count with zero skipped; otherwise `blocked`.
- Open questions now `none`; Re-spec 3 history appended.
ticket-lint: no errors. Diagrams: unchanged (one flowchart). No overlaps. No docs item (Feature).
