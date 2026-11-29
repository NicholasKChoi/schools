# SCH-062 ticket report (new)

File: `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-062-lobby-tank-water-line.md`

## Summary

"Put the lobby in a fish tank, add the round's lock-in row, and drain the countdown as a water line". Feature, M5, web-app, risk standard, about 195 business-logic lines (`lobby-tank.tsx` ~80, `lobby-view.tsx` ~25, `countdown.tsx` ~40, `round-view.tsx` ~50). Depends on SCH-058 and SCH-059, which depends on SCH-057, so SCH-057 is transitive. The criteria cover:

- the 20-fish cap and `+N more`;
- the seven-spot cycle;
- drift only for new ids (ref-tracked);
- no exit animation;
- the 8 s rotating line with the reduced-motion stop and timer cleanup;
- the guest and host lobby layouts;
- the countdown fill fraction and clamps;
- the urgency boundaries at 6, 5, 1 and 0 s, with the pulse at 5..1 only;
- `timerSeconds` passed through;
- the round copy, the lock row following `round.playerIds` with the `playerColor` fallback, `k of n` counted over round players, the pills, and the "Just one more" hint cases;
- no answer text outside the own "Locked in" line;
- the e2e spec `look-lobby-round.spec.ts` (both themes, reduced motion, 96 px tank, pulse and red bar);
- `long-text-wrap.spec.ts` kept green with its own-answer element.

Diagrams: none (single component, no control loop change). The ticket carries the template's one-line "no diagram required" sentence.

## Readings applied (the plan's Design questions)

- Row 4: the host lobby keeps "You are hosting this room" and the tank, with no "Class is in session." and no rotating line. The host's pun is SCH-060's, in `host-controls.tsx`.
- Row 5: the report-only lines stay out.
- Row 8: `PlayerList` is not restyled.

## Judgment calls

- Fish present at the first render of a mounted tank appear in place, with no drift. Only ids that arrive later drift. This follows the mockup's note "in the game, only new arrivals animate" and avoids replaying on every mount. The design's "ids drawn tracked in a ref" is compatible with it. Say if you want the first mount to animate too.
- The rotating line is a second export of `lobby-tank.tsx`, rendered by `LobbyView` for guests only. The design's `LobbyTank` props are only `{ players }`, so the host-only absence cannot live inside `LobbyTank`. Its name is left to the implementer.
- The rotating-line strings are the mockup's three `LINES`, quoted from the mockup because the design makes it the string source.
- The pulse scales a block element, which could widen the page at 375 px. A criterion and an e2e check cover this.
- The urgent state (5 s or fewer) is reached in e2e through the page clock or a real 30 s room. The implementer chooses. One risk to watch: the room poll recomputes the client clock offset after a clock jump, so `fastForward` may need care.

## Overlap and ownership

- SCH-060 owns `host-controls.tsx` and `player-list.tsx`; this ticket edits neither. No scope path overlaps SCH-060's list.
- This ticket owns `e2e/long-text-wrap.spec.ts`.
- This ticket also edits the own-answer queries in `e2e/answer-correction.spec.ts` and `e2e/answer-correction-api.spec.ts`. Those two files appear in no sibling ticket I read.
- No overlap with SCH-061, which is not on disk yet. It owns `reveal-view.tsx`, which this ticket does not touch.
- No deletion by a later ticket conflicts.

## Tests the change breaks (named in Scope as examples, plus a rule)

- `lobby-view.test.tsx`: the exact "Waiting for the host to start" text gains a period, and the host's absence assertion on it must move to the new text or it can no longer fail.
- `countdown.test.tsx`: `totalSeconds` is now required.
- `round-view.test.tsx`: the "Time's up" helper, "Prompt 3 of 5", the answered/waiting rows, and the "Your answer:" queries.
- `room-rejoin.test.tsx`: the "Your answer:" query.
- e2e: the "Your answer: Krillin" queries in the two answer-correction specs, and the own-answer line in `long-text-wrap.spec.ts`. The `getByText("Waiting for the host to start")` calls in the other specs are substring matches and are unaffected.

## Unverified assumptions listed

- `matchMedia` reduced-motion under Playwright emulation (jsdom has none).
- The Tailwind `--animate-*` keys become `motion-safe:` utilities, and the mockup's `pulse` replaces Tailwind's built-in `animate-pulse`.

## Lint

`ticket-lint.py --graph --spec origin/main` exits 0. It first flagged that the Invariants field was missing "Room password gates the room", because the Scope names the dependency's `src/lib/game/fish-color.ts`. That is fixed. The low-ticket self-check does not apply because the ticket is standard.

## Open questions

none

## Scratch

No scratch checkout was made. All reads were `git show origin/main:<path>` against `origin/main` at 42a9263.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-062-lobby-tank-water-line.md
risk: standard
questions: 0
