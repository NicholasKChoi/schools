# SCH-057 implementer 9 (rework after Re-spec 1)

- Ticket SCH-057, branch `sch-057-chalkboard-tokens`, tip `1de083fd98351b158e6109041b687440e8c0dfdc`, checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-057-chalkboard-tokens`.
- The `checkout.sh task` call reused the checkout. It had no `origin/<branch>` ref, so no own-commit check applied (the pre-call tip equals the post-call tip, `6ad942d`).

## Files touched

- `src/palette-guard.test.ts`: the only file changed. The hand-written `COLOR_UTILITY` and `DEFAULT_COLORS` lists are gone.
  - Palette names and shades are read at test time from `tailwindcss/colors`, using the entries whose value is an object.
  - One matcher flags any class token ending in `-<palette>-<shade>`, `-white`, or `-black`, whatever its prefix. It exempts `font-black`, flags `dark:` on any utility, and still catches variant and opacity-modifier forms.
  - A nested `describe` loads `__unstable__loadDesignSystem(<tailwindcss/index.css>, { base })` and runs `getClassList()`.
  - Three tests use that class list. The first asserts that the palettes include `zinc` and `olive`, and exclude `inherit` and `transparent`. The second asserts that every prefix (the classes ending `-red-500`, suffix removed) is flagged with every palette and shade, plus `-white` and `-black`. It first asserts that the prefix set holds `border-bs`, `scrollbar-thumb`, and `mask-t-from`. The third asserts that no class outside the coverage set is flagged, after asserting that `font-black` is in that set of others.
  - Detect rows added: an opacity modifier (`bg-red-500/50`). Ignore row added: `font-black md:font-black`. The existing rows and the scan, `dark:`, `--background`/`--foreground`, and file-listing tests are kept.

## Tests

- `src/palette-guard.test.ts`: 21 passed. Full `npm test` ran once before a type-only edit: 51 files, 1727 passed, 63 skipped, 0 failed. After that edit only the guard file was re-run.
- Invariants encoded: the guard takes its color knowledge from the installed Tailwind. It covers every color-utility prefix in Tailwind's own class list. It flags no other Tailwind class. It flags variant and opacity forms, and `dark:`. Tokens such as `bg-teal` and `text-fish-1` are not flagged.
- No acceptance spec was added or edited. No pre-existing test was edited. No pinned outputs. This is a Feature ticket, so there is no regression-at-base step.

## Doc claims

None added. The test file adds no comments.

## Mutation checks

`mutation-items.sh` at `1de083fd98351b158e6109041b687440e8c0dfdc 8f09e92df767bf9e`. The hash is the same at the final tip (rerun, nothing changed since).

Scope: per Re-spec 1 only `src/palette-guard.test.ts` changed this pass, so only its items were re-broken. The `e2e/look-home.spec.ts` and `bubble-loader.test.tsx` items are untouched since their earlier checks.

Setup: the breaks ran in the `mutate-sch-057` scratch, provisioned with `npm ci`. Each break was reset with `git checkout --`, and `git diff --exit-code` was clean at the end. The scratch was removed. `tree-record.sh` on the task checkout before and after gave an empty status listing and hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, so the two match.

Several rows share the assertion line `:47` (detect rows) or `:57` (ignore rows). The failing test name identifies the row.

| Item (line) | Break | Failing line |
|---|---|---|
| :36 shaded color | exclude `zinc` from the palette regex | :47 (detects a shaded color) |
| :37 variant | lookbehind also rejects `:` (the `aria-pressed:` prefix then no longer matches) | :47 (detects a shaded color in a variant) |
| :38 side border | prefix reduced to one segment `[a-z]+-` | :47 (detects a side border color) |
| :39 bg-white | drop `white` | :47 (detects bg-white) |
| :40 text-black | drop `black` | :47 (detects text-black) |
| :41 newer palette | exclude `olive` | :47 (detects a newer palette) |
| :42 drop-shadow | negative lookahead on `drop-shadow-` | :47 (detects a drop shadow color) |
| :43 opacity modifier | rejected alternative: token must end at `/` (`(?![\w/-])`) | :47 (detects a color with an opacity modifier) |
| :44 dark: on non-color | `dark:` flagged only before `text` or `bg` | :47 (detects a dark: variant on a non-color utility) |
| :45 dark: on token | `dark:` not flagged before `text-` | :47 (detects a dark: variant on a token class) |
| :51 token color | shade made optional (`bg-teal` flagged) | :57 (ignores a token color) |
| :52 fish-1 | add a `fish-\d` alternative to the matcher (a stricter pattern that flags token fish colors) | :57 (ignores a fish token with a digit) |
| :53 size utility | add `\dxl` alternative | :57 (ignores a size utility) |
| :54 opacity | add `\d\d` alternative | :57 (ignores opacity) |
| :55 font-black | remove the `font-black` exemption | :57 (ignores font-black, a weight), also :99 |
| :81 zinc and olive | hard-coded old 22-name list | :81 |
| :82 inherit | include string-valued colors in the palette read | :82 |
| :83 transparent | include `transparent` in the palette read | :83 |
| :87 prefixes | drop prefixes starting `border-b` from the prefix set | :87 |
| :91 coverage | drop `white`, drop `black`, drop shade `950`, hard-coded old list, exclude `olive`, exclude `zinc`, one-segment prefix, drop `drop-shadow-` | :91 each time |
| :98 font-black among others | remove `font-black` from the others | :98 |
| :99 no false positives | remove `font-black` exemption; flag `\dxl`; flag `\d\d`; any `[a-z]+-<shade>` form | :99 each time |
| :106 | scan does not recurse | :106 |
| :107 | scan skips `.css` | :107 |
| :108 | scan keeps test files | :108 |
| :114 | shade made optional (flags `bg-teal` in sources) | :114 |
| :118 | add `--background` to `globals.css` | :118 |
| :119 | `REMOVED_PROPERTIES` drops the `color-` form | :119 |

## Codegen, build, lint

- No codegen is set.
- `npm run build`: passed.
- `npm run lint` and `npm run typecheck`: zero issues. A first type error on `Object.entries(colors)` was fixed with a cast before the commit.

## Invariant check

No answer shown before the reveal, One server-side matching function, and Prompts stay hidden until played are untouched, since only a test file changed.

## Unverified assumptions added

None. The tests run the real `__unstable__loadDesignSystem`, not a fake.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: 1de083fd98351b158e6109041b687440e8c0dfdc
