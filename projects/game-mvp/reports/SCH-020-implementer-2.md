# SCH-020 implementer report 2

- Ticket SCH-020, branch `sch-020-accepted-answers-optional`, tip `aef92c9288c8d62e0c19508dd81ea42f7d40992e`
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-020-accepted-answers-optional`
- Status: needs_review

## Files touched
- `src/components/create-room-form.tsx`: label now reads "Prompt N accepted answers, one per line (optional, not used yet in this version)". No helper line added.
- `src/components/create-room-form.test.tsx`: label lookups use one `answersLabel(n)` helper; two new tests (label names both facts; empty field sends `answers: []`).

## Tests
Full `npm test`: 31 files passed, 732 passed, 58 skipped, 0 failed. Invariants encoded: the label says optional and not used yet; an empty field is accepted and sends an empty list; typed answers and over-limit errors are unchanged (pre-existing tests, only the label text changed).

Pre-existing tests edited: `create-room-form.test.tsx` payload, prompts, inline validation, submit pending/failure, and initialPrompts tests. Only the label strings changed, to `answersLabel(n)`, as the ticket allows. No assertions were altered.

No acceptance spec was added or edited.

## Doc claims
- Label text in `create-room-form.tsx` ("optional, not used yet in this version"). True per the ticket Context: matching ignores the list.

## Mutation checks
Run in the `mutate-sch-020` scratch, provisioned with `npm ci --cache $TMPDIR/npmcache`. The default npm cache is read-only in the sandbox.
- `create-room-form.tsx` label, "optional" dropped, run against `is labeled optional and not used yet`. It failed on `expected ... to match /optional/i`. Reset, `git diff --exit-code` clean.
- `create-room-form.tsx` label, "not used yet" dropped, same test. It failed on `to match /not used yet/i`. Reset.
- `handleSubmit` made to return early when any answers field is empty (the field becomes required, the rejected alternative), run against `sends an empty answers list when left empty`. It failed on `expected "vi.fn()" to be called 1 times, but got 0 times`. Reset.
- `tree-record.sh` on the task checkout, before and after: the status listing was empty both times and the hash was `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times. They match.

## Codegen, build, lint
- Codegen: not set.
- `npm run build`: passed.
- `npm run lint && npm run typecheck`: zero issues.

## Invariant check
No answer shown before the reveal, one server-side matching function, and prompts hidden until played: untouched (label text only).

## Unverified assumptions added
None.

## Out-of-scope findings
None.
