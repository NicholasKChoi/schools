# SCH-057 review 4

- Branch `sch-057-chalkboard-tokens`, tip `dfa38135fe0c7eb45d68247471cebb369d7d9663`, base `origin/main` (`42a9263`). Full review, first pass.
- Scratch: `worktrees/review-sch-057-chalkboard-tokens` (removed after this report).

## Blocking findings

1. `src/palette-guard.test.ts:13` - contract - `DEFAULT_COLORS` lists only 22 of the 26 palettes in the installed Tailwind (4.3.3). `node_modules/tailwindcss/theme.css` also defines `mauve`, `mist`, `olive` and `taupe`. I ran the guard's own regex: `bg-olive-500`, `text-mauve-700`, `border-mist-300` and `bg-taupe-100` all return `false`, so a later ticket can add `bg-olive-500` and the guard stays green. Criterion 10 ("fails when any non-test file under `src/` uses a Tailwind default-palette color utility (a color name with a numeric shade ...)") therefore fails. A smaller gap of the same kind: `COLOR_UTILITY` (line 11) has no `drop-shadow`, `text-shadow`, `inset-shadow` or `inset-ring`. The `(?<![\w-])` lookbehind also stops `shadow-`/`ring-` from matching inside those names, so `drop-shadow-zinc-500` passes the guard too. Fix: add `mauve|mist|olive|taupe` to `DEFAULT_COLORS` and `drop-shadow|text-shadow|inset-shadow|inset-ring` to `COLOR_UTILITY`. Add detect rows to the `it.each` at :30, for example `["a newer palette", 'className="bg-olive-500"']` and `["a drop shadow color", 'className="drop-shadow-zinc-500"']`. At the current tip both rows fail at :39, because the regex does not match. After the fix both pass. Mutation for the record: drop `olive` from the list and the new row fails at :39.
2. `src/palette-guard.test.ts:30` - test - stale record. `mutation-items.sh` over `origin/main..dfa3813` prints `at dfa38135fe0c7eb45d68247471cebb369d7d9663 307db1b8b750ea30`. The Mutation checks record in `SCH-057-implementer-3.md` was made at `at a3a05aa300f0fa88730c40bf917ab019f6b386e9 3b0525071a422f62`. dfa3813 then edited `src/palette-guard.test.ts` after the breaks ran: it deleted the "a media query" row and moved every later item up one line. The recorded failing lines (:49, :55, :56, :57, :63, :67, :68) no longer point at those items' own lines. Per the gate rule, the rows are not checked line by line. Fix: after finding 1 is fixed, run the palette-guard breaks again at the new tip (with rows for the added items). Record them against the current line numbers and quote the new `mutation-items.sh` hash in Mutation checks. The unchanged bubble-loader and look-home rows can be carried over only if the hash covers them, so a full re-quote at the new tip is simplest.

## Acceptance criteria

1. Color properties under light and dark, dark subset only: pass. `look-home.spec.ts:59-68` reads all 20 properties under both schemes and checks non-empty, changed for the subset, and equal otherwise. The values match the mockup's `:root` and dark block (`discovery/flair-2026-11-28-1.mockup.html:8-37`).
2. `color-scheme: dark` under both, and the boards differ and are neither white nor `#0a0a0a`: pass (`:70-84`). The inspection measured body backgrounds `rgb(31,58,50)` (light) and `rgb(22,29,31)` (dark).
3. `h1` font contains Cabin Sketch and Chalkboard SE, and body contains Atkinson Hyperlegible: pass (`:86-92`). The record shows the test fails when the `var()` fallback is removed.
4. Keyframes present and no `wob`: pass (`:98-113`). The walk recurses into grouping rules.
5. Reduced-motion backstop: pass (`:115-122`). The probe uses an id selector, which outranks a class selector, so the test is at least as strong as the criterion. Without `!important`, the unlayered `*` rule loses to the probe's rule.
6. `expectStillUnderReducedMotion` rejects an inline `!important` animation and passes on home: pass (`:124-129`).
7. `expectFitsBothThemes` checks dark and restores light: pass (`:131-138`). Before the call, `prefersDark` would be false only if the helper restores light, and the dark-only `width: 900px` makes it reject.
8. Home and join at 375 px through both helpers: pass by reading (`:140-153`). Existing specs were not changed. I ran no e2e (acceptance-test owns the full run). The implementer's single-file run reports 10 passed.
9. `LoadingStatus`/`BubbleLoader` unit tests: pass. I ran `bubble-loader.test.tsx`, which passed, and its assertions cover role, label, `aria-hidden` and order.
10. Palette guard: **fail**. It misses 4 default palettes and the drop/text/inset shadow and inset-ring color utilities (finding 1). The `--background`/`--foreground` part passes.
11. `body` keeps `overflow-wrap: anywhere`: pass (`:94-96`). `globals.css:327` keeps the rule.
12. build, lint, unit and e2e pass: lint and typecheck pass (my run). My targeted run of the two new unit files passed (17 tests). Build and the full unit suite are passing per the implementer's report. `npm run test:e2e` is unverified: acceptance-test owns the full suite.
13. No INVARIANTS.md regressions: pass (below).

## Invariants touched

- No answer shown before the reveal (`src/app/**`, `src/components/**`): holds. Only className strings changed. No markup, text or data flow moved.
- One server-side matching function (`src/**`): holds. No comparison logic was touched.
- Prompts stay hidden until played (`src/**`): holds. No payload or render path changed.
- Room password gates the room: the diff touches no paths it guards.

