# SCH-028 implementer 9 (Rework 2)

- Ticket SCH-028, branch sch-028-reveal-review-controls, tip 5f80411be8347272abed198d840b75c282563caf, checkout /home/choin/git/schools/.claude/code-factory/worktrees/sch-028-reveal-review-controls.
- Status: needs_review.

## Files touched
- `src/components/room/reveal-view.test.tsx`: deleted `expect(rejected[0].textContent).not.toContain(neighbour.name)` from the table "does not group a rejected entry into %s that has the same group". No production code changed. Ticket Rework 2 boxes ticked.

## Required fixes
- [x] Line 230 deleted.
- [x] Failing breaks recorded for lines 228 and 229 (below); no assertion deleted beyond line 230.
- [x] Failing break recorded for the "Select" check before the click (now line 335, was 336).

## Mutation checks (in the `mutate-SCH-028` scratch; provisioned with `npm ci`, no codegen configured)
tree-record.sh on the task checkout before the scratch and after removing it: both `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, identical (clean tree, edit committed before the scratch was made). Each break reset with `git checkout -- <file>` and `git diff --exit-code`.
1. `reveal-view.tsx:51-52` swap name `<span>` and `<del>`: line 228 `sectionNames(rejected[0])` fails in both rows ("expected ['Spam'] to deeply equal ['Ray']"); the host/player rejected-section tests fail too (4 failures).
2. `reveal-view.tsx:105` drop `{entry.name}` (schooled section): row "a schooled section" fails on line 229 ("expected ... to contain 'Sue'"); the unschooled row passes (1 failed, 1 passed).
3. `reveal-view.tsx:119` drop `{entry.name}` (unschooled row): row "an unschooled row" fails on line 229 ("to contain 'Uma'"); the schooled row passes.
4. `review-controls.tsx:142` constant `Selected` text: "enables Merge from two selected groups..." fails at `reveal-view.test.tsx:335` ("expected 'Selected' to be 'Select'"), the pre-click check on its own.

## Clean
- lint + typecheck: pass. `npm test`: 34 files, 959 passed, 58 skipped, 0 failed. Build not rerun (test-only change).
- Pre-existing tests edited: none besides the rework's own table row assertion removal. No doc claims added. No unverified assumptions added. No out-of-scope findings.
