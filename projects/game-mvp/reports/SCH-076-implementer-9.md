# SCH-076 implementer report 9 (Rework 1)

- Ticket SCH-076, branch `sch-076-saved-pack-list`, tip `2c8c7812c1d0a224f7f23a539759002b374e13cb`, checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-076-saved-pack-list`.
- Checkout call: `checkout.sh task ... origin/main` reused the checkout at 2f535dc (same tip as before; no `origin/<branch>` ref, so no own-commit check).

## Files touched
- `src/components/saved-pack-list.test.tsx`: the four Rework 1 fixes (test-only; component unchanged).

## Rework checklist
- [x] :112 storage assertion `expect(readSavedPacks().map((p) => p.name)).toEqual(["Old"])` added (now line 113).
- [x] :58 break recorded at its own line (B17 below).
- [x] :141 only-row test: outside button appended and removed, `onEmptied` focuses it, assert open Confirm button focused (149), then after Confirm `activeElement` is `outside` (153).
- [x] :71 test renamed `gives the pack name the wrap-anywhere class`.

## Tests
- `saved-pack-list.test.tsx`: 20 passed. Full `npm test`: 65 files, 1976 passed, 63 skipped, 0 failed. Lint and typecheck (`npm run lint && npm run typecheck`): clean. No codegen set. `npm run build` not re-run: only a test file changed since the passing build in report 7.
- Pre-existing tests edited: none (file is new on the branch).

## Doc claims
None added.

## Mutation checks
Table built from `at 2c8c7812c1d0a224f7f23a539759002b374e13cb 9888a5ed4d473bb3`; the final `mutation-items.sh` at the tip prints the same line.
Ran in the `mutate-076` scratch (`checkout.sh scratch`, then `npm ci` through `run.sh`; the branch was committed so no files copied). Script `/tmp/claude-1000/implementer-076/mut.py` applies one break to `saved-pack-list.tsx`, runs the whole test file, resets with `git checkout --`. `tree-record.sh` on the task checkout before and after: empty status, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match). Scratch removed.

Line numbers are the current file's. All items re-run at this tip (lines after 112 shifted).

| item (test line) | break | failing line |
|---|---|---|
| 45/47 renders nothing | `if (false) return null` | 47 |
| 50/53 region | heading text "Packs" | 53 |
| 54 | h2 to h3 | 54 |
| 55 order | `[...packs].reverse().map` | 55 |
| 57 | plural text `n prompt` | 57 |
| 58 | `"1 prompt"` to `"one prompt"` (B17) | 58 |
| 59 | `"1 prompt"` to `"1 prompts"` | 59 |
| 60 | 3-prompt row shows `3 prompt` | 60 |
| 63/66 | Load label `Load <name> pack` (ready-made name, rejected alternative) | 66 |
| 67 | Load label `... saved packs` | 67 |
| 68 | Delete subject `... saved packs` | 68 |
| 71/75 wrap-anywhere class | drop `wrap-anywhere` | 75 |
| 78/82 | plain Load calls `onLoad` twice | 82 |
| 83 | plain Load passes altered pack | 83 |
| 86/90 | question text changed | 90 |
| 91 | trigger click calls `onLoad` when confirm | 91 |
| 95 | Confirm calls `onLoad` twice (Cancel calling onLoad also fails 93/95 claim) | 95 |
| 96 | Confirm passes altered pack | 96 |
| 99/103 | Delete question text changed | 103 |
| 105 | click on Cancel deletes pack | 105 |
| 108/112 | delete removes next row's id | 112 |
| 113 (new) | `deleteSavedPack(pack.id)` replaced by a local `useState` hidden-id set filtered from rows (B16); DOM passes, storage stays `["New","Old"]` | 113 |
| 114 | Delete confirm also calls `onLoad` | 114 |
| 115 | `if (neighbor === undefined)` to `if (true)` | 115 |
| 118/123 precondition order | reverse order | 123 |
| 125 (both confirm rows) | no focus target; wrapper only plain (fails confirm true row); wrapper only confirm (fails confirm false row) | 125 |
| 127 | neighbor `packs[index + 1]` only | 127 |
| 131/137 | reverse order | 137 |
| 138 | neighbor prefers previous | 138 |
| 142/149 open Confirm focused | remove `autoFocus` at `confirm-action.tsx:65` (run in scratch, reset after) | 149 |
| 151 | `onEmptied()` dropped (B18; fails 151, not the focus line) or called twice | 151 |
| 152 | section never null | 152 |
| 153 (new) | `onEmptied()` kept, then `document.activeElement.blur()` so focus falls to body (B19) | 153 |
| 157/165 | storage check removed (`if (false) return`) | 165 |
| 168/177 | same break | 177 |
| 180/184 | Load disabled ignored: plain row, confirm row | 184 |
| 185 | Delete disabled ignored | 185 |
| 189 | Load always disabled: plain, confirm | 189 |
| 190 | Delete always disabled | 190 |
| 194/200 | open Confirm ignores `disabled` (Delete `disabled={false}`) | 200 |
| 203/205 | never null | 205 |
| 209 | `useState(() => readSavedPacks())` snapshot | 209 |
| 214/217 imports | `import "server-only"` added to component | 217 |
| 223 | Load label changed | 223 |

Note: the ticket's example for line 141 (drop `onEmptied()` at `saved-pack-list.tsx:40`) fails the earlier call-count assertion at 151, so the focus assertion at 153 is recorded with the blur-after-`onEmptied()` break instead, which leaves 151 and 152 passing.

## Invariant check
Upheld: the component only reads and edits the phone's own saved packs and imports no server-only module (imports test).

## Unverified assumptions added
None.

## Out-of-scope findings
None.

## Verdict
verdict: needs_review
tip: 2c8c7812c1d0a224f7f23a539759002b374e13cb
