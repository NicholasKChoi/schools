# SCH-057 review 10

- Branch `sch-057-chalkboard-tokens`, tip `1de083fd98351b158e6109041b687440e8c0dfdc`, base `origin/main` (8fe4cb4).
- This is a full review after Re-spec 1. The previous bounce was SCH-057-review-6, at `6ad942d`.
- The only commit since then is `1de083f`. It touches only `src/palette-guard.test.ts`. The other 17 files in `git diff origin/main...HEAD` are byte-identical to `dfa3813`, and I re-read them against the ticket.
- Scratch: `worktrees/review-sch-057-chalkboard-tokens`, provisioned with `npm ci`. It is removed after this report.

## Blocking findings

1. `src/palette-guard.test.ts:77` - test - The coverage test builds its expected set from the guard's own palette read, so it cannot catch a wrong palette read.
   - What: `coveredClasses()` (:73-78) builds every `<prefix>-<palette>-<shade>` from `palettes`. That is the same variable (:14-16) the matcher's `PALETTE_NAMES` comes from. Criterion 10's first bullet says: "Replacing the read with the old 22-name list fails the coverage test."
   - Evidence: I ran a scratch script against the installed `tailwindcss@4.3.3` (23,286 classes, 51 prefixes). With `palettes` filtered to the old 22 names, the matcher and the expected set both shrink to 22 palettes. The :91 test then reports 0 missed and the :99 test 0 false positives, so both coverage tests still pass. Only :81 fails, because `olive` is missing.
   - Record: implementer-9's ":91 ... hard-coded old list" break can only fail :91 if it changed the regex's names alone, not the read. The criterion's break is the read.
   - Why it matters: Suppose a read drops a palette but keeps `zinc` and `olive`, for example a filter that also drops a palette a later Tailwind adds. Every test stays green while `bg-<that palette>-500` passes the guard. The name of the :86 test ("with every palette") is then not checked.
   - Direction: take the palette set a second time, from the class list, and compare. In the :86 test, after the :87 precondition, add:
     ```ts
     const classListPalettes = [...new Set(classNames.flatMap((name) => /^bg-([a-z]+)-500$/.exec(name)?.[1] ?? []))];
     expect([...PALETTE_NAMES].sort()).toEqual(classListPalettes.sort());
     ```
   - Precondition, checked at 4.3.3: the class list yields 26 `bg-<name>-500` palettes, and they equal the 26 read from `tailwindcss/colors`, so the assertion passes at the tip.
   - Break for the record: replace the read at :14-16 with the same entries filtered to the old 22 names. The new assertion then fails at its own line (22 names against 26), and :91 and :99 stay green.
   - Record this row and quote the new `mutation-items.sh` hash.

## Acceptance criteria

1. Color properties under light and dark, dark subset only: **pass**.
   - The `globals.css` values match the mockup subset (read in the diff).
   - `look-home.spec.ts:59-68` checks them.
   - Implementer-3 records the run and the breaks.
2. `color-scheme: dark` under both schemes, distinct boards, neither white nor `#0a0a0a`: **pass** (`:70-84`).
3. `h1` uses Cabin Sketch and Chalkboard SE, body uses Atkinson Hyperlegible, and the `var()` fallback is checked: **pass** (`:86-92`, `globals.css` font keys).
4. Eight keyframes present and no `wob`: **pass** (`:98-113`).
5. Reduced-motion backstop beats a class selector and is gated on the media query: **pass** (`:115-122`, `globals.css` `!important` rule).
6. `expectStillUnderReducedMotion` rejects an animation the backstop cannot stop, and passes on home: **pass** (`:124-129`, `e2e/helpers.ts:65-71`).
7. `expectFitsBothThemes` checks dark and restores light: **pass** (`:131-138`, `e2e/helpers.ts:57-63`).
8. Home and join form at 375 px through both helpers, existing specs unchanged: **pass** by reading (`:140-153`). No existing spec is in the diff. I ran no e2e; implementer-3's single-file run is the record.
9. `LoadingStatus`/`BubbleLoader`: **pass**. `bubble-loader.test.tsx` passed in my run.
10. Palette guard: **fail**. Most properties hold:
    - The scan, `dark:`, and `--background`/`--foreground` tests hold.
    - Palettes are read from `tailwindcss/colors`, and `zinc`/`olive` are asserted.
    - Coverage holds: 0 missed over 51 prefixes x 26 palettes x 11 shades plus white/black. The prefix precondition is asserted, and the old `6ad942d` utility list fails :91.
    - No false positives: 0 over the class list. Removing the `font-black` exemption fails :99.
    - Variant, opacity-modifier, `dark:`, and token rows are present.
    - Failing: the first bullet's "Replacing the read with the old 22-name list fails the coverage test" does not hold (finding 1).
11. `body` keeps `overflow-wrap: anywhere`: **pass** (`:94-96`).
12. build, lint, unit, e2e:
    - `npm run lint` and `npm run typecheck`: pass in my run, zero issues.
    - The two new unit files: 24 tests passed in my run.
    - `npm run build` and the full `npm test` (1727 passed): pass per implementer-9.
    - `npm run test:e2e`: unverified, because acceptance-test owns the suite run.
