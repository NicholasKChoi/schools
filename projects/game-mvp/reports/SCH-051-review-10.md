# SCH-051 review 10 (delta, text-only rework)

Range reviewed: `09d4b8da..fb0ec596`. The change touches README.md only (+2/-1).

## Required fix check

The Rework 1 fix was to replace README.md:89 with "...whatever password is sent, once the body holds one of 1 to 64 characters after trimming (anything else is `invalid_request`, HTTP 400)."

- The new text matches the required replacement verbatim. Only the line wrap differs.
- The fact the old sentence stated survives: without `PACKS_PASSWORD`, or with a blank value, the endpoint answers `packs_unavailable` (HTTP 503) whatever password is sent.
- Nothing else in the diff changed.

## New claim against the code

- `src/app/api/packs/route.ts:7-9` calls `parseBody(request, UnlockPacksRequestSchema)` before `unlockPacks`.
- `UnlockPacksRequestSchema` (`src/lib/game/schemas.ts:109-111`) is `password: trimmedText(PASSWORD_MAX_LEN)`.
  - `trimmedText` is `z.string().trim().min(1).max(max)` (`schemas.ts:16`).
  - `PASSWORD_MAX_LEN` is 64 (`limits.ts:11`).
  - A password of 1 to 64 characters after trimming therefore passes validation.
- `parseBody` (`src/app/api/rooms/http.ts:7-18`) throws `invalid_request` for a body that is not JSON. `schema.parse` throws on a body that fails the schema, and `errors.ts:73` maps that to `invalid_request`. `ERROR_STATUS` gives `invalid_request` 400 (`errors.ts:27`).
- `unlockPacks` (`src/lib/packs/unlock.ts:17-20`) trims `PACKS_PASSWORD` and throws `packs_unavailable` when the result is empty. That check comes before the password comparison, so the 503 holds whatever password is sent.
- The claim is true of the code. The parseBody ordering also explains why a malformed body gets 400 even when the pack password is unset.

## Blocking findings

None.

## Acceptance criteria and invariants

No change since the previous tip, which I reviewed in `SCH-051-review-8.md`. The delta touches no code, so no re-check was needed.

## Coverage

I read the diff and the route, `parseBody`, `UnlockPacksRequestSchema`, and `unlockPacks`. I did not re-run lint or tests, because the delta changes docs only.

## Verdict
verdict: APPROVE
tip: fb0ec5967175149a6976121161d2413a11b75680
