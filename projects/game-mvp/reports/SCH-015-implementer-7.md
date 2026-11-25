# SCH-015 implementer report 7 (Rework 1)

- Ticket: SCH-015 (Rework 1 required fixes)
- Branch: sch-015-http-api-route-handlers
- Tip: a1ab7f46d0832c06b0d0443af7ef9e526d62c76e (one new commit on top of ce584349b0a4c1c51da2a1ef8573765a5711db50)
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-015-http-api-route-handlers
- Own-commit check: skipped. Before the call the checkout had no `origin/sch-015-http-api-route-handlers` ref, and `checkout.sh task` reused the checkout with the tip unchanged (ce58434).

## Required fixes

- [x] deps.test.ts breaks run and recorded (below). Both named lines fail under the named breaks, so the test needed no change.
- [x] errors.ts `jsonError` break run and recorded (below). api.test.ts:360 fails and :357 still passes, so the test needed no change.
- [x] The four handler imports now use `from "@/app/api/rooms/http"`.
- [x] lint, typecheck, build, and `npm test` are green (below).

## Files touched

- src/app/api/rooms/[roomId]/advance/route.ts: import `../../http` -> `@/app/api/rooms/http`
- src/app/api/rooms/[roomId]/answer/route.ts: same
- src/app/api/rooms/[roomId]/join/route.ts: same
- src/app/api/rooms/[roomId]/state/route.ts: same

`src/app/api/rooms/route.ts` still imports its sibling as `./http`. Review did not flag it, and the fix list names only the four handlers.

## Tests

- `npm test`: 27 files passed, 684 tests passed, 58 skipped, 0 failed.
- No test added or edited in this pass.

## Mutation checks

All breaks ran in the scratch `worktrees/mutate-SCH-015`, created with `checkout.sh scratch ... mutate-SCH-015 sch-015-http-api-route-handlers sch-015-http-api-route-handlers` at a1ab7f4. The task checkout was clean and committed, so nothing needed copying. Provisioning: `npm ci --cache $TMPDIR/npm-cache`. The default npm cache is read-only in the sandbox, so the cache was moved, and the install came from the lockfile as usual. There is no codegen and no acceptance setup. Each break was reset with `git checkout -- <file>` and then `git diff --exit-code` (clean) before the next one.

1. src/lib/game/deps.ts:7 `store: getRoomStore()` -> `store: { ...getRoomStore() }`. Command: `npx vitest run src/lib/game/deps.test.ts`. Result: "looks the store up on every call..." failed at deps.test.ts:26:21 (`expect(a.store).toBe(first)`, toBe identity). Reset.
2. src/lib/game/deps.ts:6-9: the store is cached at module level as `let cachedStore`. Each call still runs `getRoomStore()` but returns the first store it got (`cachedStore ??= fresh`). This is the rejected "cached at module level" alternative as a working implementation. Result: failed at deps.test.ts:27:21 (`expect(b.store).toBe(second)`), with :25 and :26 passing. Reset.
3. src/lib/game/deps.ts:7 `now: Date.now` -> `now: () => Date.now() + 1`. Result: "gives a now() that follows the clock" failed at deps.test.ts:35:19 (`expect(now()).toBe(1_800_000_000_000)`). Reset.
4. src/lib/game/deps.ts:7 `now: Date.now` -> `now: ((t) => () => t)(Date.now())`, a clock frozen at call time. Result: the same test failed at deps.test.ts:39:19 (`toBe(1_800_000_005_000)`), with :35 passing. Reset.
5. src/lib/game/errors.ts:55 (`jsonError`) `status: ERROR_STATUS[code]` -> `status: code === "store_unavailable" ? 500 : ERROR_STATUS[code]`. Command: `npx vitest run src/app/api/rooms/api.test.ts -t 503`. Result: all five rows "<route> returns 503 when the store is unavailable" (create, join, state, answer, advance) failed with `AssertionError: expected 500 to be 503` at api.test.ts:360:24. The body `toEqual` at :357 passed, since execution reached :360. Reset.

Tree record of the task checkout, taken before the scratch was created: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` (empty status listing).
Tree record after the scratch was removed: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` (empty status listing). It matches the record taken before.

## Codegen, build, lint

- codegen: not set in REPO.md.
- `npm run lint && npm run typecheck`: pass. eslint reported no issues, and `next typegen && tsc --noEmit` passed.
- `npm run build` with the store env (`KV_REST_API_*`, `UPSTASH_REDIS_REST_*`) unset: pass. Route table line for the state route: `└ ƒ /api/rooms/[roomId]/state`. All five API routes show as `ƒ` (Dynamic).
- `git diff --stat main`: no files outside the ticket changed in this pass.

## Doc claims

None added or changed.

## Invariant check

This pass changed import paths only. The handlers' behavior is byte-identical, so the password gate, the reveal secrecy, the prompt secrecy, and the single matching function all hold as review approved them.

## Unverified assumptions added

None.

## Out-of-scope findings

None.

## Status

needs_review
