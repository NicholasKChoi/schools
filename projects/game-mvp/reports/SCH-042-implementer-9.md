# SCH-042 implementer report (9), Rework 1

- Ticket: SCH-042, suggest merges for close unlisted answer groups on the host's reveal (rework pass, "## Rework 1")
- Branch: `sch-042-reveal-merge-suggestions`
- Base: `origin/main`
- Tip SHA: `03aac30b5bdbaeef60d4e767f7ab04021edc79a4` (two commits on base: `b101777` feature, `03aac30` this rework)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-042-reveal-merge-suggestions`
- Checkout call: `checkout.sh task` printed `reused ... b101777e341e346cdb4ef4ad78ddb546f11652d0`. The checkout had no `origin/sch-042-reveal-merge-suggestions` ref before the call (`git rev-parse --verify` failed), so per common.md Skips no pre-call own-commit list was taken and no check applies. The tip was unchanged by the call (b101777 before and after).

## Required fixes (all ticked in the ticket)

- [x] Merge button replaced with `<ReviewButton review={review} op={{ type: "merge", groups: [...suggestion.groups] }} text="Merge" label={`Merge ${pair}`} />`, verbatim. `ReviewButton` added to the existing `./review-controls` import. Ignore (plain button with `BUTTON_CLASS`, `aria-label={`Ignore ${pair}`}`, no `disabled`), the in-flight disabling (now from `ReviewButton`'s `disabled={review.busy}`), and both accessible names are unchanged. `BUTTON_CLASS` stays exported (Ignore uses it).
- [x] Every component break (C1 to C13, V1 to V8) re-run against the new code; recorded below.
- [x] Failing break recorded for the `reveal-view.test.tsx:580` precondition: V3 (MergeSuggestions not rendered inside HostReview's children) and V9 (a bare "Ignore" label) both fail it at :580 with `expected null not to be null`. The assertion stays.

## Files touched (this pass)

- `src/components/room/merge-suggestions.tsx`: the Merge button now renders through `ReviewButton`; import line gains `ReviewButton`.

No test file changed in this pass.

## Tests run

- `npx vitest run src/components/room/merge-suggestions.test.tsx src/components/room/reveal-view.test.tsx`: 2 files, 57 passed.
- `npm test` (full suite): 38 files, 1337 passed, 58 skipped, 0 failed.
- Invariants encoded: unchanged from report 7 (Merge sends the raw groups once, disabled only while busy; Ignore is local, enabled while busy, sends nothing; names contain both answers; rendered only for host in `revealed`, inside HostReview, above the entries and the M2 Merge; Ignore set resets per round).
- No acceptance spec added or edited.

## Pre-existing tests edited

None in this pass. (Report 7 lists the first pass's edits: `rules.test.ts` `viewInput` builder and the `reveal-view.test.tsx` `controlButtons` pattern.)

## Doc claims

No doc or comment sentence added or changed in this pass.

## Pinned outputs

None.

## Bug ticket

Not applicable (Feature).

## Mutation checks

- Where: the `mutate-SCH-042` scratch, created with `checkout.sh scratch "$PROJECT_DIR" mutate-SCH-042 sch-042-reveal-merge-suggestions sch-042-reveal-merge-suggestions` at `03aac30`. The task checkout's status was clean (the rework was committed first), so nothing had to be copied in or committed in the scratch.
- Provisioning in the scratch: `npm ci --cache $TMPDIR/npm-cache --no-audit --no-fund` through run.sh (439 packages). No codegen, no acceptance spec. Baseline run of both component test files in the scratch: 57 passed.
- Runner: `/tmp/claude-1000/sch042-mut-9/run.mjs` with `/tmp/claude-1000/sch042-mut-9/components.json`. It applies one break (exact-string edits, each required to match once), runs the named test files with the vitest JSON reporter, prints each failing test with the first test-file line of its failure, then `git checkout -- <file>` and `git diff --exit-code`. Every break printed `reset clean: true`; after the run `git diff --exit-code` and `git status --short` in the scratch were empty.
- `tree-record.sh` on the task checkout: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, empty status listing, before the scratch was created and again after it was removed. The two match.
- Scratch removed with `checkout.sh remove` (`removed .../worktrees/mutate-SCH-042`).

Each entry: id, break (file: change), then the test/row/assertion it failed and the failing assertion.

- C1 (alternative: Merge sends the pair's answers), `merge-suggestions.tsx` ReviewButton `op` groups set to `suggestion.answers`. Failed both rows of "Merge on the %s row sends the merge op with that pair's raw group numbers" at merge-suggestions.test.tsx:46 (`toHaveBeenCalledWith({type:"merge",groups:[2,5]})` / `[3,7]`).
- C1b (alternative: Merge sends row positions), `op` groups `[i, i + 1]`. Failed both rows at :46, same assertion.
- C2, Merge `label="Merge"` and Ignore `aria-label="Ignore"`. Failed "names each row's buttons by both answers of its pair" at :58 (`expected null not to be null`); other tests failed at the `button()` lookup (:22).
- C3 (alternative: Ignore disabled while busy), `disabled={review.busy}` added to Ignore. Failed the busy test at :102 (`[true,true]` vs `[false,false]`).
- C4 (Merge enabled while busy), ReviewButton given `review={{ ...review, busy: false }}`. Failed the busy test at :100 (`[false,false]` vs `[true,true]`).
- C4b (Merge always disabled), `review={{ ...review, busy: true }}`. Failed the busy test precondition at :96, and both Merge rows at :45 (called 0 times).
- C5 (Ignore also sends the merge). Failed "hides only the ignored row, sends nothing ..." at :70 (send called 1 time).
- C6 (Ignore hides every row). Failed the same test at :69, and the busy test at :104.
- C7 (alternative: Ignore keyed by object identity). Failed "hides only the ignored row ..." at :72, the assertion after the rerender with cloned pairs.
- C8 (renders a section with no rows). Failed "renders nothing once every pair is ignored" :81, both rows of "renders nothing for %s" :90, and reveal-view row "the host when the reveal has no suggestions" at reveal-view.test.tsx:575.
- C8b (always renders nothing). Failed "renders nothing once every pair is ignored" precondition :77, "shows both answers" :33, "hides only ..." precondition :65, names test :58.
- C9 (row shows one answer). Failed "shows both answers of each pair in one row" :33.
- C10 (Merge sends twice), ReviewButton given `review={{ ...review, send: (op) => { review.send(op); review.send(op); } }}`. Failed both Merge rows at :45 (`toHaveBeenCalledTimes(1)`, got 2).
- C11 (renders the first row only). Failed "shows both answers" :33 and the "hides only ..." precondition :65.
- C12 (Ignore does nothing while busy). Failed the busy test at :104.
- C13 (Ignore is a no-op). Failed "renders nothing once every pair is ignored" :81, "hides only ..." :69, and reveal-view cross-round test at :615.
- V1 (suggestions rendered for players and in ended). Failed rows "a player" and "the host in ended" at reveal-view.test.tsx:574.
- V2 (suggestions below the entry list). Failed "renders the suggestions ... above the entries and the review controls" at :563.
- V3 (MergeSuggestions not rendered inside HostReview's children). Failed :561 (`not.toBeNull`), and "keeps the review control lists free of suggestion buttons" at :580 (`expected null not to be null`), the precondition review finding 2 asked about.
- V4 (alternative: Ignore set hoisted into `RevealView`, keyed by pair only, with an `onIgnore` prop on `MergeSuggestions`). Failed the cross-round test at :621 (next-round row expected shown).
- V5 (suggestion Merge named exactly "Merge", `label="Merge"`). Failed "keeps the review control lists free of suggestion buttons" at :582, the `controlButtons` list (`'Merge'` added at the front).
- V6 (HostReview children rendered after the M2 Merge control, in `review-controls.tsx`). Failed "renders the suggestions ... above ..." at :564.
- V7 (suggestion Merge not wired to the review request, `review={{ ...review, send: () => {} }}` in reveal-view.tsx). Failed "sends a suggestion's Merge through the host review request for the round" at :606 (`reviewMock` not called with the op).
- V8b (alternative: Ignore set reset whenever the list prop changes). Failed the cross-round test at :618 (same-round rerender).
- V8 (MergeSuggestions remounts on every render). Failed the cross-round test at :618.
- V9 (Ignore `aria-label="Ignore"` only). Failed "keeps the review control lists free of suggestion buttons" at :580 (`expected null not to be null`), a second break on that precondition.

Every component test, row and assertion the branch adds has a break above that fails it on its own check, including :580. The server-side breaks (M1 to M13, R1 to R14, S1, S2) cover code this pass did not touch; their record in report 7 stands.

## Codegen, build, lint

- `codegen`: not set.
- `npm run lint && npm run typecheck`: zero issues.
- `npm run build`: passes.
- `npm test`: passes (counts above).
- After the build, `git status --short` was empty, and `git diff --stat origin/main` lists only the 13 files the first pass touched.

## Invariant check

- One server-side matching function: upheld, as before. The client sends the existing merge op through the shared `ReviewButton`.
- No answer shown before the reveal, room password gates the room, prompts stay hidden until played: upheld. This pass changes only how the Merge button is rendered.

## Unverified assumptions added

None.

## Out-of-scope findings

None.

## Status

`needs_review`
