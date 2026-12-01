# SCH-074 review 3

Docs ticket, risk low. Tip reviewed: c02dfe813ddc78ef33de0da7fd6477ac63f9afa8 (base origin/main). The diff is README.md only, 25 added lines: a "Player name colors" section after "Fish motion props".

## Blocking findings

None.

## Claim check against the code at the tip

- `PlayerName` takes `name` and `color` and sets the span's color to `fishColorVar(color)`. True (`src/components/room/player-name.tsx`, `src/lib/game/fish-color.ts`).
- Call sites:
  - Lobby: `player-list.tsx:48` passes `p.color`.
  - Progress list: `round-view.tsx:219` passes `player.color`.
  - Reveal: `reveal-view.tsx:93`, `131` and `203` pass `playerColor`. These are `Names`, `RejectedSection` and `LoneAnswer`.
  - Summary: `summary-view.tsx:41` takes `color` from `playerColor` (line 81).
  - All true.
- A name and its fish match "wherever the two appear on the same screen". True.
  - Reveal fish use `playerColor` (lines 121, 156, 199).
  - The progress fish use `playerColor` (`round-view.tsx:191`).
  - Summary `FishTally` gets the same `color` as the name.
  - The lobby draws no fish, and the wording covers that.
- `playerColor` returns the matching `PlayerView`'s color, else `fallbackFishColor(playerId)`. The fallback is a pure hash of the id, so it is stable across renders. True. A removed player's reveal entry is that case, and both its name and its fish use `playerColor`.
- The progress-list `Unknown player` placeholder is a plain `<span>` with no color. True.
- Accessible labels stay uncolored. True.
  - The `Remove` button gets a plain-string `aria-label` through `confirm-action.tsx` (lines 47 and 67).
  - The reveal's `Reject` and `Select` labels are plain template strings (`reveal-view.tsx:81`, `206`).
  - The README names only accessible labels. It leaves out the ticket's "confirm dialogs" because the name never appears in visible confirm text, and the implementer reported this.
- The section names code by file and symbol, with no line numbers. True.

## Acceptance criteria

1. Pass. Each claim in Scope is stated and true.
2. Pass. The removed-player fallback color and the `Unknown player` default text color are both stated.
3. Pass. Code is named by file and symbol only.
4. Pass. Only README.md changed. I did not run `npm run lint` or `npm test`, since the diff has no code.
5. Pass. No INVARIANTS.md entry is affected, because the diff is documentation only.

## Other checks

- Linter and review bot: not run. The diff is Markdown only, and the lint command does not lint Markdown. The implementer's report records the same.
- Mutation records, UI inspection and Bug-type checks: not applicable to a Docs ticket.
- Convention: heading level and style match the neighbouring README sections.

## Non-blocking notes

- The server also fills `PlayerView.color` with `fallbackFishColor` for stored records that have no color (`rules.ts:306`). The README does not mention it, and the ticket did not ask for it.

## Coverage

Reviewed README.md and the full diff, plus `fish-color.ts`, `player-name.tsx`, `player-list.tsx`, `round-view.tsx`, `reveal-view.tsx`, `summary-view.tsx` and `confirm-action.tsx` at the tip. I used no scratch checkout and read the task checkout read-only, so there is nothing to remove.

verdict: APPROVE
tip: c02dfe813ddc78ef33de0da7fd6477ac63f9afa8
