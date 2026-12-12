# SCH-086 docs report 4 (Rework 1)

- Ticket: SCH-086, branch `sch-086-document-late-join-rule`, tip `e69b7443126b52d90df8618264a5ea2534f8fd99`
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-086-document-late-join-rule`
- Own-commit check: skipped (the checkout has no `origin/<branch>` ref); tip before and after the call was ba3c64e.

## Docs touched

- `README.md`: "Joining after a room has started", the password/name sentence only. The Rework 1 box is ticked in the ticket.

## Doc claims

- "The password and name checks apply in each of those phases; a join to an ended game gets `game_ended` before either check runs." True per `src/lib/game/service.ts:joinRoom`: the `ended` check throws `game_ended` (line 166-167) before `verifyPassword` (169) and `normalizeName` (172).

## Removed claims

- "The password and name checks apply in every phase." It was untrue for `ended`, per the same lines.

## CONTEXT.md Design docs rows

None.

## Lint, codegen, link-check

- No lint, codegen, or link command was run: text-only edit of one sentence, and no links were added.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: e69b7443126b52d90df8618264a5ea2534f8fd99
