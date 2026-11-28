# SCH-046 implementer report

- Ticket SCH-046 (Bug), branch `sch-046-user-text-wraps-by-default`, tip `62af4aec456a42935a56fe5ee7fb7f8be77c1389`, base `origin/main` 6eb2456.
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-046-user-text-wraps-by-default`. One commit, not pushed.

## Files touched
- `src/app/globals.css`: `body` gets `overflow-wrap: anywhere;`.
- `src/components/room/round-view.tsx`: `AnswerForm` suggestion `<p>` drops `wrap-anywhere`.
- `e2e/long-text-wrap.spec.ts`: new spec. One test plays a room at 375 px with a `NAME_MAX_LEN` unbroken name and an `ANSWER_MAX_LEN` unbroken accepted answer, and checks no horizontal overflow in four states. Each state first asserts the long text is visible.
  - Lobby, with the name listed.
  - Open round showing the suggestion line (`<typo> -> <token>`).
  - Open round showing "Your answer: <token>".
  - Reveal, with the token heading and the name inside that heading's section.
  - It also asserts computed `overflow-wrap` is `anywhere` and `word-break` is `normal` on the suggestion and own-answer paragraphs.
- No other view needed a fix: no `nowrap` or `min-width` overflow showed up in lobby, round, or reveal.

## Tests
- `npm test`: 44 files, 1551 passed, 63 skipped, 0 failed (skips are pre-existing).
- Acceptance spec `e2e/long-text-wrap.spec.ts`. Command: `bash /home/choin/git/code-factory/scripts/run.sh <checkout> "npx playwright test e2e/long-text-wrap.spec.ts e2e/room-page.spec.ts --reporter=line"`, after `commands.acceptanceSetup`. Result: 2 passed, so the existing `room-page.spec.ts` lobby test passes unchanged.
- The spec encodes these invariants: user-entered text never widens the page past the viewport, and the wrap comes from the page default (computed style), not a per-element class.
- Pre-existing tests edited: none.
- Pinned outputs: none.

## Doc claims
None added. I added no comments.

## Bug regression at base
- Base SHA 6eb2456, scratch `regress-SCH-046` (removed afterwards). I copied the spec in and ran `npx playwright test e2e/long-text-wrap.spec.ts`.
- Result: 1 failed, at `e2e/long-text-wrap.spec.ts:18` (`expect(scrollWidth).toBeLessThanOrEqual(clientWidth)`, received 600, expected <= 375), called from line 64, which is the own-answer state ("Your answer: <token>").
- At the base the lobby and suggestion states pass the overflow check, because the suggestion paragraph still carries its own class there.
- Second reproduction: I deleted only the `globals.css` declaration on the branch. It fails at line 18, called from line 57 (the suggestion state; scrollWidth 527), which matches the criterion's "deleting the declaration reproduces the base".

## Mutation checks
These ran in the `mutate-SCH-046` scratch, provisioned with `npm ci` and `npx playwright install chromium` through run.sh. The scratch was removed afterwards.

The task checkout's `tree-record.sh` hash was `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` before and after, and the status listing was empty both times. Between the two records I edited the spec in the task checkout myself (the reveal-name locator) and amended it into the commit. The mutations never touched the task checkout.

Line numbers refer to the final spec file.

| Item | Break | Failing assertion |
|---|---|---|
| spec:17 clientWidth equals viewport | `playwright.config.ts` width 375 -> 400 | :17 |
| spec:18 scrollWidth <= clientWidth, lobby | `player-list.tsx` name span `wrap-normal text-8xl` | :18, called from :41 |
| spec:18, suggestion | `globals.css` declaration deleted (the base) | :18, called from :57 |
| spec:18, own answer | own `<p>` class `wrap-normal` | :18, called from :64 |
| spec:18, reveal | reveal heading `wrap-normal` | :18, called from :75 |
| spec:24 test | covered by the rows above | n/a |
| spec:32 created 201 | `timerSeconds: 61` | :32 |
| spec:39 waiting for host | wrong password filled | :39 |
| spec:40 name visible in lobby | `p.name.slice(1)` | :40 |
| spec:44 joined 201 | second join with `name: ""` | :44 |
| spec:50 started 200 | host bearer token "bad" | :50 |
| spec:56 suggestion visible | `suggestion.to.slice(1)` | :56 |
| spec:58 suggestion overflow-wrap | suggestion `<p>` `wrap-normal overflow-hidden`, so :57 passes | :58 |
| spec:59 suggestion word-break | `globals.css` `word-break: break-all`; this is the rejected alternative, `break-all` | :59 |
| spec:63 own visible | `myAnswer.slice(1)` | :63 |
| spec:65 own overflow-wrap | own `<p>` `wrap-normal overflow-hidden` | :65 |
| spec:66 own word-break | own `<p>` `break-all` | :66 |
| spec:72 answered 200 | `roundIndex: 5` | :72 |
| spec:73 heading visible | `heading.slice(1)` in `SchooledSection` | :73 |
| spec:75 name in the entry's section | `entry.name.slice(0, 0)` in `SchooledSection` | :75 |

The first run of the :75 break passed, because the original `getByText(LONG_NAME).first()` matched another element that shows the name. I narrowed the locator to the heading's section, and the break then failed at :75.

I deleted three assertions that no break could fail or that only restated literals (length checks on the constants, and the "waiting text gone" check).

## Clean
- Codegen: not set.
- Lint (`npm run lint` and `npm run typecheck`): zero issues.
- Build: passes.
- Diff stat against `origin/main`: 3 files (the spec, `globals.css`, `round-view.tsx`), no stray changes.

## Invariant check
All four listed invariants are upheld. The change moves no data and changes no matching or access rule. The reveal state is reached only after both answers are in.

## Unverified assumptions added
None.

## Out-of-scope findings
None. As the ticket says, `create-room-form.tsx` still carries `wrap-anywhere` on `errorText`, and the LESSONS.md entry is retired by the manager under On merge.

## Verdict
verdict: needs_review
tip: 62af4aec456a42935a56fe5ee7fb7f8be77c1389
