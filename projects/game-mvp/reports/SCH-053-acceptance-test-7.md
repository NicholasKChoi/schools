# SCH-053 acceptance-test 7

Branch `sch-053-classics-pack`, reviewed tip 1601907. My commit `47284784224c7529545c57aadbeb173e0b8e929c` is on top. Harness: Playwright (chromium, 375x667), `npx playwright install chromium` run, dev server on port 3100 booted by playwright.config.ts with `PACKS_PASSWORD=e2e-packs` set in the environment. Nothing is left running.

## Tests written

New `e2e/packs-classics.spec.ts` (skipped when `PACKS_PASSWORD` is unset, as `packs-api.spec.ts` does):
- Unlocked list is exactly one pack `classics`, name `Classics`, non-empty theme, and the 7 prompt texts in order, each with the fixed entry count (8, 7, 50, 12, 7, 12, 7).
- A wrong password returns 403 and no pack content.
- Boundary cases through the response: Pluto, "Oceania" as an entry, District of Columbia, Puerto Rico, "DC" are absent from the forms, Indigo is an entry, Ophiuchus is absent.
- The returned prompts are accepted by `POST /api/rooms` (201).

Edited `e2e/packs-api.spec.ts`: the right-password test asserted `{ packs: [] }`, which the shipped list contradicts. It now asserts the ids equal `["classics"]` (pre-existing test pinning behavior the ticket changes). It would have failed with `PACKS_PASSWORD` set.

## Results

`e2e/packs-classics.spec.ts` plus `e2e/packs-api.spec.ts` with `PACKS_PASSWORD=e2e-packs`: 11 passed, 1 skipped (the unset-password 503 test, unchanged). `npm run lint && npm run typecheck`: clean.

## Mutation checks

All run in the `mutate-053` scratch (provisioned with `npm ci && npx playwright install chromium` through run.sh, test files copied in and committed there), each reset with `git checkout -- <file>` and `git diff --exit-code` (exit 0 each time). `tree-record.sh` of the task checkout before and after: identical, ` M e2e/packs-api.spec.ts`, `?? e2e/packs-classics.spec.ts`, hash `f8a65bdb95cc54ef26a33788d0850ea164532883`. Scratch removed.

| Break | Item it fails |
|---|---|
| `classics.ts` drop the Venus entry | list test: prompt/count `toEqual` |
| `classics.ts` add "Pluto" alias to Mars (count unchanged) | boundary test: not.toContain "pluto" |
| `classics.ts` Antarctica entry renamed Oceania (the realistic wrong boundary) | boundary: not.toContain "oceania" |
| `classics.ts` add "DC" alias to Washington | boundary: not.toContain "dc" |
| `classics.ts` add "District of Columbia" alias to Washington | boundary: not.toContain "district of columbia" |
| `classics.ts` add "Puerto Rico" alias to Texas | boundary: not.toContain "puerto rico" |
| `classics.ts` Indigo renamed Cyan (count unchanged) | boundary: toContain "Indigo" |
| `classics.ts` add "Ophiuchus" alias to Scorpio | boundary: not.toContain "ophiuchus" |
| `index.ts:4` `PROMPT_PACKS = []` | list test, packs-api right-password test, boundary and room-create tests fail |
| `classics.ts` theme `""` | theme `toBeGreaterThan(0)` |
| `classics.ts` name `Classic` | name `toBe("Classics")` |
| `classics.ts` first prompt text renamed | list test (texts `toEqual`) |
| `unlock.ts` password check replaced with `if (false)` | wrong-password test (403 expected, 200) and the existing 403 test |
| `classics.ts` 300-char alias on Mercury | room-create test: expected 201, received 400 |
| `unlock.ts` stop trimming the password | not failed: the route's request schema already trims, so the break is unreachable. This is the existing padded-password row, which I left untouched, so nothing of mine is unmatched. |

## Failures

None.

## Not expressible

Alias quality and "most common first" ordering are owner-reviewed (no test can judge them). In the default run (no `PACKS_PASSWORD`, as playwright.config.ts sets none) the pack specs skip, so they exercise the shipped list only when the variable is set.

## Verdict
verdict: PASS
tip: 47284784224c7529545c57aadbeb173e0b8e929c
