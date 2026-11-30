# SCH-057 implementer report 3

- Ticket: SCH-057, branch `sch-057-chalkboard-tokens`, tip `dfa38135fe0c7eb45d68247471cebb369d7d9663`, checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-057-chalkboard-tokens`.
- This run resumed the 3 existing commits (8a08c68, db1f5dc, a3a05aa), checked them against every acceptance criterion, and added one commit (dfa3813) that deletes a redundant palette-guard row (see below). `checkout.sh task` reused the checkout; the branch has no `origin/` ref, so the own-commit check is skipped.

## Files touched (vs main)

- `src/app/globals.css`: light and dark token blocks, `@theme inline` color, font and animate keys, eight keyframes, reduced-motion backstop, body and base rules. `--background` and `--foreground` removed.
- `src/components/fish/bubble-loader.tsx`: new `BubbleLoader` and `LoadingStatus`.
- `src/components/fish/bubble-loader.test.tsx`: new unit tests.
- `src/palette-guard.test.ts`: new source scan for default-palette utilities, `dark:` variants and the removed properties.
- `e2e/helpers.ts`: `expectFitsBothThemes` and `expectStillUnderReducedMotion`.
- `e2e/look-home.spec.ts`: new spec.
- `src/app/page.tsx`, `src/components/create-room-form.tsx`, `how-to-play.tsx`, `prompt-pack-picker.tsx`, `src/components/room/{host-controls,join-form,lobby-view,merge-suggestions,player-list,reveal-view,review-controls,round-view}.tsx`: classes moved to token classes (colors only, no copy or layout change).
- No pre-existing test was edited.

## Tests run

- `npm test`: 51 files passed, 1721 tests passed, 63 skipped. The skips were not investigated.
- `npm run build`: passed.
- `npm run lint` (eslint, then `next typegen && tsc --noEmit`): zero issues.
- Acceptance spec `e2e/look-home.spec.ts`:
  - Command: `npx playwright test e2e/look-home.spec.ts`, after `npx playwright install chromium`, run through run.sh.
  - Result: 10 passed.
  - I did not run the whole `npm run test:e2e` suite; that is acceptance-test's run.
- Invariants encoded: the tokens and the dark subset; the body and the `h1` font fallbacks; the keyframe set with no `wob`; the reduced-motion backstop beating a plain selector; both helpers; the loader's `aria-hidden` bubbles, `role="status"` and `motion-safe:` only; the palette guard.
- Codegen: none is set. `git status` is clean. Tracked changes in the diff stat are only the files listed above.

## Doc claims

- Comment in `globals.css` above the `--font-display` key: "The var() fallback names the family: the face variables are undefined until the fonts are loaded, and a var() with no fallback would invalidate the whole declaration." It is true of the `--font-*` lines directly below it. The e2e font test fails when the fallback is removed (see the mutation table).
- Comment in `globals.css` above the reduced-motion block: "!important so the rule also beats an animation a component's own class sets." It is true of `animation: none !important`. Removing `!important` fails the spec at line 121.

## Pinned outputs

None; no engine output is pinned.

## Mutation checks

`mutation-items.sh` when the breaks ran: `at a3a05aa300f0fa88730c40bf917ab019f6b386e9 3b0525071a422f62`.

The breaks ran in the `mutate-SCH-057` scratch, now removed. `tree-record.sh` on the task checkout was taken before and after: an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, so the two match. The scratch was provisioned with `npm ci` and `npx playwright install chromium`, both through run.sh. For e2e breaks I deleted the scratch's `.next` before each run, because a stale Turbopack cache served the old CSS and hid two breaks until I added the delete.

"Failing line" is the line of the assertion that failed. For unit-test rows, the break is in the named test file unless a `src/` file is named.

### `src/components/fish/bubble-loader.test.tsx`

| Item | Break | Failing line |
|---|---|---|
| :14 bubble count 3 (BubbleLoader) | delays array reduced to two entries | 14 |
| :15 bubbles hidden | drop `aria-hidden` on the wrapper | 15 |
| :16 no text | add a stray `x` in the loader | 16 |
| :22 delays 0, .2, .4 | delays `0, 0, 0` | 22 |
| :24 motion-safe class present (rejected alternative: plain `animate-rise`) | `motion-safe:animate-rise` changed to `animate-rise` | 24 |
| :25 plain `animate-rise` absent | add `animate-rise` alongside the motion-safe class | 25 |
| :35 label text | label dropped | 35 |
| :36 three bubbles inside the status | delays array reduced to two entries | 36 |
| :37 bubbles hidden in the status | drop `aria-hidden` | 37 |
| :38 bubbles come before the label | order swapped | 38 |
| :39 label is a trailing text node | label wrapped in a `<span>` | 39 |
| `role="status"` claimed by the test name | `role="status"` removed | 34, the `getByRole("status")` lookup |

### `src/palette-guard.test.ts`

| Item | Break | Failing line |
|---|---|---|
| :31 shaded color | `zinc` removed from the color list | 39 |
| :32 variant prefix | lookbehind also excludes `:` | 39 |
| :33 side border | `border-[xytblrse]` removed | 39 |
| :34 `bg-white` | `white` removed | 39 |
| :35 `text-black` | `black` removed | 39 |
| :36 `dark:` on a non-color utility (rejected alternative: only `dark:bg-` and `dark:text-`) | `dark:` narrowed to `dark:(bg\|text)` | 39 |
| :37 `dark:` on a token class (rejected alternative: a token class exempt) | `dark:` excludes `text-ink` | 39 |
| :43 token color ignored | `teal` added as a banned color | 49 |
| :44 fish token with a digit | `fish-\d` added | 49 |
| :45 size utility | `\dxl\|\d` added | 49 |
| :46 opacity | `opacity-60` added | 49 |
| :55 file count | the scan returns no files | 55 |
| :56 `globals.css` is scanned | `css` removed from the scanned extensions | 56 |
| :57 no test files | test-file exclusion removed | 57 |
| :63 no offenders | `dark:flex` added to `src/app/page.tsx` | 63 |
| :67 removed properties | `--background` added to `globals.css` | 67 |
| :68 pattern detects them | pattern `:` changed to `;` | 68 |

The "a media query" ignore row was deleted after the checks: no break failed it alone, and the :63 scan of the real `globals.css` already covers that case. The breaks were run before that deletion. `mutation-items.sh` at the final tip prints `at dfa38135fe0c7eb45d68247471cebb369d7d9663 307db1b8b750ea30`; the difference from the quoted hash is only that row's removal, and the other rows' text is unchanged (their line numbers below :47 shifted by one, so :49 became :48, :55 to :54, and so on). Unit tests (14) and lint pass after it.

### `e2e/look-home.spec.ts`

| Item | Break | Failing line |
|---|---|---|
| :56 `h1` visible | `h1` changed to `h2` in `page.tsx` | 56 |
| :59, :63 every property non-empty (light) | `--eye` removed from `:root` | 63 |
| :64 non-empty under dark | dark `--wood: ;` | 64 |
| :65 a dark override is missing | dark `--wood` removed | 65 |
| :66 an override leaks into a non-subset property | dark `--ink` added | 66 |
| :70, :74 color-scheme dark under light | `:root` `color-scheme: light` | 74 |
| :77 color-scheme dark under dark | dark block sets `color-scheme: light` | 77 |
| :79 boards differ | dark `--bg` equal to light | 79 |
| :81 not white | `--bg: #ffffff` | 81 |
| :82 not the old `#0a0a0a` | dark `--bg: #0a0a0a` | 82 |
| :89 `Cabin Sketch` | `var()` fallback removed | 89 |
| :90 `Chalkboard SE` | removed from the display stack | 90 |
| :91 `Atkinson Hyperlegible` | `var()` fallback removed | 91 |
| :95 overflow-wrap | declaration removed | 95 |
| :98, :111 each keyframe name claimed | `@keyframes bub` renamed | 111 |
| :112 no `wob` | `@keyframes wob` added | 112 |
| :118 animates under no-preference (rejected alternative: backstop not gated on the media query) | the reduce media query replaced with `@media all` | 118 |
| :121 stops under reduce | `!important` removed from the backstop | 121 |
| :124, :128 helper rejects | helper checks `paused` instead of `running` | 128 |
| :131, :134 helper restores light | final restore removed | 134 |
| :137 helper checks dark | loop reduced to light only | 137 |
| :140 home page helpers | dark-only `body { min-width: 900px }` | 141 (fails 133 and 152 too) |
| :146 join form helpers | same dark-only break | 152 |
| :150 join form visible | label text changed in `join-form.tsx` | 150 |

## Bug regression

Not applicable; this is a Feature ticket.

## Invariant check

- No answer shown before the reveal: no markup or text moved, only class names.
- One server-side matching function: untouched.
- Prompts stay hidden until played: untouched.
- No room password or other rules touched.

## Unverified assumptions

The ticket lists both of them already:

- A Tailwind `--animate-*` key becomes a `motion-safe:animate-*` utility.
- `var(--font-*-face, "<name>")` falls back to the named family while the variable is undefined.

I added none. The e2e font test reads the real computed `font-family`, so it does not fake the second one. No page runs a Tailwind animation utility until `BubbleLoader` is placed.

## Out-of-scope findings

None found.

## Verdict
verdict: needs_review
tip: dfa38135fe0c7eb45d68247471cebb369d7d9663
