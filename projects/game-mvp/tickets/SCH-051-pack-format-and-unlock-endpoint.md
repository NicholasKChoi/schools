# SCH-051: Add the prompt pack format, the password-gated POST /api/packs, and the pack validation test

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M4
- **Priority**: high
- **Risk**: high
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 90 (types.ts ~15, index.ts ~10, unlock.ts ~35, route.ts ~20, schemas/errors/client api ~10; tests and docs excluded)
- **Depends on**: none
- **On merge**: CONTEXT.md Key surfaces: add the packs contracts (`src/lib/packs/*`, `POST /api/packs`, `PACKS_PASSWORD`, `UnlockPacksRequestSchema`, `packs_unavailable`)
- **Source**: design/M4.md Modules, Contracts, Behavior rules (`POST /api/packs`, packs data); plans/M4.md outline A; M4.2

## Context

M4 adds ready-made prompt packs that stay out of the browser until the host enters a pack password. This ticket builds the pack shape, the server-only pack list, the password gate (`POST /api/packs`, `PACKS_PASSWORD`), and the unit test every pack must pass. `PROMPT_PACKS` ships empty, so the route returns `{ packs: [] }` for a right password until the first pack ticket lands; no UI reaches it yet.

## Scope

New files (names exactly as design/M4.md Contracts):

- `src/lib/packs/types.ts` (new): client-safe (types and constants only, no `server-only` marker, no `node:*`). Exports `PACK_ID_PATTERN`, `PACK_MAX_ENTRIES`, and `PromptPack` (`id`, `name` 1..30 chars, `theme` 1..80 chars one line, `prompts: readonly Prompt[]` of exactly `MAX_PROMPTS`), using `Prompt` from `src/lib/game/types.ts`.
- `src/lib/packs/index.ts` (new): starts with `import "server-only"`. Exports `PROMPT_PACKS: readonly PromptPack[]` (empty in this ticket) and `getPack(id)` (`undefined` for an unknown id, mixed case included).
- `src/lib/packs/unlock.ts` (new): starts with `import "server-only"`. Exports `PacksDeps` (`password`, `packs`), `getPacksDeps()` (reads `process.env.PACKS_PASSWORD` and `PROMPT_PACKS` on every call; follow `src/lib/draft/deps.ts`), and `unlockPacks(deps, password)` returning `UnlockPacksResponse` or throwing `GameError`. Order: a `deps.password` that is unset or blank after trim throws `packs_unavailable` before any compare; then a UTF-8 byte-length mismatch between the trimmed sides throws `wrong_password` without comparing; then `crypto.timingSafeEqual` on the UTF-8 bytes of both trimmed sides; a mismatch throws `wrong_password`. A match returns every pack in `deps.packs`, in full and in order. Stateless: no counter, no cache, no rate limit. It imports nothing from `src/lib/draft/*` (no AI call).
- `src/app/api/packs/route.ts` (new): `POST` that does `parseBody(request, UnlockPacksRequestSchema)`, `unlockPacks(getPacksDeps(), req.password)`, `jsonResponse(res, 200)`, with `errorResponse` in the catch; follow `src/app/api/drafts/route.ts`. `jsonResponse` and `errorResponse` already set `Cache-Control: no-store` and map `ZodError` to 400 `invalid_request`.

Changed files:

