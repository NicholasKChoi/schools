# Tech-lead gate: batch SCH-015-SCH-016

## Decision

PASS. No blockers and no untested hotspots. Opened two draft PRs, both new, both based on `main`. The two branches are independent and are not a stack.

| task | PR | base | kind | head pushed |
|------|----|------|------|-------------|
| SCH-015 | https://github.com/NicholasKChoi/schools/pull/17 | main | new | 686d519b701b3218c86aa549af382c070988ecc5 |
| SCH-016 | https://github.com/NicholasKChoi/schools/pull/18 | main | new | 036f7ab1b9ab052d4f0573c166d3ac09b2d46d18 |

Titles set by pr.sh: `feat: Add the HTTP API route handlers and getGameDeps` (#17), `feat: Add the room screen: route page, join form, lobby, player list, ended screen` (#18). Neither ticket's Source names a `GitHub issue #<n>`, so neither body has a Fixes or Refs line. Neither PR has an open PR in its dependency stack because every dependency is integrated, so each stack footer lists only that PR.

### #17 (SCH-015)

## Merge risk
**high** - security-relevant code: these handlers are the HTTP edge of the room-password gate and of answer/prompt secrecy, and they open public unauthenticated create and join endpoints.

## Review focus
- [`src/app/api/rooms/[roomId]/state/route.ts:12-15`](https://github.com/NicholasKChoi/schools/pull/17/files#diff-93db738b9ffa1254491825680dbdbf9efdc63e5347deba446def93ae607ce672R12-R15) - if a handler substituted a default session for a null header parse, or read the room before calling the service, a client without credentials could read room state (the answer and advance handlers have the same shape) - check that the parsed header goes to the service unchanged and nothing else touches the room - pinned by [`src/app/api/rooms/api.test.ts`: the password gate at the HTTP level, "%s with %s is 401 with no view"](https://github.com/NicholasKChoi/schools/pull/17/files#diff-88ebfde1f895e87ffefcba1141112b0b3270e7b426f5a9bf0478c5e73c6c2c18R213-R237)
- [`src/app/api/rooms/http.ts:7-18`](https://github.com/NicholasKChoi/schools/pull/17/files#diff-37fe3c6a56faa9cd494202782ecdd277d730ad08d6fe4d92e2e867d483df03d0R7-R18) - if body parsing moved after auth or the store lookup, a bad request would leak whether a room exists (404 vs 400) or fail with 503 instead of 400 - check that every POST handler calls `parseBody` before `parseAuthHeader` and `getGameDeps` - pinned by [`src/app/api/rooms/api.test.ts`: "%s gives 400 for an unknown room, an existing room, and no header"](https://github.com/NicholasKChoi/schools/pull/17/files#diff-88ebfde1f895e87ffefcba1141112b0b3270e7b426f5a9bf0478c5e73c6c2c18R173-R200)
- [`src/app/api/rooms/http.ts:20-25`](https://github.com/NicholasKChoi/schools/pull/17/files#diff-37fe3c6a56faa9cd494202782ecdd277d730ad08d6fe4d92e2e867d483df03d0R20-R25) - if a handler forwarded a store document or extended the view, a player would see other players' answers before the reveal, unplayed prompts, or credential hashes - check that handlers serialize the service's return value as is - pinned by [`src/app/api/rooms/api.test.ts`: "plays from create to ended without leaking secrets"](https://github.com/NicholasKChoi/schools/pull/17/files#diff-88ebfde1f895e87ffefcba1141112b0b3270e7b426f5a9bf0478c5e73c6c2c18R387-R462)

### #18 (SCH-016)

## Merge risk
**low** - client-only UI; a revert fully undoes it, it touches no API, schema, CLI, or config, and unit tests pin the screen's decisions.

## Review focus
- [`src/components/room/room-screen.tsx:86-94`](https://github.com/NicholasKChoi/schools/pull/18/files#diff-3994b961d9ef0206b36e9ed452697ad6a7463ce0ff6007c66714143cb301e861R86-R94) - clearing the stored session is the one destructive step: if a transient error (`network_error`, `store_unavailable`) were treated as terminal, a player mid-game would lose their session and could not rejoin under the same name, since there is no rejoin flow - check that only `unauthorized` and `room_not_found` reach `clearSession`, and only once - pinned by [`src/components/room/room-screen.test.tsx`: "on %s clears the session once, shows the next screen, and stops the hook" and "keeps the view and shows a banner on %s, until the error clears"](https://github.com/NicholasKChoi/schools/pull/18/files#diff-7b1c03fc7cf4bac98356415c2d2ce89fb77276ebcbe37096603bec57cc53c8e6R191-R240)

## Hotspot pinning (checked before opening)

- #17 state/answer/advance auth pass-through: api.test.ts:213-237 runs 3 routes x 6 bad credentials through the real service and asserts 401 `unauthorized` with no view (`expectError`). A default session or a room read before auth fails it.
- #17 body-before-auth order: api.test.ts:173-200 sends 12 bad bodies to an unknown room, an existing room, and with no header, and asserts 400 `invalid_request` for each. Moving auth or the lookup first gives 401 or 404 and fails it.
- #17 view passthrough: api.test.ts:387-462 does substring checks on every response body for hashes, unplayed prompts, accepted answers, and another player's answer while `answering` (lines 414-438).
- #18 session clear: room-screen.test.tsx:191-208 asserts `clearSession` is called exactly once with the id for each terminal code, and stays at one call over re-renders. Lines 224-248 assert `clearSession` is not called for `store_unavailable` or `network_error`.

## What I reviewed

- Base: `origin/main` 999f472c4f0325b397c17dec163d13b9af9f5f59. Both branches have this merge base.
- SCH-015: `999f472..686d519` (3 commits: ce58434, a1ab7f4, 686d519). 9 files, +648. Hand-written logic is +128 across 5 `route.ts`, `http.ts`, and `deps.ts`; the rest is tests (`api.test.ts` 463 lines, `deps.test.ts` 57 lines).
- SCH-016: `999f472..036f7ab` (2 commits: 36c9be1, 036f7ab). 10 files, +1038. Hand-written logic and markup is +377 across `page.tsx`, `room-screen.tsx`, `join-form.tsx`, `lobby-view.tsx`, and `player-list.tsx`; the rest is tests and the fixture.
- Checked against these invariants: Room password gates the room, No answer shown before the reveal, One server-side matching function, and Prompts stay hidden until played. Also checked against the M1 Safety and contracts section and the PROJECT.md Open questions.
- Also read: `errors.ts` (`errorResponse` maps ZodError to 400 and unknown errors to a generic 500), `auth-header.ts` (a null or malformed header gives `null`, which the service treats as unauthorized), `store/index.ts` (production without env throws `store_unavailable` per call), and the client `api.ts` paths, which match the new route paths.
- Client import chain (SCH-016): `schemas.ts`, `limits.ts`, `session.ts`, and `api.ts` carry no `server-only`. The files marked `server-only` are `auth.ts`, `rules.ts`, `match.ts`, `service.ts`, and `normalize.ts`, and none of them is imported by the new client files.
- Stack check: each branch's diff against `main` holds only its own task's commits. No PR existed for either branch before this run.

## Non-blocking notes

- SCH-015 `src/app/api/rooms/route.ts:5` imports `./http` relatively, while the other four handlers use `@/app/api/rooms/http` after the rework. This is style only.
- SCH-015 opens unauthenticated `POST /api/rooms` and `.../join` with no rate limiting. This follows the design and the ticket's Out of scope, under the decision that players are non-malicious. Worth a BACKLOG entry before a public launch.
- SCH-016 `room-screen.tsx:51` has an eslint-disable for `react-hooks/set-state-in-effect`, with a reason comment. This is deliberate: it avoids a hydration mismatch.
- The SCH-016 ticket's Rework 1 checklist boxes are still unchecked in the ticket file, though the later review (SCH-016-review-8) passed. This is bookkeeping only.

## Cleanup

Scratch `/home/choin/git/schools/.claude/code-factory/worktrees/tech-lead-SCH-015-SCH-016` removed after this report (see the handback for the result).
