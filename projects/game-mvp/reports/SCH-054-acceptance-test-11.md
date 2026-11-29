# SCH-054 acceptance-test 11

Branch `sch-054-pop-culture-pack`, reviewed tip bace791, now 50d4edf3f580648a080a32792705db5ea6cd347b (one test commit added).

## Tests written

New file `e2e/packs-pop-culture.spec.ts` (mirrors `e2e/packs-classics.spec.ts`; the existing specs only cover the unlocked ids and Classics, so Pop culture content was uncovered). Run with `PACKS_PASSWORD` set; skipped without it, like the Classics spec.

1. Name, theme (mentions movies, TV, music; one line) and the 7 prompt texts in order with set sizes 4,5,6,5,7,6,9 over `POST /api/packs`.
2. A wrong password returns 403 with no pack content (no "Beatles", no "pop-culture").
3. Boundary cases as fixed: Pete Best and Stuart Sutcliffe absent; each Spice nickname is an alias, never an entry; Gunther and Janice absent; Grandpa absent; no Cursed Child or Fantastic Beasts; Barry Nelson and David Niven absent, George Lazenby an entry; Rogue One and Solo absent.
4. The pack's prompts are accepted by `POST /api/rooms` as a new room's prompts.

## Results

Harness ran (`npx playwright install chromium`, then Playwright via `npm run test:e2e` in the task checkout, dev server on 3100).

- With `PACKS_PASSWORD=pk-secret`: `e2e/packs-api.spec.ts`, `e2e/packs-classics.spec.ts` (both edited by the diff) and `e2e/packs-pop-culture.spec.ts`: 15 passed, 1 skipped (the unset-password 503 test, by design).
- Without `PACKS_PASSWORD`: 6 passed, 10 skipped; the 503 `packs_unavailable` test passed.
- The edited specs assert `["classics", "pop-culture"]`, which holds.
- `npm run lint && npm run typecheck`: clean.
- Not run: the full e2e suite (the other specs touch nothing this diff changes).

## Mutation checks

Run in scratch `mutate-SCH-054` (task branch, with the new spec committed there), provisioned with `npm ci` and `npx playwright install chromium` through run.sh. Each break was reset with `git checkout -- src` plus `git diff --exit-code` (RESET_OK after every break). `tree-record.sh` on the task checkout before the scratch and after removing it: status `?? e2e/packs-pop-culture.spec.ts`, hash `41ec5165056dea25d9ddcb5034e2f71257442189`, identical.

Test 1 (`src/lib/packs/pop-culture.ts`):
- Theme "Movies and TV" fails `toMatch(/music/i)`; "TV and music" fails `/movies/i`; "Movies, television, and music" fails `/tv/i`; a `\n` inside the theme fails `not.toContain("\n")`; name "Pop Culture" fails `toBe("Pop culture")`.
- Rows: an extra entry added to each of the Beatles, Spice, Friends, Simpsons, Harry Potter and Star Wars lists, and to the Bond list. Each fails the `toEqual` on that row's count. Removing Ringo Starr (Beatles row) and George Lazenby (Bond row) fail it too.
- Prompt text renamed ("Name a Spice Girl of the nineties") fails the keyed text; Beatles and Spice texts swapped fails the order check.

Test 2 (`src/lib/packs/unlock.ts`):
- The password comparison replaced with `false` (wrong password returns the packs): fails `toBe(403)`.
- The wrong-password message made to contain "Beatles": fails `not.toContain("Beatles")`.
- The same message made to contain "pop-culture": fails `not.toContain("pop-culture")`.

Test 3 (each assertion, `pop-culture.ts`): alias "Pete Best" added; alias "Stuart Sutcliffe" added; each of the five Spice nicknames added as its own entry (fails `not.toContain` on entry texts, 5 breaks); each of the five nickname aliases dropped (fails `toContain` on forms, 5 breaks); aliases "Gunther", "Janice", "Grandpa", "Cursed Child", "Fantastic Beasts", "Barry Nelson", "David Niven", "Rogue One", "Solo" and "Solo: A Star Wars Story" added (each fails its own line); Lazenby's text changed to "G Lazenby" fails `texts(bonds)` `toContain`. Every one failed on its own assertion line.

Test 4: a prompt text of 2000 characters in the pack makes `POST /api/rooms` return 400, failing `toBe(201)` in the `createRoom` helper.

Stated choices: "Spice nickname is an alias, not an entry" was checked against the rejected alternative, nickname written as its own entry. "Set size per prompt, keyed by prompt text" was checked against renamed text and swapped order.

## Failures

None.

## Criteria not expressible in this harness

Owner-reviewed content (entries most common first, every alias a form a player really types, no member written as two entries) has no test, as the ticket says.

## Verdict
verdict: PASS
tip: 50d4edf3f580648a080a32792705db5ea6cd347b
