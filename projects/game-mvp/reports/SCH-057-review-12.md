# SCH-057 review 12

- Branch `sch-057-chalkboard-tokens`, tip `cab09b6fb36194b3abcdea5baee6c99a9574b6a2`, base `origin/main` (8fe4cb4).
- This is a full review of Rework 2. The previous bounce was SCH-057-review-10, at `1de083f`. The implementer report is SCH-057-implementer-11.
- The only commit since `1de083f` is `cab09b6`. It adds two lines to `src/palette-guard.test.ts` (:88-89) and touches nothing else.
- The other 17 files in `git diff origin/main...HEAD` are byte-identical to `dfa3813` (`git diff --stat dfa3813..HEAD` lists only the guard). I re-read all of them against the ticket.
- Scratch: `worktrees/review-sch-057-chalkboard-tokens`, provisioned with `npm ci`. It is removed after this report.

## Blocking findings

None.

## Rework 2 required fix

- `src/palette-guard.test.ts:88-89` adds `classListPalettes` and `expect([...PALETTE_NAMES].sort()).toEqual(classListPalettes.sort())`. Both lines match review-10's direction verbatim and sit after the :87 prefix precondition.
- The test now compares the palette read against a second, independent source: the class list's `bg-<name>-500` entries.
  - A read filtered to the old 22 names fails :89 (22 names against 26), as implementer-11 records.
  - Criterion 10's "replacing the read with the old 22-name list fails the coverage test" now holds.
- At 4.3.3 the test passes in my run (both sides hold 26 names).

## Acceptance criteria

1. Color properties under light and dark, dark subset only: **pass**.
   - The `globals.css` values match the mockup subset.
   - `look-home.spec.ts:59-68` checks them.
2. `color-scheme: dark` under both schemes, distinct boards, neither white nor `#0a0a0a`: **pass** (`:70-84`).
3. `h1` uses Cabin Sketch and Chalkboard SE, body uses Atkinson Hyperlegible, and the `var()` fallback is checked: **pass** (`:86-92`, and the `globals.css` font keys carry `var(--font-*-face, "<name>")`).
4. Eight keyframes present and no `wob`: **pass** (`:98-113`).
5. The reduced-motion backstop beats a class selector and is gated on the media query: **pass** (`:115-122`, and the `globals.css` `!important` rule).
6. `expectStillUnderReducedMotion` rejects an animation the backstop cannot stop, and passes on home: **pass** (`:124-129`, `e2e/helpers.ts:65-71`).
7. `expectFitsBothThemes` checks dark and restores light: **pass** (`:131-138`, `e2e/helpers.ts:57-63`).
8. Home and join form at 375 px through both helpers, existing specs unchanged: **pass** by reading (`:140-154`).
   - No existing spec is in the diff.
   - I ran no e2e. Implementer-3's single-file run is the record.
9. `LoadingStatus`/`BubbleLoader`: **pass**. `bubble-loader.test.tsx` passed in my run.
10. Palette guard: **pass**.
    - The scan, `dark:`, and `--background`/`--foreground` tests hold (:105-122).
    - Palettes are read from `tailwindcss/colors` (:14-18), and `zinc`/`olive` are asserted (:81).
    - The read is now checked against the class list (:89), which closes review-10's finding.
    - Coverage is asserted over every `-red-500` prefix, with the `border-bs`/`scrollbar-thumb`/`mask-t-from` precondition (:87, :93).
    - No false positives over the class list (:101), with the `font-black` precondition (:100).
    - The variant, opacity-modifier, `dark:`, and token rows are present (:37, :43-45, :51-52).
11. `body` keeps `overflow-wrap: anywhere`: **pass** (`:94-96`).
12. build, lint, unit, e2e:
    - `npm run lint` and `npm run typecheck`: pass in my run, with zero issues.
    - `npm test`: 51 files, 1727 passed, 63 skipped in my run.
    - `npm run build`: pass per implementer-11.
    - `npm run test:e2e`: **unverified**, because acceptance-test owns the suite run.
13. No INVARIANTS.md regressions: **pass**.

## Invariants touched

