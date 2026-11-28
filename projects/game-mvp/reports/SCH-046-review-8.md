# SCH-046 review 8 (delta, rework 1)

- Ticket SCH-046 (Bug, risk standard), branch `sch-046-user-text-wraps-by-default`, tip `62af4aec456a42935a56fe5ee7fb7f8be77c1389`, base `origin/main` (6eb2456).
- Mode: this gate bounced the tip in review-6, and the rework changed only the record. The tip is unchanged: the task checkout's HEAD is `62af4ae`, there is one commit over `origin/main`, and `git status` is clean. So `git diff <approved-tip>..HEAD` is empty. That leaves two checks: that review-6's one Required fix landed, and that nothing else changed.

## Required fix check

- review-6 item `e2e/long-text-wrap.spec.ts:76` (re-run the reveal-state break and record it failing at `:18` from `:76`): **landed**. `SCH-046-implementer-7.md` Mutation check records this break: `reveal-view.tsx:87` `SchooledSection` `<h3>` `text-lg font-bold` -> `text-lg font-bold wrap-normal`. It fails at `e2e/long-text-wrap.spec.ts:18` (received 745, expected <= 375), called from `:76`. I confirmed at the tip that `reveal-view.tsx:87` is the `SchooledSection` heading, the section the spec's `group` locator targets. I also confirmed that spec line 76 is `await expectNoHorizontalOverflow(page);`, the reveal call site. The record notes an earlier break of the `RejectedSection` heading that passed, which is consistent: that section is not rendered in this flow. `tree-record.sh` matched before and after (hash `6d9b3f28...`).
- Nothing else changed: no new commit, and the working tree is clean.

## Mutation record against `mutation-items.sh`

I ran `mutation-items.sh` on `origin/main..HEAD`. It lists 17 items, all in `e2e/long-text-wrap.spec.ts`. Each has a row in implementer-5 or implementer-7 whose failing line is the item's own:
- :17, :32, :39, :40, :44, :50, :56, :58, :59, :63, :65, :66, :72, :73, :75 are in implementer-5.
- :18 has one row per call site: :41, :57, and :64 are in implementer-5, and :76 is in implementer-7. The implementer-5 :75 row for :18 is superseded by the implementer-7 row.
- :24 (the test itself) is covered by its assertion rows.

The :73 and :75 rows in implementer-5 were recorded against the final lines: the `group` locator sits at :74, between them. That report says the :75 break failed after the locator was narrowed.

## Acceptance criteria

1. (respec 1) No horizontal scroll at 375 px in all four states, with the long text shown visible first: **pass**. The code and spec are unchanged since review-6, and the reveal overflow check now has a current failing break.
2. (respec 1) Regression at base: **pass**. It is recorded in implementer-5: the spec fails at `:18` from `:64` at base 6eb2456. Unchanged.
3. (respec 1) The wrap comes from the page default: **pass**. Unchanged since review-6, which checked the computed styles in the inspection.
4. Room URL still wraps: **pass**. Unchanged since review-6.
5. Pre-existing tests keep their assertions: **pass**. No existing test file is in the diff.
6. Lint, typecheck, and unit tests pass: **pass**. Code is identical to the tip review-6 ran them on, so I did not re-run them.
7. No INVARIANTS.md regressions: **pass**.

## Invariants touched

The tip is unchanged, so review-6's findings stand. No answer is shown before the reveal, the server-side matching is unchanged, the room password still gates the room, and prompts stay hidden: all **hold**.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this was skipped.

## Non-blocking notes

None new.

## Coverage

- Reviewed: `SCH-046-review-6.md` and `SCH-046-implementer-7.md`, the implementer-5 mutation table, the `mutation-items.sh` output, and the spec at :68-77 and `reveal-view.tsx:80-92` at the tip.
- Not re-run, because the tip is unchanged: lint, typecheck, unit tests, and the UI inspection. The delta changes no UI.
- Not run (by rule): e2e and acceptance specs.
- No scratch checkout was created. The tip equals the reviewed tip, and I only read the task checkout, so there was nothing to remove.

## Verdict
verdict: APPROVE
tip: 62af4aec456a42935a56fe5ee7fb7f8be77c1389
