# SCH-084 review 4

- Branch `sch-084-reveal-late-joiner-note`, tip `2ab0835c251fa680b9d4766bd72a87e959933a27`. The base is `origin/main` (`43e18e9`). This is a full first review: no earlier review or acceptance-test report exists for the ticket.
- The diff is `src/components/room/reveal-view.tsx` (+4) and `src/components/room/reveal-view.test.tsx` (+33).

## Blocking findings

1. `src/components/room/reveal-view.tsx:252-253` / `:270` - correctness - **spec gap**
   - **What:** in the reveal of the last round, the note promises a round that never comes. `joinedLate` is `view.phase === "revealed" && viewer.role === "player" && !view.round?.playerIds.includes(viewer.playerId)`, with no check of `view.round.index` against `view.promptCount`. From `revealed` on the last round (`doc.round.index === doc.promptCount - 1`), the host's advance goes straight to `endGame` (`src/lib/game/service.ts:449`). `joinRoom` allows joining in `revealed` (`service.ts:166` rejects only `ended`). So a player who joins during the last round, or during its reveal, reads "you play from the next round", and then the game ends.
   - **Reproduced:** in the preview of the task checkout I set up a 2-prompt room, ended round 1, advanced, ended round 2, then joined "Lee". At 375 px Lee sees "You joined after this round started; you play from the next round." (screenshot `late-lastround-2of2-375.png`, `noteCount: 1`). The input is reachable in production: the public join endpoint in `revealed`.
   - **Why it matters:** the ticket drops the `ended` phase because "the note would be false there". The same falsehood shows here, for every late joiner in the reveal of the final round.
   - **Why NEEDS_SPEC and not a fix:** the code does exactly what Scope says. Scope gives the condition (player outside `round.playerIds`, phase `revealed`) and requires the note to "say they play from the next round". Either fix departs from that text: suppress the note on the last round, or word it differently there. Choosing between them is a behavior decision.

## Acceptance criteria

1. **pass.** `reveal-view.test.tsx:322-331` renders `revealed` with Lee in `view.players` (asserted at :324) and not in `round.playerIds` (asserted at :325). It asserts the exact note text at :329.
   - I ran the test file against the base `reveal-view.tsx` (`43e18e9`) with the branch's tests in my scratch. The test fails at `reveal-view.test.tsx:329:19` with "Unable to find an element with the text: You joined after this round started; you play from the next round.". That is the assertion that names the bug. The 3 table rows pass at the base, as expected.
2. **pass.** `:330` asserts "Waiting for the host" for the same view. The recorded break (waiting line replaced with `null`) fails at :330.
3. **pass.** Row "a player in the round" (`:334`, assertion `:340`) uses `playerViewer` (Ann, in `round.playerIds`). The recorded break shows the note to every player and fails at :340.
4. **pass.** Each of the two remaining rows has a break recorded at :340:
   - "the host": the `viewer.role === "player"` condition dropped.
   - "ended": the phase condition dropped.
5. **pass.** `round-view.test.tsx` is untouched (`git diff` on it is empty). I ran it together with `reveal-view.test.tsx` at the tip: 2 files, 118 tests passed.
6. **pass**, with finding 1 noted. The invariants are listed below.

## Invariants touched

- **No answer shown before the reveal:** holds. The note renders only in `revealed` and holds no answer text.
- **One server-side matching function:** holds. No comparison of answers was added.
- **Prompts stay hidden until played:** holds. No prompt data was added. The view payload is unchanged.
- **Room password gates the room:** not touched. The change adds no route, action, or `src/lib` code.

## Contract checks

- **spec-checklist:** all items hold. No answer is rendered for an unrevealed round. No client sameness check. No route was added. No payload change.
- **Naming:** `joinedLate` states the intent. It mirrors `inRound` in `round-view.tsx:56`, which also binds `const viewer = view.viewer`.
- **Scope:** the change touches no server code, no answering note, and no styling of the waiting line. It respects the Out of scope lists in the ticket, CONTEXT.md and PROJECT.md.
- **Data source:** the check reads `view.round.playerIds` only, as the ticket requires, not `reveal.entries` or `players`.
- **`view.round` null:** in `revealed` the round is never null. `buildRoundView` in `src/lib/game/rules.ts:231` throws otherwise, so the `?.` fallback (which would render the note) cannot be reached in production.
- **Doc claims:** the only added sentence is the UI text. "You joined after this round started" is true for every viewer it shows to: a player outside `round.playerIds` in `revealed` joined after that round's `startRound`. "You play from the next round" is false on the last round (finding 1).
- **Bug record:** the implementer's report records a render-identical stand-in (`false && joinedLate`), not a run at the base. I ran the test at the base myself (criterion 1), and it fails on the bug-naming assertion. See the non-blocking notes.