- No answer shown before the reveal (`src/app/**`, `src/components/**`): holds. Components changed only className strings, with no markup, text, or data-flow change.
- One server-side matching function (`src/**`): holds. No comparison logic changed.
- Prompts stay hidden until played (`src/**`): holds. No payload or render path changed.
- Room password gates the room: the diff touches no path it guards.

spec-checklist:
- The token names, theme keys, font keys, `--animate-*` names, `BubbleLoader`/`LoadingStatus` props, and both e2e helpers match `design/M5.md` Contracts and the ticket.
- Nothing out of scope is implemented: no font loading, no Fish, no loader placement, and no copy, layout, or toggle change.
- No open question is answered with an invented constant.
- The game-rules items hold, as above.
- CONTEXT.md Key surfaces name nothing this diff changes.

## Mutation record

- Hash check:
  - `mutation-items.sh` over `origin/main..HEAD` prints `at cab09b6fb36194b3abcdea5baee6c99a9574b6a2 502ef9fbeed2762a`.
  - That equals the hash quoted in implementer-11.
  - No acceptance-test report exists for SCH-057, so the comparison applied.
- `src/palette-guard.test.ts`:
  - :36-:57 and :81-:87 are unchanged in text and line. They keep implementer-9's rows: the detect rows fail at :47, the ignore rows at :57, and :81, :82, :83, and :87 each fail on their own line.
  - The new item :89 has implementer-11's row, a read filtered to the old 22 names, failing at :89.
  - :93, :101, :108, :109, :110, :116, and :121 were re-broken at their new lines, and each fails on its own line.
  - :100 and :120 have no own-line row in implementer-11. Their text, their tests, and the code they run against are unchanged since implementer-9 and only moved down two lines. Implementer-9's rows still match them: old :98 (remove `font-black` from the others) and old :118 (add `--background` to `globals.css`) each failed on that item's own line.
- `bubble-loader.test.tsx` and `look-home.spec.ts`:
  - Implementer-3's rows still sit at the current line numbers.
  - Neither file changed after `dfa3813`, and neither did the code they run against (`globals.css`, `bubble-loader.tsx`, `e2e/helpers.ts`, the components).
  - Each item has a row that fails on its own line, or inside its own test body for the :140 and :146 helper tests.

## Bot reconciliation

REPO.md has no `reviewBot` block, so no bot ran.

## UI inspection

- Not run this pass. No UI file changed since `dfa3813`, the tip review-4 inspected.
- Review-4 checked 375 and 1280 px under both schemes. It found no clipped overflow, overlap, or horizontal scroll, and the pressed and unpressed review toggles render distinctly.
- Every commit since then edits only `src/palette-guard.test.ts`.

## Non-blocking notes

- `src/palette-guard.test.ts:20`: the matcher flags any hyphenated token ending in `-white` or `-black` in whole-file text, copy strings included.
  - "off-white" and "black-and-white" both match.
  - A later copy ticket that writes either one fails the guard. That failure is loud, but a future implementer may hit it.
- These notes from earlier reviews still stand:
  - `--animate-pulse` shares Tailwind's default `pulse` name (`globals.css`).
  - `PRESSED_CLASS` could fit on one line (`review-controls.tsx:128-129`).
  - The `globals.css` font comment says "until the fonts are loaded". "Until layout sets them" is more exact.

## Coverage

- Files: I reviewed all 18 files in `git diff origin/main...HEAD`. I read `src/palette-guard.test.ts`, `e2e/look-home.spec.ts`, and `bubble-loader.test.tsx` in full, and the other files as diff hunks.
- Commands run in the scratch:
  - `npm run lint && npm run typecheck`: clean.
  - Vitest on the two new unit files: 24 passed.
  - Full `npm test`: 1727 passed.
- REPO.md Review checklist:
  - Every diff: no Next.js API use changed, and no `"use client"` file was added or changed. `bubble-loader.tsx` has no directive and imports nothing.
  - App UI: no new game state and no answer comparison.
  - Shared code: `next.config.ts` is untouched.
- Other sources: LESSONS.md has no entries, there is no `REVIEW.md`, and LSP was not available.
- Not run:
  - `npm run test:e2e`, which acceptance-test owns.
  - `npm run build`, which implementer-11 records.
  - The UI inspection, for the reason above.

## Verdict
verdict: APPROVE
tip: cab09b6fb36194b3abcdea5baee6c99a9574b6a2
