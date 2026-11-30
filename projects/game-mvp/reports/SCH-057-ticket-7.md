# SCH-057 ticket 7 (re-spec 1)

File: `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-057-chalkboard-tokens.md`

## Summary

This is a re-spec of "Add the chalkboard tokens, move every component onto them, and add the bubble loader and e2e theme helpers". The component is web-app, Risk is standard, the LOC estimate stays at 145 (the change is test-only), and it depends on nothing.

**What was wrong with the spec.** Criterion 10 listed what the palette guard must catch only by example. The implementer followed review's hand-written lists, and the next review found more classes those lists missed:
- review 4 found `mauve`/`mist`/`olive`/`taupe` and the shadow and inset-ring utilities;
- review 6 found 22 more: `border-bs`/`border-be`, `scrollbar-thumb`/`scrollbar-track`, and the `mask-*-from`/`-to` color stops.

**Scope 6 now.** The guard takes its color knowledge from the installed Tailwind:
- Palette names and shades are read from the public `tailwindcss/colors` export at test time. This replaces the hand-copied `DEFAULT_COLORS`.
- A coverage test checks the matcher against Tailwind's own class list, loaded with `__unstable__loadDesignSystem(...).getClassList()`. The color-utility prefixes are the classes ending in `-red-500`, with that suffix removed.
- How the matcher handles prefixes is left to the implementer: a match on any prefix with a `font-black` exception, or a prefix list derived from the class list. Whichever is used must pass the coverage test.

**Criterion 10 (respec 1)** requires these properties, each proven by a test:
1. Palettes come from `tailwindcss/colors`. The test first asserts the read includes `zinc` and `olive`.
2. Coverage: every `<prefix>-<palette>-<shade>`, `<prefix>-white` and `<prefix>-black` is flagged. The test first asserts the prefix set includes `border-bs`, `scrollbar-thumb` and `mask-t-from`.
3. No other class in Tailwind's class list is flagged, `font-black` for example.
4. Source forms the class list does not hold are still flagged: a variant prefix and a `/50` opacity modifier. `dark:` is flagged on any utility, and token classes are not flagged.

The `--background`/`--foreground` check and the scan of non-test files are unchanged. The two breaks the criterion names are the rejected alternatives: the old 22-palette list, and the hand-written `COLOR_UTILITY` from `6ad942d`. Review 6's exact regex and three extra detect rows were not adopted as dictated text, because the coverage test covers them.

**Feasibility check (I ran this).** I wrote a scratch prototype at `/tmp/claude/ticket-SCH-057/proto.mjs` and ran it with node against the task checkout's `tailwindcss@4.3.3`. It loaded the design system in about 95 ms and got 23,286 classes. Its results:
- 51 color prefixes and 14,688 color classes, all of them in the class list;
- the guard missed none of them;
- no false positives among the other classes;
- no offenders in the branch's `src/`.

It used a prefix-agnostic regex with a `font-black` exclusion. Nothing was written into the task checkout.

## Diagrams

None. The ticket keeps "no diagram required": one component, no control loop.

## Open questions

none

## Overlap

`ticket-lint` warns `sibling-overlap`: SCH-057 and SCH-058 both name `README.md`. The warning stands, because neither ticket edits README. SCH-057 names it only to say the `overflow-wrap` statement stays true. SCH-058 names it only to say no doc names `PlayerView`. They can run in parallel. No other ticket deletes or replaces `src/palette-guard.test.ts`.

## Searches

- Docs: `README.md`, `docs/`, `AGENTS.md`, `src/` and `e2e/` at origin/main have no mention of the palette guard, `tailwindcss/colors` or `loadDesignSystem`. No doc becomes untrue.
- Tests: only `src/palette-guard.test.ts`, which is new on the branch, is affected.
- No rule exception is involved.

## Self-check

Risk is standard, so I skipped the spec-gate items 1-15/17 self-check; spec-gate runs it.

ticket-lint `--spec`: no errors. It flagged `src/palette-guard.test.ts` as missing at the base, so I marked that path as new in Scope 6. The only remaining warning is the sibling-overlap one explained above.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-057-chalkboard-tokens.md
risk: standard
questions: 0
