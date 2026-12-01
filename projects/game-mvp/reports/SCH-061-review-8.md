# SCH-061 review 8

Branch `sch-061-reveal-schools`, tip `792ffc9f42bb267b2131a61bd2ccd06453235473`, base `origin/main` (merge-base `c90be47`; `origin/main` is now 6 commits ahead). This is a full review after Rework 1, which review 6 bounced at `3cae3b5`. Scratch: `worktrees/review-sch-061-reveal-schools`.

Diff: `src/components/room/reveal-view.tsx`, `src/components/room/reveal-view.test.tsx`, and the new `e2e/look-reveal.spec.ts`. The rework commit `792ffc9` changes only `reveal-view.test.tsx`. It adds the name-span and Bob-caption assertions to the lone-answer test, and puts school 3 first in the stamps test. No production file changed since `3cae3b5`.

Trial merge with `origin/main`, in the scratch and aborted afterwards: no conflicts. `npm run lint && npm run typecheck` is clean on the merged tree, including main's new `playwright/no-skipped-test` rule, and `vitest run src/components/room` passes (15 files, 313 tests).

## Blocking findings

None.

How review 6's findings were resolved:
1. **Stamp font.** The owner decided on `font-pencil` (Q59, 2026-12-01). `design/M5.md` Fonts now says "the SCHOOLED stamp uses `font-pencil` (Caveat), as the mockup does (owner 2026-12-01)". The code (`reveal-view.tsx:61`) matches, and the inspection resolved the stamp's font family to `Caveat, ...`.
2. **Lone-answer test never checked the name.** `reveal-view.test.tsx:120`/`:121` now assert the name spans "Mia" and "Bob", and `:122`/`:123` assert the caption on both cards. Each line has its own break row in implementer report 7.
3. **Incomplete mutation record.** Report 7 has a row for every item that `mutation-items.sh` prints (checked below).
4. **Optional ordering change.** `reveal-view.test.tsx:163` now puts group 3 first. The row at `:168` records "lowest group number gets SCHOOLED" as a rejected alternative that fails.

## Mutation record

`mutation-items.sh <scratch> origin/main` prints `at 792ffc9f42bb267b2131a61bd2ccd06453235473 496675a4c8ba3995`. That is the same hash quoted in `SCH-061-implementer-7.md`. No acceptance-test report exists for this ticket, so I checked the record row by row.
- **Unit.** Every assertion item in `reveal-view.test.tsx` (`:93` to `:381`) has a row whose failing line is its own.
  - The two exceptions follow the rules. The `:325` test item fails at its own unchanged assertion `:328`. The precondition `:145` fails under a `fish-color.ts` break.
  - Test-level items fail through their assertion rows.
- **e2e.** Every assertion item in `look-reveal.spec.ts` (`:28`, `:68`, `:73`, `:80`, `:98`-`:101`, `:114`-`:117`, `:124`, `:127`, `:128`, `:130`, `:132`, `:148`, `:149`, `:157`, `:166`, `:170`, `:171`, `:177`, `:180`, `:201`, `:205`) has a row failing on its own line.
- **Rejected alternatives named in review 6.** Each is recorded as a working implementation:
  - unprefixed `animate-*` (`:377`);
  - a text-merging `sameRun` (`:208`);
  - the phrase rendered in the lone, no-answer, and rejected cards (`:219`);
  - the cap set to `max` 7 or to `slice` (`:195`/`:196`);
  - a per-render key followed by a poll (e2e `:166`);
  - an overlay or `disabled` while the card animates (e2e `:201`);
  - the stamp translated out of the card on each side (e2e `:114`-`:117`).
- Tree-record before and after match (`6d9b3f28...`), and the scratch was removed.

## Acceptance criteria

1. **School card.** Server heading, stamp "SCHOOLED −1", member-colored fish in server order, each name in its own element, one hidden "Schooled!". **Pass**: `reveal-view.test.tsx:88` (`:96`-`:101`), colors 0 and 1 in order.
2. **Stamp by place.** SCHOOLED on the first school in render order, SEE ME on later schools, none on other cards, stamp `aria-hidden`. **Pass**:
   - `:162` puts a lone card first, then schools 3, 1, 2, then no-answer and rejected cards. The group-number, all-cards-index, and lowest-group alternatives each fail at `:168`.
   - `:178` checks `aria-hidden` and one "Schooled!" per school.
   - Code: `reveal-view.tsx:224`/`:230`.
