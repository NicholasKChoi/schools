# SCH-030 implementer report 5

Status: needs_review

- Ticket: SCH-030, branch sch-030-drink-tally-end-summary, tip 5f7e604547bf28daec4676ca77992a8359ae241d (two commits on origin/main 4267149)
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-030-drink-tally-end-summary

## Files
- src/components/room/player-list.tsx: shows `drinks` after the name outside the lobby; exports `drinkLabel` ("1 drink" / "N drinks").
- src/components/room/summary-view.tsx (new): `SummaryView`, sorted copy by drinks desc (stable ties), inline `columnCount` 1 up to 15 players, 2 from 16, "you" mark.
- src/components/room/room-screen.tsx: `PlayerList` under `RoundView` and `RevealView`; ended = heading, `SummaryView`, `RevealView`, link. The first commit had a `reveal !== null` guard; the second removed it because `RevealView` already returns null for a null reveal (reveal-view.tsx:154), so the guard could not be tested.
- player-list.test.tsx, summary-view.test.tsx (new), room-screen.test.tsx: tests.

## Tests
- Room component dir 157 pass; full `npm test`: 1040 passed, 58 skipped, 0 failed.
- Invariants encoded: counts shown per right player outside lobby and none in lobby; view order kept, "you" marked; counts from `PlayerView.drinks` not reveal (both components); sort desc with view-order ties, no mutation; 1 col at 15, 2 at 16, 30 rendered; removed player absent; no id/token/password text; PhaseView one list in answering/revealed/lobby, none in ended; ended order heading, summary, reveal, link, no buttons; null reveal in ended.
- Pre-existing tests edited: room-screen.test.tsx "maps ended to Game over, the last reveal, and a link home with no host controls" was renamed and extended (summary, order, no player list); its no-button and link assertions are kept. Allowed by the Scope rule (changed behavior). No other pre-existing test changed. `player-list.test.tsx` kept its rows; its `rowNames` reads still hold because default phase is lobby.
- No acceptance spec (none named by ticket; no harness).

## Doc claims
None added (no doc or comment text beyond code; no comments written).

## Pinned outputs
None.

## Mutation checks
Ran in the `mutate-SCH-030` scratch, provisioned with `npm ci`; the scratch was removed afterward. `tree-record.sh` on the task checkout before and after: hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f both times (clean tree, empty status). Each break was reset (`git checkout --`, `git diff --exit-code` clean).
- player-list.tsx: `showDrinks = true` -> lobby row test, room-screen "no drink counts in lobby" fail.
- player-list.tsx: `drinkLabel(view.players[0].drinks)` (wrong player) -> per-phase rows test, room-screen list tests fail.
- player-list.tsx: sorted by drinks (rejected alternative) -> "keeps the view's order" fails.
- player-list.tsx / drinkLabel: always plural -> "reads 1 as a singular drink" (and summary rows) fail.
- player-list.tsx: count from reveal schooled entries (rejected alternative) -> "shows PlayerView.drinks, not the schooled entries" fails.
- player-list.tsx: "you" removed -> view-order/viewer-row test fails.
- summary-view.tsx: sort by name (alternative); no sort (input order); ties reversed by name; sort in place on `view.players`; threshold 15 and 17 (each fails the 15/16 test); "you" removed; count from reveal; `.slice(0,20)` (30 players test); `.slice(1)` (only-given-players test): each fails its own named test.
- room-screen.tsx: `PlayerList` removed from answering (fails answering test), from revealed (fails revealed test); added in ended (fails ended test); added second in lobby (fails lobby one-list test); `SummaryView` removed (fails ended tests).
- reveal-view.tsx:154 null guard removed -> "shows the summary and the link, with no reveal, when ended has a null reveal" fails (throws).
- Incident: another agent (SCH-031) overwrote a shared `/tmp/claude-1000/m.sh` while I ran it, so a few of my early commands ran their script against their scratch (mutate-sch-031). Their scratch files reset (`RESET_OK` printed) and no file of theirs was left changed as far as I could see, but their mutation runs could have been disturbed for a short while. I discarded those outputs and reran the affected breaks with a uniquely named script.

## Build, lint
`npm run lint`, `npm run typecheck`, `npm run build` all pass. No codegen set. Review the diff only touches the five files named above.

## Invariants
No answer shown before reveal (the round view is unchanged, only names and drinks added); no client matching (counts only from `PlayerView.drinks`); prompts untouched.

## Unverified assumptions added
None.

## Out-of-scope findings
None.
