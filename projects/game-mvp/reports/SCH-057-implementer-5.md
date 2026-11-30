# SCH-057 implementer report 5 (rework 1)

- Ticket: SCH-057, branch `sch-057-chalkboard-tokens`, tip `6ad942d99528084d181826b42588bc433659548d` (was dfa3813).
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-057-chalkboard-tokens`.
- Own-commit check: the checkout had no `origin/<branch>` ref, so no check applied. The sync left the tip at dfa3813.

## Files touched

- `src/palette-guard.test.ts`: added `mauve|mist|olive|taupe` to `DEFAULT_COLORS`, and `drop-shadow|text-shadow|inset-shadow|inset-ring` to `COLOR_UTILITY`. Added two detect rows, `a newer palette` (`bg-olive-500`) and `a drop shadow color` (`drop-shadow-zinc-500`).

Required fixes: both ticked in effect. The first is done above. The second is the mutation record below, rerun at the new tip.

## Tests

- `npx vitest run src/palette-guard.test.ts`: 16 passed.
- `npm test`: 51 files, 1722 passed, 63 skipped.
- `npm run lint` and `npm run typecheck` pass. `npm run build` passes. There is no codegen command.
- No acceptance spec was added or edited this pass (`e2e/` is unchanged since the last pass), so none was run.
- Pre-existing tests edited: none.
- Doc claims: none added. The only comments touched are none.
- Pinned outputs: none.

## Mutation checks

`mutation-items.sh` at the final tip: `at 6ad942d99528084d181826b42588bc433659548d 8637aefd774bb9a1`. Both runs, mid-pass and final, print the same hash.

The breaks ran in the `mutate-SCH-057` scratch, now removed. `tree-record.sh` on the task checkout, taken before and after: an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, so the two match. The scratch was provisioned with `npm ci` through run.sh. Each break was reset with `git checkout --` and `git diff --exit-code` before the next.

"Failing line" is the assertion line that failed, in `src/palette-guard.test.ts` unless a break names another file. The detect rows fail at :41 and the ignore rows at :50. The items in `e2e/look-home.spec.ts` and `src/components/fish/bubble-loader.test.tsx` are unchanged since the earlier record in SCH-057-implementer-3 (same text, same lines), so those rows stand.

| Item | Break | Failing line |
|---|---|---|
| :31 shaded color | `zinc` removed from `DEFAULT_COLORS` | 41 |
| :32 shaded color in a variant | lookbehind also excludes `:` | 41 |
| :33 side border color | `border-[xytblrse]` removed | 41 |
| :34 `bg-white` | `white` removed from the shade alternation | 41 |
| :35 `text-black` | `black` removed | 41 |
| :36 newer palette (new row) | `olive` removed from `DEFAULT_COLORS` | 41 |
| :36 newer palette, per-name | `mauve\|mist\|olive\|taupe` removed from `DEFAULT_COLORS` | 41 |
| :37 drop shadow color (new row) | `drop-shadow\|text-shadow\|inset-shadow\|inset-ring` removed from `COLOR_UTILITY` | 41 |
| :38 `dark:` on a non-color utility (rejected alternative: only `dark:bg-`, `dark:text-`) | `dark:` narrowed to `dark:(?:bg\|text)-` | 41 |
| :39 `dark:` on a token class (rejected alternative: token class exempt) | `dark:(?!text-ink)` | 41 |
| :45 token color ignored | shade made optional, so `bg-teal` matches | 50 |
| :46 fish token with a digit | `fish-\d` added as a banned pattern | 50 |
| :47 size utility | `3xl` added as a banned pattern | 50 |
| :48 opacity | `opacity-60` added as a banned pattern | 50 |
| :56 file count | scan returns no files | 56 |
| :57 `globals.css` scanned | `css` removed from the scanned extensions | 57 |
| :58 no test files | `!isTestFile` removed | 58 |
| :64 no offenders | `const x = "dark:flex";` added to `src/app/page.tsx` | 64 |
| :68 removed properties | `:root { --background: #000; }` added to `globals.css` | 68 |
| :69 pattern detects them | pattern `:` changed to `;` | 69 |

Both new rows have an own break (rows 6 and 8 above) that fails only that row. At the old tip, with the lists unchanged, `bg-olive-500` and `drop-shadow-zinc-500` do not match `DEFAULT_PALETTE`, which is the same condition as those two breaks.

## Invariant check

No application code changed, so no adjacent invariant is touched.

## Unverified assumptions added

None.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: 6ad942d99528084d181826b42588bc433659548d
