# SCH-057 spec-gate 8

Ticket: `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-057-chalkboard-tokens.md` (standard risk, re-spec 1)

## Checks run

- `git fetch` done. `ticket-lint.py --spec` reported no errors and one warning: `sibling-overlap` with SCH-058 on `README.md`. Ticket report 7 explains it: SCH-057 names README only to say the `overflow-wrap` statement stays true, and SCH-058 names it only to say no doc names `PlayerView`. Neither edits it, so they can run in parallel. Accepted.
- The re-spec added no new facts that need a scratch checkout. I read the task checkout `sch-057-chalkboard-tokens` (`tailwindcss` 4.3.3) directly:
  - `tailwindcss/colors` is exported (`package.json` `./colors`), and `olive` is in `dist/colors.d.mts`.
  - `__unstable__loadDesignSystem(css, opts)` and `getClassList()` exist in `dist/lib.d.mts`, as Scope 6 says.
  - Commit `6ad942d` (the hand-written lists, named in criterion 10) exists on the branch.
- Item 14: no other open ticket replaces `src/palette-guard.test.ts`, per ticket report 7.
- Item 15: the unstable `__unstable__loadDesignSystem` API is covered. The ticket says a Tailwind rename fails the coverage test loudly, and the test is the check. The `Unverified assumptions` field covers the CSS behavior.
- Item 16 does not apply (standard risk). Item 17: no exception clause is added.
- The remaining items were already accepted in earlier gates and are unchanged by the re-spec: grounded scope, invariants, contracts, docs, risk, and the `On merge` value of `none`.

## Criterion 10 review

The criterion states properties, not lists. Each property has a test that can fail:
- Palettes are read from `tailwindcss/colors`, with a sanity assertion on `zinc` and `olive`.
- Prefix coverage is checked against the installed class list, with named prefixes asserted first.
- No false positives on Tailwind's own classes.
- Source forms the class list does not hold are still flagged: variant, opacity modifier, `dark:`.
- Token classes are not flagged.

The matcher approach is left to the implementer. That is fine because the coverage test bounds it. Ticket report 7 says its prototype passed on 23,286 classes with no misses and no false positives.

## Notes (non-blocking)

- Scope 6 pins "51 at 4.3.3" prefixes and about 23,000 classes. These are informational and no criterion asserts them. The implementer must not hard-code the count.
- Criterion 10 uses "restoring the hand-written utility list at `6ad942d`" as a mutation. If the branch is squashed or rebased, the SHA changes. The implementer can rebuild the break from the described behavior: a list lacking `border-bs-*`, `scrollbar-*`, and `mask-*-from`/`-to`.

## Verdict
verdict: READY
