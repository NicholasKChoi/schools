# SCH-004 implementer report (5)

- Ticket: SCH-004 (standard risk, respec 1 applied). Branch `sch-004-game-foundations`, base `origin/main` (contains SCH-001 and SCH-002).
- Tip SHA: `6bca72cc59c446c6c70b4d2ba795a6f45575f000` (two commits: `24c8eb4`, then `6bca72c` adding dot-less rows to the auth header table).
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-004-game-foundations`
- Status: **needs_review**

## Files touched
- `package.json`, `package-lock.json`: `zod ^4.6.7` as a direct dependency (lock entry loses `dev: true`). `npm ci --dry-run` passes.
- `src/lib/game/types.ts`: all 15 type exports of design M1 "Domain types" / "Wire view".
- `src/lib/game/limits.ts`: every constant in design "Limits".
- `src/lib/game/schemas.ts`: four request schemas and inferred types, `normalizeName`.
- `src/lib/game/errors.ts`: `ErrorCode` (16), `ERROR_STATUS` (`Record<ErrorCode, number>`), `ApiError`, `GameError`, `errorResponse`.
- `src/lib/game/auth-header.ts`: `formatAuthHeader`, `parseAuthHeader`.
- `src/lib/game/{schemas,errors,auth-header}.test.ts`: tables below.
- `src/test/server-only-stub.ts`: empty module. `src/test/server-only-alias.test.ts`: node-env test importing `server-only`.
- `vitest.config.mts`: `resolve.alias` for `server-only`; `test.exclude` = Vitest default excludes + `.claude/**`; jsdom default and both plugins kept.
- `tsconfig.json`: `exclude` = `["node_modules", ".claude"]`.
- `eslint.config.mjs`: `.claude/**` in `globalIgnores`; override on the five shared files (`no-restricted-imports` for `server-only` and `node:*`, `no-restricted-syntax` on `ExpressionStatement[directive='use client']`), message states the module is shared by server and client code.

## Tests
`npm test`: 5 files, 104 tests, all pass (includes unchanged `harness-fixture.test.tsx` under jsdom). Encoded invariants: bounds checked after trimming and at limit / limit+1 from the constants; parsed output is the trimmed string; unknown keys stripped; Name rule measured after collapse, nameKey NFKC then lowercase; prefix case-sensitive, split at first `.`; every `ErrorCode` maps to the design status with wire body and `no-store`; `ZodError` -> 400, other throws -> 500 plus `console.error`.
No acceptance spec files added or edited. Pre-existing tests edited: none.

## Doc claims (comments added)
- `limits.ts` "Players in a room; the host is not counted." / "Players needed to start; the host is not counted." / "Bounds both roomId generation on create and playerId generation on join." / "Tested against the lowercased id." : copied from design Limits.
- `schemas.ts` "Type checks only: the service applies the password and name rules in its own order." : `JoinRoomRequestSchema` is two `z.string()` fields.
- `eslint.config.mjs` "Listed by file: later server-only modules in this directory must import "server-only"." : `files` is the five paths, no glob.
- `server-only-alias.test.ts` comment: "Next resolves "server-only" itself; Vitest needs the alias in vitest.config.mts. Without it the import above fails and this file errors at collection." : verified by the alias mutation below (suite fails: `Cannot find package 'server-only'`).
- `types.ts` field doc comments restate the design's field comments.

## Pinned outputs
None the ticket asked to pin from an engine. The test for `nameKey` of `"ＢＯＢ"` -> `"bob"` and `"ﬁsh"` -> `"fish"` pins `String.prototype.normalize("NFKC")` behavior (guarded by a test that `"ＢＯＢ".toLowerCase() !== "bob"`).

## Mutation checks
All in scratch `mutate-sch-004` (branch tip, `npm ci --cache /tmp/claude-1000/npmcache` as the only provisioning; no codegen/acceptanceSetup set). Task checkout before and after: `git status --porcelain --untracked-files=all` empty both times; `git diff --binary HEAD | git hash-object --stdin` = `e69de29b...` both times (matches). Each break reset with `git checkout -- <file>` and `git diff --exit-code` before the next; scratch removed.

auth-header.test.ts (break in `auth-header.ts` unless noted; failing row named):
- case-insensitive prefix check (rejected alternative) -> `lowercase prefix`.
- `lastIndexOf(".")` (rejected alternative) -> `token with a further dot`, `host with a further dot`.
- empty-token check removed -> `empty token`.
- `PLAYER_ID_PATTERN.test(id)` -> `true` -> `11-char id`, `13-char id`, `id char outside the alphabet`, `uppercase id`.
- `id === HOST_AUTH_ID` -> `false` -> `host`, `host with a further dot`, host round trip.
- format writes `HOST_AUTH_ID` always -> player round trip.
- prefix check removed -> `lowercase prefix`; `PREFIX = "Bearer"` (no space) -> `no space after Bearer` among others.
- `header === null ||` removed -> `null header`.
- no-dot guard removed -> `no dot, host-like`, `no dot, id-like`; no-dot returns host with whole credential -> `no dot`.
- loose id check (`length <= 12 && /^[a-z2-9]*$/`) -> `empty id`, `11-char id`, alphabet row.
- `limits.ts` pattern `{12,}` -> `13-char id`; pattern `/i` -> `uppercase id`.
- player branch `playerId: token` -> `player id`, player round trip.
- Note: the original `dot < 1` guard was equivalent under mutation (the id pattern already rejects an empty id), so I changed it to `dot === -1`; the `no dot` row alone is also pattern-guarded, hence the added `no dot, host-like` / `no dot, id-like` rows.

errors.test.ts:
- each of the 16 `ERROR_STATUS` entries set to 418 in turn -> that code's own `maps GameError <code>` row failed every time (plus ZodError row for `invalid_request`, plain-Error rows for `internal`).
- GameError branch removed -> GameError rows (fall-through to 500); `ZodError` branch off -> ZodError row only (fall-through to 500).
- `Cache-Control` dropped everywhere -> all GameError rows; dropped only on the Zod path -> ZodError row; only on the internal path -> three 500 rows.
- `Response.json` replaced by `new Response(JSON.stringify)` -> content-type assertion in GameError rows.
- `console.error` removed -> the three 500 rows; added to the Zod branch -> ZodError row (not logged assertion).
- 500 message `String(err)` -> `boom` leak assertion in plain Error / string rows.
- body shape `{code,message}` unwrapped -> GameError rows; message dropped (`super("")`) and code forced to `internal` -> GameError rows and the `GameError exposes` test; class no longer an `Error` -> `GameError exposes`.
- extra / missing key in `ERROR_STATUS` -> `covers exactly the 16 codes`.

schemas.test.ts (break in `schemas.ts`):
- rejected alternative for trimming: bounds before `.trim()` -> all whitespace-only and padded-at-limit rows plus `parses padded values`; no trim at all -> same plus submit `parses the text trimmed`.
- `max -1` and `max +1` for password, prompt text, answer text (create), answer text (submit), accepted answers, prompts: each failed its own at-limit / one-past row (and the padded rows for `-1`).
- accepted-answers `.min(1)` -> `zero accepted answers`; prompts `.min(1)` removed -> `no prompts`.
- timer `z.number()`, range 30..120, coerce -> `timer outside the options` / `timer as a string`; dropping 120 or 30 from the literal -> `accepts timer option 120` / `30`.
- `z.strictObject` -> `strips an unknown key`; `z.looseObject` -> same.
- Join: `.min(1)` on password and on name, `.trim()`, `z.coerce.string()` (name, password), `name` optional, `.max` -> `empty strings`, `does not trim`, `non-string name`, `non-string password`, `missing name`, `over-long strings`.
- Submit: `roundIndex` min dropped -> `negative round`; `.int()` dropped -> `fractional round`.
- Advance: lobby accepts number, revealed accepts null, revealed min / int dropped, `answering` and `ended` accepted -> `lobby with a number`, `revealed with null`, `revealed with a negative`, `revealed with a fraction`, `answering`, `ended`.
- normalizeName: length before collapsing (rejected alternative) -> `long only before collapsing`; `>=` -> `at the limit`; `limit+1` -> `one past the limit`; empty allowed -> `all whitespace`, `empty`; no collapse / collapse spaces only / no trim -> collapse, tab-newline, trim rows; no NFKC (rejected alternative) -> both NFKC rows; no lowercase -> `collapses and trims`, `NFKC then lowercase`; name returned as nameKey -> three rows.
- Equivalent mutant noted: `toLowerCase().normalize("NFKC")` (order swapped) gives the same result on all inputs; not a gap.
- Not individually attributable: `Bearer .x`-style empty-id and `empty password` rows fail under the loose-id / `min(1)`-dropped breaks along with their neighbors, each named above.

vitest config:
- `resolve.alias` removed -> `server-only-alias.test.ts` suite fails (`Cannot find package 'server-only'`); a suite-level failure, no `×` test line.
- default environment `node` -> `harness-fixture.test.tsx` fails.

Lint rule (ticket's recorded check), `npx eslint <file>` in the scratch, breaks reset:
- `import "server-only"` prepended to `types.ts` and to `auth-header.ts` -> exit 1, `no-restricted-imports` with the shared-module message.
- `import "node:fs"` in `limits.ts`; `node:crypto` import in `errors.ts` -> exit 1, `no-restricted-imports`.
- `"use client";` prepended to `schemas.ts` -> exit 1, `no-restricted-syntax`.
- New `src/lib/game/other.ts` with `import "server-only"` -> exit 0; with `"use client"` -> exit 0 (outside the five, not flagged; file removed).

## `.claude/` collection check (once, in the task checkout, then removed)
Placed `.claude/probe/x.test.ts` containing a type error and a lint-triggering `var`. `npx vitest list --filesOnly` listed only the five `src/` files (harness-fixture, server-only-alias, auth-header, errors, schemas), no `.claude/` file; `npx tsc --noEmit` exit 0; `npm run lint` exit 0. Probe removed.

## Codegen, build, lint
- codegen: none set. `npx next typegen && npx tsc --noEmit`: pass. `npm run lint` (eslint): 0 issues, tests included. `npm run build`: pass. The first build run failed only on Google Fonts (sandbox network); rerun with `fonts.googleapis.com` allowed passed (the known BACKLOG font item, not this ticket). The build ran at `24c8eb4`; `6bca72c` only touched `auth-header.ts` and its test, and lint, `tsc`, and tests were rerun at the tip.
- `git status` clean at tip; `git diff --stat origin/main` shows only the 15 files above (no tool-made changes in other files; lockfile diff is the zod entry only).

## Invariant check
- One server-side matching function: no matching code added. Upheld.
- Room password gates the room / prompts stay hidden: types only; `RoomView` has no prompt list, accepted answers, hashes. Upheld.
- No answer shown before the reveal: `RoundView` carries `answeredPlayerIds` only; `harness-fixture.test.tsx` unchanged and passing. Upheld.

## Unverified assumptions added
None. (Ticket lists none; `Response.json` and `String.prototype.normalize` run for real in the node tests, no fakes beyond a `console.error` spy.)

## Notes / deviations
- `npm install` needed `--cache /tmp/claude-1000/npmcache` because `~/.npm/_cacache` is read-only in the sandbox; no repo effect.
- `vite-tsconfig-paths` prints a Vite deprecation notice on every run (pre-existing, from SCH-001's config).
- The ZodError and 500 messages are mine: "The request body is not valid." and "Something went wrong."

## Out-of-scope findings
- None beyond the BACKLOG items the ticket already names.
