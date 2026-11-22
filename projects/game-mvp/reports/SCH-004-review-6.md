# SCH-004 review (6)

- Ticket: SCH-004 (Feature, risk standard, respec 1). Branch `sch-004-game-foundations`, tip `6bca72cc59c446c6c70b4d2ba795a6f45575f000`, base `origin/main`. Full review (not delta).
- Scratch: `worktrees/review-sch-004-game-foundations` (removed after this report).
- **Verdict: APPROVE**

## Blocking findings

None.

## Spec gaps

None.

## Acceptance criteria

1. zod direct dependency, `npm ci` succeeds: **pass**. `package.json` has `"zod": "^4.6.7"` under `dependencies`; the lockfile root entry lists it and the `node_modules/zod` entry loses `dev: true`. `npm ci` from the branch lockfile installed 437 packages in the review scratch without error.
2. Every design export under its design name and shape, plus typegen + tsc, lint, build: **pass** (build per implementer record). I compared `types.ts` (15 types), `limits.ts` (all 19 constants and values), `schemas.ts` (4 schemas, 4 inferred types, `normalizeName` signature), `errors.ts` (16 codes, `ERROR_STATUS: Record<ErrorCode, number>` with the design statuses, `ApiError`, `GameError(code, message)`, `errorResponse(err: unknown): Response`), and `auth-header.ts` against design/M1.md Modules and Contracts. `RoomView` has no prompt list, accepted answers, or hashes. In the scratch, `npx next typegen && npx tsc --noEmit` and `npm run lint` passed. I did not run `npm run build` (it needs Google Fonts network access, a BACKLOG item). The implementer recorded a passing build at `24c8eb4`, and `6bca72c` touches only `auth-header.ts` and its test.
3. Schema accept/reject table: **pass**. `schemas.test.ts` covers each bound at the limit and one past it, built from the constants (password, prompt text, answer text, accepted-answer count, prompt count). It has padded-at-limit rows plus a parse test that checks the trimmed output, whitespace-only password, prompt text, and answer text, timer 61 and `"60"`, `prompts: []`, zero accepted answers, and `hostName` stripped. It also covers Join (empty strings accepted, non-string rejected), Submit (-1, 1.5, whitespace text), and Advance (all named rows). Trim-before-bound and off-by-one failures are caught by the padded rows and the limit/limit+1 pairs. The implementer's mutation record covers each.
4. `normalizeName` table: **pass**. It covers the design samples, 20 and 21 characters from `NAME_MAX_LEN`, a long-only-before-collapsing row with a guard, and fullwidth `ＢＯＢ` and ligature `ﬁsh` NFKC rows with a guard that plain lowercasing differs. Measuring length before collapsing, skipping NFKC, or skipping lowercase each fails a row (mutation record; I confirmed the logic by reading).
5. `parseAuthHeader` table: **pass**. It has every design row plus empty token, an `o` in the id, a further `.` (player and host), uppercase id, 13-char id, no space after `Bearer`, and dot-less host-like and id-like rows. Round trips cover host and player. A case-insensitive prefix fails `lowercase prefix`, and `lastIndexOf` fails both further-dot rows.
6. `errorResponse` table: **pass**. Every one of the 16 codes goes through a `GameError` with its status, wire body, `no-store`, and JSON content type. A real `AdvanceRequestSchema` ZodError gives 400 `invalid_request`. A plain Error, a string, and `null` each give 500 `internal`, call `console.error` with the thrown value, and do not leak the message. A fall-through to 500 fails the GameError and ZodError rows.
7. server-only alias test: **pass**. `src/test/server-only-alias.test.ts` runs under `// @vitest-environment node` and passes. The implementer recorded the alias-removal mutation (suite fails with `Cannot find package 'server-only'`). `src/components/harness-fixture.test.tsx` has no diff and passes under the jsdom default.
8. `.claude/` exclusion: **pass**, re-verified in the review scratch. I placed `.claude/probe/x.test.ts`, containing a type error and a `var`. `npx vitest list --filesOnly` listed only the 5 `src/` files, `npx tsc --noEmit` exited 0, and `npx eslint` exited 0. I then removed the probe.
9. (respec 1) Lint enforces the shared-module rule: **pass**, re-verified. Prepending `"use client"`, `import "server-only"`, and `import { readFileSync } from "node:fs"` to `limits.ts` gave three errors: `no-restricted-syntax`, then `no-restricted-imports` path, then pattern, each with the "shared by server and client code" message. The same three lines in a new `src/lib/game/probe-check.ts` gave no errors. `eslint-config-next` sets neither rule, so the override replaces nothing.
10. No INVARIANTS.md regressions: **pass** (see below).

