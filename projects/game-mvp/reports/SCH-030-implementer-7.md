# SCH-030 implementer 7 (Rework 1)

- Ticket SCH-030, branch `sch-030-drink-tally-end-summary`, tip `ce04137e912862094afcea80884170ba7e728e75`, checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-030-drink-tally-end-summary`.
- Own-commit check skipped: the checkout has no `origin/<branch>` ref. Tip was unchanged by `checkout.sh` (reused at 5f7e604).

## Files touched
- `src/components/room/summary-view.test.tsx`: tie-order test input reversed per the review rows; removed-player test now has Bob in `view.reveal` only. No production change.

## Required fixes
- [x] Tie-order: `withDrinks(["Ann","Bob","Cy","Di","Eve"],[0,3,1,3,1]).reverse()`, expects `Di3 drinks, Bob3 drinks, Eve1 drink, Cy1 drink, Ann0 drinks`.
- [x] Removed player: `players` Ann, Cy; `reveal.entries` holds Bob (`player000009`); preconditions assert Bob is in reveal entries and not in players before render.
- [x] Breaks recorded for every unbroken assertion (below).

## Tests
`npm test`: 35 files, 1040 passed, 58 skipped (pre-existing skips). `npm run lint && npm run typecheck`: clean. `npm run build`: passes. No codegen set. No pre-existing test edited. No acceptance spec.

## Mutation checks
Ran in scratch `mutate-SCH-030` (task branch plus the edited test committed; provisioned with `npm ci`). `tree-record.sh` on the task checkout before and after: identical (` M src/components/room/summary-view.test.tsx`, hash `cda359a7fd7d26cd782cc99462004a13f51e5fd4`). Every break reset with `git checkout -- <file>` and `git diff --exit-code` (rc 0). Scratch removed.

| Break | Failed assertion |
|---|---|
| `summary-view.tsx` sort comparator `|| a.name.localeCompare(b.name)` (rejected alternative: name tie-break) | tie-order test `toEqual` (got Bob, Di...) |
| comparator `|| a.playerId.localeCompare(b.playerId)` (id tie-break) | tie-order test `toEqual` |
| `summary-view.tsx` no sort, `[...view.players]` | tie-order test; "does not mutate" `rows()[0]` contains "Bob" (got "Ann0 drinks"); viewer-row test |
| `summary-view.tsx` ranking adds reveal entries not in players with drinks 0 | removed-player test `queryByText("Bob")` toBeNull |
| `summary-view.tsx` renders `{p.playerId}` | no-id test (`not.toContain("player000000")`) |
| `summary-view.tsx` renders `view.token` | no-id/token/password test, token check |
| `summary-view.tsx` renders `view.password` | same test, password check |
| `room-screen.tsx` SummaryView above "Game over" heading | ended test `follows(heading, summary)` |
| SummaryView and RevealView swapped | ended test `follows(summary, reveal)` |
| Link moved above RevealView | ended test `follows(reveal, link)` |
| `reveal-view.tsx:154` null returns `<section><h2>{prompt}</h2></section>` | null-reveal test `queryByText("Name an ended state")` |
| `reveal-view.tsx:154` null returns `<p>Schooled!</p>` | null-reveal test `queryByText("Schooled!")` |
| a `<button>` added in the ended branch | `queryByRole("button")` toBeNull, in both ended tests |
| `<Link>` removed from ended | `homeLink` / link lookup, in both ended tests |

## Doc claims
None added.

## Unverified assumptions
None added.

## Out-of-scope findings
None new. Review's non-blocking notes (two-column overlap, `gap-1`, duplicated `withDrinks`) stand and were not touched.

## Status
`needs_review`
