# SCH-057 review 6

- Branch `sch-057-chalkboard-tokens`, tip `6ad942d99528084d181826b42588bc433659548d`, base `origin/main`. This is a full re-review after rework 1. The previous review (SCH-057-review-4, at `dfa3813`) was this gate's, and it was not text-only, so this is not delta mode. The only change since `dfa3813` is `6ad942d`, which touches only `src/palette-guard.test.ts`.
- Scratch: `worktrees/review-sch-057-chalkboard-tokens`, removed after this report.

## Review-4 Required fixes

1. `src/palette-guard.test.ts:13`: **done, verbatim**. `DEFAULT_COLORS` now includes `mauve|mist|olive|taupe`. `COLOR_UTILITY` (:11) now includes `drop-shadow|text-shadow|inset-shadow|inset-ring`. The rows `["a newer palette", 'className="bg-olive-500"']` (:36) and `["a drop shadow color", 'className="drop-shadow-zinc-500"']` (:37) were added. The palette list now matches all 26 `--color-<name>-50` palettes in the installed `tailwindcss@4.3.3` `theme.css`.
2. `src/palette-guard.test.ts:30`, stale record: **done**. `mutation-items.sh` over `origin/main..6ad942d` prints `at 6ad942d99528084d181826b42588bc433659548d 8637aefd774bb9a1`, which equals the hash quoted in SCH-057-implementer-5. I checked the rows line by line, below.

## Blocking findings

1. `src/palette-guard.test.ts:11` - contract - Review-4 did not list every color utility the installed Tailwind has, and the rework followed that list. To get the full list, I loaded Tailwind 4.3.3's own design system (`__unstable__loadDesignSystem`, `getClassList()`) in a scratch script. It holds 51 classes ending in `-red-500`, and the guard's regex misses 22 of them:
   - `border-bs-*` and `border-be-*` (block-start and block-end border color). `border-[xytblrse]` matches `border-b`, but the next character is `s`/`e`, not `-`.
   - `scrollbar-thumb-*` and `scrollbar-track-*`.
   - `mask-{t,r,b,l,x,y,linear,radial,conic}-{from,to}-*`. The `(?<![\w-])` lookbehind stops `from-`/`to-` from matching inside these names.

   For example, `className="border-bs-red-700"` or `"scrollbar-thumb-zinc-500"` passes the guard, so a later screen ticket can add one and the guard stays green. Criterion 10 ("fails when any non-test file under `src/` uses a Tailwind default-palette color utility") therefore still fails for these utilities. Direction: set `COLOR_UTILITY` to
   `"(?:bg|text|border|border-[xytblrse]|border-b[se]|ring|ring-offset|outline|fill|stroke|from|via|to|divide|decoration|accent|caret|shadow|drop-shadow|text-shadow|inset-shadow|inset-ring|placeholder|scrollbar-thumb|scrollbar-track|mask-(?:[xytblr]|linear|radial|conic)-(?:from|to))"`.

   I ran that regex against the same 51 classes: it matches all 51. It still ignores the four ignore rows and `border-b-2 mask-t-from-50% scrollbar-thin`, and nothing under `src/` uses these prefixes today, so the scan at :64 stays green. One side effect: it also bans `mask-*-from-black`/`white`, as it already bans `bg-white`. Add three detect rows to the `it.each` at :30:
   - `["a block-side border color", 'className="border-bs-red-700"']`
   - `["a scrollbar color", 'className="scrollbar-thumb-zinc-500"']`
   - `["a mask color stop", 'className="mask-t-from-zinc-500"']`

   At the current tip each row fails at :41: I checked that the current regex returns `false` for each. After the fix each passes. Breaks for the record: remove `border-b[se]`, remove `scrollbar-thumb|scrollbar-track`, and remove the `mask-...` alternative. Each break fails only its own row, at :41.

## Acceptance criteria

1. Color properties under light and dark, dark subset only: **pass**. `e2e/look-home.spec.ts:59-68` is unchanged since review-4, and the values match the mockup.
2. `color-scheme: dark` under both schemes, distinct boards, neither white nor `#0a0a0a`: **pass** (`:70-84`).
3. `h1` uses Cabin Sketch and Chalkboard SE, body uses Atkinson Hyperlegible, and the `var()` fallback is checked: **pass** (`:86-92`, `globals.css` font keys).
4. All eight keyframes present and no `wob`: **pass** (`:98-113`).
5. Reduced-motion backstop beats a selector and is gated on the media query: **pass** (`:115-122`, `globals.css` `!important` rule).
6. `expectStillUnderReducedMotion` rejects an animation the backstop cannot stop, and passes on home: **pass** (`:124-129`).
7. `expectFitsBothThemes` checks dark and restores light: **pass** (`:131-138`, `e2e/helpers.ts:57-63`).
8. Home and join at 375 px through both helpers, existing specs unchanged: **pass** by reading (`:140-153`). No existing spec is in the diff. I ran no e2e; the implementer-3 single-file run is the record.
9. `LoadingStatus`/`BubbleLoader` tests: **pass**. `bubble-loader.test.tsx` passed in my run.
10. Palette guard: **fail**. The four newer palettes and the drop/text/inset shadow and inset-ring utilities are now covered, and the `--background`/`--foreground` part passes. Block-side borders, scrollbar colors and mask color stops are still missed (finding 1).
11. `body` keeps `overflow-wrap: anywhere`: **pass** (`:94-96`).
12. build, lint, unit and e2e:
    - `npm run lint` and `npm run typecheck`: pass in my run.
    - The two new unit files: 19 tests passed in my run.
    - `npm run build` and the full `npm test` (1722 passed): pass per SCH-057-implementer-5.
    - `npm run test:e2e`: unverified, because acceptance-test owns the full run.