## Invariants touched

- No answer shown before the reveal: holds. No component changes. `RoundView` carries `answeredPlayerIds` and `myAnswer` only, as the design specifies.
- One server-side matching function: holds. No answer comparison was added. `normalizeName` is the name rule, not answer sameness.
- Room password gates the room: holds. No route, action, or store was added. `parseAuthHeader` accepts only `host` or a `PLAYER_ID_PATTERN` id with a non-empty token.
- Prompts stay hidden until played: holds. `RoomView` has no prompt list or accepted answers, and `RoundView.prompt` is the current prompt only.

## spec-checklist

- Contracts / Key surfaces: CONTEXT.md Key surfaces is empty; names match design/M1.md exactly.
- Scope: nothing out of scope is implemented, and no `server-only` module, route, store, or UI was added. The timer set comes from the design's `TIMER_OPTIONS`, not from an invented constant.
- Naming: no dead enum values. `ErrorCode` has exactly the design's 16 codes.
- Game rules items: none applies; no route, action, payload, or component was added.

## Bot reconciliation

There is no `reviewBot` block in REPO.md, so this section was skipped.

## Repo review checklist

- Every diff: no Next.js API use (no routing files, caching, or server actions); `Response.json` is the Web API. No `cacheComponents` request-data reads. No `"use client"` file was added.
- App UI: not touched.
- Shared code (`src/lib/**`): no `next.config.ts` change. The `src/lib/game` modules contain no `server-only`, `node:`, or `"use client"`, and lint now enforces this.

## UI inspection

Did not run: the diff changes no UI.

## Non-blocking notes

- `src/lib/game/*.ts` and `*.test.ts` import siblings by relative path (`./limits`, `./types`, `./schemas`, `./errors`, `./auth-header`; 10 sites). REPO.md "Conventions not captured in styleSources" says "Import from `src/` through the `@/*` alias". The only sibling, `src/components/harness-fixture.test.tsx:3`, imports its own directory through `@/components/...`, but that test exists to exercise the alias. I could not tell whether the rule covers same-directory imports, so I am not blocking on it. The manager may want REPO.md to say so. If it does, switch to `@/lib/game/<module>`.
- `src/test/server-only-alias.test.ts:8`: the assertion `expect(typeof process.versions.node).toBe("string")` cannot fail, because it also holds under jsdom. The real check is the import at collection, which the alias mutation confirms. common.md says to delete an assertion no break can fail; the test body could be empty, or the comment alone could carry the intent.
- `src/lib/game/schemas.test.ts:156-160`: the guard test rebuilds the "long only before collapsing" raw string instead of sharing it with the table row at `:146`. If someone edits the row, the guard keeps passing while the row no longer checks the collapse case. Hoisting a shared `const longOnlyBeforeCollapse` would tie them together.
- `limits.ts` doc comments on `ROOM_ID_ATTEMPTS` and `ROOM_ID_PATTERN` describe how future callers will use them. They copy the design and nothing contradicts them yet.

## Coverage

- Reviewed in full: `eslint.config.mjs`, `package.json`, `package-lock.json` (diff), `tsconfig.json`, `vitest.config.mts`, `src/lib/game/{types,limits,schemas,errors,auth-header}.ts`, `src/lib/game/{schemas,errors,auth-header}.test.ts`, `src/test/server-only-stub.ts`, and `src/test/server-only-alias.test.ts`.
- Ran in the review scratch: `npm ci`, `npm run lint` (0 issues), `npx next typegen && npx tsc --noEmit` (pass; a bare `tsc` fails on `LayoutProps` until typegen runs, the known BACKLOG item), `npm test` (5 files, 104 tests pass), the lint-rule probe, and the `.claude/` probe.
- Not run: `npm run build` (needs network access for fonts; implementer recorded a pass). The implementer's mutation checks were judged from the report.
- Neither REVIEW.md nor LESSONS.md has any entries; `exemplars` is empty. LSP was not used because there are no existing callers of the new symbols.
