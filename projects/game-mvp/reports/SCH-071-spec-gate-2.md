# SCH-071 spec-gate report 2

Lint (`ticket-lint.py`): no errors, no warnings. Code read at `origin/main`.

Checked and fine: files and functions named in Scope exist (`fish.tsx` line 32 `motion` expression, `globals.css` `bob`/`bobflip` keyframes and `--animate-bobflip`, `KEYFRAMES` in `e2e/look-home.spec.ts`, `fish.test.tsx` row set). The `bobflip` grep claim holds (`fish.tsx`, `globals.css`, `fish.test.tsx`, `look-home.spec.ts` only). Only callers are `page.tsx` (`bob`) and `lobby-tank.tsx` (`bob`, `flip` at spot 3, inline `animationDelay` only). Docs: no `.md` mentions bobflip, bob, or mirror. Reduced-motion backstop only sets `animation: none`, so it does not touch `scale`. Risk `standard` fits (no criticalPaths or strong-model trigger seen). Existing tests depending on the change: `fish.test.tsx` rows 69-72 and lines 79-80 (covered by Scope's rule), `look-home.spec.ts` `KEYFRAMES` (covered), `look-lobby-round.spec.ts:103` expects running animation `bob` (still true).

## Notes
- The flipped spot is slot 3, so the lobby tank only draws a flipped fish once four players have joined; the acceptance test needs that setup (`joinPlayer` helper exists in the e2e specs).
- No bobbing fish carries an inline `transform` today (the header fish in `page.tsx` has none), so the third acceptance criterion's test must set one itself, for example through `style.transform` in `page.evaluate`. Saying so would save the implementer a guess.

## Spec gaps
- Acceptance criteria 2 and 3 - they require a "mirrored computed transform", but the Unverified assumptions field says Tailwind's `-scale-x-100` sets the standalone `scale` property, so the computed `transform` of a mirrored fish is `none` and no test could see a mirror there; the implementer must guess what to assert. Fix: in criteria 2 and 3 replace "mirrored computed transform" and "mirrored" with the computed `scale` property having a negative x component (read with `getComputedStyle`), absent for an unflipped fish. [mechanical]
- Acceptance criterion 4 - the inline `transform` fixture is unspecified (no existing bobbing fish carries one), so the implementer guesses the setup. Fix: criterion 4 states the test sets the inline transform on the bobbing fish's element itself, then reads the computed `transform` while the animation runs, instead of "for example the header fish". [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=2
