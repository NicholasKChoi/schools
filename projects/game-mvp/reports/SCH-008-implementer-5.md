# SCH-008 implementer report 5

Status: needs_review
Ticket: SCH-008. Branch: sch-008-client-api-session-storage. Tip: 3fab6c460db142695b7b26e1bef51baf0c202a7a (one commit on 93a2e02).
Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-008-client-api-session-storage

## Files
- src/lib/client/api.ts: ClientErrorCode, ApiResult, createRoom/joinRoom/fetchRoomState/submitAnswer/advanceRoom over one shared `request` helper; zod error-body schema (`z.enum` of `Object.keys(ERROR_STATUS)`); `cache: "no-store"`; never rejects.
- src/lib/client/session.ts: loadSession/saveSession/clearSession over localStorage, key `schools:session:<roomId lowercased>`, hand-checked shapes, all wrapped in try/catch.
- src/lib/client/api.test.ts, src/lib/client/session.test.ts: unit tests (jsdom, stubbed fetch / jsdom localStorage).

## Tests
`npm test`: 7 files, 156 tests pass (full suite); lint (eslint) clean; `npm run typecheck` (next typegen + tsc) clean; `npm run build` passes (first attempt failed only because the sandbox blocked fonts.googleapis.com; rerun with that host allowed passed). codegen is unset in REPO.md. No acceptance spec added.
Invariants encoded: wrong path/method/body/content type/auth header fails the request-shape table (10 rows, incl. encoded `a/b c` room id); no-store cache mode on state GET; ApiError mapping keeps HTTP status and code (409, 503); every non-wire-shape body gives status 0 network_error with non-empty message; session key lowercasing, per-room isolation, invalid-entry removal, extra-field stripping, storage-throws safety.

## Pre-existing tests edited
None.

## Doc claims
No doc comments added. Two code comments in session.ts: "Storage disabled or full: the session just does not persist." (saveSession catch) and "Storage disabled: nothing to clear." (clearSession catch); both match the empty catch bodies.

## Pinned outputs
None.

## Mutation checks
Run in scratch `mutate-sch-008` (task branch, provisioned with `npm ci`; no codegen needed). tree-record.sh of the task checkout before the scratch and after removal: identical (clean status listing, hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f). Each break was applied, test file run, confirmed failing on the item's own rows, then reset with `git checkout -- <file>` and `git diff --exit-code`.
api.ts breaks (against api.test.ts), all failed their own rows:
- drop `cache: "no-store"` -> "opts a state GET out of HTTP caching"
- drop `encodeURIComponent` -> both reserved-character rows
- never send Authorization -> all 7 authenticated rows
- send Authorization on create/join (rejected alternative: header on every call) -> createRoom, joinRoom rows
- drop Content-Type -> POST rows; always POST -> the 3 GET rows; drop body -> POST rows
- wrong path for state, advance, answer, join, create -> that wrapper's own rows only
- create body includes `token` -> createRoom row
- `code` enum replaced by `z.string()` (rejected alternative: accept any string) -> unknown-code and `toString` rows; `code` check by `c in ERROR_STATUS` (rejected inherited-name alternative) -> `toString` row only
- `message` as `z.any()` -> non-string message row
- status 0 instead of HTTP status; error replaced by network_error (rejected alternative, server code replaced) -> 409/503/extra-keys rows
- `res.ok` ignored (non-2xx resolves ok true) -> every non-2xx row
- `data: {}` instead of parsed body -> every 2xx row
- json failure on 2xx swallowed to null -> "a 2xx non-JSON body" row
- fetch rejection rethrown -> rejected-fetch and non-JSON rows
- empty network message -> all network_error rows
- unparseable error body mapped to status plus `internal` -> all not-the-shape rows
- strict objects in the error schema -> "ignores unknown extra keys"
session.ts breaks (against session.test.ts), all failed their own rows: key not lowercased; prefix changed; invalid entry not removed (all invalid rows); clearSession no-op; whole parsed object returned for host and for player (extras leak, two breaks); empty token / playerId allowed; non-string token allowed via truthiness; unknown role treated as host (rejected alternative: default role); player without playerId accepted; null guard removed (null row); JSON.parse unguarded; loadSession, saveSession, clearSession without catch (one break each); saveSession no-op.
Deleted for lack of a failing break: session row "a number" (`"42"`): destructuring a number yields no `token`, so the result is null and the entry removed by the token check whatever the object guard does; no break reaches it. The ticket named `"42"`; the `"null"` row covers the non-object guard. Also deleted the standalone "sends none of the session in create and join bodies" test: the table's `toEqual` body check already fails on any added field (create-body-with-token break), so it added nothing.

## Invariant check
- Room password gates the room: state, answer, advance all send `Authorization: formatAuthHeader(session)` through the single helper; no read path without it.
- One server-side matching function / prompts hidden: modules pass answer text through, no normalization, no prompt list.
- Neither module imports `server-only`, a `node:` module, or `src/lib/store/`; they import only `@/lib/game/{auth-header,errors,schemas,types}` (types plus `formatAuthHeader` and `ERROR_STATUS`).

## Unverified assumptions added
None beyond the ticket's list (fake `fetch` rejects on network failure; `res.json()` rejects on non-JSON; storage may throw, stubbed via `Storage.prototype` spies).

## Out-of-scope findings
- `npm run build` needs network access to Google Fonts (`src/app/layout.tsx` next/font); fails offline or in a sandbox. Pre-existing.
- The createReq fixture in api.test.ts is cast (`as unknown as`) to the request type; it does not depend on the real schema shape.
