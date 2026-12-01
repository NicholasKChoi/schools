# SCH-074 review 4

Tip reviewed: c02dfe813ddc78ef33de0da7fd6477ac63f9afa8. Base: origin/main. Rerun of review 3, which lacked a verdict block.

## Blocking findings

None.

## Claims checked against the code at the tip

- The README says `PlayerName` sets the text color to `fishColorVar(color)`. `player-name.tsx` does this, and `fishColorVar` returns `var(--f{n+1})`. True.
- The README lists the lobby `PlayerList`, the progress list `ProgressList`, the reveal (`Names`, `RejectedSection`, `LoneAnswer`) and the summary `Row` as drawing names through `PlayerName`. True: `player-list.tsx:48`, `round-view.tsx:219`, `reveal-view.tsx:93,131,203`, `summary-view.tsx:41`.
- Lobby and progress list names use `PlayerView.color`. Reveal and summary names use `playerColor`. True.
- A name and its fish match where both appear on one screen. True: the reveal fish use `playerColor` (`reveal-view.tsx:121,156,199`), the progress fish use `playerColor` (`round-view.tsx:191`), and the summary `FishTally` takes the same `color` as the name. The lobby draws no fish, so "wherever the two appear" holds.
- `playerColor` returns the matching `PlayerView.color`, else `fallbackFishColor(playerId)`. True. `fallbackFishColor` is a pure id hash, so the color is the same on every render.
- A removed player's reveal entry, name and fish alike, takes the fallback color. True.
- The progress list's `Unknown player` placeholder is a plain `<span>` in the default text color. True (`round-view.tsx:219`).
- Names in accessible labels stay uncolored. True. The `Remove` button's `aria-label` is the plain `name` string (`confirm-action.tsx:47`). The reveal's `Reject` and `Select` labels are plain template strings.
- The section names code by file and symbol, with no line numbers. True.
- The README leaves out the ticket's "confirm dialogs". The name never appears in visible confirm text, so the section names accessible labels only. This is accurate and not a defect.

## Acceptance criteria

1. Pass. Every Scope claim is stated and true.
2. Pass. The fallback color for a removed player's reveal entry and the default text color of `Unknown player` are both stated.
3. Pass. Code is named by file and symbol only.
4. Pass. The diff is README.md only (25 insertions). I did not run lint or tests, because there is no code change.
5. Pass. No INVARIANTS.md entry is affected by a docs-only diff.

## Invariants touched

The diff touches none. The ticket's listed invariants hold because no code changed.

## Bot reconciliation

Not run. The diff is Markdown only.

## Non-blocking notes

- The server also fills `PlayerView.color` with `fallbackFishColor` for stored records that have no color (`rules.ts:306`). The README does not mention it, and the ticket did not ask for it.

## Coverage

Reviewed the README.md diff, `fish-color.ts`, `player-name.tsx`, and the `PlayerName` call sites in `player-list.tsx`, `round-view.tsx`, `reveal-view.tsx` and `summary-view.tsx`. I also read `confirm-action.tsx` for the labels. The scratch checkout is removed. I ran no linter, bot, mutation, or UI inspection, none of which apply to a Docs ticket.

## Verdict

verdict: APPROVE
tip: c02dfe813ddc78ef33de0da7fd6477ac63f9afa8
