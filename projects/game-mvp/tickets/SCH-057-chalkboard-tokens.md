# SCH-057: Add the chalkboard tokens, move every component onto them, and add the bubble loader and e2e theme helpers

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M5
- **Priority**: high
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played
- **Unverified assumptions**: Tailwind 4.3's `@theme inline` turns an `--animate-<name>` key into a `motion-safe:animate-<name>` utility, and a plain `@keyframes` in `globals.css` reaches the built CSS whether or not a utility uses it (the e2e keyframe check reads the real stylesheet, but no page runs a Tailwind animation utility until a later ticket places `BubbleLoader`); a `var(--font-*-face, "<name>")` first entry falls back to the named family while the face variable is undefined, instead of making the whole `font-family` invalid
- **LOC estimate**: 145 (about 110 CSS in `src/app/globals.css`, about 35 in `src/components/fish/bubble-loader.tsx`; the roughly 150 changed class lines across components are UI styling and the e2e helpers and specs are tests, so neither counts)
- **Depends on**: none
- **On merge**: none
- **Source**: `design/M5.md` (Tokens, Behavior rules "loading", criteria map M5.1 and M5.6) and outline A of `plans/M5.md`; token values and keyframes from `discovery/flair-2026-11-28-1.mockup.html`

## Context

M5 restyles the game as a chalkboard (green board in light, slate board in dark, chalk text on both). Every later M5 screen ticket starts from token classes, so this ticket lands the tokens, the font tokens with fallback stacks, the motion keyframes and reduced-motion backstop, and `BubbleLoader`/`LoadingStatus`, and moves every existing component off the default palette (`zinc-*`, `amber-*`, `red-*` shades, `dark:`) in one pass so production never shows a half-old look. No copy and no layout change.

## Scope

All paths are read at `origin/main`. Token values, the keyframes, and their timings come from the agreed mockup in the state dir (discovery/flair-2026-11-28-1.mockup.html): its `:root` block and its `prefers-color-scheme: dark` block. Never copy its `--t-*` scaffold tokens, its `data-theme` selectors, its `.idp` swatch panels, or the `wob`/`.buzz`/`.minip` haptic buzz (dropped by the design).

