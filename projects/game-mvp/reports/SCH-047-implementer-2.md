# SCH-047 implementer report 2

- Ticket: SCH-047. Branch: sch-047-shared-e2e-helpers (from origin/main, which already holds SCH-045 and SCH-046 specs). Tip: c4b540e0e44b73582f7f6b583a53093d21eb42a3.
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-047-shared-e2e-helpers

## Files touched
- e2e/helpers.ts (new): `PASSWORD`, `VIEWPORT_WIDTH`, `bearer`, `roomBody`, `createRoom` (body `Pick<CreateRoomRequest,"prompts"> & Partial<CreateRoomRequest>`, defaults password and timer 60, asserts 201, returns `CreateRoomResponse`), `joinPlayer`, `advanceFromLobby`, `startRound` (create, join API players by name, advance), `expectNoHorizontalOverflow`.
- e2e/answer-correction-api.spec.ts: local `startedRound` now wraps `startRound` and adds only `send`/`stateOf`; `pageRound` uses `createRoom`, `joinPlayer`, `advanceFromLobby`; local PASSWORD, bearer deleted.
- e2e/merge-suggestions.spec.ts: `playRound` uses `startRound`; local PASSWORD, bearer, Player type deleted.
- e2e/answer-aliases.spec.ts: `playRound` uses `startRound`; local PASSWORD, `createBody`, `createRoom`, `bearer` deleted; rejected-body tests post `roomBody({ prompts })`, accepted tests use `createRoom`; the inline overflow check uses `expectNoHorizontalOverflow` (strengthening named in the ticket; the `wordBreak` assertion is unchanged).
- e2e/answer-correction.spec.ts: `startedRoom` uses `createRoom`, `joinPlayer`, `advanceFromLobby`. It keeps its browser join local, since the page player joins between room creation and the API player's join, which `startRound` cannot express without a hook.
- e2e/long-text-wrap.spec.ts: deleted local PASSWORD, VIEWPORT_WIDTH, bearer, `expectNoHorizontalOverflow`; uses `createRoom`, `joinPlayer`, `advanceFromLobby`.
- e2e/room-page.spec.ts: deleted local PASSWORD, VIEWPORT_WIDTH, `expectNoHorizontalOverflow`; its `createRoom` wraps the helper's and returns the room id.
- e2e/draft-answers.spec.ts: deleted VIEWPORT_WIDTH and local overflow check.
- e2e/draft-answers-form.spec.ts: deleted local overflow check (a copy without the `clientWidth` equality, so the helper strengthens it, like the aliases one); `"e2e-password"` literals use `PASSWORD`.
- e2e/draft-card-button.spec.ts: `"e2e-password"` literal uses `PASSWORD`.

## Tests
- `npm test`: 44 files, 1567 passed, 63 skipped.
- `npm run lint`: clean. `npm run typecheck`: clean. `npm run build`: passes. No codegen.
- Acceptance (`npm run test:e2e` once, after `npx playwright install chromium`): 64 passed, 1 failed. No "no tests found" or duplicate-title error, so helpers.ts is not collected.
- The failure is `e2e/merge-suggestions.spec.ts` "no pair for unrelated answers, and none for an answer close to a listed form": `listedView.reveal` is null (`TypeError` reading `entries`). It fails identically on the base (verified by running the spec with my changes stashed). The "krillin" answer is close to the listed "krillion", so the server returns a suggestion instead of storing it and the round never reveals. This is a pre-existing failure; I changed no assertion in it.
- Tests edited: none by assertion, except the strengthened overflow check in `answer-aliases.spec.ts` "wraps a long unbroken entry name ..." and in `draft-answers-form.spec.ts` (the same `clientWidth` equality added through the helper; same kind of change the ticket names for the aliases spec, found by the base-wide search). Helpers also assert 201/200 on join/advance where specs ignored the status before (`merge-suggestions`, `answer-aliases` advance; `answer-correction-api` pageRound join/advance); these only fail where a call would already have broken the test.
- Test names unchanged.

## Mutation checks
`mutation-items.sh` printed no items (no test, row, or assertion added; the changes are call-site moves). The ticket's criterion 3 was checked anyway, in scratch `mutate-SCH-047` (provisioned with `npm ci` and `npx playwright install chromium` via run.sh), with `e2e/room-page.spec.ts` as the user of the helper.

| Break | Failed assertion |
|---|---|
| room-page.spec.ts: append a 600 px div after the password field is visible | e2e/helpers.ts:54 `scrollWidth <= clientWidth`, received 600 |
| helpers.ts: `VIEWPORT_WIDTH = 376` | e2e/helpers.ts:53 `clientWidth` toBe 376, received 375 |

Each break was reset (`git checkout -- e2e`, `git diff --exit-code` clean). `tree-record.sh` hash on the task checkout before and after: `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, identical; status listing empty both times (taken after the commit). Scratch removed.

## Doc claims
- `e2e/helpers.ts`: "Creates a room, joins one API player per name in order, and advances out of the lobby." (`startRound`).

## Invariant check
Nothing under `src/` changed; helpers import only types. Upheld.

## Unverified assumptions
None added. The listed one (Playwright does not collect helpers.ts) held in the full run.

## Out-of-scope findings
- `e2e/merge-suggestions.spec.ts` "no pair for unrelated answers, and none for an answer close to a listed form" fails on main: the second `playRound` lists "krillion" and has a player type "krillin", which draws a correction suggestion (200, not stored), so the round never reveals. The test needs a spec fix (the owner's call).
- Process note: I used `git stash -u` once to run that spec at the base, and popped it at once; nothing was lost.

## Verdict
verdict: needs_spec
tip: c4b540e0e44b73582f7f6b583a53093d21eb42a3
reason: criterion 4 (full acceptance passes) cannot hold: merge-suggestions.spec.ts "no pair for unrelated answers, and none for an answer close to a listed form" already fails on the base, and the ticket allows no assertion change; the refactor itself is complete and otherwise green
