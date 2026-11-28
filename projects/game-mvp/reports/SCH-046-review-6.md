# SCH-046 review 6

- Ticket SCH-046 (Bug, risk standard), branch `sch-046-user-text-wraps-by-default`, tip `62af4aec456a42935a56fe5ee7fb7f8be77c1389`, base `origin/main` (6eb2456). Full review (first pass).
- Diff: `src/app/globals.css` (+1 line, `overflow-wrap: anywhere` on `body`), `src/components/room/round-view.tsx` (suggestion `<p>` drops `wrap-anywhere`), new `e2e/long-text-wrap.spec.ts` (77 lines).

## Blocking findings

1. `e2e/long-text-wrap.spec.ts:76` - test - The mutation record for the reveal-state overflow check is stale. `mutation-items.sh` lists `e2e/long-text-wrap.spec.ts:18` once per call site. The reveal call site is line 76 (`await expectNoHorizontalOverflow(page);` after the name check). The implementer's row "spec:18, reveal | reveal heading `wrap-normal` | :18, called from :75" cites line 75. In the final file (and the report says "Line numbers refer to the final spec file") line 75 is a different assertion, `await expect(group.getByText(LONG_NAME)).toBeVisible();`. The report also says the reveal-name locator was narrowed after the first runs: `const group = ...` was added at line 74, which pushed the overflow call from 75 to 76. So this break ran against an earlier version of the test, and no recorded break covers the reveal overflow check as it stands now. It probably still fails there: with the heading set to `wrap-normal`, the name check at :75 still passes, and the 80-character heading overflows at :76. But the gate cannot accept a break whose test changed after it was recorded. - why it matters: the reveal is one of the four states criterion 1 requires, and its overflow check has no current failing break on record. - direction: re-run the break (reveal `SchooledSection` `<h3>` gets `wrap-normal`) against the spec at the tip. Record the failure as `e2e/long-text-wrap.spec.ts:18`, called from `:76`, in a new implementer report's Mutation checks. No code change is needed unless the break no longer fails there.

## Acceptance criteria

1. (respec 1) No horizontal scroll at 375 px in each of the four states, with the long text shown visible before each check: **pass**. The lobby shows the name at :40 before the check at :41. The suggestion line is shown at :56 before :57. The player's own answer is shown at :63 before :64. The reveal heading is shown at :73 and the name inside that heading's section at :75, before :76. The helper pins `clientWidth` to 375 (:17). `NAME_MAX_LEN` and `ANSWER_MAX_LEN` are imported from `src/lib/game/limits.ts`. The token is letters only, and the typo is a one-character substitution. The own-answer check runs while Blake has not answered, so the round is still open.
2. (respec 1) Regression at base: **pass**. The implementer's report records the spec failing at base 6eb2456 at `:18` (`scrollWidth` 600 > 375), called from `:64`, the own-answer state, which is the bug's symptom. Deleting the declaration on the branch fails at `:18` from `:57`.
3. (respec 1) The wrap comes from the page default: **pass**. The spec asserts `overflowWrap` is `anywhere` at :58/:65 and `wordBreak` is `normal` at :59/:66 on both paragraphs. My inspection confirmed that neither paragraph carries a wrap class: the suggestion `<p>` class is `min-h-5 text-sm` and the own-answer `<p>` has no class, yet both compute `anywhere`/`normal`. So with the `globals.css` declaration removed, both would compute `normal` and :58/:65 would fail. The implementer isolated :58/:65 with `wrap-normal overflow-hidden` breaks.
4. The room URL still wraps (`room-page.spec.ts` passes unchanged): **pass** on the implementer's run record ("2 passed" for `long-text-wrap.spec.ts` + `room-page.spec.ts`). The `<code className="break-all ...">` at `lobby-view.tsx:57` is untouched. I ran no e2e tests.
5. Pre-existing tests keep their assertions: **pass**. The diff touches no existing test file.
6. `npm run lint`, `npm run typecheck`, `npm test` pass: **pass**. I ran all three in the review scratch: lint and typecheck were clean, and `npm test` gave 44 files, 1551 passed, 63 skipped.
7. No INVARIANTS.md regressions: **pass**, see below.

## Invariants touched

- No answer shown before the reveal: **holds**. The change is CSS only plus one dropped class. No component renders new data.
- One server-side matching function: **holds**. There is no matching code in the diff.
- Room password gates the room: **holds**. No route or store change.
- Prompts stay hidden until played: **holds**. No payload change.

## spec-checklist

- Contracts and names: no new fields, APIs, or keys. Scope: nothing from either Out of scope list is touched. `create-room-form.tsx`, `summary-view.tsx` `NO_WRAP`, and the lobby URL's `break-all` are all unchanged. No invented constants: the spec uses the limits from `limits.ts`. Game-rules items: not affected.

