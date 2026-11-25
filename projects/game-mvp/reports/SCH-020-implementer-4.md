# SCH-020 implementer-4 (Rework 1)

- Ticket: SCH-020, branch `sch-020-accepted-answers-optional`, tip `78cf8ceb89b670877c274e13bfb8e7fbcb0e0800`
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-020-accepted-answers-optional`
- Checkout call: reused, tip unchanged by the call (aef92c9 before), so no own-commit check was needed.

## Files touched
- `src/components/create-room-form.test.tsx`: line 42 restored to `const promptTexts = () => screen.queryAllByLabelText(/^Prompt \d+ text$/);` (one added commit; `git diff origin/main` no longer touches that line).

## Required fixes
- [x] Line 42 restored exactly.
- [x] Breaks recorded for both assertions (below); neither assertion deleted.

## Mutation checks (in `mutate-sch-020` scratch, removed afterwards)
Provisioning: `npm ci --cache $TMPDIR/npmcache` (the default npm cache is read-only in the sandbox). No codegen or acceptance setup is configured.
tree-record.sh on the task checkout before and after: empty status listing, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match).

Test `sends an empty answers list when left empty`:
1. `src/components/create-room-form.tsx:157`, `answers: parseAnswerLines(p.answers)` changed to `answers: p.answers ? parseAnswerLines(p.answers) : [{ text: "none" }]` (a valid non-empty list sent for an empty field). Fails on the `prompts` `toEqual([{ text: "Name a US state", answers: [] }])` assertion (test line 116): received `answers: [{ text: "none" }]`. Reset with `git checkout -- src`, `git diff --exit-code` clean.
   - A first attempt wrapping the raw string (`[p.answers]`) failed earlier, on `toHaveBeenCalledTimes(1)` because the schema rejected it, so it was discarded and not counted.
2. `src/components/create-room-form.tsx:110`, default `{ text: "", answers: [] }` changed to `answers: [{ text: "x" }]`. Fails on the `.value` `toBe("")` precondition (test line 111): expected `'x'` to be `''`. Reset, `git diff --exit-code` clean.

## Checks
- lint (`npm run lint` and `npm run typecheck`): zero issues.
- `npm test`: 31 files passed, 732 passed, 58 skipped.
- `npm run build`: succeeded.
- No codegen or acceptance harness configured. No pre-existing test edited in this pass.
- Doc claims added: none.

## Other
- Unverified assumptions added: none. Out-of-scope findings: none. Bug regression: not applicable (Chore).

Status: needs_review