3. **(respec 1) Lone answer.** **Pass**: `:116`.
   - name (`:120`/`:121`), caption on both cards (`:122`/`:123`), answer once, color, `flip` rendering (`motion-safe:animate-bobflip`, `:128`);
   - no stamp, no "Schooled!", no `h3`;
   - Pizza/PIZZA render as two cards (`:203`).
4. **(respec 1) No-answer and rejected runs.** **Pass**:
   - No-answer run (`:237`): muted outline fish, `rotate(180deg)` marker present (`:250`) and absent on the lone fish (`:251`), caption, heading, hidden marker, no stamp.
   - Rejected run (`:280` table, `:298`): heading, struck-through answers, one colored fish per entry with a red bar, caption for host and player, Undo for the host only.
5. **Fish cap.** 8 members show 8 fish and no `×`; 9 show 8 fish, `×9`, and all 9 names. **Pass**: `:187` table.
6. **Fallback color.** A removed player's entry uses `fallbackFishColor`. **Pass**: `:143`, with the precondition that no fallback is color 0 (`:145`).
7. **No phrase.** **Pass**: `:214`. `match.ts` and `phrases.ts` are not in the diff.
8. **Review controls on first render.** **Pass**: the review-controls describe (`:431`, `:497` table, merge suggestions `:691`) renders once, with no timers advanced and no `animationend` dispatched. The code gates nothing on animation.
9. **Stable card nodes.** **Pass**: `:335`, `:346`, `:359`. Index keys fail `:366`; per-render keys fail `:343`/`:356`.
10. **`motion-safe:` and stagger.** **Pass**: `:369`.
11. **e2e fit at 375 px with the stamp inside its card.** **Pass by reading**: `look-reveal.spec.ts:97`, for player and host. Mutation rows exist for `:114`-`:117`. The implementer's run: 9 passed. My inspection agrees: document `scrollWidth` equals `clientWidth`, and both stamps are inside their cards at 375 and 1280 px in both schemes.
12. **e2e hidden "Schooled!", visible stamp and captions, bar equals `--red`.** **Pass by reading**: `:120`.
13. **(respec 1) e2e `animationName`, no replay after a poll, reduced motion.** **Pass by reading**: `:153`, with rows for `:157`, `:166`, `:170`, `:171`.
14. **(respec 1) e2e half-turn on the no-answer fish only.** **Pass by reading**: `:176`. The inspection agrees: computed `matrix(-1, 0, 0, -1, 0, 0)` on the no-answer fish only.
15. **e2e host's first Reject.** **Pass by reading**: `:187`, with rows for `:201` and `:205`.
16. **lint, typecheck, test, build, test:e2e; the named tests keep their assertions.** **Partly verified**:
    - I ran lint and typecheck at the tip and on the merged tree: clean.
    - I ran `vitest run src/components/room`: 265 tests at the tip, 313 merged, all passing.
    - The full `npm test` (1783 passed) and `npm run build` come from the implementer's report.
    - `test:e2e` is **unverified**; acceptance-test runs it.
    - `room-screen.test.tsx`, `room-rejoin.test.tsx`, and `long-text-wrap.spec.ts` are not in the diff.
17. **No INVARIANTS.md regressions.** **Pass** (below).

Pre-existing test edits in `reveal-view.test.tsx` all fall under Scope 5's rule:
- the `sectionNames`/`unschooledRows` shape helpers are replaced;
- the entries, phrases, no-answer, and rejected rows get the new shape or are removed as phrase checks;
- the role and review-controls describes are unchanged, apart from `mk` moving to file scope.

The rework commit edits only tests this branch added.

## Invariants

- **No answer shown before the reveal**: holds. `RevealView` renders only `view.reveal.entries`, unchanged.
- **One server-side matching function**: holds. `sameRun`, `groupRuns`, and `runKind` read only `rejected`, `answer === null`, `group`, and `schooled`. No text comparison, and the Pizza/PIZZA test pins this.
- **Prompts stay hidden until played**: holds. No payload change.
- **Room password gates the room**: not touched (no route or lib change).

