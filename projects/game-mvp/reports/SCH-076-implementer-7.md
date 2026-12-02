# SCH-076 implementer report

- Ticket: SCH-076, branch `sch-076-saved-pack-list`, tip `2f535dc73116bfabe4976ff8adf0fff616a63c24`
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-076-saved-pack-list` (base `origin/main`, SCH-075 included)

## Files touched
- `src/components/saved-pack-list.tsx` (new): `SavedPackList`, `SavedPackListProps`; "Your packs" section, rows, Load (plain button or `ConfirmAction`), Delete (`ConfirmAction`), focus handling, `onEmptied`.
- `src/components/saved-pack-list.test.tsx` (new): 19 tests including the `SavedPackList imports` server-only test.

Design notes: focus target is chosen before the delete (next row, else previous, else `onEmptied`), then applied in a layout effect through a `[data-load-for]` wrapper ref. After `deleteSavedPack` the component re-reads storage; if the pack is still stored (setItem threw) it calls neither `onEmptied` nor sets a focus target, so a later render cannot steal focus.

## Tests
- `npx vitest run src/components/saved-pack-list.test.tsx`: 19 passed. Full `npm test`: 65 files, 1974 passed, 63 skipped (Redis env skips, per REPO.md). No acceptance spec added or edited.
- Invariants encoded: zero packs renders nothing; newest-first order and "1 prompt"/"n prompts"; distinct accessible names from ready-made "Load <name> pack"; load at once vs confirm (Cancel/Confirm); Delete cancel/confirm; focus to next, else previous, else `onEmptied` for both `confirm` values; failed delete moves no focus and calls no `onEmptied`; `disabled` on every control under both `confirm` values and on the open Confirm button; list follows a later `savePack`; module loads and renders with `server-only` throwing.
- Pre-existing tests edited: none. Pinned outputs: none. Not a Bug ticket.

## Doc claims
- Code comments added: `saved-pack-list.tsx:SavedPackListProps.confirm` "Any card holds non-blank text or answers, so a load asks before replacing them." (same wording as `PromptPackPickerProps.confirm`; the prop only switches Load between `ConfirmAction` and a plain button); `onEmptied` "Called when the last saved pack was deleted and the section is gone." (called in `remove` only when no neighbor remains and storage no longer holds the pack).
- No docs changed (ticket: none).

## Mutation checks
Ran in the `mutate-076` scratch (created with `checkout.sh scratch`, then synced to the final test file). Provisioning: `npm ci` through `run.sh`. Scratch removed. `tree-record.sh` on the task checkout before and after: status empty, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (committed tree, unchanged).

Table built from `at 2f535dc73116bfabe4976ff8adf0fff616a63c24 8ff1e3fced560525`; final `mutation-items.sh` at the tip prints the same `at` line and hash. Line numbers are the final test file's. Each break was in `saved-pack-list.tsx` and run with the full test file; the listed line is the item's own failing assertion (the runner script `/tmp/claude-1000/implementer-076/mut.py` prints failing tests and stack lines).

| item (test file line) | break | failing line |
|---|---|---|
| 45 test "renders nothing", 47 | `if (packs.length === 0) return null` to `if (false)` | 47 |
| 50 test lists newest first; 53 | heading text "Your packs" to "Packs" (region name) | 53 |
| 54 | `h2` to `h3` | 54 |
| 55 (order) | `[...packs].reverse().map` | 55 |
| 57 | plural text `n prompt` | 57 |
| 58, 59 (singular) | `"1 prompt"` to `"1 prompts"` (58 holds, 59 is the item) | 59 |
| 60 | 3-prompt row shows `3 prompt` | 60 |
| 63 test, 66 | Load label to `Load <name> pack` (the ready-made name, the rejected alternative) | 66 |
| 67 | Load label to `... saved packs` | 67 |
| 68 | Delete subject to `... saved packs` | 68 |
| 71 test, 75 | drop `wrap-anywhere` | 75 |
| 78 test, 82 | Load plain calls `onLoad` twice | 82 |
| 83 | plain Load passes `{...pack, name: "x"}` | 83 |
| 86 test, 90 | question text changed | 90 |
| 91 | trigger click calls `onLoad` when `confirm` | 91 |
| 95 | Confirm calls `onLoad` twice; also Cancel calls `onLoad` (the claimed "Cancel calls nothing") | 95 |
| 96 | Confirm passes `{...pack, name: "x"}` | 96 |
| 99 test, 103 | Delete question text changed | 103 |
| 105 | a click on Cancel deletes the pack | 105 |
| 108 test, 112 | delete removes the next row's id | 112 |
| 113 | Delete confirm also calls `onLoad` | 113 |
| 114 | `if (neighbor === undefined)` to `if (true)` | 114 |
| 117 test, 122 (precondition order) | reverse order | 122 |
| 124 (both confirm rows) | no focus target set; wrapper only on plain button (fails confirm true row); wrapper only on `ConfirmAction` (fails confirm false row) | 124 |
| 126 | neighbor `packs[index + 1]` only (no previous fallback) | 126 |
| 130 test, 136 | reverse order | 136 |
| 137 | neighbor prefers previous (`packs[index - 1] ?? packs[index + 1]`) | 137 |
| 141 test, 145 | `onEmptied()` called twice | 145 |
| 146 | section never null | 146 |
| 149 test, 157 | storage check removed (`if (false) return`) | 157 |
| 160 test, 169 | same break (stale focus target on later render) | 169 |
| 172 test, 176 | Load disabled ignored: plain (confirm false row), `ConfirmAction` (confirm true row) | 176 |
| 177 | Delete disabled ignored | 177 |
| 181 | Load always disabled: plain (false row), `ConfirmAction` (true row) | 181 |
| 182 | Delete always disabled | 182 |
| 186 test, 192 | open Confirm ignores `disabled` (Delete `disabled={false}`) | 192 |
| 195 test, 197 | never null | 197 |
| 201 | `useState(() => readSavedPacks())` snapshot instead of the hook | 201 |
| 206 test (imports), 209 | `import "server-only"` added to the component | 209 (the `await import`) |
| 215 assertion (Load button renders) | Load label changed | 215 |

Item lines are those of the final `mutation-items.sh` listing; breaks were applied to the component and the failing line was read from vitest's stack output for each.

## Codegen, build, lint
- codegen: not set. `npm run build`: passed. `npm run lint && npm run typecheck`: zero issues (re-run after the final test edits: eslint on `src/components` and typecheck clean).
- `git diff --stat origin/main`: only the two files above.

## Invariant check
- No answer shown before the reveal; one server-side matching function; prompts stay hidden until played: the component reads only the phone's own saved packs and never touches room state, answers, or matching. The component imports no server-only module (the imports test proves it).

## Unverified assumptions added
None.

## Out-of-scope findings
None.

## Verdict
verdict: needs_review
tip: 2f535dc73116bfabe4976ff8adf0fff616a63c24