- `src/lib/game/schemas.ts`: add `UnlockPacksRequestSchema` (`password: trimmedText(PASSWORD_MAX_LEN)`), `UnlockPacksRequest`, and `UnlockPacksResponse` (`{ packs: PromptPack[] }`, importing the type from `src/lib/packs/types.ts`). `PromptSchema` stays unexported and unchanged.
- `src/lib/game/errors.ts`: add `packs_unavailable` to `ErrorCode` and `ERROR_STATUS` (503). `wrong_password` (403) exists and is reused.
- `src/lib/client/api.ts`: add `unlockPacks(req)` as `request("POST", "/api/packs", null, req)`, returning `Promise<ApiResult<UnlockPacksResponse>>`.
- `src/lib/game/server-only-boundary.test.ts`: add `src/lib/packs/index` and `src/lib/packs/unlock` to `SERVER_ONLY_MODULES`. `types.ts` is not listed: it is client-safe by design. Add two checks, reusing the file's `MODULE_SPECIFIER`, `resolveSpecifier`, and `sourceFilesOnDisk` helpers and following the `clientImportersOfServerOnly` table and the "source tree" test:
  - a pack-import boundary: a pure function over `[file, source]` pairs that flags any file outside the new `src/lib/packs/` and `src/app/api/packs/` directories (the route and its test) that imports `src/lib/packs/index` or `src/lib/packs/unlock`, by any specifier form (`@/` alias or relative path, `import`, `import type`, or re-export), whether or not the file is `"use client"`. This covers room routes, the `/api/rooms` response builders, and `src/lib/game/*`, the places pack content must not reach. A table test of the function, plus an assertion that the source tree on disk has no such importer. (respec 2) `sourceFilesOnDisk()` also returns `server-only-boundary.test.ts`, whose table rows hold pack imports inside template-string sources; the source-tree assertion skips that one file (the table test still covers the function), and no other file.
  - the client-safe pack modules: the new `src/lib/packs/types.ts` has no `server-only` import, no `node:*` import, and no import of a module in `SERVER_ONLY_MODULES`; and the only `src/lib/packs/*` module `src/lib/game/schemas.ts` imports is `src/lib/packs/types`.
- `src/lib/game/errors.test.ts`: add `packs_unavailable: 503` to `designStatus` (a `Record<ErrorCode, number>`, so the typecheck fails without it); the "covers exactly the codes of the design" test and the `it.each(codes)` status and wire-body table then cover the new code.
- `README.md`: document `POST /api/packs` and the server-only `PACKS_PASSWORD` next to "Answer drafting" (never a `NEXT_PUBLIC_` name; unset or blank gives `packs_unavailable`, HTTP 503; the password is checked on the server and packs reach the browser only after it). No existing README statement becomes untrue (search of README for `packs`, `PACKS_PASSWORD`, `/api/packs` found none).

Tests (new unless noted; follow the named siblings):

- `src/lib/packs/packs.test.ts`: a `checkPack` checker that returns the list of broken rules for a pack, one failing fixture per rule below, and a loop over `PROMPT_PACKS` asserting each pack passes (a plain loop with no count guard; with `PROMPT_PACKS` empty it runs over nothing and the fixtures keep each rule proven). Rules, from design/M4.md "Per-prompt content rules": the prompt passes `CreateRoomRequestSchema.shape.prompts.element`; 1..`PACK_MAX_ENTRIES` entries; no two forms (names or aliases) in one prompt share a `normalizeAnswer` key; an entry with no aliases omits the `aliases` key; `parseAnswerLines(formatAnswerLines(answers))` deep-equals `answers` (catches a doubled inner space); exactly `MAX_PROMPTS` prompts per pack, distinct after `normalizeAnswer`; pack ids unique across `PROMPT_PACKS` and matching `PACK_ID_PATTERN`; `name` and `theme` length bounds and `theme` one line; and `getPack` returns the pack for a known id and `undefined` for an unknown or mixed-case id (using a fixture list, since `PROMPT_PACKS` is empty). The file does not import any `src/lib/draft/*` module.
- `src/lib/packs/unlock.test.ts` (new): `unlockPacks` and `getPacksDeps` (the latter reads the env on every call; use `vi.stubEnv`, following `src/lib/draft/deps.test.ts`).
- `src/app/api/packs/route.test.ts` (new): follows `src/app/api/drafts/route.test.ts` (`send`/`expectError` helpers, `ERROR_STATUS`), with `PACKS_PASSWORD` set through `vi.stubEnv`.
- `src/lib/client/api.test.ts`: one new row in the `calls` table for `unlockPacks`.