Spec-checklist:
- no new contract names;
- nothing out of scope;
- no invented constants: 80, 250, and 220 ms come from the ticket and design, and the 150 ms stamp lag is the ticket's "a little after";
- the game-rules items hold as above.

## UI inspection

I served the task checkout on port 3317 (`npm run dev`, in-memory store) and built a revealed room by API:
- a 9-member school with a 20-char unbroken name and 80-char unbroken answers;
- a 2-member school "Pie";
- a lone answer, a no-answer entry, and a host-rejected entry.

I loaded `/r/<room>` as host and as player, at 375 and 1280 px, in light and dark (8 views), plus the host at 375 px under `reducedMotion: reduce`.

- **Clipped overflow**: only the four `strong.sr-only` "Schooled!" elements, which is intended. Document `scrollWidth` equals `clientWidth` in every view.
- **Overlapping siblings in cards**: none.
- **Mid-word wraps**:
  - the 80-char unbroken answer `h3`: unavoidable, and the same at the base;
  - in `player-list.tsx`, which is not in the diff: the long name, "Remo/ve", and "yo/u".
  - No wrap inside a reveal card's names.
- **States the ticket distinguishes**:
  - SCHOOLED and SEE ME: same red `rgb(255, 157, 146)`, the Caveat family, `animationName: stamp`, different text, both inside their cards.
  - Under reduce: 0 running animations. Fish transforms are `none` except the no-answer fish's half turn.
- **Screenshots**: I read `host-375-light.png` and `player-375-dark.png`. The cards match the mockup, the stamps sit in their top rows, and `×9` shows. The Next dev indicator badge overlaps the host's rejected fish; that is the dev overlay, not app UI.

The server is stopped and port 3317 is free.

## Bot reconciliation

REPO.md has no `reviewBot` block, so no bot ran.

## Non-blocking notes

1. Host school card, `Names` (`reveal-view.tsx:85`-`98`): at 375 px with Reject buttons, the " · " separator often ends up alone at a line start or end ("· Fin0 [Reject] · Fin1 [Reject] ·" in `host-375-light.png`). Cosmetic; this was review 6 note 3.
2. `e2e/look-reveal.spec.ts:187`-`191` copies the session seeding from `openAs` (`:22`-`:27`). It is only two copies, and `e2e/helpers.ts` on main has no shared seeding helper.
3. The branch is 6 commits behind `origin/main`. The trial merge is clean and lint, typecheck, and the room unit tests pass on it. Note that main now loads the fonts, so the e2e run after rebase will render real Caveat glyphs. The stamp-in-card bounds check (`:114`-`:117`) runs against those metrics.

## Coverage

- Reviewed in full: `reveal-view.tsx`, `reveal-view.test.tsx` (whole file, including the unchanged review-controls describe), and `look-reveal.spec.ts`.
- Read for context:
  - `src/components/fish/fish.tsx` and `e2e/helpers.ts`;
  - `design/M5.md`, with the Fonts sentence now matching the code;
  - implementer reports 5 and 7, and review 6.
- Doc claims: the one code comment (`reveal-view.tsx:225`, 26 px swim-in offset) is unchanged and true. Report 7 adds none.
- REPO.md Review checklist:
  - Every diff: no Next.js API use changed. The `"use client"` file imports only client-safe modules.
  - Shared code: no `next.config.ts` change.
  - App UI: no `src/app/**` change.
- No REVIEW.md. LESSONS.md has no entries. The `LSP` tool is not available.
- Not run: the full `npm test`, `npm run build`, and the e2e specs (acceptance-test's).

## Out-of-scope findings

Carried from review 6, unchanged:
- `src/components/fish/fish.tsx:31`: under reduced motion, a `flip`+`bob` fish loses its mirror. The inspection confirms the lone fish's transform is `none` under reduce.
- `src/components/room/player-list.tsx`: mid-word wraps at 375 px.

## Verdict
verdict: APPROVE
tip: 792ffc9f42bb267b2131a61bd2ccd06453235473
