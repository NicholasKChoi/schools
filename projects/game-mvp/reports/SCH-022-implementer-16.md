# SCH-022 implementer-16 (Rework 1)

- Ticket SCH-022, branch sch-022-reveal-group-sections-with-answer-heading, tip 67652377104c587dfd49ac9806a8a07adf6455c0 (unchanged; no commit, no production or test change), checkout /home/choin/git/schools/.claude/code-factory/worktrees/sch-022-reveal-group-sections-with-answer-heading.
- Checkout: `checkout.sh task` reused the checkout; no `origin/<branch>` ref existed, so the own-commit check was skipped; tip unchanged.

## Files touched
None. Rework 1 asked for mutation records only.

## Mutation checks (ran in `mutate-SCH-022` scratch, provisioned with `npm ci`; run: `npx vitest run src/lib/game/match.test.ts -t 'first member'`)

1. Break: `src/lib/game/match.ts` heading loop (lines ~80-89) rewritten so each group's heading is the alphabetically lowest `readableAnswer(answer) || answer` among its members (two passes, all members of the group get the lowest).
   - Test: "gives every member the first member's form when readable forms differ".
   - Line 217 (`Taco`, `tacos` -> `["taco","taco"]`) PASSED under the break (lowest is "taco", the first member's form too).
   - Line 218 (`tacos`, `Taco`) FAILED: expected `["tacos","tacos"]`, received `["taco","taco"]` (match.test.ts:218). Recorded against line 218.
   - Other tests also failed under this break (unlisted-group test, empty-fallback test); not needed for the record.
   - Reset: `git checkout -- src/lib/game/match.ts`, `git diff --exit-code` clean.
2. Break: `match.ts:85` replaced with `heading = answerKey(first, index);`.
   - Test: "is the first member's readable form for an unlisted group, not raw text, the strict value or an n: key".
   - FAILED on line 213: expected `["the big apple","the big apple"]`, received `["n:bigappl","n:bigappl"]` (the key is `n:bigappl`, not `n:bigapple` as the ticket guessed; the singularized strict value). So "or an n: key" in the test name stays; no rename.
   - The listed-group test also failed under this break (received `a:0`), line 208.
   - Reset: `git checkout -- src/lib/game/match.ts`, `git diff --exit-code` clean.

Scratch removed with `checkout.sh remove` (succeeded). `tree-record.sh` on the task checkout before and after: status listing empty both times, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times; match.

## Gates (task checkout)
- `npm run lint`: clean. `npm run typecheck`: clean. `npm test`: 31 files passed, 756 passed, 58 skipped, 0 failed. Build not rerun (no code change).

## Other
- Pinned outputs / doc claims / Bug regression / unverified assumptions: none added.
- Pre-existing tests edited: none.
- Out-of-scope findings: none.
- Ticket checklist boxes not ticked by me in the ticket file (ticket file is the manager's); both fixes done as above.

## Status
needs_review
