# SCH-084 review 8

- Branch `sch-084-reveal-late-joiner-note`, tip `28401b613daadc04047db6461462466517e082c2`, base `origin/main` (`43e18e9`). This is a full review after re-spec 1. Review 4 returned NEEDS_SPEC on the last-round note.
- Diff (`origin/main...HEAD`, 2 commits):
  - `src/components/room/reveal-view.tsx` (+8)
  - `src/components/room/round-view.tsx` (1 line changed)
  - `src/components/room/reveal-view.test.tsx` (+46)
  - `src/components/room/round-view.test.tsx` (+16)

## Blocking findings

None.

## Acceptance criteria

1. **pass.** `reveal-view.test.tsx:322-331` renders a `revealed` view with Lee in `view.players` (checked at :324) and outside `round.playerIds` (checked at :325). It asserts the note text at :329. I put the base `reveal-view.tsx` and `round-view.tsx` into my scratch and ran both test files. The test fails at `reveal-view.test.tsx:329:19`, the assertion that names the bug.
2. **pass.** :330 asserts "Waiting for the host" for the same view. The recorded break (the waiting line hidden when `joinedLate`) fails at :330.
3. **pass.** The table row "a player in the round" (:347) asserts no note at :353. The recorded break shows the note to every player.
4. **pass.** The table rows "the host" (:348) and "ended" (:349) assert no note at :353. Breaks are recorded for dropping the role condition and for dropping the phase condition.
5. **pass.** `git diff origin/main...HEAD` leaves the "RoundView mid-round joiner" test (`round-view.test.tsx:399-409`) unchanged. Its view uses index 2 of 5. It passes at the tip (2 files, 120 tests passed).
6. **pass.** `reveal-view.test.tsx:333-344`:
   - The round before the last (index 3, with `promptCount` 5 asserted at :335) shows the note at :337.
   - The last round (index 4) shows no note at :342 and still shows "Waiting for the host" at :343.
   - Dropping the last-round condition fails :342, which was recorded with the `<=` break. A note that never shows fails :337. At the base, the test fails at :337.
7. **pass.** `round-view.test.tsx:414-424`:
   - On an earlier round (index 3), the note shows at :416.
   - On the last round (index 4), the note is absent at :422, while the prompt still shows at :421 and there is no form at :423.
   - At the base it fails at `round-view.test.tsx:422:60`, which I reproduced.
8. **pass.** See the invariants below.

## Invariants touched

- **No answer shown before the reveal:** holds. Only the visibility of a static note changed, and no answer data is read or rendered.
- **One server-side matching function:** holds. No comparison of answers was added.
- **Prompts stay hidden until played:** holds. The view payload and the server are unchanged.
- **Room password gates the room:** not touched. No route or `src/lib` change.

## Contract checks

- **Data path:** the last-round condition `view.round.index < view.promptCount - 1` matches the server's end-of-game rule in `advancedDoc` (`src/lib/game/service.ts:449`, `doc.round?.index === doc.promptCount - 1` leads to `endGame`). `view.promptCount` is `doc.promptCount` (`rules.ts:308`). A skip on the last round also ends the game (`rules.ts:105`), so the condition holds there too.
- **Source of the decision:** both components decide from `round.playerIds`, as Scope requires, not from `reveal.entries` or `players`.
- **`view.round` null:** the new `view.round !== null` guard replaces the `?.` fallback of review 4. That fallback rendered the note on a null round. A null round cannot happen in `revealed` (`buildRoundView`).
- **spec-checklist:** all items hold. No answer is rendered for an unrevealed round, no client sameness check, no route, no payload change.
- **Naming and contracts:** `joinedLate` states the intent. No CONTEXT.md Key surfaces are touched. Milestone `none`, so there is no design doc.
- **Scope:** the change matches the ticket and the Out of scope lists:
  - No sentence is shown on the last round.
  - The answering note's wording is unchanged.
  - The server, the `ended` phase, and the waiting line's style are untouched.
- **Existing tests:** no pre-existing test assertion was edited.
- **Doc claims:** the implementer's one claim (the note sentence and the conditions of `joinedLate`) matches `reveal-view.tsx:252-257,274`. No comments or docs were added.
- **Bug record:** the implementer ran the new tests against both base source files. They failed at `reveal-view.test.tsx:329`, `:337`, and `round-view.test.tsx:422`, the assertions that name the bug. I reproduced the same three failures and nothing else (3 failed, 117 passed).

