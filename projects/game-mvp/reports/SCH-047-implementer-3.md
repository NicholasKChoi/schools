# SCH-047 implementer report 3

- Ticket: SCH-047. Branch: sch-047-shared-e2e-helpers. Tip: 7ce5300 (full SHA below in the verdict). Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-047-shared-e2e-helpers
- This pass: origin/main had moved to 33a3bc6, which fixes the `merge-suggestions.spec.ts` failure report 2 raised. I rebased the single commit onto it. One conflict, in `e2e/merge-suggestions.spec.ts`: resolved by keeping `startRound` for setup and re-applying main's fix on top (the `send` helper, the suggestion-accept loop, the `corrections` return, the `SubmitAnswerResult` import, and the added `corrections` / `byName` assertions in "no pair for unrelated answers..."). Those assertions are main's own, copied verbatim.
- Own-commit check: skipped; the checkout had no `origin/sch-047-shared-e2e-helpers` ref.

## Files touched (against origin/main)
- e2e/helpers.ts (new): `PASSWORD`, `VIEWPORT_WIDTH`, `bearer`, `roomBody`, `createRoom`, `joinPlayer`, `advanceFromLobby`, `startRound`, `expectNoHorizontalOverflow`.
- e2e/answer-aliases.spec.ts, answer-correction-api.spec.ts, answer-correction.spec.ts, merge-suggestions.spec.ts: local PASSWORD, bearer, create-room and round setup replaced by helper imports; each keeps its own sends, state reads, and browser steps. `answer-correction.spec.ts` keeps its browser join local, because the page player joins between room creation and the API player's join, which `startRound` cannot express without a hook.
- e2e/long-text-wrap.spec.ts, room-page.spec.ts, draft-answers.spec.ts: local PASSWORD, VIEWPORT_WIDTH, bearer, and overflow check deleted; helper imports.
- e2e/draft-answers-form.spec.ts, draft-card-button.spec.ts: `"e2e-password"` literals use `PASSWORD`; draft-answers-form's local overflow check replaced by the helper.
- A grep of `e2e/` outside helpers.ts finds no `e2e-password`, local `bearer`, `VIEWPORT_WIDTH =`, or `expectNoHorizontalOverflow` definition.

## Tests
- `npm run lint`, `npm run typecheck`: clean. `npm run build`: passes. No codegen.
- `npm test`: 44 files passed, 1567 tests passed, 63 skipped.
- Acceptance, `npm run test:e2e` run once (after `npx playwright install chromium` through run.sh): 65 passed, 0 failed. No "no tests found" or duplicate-title error, so helpers.ts is not collected.
- Pre-existing tests edited: none by assertion. The `clientWidth` equality is added by the helper in `answer-aliases.spec.ts` "wraps a long unbroken entry name ..." (named in the ticket) and in `draft-answers-form.spec.ts` (same kind of local copy without the equality, found by the base-wide search). Helpers also assert 201/200 on join/advance where some specs ignored the status. Test names unchanged.

## Mutation checks
`mutation-items.sh . origin/main` prints no items: no test, row, or assertion is added or changed relative to main (the merge-suggestions assertions are identical to main's). Criterion 3 was mutation-checked in the previous pass (report 2) in scratch `mutate-SCH-047`, and `e2e/helpers.ts` is unchanged by this rebase:

| Break | Failed assertion |
|---|---|
| room-page.spec.ts: append a 600 px div after the password field is visible | e2e/helpers.ts:54 `scrollWidth <= clientWidth`, received 600 |
| helpers.ts: `VIEWPORT_WIDTH = 376` | e2e/helpers.ts:53 `clientWidth` toBe 376, received 375 |

Both were reset in the scratch, which has been removed. This pass ran no breaks and created no scratch. `tree-record.sh` on the task checkout (taken after the rebase, tree clean): empty status listing, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, identical to report 2's record because the tracked diff and untracked set are both empty.

## Doc claims
- `e2e/helpers.ts`: "Creates a room, joins one API player per name in order, and advances out of the lobby." (`startRound`: createRoom, joinPlayer per name, advanceFromLobby).

## Invariant check
Nothing under `src/` changed; helpers import only types. Upheld.

## Unverified assumptions
None added. The ticket's listed one (Playwright does not collect helpers.ts) held in the full run.

## Out-of-scope findings
None.

## Verdict
verdict: needs_review
tip: 7ce530090644a5397d3ce15894aade083a1cce6c
