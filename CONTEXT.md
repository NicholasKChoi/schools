# Context

<!-- What is true of the code, whichever project touches it. Each project's purpose, decisions, and
     open questions live in its PROJECT.md. -->

## Component model

- **Web app** (`src/app/**`): a single Next.js 16 App Router app (React 19, TypeScript, Tailwind CSS 4
  via the Turbopack loader). `next.config.ts` enables `cacheComponents` and `partialPrefetching`.
  - Pages: the home page (`src/app/page.tsx`, create-room form in `src/components/create-room-form.tsx`)
    and the room page (`src/app/r/[roomId]/page.tsx`, rendered by `src/components/room/*`). Room views for
    host actions and the end of the game: `src/components/room/host-controls.tsx` (host advance, skip
    prompt, end game), `src/components/room/review-controls.tsx` (host reveal review),
    `src/components/room/player-list.tsx` (host removes a player), and `src/components/room/summary-view.tsx`
    (ended screen). `src/components/how-to-play.tsx` is the explainer on the home and room pages.
  - HTTP API (route handlers, no server actions): `src/app/api/rooms/route.ts` (create) and
    `src/app/api/rooms/[roomId]/{join,state,answer,advance,review,remove,skip,end}/route.ts`, sharing `src/app/api/rooms/http.ts`.
  - Game service (`src/lib/game/service.ts`, server-only): `createRoom`, `joinRoom`, `getRoomView`,
    `submitAnswer`, `advanceRoom`, `reviewRound`, `removePlayer`, `skipPrompt`, `endGameEarly`, `endRound`, over `GameDeps` (`store`, `now`).
  - Room store (`src/lib/store/*`, server-only): the `RoomStore` seam (`types.ts`), with Upstash Redis
    (`redis.ts`) and in-memory (`memory.ts`) implementations; `getRoomStore()` (`index.ts`) picks Redis
    when the store env is set, memory otherwise, and throws `store_unavailable` in production without it.
  - Client layer (`src/lib/client/*`): `api.ts` (HTTP calls), `session.ts` (session storage),
    `use-room-state.ts` (polls room state every `POLL_INTERVAL_MS`).
- **Static assets** (`public/**`).
- **Hosting**: Vercel (`.vercel/project.json`, project `schools`). `main` deploys to production;
  every pushed branch gets a preview deployment.

Product (README.md): a party drinking game — everyone answers the same prompt; anyone who names the
same thing as someone else got "schooled" and drinks.

## Key surfaces

<!-- Schemas, APIs, metrics, config keys, and other contracts. Exact names. -->

Game contracts under `src/lib/game/` (shared client/server: no `server-only`, `node:*`, or `"use client"`;
`eslint.config.mjs` enforces it per file, so a new server-only module there must import `server-only`):

Vitest aliases `server-only` to a stub, so no ordinary unit test sees a dropped marker or a client import. A
module that must stay server-only starts with `import "server-only"` and is listed in `SERVER_ONLY_MODULES` in
`src/lib/game/server-only-boundary.test.ts`, which checks the first statement and that no `"use client"` file
reaches it; `npm run build` catches a client import only when a route reaches it. A ticket proves the boundary
by adding the module to that list, never by a review-reads-the-diff criterion. Two tickets in one wave
that both add to the list conflict at the batch merge; the later one sets Depends on the earlier.
A client module that must import no server-only module is proven by a test that mocks `server-only` to throw, then
imports and renders the module; the criterion names that test, never "imports no server-only module" alone.

