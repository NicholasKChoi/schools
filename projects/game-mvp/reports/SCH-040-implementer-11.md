# SCH-040 implementer 11 (rework, Re-spec 2)

Status: needs_review
Branch: sch-040-aliases-and-fuzzy-closeness, tip a754a82f85b302e3a3f29aab631da4d12532678d (on 03e0a2f)
Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-040-aliases-and-fuzzy-closeness

No checkout.sh task call was made (existing checkout used as is; tip was 03e0a2f, clean), so no own-commit check applied.

## Files touched
- src/components/create-room-form.tsx: `errorText` `<p>` class `break-all` -> `wrap-anywhere`.
- src/components/create-room-form.test.tsx: "shows a different message for an alias or name that is too long" asserts class contains `wrap-anywhere` and not `break-all`.

## Tests
- `npm test`: 37 files passed, 1296 passed, 58 skipped, 0 failed.
- No acceptance spec added or edited.
- Invariant encoded: the shared field-error paragraph wraps long unbroken text via `wrap-anywhere` and does not use `break-all`.

## Pre-existing tests edited
- create-room-form.test.tsx "...too long": the class assertion changed from `break-all` to `wrap-anywhere` plus a negative `break-all` check. Allowed by Re-spec 2.

## Doc claims
None added (no comments or docs).

## Mutation checks (in mutate-SCH-040 scratch)
Provisioned with `npm ci` (scratchpad npm cache). Test run: `npx vitest run src/components/create-room-form.test.tsx -t "too long"`.
1. create-room-form.tsx:205 class `wrap-anywhere` removed from the error `<p>`: failed with "expected 'text-sm text-red-700 dark:text-red-400' to contain 'wrap-anywhere'".
2. Rejected alternative, `wrap-anywhere` replaced by `break-all`: failed with "expected 'break-all text-sm ...' to contain 'wrap-anywhere'".
3. Both classes (`wrap-anywhere break-all`), to isolate the negative assertion: failed with "expected 'wrap-anywhere break-all text-sm ...' not to contain 'break-all'".
Each reset with `git checkout -- src` and `git diff --exit-code`. tree-record.sh of the task checkout before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, same listing (clean). Scratch removed.

## Codegen / build / lint
- codegen: not set.
- `npm run build`: passed.
- `npm run lint`: 0 issues. `npm run typecheck`: passed.

## Invariant check
Change is one class name on an existing element; no behavior or adjacent invariant touched.

## Notes
- I did not run a Chromium check of the wrap at 375 and 1280 px. Tailwind 4 `wrap-anywhere` maps to `overflow-wrap: anywhere`; only the class name is asserted.
- Unverified assumptions added: none. Out-of-scope findings: none.
