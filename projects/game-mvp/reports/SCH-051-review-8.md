# SCH-051 review 8

- Branch: `sch-051-pack-format-and-unlock-endpoint`, tip `09d4b8da2858b4933c84bd1ff876edc43c57c1e8`, base `origin/main` (49bb4b4). Full review (first review of this ticket).
- Scratch: `review-sch-051-pack-format-and-unlock-endpoint`, provisioned with `npm ci`.
- Diff: 14 files, +572 (README.md, `src/app/api/packs/{route,route.test}.ts`, `src/lib/packs/{types,index,unlock,packs.test,unlock.test}.ts`, `src/lib/game/{schemas,errors,errors.test,server-only-boundary.test}.ts`, `src/lib/client/{api,api.test}.ts`).

## Blocking findings

- README.md:89-90 - contract (text) - The new sentence "Without it, or with a blank value, the endpoint answers `packs_unavailable` (HTTP 503) whatever password is sent." says more than the code does. `src/app/api/packs/route.ts:8` runs `parseBody(request, UnlockPacksRequestSchema)` before `getPacksDeps()`/`unlockPacks`, so with `PACKS_PASSWORD` unset a request whose password is blank, missing, or longer than `PASSWORD_MAX_LEN` (64) gets 400 `invalid_request`, not 503 (the route test's own 400 rows at `route.test.ts:45-48` show this order). An operator reading the README would expect any probe to return 503 when the variable is missing. Direction: replace that sentence with exactly:
  "Without it, or with a blank value, the endpoint answers `packs_unavailable` (HTTP 503) whatever password is sent, once the body holds one of 1 to 64 characters after trimming (anything else is `invalid_request`, HTTP 400)."
  Facts the replacement keeps: unset gives `packs_unavailable`; a blank value gives the same; the status is HTTP 503; the password sent does not matter for that answer. Fact corrected: it applies only to a body that passes the schema (`trimmedText(PASSWORD_MAX_LEN)`, `PASSWORD_MAX_LEN = 64` in `src/lib/game/limits.ts:11`); a non-JSON body and a schema failure both map to 400 `invalid_request` (`src/app/api/rooms/http.ts:14`, `errorResponse`'s ZodError mapping).

## Acceptance criteria

1. pass - `unlock.ts:17-20`: the trimmed env value is checked first; `unlock.test.ts:31-38` rows "empty, with an empty password sent" and "whitespace-only, with the same whitespace sent" return packs if the compare ran first (two empty buffers match), so the order is proven (mutation U1 recorded).
2. pass - `unlock.ts:28` returns `[...deps.packs]`; `unlock.test.ts:40-46` uses packs ordered zeta, alpha (a sort breaks it, U6), and trim rows on both sides (U3, U4).
3. pass - `unlock.ts:22-24` checks byte length before `timingSafeEqual`; `unlock.test.ts:48-56` covers shorter, longer, same-length, and the `abcd`/`abcé` pair both ways (U8-U11).
4. pass - `unlock.test.ts:60-67` stubs two values in sequence and asserts `packs` is `PROMPT_PACKS` by identity (U12-U14); `:69-73` rejects a `NEXT_PUBLIC_` fallback (U15).
5. pass - `route.test.ts`: 200 + no-store twice (`:35-42`, stateful break U16 fails the 2nd call), 400 rows (not JSON, missing, blank, over max), exactly max accepted (`:53-57`), 403, 503 unset/blank with the right password sent; `expectError` checks the `ApiError` shape and no-store.
6. pass - `route.test.ts:36` asserts `PROMPT_PACKS` equals `[]`, then the route returns `{ packs: [] }`; `index.ts:4` ships it empty.
7. pass - `packs.test.ts:101-153` one fixture per rule (all listed fixtures present), `:94-100` and `:155-158` valid and boundary packs; the recorded mutations K1-K22, T1, T2 each fail a row.
8. pass - `packs.test.ts:170-175` loops `checkPack` over `PROMPT_PACKS` and checks ids (I2, I3 recorded).
9. pass - `packs.test.ts:178-187` with a fixture list via `getPack(id, packs)` (I4-I6).
10. pass - `api.test.ts` `calls` row (path, method, body, no `Authorization` via the request-shape table), `:350-353` no-store, `:355-362` 403 and 503 bodies map to `{ ok: false, status, error }`.
11. pass - `SERVER_ONLY_MODULES` gains both modules; both files start with `import "server-only"`; the suite passes (run here, below).
12. pass - `packListImporters` table (`server-only-boundary.test.ts:156-221`) has alias, relative, type-only, re-export, client, lookalike-dir, and allowed rows; the source-tree test (`:230-238`) asserts the self file is the one skipped and that the rest has no importer (P1-P9, B1, B2, SB1 recorded).
13. pass - `server-only-boundary.test.ts:245-264` (T3-T6, SB1, SB2 recorded).
14. fail - README documents `POST /api/packs`, `PACKS_PASSWORD` as server-only, unset gives `packs_unavailable`, and no `NEXT_PUBLIC_` name; but one added sentence overstates the 503 case (blocking finding above).
15. pass - `npm run lint` and `npm run typecheck` clean here; the six touched test files pass here (171 tests); the implementer's full `npm test` passed (1638). Pre-existing test edits: `errors.test.ts` `designStatus` (allowed by the ticket's rule), plus the `SERVER_ONLY_MODULES` and `calls` rows the Scope prescribes; no existing assertion changed.
16. pass - see invariants below.

## Invariants touched

- No answer shown before the reveal: holds. No UI or `src/components/**` change.
- One server-side matching function: holds. `normalizeAnswer` is used only in `packs.test.ts` to validate pack data; no sameness decision between answers is added.
- Room password gates the room: holds. `/api/packs` loads no room state; no room route changes.
- Prompts stay hidden until played: holds under the M4 pack exception. Pack content leaves the server only in the 200 of `POST /api/packs` after the password; `packListImporters` over the source tree proves no file outside `src/lib/packs/` and `src/app/api/packs/` imports the list or unlock module (I confirmed by grep too: the only outside import of `src/lib/packs/*` is the type-only `schemas.ts:2` of `types`).

## Spec checklist

- Contracts: names match design/M4.md Contracts (`PromptPack`, `PACK_ID_PATTERN`, `PACK_MAX_ENTRIES`, `PROMPT_PACKS`, `getPack`, `PacksDeps`, `getPacksDeps`, `unlockPacks`, `UnlockPacks*`, `packs_unavailable` 503). CONTEXT.md Key surfaces gains them On merge.
- Scope: no pack content, picker, `loadPack`, `ConfirmAction`, e2e spec, or rate limit. Nothing in CONTEXT.md or PROJECT.md Out of scope is implemented.
- Open questions: none answered by an invented constant. `NAME_MAX_LEN` 30 and `THEME_MAX_LEN` 80 in `packs.test.ts` come from the design's `PromptPack` bounds; `PACK_MAX_ENTRIES` 60 is the owner's decision.
- Naming: fine.
- Game rules: no component change; no new route reads or writes a room; no room payload changes.

## Mutation record check

`mutation-items.sh` on `origin/main..tip` printed 47 items. Each one has a row in `SCH-051-implementer-7.md` whose failing line is its own: `route.test.ts` :19, :23, :35, :36, :39, :40, :53/:56, :59; `api.test.ts` :350/:352, :355-:357, :361; `server-only-boundary.test.ts` :219, :230/:232, :236, :237, :245/:248, :249, :250, :251 (reported at :255, the closing `.toEqual([])` of the same multi-line expect, lines 251-255), :258/:263; `packs.test.ts` :94/:95, :98/:99, :152, :155/:157, :166, :171, :173, :185; `unlock.test.ts` :37, :45, :55, :60/:62, :65, :66, :69/:72. The table rows the script does not print (route 400/503 rows, the `calls` row, the boundary and pack table rows) also have rows. No test or code changed after the record: the amend to 09d4b8d changed README wording only. Choice criteria have their rejected alternative (compare before env check, char count instead of bytes, case-insensitive lookup, client-only narrowing, alias-only resolution, raw prompt text).

## The implementer's flagged deviation: `getPack(id, packs = PROMPT_PACKS)`

Accepted. It is additive: `getPack(id)` keeps the design's signature and behavior, it closes no seam the design names (the later pack-by-id create still calls `getPack(id)`), and it is the least intrusive way to run the ticket's required fixture-list test while `PROMPT_PACKS` is empty (the alternative is a `vi.mock` of the module under test). Not a finding.

## Bot reconciliation

`REPO.md` has no `reviewBot` block; skipped.

## Conventions

- `route.ts` matches `src/app/api/drafts/route.ts:11-20` (parseBody, deps getter, jsonResponse 200, errorResponse in the catch).
- `getPacksDeps` matches `src/lib/draft/deps.ts:6-13` (server-only, env read inside the call, one-line doc).
- `route.test.ts` follows `src/app/api/drafts/route.test.ts:44-60` (`Sent`, `send`, `expectError` with `ERROR_STATUS`).
- `api.test.ts` adds a `calls` row per the exemplar, and its error table copies the `draftAnswers errors` describe at `api.test.ts:338-347`.
- `unlock.test.ts` `thrownCode` is the sync counterpart of `src/lib/draft/draft.test.ts:77` `codeOf`; fine.
- Tests use tables throughout; no three repeated blocks.

## Correctness

No wrong operator, ordering, or leak found. Env check before compare, byte-length guard before `timingSafeEqual`, both sides trimmed, response copied in order, no module state.

## Review checklist (REPO.md)

- Every diff: the route handler is a plain `POST(request: Request)` like its siblings; it reads no cookies, headers, or params, and POST handlers are not cached, so no Suspense or `"use cache"` question arises. No `"use client"` file is added or changed (`src/lib/client/api.ts` has no directive and adds type-only imports).
- App UI: no `src/app/**` page or `public/**` change; the route adds no game state and no answer matching.
- Shared code: no `next.config.ts` change.

## UI inspection

Not run: the diff changes no UI that renders in a browser.

## Non-blocking notes

- A `PACKS_PASSWORD` longer than 64 characters after trim can never be unlocked, since the request schema caps the sent password at `PASSWORD_MAX_LEN`. The design fixes the schema this way; a later ticket might document the limit next to `PACKS_PASSWORD` or reject such a value as `packs_unavailable`. BACKLOG candidate, not this ticket.
- `types.ts:10` comment "played in this order" has no consumer at this tip (the picker and `loadPack` come later); it is the design's wording and the code does not contradict it.
- The implementer's out-of-scope finding stands: `clientImportersOfServerOnly` does not resolve a directory import (`@/lib/packs`) to `src/lib/packs/index`. `packListImporters` covers that path for the pack modules, so nothing is unguarded today.

## Coverage

Read every changed file in full in the diff, plus `src/app/api/rooms/http.ts`, `src/app/api/drafts/route.ts`, `src/app/api/drafts/route.test.ts` (head), `src/lib/draft/deps.ts`, the rest of `server-only-boundary.test.ts` (helpers), and `api.test.ts` request-shape and responses tables. Ran `npm run lint`, `npm run typecheck`, and vitest on the six touched test files (171 passed) in the scratch. LSP not available. No `REVIEW.md`; LESSONS.md has no entries.

## Required fixes

- [ ] README.md:89 - (text) Replace the sentence "Without it, or with a blank value, the endpoint answers `packs_unavailable` (HTTP 503) whatever password is sent." with exactly:
  "Without it, or with a blank value, the endpoint answers `packs_unavailable` (HTTP 503) whatever password is sent, once the body holds one of 1 to 64 characters after trimming (anything else is `invalid_request`, HTTP 400)."

## Verdict
verdict: REQUEST_CHANGES
tip: 09d4b8da2858b4933c84bd1ff876edc43c57c1e8
text-only: yes