Existing tests: a search of the unit and acceptance tests for `ErrorCode`, `ERROR_STATUS`, and the sibling codes found one test that pins the whole error-code set, `src/lib/game/errors.test.ts` (`designStatus` and its exact-key-set test), which takes the new member as above. The others only index the set by code (for example `src/app/api/rooms/api.test.ts`, `src/app/api/drafts/route.test.ts`, the `ClientErrorCode` tables in the component tests), and the client's `ErrorBodySchema` derives its codes from `ERROR_STATUS`, so they need no edit. Rule: any test that pins the whole error-code set takes the new member; every other test keeps its expected values.

**Out of scope:** any pack content (`classics.ts`, `pop-culture.ts`, any `PROMPT_PACKS` entry, any count guard on `PROMPT_PACKS`); the picker UI, `loadPack`, and `create-room-form.tsx`; the `ConfirmAction` change; `e2e/prompt-packs.spec.ts` and `playwright.config.ts`; rate limiting of password guesses; changing `CreateRoomRequest`, `/api/rooms`, or matching; exporting `PromptSchema`.

## Diagrams

```mermaid
flowchart LR
  C[client unlockPacks] -- "POST {password}" --> R[route.ts POST]
  R -- parseBody --> S[UnlockPacksRequestSchema]
  R -- "req.password" --> U[unlockPacks]
  U -- reads --> E[(PACKS_PASSWORD env)]
  U -- reads --> P[PROMPT_PACKS server-only]
  U -- "packs, or GameError" --> R
  R -- "200 packs no-store, or 400/403/503" --> C
```

## Acceptance criteria

- [ ] `unlockPacks` called with an unset or blank (whitespace-only) `deps.password` throws `packs_unavailable` whatever password is passed, including a blank or matching one; a test fails if the env check runs after the compare.
- [ ] A right password returns every pack in `deps.packs`, in full and in order; the same password with surrounding spaces, on either side (env value or request), also unlocks, because both sides are trimmed.
- [ ] A wrong password throws `wrong_password`, both when its UTF-8 byte length differs from the configured one and when it has the same length but different bytes; a multi-byte (non-ASCII) password whose character count equals the configured one but whose byte length differs is `wrong_password` and does not throw a `RangeError` from `timingSafeEqual`.
- [ ] `getPacksDeps` reads `PACKS_PASSWORD` on every call, not at import, and returns `PROMPT_PACKS` as `packs`.
- [ ] `POST /api/packs` returns: 200 with `{ packs }` and `Cache-Control: no-store` for the right password; 400 `invalid_request` for a body that is not JSON, a missing or blank password, and a password over `PASSWORD_MAX_LEN` (accepting one of exactly `PASSWORD_MAX_LEN`); 403 `wrong_password`; 503 `packs_unavailable` when `PACKS_PASSWORD` is unset or blank. Error responses carry `no-store` and the `ApiError` body shape. A test calls it twice with the right password and gets 200 both times (stateless, no rate limit).
- [ ] (respec 1) `PROMPT_PACKS` is empty in this change, and a test of the route with the real list returns 200 with `packs` equal to `[]`.
- [ ] `checkPack` accepts a valid fixture pack and reports a failure for each of these fixtures, each broken in only that one way: a prompt that fails the room-create prompt rule (blank prompt text), an entry list over `PACK_MAX_ENTRIES`, an empty entry list, two forms in one prompt that share a `normalizeAnswer` key (a name and an alias, and two aliases of different entries), an entry whose `aliases` key is present but empty, an answer with a doubled inner space (round-trip fails), a pack with fewer or more than `MAX_PROMPTS` prompts, two prompts equal after `normalizeAnswer`, a duplicate pack id across a list, an id that fails `PACK_ID_PATTERN` (uppercase, trailing hyphen), and a `name` or `theme` outside its bounds or a `theme` with a newline. A test fails if any one rule check is deleted.
- [ ] The test loop over `PROMPT_PACKS` runs `checkPack` on every shipped pack, so a pack added later that breaks a rule fails `packs.test.ts`.
- [ ] `getPack` returns the pack for a known id and `undefined` for an unknown id and for a mixed-case form of a known id.
- [ ] `unlockPacks` (client wrapper) sends `POST /api/packs` with the typed body, no `Authorization` header, and `no-store`, via a new row in the `api.test.ts` `calls` table; a 403 response maps to `{ ok: false, error: { code: "wrong_password" } }` and a 503 `packs_unavailable` body parses (the code is in `ERROR_STATUS`).
- [ ] (respec 1) `src/lib/packs/index` and `src/lib/packs/unlock` are in `SERVER_ONLY_MODULES`, and `server-only-boundary.test.ts` passes: both start with `import "server-only"` and no `"use client"` file reaches them.
- [ ] (respec 1) Pack content reaches no module but the packs route: a test in `server-only-boundary.test.ts` fails when any file outside `src/lib/packs/` and `src/app/api/packs/` imports `src/lib/packs/index` or `src/lib/packs/unlock`, client or server alike. Its table covers an alias and a relative-path import, a type-only import, and a re-export from a server file (a room route, a `src/lib/game/*` module), and does not flag the packs route or a file under `src/lib/packs/`, nor a file that imports only `src/lib/packs/types`; a test fails if the check is narrowed to `"use client"` files only, and the source-tree assertion fails if `src/lib/game/schemas.ts` imports `PROMPT_PACKS`. (respec 2) The source-tree assertion passes with the table's pack-import rows present in `server-only-boundary.test.ts` (that file is the only one it skips), and still fails when any other file outside the allowed directories imports the pack list.
- [ ] (respec 1) `src/lib/packs/types.ts` stays client-safe and `src/lib/game/schemas.ts` reaches the packs only through it, so a client bundle importing `UnlockPacksResponse` does not pull in `PROMPT_PACKS`: a test in `server-only-boundary.test.ts` fails when `types.ts` gains a `server-only` import, a `node:*` import, or an import of a `SERVER_ONLY_MODULES` module, or when `schemas.ts` imports any `src/lib/packs/*` module other than `types`.
- [ ] The README documents `POST /api/packs` and `PACKS_PASSWORD` as server-only, and says unset gives `packs_unavailable`; no README sentence gives it a `NEXT_PUBLIC_` name.
- [ ] (respec 1) Lint, typecheck, and the unit suite pass; every pre-existing test keeps its assertions except `src/lib/game/errors.test.ts`, whose `designStatus` gains `packs_unavailable` at 503, so its exact-code-set test and status and wire-body table cover the new code.
- [ ] No INVARIANTS.md regressions: in particular no room payload, `/api/rooms` response, or matching function gains pack content (the pack-import boundary test above proves no module outside the packs route and `src/lib/packs/` imports the pack list).