13. No INVARIANTS.md regressions: **pass**.

## Invariants touched

- No answer shown before the reveal (`src/app/**`, `src/components/**`): holds. Components changed only className strings, with no markup, text, or data flow change.
- One server-side matching function (`src/**`): holds. No comparison logic changed.
- Prompts stay hidden until played (`src/**`): holds. No payload or render path changed.
- Room password gates the room: the diff touches no paths it guards.

spec-checklist:
- The token names, theme keys, font keys, `--animate-*` names, `BubbleLoader`/`LoadingStatus` props, and both e2e helpers match `design/M5.md` Contracts and the ticket.
- Nothing out of scope is implemented: no font loading, no Fish, no loader placement, no copy, layout, or toggle change.
- No open question is answered with an invented constant.
- The game-rules items hold, as above.

## Mutation record

- `mutation-items.sh` over `origin/main..HEAD` prints `at 1de083fd98351b158e6109041b687440e8c0dfdc 8f09e92df767bf9e`. That equals the hash in implementer-9. No acceptance-test report exists for SCH-057, so the comparison applied.
- `src/palette-guard.test.ts`: implementer-9 has a row for every item the script prints.
  - Detect rows :36-:45 fail at :47. Ignore rows :51-:55 fail at :57.
  - :81, :82, :83, :87, :91, :98, :99, :106, :107, :108, :114, :118, and :119 each fail on their own line.
  - The one row whose break does not do what the criterion names is in finding 1.
- `bubble-loader.test.tsx` and `look-home.spec.ts` items: implementer-3's rows still sit at the current line numbers. Neither file, nor the code they run against (`globals.css`, `bubble-loader.tsx`, `e2e/helpers.ts`, the components), changed after `dfa3813`. Each item has a row that fails on its own line, or inside its own test body for the :140 and :146 helper tests.

## Bot reconciliation

REPO.md has no `reviewBot` block, so no bot ran.

## UI inspection

Not run this pass, because no UI file changed since `dfa3813`. Review-4 ran the full inspection there, at 375 and 1280 px under both schemes. It found no clipped overflow, overlap, or horizontal scroll, and the pressed and unpressed review toggles render distinctly. The only commits since then edit `src/palette-guard.test.ts`.

## Non-blocking notes

- `src/palette-guard.test.ts:20`: the matcher now flags any hyphenated token ending in `-white` or `-black`, and the scan reads whole files, copy strings included. My probe confirms that "off-white" and "black-and-white" match. A later copy ticket that writes either in a string fails the guard. That failure is loud, not silent, so it is acceptable, but a future implementer may hit it.
- These notes from review-4 and review-6 still stand:
  - `--animate-pulse` shares Tailwind's default `pulse` name (`globals.css`).
  - `PRESSED_CLASS` could fit on one line (`review-controls.tsx:128-129`).
  - The `globals.css` font comment says "until the fonts are loaded", where "until layout sets them" is more exact.

## Coverage

- Files: I reviewed all 18 files in `git diff origin/main...HEAD`. I read `src/palette-guard.test.ts` in full and the other 17 files as diff hunks.
- Lint and tests: in the scratch, `npm run lint && npm run typecheck` reported zero issues. Vitest on `src/palette-guard.test.ts` and `src/components/fish/bubble-loader.test.tsx` passed 24 tests.
- Probe: `/tmp/claude/review-SCH-057-10/probe.mjs` ran against the scratch's installed `tailwindcss@4.3.3`. It loads the design system and checks:
  - the 22-name read;
  - the class-list palette set;
  - the hyphenated copy false positives.
  It wrote nothing to any checkout.
- REPO.md Review checklist:
  - Every diff: no Next.js API use changed, and no `"use client"` file was added or changed. `bubble-loader.tsx` has no directive and imports nothing.
  - App UI: no new game state, and no answer comparison.
  - Shared code: `next.config.ts` is untouched.
- Other sources: LESSONS.md has no entries, and there is no `REVIEW.md`.
- Not run: `npm run test:e2e`, the full `npm test`, `npm run build`, and the UI inspection (reason above).

## Required fixes

- [ ] src/palette-guard.test.ts:87 - In the "flags every color utility prefix with every palette, shade, white and black" test, after the :87 prefix precondition, add `const classListPalettes = [...new Set(classNames.flatMap((name) => /^bg-([a-z]+)-500$/.exec(name)?.[1] ?? []))];` and `expect([...PALETTE_NAMES].sort()).toEqual(classListPalettes.sort());`. At 4.3.3 both sides hold the same 26 names, so it passes at the tip. Record a break that replaces the palette read at :14-16 with the same entries filtered to the old 22 names: the new assertion fails on its own line (22 against 26). Quote the new `mutation-items.sh` hash in Mutation checks.

## Verdict
verdict: REQUEST_CHANGES
tip: 1de083fd98351b158e6109041b687440e8c0dfdc
text-only: no