spec-checklist: Key surfaces and Contracts. The token names, `@theme inline` keys, font keys, `--animate-*` keys, `BubbleLoader`/`LoadingStatus` props and both e2e helpers match `design/M5.md` Contracts and Components exactly. Scope: no font loading, no Fish, no placement of the loader, and no copy, layout or `data-theme` changes. No invented constants: the timings and values are the mockup's. Game-rules items hold as above.

## Bot reconciliation

REPO.md has no `reviewBot` block, so no bot ran.

## UI inspection

The task checkout was served with `serve.sh` on port 3871 (`npm run dev`, store env vars blanked for the in-memory store), then stopped. `inspect.cjs` ran with the task checkout's Playwright. It loaded each view at 375 and 1280 px, under both the light and dark schemes:

- home; home after submitting empty (field errors);
- join form; join form after submitting empty (field errors);
- host lobby with one player;
- player round (answer form); host round;
- host reveal with a merge suggestion (krillion/krillin), with the first Select toggle clicked.

Results:

- Clipped overflow: none in any view.
- Overlapping sibling boxes: none.
- Mid-word wraps: one, in the lobby room link `code.break-all` at 375 px. This is the pre-existing intentional `break-all` on the URL, which the diff does not change, so it is not a finding.
- Horizontal scroll: 0 everywhere.
- Pressed vs unpressed review toggle: computed bg/color `rgb(241,239,230)`/`rgb(31,58,50)` pressed (ink on bg) vs transparent/`rgb(241,239,230)` unpressed in light. Dark is the same with the slate bg. The states are distinct, as the ticket requires.

Screenshots read: home-errors 375 light, join-errors 375 dark, lobby-host 375 dark, round-player 375 light and reveal-host 375 light. They showed no visible defects: error text in red chalk, the teal primary button, the focus outline visible on the autofocused input, and the Selected toggle in ink. Fonts render as fallbacks, as expected until the font ticket lands.

## Non-blocking notes

- `globals.css:266`: `--animate-pulse` reuses Tailwind's default `pulse` name, and `theme.css` ships its own `@keyframes pulse { 50% { opacity: .5 } }`. No utility uses `animate-pulse` yet, so nothing is emitted today. When the countdown ticket first uses `motion-safe:animate-pulse`, Tailwind may also emit its default `pulse` keyframes. Which `@keyframes pulse` wins would then depend on layer and order. That ticket should check the computed keyframes (scale, not opacity) rather than only the name, as the keyframe test here does.
- `review-controls.tsx:128-129`: `PRESSED_CLASS` now fits on one line. The two-line form is leftover from the longer string. This is cosmetic, and no formatter enforces it.
- `src/palette-guard.test.ts` sits at the `src/` root. The other cross-cutting source scans live beside their subject (`src/lib/game/server-only-boundary.test.ts`) or under `src/test/`. The root location is defensible for an all-of-`src` scan. Its shape (node env, `readdirSync`, `fileURLToPath`) matches `server-only-boundary.test.ts:1-8`.
- `globals.css:254` comment: "undefined until the fonts are loaded" is accurate in the sense the ticket uses ("font loading in `layout.tsx` sets the variables"). With `next/font`, the variable is defined as soon as layout applies the class, not when the files finish loading, so "until layout.tsx sets them" would be more exact. The code does not contradict it.

## Coverage

- Reviewed every file in `git diff origin/main...HEAD` (18 files). Against the mockup: the token values, keyframes and timings, and the loader geometry (`.loader`: 8 px, 2 px teal border, 4 px gap, 6 px right margin). Against design M5: Contracts and Components.
- Lint (`npm run lint`, `npm run typecheck`) was run in the scratch after `npm ci`, with zero issues. I read the eslint config: `eslint-config-next` core-web-vitals and typescript.
- REPO.md Review checklist:
  - Every diff: no Next.js API use changed. No `"use client"` file gained an import. `bubble-loader.tsx` has no directive and imports nothing.
  - App UI: no new game state.
  - Shared code: `next.config.ts` is untouched.
- LESSONS.md has no entries. No `REVIEW.md` exists at the repo root.
- No acceptance-test report exists for this ticket, so the hash comparison applied (finding 2).
- Not run: `npm run test:e2e` and the full `npm test` (acceptance-test and implementer runs respectively).

## Required fixes

- [ ] src/palette-guard.test.ts:13 - Add `mauve|mist|olive|taupe` to `DEFAULT_COLORS`, and `drop-shadow|text-shadow|inset-shadow|inset-ring` to `COLOR_UTILITY` (line 11). Add detect rows to the `it.each` at :30: `["a newer palette", 'className="bg-olive-500"']` and `["a drop shadow color", 'className="drop-shadow-zinc-500"']`. Both rows fail at :39 at the current tip and pass after the fix.
- [ ] src/palette-guard.test.ts:30 - Stale mutation record: the test file changed after the breaks ran (record at `a3a05aa`, tip `dfa3813`). After the fix above, run the palette-guard breaks again at the new tip, including rows for the added items. Record them against the current line numbers, and quote the new `mutation-items.sh` hash in Mutation checks.

## Verdict
verdict: REQUEST_CHANGES
tip: dfa38135fe0c7eb45d68247471cebb369d7d9663
text-only: no
