# SCH-072 review 3

Tip reviewed: 2ad18812fe765c88d62f77601d712cd73ddc2d64 (Docs ticket, diff is README.md only, 16 insertions, 1 deletion).

## Blocking findings

1. README.md:56 - contract (text) - The diff replaces the existing heading `### Screen stays awake while a round is answered` with `### Fish motion props` instead of inserting the new section. The wake-lock paragraphs (README.md:73 onward, "A phone's auto-lock would hide the countdown...", `useWakeLock`, `useRoomState`) now sit under the Fish heading with no heading of their own, so the Fish section appears to document the screen wake lock and the wake-lock section is gone. `git grep "Screen stays awake" README.md` finds nothing at the tip. The ticket's scope is to add a section and leave other docs alone. Direction: restore the removed heading directly above the paragraph "A phone's auto-lock would hide the countdown mid-round", so the Fish section ends after "`src/components/fish/fish.test.tsx` checks the four combinations." The restored line is exactly: `### Screen stays awake while a round is answered`, with a blank line before and after it. Facts that must survive: the Fish section's text is unchanged, and the wake-lock paragraphs are unchanged.

## Claims checked against code at the tip

All are true:
- `flip = false, bob = false` defaults (fish.tsx:18-19).
- `flip && "-scale-x-100"` and `bob && "motion-safe:animate-bob"` are independent (fish.tsx:30-31). `fish.test.tsx:68-73` is an it.each over all four combinations.
- The `bob` keyframes animate `translate`, not `transform` (globals.css:75-78), so a caller's `style` `transform` is not overridden.
- The reduced-motion rule sets `animation: none !important` on all elements (globals.css:109-113), and the `motion-safe:` variant is used.
- A flipped fish stays mirrored because the mirror is a class and does not depend on an animation running.
- No `bobflip` mention in README.md or AGENTS.md.

## Acceptance criteria

1. Section names `Fish`, `flip`, `bob`, and each Scope claim is true: pass, but the section displaces the wake-lock heading (finding 1).
2. Reduced motion and independence stated: pass.
3. No `bobflip` description and no mirror-depends-on-animation claim: pass.
4. Touches only documentation: pass (README.md only). `npm run lint` and `npm test` not run (the checkout has no node_modules and the diff is Markdown); unverified, low risk.
5. No INVARIANTS.md regressions: pass. A README change cannot affect them.

## Notes

- Bot reconciliation: not applicable. I did not read REPO.md for a `reviewBot` block, and none was run.
- UI inspection: not applicable (no UI change).
- Coverage: README.md diff, `src/components/fish/fish.tsx`, `src/app/globals.css`, `fish.test.tsx` (the table only). I did not read LESSONS.md, INVARIANTS.md, or the spec-checklist in full for this docs diff.
- The docs report lists no heading removal, so the deletion was unintentional.

## Required fixes

- [ ] README.md:70-73 - (text) Restore the deleted heading `### Screen stays awake while a round is answered` as its own line, with a blank line before and after it, between "`src/components/fish/fish.test.tsx` checks the four combinations." and "A phone's auto-lock would hide the countdown mid-round, so the room screen asks the browser to keep". Change nothing else.

## Verdict
verdict: REQUEST_CHANGES
tip: 2ad18812fe765c88d62f77601d712cd73ddc2d64
text-only: yes