13. No INVARIANTS.md regressions: **pass**.

## Invariants touched

- No answer shown before the reveal (`src/app/**`, `src/components/**`): holds. Components changed only className strings; no markup, text or data flow changed.
- One server-side matching function (`src/**`): holds. No comparison logic was touched.
- Prompts stay hidden until played (`src/**`): holds. No payload or render path changed.
- Room password gates the room: the diff touches no paths it guards.

spec-checklist: the token, theme-key, font-key and `--animate-*` names, `BubbleLoader`/`LoadingStatus` props, and both e2e helpers match `design/M5.md` Contracts. Nothing out of scope is implemented: no font loading, no Fish, no loader placement, no copy, layout or `data-theme` change. No open question is answered with an invented constant. The game-rules items hold, as above.

## Mutation record

- The hash matches (see above). No acceptance-test report exists for SCH-057, so the comparison applied.
- `src/palette-guard.test.ts`: implementer-5 has rows for every item `mutation-items.sh` prints (:30-:41, :44-:50, :53-:58, :61-:64, :67-:69). Each fails on its own line: :41 for the detect rows, :50 for the ignore rows, and :56, :57, :58, :64, :68 and :69 on their own lines. Each new row (:36, :37) has a break that fails only that row.
- `bubble-loader.test.tsx` and `look-home.spec.ts` items: the rows in implementer-3 still sit at the current line numbers, which the matching full-range hash vouches for. Each item has a row that fails on its own line, or inside its own test body for the :140 and :146 helper tests.

## Bot reconciliation

REPO.md has no `reviewBot` block, so no bot ran.

## UI inspection

Not run this pass. No UI file changed since `dfa3813`, where review-4 ran the full inspection at 375 and 1280 px under both schemes:
- no clipped overflow, overlap or horizontal scroll;
- the pressed and unpressed review toggles render distinctly.

The only commit since then edits a unit test.

## Non-blocking notes

- `src/palette-guard.test.ts:13`: `DEFAULT_COLORS` is a hand-copied list. When a Tailwind upgrade adds a palette (4.3 added four), the guard silently misses it again. A row-free alternative is to read the names from the installed `tailwindcss/theme.css` (`--color-(\w+)-50:`) at test time, which stays exact across upgrades.
- `palette-guard.test.ts:36`/`:37`: only `olive` and `drop-shadow` are exercised per name. Dropping just `mauve` or just `text-shadow` would fail no test. This matches the existing style, where only `zinc`/`red` are exercised among the original 22 palettes, and the rows' claims are met.
- These notes from review-4 still stand: `--animate-pulse` shares Tailwind's default `pulse` name (`globals.css`); `PRESSED_CLASS` could fit on one line (`review-controls.tsx:128-129`); and the `globals.css` comment says "until the fonts are loaded" where "until layout sets them" is more exact.

## Coverage

- Reviewed every file in `git diff origin/main...HEAD` (18 files) at the new tip, reading `6ad942d` in full. The other 17 files are byte-identical to `dfa3813`, which review-4 checked against the mockup and design M5.
- Lint (`npm run lint && npm run typecheck`) ran in the scratch after `npm ci` and reported zero issues.
- Tailwind's color-utility list came from a scratch script under `/tmp/claude/review-SCH-057/` that runs the task checkout's `tailwindcss@4.3.3`. That script was the only thing run against the task checkout, and it wrote nothing there.
- REPO.md Review checklist:
  - Every diff: no Next.js API change and no `"use client"` change.
  - App UI: no new game state.
  - Shared code: `next.config.ts` is untouched.
- LESSONS.md has no entries. There is no `REVIEW.md`.
- Not run: `npm run test:e2e` and the full `npm test`.

## Required fixes

- [ ] src/palette-guard.test.ts:11 - Set `COLOR_UTILITY` to `"(?:bg|text|border|border-[xytblrse]|border-b[se]|ring|ring-offset|outline|fill|stroke|from|via|to|divide|decoration|accent|caret|shadow|drop-shadow|text-shadow|inset-shadow|inset-ring|placeholder|scrollbar-thumb|scrollbar-track|mask-(?:[xytblr]|linear|radial|conic)-(?:from|to))"`. That covers all 51 color utilities in Tailwind 4.3.3, adding `border-bs`/`border-be`, `scrollbar-thumb`/`scrollbar-track` and the `mask-*-from`/`-to` color stops. Add detect rows to the `it.each` at :30: `["a block-side border color", 'className="border-bs-red-700"']`, `["a scrollbar color", 'className="scrollbar-thumb-zinc-500"']` and `["a mask color stop", 'className="mask-t-from-zinc-500"']`. Each fails at :41 at the current tip and passes after the fix. Record one break per new alternative (remove `border-b[se]`, remove `scrollbar-thumb|scrollbar-track`, remove the `mask-` alternative), each failing only its own row at :41. Quote the new `mutation-items.sh` hash in Mutation checks.

## Verdict
verdict: REQUEST_CHANGES
tip: 6ad942d99528084d181826b42588bc433659548d
text-only: no
