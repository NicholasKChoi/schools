# SCH-073 implementer report 3

- Ticket SCH-073, branch `sch-073-player-name-fish-color`, tip `217c0f0e6fc94b7e58bd351bc60ae8f36906d84c` (one commit on origin/main 49bb4b4)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-073-player-name-fish-color`

## Files touched

- `src/components/room/player-name.tsx` (new): `PlayerName({name, color, className, style})`, one `<span>` with `color: fishColorVar(color)`; forwards `className` and `style` (spec-gate note).
- `src/components/room/player-list.tsx`: name uses `PlayerName` with `p.color`.
- `src/components/room/reveal-view.tsx`: `Names`, `RejectedSection`, `LoneAnswer` use `PlayerName` with `playerColor(players, entry.playerId)`; `Names` now takes `RunProps` (players passed from the schooled and no-answer sections).
- `src/components/room/round-view.tsx`: `ProgressList` looks up the player; known id gets `PlayerName` in `player.color`, unknown id keeps a plain `<span>Unknown player</span>`.
- `src/components/room/summary-view.tsx`: `Row` name uses `PlayerName` with the row's `color`, keeping `font-bold` and the `minWidth`/`overflowWrap` style.
- Tests added in `player-list.test.tsx`, `reveal-view.test.tsx`, `round-view.test.tsx`, `summary-view.test.tsx` (imports edited: `fishColorVar`, `within`).

A search of `src/components` for other `.name` renders found only aria-labels, the confirm `subject`, pack names and the join-form error, all excluded.

## Tests

`npm test`: 61 files, 1881 passed, 63 skipped (Redis environment skips). Final `src/components` run: 483 passed.
Invariants encoded: each name's inline color equals `fishColorVar` of its own player's color (not row index or sorted position); a reveal entry for a removed player gets `fallbackFishColor`; the "Unknown player" placeholder stays uncolored; name text stays one element (existing text-lookup tests pass unchanged); name color equals the same player's fish color in the reveal.
No acceptance spec added or edited.
Criterion 5 (aria-labels, remove confirm text): already asserted by existing tests (`reveal-view.test.tsx` around lines 437-447 for Reject, Undo and Select labels; `player-list.test.tsx` "Confirm remove Bob" with "Remove them"), unchanged and passing, so I added no new test.

Pre-existing tests edited: none (only imports, plus new tests). No assertions changed.

## Doc claims

None added (no doc or comment text written).

## Pinned outputs

None.

## Bug regression

Base 276eb77 (origin/main at checkout, `regress-sch-073` scratch): the four edited test files copied in and run with `npx vitest run src/components/room` after `npm ci`. 10 tests fail, each on the color assertion, for example `expected '' to be 'var(--f5)'` (reveal Zed), `expected [ '', '', '' ] to deeply equal [ 'var(--f4)', 'var(--f1)', ... ]` (player list), `expected '' to be 'var(--f3)'` (round-view progress list). The output was cut at 30 lines, so the summary test's base result was not seen. Scratch removed.

## Mutation checks

`at 217c0f0e6fc94b7e58bd351bc60ae8f36906d84c 8aa61d4368b08621` (the table was built from the earlier run `at bbd1289... f232a855c942d84a`; I then deleted two data-guard assertions in `reveal-view.test.tsx` that no production break can fail, and re-ran the breaks with the shifted lines. Lines below are at the final tip.) Breaks ran in the `mutate-sch-073` scratch. `tree-record.sh` of the task checkout before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, clean status listing, identical. Provisioning in the scratch: `npm ci` via run.sh. Scratch removed.

| Item | Break | Failing assertion |
|------|-------|-------------------|
| `player-list.test.tsx:40/45` | `player-list.tsx` PlayerName color `p.color` to `view.players.indexOf(p) % 5` (row index, the rejected alternative) | `player-list.test.tsx:45` |
| `reveal-view.test.tsx:176` Zed (schooled) | `Names` color to `i % 5` (row position) | `:185` |
| `reveal-view.test.tsx:177` Yan (schooled) | same break | `:185` |
| `reveal-view.test.tsx:180` Nia (no answer) | same break | `:185` |
| `reveal-view.test.tsx:179` Ray (disqualified) | `RejectedSection` color to `0` | `:185` |
| `reveal-view.test.tsx:178` Lou (lone) | `LoneAnswer` color to `0` | `:185` |
| `reveal-view.test.tsx:181` Gus (left room) | `LoneAnswer` color to `players.find(...)?.color ?? 0` (no fallback) | `:185` |
| `reveal-view.test.tsx:192` (name matches fish) | `LoneAnswer` color to `0` | `:192` |
| `round-view.test.tsx:543` Cosima | `ProgressList` color `player.color` to `0` | `:543` |
| `round-view.test.tsx:544` Annika | color to `2` | `:544` |
| `round-view.test.tsx:545` Unknown player | placeholder replaced by `PlayerName ... color={0}` | `:545` |
| `summary-view.test.tsx:45` | `Row` color to `0` | `:45` |
| `summary-view.test.tsx:46` | drop the `.sort` in `SummaryView` | `:46` |

## Build, lint, codegen

No codegen. `npm run build` passes. `npm run lint` (eslint) and `npm run typecheck` pass with zero issues. The shared component forwards `className` and `style`; the pre-existing summary test of computed `minWidth`, `overflowWrap` still passes.

## Invariant check

No answer shown before the reveal, one matching function, prompts hidden until played: upheld. The change only styles names the views already render and reads no answer, prompt or matching result.

## Unverified assumptions added

None.

## Out-of-scope findings

- Doc proposal (ticket asked for it in the report): a README line that player names take their fish color on the lobby, answering, reveal and ended screens.

## Verdict
verdict: needs_review
tip: 217c0f0e6fc94b7e58bd351bc60ae8f36906d84c
