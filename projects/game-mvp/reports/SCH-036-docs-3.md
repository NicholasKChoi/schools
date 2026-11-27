# SCH-036 docs report 3

- Ticket: SCH-036. Branch: sch-036-document-end-summary-layout (created at 9a0bb4c, no commits). Tip: 9a0bb4cb309e752a2643f59c4e0a3607f9b05603. Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-036-document-end-summary-layout

## Important
The only doc this ticket touches, `$PROJECT_DIR/design/M2.md`, is factory state (state branch), not in the code repo; the task branch tracks no doc. I edited it in place at /home/choin/git/schools/.claude/code-factory/projects/game-mvp/design/M2.md and did not commit it; the manager commits state. The task branch holds no change.

## Docs touched
- design/M2.md: `Ended` row of the UI table (line 277).

## Doc claims (code: origin/main 9a0bb4c `src/components/room/summary-view.tsx`)
- "every non-removed player, sorted by drinks descending then join order" (kept): `ranked` sort, stable.
- "name and drink label, right-aligned in its column": `ml-auto` span with `drinkLabel(p.drinks)`.
- "a 'you' marker beside the viewer's own name": `p.playerId === myId && <span>you</span>`.
- "One column up to 15 players, two columns from 16": `TWO_COLUMN_FROM = 16`, `columns`.
- "separated by a gutter ...": `columnGap: COLUMN_GUTTER`.
- "A long name wraps inside its column (an unbroken one breaks mid-word) and is never truncated": name span `minWidth: 0, overflowWrap: "anywhere"`, no ellipsis/truncate.
- "the drink label and the 'you' marker each stay on one line": `NO_WRAP` (`whiteSpace: nowrap, flexShrink: 0`) on both.
- "targeting 30 players in a 390x844 viewport without scrolling (a design target, not enforced or measured)": no code enforces it.

## Removed claims
- "two columns above 15 players" replaced by the explicit rule (same threshold). "compact so 30 players fit" reworded as a target.

## CONTEXT.md Design docs rows
None.

## Checks
No lint/codegen run (no code or repo doc changed). No links added. No pixel/rem values quoted.

## Out-of-scope findings
None.

Status: needs_review
