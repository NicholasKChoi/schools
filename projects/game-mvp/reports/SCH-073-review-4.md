# SCH-073 review 4

- Branch `sch-073-player-name-fish-color`, tip `217c0f0e6fc94b7e58bd351bc60ae8f36906d84c`, base `origin/main` (49bb4b4). Full review (first review of this ticket).
- Scratch: `worktrees/review-sch-073-player-name-fish-color` (removed after this report).

## Blocking findings

None.

## Acceptance criteria

1. Name color per site, two colors differ - **pass**. `PlayerName` (`player-name.tsx:13`) sets `color: fishColorVar(color)`; used at `player-list.tsx:48`, `reveal-view.tsx:93` (Names: schooled and no-answer runs), `:131` (RejectedSection), `:203` (LoneAnswer), `round-view.tsx:219` (ProgressList), `summary-view.tsx:41`. Tests: `player-list.test.tsx:40`, `reveal-view.test.tsx:175` table (schooled, lone, disqualified, no-answer, left-room rows), `round-view.test.tsx:535`, `summary-view.test.tsx:40`. I ran the four test files against the base production files in my scratch: all 10 new tests fail on their color assertion (`expected '' to be 'var(--fN)'` / `expected ['', '', '']`), including `summary-view.test.tsx:45`, which the implementer's base run did not show.
2. Name color = own fish, not row index - **pass**. Player list colors `[3,0,4]` vs rows 0..2; summary colors `[4,1,2]` with a drinks sort that reorders rows (guarded by `:46`); progress list CAT (color 2) at row 0, ANN (color 0) at row 1; reveal colors differ from the fixture's `i % 5`. `reveal-view.test.tsx:188` compares Lou's name color with Lou's fish color. Implementer's row-index breaks fail each.
3. Removed player's reveal entry gets `fallbackFishColor` - **pass**. `playerColor` falls back (`fish-color.ts:26`); Gus row (`reveal-view.test.tsx:181`) expects `var(--f3)` (fallback 2, not 0, so the "no fallback, `?? 0`" break fails; confirmed by the base run's `expected '' to be 'var(--f3)'`).
4. "Unknown player" keeps default color - **pass**. `round-view.tsx:219` renders a plain `<span>`; `round-view.test.tsx:545` asserts `""`; the colored-placeholder break fails it.
5. Accessible names unchanged - **pass**. Labels at `reveal-view.tsx:81,138,206` and the `subject={p.name}` at `player-list.tsx:55` are untouched; existing tests assert them (`reveal-view.test.tsx:474-487` the full Reject/Select/Undo label list; `player-list.test.tsx:154-156` "Confirm remove Bob" / "Remove them").
6. Existing text queries still match one element - **pass**. Name stays one span holding only the name; all pre-existing tests in the four files pass unchanged (324 passed in `src/components/room`).
7. lint, typecheck, test - **pass**. I ran `npm run lint && npm run typecheck` (clean) and `npm test` (61 files, 1881 passed, 63 Redis skips, environmental per REPO.md).
8. No INVARIANTS.md regressions - **pass** (below).

## Invariants touched

- No answer shown before the reveal (`src/components/**`): holds. ProgressList still renders only names and locked-in state; no answer data read.
- One server-side matching function (`src/**`): holds. No comparison of answers added.
- Prompts stay hidden until played (`src/**`): holds. No payload or prompt read changed.
- Room password gates the room: not touched (no route, action, or `src/lib/**` change).

spec-checklist: Contracts (no new field/API names; `PlayerView.color`, `fishColorVar`, `playerColor` used as named in the ticket), Scope (no out-of-scope work: fish, tokens, server assignment, dialogs, aria-labels, join form untouched; no open question), Naming (`PlayerName` states intent), Game rules items: all hold.

## Test record checks

