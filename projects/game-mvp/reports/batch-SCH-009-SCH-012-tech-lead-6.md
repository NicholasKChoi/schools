# Tech-lead gate: batch SCH-009-SCH-012

## Decision

**PASS - four draft PRs opened.** I found no blockers and no untested hotspots.

Each of the four tasks is independent and bases on `main` (origin/main 1d0cc1489ed5aec791ea4f6c72d7d444c13e15d5). Stack check: each branch's merge-base with origin/main is 1d0cc14, and each diff holds only its own task. None of the branches had a PR before this run. I pushed each one with push.sh (all new branches, no force) and opened it with `pr.sh create`. Every `pr.sh body` call printed "rewritten".

## PRs (all new)

### SCH-009: https://github.com/NicholasKChoi/schools/pull/10
- Base: main. Head pushed: bee635738ff1264d10addbe81ae40f4573dde3be.

## Merge risk
**high** - new concurrency (the Lua scripts decide concurrent joins, answers, and room-doc swaps) and an external side effect (writes to a shared Redis that a revert does not remove), plus new production env config.

## Review focus
- [`src/lib/store/redis.ts:53-62`](https://github.com/NicholasKChoi/schools/pull/10/files#diff-26cd7ca7cb503e71c6129d2a54cf835ae78465ceb97bae3c534363e8bc6a2d39R53-R62) - two phones joining at once could both pass a count or name check and let a 51st player or a duplicate name in, or a taken player id could claim the name before failing - check that every `HLEN`/`HEXISTS` check runs before either `HSET` - pinned by [`src/lib/store/room-store.contract.ts`: "admits exactly maxPlayers of three concurrent joins", "lets exactly one of two concurrent joins with one nameKey win", "returns id_taken for a used playerId and leaves the new nameKey free"](https://github.com/NicholasKChoi/schools/blob/1d0cc1489ed5aec791ea4f6c72d7d444c13e15d5/src/lib/store/room-store.contract.ts#L225-L291), run against Redis at [`src/lib/store/redis.test.ts`: `runRoomStoreContract`](https://github.com/NicholasKChoi/schools/pull/10/files#diff-b37135d72c96670ed86141fc3447a3151ee8c234e751dd79fb382542ccfdf6f7R252)
- [`src/lib/store/redis.ts:89-111`](https://github.com/NicholasKChoi/schools/pull/10/files#diff-26cd7ca7cb503e71c6129d2a54cf835ae78465ceb97bae3c534363e8bc6a2d39R89-R111) - the Upstash client JSON-parses returned strings, so without the text mark an answer typed as `123`, `true`, or `null` would come back as a number, boolean, or null and break matching and the reveal - check that the read scripts mark every field and value and `unmark` strips exactly one mark - pinned by [`src/lib/store/redis.test.ts`: "returns the answer %s as the exact text stored"](https://github.com/NicholasKChoi/schools/pull/10/files#diff-b37135d72c96670ed86141fc3447a3151ee8c234e751dd79fb382542ccfdf6f7R292-R300)
- [`src/lib/store/index.ts:28-51`](https://github.com/NicholasKChoi/schools/pull/10/files#diff-bf7ede4eab3ecf3e0d7202333967e18689173b6353949ce8ad1bab764cf0e551R28-R51) - a deployment without the store env that fell back to memory would give each function instance its own rooms, so joins and polls would randomly miss the room - check that production with no env throws on every call - pinned by [`src/lib/store/index.test.ts`: "in production with no env throws store_unavailable on every call and logs once"](https://github.com/NicholasKChoi/schools/pull/10/files#diff-a0c96e498f67e0ba374e7aadba952d8f16dcad702a9fe4b5196f99395831a17dR90-R104)

### SCH-010: https://github.com/NicholasKChoi/schools/pull/11
- Base: main. Head pushed: e8a8d002b669681ed29f616037fd68614a3f1ed9.

## Merge risk
**high** - security-relevant code: the password and session-token checks that decide who may join a room and read its state.

## Review focus
- [`src/lib/game/service.ts:64-88`](https://github.com/NicholasKChoi/schools/pull/11/files#diff-1969cdbeff6edb4ca39959047cb6deee991ff4d44004353c13c587302ce0362dR64-R88) - a session checked against the wrong hash (another room's host token, the host token as a player, a player id from another room) would let a phone without the room's password read the room - check that the host path verifies against `hostTokenHash` and the player path against that player's own `tokenHash` in this room - pinned by [`src/lib/game/service.test.ts`: "gives unauthorized for %s"](https://github.com/NicholasKChoi/schools/pull/11/files#diff-a87cf852718c5c4aad3bb3903fe2079ffbcb5f0b89179862e24acc37b1988163R364-R376)
- [`src/lib/game/service.ts:166-180`](https://github.com/NicholasKChoi/schools/pull/11/files#diff-1969cdbeff6edb4ca39959047cb6deee991ff4d44004353c13c587302ce0362dR166-R180) - passing more than the viewer's own answer into the view would show other players' answers before the reveal - check that `myAnswer` is only the viewer's and `answeredPlayerIds` holds ids only - pinned by [`src/lib/game/service.test.ts`: "gives answered ids in round order and only the viewer's own answer"](https://github.com/NicholasKChoi/schools/pull/11/files#diff-a87cf852718c5c4aad3bb3903fe2079ffbcb5f0b89179862e24acc37b1988163R455-R478)
- [`src/lib/game/service.ts:119-164`](https://github.com/NicholasKChoi/schools/pull/11/files#diff-1969cdbeff6edb4ca39959047cb6deee991ff4d44004353c13c587302ce0362dR119-R164) - checking the name before the password, or skipping the password on some path, would let a wrong password probe names or join - check the order ended -> password -> name -> store - pinned by [`src/lib/game/service.test.ts`: "%s gives %s" in joinRoom ordering](https://github.com/NicholasKChoi/schools/pull/11/files#diff-a87cf852718c5c4aad3bb3903fe2079ffbcb5f0b89179862e24acc37b1988163R177-R186)

### SCH-011: https://github.com/NicholasKChoi/schools/pull/12
- Base: main. Head pushed: 912e94382d6c0bc203acad85d9c5c6380c6c05af.

## Merge risk
**low** - none of the higher factors apply: a revert restores the starter page, it touches no API, schema, CLI, or runtime config, and tests pin the payload, validation, and submit flow.

## Review focus
No hotspots: a client form that builds its request with the shared schema; the payload, per-field errors, double-submit guard, and session-before-navigate order are each pinned by the form tests.

### SCH-012: https://github.com/NicholasKChoi/schools/pull/13
- Base: main. Head pushed: 34d29d5fdcb885bb825e347e7035e1bcf20edae1.

## Merge risk
**low** - none of the higher factors apply: a revert removes an unused client hook, it touches no API, schema, CLI, or config, and tests pin the cadence, ordering, and failure handling.

## Review focus
- [`src/lib/client/use-room-state.ts:74-92`](https://github.com/NicholasKChoi/schools/pull/13/files#diff-b0be811a2b64fa6f2b4a38bd3ff8ec8e944dd8ac1cbea55c7d69f215440ed414R74-R92) - a poll that started before an answer or advance settles afterwards with the older view, and if applied it would flip the phone back to the earlier phase until the next poll - check that `applyView` takes a new sequence number and `settle` ignores any lower one - pinned by [`src/lib/client/use-room-state.test.tsx`: "drops a poll success, keeping the applied view, offset, and deadline call"](https://github.com/NicholasKChoi/schools/pull/13/files#diff-eeacf6eb0c7c9e744b9ac468e5773c69c1249bc79bc1f677db369467e57a74ddR229-R247)

## What I reviewed

- Ranges: `origin/main...<branch>` for each of the four branches. The scratch was `tech-lead-SCH-009-SCH-012`.
- SCH-009 (3 commits): `.github/workflows/ci.yml`, `README.md`, `compose.redis-test.yaml`, `package.json`, `package-lock.json`, and `src/lib/store/{index,redis}.ts` with their tests. Reviewable LoC is +408/-1, counted without tests and the lockfile.
- SCH-010 (2 commits): `src/lib/game/service.ts` and its test. Reviewable LoC is +216/-0.
- SCH-011 (1 commit): `src/app/{page,layout}.tsx`, `src/components/create-room-form.tsx`, `src/lib/game/parse-answer-lines.ts`, `eslint.config.mjs`, and 5 deleted `public/*.svg` files (nothing references them any more), plus tests. Reviewable LoC is +340/-71.
- SCH-012 (3 commits): `src/lib/client/use-room-state.ts` and its tests. Reviewable LoC is +195/-0.
- I checked every file against all four invariants:
  - Password gating: tokens are verified against the room's own hashes, and the auth table pins it.
  - No answer before the reveal: the view input carries only `myAnswer` and answered ids, which is pinned.
  - Prompts hidden: the store reads one prompt index at a time, and the view test asserts no prompt or accepted-answer text leaks.
  - One matching function: no client or store code compares answers.
- Nothing answers an open question unilaterally. Nothing makes an irreversible schema change, removes anything the base still reads, or exposes a secret. The CI token is a fixed local test value for the SRH proxy container.
- Each Review focus test has assertions that fail if its logic breaks. Earlier gates recorded mutation runs for the Redis contract rows against a local Redis behind SRH (SCH-009 implementer report 12).
- No issue lines are needed: no ticket's Source names a `GitHub issue #<n>`.

## Non-blocking notes

- SCH-011 (#12): once merged on its own, the production home page replaces the starter with a form whose `POST /api/rooms` route and `/r/<id>` target do not exist on main yet. Pressing Create shows a request error until the route handlers and room page tickets merge. The ticket plans this as a build-before-routes step. Merging #12 together with those PRs avoids a broken production home page in between.
- SCH-009 (#10): with `NODE_ENV=production` on every Vercel deployment, previews and production return 503 on every store call until the Upstash integration env is set. This is by design. The owner must install the integration before the routes ship. The PR body's Preview checks say so.
- SCH-009 (#10), `src/lib/store/index.ts` `storeEnv`: the URL and token are chosen independently. A deployment with `KV_REST_API_URL` and only `UPSTASH_REDIS_REST_TOKEN` pairs one source's URL with the other's token. No current producer sets mixed names, since the integration sets both KV names, so this is a note only.
- SCH-009 (#10): the `Promise.race` timeout does not abort the underlying request, so a timed-out write may still land. The design documents this. A timed-out `createRoom` can leave an orphan room that expires after a day.
- SCH-012 (#13): `fetchRoomState` has no request timeout. A stalled mobile request keeps `inFlight` true, and polling waits until the browser gives up on it. This affects reliability only; it is not a blocker.
- SCH-009: the CI Redis job's first real run will be on PR #10. Review 13 asked for a CI log showing the Redis suite run with zero skipped. Check it before merge.
- Known follow-up, already in the backlog: the contract row "lists players by joinedAt" cannot catch an unsorted Redis store.
- The PR bodies place the attribution line before the `cf-stack` marker, so the footer stays last.
