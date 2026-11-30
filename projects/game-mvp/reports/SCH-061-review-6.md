# SCH-061 review 6

Branch `sch-061-reveal-schools`, tip `3cae3b571be508419a9e644a540f1899bbe0288e`, base `origin/main` (merge-base; `origin/main` is 2 commits ahead, no conflict in the 3 touched files). Full review (first review of this ticket). Scratch `worktrees/review-sch-061-reveal-schools`.

Diff: `src/components/room/reveal-view.tsx`, `src/components/room/reveal-view.test.tsx`, `e2e/look-reveal.spec.ts` (new).

## Blocking findings

1. `src/components/room/reveal-view.tsx:31` (the `Stamp` span's `font-pencil` class) - contract - The stamp is drawn in `font-pencil` (Caveat), as the ticket's Scope 1 says ("in the pencil font") and as the mockup's `.stamp` does. But `design/M5.md` Contracts, Fonts (owner 2026-11-29) says: "`h1` and the SCHOOLED stamp use `font-display` (Cabin Sketch)." - why it matters: the ticket and the design contract disagree on the stamp's font, so the code cannot match both. - direction: spec decision (see Spec gaps). Once decided, either keep `font-pencil` and fix the design sentence, or switch the class to `font-display`.

2. `src/components/room/reveal-view.test.tsx:116` - test - The test is named "renders each lone answer as its own card with ... a caption, the name and the answer once", but none of its assertions checks the name. Criterion 3 requires the name on a lone card. Deleting `<span className="font-medium">{entry.name}</span>` at `reveal-view.tsx:202` leaves this test passing: `:319` in another test catches that break, and per the Bar that does not cover this one. - direction: in this test, add `expect(mia.querySelector("span.font-medium")?.textContent).toBe("Mia")` and the same for `bob` with `"Bob"`. Break it fails on: deleting the name span at `reveal-view.tsx:202`. The value goes from "Mia" to `undefined`. Precondition: the default view has Mia and Bob as lone entries, which `:120`/`:122` already establish. While there, either assert the caption on `bob` too, or narrow the name to say Mia's card has the caption.

3. `$PROJECT_DIR/reports/SCH-061-implementer-5.md` Mutation checks - test - The mutation record is incomplete. The `mutation-items.sh` hash matches (`f7d8271569e981cd` at `3cae3b5`), so I checked it row by row. The report says itself that it ran 12 breaks over about 110 items, and that "Items without their own break are not individually checked." These items that `mutation-items.sh` prints have no row:
   - e2e `look-reveal.spec.ts`: `:28`, `:68`, `:73`, `:80`, tests `:97`, `:153`, `:187` (none of their items has a row), `:98`, `:99`, `:100`, `:101`, `:114`, `:115`, `:116`, `:117`, `:124`, `:128`, `:130`, `:132`, `:148`, `:149`, `:157`, `:166`, `:170`, `:171`, `:180`, `:201`, `:205`.
   - unit `reveal-view.test.tsx`: `:93`, `:96`, `:97`, `:98`, `:104`, `:105`, `:106`, test `:110`/`:113`, `:120`, `:121`, `:122`, `:123`, `:124`, `:127`, `:128`, `:129`, `:142`, `:147`, `:164`, `:179`, `:181`, `:192`, `:193`, test `:200`/`:205`/`:206`, test `:211`/`:216`, test `:224`/`:229`/`:230`/`:231`, `:239`, `:240`, `:242`, `:244`, `:245`, `:246`, `:248`, `:284`, `:286`, `:289`, `:290`, `:291`, `:292`, `:300`, `:302`, `:318`, test `:322`, `:339`, `:352`, `:373`, `:374`.

   Several of these are criteria whose rejected alternative the ticket names:
   - `:374`: an unprefixed `animate-*` class.
   - `:205`: a text-merging `sameRun`, written as a working implementation, not "no implementation to break".
   - `:216`: `Phrase` restored.
   - `:192`/`:193`: `max={9}`, or no cap passed through.
   - e2e `:166`: card key changed per render, then a poll.
   - e2e `:201`/`:205`: an overlay or a `disabled` while animating.
   - e2e `:114`-`:117`: stamp positioned outside the top row.

   - why it matters: an item with no failing break may be dead, and acceptance-test only re-checks its own tests.
   - direction: run one break per listed item in a `mutate-<id>` scratch (common.md Tests). Record each with its own failing `file:line` in a new implementer report, and quote the `mutation-items.sh` `at` line. Delete or rewrite any item that no break can fail.

## Acceptance criteria

1. School section: heading, stamp "SCHOOLED −1", member-colored fish in order, names in own elements, one hidden "Schooled!". **Pass**: `reveal-view.test.tsx:88` (`:97`-`:101`). Colors 0/1 in order; stamp text checked.
2. Stamp by place, SEE ME later, none on other cards, `aria-hidden`. **Pass**: `:159` (lone card first, three schools, then no-answer and rejected), `:175`; `reveal-view.tsx:224`/`:230` use the index of the first `school` run. See note 1 on the group-number alternative.
3. (respec 1) Lone answer. **Pass on the code** (`reveal-view.tsx:193`-`211`):
   - The unit test asserts the `flip` rendering (`motion-safe:animate-bobflip`, `:125`).
   - Color, caption, answer once, no stamp, no "Schooled!" are asserted.
   - Pizza/PIZZA as two cards: `:200`.
   - The test's name claim "the name" is unasserted (blocking finding 2).
4. (respec 1) No-answer and rejected runs. **Pass**:
   - Belly-up marker `style.transform = rotate(180deg)` on the no-answer fish and absent on the lone fish (`:247`/`:248`).
   - Muted outline fish (`:245`/`:246`).
   - Rejected: heading, struck-through answers, one colored fish per entry with a red bar (`:295`), caption for host and player, Undo for host only (`:280` table).
5. Cap 8 / 9 with `×9` and all names. **Pass**: `:184` table.
6. Fallback color for a removed player. **Pass**: `:140`, with the precondition that no fallback is color 0 (`:142`).
7. No phrase rendered. **Pass**: `:211`. `match.ts`/`phrases.ts` untouched (not in the diff).
8. Review controls on first render, no animation gating, request unchanged. **Pass**: the unchanged review-controls describe (`:428`, `:494` table, merge suggestions `:688`) renders once with no timers and no `animationend`. The code gates nothing on animation.
9. Card nodes kept across equal re-render and a later-card join; fails for index keys or per-render keys. **Pass**: `:332`, `:343`, `:356` (the index-key alternative fails at `:363`, per the implementer's row).
10. `motion-safe:` on every animation class, stagger n × 80 ms. **Pass**: `:366`. `:374` has no mutation row (finding 3).
11. e2e 375 px fit, stamp inside card, player and host. **Pass by reading**: `look-reveal.spec.ts:97` for both viewers, with a 9-member school, a 20-char unbroken name, 80-char unbroken answers, lone, no-answer, and rejected. Implementer run: 9 passed. The stamp-bounds items have no mutation row (finding 3).
12. e2e hidden "Schooled!" at most 1 px, stamp and captions visible, red bar equals `--red` in both schemes. **Pass by reading**: `:120`.
13. (respec 1) e2e `animationName` `stamp`, no replay after a poll, reduced motion. **Pass by reading**: `:153`. Not mutation-checked (finding 3).
14. (respec 1) e2e computed half-turn only on the no-answer fish. **Pass by reading**: `:176`, with a mutation row at `:177`.
15. e2e host's first Reject clickable at once and sends the request. **Pass by reading**: `:187`. Not mutation-checked.
16. lint, typecheck, test, build, test:e2e; the named tests keep their assertions. **Partly verified**:
    - I ran `npm run lint && npm run typecheck`: clean.
    - I ran vitest on `src/components/room`: 13 files, 265 tests passed.
    - The implementer reports the full `npm test` and `npm run build` passing.
    - `npm run test:e2e` is **unverified**: acceptance-test runs it.
    - `room-screen.test.tsx`, `room-rejoin.test.tsx`, and `e2e/long-text-wrap.spec.ts` are not in the diff.
17. No INVARIANTS.md regressions. **Pass** (below).

Pre-existing test edits in `reveal-view.test.tsx` all fall under Scope item 5's rule:
- The old DOM-shape helpers `sectionNames` and `unschooledRows` are replaced.
- The rows that pinned the old shape get new values.
- The phrases describe is rewritten as the no-phrase check.
- The rejected rows drop the phrase assertion.

The review-controls and role describes are unchanged, apart from `mk` moving to file scope.

## Invariants

- **No answer shown before the reveal**: holds. `RevealView` draws only `view.reveal.entries`, and that set is unchanged.
- **One server-side matching function**: holds. `sameRun`/`groupRuns` are unchanged and compare only `rejected`, `answer === null`, and `group`. `runKind` reads `rejected`, `answer === null`, and `schooled`. No text comparison: the Pizza/PIZZA test covers it.
- **Room password gates the room**: not touched (no route or lib change).
- **Prompts stay hidden until played**: holds. No payload change.

spec-checklist:
- Names: no new contract names.
- Scope: no out-of-scope work, and no open question answered with a constant (80 ms and 250/220 ms come from the ticket and design).
- Game rules items: all hold, as above.

## UI inspection

I served the task checkout on port 3217 (`npm run dev`, in-memory store) and built a revealed room by API:
- a 9-member school with a 20-char unbroken name and 80-char unbroken answers;
- a second 2-member school "Pie";
- a lone answer, a no-answer entry, and a host-rejected entry.

I loaded `/r/<room>` as a player and as the host, at 375 and 1280 px, in light and dark, plus 375 px under `reducedMotion: reduce`. Results:
- **Overflow with clipping**: only the four `strong.sr-only` "Schooled!" elements, which is intended. Document `scrollWidth` equals `clientWidth` at both widths.
- **Overlapping siblings**: none.
- **Mid-word wraps**: only the 80-char unbroken answer heading. That is unavoidable for an unbroken string, and the same as at the base.
- **States the ticket distinguishes**: SCHOOLED and SEE ME stamps both have computed color `rgb(255,157,146)` (`--red`), a rotate(-8deg) matrix, and `animationName: stamp`, with different text.
- **Screenshots**: I read `host-375-light.png` and `player-375-dark.png`. The cards match the mockup shape, the stamps sit inside their cards' top rows, and the ×9 count shows. Captions render in the fallback cursive face (the fonts are not loaded yet; not this ticket).
- **Reduced motion**: the lone fish's computed transform is `none`, so it is not mirrored (note 2).

The server was stopped and port 3217 is free.

## Bot reconciliation

REPO.md has no `reviewBot` block, so there was no bot run.

## Non-blocking notes

1. `reveal-view.test.tsx:159`: the schools there are in ascending group order (1, 2, 3). A "SCHOOLED on the lowest group number" implementation would still pass. The server always orders schools by ascending group, so in practice this is the same output. Consider putting a higher-numbered school first to pin "render order, not group number" literally.
2. Under `prefers-reduced-motion: reduce` the lone fish loses its mirror. `Fish` (`src/components/fish/fish.tsx`) puts the mirror inside the `bobflip` keyframes only (`motion-safe:animate-bobflip`), and the global reduce rule removes the animation. So the "flipped" lone fish faces the same way as school fish under reduce. The cause is in `Fish`, outside this ticket's files: see Out-of-scope.
3. Host school card, `Names` (`reveal-view.tsx:84`-`98`): with a Reject button after each name, the " · " separator often ends up alone at a line end or start at 375 px (screenshot `host-375-light.png`: "Fin1 [Reject] ·"). Cosmetic. A `flex flex-wrap gap` list for the host case would avoid it.
4. `e2e/look-reveal.spec.ts:187`-`191`: the session-seeding `addInitScript` is copied from `openAs` (`:22`-`:27`). A small `seedSession(page, viewer)` helper would remove the copy. It is only two copies, so it is not a convention finding.
5. `reveal-view.test.tsx:69`: `nameElements` uses a structural selector (`p.font-medium > span > span:first-child, li > span:first-child`) that ties the tests to the markup. It is acceptable next to the existing tests' style.

## Coverage

- Reviewed in full:
  - `src/components/room/reveal-view.tsx`;
  - `src/components/room/reveal-view.test.tsx`, including the unchanged review-controls describe for criterion 8;
  - `e2e/look-reveal.spec.ts`.
- Read for context:
  - `src/components/fish/fish.tsx`, `src/lib/game/fish-color.ts`, and `src/app/globals.css` (tokens and keyframes; this confirms the "26 px" comment at `reveal-view.tsx:225` matches `swimin`'s `translateX(26px)`);
  - `src/lib/game/match.ts`, `src/lib/game/review.ts` (run shapes: a non-schooled run is always a single entry, so `LoneAnswer` rendering `run[0]` only drops nothing);
  - `src/lib/client/use-room-state.ts` (each poll publishes a new view object, so the e2e replay check re-renders);
  - `e2e/helpers.ts`, `design/M5.md`, and the mockup.
- Doc claims: the one code comment (`reveal-view.tsx:225`) is true.
- REPO.md Review checklist:
  - Every diff: no Next.js API use changed. The `"use client"` file imports only client-safe modules (`fish.tsx`, `fish-color.ts`, types).
  - Shared code: no `next.config.ts` change.
  - App UI: not touched.
- LESSONS.md has no entries. The `LSP` tool is not available.
- Not run: `npm run build`, the full `npm test`, and the e2e specs. The build and full unit suite come from the implementer's report; the e2e specs are acceptance-test's.

## Out-of-scope findings

- `src/components/fish/fish.tsx:31`: `Fish` with `flip` and `bob` mirrors only through the `bobflip` animation. Under reduced motion (the global `animation: none !important` in `globals.css:115`-`119`) the fish renders unmirrored. A fix in `Fish` would add `motion-reduce:-scale-x-100` beside `motion-safe:animate-bobflip`. This affects every flip+bob caller.
- `src/components/room/player-list.tsx` (host and player, 375 px, screenshots `host-375-light.png` and `player-375-dark.png`):
  - beside a 20-char name, the "you" tag breaks mid-word ("yo/u") and the host's "Remove" button breaks ("Remo/ve");
  - the name itself wraps mid-word.

  This file is not in this diff.

## Spec gaps

- The SCHOOLED stamp's font: `tickets/SCH-061-reveal-schools.md` Scope 1 and the mockup's `.stamp` say the pencil font (Caveat), but `design/M5.md` Contracts, Fonts (owner 2026-11-29) says "`h1` and the SCHOOLED stamp use `font-display` (Cabin Sketch)". The owner must decide which font the stamp uses; then the design sentence or the ticket's Scope 1 is corrected to match. [owner]

## Verdict
verdict: NEEDS_SPEC
tip: 3cae3b571be508419a9e644a540f1899bbe0288e
