# SCH-051 implementer report

- Ticket: SCH-051 (Feature, risk high), first pass (no Rework section).
- Branch: `sch-051-pack-format-and-unlock-endpoint`, one commit on `origin/main` (49bb4b4).
- Tip: `09d4b8da2858b4933c84bd1ff876edc43c57c1e8`
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-051-pack-format-and-unlock-endpoint`
- Pre-call record and own-commit check: skipped. The checkout did not exist before `checkout.sh task` ran ("created ... 49bb4b4").
- Runtime: node v24.22.2. The repo has no `engines`, `.nvmrc`, or `.tool-versions` to compare against.

## Files touched

- `src/lib/packs/types.ts` (new): `PACK_ID_PATTERN`, `PACK_MAX_ENTRIES` (60), and `PromptPack`. Client-safe: no `server-only` import, no `node:*` import.
- `src/lib/packs/index.ts` (new): `import "server-only"`, `PROMPT_PACKS = []`, and `getPack(id, packs = PROMPT_PACKS)`.
- `src/lib/packs/unlock.ts` (new): `import "server-only"`, `PacksDeps`, `getPacksDeps()`, and `unlockPacks(deps, password)`.
- `src/app/api/packs/route.ts` (new): `POST`, which runs parseBody, then unlockPacks, then jsonResponse(200), with errorResponse in the catch.
- `src/lib/game/schemas.ts`: adds `UnlockPacksRequestSchema`, `UnlockPacksRequest`, `UnlockPacksResponse`, and a type-only import of `PromptPack` from `@/lib/packs/types`.
- `src/lib/game/errors.ts`: adds `packs_unavailable` to `ErrorCode` and to `ERROR_STATUS` at 503.
- `src/lib/client/api.ts`: adds `unlockPacks(req)`, which calls `request("POST", "/api/packs", null, req)`.
- `README.md`: new "Prompt packs" subsection after "Answer drafting".
- Tests: `src/lib/packs/packs.test.ts` (new), `src/lib/packs/unlock.test.ts` (new), `src/app/api/packs/route.test.ts` (new), `src/lib/client/api.test.ts` (one new `calls` row plus an `unlockPacks` describe), `src/lib/game/server-only-boundary.test.ts` (two `SERVER_ONLY_MODULES` entries, `packListImporters` with its table, the source-tree assertion, the client-safe pack module checks), and `src/lib/game/errors.test.ts` (`designStatus` entry).

## Deviation to note

`getPack` takes an optional second argument, `packs: readonly PromptPack[] = PROMPT_PACKS`. The ticket requires the `getPack` test to run over a fixture list because `PROMPT_PACKS` is empty, and this argument is the seam that allows it. The call `getPack(id)` still behaves as design/M4.md Contracts says. Review may judge whether this additive parameter is acceptable.

## Tests run

- All runs on the tip, in the task checkout:
  - `npx vitest run src/lib/packs src/app/api/packs`: 3 files, 50 tests, all passed.
  - Together with `server-only-boundary`, `errors`, and `api` tests (before the last two test-only edits): 6 files, 172 tests, all passed.
  - `npm test` (full suite): 47 files, 1638 passed, 63 skipped (pre-existing skips), 0 failed.
- Invariants the tests encode:
  - The unset/blank env check runs before the compare.
  - Both sides are trimmed.
  - Byte length is checked before `timingSafeEqual`, so a multi-byte password never raises a `RangeError`.
  - A match returns `deps.packs` in full and in list order.
  - `getPacksDeps` reads the env on every call and returns `PROMPT_PACKS` itself.
  - The route returns 200, 400, 403, or 503, always with `no-store`. It is stateless: two right calls both get 200.
  - Every pack rule from design/M4.md is checked, with one failing fixture per rule.
  - No module outside `src/lib/packs/` and `src/app/api/packs/` imports the pack list or the unlock module, client or server.
  - `types.ts` stays client-safe, and `schemas.ts` reaches the packs only through `types`.
- Acceptance specs added or edited: none. No criterion names one.

## Pre-existing tests edited

- `src/lib/game/errors.test.ts:designStatus`: gained `packs_unavailable: 503`. The ticket's Existing-tests rule allows this: "any test that pins the whole error-code set takes the new member".
- `src/lib/game/server-only-boundary.test.ts`: `SERVER_ONLY_MODULES` gained `src/lib/packs/index` and `src/lib/packs/unlock`. The ticket's Scope calls for this. No existing assertion or row changed; the new describes and helpers are additions.
- `src/lib/client/api.test.ts`: the `calls` table gained an `unlockPacks` row, per the ticket's Scope. No existing row changed.

## Doc claims

All in `README.md`, "Prompt packs":

- "`POST /api/packs` takes the pack password in its body and returns the ready-made prompt packs." Source: `src/app/api/packs/route.ts:POST` and `UnlockPacksRequestSchema`.
- "It needs `PACKS_PASSWORD`, a server-only variable: never give it a `NEXT_PUBLIC_` name, which would ship it to the browser." Source: `src/lib/packs/unlock.ts:getPacksDeps` reads only `process.env.PACKS_PASSWORD`, and the module starts with `import "server-only"`.
- "Without it, or with a blank value, the endpoint answers `packs_unavailable` (HTTP 503) whatever password is sent." Source: `unlock.ts:unlockPacks`, where the trimmed env value is checked before anything else, and `errors.ts:ERROR_STATUS`.
- "The server checks the password (trimmed on both sides) and answers a wrong one with `wrong_password` (HTTP 403); pack content reaches the browser only in the response to the right password." Source: `unlockPacks` trims both sides, and only the success path returns packs.
- "Every call checks again, with no rate limit." Source: `unlockPacks` keeps no state.

Code comments:

- `unlock.ts`: "Reads the server-only `PACKS_PASSWORD` on every call." Source: `getPacksDeps`.
- `unlock.ts`: "Stateless: every call checks the password again, with no counter or rate limit." Source: `unlockPacks`, which has no module state.
- `unlock.ts`: "timingSafeEqual throws a RangeError on buffers of different lengths." This is Node's documented behavior, and mutation U7 showed it.
- `index.ts`: "Exact id match: ids are lowercase, so a mixed-case id finds nothing." Source: `getPack` uses `===`, and `PACK_ID_PATTERN` is lowercase-only.
- `types.ts`: field comments copied from the design's Contracts. They state the bounds that `packs.test.ts` enforces.
- `server-only-boundary.test.ts`: "\"src/lib/packs\" is the directory form of the index import." and "The table rows above hold pack imports in string sources, so this file is skipped."

## Pinned outputs

None.

## Mutation checks

How they ran:
- The checks ran in the scratch checkout `mutate-SCH-051`, made with `checkout.sh scratch ... mutate-SCH-051 <branch> <branch>` at 8f102b4. The task tree was clean, so there was nothing to copy in. Provisioning was `npm ci` through run.sh. Codegen and acceptanceSetup are not set or not needed.
- A driver applied each break, ran the test file with `npx vitest run <file>`, then ran `git checkout -- <file>` and checked that the tree was clean, so breaks never stacked.
- `tree-record.sh` on the task checkout, before and after: empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times. The two records match.
- After the checks, the tip was amended with one README wording change only (09d4b8d). No code or test changed after the checks.
- Item lines come from `mutation-items.sh` run after the last code or test edit. Breaks that delete a line in the test file itself (K1, K6, K12, K19) shift vitest's reported line by one, so their failure at mutated line 151 is item line 152.

| item | break | failing assertion | alternative substituted |
|------|-------|-------------------|--------------------------|
| route.test.ts:19 (expectError status/body) | R4 route.ts catch: every error becomes `invalid_request` | route.test.ts:19 via :60, :68 | |
| route.test.ts:23 (error no-store) | R3 route.ts catch: rebuild the response without headers | route.test.ts:23 via :50/:60/:68 | |
| route.test.ts:35 test, on every right call | U16 unlock.ts: module flag throws on the 2nd unlock | route.test.ts:39 (2nd iteration) | stateful (rate-limited) unlock |
| route.test.ts:36 | I1 index.ts: `PROMPT_PACKS` gets one pack | route.test.ts:36 | |
| route.test.ts:39 | R1 route.ts: status 201 | route.test.ts:39 | |
| route.test.ts:40 | R2 route.ts: `Response.json` without no-store | route.test.ts:40 | |
| route.test.ts:45 row, not JSON | R5 route.ts: `schema.parse(await request.json())` (gives 500) | route.test.ts:50 (expectError, :19) | |
| route.test.ts:46 row, missing | S3 schemas.ts: `.default("")` on password | route.test.ts:50 | |
| route.test.ts:47 row, blank | S1 schemas.ts: drop `.min(1)` | route.test.ts:50 | |
| route.test.ts:48 row, over max | S2 schemas.ts: drop `.max` | route.test.ts:50 | |
| route.test.ts:53 test / :56 | S4 schemas.ts: `trimmedText(PASSWORD_MAX_LEN - 1)` | route.test.ts:56 | |
| route.test.ts:59 test | R6 route.ts: ignore `req.password`, pass the configured one | route.test.ts:60 (expectError, :19) | |
| route.test.ts:64 row, unset | U2 unlock.ts: `deps.password !== undefined && expected.length === 0` | route.test.ts:68 | |
| route.test.ts:65 row, blank | U3 unlock.ts: no trim of the env value | route.test.ts:68 | |
| api.test.ts calls row `unlockPacks` (request shape) | A1 api.ts: path `/api/pack` | api.test.ts:221 | |
| api.test.ts calls row `unlockPacks` (responses) | A2 api.ts: rewrite `data` to `{ packs: r.data.packs ?? [] }` | api.test.ts:244 | |
| api.test.ts:350 test / :352 | A3 api.ts:request drops `cache: "no-store"` | api.test.ts:352 | |
| api.test.ts:355 test / :356 row 403 | A4 errors.ts: drop `wrong_password` from ERROR_STATUS | api.test.ts:361 | |
| api.test.ts:357 row 503 | A5 errors.ts: drop `packs_unavailable` from ERROR_STATUS | api.test.ts:361 | |
| api.test.ts:361 | A4, A5 above | api.test.ts:361 | |
| errors.test.ts designStatus `packs_unavailable` (extra row) | E1 errors.ts: drop the key; E2: 500 | errors.test.ts:53 (E1), :59 (E2) | |
| boundary SERVER_ONLY row `src/lib/packs/index` | B3 index.ts: remove `import "server-only"` | boundary.test.ts:85 | |
| boundary SERVER_ONLY row `src/lib/packs/unlock` | B4 unlock.ts: remove `import "server-only"` | boundary.test.ts:85 | |
| boundary.test.ts:219, row "room route ... directory alias" | P1: drop `src/lib/packs` from PACK_LIST_MODULES | boundary.test.ts:219 | |
| boundary.test.ts:219, row "game module ... relative path" | P2: resolve only `@/` specifiers | boundary.test.ts:219 | alias-only resolution |
| boundary.test.ts:219, row "type-only import" | P3: strip `import type` lines before matching | boundary.test.ts:219 | value imports only |
| boundary.test.ts:219, row "re-exporting" | P4: strip `export` lines before matching | boundary.test.ts:219 | imports only |
| boundary.test.ts:219, row "client component" | P5b: only non-`"use client"` files checked | boundary.test.ts:219 | |
| boundary.test.ts:219, rows room route / game module / type-only / re-export (client-only narrowing) | P5: only `"use client"` files checked | boundary.test.ts:219 (5 rows) and :236 | narrowed to `"use client"` files |
| boundary.test.ts:219, row "packs-admin" lookalike | P6: `src/app/api/packs` without trailing slash | boundary.test.ts:219 | prefix without segment end |
| boundary.test.ts:219, rows "the packs route", "the packs route test" | P7: PACK_DIRS without `src/app/api/packs/` | boundary.test.ts:219 | |
| boundary.test.ts:219, row "a module under src/lib/packs" | P8: PACK_DIRS without `src/lib/packs/` | boundary.test.ts:219 | |
| boundary.test.ts:219, row "schemas importing only the pack types" | P9: flag any `src/lib/packs*` target | boundary.test.ts:219 | any packs module instead of the list modules |
| boundary.test.ts:230 test / :232 | B1: delete `src/app/api/packs/route.ts` | boundary.test.ts:232 | |
| boundary.test.ts:236 | B2: rename the test file, so the self-skip no longer finds itself | boundary-renamed.test.ts:236 | |
| boundary.test.ts:237 | SB1 schemas.ts: `import { PROMPT_PACKS } from "@/lib/packs"` | boundary.test.ts:237 | |
| boundary.test.ts:245 test / :248 | T6 types.ts: inline `Prompt` instead of importing it | boundary.test.ts:248 | |
| boundary.test.ts:249 | T3 types.ts: add `import "server-only"` | boundary.test.ts:249 | |
| boundary.test.ts:250 | T4 types.ts: add `import { inspect } from "node:util"` | boundary.test.ts:250 | |
| boundary.test.ts:251 | T5 types.ts: add `import { PROMPT_PACKS } from "./index"` | boundary.test.ts:255 (end of the :251 expect) | |
| boundary.test.ts:258 test / :263 | SB2 schemas.ts: add `import type { PacksDeps } from "@/lib/packs/unlock"` (SB1 also fails it) | boundary.test.ts:263 | |
| packs.test.ts:94 test / :95 | K20: name lower bound 10 | packs.test.ts:95 | |
| packs.test.ts:98 test / :99 | K4: `>= PACK_MAX_ENTRIES` | packs.test.ts:99 | |
| packs.test.ts:152, row blank prompt text | K1: delete the room prompt-schema check | packs.test.ts:152 | |
| packs.test.ts:152, row over PACK_MAX_ENTRIES | K3: drop the upper bound | packs.test.ts:152 | |
| packs.test.ts:152, row empty entry list | K2: drop the lower bound | packs.test.ts:152 | |
| packs.test.ts:152, row name and alias share a key | K5: compare entry names only | packs.test.ts:152 | names only, not aliases |
| packs.test.ts:152, row two aliases of different entries | K6: dedupe within each entry only (K5 also fails it) | packs.test.ts:152 | per-entry instead of per-prompt |
| packs.test.ts:152, row empty aliases key | K7: empty-aliases check returns false | packs.test.ts:152 | |
| packs.test.ts:152, row doubled inner space | K8: round-trip check disabled | packs.test.ts:152 | |
| packs.test.ts:152, row fewer than MAX_PROMPTS | K9: `> MAX_PROMPTS` only | packs.test.ts:152 | |
| packs.test.ts:152, row more than MAX_PROMPTS | K10: `< MAX_PROMPTS` only | packs.test.ts:152 | |
| packs.test.ts:152, row prompts equal after normalizeAnswer | K11: compare raw prompt text | packs.test.ts:152 | raw text instead of normalized |
| packs.test.ts:152, row uppercase id | T2 types.ts: PACK_ID_PATTERN with `/i` (K12 delete also fails it) | packs.test.ts:152 | case-insensitive ids |
| packs.test.ts:152, row trailing hyphen | T1 types.ts: `/^[a-z0-9-]+$/` (K12 also fails it) | packs.test.ts:152 | |
| packs.test.ts:152, row empty name | K13: drop the name lower bound | packs.test.ts:152 | |
| packs.test.ts:152, row name over 30 | K14: drop the name upper bound | packs.test.ts:152 | |
| packs.test.ts:152, row empty theme | K16: drop the theme lower bound | packs.test.ts:152 | |
| packs.test.ts:152, row theme over 80 | K17: drop the theme upper bound | packs.test.ts:152 | |
| packs.test.ts:152, row theme with a newline | K19: delete the one-line check | packs.test.ts:152 | |
| packs.test.ts:155 test / :157 | K15 (name `>= 30`) and K18 (theme `>= 80`) | packs.test.ts:157 | |
| packs.test.ts:166, row distinct ids | K21: uniqueness by `name` | packs.test.ts:166 | by name, not id |
| packs.test.ts:166, row duplicate id | K22: never report | packs.test.ts:166 | |
| packs.test.ts:171 test / :172 loop | I2 index.ts: ship a pack with id `Bad` | packs.test.ts:172 | |
| packs.test.ts:173 | I3 index.ts: ship two valid packs with the same id | packs.test.ts:173 | |
| packs.test.ts:185, row known id | I4 index.ts: `return packs[0]` | packs.test.ts:185 | |
| packs.test.ts:185, row unknown id | I5 index.ts: `find(...) ?? packs[0]` | packs.test.ts:185 | |
| packs.test.ts:185, row mixed case | I6 index.ts: compare lowercased | packs.test.ts:185 | case-insensitive lookup |
| unlock.test.ts:37, row unset + password sent | U2: env check only when defined | unlock.test.ts:37 | |
| unlock.test.ts:37, row unset + blank sent | U1: env check after compare (U2 also fails it) | unlock.test.ts:37 | compare before env check |
| unlock.test.ts:37, row empty + empty | U1: env check after compare | unlock.test.ts:37 | compare before env check |
| unlock.test.ts:37, row whitespace + same whitespace | U1 (U3 also fails it) | unlock.test.ts:37 | compare before env check |
| unlock.test.ts:37, row whitespace + blank | U3: no env trim (U1 also fails it) | unlock.test.ts:37 | |
| unlock.test.ts:45, row exact | U6: sort by id | unlock.test.ts:45 | sorted instead of list order |
| unlock.test.ts:45, row spaces around sent | U4: no trim of the sent password | unlock.test.ts:45 | |
| unlock.test.ts:45, row spaces around configured | U3: no env trim | unlock.test.ts:45 | |
| unlock.test.ts:55, row shorter | U9: catch only longer lengths (gives RangeError) | unlock.test.ts:55 | |
| unlock.test.ts:55, row longer | U8: catch only shorter lengths | unlock.test.ts:55 | |
| unlock.test.ts:55, row same length different bytes | U10: length check only, no compare | unlock.test.ts:55 | |
| unlock.test.ts:55, row same chars more bytes | U11: character-count length check | unlock.test.ts:55 | char count instead of UTF-8 bytes |
| unlock.test.ts:55, row same chars fewer bytes | U11 (U7, no length check, also fails it) | unlock.test.ts:55 | char count instead of UTF-8 bytes |
| unlock.test.ts:60 test / :62 | U12: read `PACKS_PASSWORD` at import | unlock.test.ts:62 | read at import |
| unlock.test.ts:65 | U13: cache the first deps | unlock.test.ts:65 | |
| unlock.test.ts:66 | U14: `packs: [...PROMPT_PACKS]` | unlock.test.ts:66 | |
| unlock.test.ts:69 test / :72 | U15: fall back to `NEXT_PUBLIC_PACKS_PASSWORD` | unlock.test.ts:72 | |

Removed or changed because of the checks:
- Deleted the unlock.test row "a multi-byte password" (right password). No realistic break fails it, because any encoding applied the same way to both sides still matches.
- Rewrote the route test "checks a password of exactly PASSWORD_MAX_LEN" into "accepts a password of exactly PASSWORD_MAX_LEN". Its first assertion would have caught the S4 break before its own line.
- One break survived and is not reported as a row: T7, `PACK_MAX_ENTRIES` set to 61. The fixtures are sized from the constant, and pinning the literal 60 would restate a literal. Rows K3 and K4 prove the bound check.

## Codegen, build, lint

- Codegen: not set.
- `npm run build`: passed. Run before the last test-only and README edits; `route.ts` and the lib code are unchanged since. `/api/packs` is listed as a dynamic route.
- `npm run lint` and `npm run typecheck`: zero issues, on the tip.
- `git diff --stat origin/main` lists only the files above. The tree is clean, with no tool-made changes.

## Invariant check

- No answer shown before the reveal: upheld. No UI changes.
- One server-side matching function: upheld. Matching is untouched. `packs.test.ts` uses `normalizeAnswer` only to validate packs in tests.
- Room password gates the room: upheld. No room read path changes. `/api/packs` loads no room state.
- Prompts stay hidden until played: upheld under the M4 pack exception. Pack content leaves the server only through `POST /api/packs` after the password. The `packListImporters` source-tree test proves no room route, `/api/rooms` builder, or `src/lib/game/*` module imports the pack list. `PROMPT_PACKS` is empty.

## Unverified assumptions added

None. `crypto.timingSafeEqual` runs for real in the tests, and the env is stubbed with `vi.stubEnv`, not faked.

## Out-of-scope findings

- The existing `resolveSpecifier` in `server-only-boundary.test.ts` does not map a directory import such as `@/lib/foo` to `src/lib/foo/index`. So `clientImportersOfServerOnly` would miss a `"use client"` file that imports a server-only `index` module by its directory form. No such module was listed before this change. This ticket's `packListImporters` handles the case through `PACK_LIST_MODULES`, but the generic client check still has the gap for `src/lib/packs/index`. The source-tree test for pack imports covers that path anyway.

## Verdict
verdict: needs_review
tip: 09d4b8da2858b4933c84bd1ff876edc43c57c1e8
