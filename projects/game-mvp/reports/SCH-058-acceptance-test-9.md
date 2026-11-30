# SCH-058 acceptance-test 9

Tip reviewed: 08f3dbebefbe9d23fd16170ff7a78f86f95cf537. Tip after my work: ec248fd37e924eca1ef059f613df175ec8a38b59 (one commit adding one test file).

The diff added no acceptance spec. Unit and API tests (`api.test.ts` and others) already cover the `nextFishColor`, `fallbackFishColor`, `fishColorVar`, `playerColor`, stored-without-color and `makePlayers` criteria. I wrote browser-harness specs only for what runs through the real HTTP server: join sequence, removal, and the state route.

## Tests written (`e2e/fish-color-api.spec.ts`, Playwright API tests against the dev server)

- joins in sequence get colors 0 to 4 and the sixth wraps to 0: the join-sequence criterion. It asserts the exact `[0,1,2,3,4,0]` through the state route.
- a removed player's slot is not reused and the others keep their color: three joins, then the host removes the second through the remove route, then a fourth joins. It asserts that Ann and Cy keep 0 and 2 across the removal and the later join, and that the new player gets 3. This covers the removed-slot and color-unchanged criteria.

## Results

- Both new tests pass, along with the existing `e2e/room-page.spec.ts`: 3 passed. The harness ran: `npx playwright install chromium`, then Playwright with its own dev server.
- `npm run lint` and `npm run typecheck` pass.
- Not run: the full unit suite and the other e2e specs (out of scope for this gate).

## Mutation checks

The checks ran in the `mutate-SCH-058` scratch, provisioned with `npm ci` and `npx playwright install chromium`. The scratch held the committed spec. Each break was reset with `git checkout -- src` followed by `git diff --exit-code`.

1. `src/lib/game/service.ts:178`: the join count subtracts `doc.removedPlayerIds.length`, the realistic "removed slots are reused" alternative. The removal test failed on `Di: 3` versus `Di: 2`. The join-sequence test passed.
2. `src/lib/game/fish-color.ts:9`: modulus 4 instead of `FISH_COLORS`. The join-sequence test failed at index 4 (expected 4, received 1).
3. `src/lib/game/rules.ts:306`: the view color is the list index mod 5 instead of the stored color, the position-based alternative. The removal test failed on `Cy: 2` versus `Cy: 1`.
4. `src/lib/game/rules.ts:306`: the view color depends on the viewer (the fallback for player viewers). Both tests passed, because ids are random and the fallback can coincide. I deleted the per-viewer assertion (what Ann and Cy each see for Cy) and the variables only it used. No other assertion in the spec is unmatched.

Task checkout `tree-record.sh`, before: `?? e2e/fish-color-api.spec.ts`, hash `88c21f2f06693b562f0985a8dd35f5a2d40901cf`. After: empty listing, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. The two differ only because I edited the untracked spec after the first record (the break 4 deletion) and then committed it. Production files were never touched in the task checkout. The scratch was removed.

## Failures

None.

## Criteria not expressed in this harness

The unit-level criteria (pure functions, stored records without `color`, `makePlayers`) and the `rules.test.ts` secrets check are not browser or API observable. Their unit tests cover them.

## Verdict
verdict: PASS
tip: ec248fd37e924eca1ef059f613df175ec8a38b59
