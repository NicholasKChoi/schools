# SCH-057 implementer report 11 (Rework 2)

- Ticket: SCH-057, branch `sch-057-chalkboard-tokens`, tip `cab09b6fb36194b3abcdea5baee6c99a9574b6a2`, checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-057-chalkboard-tokens`.
- Files touched: `src/palette-guard.test.ts` (two lines added to the coverage test, :88-89). Nothing else.

## Rework 2 checklist

- [x] Added `classListPalettes` (palette names read from the class list's `bg-<name>-500` entries) and `expect([...PALETTE_NAMES].sort()).toEqual(classListPalettes.sort())` after the prefix precondition. It passes at the tip (26 names each side).

## Tests

- `npx vitest run src/palette-guard.test.ts`: 21 passed.
- `npm test`: 51 files passed, 1727 tests passed, 63 skipped. No pre-existing test edited. No acceptance spec added or edited.

## Doc claims

None added.

## Mutation checks

`mutation-items.sh` at `cab09b6fb36194b3abcdea5baee6c99a9574b6a2 502ef9fbeed2762a`.

Breaks ran in the `mutate-sch-057` scratch, provisioned with `npm ci`. Each was reset with `git checkout --` and `git diff --exit-code` was clean. The scratch was removed. `tree-record.sh` on the task checkout before and after gave an empty status listing and hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, so the two match.

Only `src/palette-guard.test.ts` changed since report 9, by two lines at :88-89, so the items after :87 moved by two lines. The new item is :89, and the items from :93 on were re-broken at their new lines. The :36-:57 rows and :81-:87 are unchanged in text and line and keep their report 9 breaks.

| Item | Break | Failing line |
|---|---|---|
| :89 palette names equal the class list's | palette read at :14-16 filtered to the old 22 names (drops `mauve`, `mist`, `olive`, `taupe`); the same break also fails the :47 olive row and :81 | :89 (26 against 22 names) |
| :93 missed coverage | matcher drops `black` | :93 |
| :93 missed coverage | one-segment prefix | :93 (the failing test is the coverage test; also fails :47 rows) |
| :100/:101 font-black among others, none flagged | remove the `font-black` exemption | :101 |
| :108 file count | threshold raised to 2000 | :108 |
| :109 globals.css listed | scan skips `.css` | :109 |
| :110 no test files | scan keeps test files | :110 |
| :116 no offenders | scan keeps test files (a test file holds palette classes) | :116 |
| :120 removed properties absent | not re-run; text unchanged apart from the line shift, `REMOVED_PROPERTIES` break at :121 below covers the same test | :121 |
| :121 regexp catches `--color-background` | `REMOVED_PROPERTIES` drops the `color-` form | :121 |

## Codegen, build, lint

`npm run lint` (eslint) clean, `npm run typecheck` clean, `npm run build` succeeded. No codegen change.

## Invariant check

No production code touched; invariants unaffected.

## Unverified assumptions added

None.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: cab09b6fb36194b3abcdea5baee6c99a9574b6a2