- Pre-existing tests edited: only imports (`fishColorVar`, `within`) and added tests; no assertion changed. Matches the ticket's existing-test rule.
- `mutation-items.sh` over `origin/main`: `at 217c0f0e… 8aa61d4368b08621`, equal to the hash in implementer-3's Mutation checks. Every item (tests 40, 175, 188, 535, summary 40; rows 176-181; assertions 45, 185, 192, 543-545, summary 45/46) has a row with a failing break on its own assertion line. The row-index breaks are the rejected alternative the test names state.
- Bug regression record: present; it missed the summary test's base result (output truncated). I closed that gap by running the four test files against base production code in my scratch: all 10 fail on the color assertion that names the bug, none on setup.

## UI inspection

Served the task checkout with `npm run dev -- --port 3217` (store env blanked to force the in-memory store), `inspect/inspect.cjs` with the checkout's Playwright. One room, host session, players Ann, Bob, Cy, Ray, prompt "Name a food". Loaded at 375 and 1280 px, light and dark media emulation:

- Lobby (player list): names Ann/Bob/Cy/Ray computed `rgb(143,227,214)`, `rgb(255,179,122)`, `rgb(205,184,255)`, `rgb(162,198,255)` (`--f1`..`--f4`), matching their fish in the lobby pond. No document overflow, no clipped boxes, no overlapping siblings except svg path/circle inside fish icons. One mid-word wrap flag at 375 on the room-link URL (`http://localhost:3217/r/...`), pre-existing and not in the diff.
- Answering (Ann locked in): "Answers in" names in each player's color; the drinks list below also colored. No overflow, clipping, or mid-word wraps.
- Reveal (Ann+Bob schooled on "Pie", Cy lone "Taco", Ray rejected "Spam"): each name's computed color equals its own fish's color in the same card (Ann `--f1`/Bob `--f2` under the two-fish school, Cy `--f3`, Ray `--f4`). Only clipped boxes are `strong.sr-only` (by design). No overflow or mid-word wraps.
- Ended (report card + last reveal): report-card names take their fish-tally colors; layout unchanged, `font-bold` and wrap styles kept. One script flag (an "Ann"/"Bob" span with body color) is the `inline-flex` wrapper around the name in `Names`, whose child name span is colored: false positive.
- Screenshots read: `lobby-1280-light`, `answering-375-light`, `summary-375-light` (ended screen incl. reveal). Light and dark runs produced identical computed colors (the app rendered its dark palette in both), so the light-palette rendering was not separately observed; the ticket's hand-checked contrast covers both palettes.

## Bot reconciliation

No `reviewBot` block in REPO.md: section skipped.

## Conventions

- `player-name.tsx` omits `"use client"`, like the other presentational leaf components (`fish/fish.tsx`, `fish/fish-tally.tsx`); it is imported only by client files.
- Inline `style={{ color: fishColorVar(...) }}` matches `fish/fish.tsx:46`. The tests read `style.color`, the same approach the existing fish-color tests use (`reveal-view.test.tsx:72` `fishColors`).
- Tests use the `room-view-fixture` builders (`makePlayers`, `makeRoomView`) and an `it.each` table for the reveal sites, per the exemplars.
- Review checklist, Every diff: no Next.js API use in the diff; no request-data reads added; the changed `"use client"` files import only client-safe modules (`@/lib/game/fish-color`, `./player-name`). Shared code: no `next.config.ts` change. App UI section: no `src/app/**` change.

## Non-blocking notes

- `PlayerName` applies `color` after `...style`, so a caller's `style.color` cannot override it. That suits a component whose job is the color; `Fish` does it the other way round (`fish.tsx:46`). No caller passes a color today.
- Doc proposal from the implementer (README line that names take the fish color) is left to the manager, per the ticket's Docs line.

## Coverage

Reviewed every changed file: `player-name.tsx`, `player-list.tsx`, `reveal-view.tsx`, `round-view.tsx`, `summary-view.tsx` and their four test files; `fish-color.ts`, `room-view-fixture.ts`, `fish/fish.tsx` for context. Searched `src/components` and `src/app` for other visible `.name` renders: only pack names, aria-labels, the confirm `subject`, and join-form errors remain, all excluded by the ticket. LESSONS.md has no entries; no REVIEW.md at repo root. No design doc (Milestone none). Ran no acceptance or e2e tests.

## Verdict
verdict: APPROVE
tip: 217c0f0e6fc94b7e58bd351bc60ae8f36906d84c
