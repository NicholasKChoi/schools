# Context

<!-- What is true of the code, whichever project touches it. Each project's purpose, decisions, and
     open questions live in its PROJECT.md. -->

## Component model

- **Web app** (`src/app/**`): a single Next.js 16 App Router app (React 19, TypeScript, Tailwind CSS 4
  via the Turbopack loader). Today it is still the Create Next App scaffold plus the shared game contracts (no routes or UI yet): one root layout
  (`src/app/layout.tsx`) and one page (`src/app/page.tsx`). `next.config.ts` enables
  `cacheComponents` and `partialPrefetching`. No API routes, server actions, data store, or
  multiplayer/session layer exist yet.
- **Static assets** (`public/**`).
- **Hosting**: Vercel (`.vercel/project.json`, project `schools`). `main` deploys to production;
  every pushed branch gets a preview deployment.

Product (README.md): a party drinking game — everyone answers the same prompt; anyone who names the
same thing as someone else got "schooled" and drinks.

## Key surfaces

<!-- Schemas, APIs, metrics, config keys, and other contracts. Exact names. -->

Game contracts under `src/lib/game/` (shared client/server: no `server-only`, `node:*`, or `"use client"`;
`eslint.config.mjs` enforces it per file, so a new server-only module there must import `server-only`):

- `types.ts`: `GamePhase`, `Prompt`, `RoomDoc`, `PlayerRecord`, `Session`, `Viewer`, `RoomView`,
  `RoundView`, `RoundReveal`, `CreateRoomResponse` (`roomId`, `hostToken`), `JoinRoomResponse`
  (`playerId`, `token`).
- `schemas.ts` (zod): `CreateRoomRequestSchema`, `JoinRoomRequestSchema`, `SubmitAnswerRequestSchema`,
  `AdvanceRequestSchema`, and `normalizeName`.
- `errors.ts`: `ErrorCode`, `ERROR_STATUS` (code to HTTP status), `ApiError`
  (`{ error: { code, message } }`), `GameError`, `errorResponse`.
- `auth-header.ts`: `Authorization: Bearer <id>.<token>`, where `<id>` is `host` or a player id;
  `formatAuthHeader`, `parseAuthHeader`.
- `limits.ts`: `MAX_PLAYERS`, `ROOM_TTL_SECONDS`, `TIMER_OPTIONS`, id patterns, and the other limits.

## Design docs

| Topic | Doc | Authoritative for |
|-------|-----|-------------------|
| Next.js version-specific APIs | `node_modules/next/dist/docs/` (per AGENTS.md) | Next.js 16 conventions and breaking changes |

## Out of scope

<!-- Non-goals for the whole repo, so reviewers can flag scope creep. A project's own non-goals go in
     its PROJECT.md. -->

- Accounts or sign-in; players are anonymous.
- AI or LLM answer matching.
