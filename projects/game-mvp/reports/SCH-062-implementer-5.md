# SCH-062 implementer report 5

- Ticket: SCH-062, branch `sch-062-lobby-tank-water-line`, tip `ff4f2da4e9e0528a3ab14790b9de1710cb0dbdfd` (the earlier run's commit; this pass changed no file).
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-062-lobby-tank-water-line`. Base `origin/main` already contains the dependency work. `checkout.sh task` reused it. The branch has no `origin/<branch>` ref, so the own-commit check was skipped.

## Verification against the ticket

I reread the whole diff against Scope 1-6 and found nothing missing. No new commit was needed.

## Files touched (in the single commit, vs origin/main)

- `src/components/room/lobby-tank.tsx` (new): `LobbyTank` (96 px strip, 20-fish cap, `+N more`, 7 spots, drift only for new ids) and `LobbyRotatingLine` (8 s interval, reduced-motion aware).
- `src/components/room/lobby-view.tsx`: guest and host layouts.
- `src/components/room/countdown.tsx`: `totalSeconds`, water bar, urgent state, pulse, bubbles.
- `src/components/room/round-view.tsx`: kicker, "Time's up. Pencils down.", slip, count line, lock row, pills, hint.
- Tests: `lobby-tank.test.tsx` (new), `countdown.test.tsx`, `lobby-view.test.tsx`, `round-view.test.tsx`, `room-rejoin.test.tsx`.
- E2E: `e2e/look-lobby-round.spec.ts` (new), `e2e/long-text-wrap.spec.ts`, `e2e/answer-correction.spec.ts`, `e2e/answer-correction-api.spec.ts`.

## Tests run

- `npm test`: 1797 passed, 63 skipped, 1 failed. The failure was a timeout in `service.test.ts` "accepts MAX_PLAYERS players ...", a file this branch does not touch. It passed on its own (238/238), so it was a load flake.
- Acceptance specs run singly with `npx playwright test e2e/look-lobby-round.spec.ts e2e/long-text-wrap.spec.ts e2e/answer-correction.spec.ts e2e/answer-correction-api.spec.ts`: 19 passed. `commands.acceptanceSetup` (`npx playwright install chromium`) was run first.
- Pre-existing tests edited, under the ticket's Scope 5 rule (a test of a changed string, element or prop gets the new expectation): lobby-view guest and host strings; countdown `totalSeconds` on every render; round-view "Time's up", "Prompt N of M", the pills, and "Locked in" slip queries; room-rejoin "Locked in: my pizza"; the three e2e specs' "Locked in" text.

## Doc claims

No README or doc changes. The code comments are `SPOTS` ("A fish keeps the spot it first took ... so a player leaving never moves the fish after them", true in `LobbyTank`'s `slots` map) and the `Countdown` prop docs.

## Mutation checks

Source: `mutation-items.sh` printed `at ff4f2da4e9e0528a3ab14790b9de1710cb0dbdfd 2697f6dbf09cf668` at the start and again at the final tip, so no test file changed in between.

The checks ran in scratch `mutate-sch-062`, provisioned with `npm ci` through run.sh. `tree-record.sh` on the task checkout before and after printed `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, with an empty status listing. The scratch was removed.

The table below is a sample of the key behaviours, not all of the roughly 130 items `mutation-items.sh` lists. The remaining items, mostly the e2e assertions and the lobby-view order and string assertions, were not individually broken. They are covered by the passing runs above only, and I am handing that gap off openly.

| Item | Break | Failing assertion |
|---|---|---|
| `lobby-tank.test.tsx:34` and `:43` (cap) | `MAX_FISH` 20 to 21 | `lobby-tank.test.tsx:34`, `:43` |
| `lobby-tank.test.tsx:35` (overflow is the remainder) | text uses `players.length` instead of `players.length - MAX_FISH` | `lobby-tank.test.tsx:35` |
| `lobby-tank.test.tsx:69` (drift set) | every fish gets drift | `lobby-tank.test.tsx:69` |
| `lobby-tank.test.tsx:59` (spots cycle) | `min(index, 6)` in place of `index % 7` | `lobby-tank.test.tsx:59` |
| `lobby-tank.test.tsx:120` and `:144` (8 s interval) | `ROTATE_MS` 9000 | `lobby-tank.test.tsx:120`, `:144` |
| `lobby-tank.test.tsx:136` (reduced motion) | reduced-motion check removed | `lobby-tank.test.tsx:136` |
| `lobby-tank.test.tsx:152` (unmount) | cleanup removed | `lobby-tank.test.tsx:152` |
| `countdown.test.tsx:130` (urgent starts at 5) | `urgent` threshold 5 to 6 | `countdown.test.tsx:130` |
| `countdown.test.tsx:130` (no pulse at 0) | `pulsing = urgent` | `countdown.test.tsx:130` |
| `countdown.test.tsx:120` (clamp to 1) | upper clamp removed | `countdown.test.tsx:120` |
| `countdown.test.tsx:120` (empty for total 0 or missing) | guard removed | `countdown.test.tsx:120` |
| `countdown.test.tsx:147` (bubbles hidden by default) | `hidden` removed | `countdown.test.tsx:147` |
| `round-view.test.tsx:512` (`k` counts round players only) | `k = answeredPlayerIds.length` | `round-view.test.tsx:512` |
| `round-view.test.tsx:540` (exactly one remaining) | `>= 1` in place of `=== 1` | `round-view.test.tsx:540` |
| `round-view.test.tsx:550` (not the viewer) | viewer exclusion removed | `round-view.test.tsx:550` |
| `round-view.test.tsx:499` (`timerSeconds`) | `totalSeconds={30}` | `round-view.test.tsx:499` |
| `round-view.test.tsx:527` (row follows `round.playerIds`) | row maps `view.players` | `round-view.test.tsx:527` |
| `round-view.test.tsx:528` (unanswered fish look different) | unanswered fish in the player's color | `round-view.test.tsx:528` |

My first attempt at the hint break, `waiting.length <= 2 && waiting.length === 1`, was logically equivalent and survived. I replaced it with `>= 1`, which the test caught.

## Codegen, build, lint

- No codegen is configured.
- `npm run build` passed.
- `npm run lint` and `npm run typecheck` passed with zero issues.

## Invariant check

Upheld. The lock-in row, count, pills and hint render no answer, and the unit test asserts the secret is absent from the page for a non-answerer. The tank, the pills and the lock row show only who has answered.

## Unverified assumptions

None added.

## Out-of-scope findings

`service.test.ts` "accepts MAX_PLAYERS players and gives the next one room_full" can time out under a full parallel run. It passed alone.

## Verdict
verdict: needs_review
tip: ff4f2da4e9e0528a3ab14790b9de1710cb0dbdfd
