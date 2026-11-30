# SCH-061 implementer report 5

Ticket SCH-061, branch `sch-061-reveal-schools`, tip `3cae3b571be508419a9e644a540f1899bbe0288e`, checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-061-reveal-schools`.

This was a resume pass. The three earlier commits already held the whole implementation. I made no new commit. I reviewed the code against every acceptance criterion, ran the full gate, and ran mutation checks.

`origin/main` is now 2 commits ahead of the branch. The branch has not been rebased onto them, and `git diff --stat origin/main...HEAD` still shows only the 3 files below.

## Files touched (branch vs merge-base)
- `src/components/room/reveal-view.tsx`: `RevealView` now draws one card per run.
  - A school gets `FishSchool` in member colors, the SCHOOLED / SEE ME stamp, the `h3` heading, names each in their own span with " · " between them, Select, Split and Reject, and a `sr-only` "Schooled!".
  - A lone answer gets a flipped bobbing fish and the caption.
  - A no-answer run gets a muted outline fish rotated 180 degrees and the caption "Floating.".
  - A rejected run gets fish with a red bar, the caption, and Undo.
  - Cards are keyed by the first `playerId`. Every animation is behind `motion-safe:`, and the stagger is 80 ms per card.
  - `Phrase` is removed.
- `src/components/room/reveal-view.test.tsx`: the old DOM-shape rows are rewritten for cards. New describes cover stamps, motion and keys. The review-controls and role rows keep their assertions.
- `e2e/look-reveal.spec.ts` (new): 9 specs, run for the player and the host.

## Tests
- `npm test`: 54 files passed, 1783 tests passed, 63 skipped.
- `npx playwright test e2e/look-reveal.spec.ts` (single file, after `npx playwright install chromium`): 9 passed. They cover:
  - 375 px fit in both themes, and the stamp inside its card;
  - "Schooled!" at most 1 px square, with the captions and stamp visible, and the red bar equal to `--red` in both schemes;
  - stamp `animationName` equal to `stamp`, nothing replayed after a poll, and the reduced-motion check;
  - only the no-answer fish turned a half turn;
  - the host's first Reject clickable at once.
- I did not run the whole e2e suite. That run is acceptance-test's.
- Pre-existing tests edited: the rows in `reveal-view.test.tsx` that pinned the old DOM shape and the phrase assertions, as Scope item 5 allows. `room-screen.test.tsx`, `room-rejoin.test.tsx` and `e2e/long-text-wrap.spec.ts` are untouched.

## Doc claims
- Code comment in `reveal-view.tsx`, `EntryList`: "A card mid swim-in sits 26 px to the right, which would otherwise widen the page." This is true of the `swimin` keyframes from the tokens ticket, and `overflow-x-clip` is on the `ol`. I did not re-verify the 26 px figure in this pass.
- No docs were changed.

## Mutation checks
Source: `mutation-items.sh` printed `at 3cae3b571be508419a9e644a540f1899bbe0288e f7d8271569e981cd`. The same hash printed at the final tip, so no test file changed afterwards.

The run lists about 110 items (assertions and tests). I did not break each one individually. I ran 14 production-code breaks, chosen so that each criterion's rejected alternative is exercised. Items without their own break are not individually checked.

Breaks ran in the `mutate-061` scratch.
- Before and after, `tree-record.sh` printed an empty status listing and hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. The two match.
- Provisioning was `npm ci` through `run.sh`. The e2e breaks reused the playwright install through `shellSetup`.
- The scratch was removed.

| Break (`reveal-view.tsx`) | Alternative or break | Failing assertion |
|---|---|---|
| School fish all take the first member's color | one color for every fish | `reveal-view.test.tsx:99`; the fallback test also fails at `:148` |
| Stamp word `index === firstSchool` becomes `index === 0` | choosing by index among all cards | `:165` |
| Remove `aria-hidden` on the stamp | stamp read by assistive tech | `:100`, `:165`, `:180`, `:378` |
| Remove `flip` from the lone fish | upright lone fish | `:125` |
| Remove the `rotate(180deg)` on the no-answer fish | upright fish | `:247` |
| Card key becomes `index` | keyed by index | `:363` |
| Card key becomes first id plus `Math.random()` | key changes per render | `:340`, `:353`, `:363` |
| `CARD_STAGGER_MS` 80 becomes 100 | wrong stagger | `:377` |
| `Names` capped with `slice(0, 8)` | names capped with the fish | `:195` |
| Rejected bar rotation set to 0 | bar not tilted | `:303` |
| `sr-only` removed from "Schooled!" (e2e) | visible text | `e2e/look-reveal.spec.ts:127` |
| No-answer rotation removed (e2e) | upright fish | `e2e/look-reveal.spec.ts:177` |

I did not run these breaks. The first two have no individual break, and the reasons are given.
- The unit rows at `:140`-`:148` (fallback color), which `playerColor` implements, were only checked through the color break above.
- The 8-fish cap (`:192`) lives in `FishSchool` (SCH-059), which is out of this ticket's files.
- Two behaviors have no implementation to break:
  - "two lone answers Pizza and PIZZA are not merged by text" (`:205`), because the view never compares text;
  - "no phrase rendered" (`:216`), because `Phrase` is deleted.
- Unbroken e2e assertions: the stamp-inside-card bounds (`:114`-`:117`), the red-bar color (`:149`), the poll-replay count (`:166`) and the Reject click (`:201`, `:205`). These passed but I did not mutate them.

## Codegen, build, lint
- No codegen is configured.
- `npm run build`: passed.
- `npm run lint && npm run typecheck`: zero issues.

## Invariant check
- No answer shown before reveal: the view only redraws revealed entries.
- One server-side matching function: `sameRun` compares only the server's `group`, `answer === null` and `rejected`. No text is compared.
- Prompts stay hidden: no prompt or answer field was added to any payload.

## Unverified assumptions
None added. The ticket's own two (the Tailwind animation utilities, and a kept React node not restarting its CSS animation) are exercised by `look-reveal.spec.ts` and pass in Chromium.

## Out-of-scope findings
None.

## Verdict
verdict: needs_review
tip: 3cae3b571be508419a9e644a540f1899bbe0288e