## Bug-type checks

- The fix lands at the cause the ticket names: the `globals.css` `body` rule, not the symptom element. A regression record exists (criterion 2).

## Linter

- `npm run lint && npm run typecheck`: zero issues.

## Bot reconciliation

- `REPO.md` has no `reviewBot` block, so this section was skipped. There is no `REVIEW.md` at the repo root.

## Conventions

- The spec follows `e2e/room-page.spec.ts:20-27`: the same `expectNoHorizontalOverflow`, including the `clientWidth` pin. It also follows `e2e/answer-correction.spec.ts:5-35` (the `bearer` helper, create/join/advance flow, and status assertions). Every sibling e2e spec defines its own local helpers, and there is no shared e2e helper module, so the local copies match the repo's practice. It is one test, so there are no repeated blocks that need a table.
- Commit message: no ticket ids or factory references. No comments were added, so the Doc claims list is empty and that is correct.
- LESSONS.md entry (`wrap-anywhere`): the diff removes a `wrap-anywhere` instead of adding one, and introduces no `break-all`. The manager retires the entry on merge.

## Correctness

- `overflow-wrap: anywhere` sits in an unlayered `body` rule and reaches descendants only by inheritance. Any utility set on an element (`break-all` on the room URL, `wrap-anywhere` on `errorText`) still wins on that element. `anywhere` (unlike `break-word`) lowers min-content, so flex children shrink too. Ordinary words still break only at spaces: the inspection found no mid-word break outside the 80-character test tokens.

## UI inspection

I served the task checkout with `npm run dev -- --port 3417` through `serve.sh` (stopped after; the port is free). `review-SCH-046/inspect.cjs` loaded each view at 375 and 1280 px. The views were the home page, the lobby (20-character `N` name), the round form, the round with the suggestion line, the round with the own answer, the reveal, and the room after the host advanced past the reveal (Game over / summary). Findings:
- Document overflow: `scrollWidth == clientWidth` in every state at both widths (375/375, 1280/1280).
- Clipped overflow: only the answer `<input>` holding the 80-character typo. That is the native text-input scroll, not a defect.
- Sibling overlaps: none.
- Mid-word breaks: only inside the deliberate 80-character unbroken tokens (the suggestion `<p>`, the own-answer `<p>`, the reveal `<h3>`), which is the intended wrap. No ordinary word breaks in any view.
- Computed styles: the suggestion `<p>` and the own-answer `<p>` both compute `overflow-wrap: anywhere` and `word-break: normal`, with no wrap class.
- Screenshots read: `round-suggestion-375`, `reveal-375`, `lobby-375`, `after-reveal-375`. The text wraps inside its cards and nothing is clipped. The name and `you` badge sit on one line in the lobby, round, and summary.

## Non-blocking notes

- The other mutation rows were recorded before the reveal-locator edit too, but that edit only touched lines after 73, so the earlier rows still point at the right lines and the same execution path. I accept them.
- The lobby check passes at base with a 20-character name, as the implementer noted. It can fail only on a font or size change (the implementer's `text-8xl` break), not on the original bug. The ticket prescribes this state, so it is noted only.
- `spec:24` (the test itself) is recorded as "covered by the rows above". That is accepted, because each assertion row fails inside it.

## Coverage

- Reviewed: `src/app/globals.css`, `src/components/room/round-view.tsx`, `e2e/long-text-wrap.spec.ts`, plus `reveal-view.tsx`, `lobby-view.tsx`, `limits.ts`, `schemas.ts` (advance), `e2e/room-page.spec.ts`, and `e2e/answer-correction.spec.ts` for comparison.
- REPO.md Review checklist: Every diff has no Next.js API use, no request-data reads, and no new imports in the changed `"use client"` file. App UI adds no new game state and no matching. Shared code has no `next.config.ts` change.
- Not run (by rule): e2e and acceptance specs. LSP was not available. Nothing else went unreviewed.

## Required fixes

- [ ] e2e/long-text-wrap.spec.ts:76 - Re-run the reveal-state break (`SchooledSection` `<h3>` in `reveal-view.tsx` gets `wrap-normal`) against the spec at the tip, and record it in a new implementer report's Mutation checks as failing at `e2e/long-text-wrap.spec.ts:18`, called from `:76`. The current row cites `:75`, recorded before the `group` locator line was added. No code change is needed unless the break does not fail at `:76`.

## Verdict
verdict: REQUEST_CHANGES
tip: 62af4aec456a42935a56fe5ee7fb7f8be77c1389
text-only: no
