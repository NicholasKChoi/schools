# SCH-074 docs report

- Ticket: SCH-074; branch `sch-074-document-player-name-fish-color`; tip `c02dfe813ddc78ef33de0da7fd6477ac63f9afa8`
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-074-document-player-name-fish-color` (created fresh from origin/main; no own-commit check needed)

## Docs touched

- `README.md`: new "Player name colors" section after "Fish motion props".

## Doc claims

- "`PlayerName` takes a `name` and a `color` and sets the span's text color to `fishColorVar(color)`": `player-name.tsx:PlayerName`, `fish-color.ts:fishColorVar`.
- Lobby list, progress list, reveal (`Names`, `RejectedSection`, `LoneAnswer`), summary (`Row`) draw names through `PlayerName`: `player-list.tsx:48`, `round-view.tsx:219`, `reveal-view.tsx:93,131,203`, `summary-view.tsx:41`. Lobby and progress use `PlayerView.color`; reveal and summary use `playerColor`.
- "A name and its fish match wherever the two appear on the same screen": reveal fish use `playerColor` (`reveal-view.tsx:121,156,199`), the progress fish use `playerColor(view.players, id)` (`round-view.tsx:191`), summary `FishTally` gets the same `color` as the name (`summary-view.tsx:81`). The lobby list draws no fish, so the sentence says "wherever the two appear".
- "`playerColor` returns the `color` of the matching `PlayerView`, and `fallbackFishColor(playerId)` when no player has that id; derived from the player id, same every render": `fish-color.ts:playerColor`, `fallbackFishColor` (pure hash).
- "`Unknown player` placeholder in the default text color": `round-view.tsx:219` renders a plain `<span>`.
- "Names inside accessible labels (the `Remove` button in `PlayerList`, the reveal's `Reject` and `Select` buttons) are plain strings and stay uncolored": `confirm-action.tsx` `aria-label`, `reveal-view.tsx` `Reject ${entry.name}'s answer` and `Select ${entry.name}'s answer`.

## Removed claims

None.

## CONTEXT.md Design docs rows

None.

## Checks

- Lint, codegen: not run (`commands.codegen` empty; `npm run lint` does not check Markdown; docs-only diff of README.md).
- `markdownlint` is not in the repo (`npx` failed read-only fs); no docs build.
- Links: the section adds no links, only file and symbol names, no line numbers.

## Out-of-scope findings

- Ticket criterion 1 listed the confirm dialogs: `ConfirmAction` puts the name only in `aria-label`, never in visible confirm text, so the section names accessible labels only.
- The server also fills `PlayerView.color` with `fallbackFishColor` for stored records without a color (`rules.ts:306`); not documented, as the ticket did not ask.

## Verdict

verdict: needs_review
tip: c02dfe813ddc78ef33de0da7fd6477ac63f9afa8