## Open questions

none

## Re-spec 1 - 2026-11-28

- Underspecified: the ticket claimed no test pins the error-code set (`src/lib/game/errors.test.ts` does), kept a code-search criterion on pack content, and proved the pack secrecy and the client safety of `types.ts`/`schemas.ts` only by review or by a typecheck and build that cannot fail for them.
- Changed: Scope adds the `errors.test.ts` `designStatus` edit and two new checks in `server-only-boundary.test.ts` (a pack-import boundary over every file, client or server, and the client-safe `types.ts`/`schemas.ts` imports); the content-search clause and the build-based criteria are replaced by those tests.
- Branch work: none (no branch yet).

## Re-spec 2 - 2026-11-28

- Underspecified: the pack-import source-tree assertion would flag `server-only-boundary.test.ts` itself, whose table rows contain pack imports in string sources.
- Changed: Scope states the assertion skips that one file, and a criterion requires it to pass with the rows present while still catching any other importer.
- Branch work: none (no branch yet).

## Rework 1 - 2026-11-28 (review, text)

### Findings

- README.md:89-90: the sentence claims 503 whatever password is sent, but `parseBody` runs before `unlockPacks`, so a blank, missing, or over-64-character password gets 400 `invalid_request` first.

### Required fixes

- [x] README.md:89 - (text) Replace the sentence "Without it, or with a blank value, the endpoint answers `packs_unavailable` (HTTP 503) whatever password is sent." with exactly: "Without it, or with a blank value, the endpoint answers `packs_unavailable` (HTTP 503) whatever password is sent, once the body holds one of 1 to 64 characters after trimming (anything else is `invalid_request`, HTTP 400)."