## Mutation record

- `mutation-items.sh` over `origin/main..tip` gives `at 28401b613daadc04047db6461462466517e082c2 a970140f31e95443`. This equals the hash in `SCH-084-implementer-7.md`. No acceptance-test report exists for this ticket.
- **Rows checked line by line:** every printed item has a row whose failing line is its own:
  - `reveal-view.test.tsx`: 322, 324, 325, 329, 330, 333, 335, 337, 342, 343, and 353 (three rows).
  - `round-view.test.tsx`: 414, 416, 421, 422, 423.
- **Name claims:**
  - :322 has two claim rows (note at :329, waiting at :330).
  - :333 has three claim rows (no note on the last round at :342, only waiting at :343, note on the round before at :337).
  - `round-view.test.tsx:414` has two claim rows (earlier round at :416, not on the last at :422).
- **Fixture breaks:** :324, :325, and :335 are data-precondition assertions (common.md Tests), and their breaks are in the fixture. That is consistent with review 4.

## UI inspection

- **Setup:** I served the task checkout (`npm run dev`, port 3291, in-memory store) and drove it with `inspect.cjs` from my scratch. The room had 2 prompts, with players Avery and Blake.
- **Views loaded:**
  - Lee joined during answering round 1 of 2: 375 and 1280 px.
  - Round 1 revealed, as Lee: 375 and 1280 px.
  - Round 1 revealed, as Avery (in the round): 375 px.
  - Max joined during answering round 2 of 2: 375 and 1280 px.
  - Round 2 revealed, as Max: 375 and 1280 px.
- **States:**
  - The note count is 1 for the answering view of round 1 and for Lee on the round 1 reveal.
  - The note count is 0 for Avery, for Max on the round 2 answering view, and for Max on the round 2 reveal.
  - "Waiting for the host" is present on every reveal view.
  - The note's style is 16px/24px rgb(241, 239, 230), the same body style as the waiting line.
- **Clipped overflow:** only `STRONG.sr-only`, which is 1x1 by design and not in the diff.
- **Overlapping siblings:** only `path` elements inside the fish SVGs, which is drawing internals.
- **Mid-word wraps:** none.
- **Screenshots read:**
  - `revealed-r1of2-late-375`: the note sits above "Waiting for the host" and wraps between words.
  - `revealed-r2of2-late-375`: no note, waiting line present.
  - `answering-r2of2-late-375`: prompt and progress shown, no note, no form.
- **Cleanup:** the server is stopped (`serve.sh status 3291`: stopped). The task checkout is clean at the tip.

## Linter

`npm run lint && npm run typecheck` in the scratch: clean.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## Non-blocking notes

- **Last-round answering view:** a late joiner on the last answering round now sees the prompt and progress but no input, with no line saying why. The spec chose this (Out of scope: "a different sentence for the last round (none is shown)"). It may be worth a backlog item if the owner wants an explanation there.
- **Ambiguous break row:** the row for `reveal-view.test.tsx:353` "player in the round" describes its break as `includes(...) !== undefined`, which is hard to read as written. Its intent, a note for every player, is a valid break for that row.

## Coverage

- **Read in full:** the full diff, `RevealView` and `RoundPanel` around the change, both test files' fixtures (`makeView`, `withLateViewer`, `renderRound`), `room-view-fixture.ts`, and `advancedDoc`, `skipPrompt` end-of-prompts, and the use of `promptCount` in `service.ts` and `rules.ts`.
- **Conventions:**
  - `const viewer = view.viewer` mirrors `round-view.tsx:56`.
  - Mid-test `cleanup()` matches `reveal-view.test.tsx:488,493` on main.
  - The new describe blocks follow the sibling "RoundView mid-round joiner" and "RevealView role" tests.
- **REPO.md review checklist:**
  - Every diff: no Next.js API use, no request-data read, and no import change to a `"use client"` file.
  - Shared code: has no step for this diff, since `next.config.ts` is unchanged.
  - App UI: does not apply (no `src/app/**`).
- No `REVIEW.md` exists. `LESSONS.md` has no entries. No LSP tool was available. `RevealView` and `RoundView` signatures are unchanged.

## Verdict
verdict: APPROVE
tip: 28401b613daadc04047db6461462466517e082c2
