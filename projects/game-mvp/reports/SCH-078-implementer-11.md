# SCH-078 implementer report 11 (Rework 2)

- Ticket SCH-078, branch `sch-078-saved-packs-form`, tip `d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1` (unchanged), checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-078-saved-packs-form`.
- No code or test change: each break failed on its own line. No commit made. The only edit is the ticked Rework 2 box in the ticket.
- I did not call `checkout.sh task` on the existing checkout, so no own-commit check applied. The task checkout was clean at the tip.

## Required fixes (Rework 2)

- [x] `create-room-form.test.tsx:1512` - re-ran the three breaks against the current test in both `it.each` rows. Each failed on its own line (table below).

## Tests

Each break ran `vitest run src/components/create-room-form.test.tsx -t 'writes nothing'` in the scratch (104 tests, 2 selected, 2 failed per break, one per row). Review-10 and implementer-9 already record the full file (104 passed) and the full suite at this unchanged tip; I did not rerun them. Codegen is unset. Lint and build are unaffected because nothing changed.

## Mutation checks

Quoted line (`mutation-items.sh` main at the tip): `at d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1 35c7fa40b5a9b1ad`, the same hash as implementer-9 and review-10, so no test file changed.

Breaks ran in the `mutate-SCH-078` scratch (branch checked out clean, no copy needed), never in the task checkout. Provisioning: `npm ci` through run.sh (codegen unset). Each break was reset with `git checkout -- src` and `git diff --exit-code` before the next.

| item | break | failing line |
|------|-------|--------------|
| `create-room-form.test.tsx:1512` (`message` toMatch `/\S/`), row "an over-long alias" | `create-room-form.tsx:346` `showErrors(collectErrors(...), "save")` replaced by `showErrors({ fields: {}, form: collectErrors(parsed.error.issues, prompts).form }, "save")` (the failure shows no field errors) | 1512 (`.toMatch()` received an object, since no error element exists) |
| `create-room-form.test.tsx:1512`, row "an empty prompt text" | same break | 1512 |
| `create-room-form.test.tsx:1513` (`document.activeElement` is the target), row "an over-long alias" | `create-room-form.tsx:334` `document.getElementById(first)?.focus();` replaced by `void first;` | 1513 (active element is `save-pack-name`, expected the answers textarea) |
| `create-room-form.test.tsx:1513`, row "an empty prompt text" | same break | 1513 (active element is `save-pack-name`, expected `prompt-1-text`) |
| `create-room-form.test.tsx:1517` (`errorFor(target())` is `message` after a Create room attempt), row "an over-long alias" | `create-room-form.tsx:346` replaced by `const c = collectErrors(parsed.error.issues, prompts); showErrors({ fields: Object.fromEntries(Object.keys(c.fields).map((k) => [k, "x"])), form: c.form }, "save");` (save maps every card message to `"x"`) | 1517 (expected the real message to be `'x'`) |
| `create-room-form.test.tsx:1517`, row "an empty prompt text" | same break | 1517 (expected `'Enter the prompt.'` to be `'x'`) |

As review expected, the 1510 assertion passed under all three breaks (none writes to storage), so each failure is at the item's own line. The 1510 row from implementer-9 stands.

`tree-record.sh` on the task checkout before creating the scratch: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. After removing the scratch: same empty listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. The two match. (The ticket edit sits outside the code checkout.)

## Codegen, build, lint

Unset or not rerun: no code or test file changed.

## Invariant check

No production or test code touched; invariants unaffected.

## Doc claims, Pinned outputs, Unverified assumptions

None.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1