1. `src/app/globals.css`
   - `:root` defines the mockup's light values for `--bg`, `--paper`, `--paper-2`, `--ink`, `--ink-soft`, `--rule`, `--teal`, `--teal-soft`, `--water`, `--water-2`, `--red`, `--red-soft`, `--wood`, `--f1` to `--f5`, `--eye`, and `--dust`.
   - A `@media (prefers-color-scheme: dark)` block on `:root` overrides only the mockup's dark subset (`--bg`, `--paper`, `--paper-2`, `--rule`, `--teal-soft`, `--water-2`, `--red-soft`, `--eye`, `--wood`). No `data-theme` attribute, no toggle. Both themes set `color-scheme: dark`.
   - `@theme inline` exposes the keys `--color-bg`, `--color-paper`, `--color-paper-2`, `--color-ink`, `--color-ink-soft`, `--color-rule`, `--color-teal`, `--color-teal-soft`, `--color-water`, `--color-water-2`, `--color-red`, `--color-red-soft`, `--color-wood`, and `--color-fish-1` to `--color-fish-5`, so classes like `bg-paper`, `text-ink`, `border-rule`, `text-red` exist.
   - Font keys `--font-display`, `--font-body`, `--font-pencil` (classes `font-display`, `font-body`, `font-pencil`). Each starts with `var(--font-<role>-face, "<family name>")` followed by the mockup's fallback stack: Cabin Sketch, Atkinson Hyperlegible, Caveat. The fallback inside the `var()` is required: the `--font-*-face` variables are set by a later ticket, and a `var()` with no fallback makes the whole `font-family` invalid until then.
   - Keyframes `bob`, `bobflip`, `stamp`, `swimin`, `drift`, `rise`, `pulse`, `bub` as plain `@keyframes` with the mockup's frames, and `--animate-bob` and so on in `@theme inline` with the mockup's durations and easings, so each is reachable as a `motion-safe:animate-*` utility. Nothing in this ticket runs a keyframe outside a `motion-safe:` utility or an `@media (prefers-reduced-motion: no-preference)` block.
   - A global `@media (prefers-reduced-motion: reduce)` rule sets `animation: none` and `transition: none` on `*`, `::before`, and `::after`, strong enough to stop an animation a component class sets (the mockup's `.still` rule uses `!important`).
   - `body`: background is `--dust` over `--bg`, color `--ink`, the body font, and the existing `overflow-wrap: anywhere` unchanged. Base rules: `h1` uses the display font, other headings use the body font bold, `a` is `--teal`, and `:focus-visible` has a 3 px `--teal` outline with offset (the mockup's base rules).
   - Remove `--background`, `--foreground`, `--color-background`, and `--color-foreground`; their only use is the old `body` rule (no component uses `bg-background` or `text-foreground`).
2. `src/components/fish/bubble-loader.tsx` (new, client-safe, no `"use client"`): `BubbleLoader` takes no props and renders three bubbles (8 px circles with a 2 px `--teal` border, mockup `.loader`), `aria-hidden`, rising in turn (`rise`, delays 0, .2 s, .4 s) only through `motion-safe:`, so they are still dots under reduced motion. `LoadingStatus({ label: string })` renders `<p role="status">` holding `BubbleLoader` and then the label. Neither is placed on any screen here; the loading lines stay the text "Loading room…" until a later ticket places them.
3. Every component that carries a default-palette color class or a `dark:` variant moves to token classes. Sites found by searching `src/` at the base (examples, the rule is "every non-test file under `src/`"): `src/app/page.tsx`, `src/components/create-room-form.tsx`, `src/components/how-to-play.tsx`, `src/components/prompt-pack-picker.tsx`, `src/components/room/host-controls.tsx`, `src/components/room/join-form.tsx`, `src/components/room/lobby-view.tsx`, `src/components/room/merge-suggestions.tsx`, `src/components/room/player-list.tsx`, `src/components/room/reveal-view.tsx`, `src/components/room/review-controls.tsx` (`BUTTON_CLASS` and the `aria-pressed` classes), `src/components/room/round-view.tsx`. `countdown.tsx`, `summary-view.tsx`, and `room-screen.tsx` hold no palette class today; `room-screen.tsx`'s `linkClass` has no color and inherits the `a` rule. Mapping by role: muted text to `text-ink-soft`; error text and the error box (`text-red-*`, `bg-red-50`) to `text-red` and `bg-red-soft`; the rate-limit notice (`text-amber-*`) to a token class of the implementer's choice; borders to `border-rule`; inputs to `bg-paper` with `text-ink`; the solid primary button to `bg-teal` with `text-bg`; the pressed state of the review buttons to `ink` on `bg`. The line in `reveal-view.tsx` that styles the fun phrase is swapped too, though a later ticket removes it.
4. `e2e/helpers.ts`: add `expectFitsBothThemes(page)` and `expectStillUnderReducedMotion(page)` as in the design contract. `expectFitsBothThemes` runs `page.emulateMedia({ colorScheme: "light" })` then `expectNoHorizontalOverflow(page)`, then the same for `"dark"`, and finally restores `"light"`. `expectStillUnderReducedMotion` emulates `reducedMotion: "reduce"` and asserts `document.getAnimations()` holds no animation with `playState === "running"`.
5. `e2e/look-home.spec.ts` (new): the home page and the join form (a room created by API, then `/r/<roomId>`), covering the criteria below.
6. A unit test (new, `src/palette-guard.test.ts` on the branch) that scans the non-test source under `src/` (and `src/app/globals.css`) for default-palette color utilities and `dark:` variants, so a later screen ticket cannot reintroduce them. The guard takes its color knowledge from the installed Tailwind, not from lists copied into the test:
   - Palette names and their shade keys come from the package's public `tailwindcss/colors` export at test time (every entry whose value is a shade object; `inherit`, `current`, and `transparent` are plain strings and are not palettes). `black` and `white` are the shadeless defaults. Replace the hand-written `DEFAULT_COLORS` list.
   - Which utility prefixes count as color utilities is the implementer's choice: a matcher that flags any class token ending in `-<palette>-<shade>` or `-white`/`-black` whatever its prefix (with an exception for the non-color `font-black`), or a prefix list derived from Tailwind's class list. Either passes as long as the coverage test below passes; a hand-written prefix list like today's `COLOR_UTILITY` is what bounced twice.
   - A coverage test checks the matcher against the installed Tailwind's own class list: `__unstable__loadDesignSystem(<text of tailwindcss/index.css>, { base })` from the `tailwindcss` package, then `getClassList()` (typed in `tailwindcss/dist/lib.d.mts`). Its color-utility prefixes are the classes ending in `-red-500` with that suffix removed (51 at 4.3.3, including `border-bs`, `border-be`, `scrollbar-thumb`, `scrollbar-track`, and the `mask-<side>-from`/`-to` stops). The API is marked unstable; a Tailwind upgrade that renames it fails this test loudly, which is the intended signal. A scratch run at 4.3.3 under node took about 100 ms and returned about 23,000 classes.
   - Rows the existing tables keep, or that the implementer adds, stay as they are; the coverage test replaces the per-utility detect rows review asked for, so none are required beyond the cases in criterion 10.
7. `src/components/fish/bubble-loader.test.tsx` (new), beside the component.

Docs and tests searched: `README.md` says `globals.css` sets `overflow-wrap: anywhere` on `body` (stays true; the rule is kept). No README, design doc comment, or usage text names the removed `--background`/`--foreground` properties. No unit or acceptance test asserts a color class, a `dark:` class, or a font, so no existing test changes. The implementer lists every test file it edits anyway.

**Out of scope:** font loading in `layout.tsx` (a later ticket sets the `--font-*-face` variables); `Fish`, `FishSchool`, and the fish color data; placing `BubbleLoader` or `LoadingStatus` on any screen; any copy change; layout or spacing changes; a theme toggle; `README.md` tone guide.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] In `e2e/look-home.spec.ts`, under the light scheme each of the contract's color properties (`--bg`, `--paper`, `--paper-2`, `--ink`, `--ink-soft`, `--rule`, `--teal`, `--teal-soft`, `--water`, `--water-2`, `--red`, `--red-soft`, `--wood`, `--f1` to `--f5`, `--eye`, `--dust`) resolves non-empty on the document root; under the dark scheme the dark subset (`--bg`, `--paper`, `--paper-2`, `--rule`, `--teal-soft`, `--water-2`, `--red-soft`, `--eye`, `--wood`) resolves to a different value than under light and every other property resolves to the same value. A test fails if a property is missing or if a dark override is missing or leaks into a non-subset property.
- [ ] The page's computed `color-scheme` is `dark` under both emulated schemes, and the body's computed background color differs between light (the green board) and dark (the slate board) and is neither white nor the old `#0a0a0a`.
- [ ] The home page's `h1` computed `font-family` contains `Cabin Sketch` and the mockup's fallback `Chalkboard SE`, and the body's contains `Atkinson Hyperlegible`; a test fails if the font token lacks the `var()` fallback (the computed value would be the inherited default stack instead).
- [ ] Every keyframe name `bob`, `bobflip`, `stamp`, `swimin`, `drift`, `rise`, `pulse`, `bub` is defined as a keyframes rule in the page's loaded stylesheets, and no `wob` keyframes exist; a test fails when one is missing or `wob` is present.
- [ ] Reduced motion backstop: with `reducedMotion: "reduce"` emulated, an element given an animation by a plain class selector (injected by the test) has no running animation, and with `no-preference` the same element does animate. The test fails if the backstop is removed or is too weak to beat a class selector.
- [ ] `expectStillUnderReducedMotion` fails the test when an animation is running under `reduce` (a test injects an element whose animation cannot be overridden by the backstop, and asserts the helper rejects) and passes on the home page.
- [ ] `expectFitsBothThemes` checks the dark scheme as well as the light one and leaves the page on light: a test injects a style that widens the body only under `prefers-color-scheme: dark` and asserts the helper rejects; after a passing call, `prefers-color-scheme: dark` does not match.
- [ ] `look-home.spec.ts` runs `expectFitsBothThemes` and `expectStillUnderReducedMotion` on the home page and on the join form at 375 px, and passes. `long-text-wrap.spec.ts` and the other existing specs keep passing unchanged.
- [ ] `LoadingStatus` renders a `role="status"` element whose accessible name text is the label, containing three `aria-hidden` bubbles before it, and `BubbleLoader` alone renders three `aria-hidden` bubbles and no text; tests in `bubble-loader.test.tsx` fail if the status role, the label, or `aria-hidden` on the bubbles is dropped.
- [ ] The palette-guard unit test fails when any non-test file under `src/` uses a Tailwind default-palette color utility or a `dark:` variant, and fails when `globals.css` still defines `--background`, `--foreground`, `--color-background`, or `--color-foreground`; it passes at the end state. Test files are excluded from the scan. The guard holds these properties, each proven by a test in the guard's file (respec 1):
  - Palette names and shades are read from the installed `tailwindcss/colors` export, not written into the test. The test first asserts the loaded palettes include `zinc` and `olive`, so an empty or wrong read fails loudly. Replacing the read with the old 22-name list fails the coverage test.
  - Coverage: for every color-utility prefix in the installed Tailwind's class list (the classes ending in `-red-500`, suffix removed), the guard flags `<prefix>-<palette>-<shade>` for every palette and shade read above, plus `<prefix>-white` and `<prefix>-black`. The test first asserts that the prefix set includes `border-bs`, `scrollbar-thumb`, and `mask-t-from`. Restoring the hand-written utility list at `6ad942d` makes it fail, because it misses `border-bs-*`, `scrollbar-*`, and `mask-*-from`/`-to`.
  - No false positives on Tailwind's own classes: no class in that class list outside the coverage set is flagged (for example `font-black`, `border-2`, `text-3xl`). A matcher that flags any `-black` class fails it.
  - Source forms the class list does not hold are still flagged: a color class behind a variant (`aria-pressed:bg-zinc-800`) and one with an opacity modifier (`bg-red-500/50`). A `dark:` variant is flagged on any utility. The token classes (`bg-teal`, `text-fish-1`) are not flagged.
- [ ] `body` still sets `overflow-wrap: anywhere`: a test asserts the computed value on the home page.
- [ ] `npm run build`, `npm run lint`, `npm test`, and `npm run test:e2e` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Rework 1 - 2026-11-29 (review)

Source: reports/SCH-057-review-4.md; review bounced tip dfa38135fe0c7eb45d68247471cebb369d7d9663.

### Findings

- `src/palette-guard.test.ts:13`: the guard omits the Tailwind 4.3.3 palettes `mauve`, `mist`, `olive`, `taupe` and the `drop-shadow`, `text-shadow`, `inset-shadow`, `inset-ring` utilities, so `bg-olive-500` and `drop-shadow-zinc-500` pass it.
- `src/palette-guard.test.ts:30`: mutation record is stale (recorded at a3a05aa, tip dfa3813).

### Required fixes

- [ ] src/palette-guard.test.ts:13 - Add `mauve|mist|olive|taupe` to `DEFAULT_COLORS`, and `drop-shadow|text-shadow|inset-shadow|inset-ring` to `COLOR_UTILITY` (line 11). Add detect rows to the `it.each` at :30: `["a newer palette", 'className="bg-olive-500"']` and `["a drop shadow color", 'className="drop-shadow-zinc-500"']`. Both rows fail at :39 at the current tip and pass after the fix.
- [ ] src/palette-guard.test.ts:30 - Stale mutation record: the test file changed after the breaks ran (record at `a3a05aa`, tip `dfa3813`). After the fix above, run the palette-guard breaks again at the new tip, including rows for the added items. Record them against the current line numbers, and quote the new `mutation-items.sh` hash in Mutation checks.

## Re-spec 1 - 2026-11-29

- Underspecified: criterion 10 named what the guard must catch only by example (palettes from `theme.css`, a few shadow utilities), so each review found more utilities the hand-written lists missed (rework 1, then review 6: `border-bs`/`border-be`, `scrollbar-thumb`/`scrollbar-track`, `mask-*-from`/`-to`).
- Changed: Scope 6 and criterion 10 now require the palette names to come from the installed `tailwindcss/colors`, and a coverage test that checks the guard against Tailwind's own class list in both directions (every color utility flagged, no other class flagged), plus variant and opacity-modifier source forms. The prefix-matching approach is left to the implementer.
- Still stands: everything on `sch-057-chalkboard-tokens` except `src/palette-guard.test.ts`. Its scan, `dark:`, `--background`/`--foreground`, and file-listing tests stay; only the matcher and its detect coverage change. The mutation record for that file is redone at the new tip.

## Rework 2 - 2026-11-29 (review)

Source: reports/SCH-057-review-10.md; review bounced tip 1de083fd98351b158e6109041b687440e8c0dfdc.

### Findings

- `src/palette-guard.test.ts:77`: the coverage test builds its expected set from `palettes`, the same variable the matcher's names come from, so replacing the read with the old 22-name list still passes it (only the `olive` check fails). Criterion 10's "replacing the read with the old 22-name list fails the coverage test" does not hold.

### Required fixes

- [ ] src/palette-guard.test.ts:87 - In the "flags every color utility prefix with every palette, shade, white and black" test, after the :87 prefix precondition, add `const classListPalettes = [...new Set(classNames.flatMap((name) => /^bg-([a-z]+)-500$/.exec(name)?.[1] ?? []))];` and `expect([...PALETTE_NAMES].sort()).toEqual(classListPalettes.sort());`. At 4.3.3 both sides hold the same 26 names, so it passes at the tip. Record a break that replaces the palette read at :14-16 with the same entries filtered to the old 22 names: the new assertion fails on its own line (22 against 26). Quote the new `mutation-items.sh` hash in Mutation checks.
