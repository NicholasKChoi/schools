# SCH-034 docs report 3

- Ticket: SCH-034. Branch: sch-034-context-component-model-host-actions (created from origin/main, tip f3326351261cd631b36845c273ece9e0ae8b1dec, no commits added).
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-034-context-component-model-host-actions
- Status: needs_review (see deviations: file is state, uncommitted; one ticket claim corrected).

## Docs touched

- `/home/choin/git/schools/.claude/code-factory/CONTEXT.md` `## Component model` (state dir, tracked on the state branch, edited in place and left uncommitted; it cannot live on a code-repo task branch). `## Key surfaces` untouched.

## Doc claims (added or changed)

- HTTP API bullet: `{join,state,answer,advance,review,remove,skip,end}/route.ts`. Truth: `git ls-tree` at the base lists exactly advance, answer, end, join, remove, review, skip, state under `src/app/api/rooms/[roomId]/`.
- Game service bullet: `... reviewRound`, `removePlayer`, `skipPrompt`, `endGameEarly`. Truth: `src/lib/game/service.ts` exports (functions) createRoom, joinRoom, getRoomView, submitAnswer, advanceRoom, reviewRound, removePlayer, skipPrompt, endGameEarly (plus types GameDeps, AuthInput).
- Pages bullet: "`host-controls.tsx` (host advance, skip prompt, end game)". Truth: `host-controls.tsx` imports `advanceRoom`, `skipPrompt`, `endGame` from `@/lib/client/api`.
- "`review-controls.tsx` (host reveal review)". Truth: exports `HostReview`, `SelectToggle`, `ReviewButton`.
- "`player-list.tsx` (host removes a player)". Truth: `player-list.tsx` calls `removePlayer(roomId, session, { playerId })`.
- "`summary-view.tsx` (ended screen)". Truth: `room-screen.tsx` renders `SummaryView` (line 163) for the ended view.
- "`how-to-play.tsx` is the explainer on the home and room pages". Truth: used by `src/app/page.tsx` and `src/components/room/room-screen.tsx` (also by round/reveal/lobby views).

## Deviation from the ticket

The ticket asks for `host-controls.tsx (host remove, skip, end)`. The code does not remove players there; removal is in `player-list.tsx`. I described host-controls by what it does and added `player-list.tsx`.

## Removed claims

None.

## CONTEXT.md Design docs rows

None.

## Checks

- Source paths named in the section exist at the base (`git ls-tree` on the checkout HEAD): all route dirs, `host-controls.tsx`, `review-controls.tsx`, `summary-view.tsx`, `how-to-play.tsx`, `player-list.tsx` (the last confirmed by grep in the checkout).
- Lint/codegen/link-check: not run; the only change is a state-dir file outside the code repo, and `commands.codegen` is empty.
- `## Key surfaces` unchanged; no Component model statement contradicts it.

## Out-of-scope findings

None. The manager should commit CONTEXT.md on the state branch.
