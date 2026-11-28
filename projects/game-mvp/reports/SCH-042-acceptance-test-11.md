# SCH-042 acceptance-test 11

Verdict: PASS. Branch sch-042-reveal-merge-suggestions, tests commit f58e1cedeb88e9b3cf0fdb500160fbd5889ef8d5 (on tip 03aac30). Harness (Playwright, in-memory store) ran. 6 new tests pass; full `npx playwright test e2e` 27 passed. `npm run lint` and `npm run typecheck` clean.

The ticket sets an acceptance spec out of scope, but a harness exists. The new spec covers what the unit tests cannot: the real HTTP boundary and the real host and player pages.

## Tests written (e2e/merge-suggestions.spec.ts)

1. Host state view lists a close unlisted pair (krillion/krillin) with raw groups a<b and both answers. Groups stay separate. Each player's state view has no `suggestions` key. Covers the pair, no-merge-by-closeness and player-hidden criteria.
2. No pair for unrelated answers (no key), and none when one answer is a listed form (name) and the other is close to it.
3. The review route's merge of the pair's groups removes `suggestions` (key absent, not empty) from the next host view, and the two answers group.
4. Four answers: after the host merges two other groups, the still-close pair stays in the host view with its raw group numbers. This catches the wrong `rawReveal` wiring.
5. Host page: the Merge and Ignore buttons are named with both answers. Ignore hides the row and sends nothing (server still lists the pair). The row returns after a reload. Merge removes the row and groups the answers on the server.
6. Player page for the same room shows no "Same answer?" section and no Merge button.

## Mutation checks

All ran in the `mutate-SCH-042` scratch (task checkout untouched). Provisioning: `npm ci --cache $TMPDIR/npm-cache` (run via run.sh) and the spec copied in and committed. Chromium was already installed under `$TMPDIR/pw`. Each break was reset with `git checkout -- src` and `git diff --exit-code` before the next one. The scratch was removed.

| Break (scratch) | Test, assertion that failed |
|---|---|
| rules.ts `viewReveal`: delete `delete reveal.suggestions;` | T1 player `"suggestions" in reveal` expected false |
| same, plus reveal-view.tsx: drop `isHost &&` | T6 "Same answer?" count expected 0, got 1 |
| rules.ts `hostSuggestions`: drop `input.viewer.role !== "host" \|\|` | T1 player assertion |
| match.ts `closePairs`: drop the `!head.listed` filter | T2 listed case (key present) |
| match.ts: `isClose(...)` replaced by `true \|\|` | T2 unrelated case (key present), T1, T3, T4, T5 |
| match.ts: `isClose` replaced by equality of normalized keys (rejected alternative: exact match) | T1, T3, T4, T5 |
| match.ts: grouping reuses a group when keys are close (rejected alternative: merge by closeness) | T1 `group` of Player1 expected not 0 |
| match.ts: pair `groups` emitted as `[b, a]` | T1 pair toEqual |
| match.ts: `answerOf` returns a placeholder | T1 answers, T5 |
| rules.ts: cluster check replaced by `true` | T3 `suggestions` key absent, T5 row count 0 after Merge |
| service.ts `buildView`: `rawReveal: reveal` (reviewed reveal) | T4 expected the pair, got undefined |
| merge-suggestions.tsx: Merge op sends `[g0, g0]` | T5 row still present after Merge |
| merge-suggestions.tsx: Ignore also sends the merge op | T5 server `suggestions` undefined after Ignore |
| merge-suggestions.tsx: Ignore persisted in localStorage | T5 row not visible after reload |
| merge-suggestions.tsx: Ignore is a no-op | T5 Merge button count expected 0 after Ignore |

I deleted three assertions that no break could fail on their own check, or that were redundant: `expect(a).not.toBeNull()`, `byName.Player0.schooled` false, and `reveal` not null in the player loop. T1's `b !== a` assertion is covered by the group-by-closeness break.

tree-record before (with the spec first written): `?? e2e/merge-suggestions.spec.ts`, hash 87f192addc767b5bd008d767cf6e61d54a7c0ad4. After: the same listing, hash a12cc7789cbb68e6c77509fdf56862481883d5c6. The hash differs only because I removed the three assertions from the spec file after the first record. No tracked file changed, and the scratch was the only place breaks ran.

## Failures

None. Existing e2e (answer-aliases, room-page) still pass.

## Not expressible in this harness

- The reject-filter and the review-for-another-round rule are reachable through the review route, but I did not write e2e tests for them. The unit tests in rules.test.ts and service.test.ts cover them. Not mutation-checked here.
- Busy-state button disabling (Merge disabled, Ignore enabled in flight): too fast to observe reliably. Left to the component tests.
- Cross-round Ignore reset: the harness plays a single round. Left to the `RevealView` component test.
