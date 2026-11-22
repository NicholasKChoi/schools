# SCH-009 ticket report (3) - Re-spec 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-009-upstash-redis-store-and-env-store-selection.md

## Summary

SCH-009 "Add the Upstash Redis room store and env-based store selection" (web-app, M1, Risk high, ~260 LOC business logic, depends on SCH-006, covers M1.6) re-specced from spec-gate report 2. The contract run against a real Redis database is no longer optional: criterion 2 (respec 1) says the contract suite and the new Redis-only rows run and pass against a real database before merge, with the database named in the report. Without that run the implementer reports `blocked`. The mutation criterion (respec 1) now requires every Lua script mutation to run against that database, each naming the test it fails. Its list adds the `addPlayer` name write before `id_taken`, `createRoom` over a foreign-typed key, a past `expiresAt` not removing the key, a created key left without expiry, and `submitAnswer` overwriting. Two Redis-only rows were added under the same gate for script hotspots the contract suite cannot express: `createRoom` over a key of another type returns `id_taken` and leaves the key alone, and every key of a room has an expiry after writes. Gap 2 is fixed: the `"use client"` half is dropped, a test reading the first statement of `redis.ts` and `index.ts` must fail without `import "server-only"`, and "types.ts/memory.ts unchanged" is now a `git diff --exit-code` check. Following a non-blocking note, Unverified assumptions now states that a Lua `true` comes back as the integer `1`. Diagrams: the existing getRoomStore selection flowchart is unchanged.

## Gap 1: owner, not decided

Gap 1 is left as an `owner` Open question for the manager to file. Before implementation, either supply an Upstash database the implementer can reach (`vercel env pull .env.local` once the integration is installed, or a throwaway database), or choose a local test path that runs the scripts without a hosted database (a local Redis server behind a `Redis`-shaped adapter, or the Upstash REST proxy) and the env var that enables it. The ticket cannot merge until one exists. The criteria do not pick either option. They only remove the waiver.

## Open questions

- owner: database or local Redis test path for the Lua script tests (above).

## Lint

ticket-lint (--graph --spec, origin/main): no errors. One warning stands: `open-question` (Open questions is not none). It is the owner gap above. It decides how the scripts get tested before merge, not main-path behavior.

Spec-gate self-check skipped: Risk high, so spec-gate runs.

## Overlap

None new. SCH-015 consumes `getRoomStore`.
