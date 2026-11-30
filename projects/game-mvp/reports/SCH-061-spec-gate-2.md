# SCH-061 spec-gate report 2

Ticket: `tickets/SCH-061-reveal-schools.md`. Base `origin/main`. Dependencies SCH-057, SCH-058, SCH-059 are not integrated; their tickets were read for names (`Fish`, `FishSchool`, `expectFitsBothThemes`, `expectStillUnderReducedMotion`, `motion-safe:animate-*`). All of them match what this ticket uses.

ticket-lint: no errors. Warnings were `sibling-overlap` against SCH-060, SCH-062, SCH-063 and SCH-064, on shared files and phrases (`e2e/helpers.ts`, `README.md`, `PlayerView.color`, `view.players`). Judged under item 6: none of those tickets edits `reveal-view.tsx` or `reveal-view.test.tsx`. SCH-061 only reads what they share, and it depends on SCH-058 and SCH-059, which hold the shared names. They can run in parallel.

## Checks

1. Grounded scope: `reveal-view.tsx`, `groupRuns`, `sameRun`, `runHeading`, `Phrase`, `SelectToggle`, `ReviewButton`, `MergeSuggestions` and `e2e/confirm-action-focus.spec.ts` exist at the base. The `reveal-view.test.tsx` helpers and describes the ticket names (`sectionNames`, `unschooledRows`, the four describes) exist. `look-reveal.spec.ts` is stated as new. The mockup classes (`.grp`, `.stamp`, `.floating`, `.dq`, `.caption`) exist in `discovery/flair-2026-11-28-1.mockup.html`.
2. Existing tests: I searched unit and e2e tests for reveal DOM dependence.
   - `room-screen.test.tsx` and `room-rejoin.test.tsx` rely only on the heading, the "Schooled!" count and the single answer text. They are unaffected.
   - `e2e/long-text-wrap.spec.ts` finds the school's `<section>` by its heading. It is unaffected.
   - Only `reveal-view.test.tsx` pins the old DOM shape, and the ticket covers it with a rule plus examples.
   - One more test file reads reveal data only: `player-list.test.tsx`.
3. Open questions: none. Decisions agree with design M5 (phrase dropped, stamp rules, per-entry rejected fish, one muted fish per no-answer run).
4. Invariants, 5. contracts, 6. size (~150 LOC): fine. A note on the Depends-on mismatch is below.
7. Diagrams: none needed.
9. On merge `none`: fine.
10. Risk `standard`: fine. `criticalPaths` is empty.
11. Docs: I found no README or doc that describes the fun phrase or the card layout. The README claims about the 375 px fit and `long-text-wrap` stay true.
12. Input validation: no trust-boundary input is added.
13. The quoted code matches the base (`runHeading`, the "Rejected" and "No answer" headings, the Undo label, `<ol>` keys on `run[0].playerId`). Two exceptions are the gaps below.
14. No other open ticket rewrites `reveal-view.tsx`.
15. Unverified assumptions are listed, covering the animation utility, the fill mode and the poll re-render.
16. Not applicable (standard risk).
17. No rule exceptions are added.

## Notes

- TASK-GRAPH lists SCH-061's dependencies as `SCH-058,SCH-059`. The ticket says `SCH-057, SCH-058, SCH-059`, and it uses SCH-057 names directly (utilities, e2e helpers). The manager should set the graph row to match when it records the ticket.
- The criterion "the stamp runs a CSS animation named `stamp` on first reveal" can race a 220 ms animation. The implementer should avoid `getAnimations()` after navigation. Better options are reading the stamp's computed `animationName`, or installing an `animationstart` listener before the reveal loads.
- The stamp's delay is only "a little after its card arrives". The mockup uses the card delay plus 0.15 s. This is not tested, so it is not a gap.

## Spec gaps

- Scope 1 and Acceptance criteria 3 and 4 - "turned belly-up" (no-answer fish) and the lone fish being "flipped" have no observable outcome in any criterion. Fish has no rotate prop, and no test is named that fails if the fish is upright. An implementer could leave the fish upright and still pass every listed check. Proposed fix: state that the no-answer fish is rotated 180 degrees as the mockup's `.floating` does, and add a criterion for it. The case is already stated in Scope, so the fix is only a criterion naming the observable: the no-answer fish's computed transform is a 180-degree rotation in `look-reveal.spec.ts`, and the unit test asserts the rotation marker the implementer applies. Likewise the lone fish has the flipped-bobbing rendering (the `Fish` `flip` prop). [mechanical]
- Scope 1 (School bullet and No answer / Rejected bullets) - "Schooled!" is said to "stay as today ... visually hidden", but today it is a visible `<strong>Schooled!</strong>` at the base. The ticket in fact changes it from visible to visually hidden. An implementer reading "as today" could keep it visible, which would fail Acceptance criterion 12 (box at most 1 px). Proposed fix: reword to say the text becomes visually hidden (still in the DOM and readable by assistive tech) in all three card types, and drop "as today" for its visibility. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=2
