# SCH-008 review 8

Verdict: APPROVE
Branch: sch-008-client-api-session-storage, tip 3fab6c460db142695b7b26e1bef51baf0c202a7a (unchanged since review 6), base origin/main (93a2e02).
Mode: delta re-review of a tip review bounced (review 6). Rework 1 was a mutation-record-only rework: no commit, and `git diff 3fab6c4..HEAD` is empty. So I checked only that each Required fix landed in the newest implementer report (reports/SCH-008-implementer-7.md) and that the code those breaks ran against is the same as the reviewed code.

## Blocking findings

None.

## Required fixes check (Rework 1)

I checked every recorded break against the files at 3fab6c4 in the review scratch.

1. `request` calls `fetch` twice. **Landed.** Implementer-7 item 1 adds an extra `await fetch(path, { method })` before the real call (`src/lib/client/api.ts:47`). All 10 "request shape" rows fail at `api.test.ts:154` (`toHaveBeenCalledTimes(1)`, got 2). This is the assertion's own check. It runs first in the row, so no earlier assertion can catch the break instead.
2. `body: JSON.stringify(body ?? null)`. **Landed.** Implementer-7 item 2 makes this change at `api.ts:51`. The 3 GET rows fail at `api.test.ts:165` (`expected 'null' to be undefined`), and the POST rows still pass. Earlier assertions in those rows (path, method, Authorization) are unaffected by the break, so the failure is at 165.
3. `key()` ignores the room id. **Landed.** Implementer-7 item 3 makes `key()` return a constant at `session.ts:4`. "returns null for a room never saved" fails at `session.test.ts:27` (got the host session). "keeps separate entries per room and clears one only" fails at its first cross-room check, `session.test.ts:40` (got the player session), which is the "keeps separate entries" half.
4. `clearSession` uses `localStorage.clear()`. **Landed.** Implementer-7 item 4 makes this change at `session.ts:51`. Only "keeps separate entries per room and clears one only" fails, at `session.test.ts:44` (the other room's entry is `null`). This is the "clears one only" half.
5. Delete what no break can fail. **N/A.** Every break failed, so nothing was deleted.

The record was taken in a scratch of the unchanged tip, and the implementer recorded matching tree-record output before and after. No test or production file has changed since those breaks ran. Every item that review 6 found unrecorded now has a failing break on its own assertion. The items review 6 accepted from implementer-5 are still valid because their tests and code are unchanged.

Correction to review 6: its `session.test.ts` line numbers (261-264, 273-281, 283-294, 319-347) do not exist in the 112-line file. The correct locations are 25-28 ("never saved"), 37-45 ("separate entries / clears one only"), 83-111 (storage throws), and 47-58 (extras stripped). The implementer found the assertions by content, and the breaks above match them.

## Spec gaps

None.

## Acceptance criteria

The tip is unchanged, so review 6's verdicts stand. The two criteria whose record gaps blocked review 6 now pass on the record.

1. Exports, names, typecheck, lint, test: **pass** (review 6. Implementer-7 reran `npm run lint` and `npm test` clean, 156 passing).
2. (respec 1) Request-shape table: **pass**. The record gaps at `api.test.ts:154` and `:165` are closed (items 1 and 2).
3. 2xx data and ApiError mapping: **pass** (review 6).
4. (respec 1) network_error cases: **pass** (review 6).
5. State GET opts out of caching: **pass** (review 6).
6. Session table: **pass**. The "never saved", "separate entries", and "clears one only" breaks are now recorded (items 3 and 4). Review 6's note on the dead `"42"` row still applies.
7. Storage throws, extras stripped: **pass** (review 6).
8. (respec 1) Imports: **pass** (review 6. The import lines are unchanged at this tip).
9. No INVARIANTS.md regressions: **pass**.

## Invariants touched

No code changed, so review 6's analysis holds:
- Room password gates the room: holds.
- One server-side matching function: holds.
- Prompts stay hidden until played: holds.

## Bot reconciliation

REPO.md has no `reviewBot` block, so this section was skipped.

## Non-blocking notes

Review 6's notes still apply:
- the `createReq` cast in `api.test.ts:20-24`;
- the redundant `typeof value !== "object"` half of the guard in `session.ts:18`;
- the `localStorage` global on newer Node versions;
- the build needs network access to Google Fonts.

## Coverage

- Read at 3fab6c4: `src/lib/client/api.ts`, `src/lib/client/session.ts`, `src/lib/client/session.test.ts`, and `src/lib/client/api.test.ts:1-175` (the request-shape table).
- Confirmed the empty delta: the scratch HEAD is 3fab6c4, the same as the tip review 6 reviewed.
- Not rerun: lint, typecheck, and tests. The code and tests are byte-identical to review 6, which ran them clean, and implementer-7 reran them clean.
- UI inspection: not run, because no UI changed.
- No LSP tool was available.
