# SCH-052 implementer report 3

- Ticket SCH-052, branch `sch-052-confirm-action-question-and-focus`, tip `477aba73f6ffd5b3ffda7a61a8bac2954ca47f07` (4 commits on origin/main 49bb4b4), checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-052-confirm-action-question-and-focus`.

## Files touched
- `src/components/room/confirm-action.tsx`: optional `children` and `question` props, trigger ref, a `returnFocus` flag set only by Cancel and Escape, one effect that focuses the trigger when the state closes with the flag set; open wrapper is `flex flex-wrap items-center gap-2`.
- `src/components/room/confirm-action.test.tsx` (new): trigger name/content table, question visibility, focus after Cancel/Escape (with and without subject), no focus after Confirm, no focus on caller remount, no stale flag after Cancel then Confirm.
- `src/components/room/host-controls.test.tsx`: focus assertion in the existing Escape/Cancel table (End game focused); round-index-change test asserts End game not focused.
- `src/components/room/player-list.test.tsx`: focus assertion in the existing Escape/Cancel table (that player's Remove); the two-row Escape test asserts the Cy row's Remove has focus while Ann's confirmation stays open.

## Tests
- `npm test`: 45 files passed, 1580 passed, 63 skipped (skips pre-existing). `src/components/room`: 252 passed. Last run after final commit: lint, typecheck, and room tests pass.
- Invariants encoded: the accessible name stays `label` (plus `subject`) regardless of `children`; `question` only renders while open; focus returns to the trigger only after Cancel/Escape; Confirm and external close never move focus.
- No acceptance spec added or edited. No pre-existing test assertion changed; only assertions added to existing tests/tables.

## Doc claims
- `confirm-action.tsx` comments: "Trigger content; defaults to `label`. The trigger's accessible name stays `label` (plus `subject`)." (true: the `name` computation and `children ?? label`); "Visible text beside Confirm and Cancel while open." (the open branch only); "Cancel and Escape remount the trigger as a new element, so focus is lost unless it is set after the swap." (the closed and open branches return different elements).

## Pinned outputs
None.

## Mutation checks
Run in scratch `mutate-052` (task branch plus the test copies, committed in the scratch; `npm ci` there). `tree-record.sh` on the task checkout before and after: clean status, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times. Scratch removed.

| item | break (confirm-action.tsx) | failing assertion |
|---|---|---|
| confirm-action.test.tsx:26 rows 1-4 | `{children ?? label}` to `{children}` (rejected alternative: content only from children); to `{label}`; subject dropped from name; aria-label dropped when children given | row 1 crashes at :26 deref of the null name query (own line); row 2 `expected '' to be 'Replace'` :26; rows 3 and 4 `expected 'Replace' to be 'Pick this pack'` :26 (`{label}`); row 3 with no aria-label (name becomes children text): :26; rows 2 and 4 with no subject: :26 |
| :33, :36, :39 | question rendered in closed trigger; question removed; question shown after Cancel (`returnFocus.current && question`) | :33, :36, :39 respectively |
| :45 | `<span>{question ?? "?"}</span>` | :45 `'?ConfirmCancel'` |
| :58 | drop `autoFocus` | :58 |
| :59 (deleted) | the open-state guard `expect(named("Replace")).toBeNull()` could not fail under any break, so it was deleted in the last commit | n/a |
| :63 | effect without `.focus()`; Escape handler without flag; Cancel without flag | :63 for all four rows |
| :71 | Confirm not calling onConfirm is the pre-existing behavior this ticket leaves alone | covered by existing host/player Confirm tests; none for this line (see note) |
| :72/:73 | Confirm sets the flag; effect without the flag check | :73 (`not to be` trigger) in both |
| :83/:84 | effect without the flag check (focus on mount of a remounted instance) | :82 (the `not.toBe` line after the dedent) |
| :95 | effect without clearing the flag; Confirm sets the flag | :93 (the final focus assertion) |
| host-controls.test.tsx:269 | no focus call, no flag on Escape, no flag on Cancel | :269 for both Escape and Cancel rows |
| host-controls.test.tsx:282 | effect without the flag check | :282 |
| player-list.test.tsx:160 | same three breaks | :160 for both rows |
| player-list.test.tsx:172 | no focus call, no flag on Escape | :172 |

Notes: line numbers in the table are for the final file where they differ by one or two from the earlier mutation-items listing (the Confirm test lost two lines). Gap: the `toHaveBeenCalledTimes(1)` at confirm-action.test.tsx:71 (Confirm calls onConfirm once) was not run under a break of its own (dropping the `onConfirm()` call); the last-commit deletion also removed one line, so later numbers shift by one.

## Codegen, build, lint
Codegen: none set. `npm run build` passes. `npm run lint && npm run typecheck`: zero issues. No acceptance spec ran (none touched).

## Invariant check
No answer shown before reveal, one matching function, prompts hidden: upheld; the change renders no answers, prompts, or matching.

## Unverified assumptions added
None (jsdom focus behavior is the only fake; focus and `autoFocus` run for real in jsdom).

## Out-of-scope findings
None.

## Verdict
verdict: needs_review
tip: 477aba73f6ffd5b3ffda7a61a8bac2954ca47f07