- `types.ts`: `GamePhase`, `Prompt`, `RoomDoc`, `PlayerRecord`, `Session`, `Viewer`, `RoomView`,
  `RoundView`, `RoundReveal`, `CreateRoomResponse` (`roomId`, `hostToken`), `JoinRoomResponse`
  (`playerId`, `token`); `RoomDoc.removedPlayerIds`, `RoomDoc.review`, `RoomDoc.drinks` (optional); `PlayerView.drinks` (required). `RoundReview` (host edits to one round's reveal); `RevealEntry.rejected`/`merged` (optional).
- `review.ts` (server-only): `applyReview`, `nextReview`, `roundDrinks` (host review of a reveal, and drinks per round); `ReviewRequestSchema` is in `schemas.ts`.
- `schemas.ts` (zod): `CreateRoomRequestSchema`, `JoinRoomRequestSchema`, `SubmitAnswerRequestSchema`,
  `AdvanceRequestSchema`, and `normalizeName`.
- `errors.ts`: `ErrorCode` (includes `player_removed` 403, `player_not_found` 404), `ERROR_STATUS` (code to HTTP status), `ApiError`
  (`{ error: { code, message } }`), `GameError`, `errorResponse`.
- `auth-header.ts`: `Authorization: Bearer <id>.<token>`, where `<id>` is `host` or a player id;
  `formatAuthHeader`, `parseAuthHeader`.
- `limits.ts`: `MAX_PLAYERS`, `ROOM_TTL_SECONDS`, `TIMER_OPTIONS`, `POLL_INTERVAL_MS`, id patterns, and
  the other limits.
- `normalize.ts` and `match.ts`: answer normalization and reveal grouping (`computeReveal`).
- `suggest.ts` (`suggestEntry`, server-only) and `fuzzy.ts` (`editDistance`, `maxEdits`, `isClose`, `ClosenessForm`; server-only; `maxEdits` and `isClose` take forms, and the edit allowance follows the shorter typed length): submit-time correction and closeness. `AnswerSuggestion` and `SubmitAnswerResult` are the types; `submitAnswer` now returns `SubmitAnswerResult`.
- Claude answer drafting: `POST /api/drafts` (`draftAnswers`, `DraftAnswersRequestSchema`), server-only modules `src/lib/draft/*`, and `DraftStore` in `src/lib/store/draft-store.ts`; env key `ANTHROPIC_API_KEY`.
- Prompt packs (M4): `POST /api/packs` (`UnlockPacksRequestSchema`; error codes `wrong_password`, `packs_unavailable` 503), server-only modules `src/lib/packs/*` (`PROMPT_PACKS`, `getPack`, `unlock.ts`) with client-safe `src/lib/packs/types.ts`; env key `PACKS_PASSWORD` (server-only).

HTTP endpoints (`src/app/api/rooms/**`), authorized with the Bearer header above (host or player):
`POST /api/rooms`, `POST /api/rooms/[roomId]/join`, `GET /api/rooms/[roomId]/state`,
`POST /api/rooms/[roomId]/answer`, `POST /api/rooms/[roomId]/advance`, `POST /api/rooms/[roomId]/review` (host review edits; `reviewRound`, `lockDrinks`),
`POST /api/rooms/[roomId]/remove` (host removes a player; `removePlayer`, `RemovePlayerRequestSchema`),
`POST /api/rooms/[roomId]/skip` (`skipPrompt`, `SkipRequestSchema`) and `POST /api/rooms/[roomId]/end` (`endGameEarly`, `EndRequestSchema`); `POST /api/rooms/[roomId]/end-round` (`endRound`, `EndRoundRequestSchema`) closes an answering round early for the host (Pencils down); `RoundState.discarded` marks a skipped or ended round whose answers are never revealed.

Room store (`src/lib/store/types.ts`): `RoomStore`. Env keys, read in `src/lib/store/index.ts`:
`KV_REST_API_URL` and `KV_REST_API_TOKEN`, or `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.

## Design docs

| Topic | Doc | Authoritative for |
|-------|-----|-------------------|
| Next.js version-specific APIs | `node_modules/next/dist/docs/` (per AGENTS.md) | Next.js 16 conventions and breaking changes |
| M1 game design | `projects/game-mvp/design/M1.md` (state dir) | room, round, reveal, store, and API design of M1 |
| M2 game design | `projects/game-mvp/design/M2.md` (state dir) | host review, drinks, and host controls of M2 |
| M3 game design | `projects/game-mvp/design/M3.md` (state dir) | aliases, submit correction, reveal merge suggestions, Claude answer drafting |
| M6 saved packs | `projects/game-mvp/design/M6.md` (state dir) | saved-pack storage (`localStorage` key `schools:packs`, `src/lib/client/saved-packs.ts`) and the create form's "Your packs" and "Save as pack" |
| M7 Pencils down | `projects/game-mvp/design/M7.md` (state dir) | the host ending an answering round early (`endRound`, `finalizeRound` force) |

## Out of scope

<!-- Non-goals for the whole repo, so reviewers can flag scope creep. A project's own non-goals go in
     its PROJECT.md. -->

- Accounts or sign-in; players are anonymous.
- AI or LLM answer matching.