## Mutation record

- `mutation-items.sh` over `origin/main..tip`: `at 2ab0835c251fa680b9d4766bd72a87e959933a27 7f2c230e0363e1b4`. This equals the hash in `SCH-084-implementer-3.md`.
- **Items with failing breaks on their own lines:** :322 (both name claims, at :329 and :330), :329, :330, and :340 (all three rows, one claim each).
- **Items :324 and :325:** these are the data-precondition assertions that common.md Tests requires. No production break moves them, so I do not count them as missing rows. This follows earlier reviews of this project (for example SCH-010-review-6).
- The rows match the items line by line.

## UI inspection

- **Setup:** I served the task checkout with `npm run dev` on port 3187, with the store variables blanked so the in-memory store was used, and drove it with a Playwright script in my scratch dir.
- **Views loaded:** the `revealed` room page of round 1 of 2, at 375 and 1280 px, as a late joiner (Lee) and as an in-round player (Avery). Also the late joiner on the reveal of round 2 of 2, at 375 px.
- **Clipped overflow:** only `STRONG.sr-only` (the screen-reader-only "you" marker, 1x1 by design). It is the same in every view and not part of the diff.
- **Overlapping siblings:** none.
- **Mid-word wraps:** none. At 375 px the note wraps between words, "play from / the next round.".
- **States compared:**
  - The late joiner sees the note (`noteCount: 1`). The in-round player sees none (`noteCount: 0`).
  - The note uses the same body font and color as "Waiting for the host" (16px/24px bodyFont, rgb(241, 239, 230)) and sits above it with the column gap.
- **Screenshots read:**
  - `late-round1of2-375.png` and `late-round1of2-1280.png`: they render cleanly.
  - `late-lastround-2of2-375.png`: finding 1.
- The server was stopped, and port 3187 is free. The task checkout's `git status` is clean afterwards.

## Linter

`npm run lint && npm run typecheck` in the scratch: clean.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## Non-blocking notes

- **Bug record:** the implementer's "Bug regression at base" section is a mutation stand-in rather than a run at the base. Unlike the stand-ins rejected in earlier reviews, `false && joinedLate` renders the same thing as the base, and my run at the base confirmed it fails at :329. Future Bug tickets should record the base run itself.
- **Out-of-scope finding:** `RoundPanel` in `src/components/room/round-view.tsx:72-73` has the same last-round flaw. During the answering phase of the last round, a player who joins mid-round reads "You joined mid-round; you play from the next round." even though advancing from that round's reveal ends the game (`service.ts:449`). The ticket leaves the answering note out of scope. Whatever the spec decides for finding 1 should probably cover this note too, as a separate ticket or a scope widening.
- **Tests:** whichever behavior the spec picks, the test for it needs a view whose `round.index` is `promptCount - 1`. `makeView` uses `promptCount: 5` and `roundIndex = 1`, so the new tests never cover the last round.

## Coverage

- **Read in full:** the diff, the `RevealView` function, `RoundPanel` (sibling), the `RevealView role` table (test sibling), `room-view-fixture.ts` (exemplar), `buildRoundView` in `rules.ts`, and `advancedDoc` and the `joinRoom` phase guard in `service.ts`.
- **REPO.md review checklist:**
  - Every diff: the change makes no Next.js API use, no request-data read, and no import change to a `"use client"` file.
  - Shared code (`src/components/**`): has no step for this diff besides `next.config.ts`, which is unchanged.
  - App UI: does not apply (the diff touches no `src/app/**`).
- There is no `REVIEW.md` at the repo root. `LESSONS.md` has no entries.
- No LSP tool was available. I found callers by grep: `RevealView` signature unchanged.

## Spec gaps

- Ticket Scope and the wording rule ("must say they play from the next round") do not cover the reveal of the last round (`round.index === promptCount - 1`). There, advancing ends the game (`service.ts:449`), so the required note is false for every late joiner. The spec must decide what that viewer sees: no note (as for `ended`), or a different sentence (for example that the game ends after this round). It must also add a criterion with a test whose view is on the last round. It should also say whether the answering-phase note in `RoundPanel` gets the same treatment. The ticket author decides, with the owner if the wording is a product call.

## Verdict
verdict: NEEDS_SPEC
tip: 2ab0835c251fa680b9d4766bd72a87e959933a27
