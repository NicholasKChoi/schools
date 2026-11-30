# SCH-061 spec-gate report 4

Ticket: `tickets/SCH-061-reveal-schools.md` (standard risk, Feature, M5). Base `origin/main` after fetch. Dependencies SCH-057, SCH-058, SCH-059 are not integrated. I read their tickets for names.

ticket-lint: no errors. All warnings are `sibling-overlap` against SCH-060, SCH-062, SCH-063 and SCH-064, on shared files and phrases (`README.md`, `e2e/helpers.ts`, `PlayerView.color`, `view.players`). Judgment: none of those tickets edits `reveal-view.tsx` or its test. SCH-061 depends on SCH-058 and SCH-059, which hold the shared names, so the tickets can run in parallel.

## Re-check of the two gaps in report 2

- Belly-up and flipped fish: criteria 3, 4 and 13 now give observables. The unit test asserts the rotation marker and the `Fish` flip rendering. The e2e test reads the computed half-turn matrix on the no-answer fish. The lone and school fish are not half turns: a flip is a mirror, which is not a 180-degree rotation. Resolved.
- "Schooled!" visibility: Scope 1 now says it becomes visually hidden, and criterion 12 pins a box of at most 1 px. At the base it is a visible `<strong>Schooled!</strong>` in `reveal-view.tsx`, so the wording is now correct. Resolved.
- The stamp race is fixed: criterion 11 reads the computed `animationName` instead of catching the animation in flight.

## Checks

1. Grounded scope: `reveal-view.tsx` has `groupRuns`, `sameRun`, `runHeading`, `Phrase`, `SelectToggle`, `ReviewButton`, `MergeSuggestions`, and keys runs on `run[0].playerId`. The test helpers (`sectionNames`, `unschooledRows`) and the four named describes exist in `reveal-view.test.tsx`. `look-reveal.spec.ts` is stated as new. The design's reveal rows (169-172) back the copy: "SCHOOLED −1", "SEE ME −1", "Swam alone. Safe.", "Floating.", "Disqualified by the host.".
2. Testable criteria: they are observable. I searched unit and e2e tests for reveal DOM dependence.
   - Only `reveal-view.test.tsx` pins the old shape (`ol > li > section`, `ol > li > ul > li`, `sectionNames`, `unschooledRows`, phrases). Scope 5 covers it with a rule plus examples.
   - `room-screen.test.tsx` counts "Schooled!" (one per revealed or ended view) and checks the order. `getByText` still finds hidden text, so these hold.
   - `room-rejoin.test.tsx` and `e2e/long-text-wrap.spec.ts` rely only on the `h3` heading in a `<section>`. The merge-suggestions and answer-alias e2e specs use the API only. They keep passing.
   - No criterion pins a stale count or list.
3. Open questions: none. Decisions match design M5, including the dropped phrase.
4. Invariants: listed, and no criterion contradicts them. The ticket adds no answer or sameness data to any payload.
5. Contracts: `Fish` props (`color`, `variant`, `size`, `flip`, `bob`, `className`, `style`), `FishSchool` (`colors`, `max` default 8, `×<total>`), `playerColor`, `fallbackFishColor`, the keyframe names (`stamp`, `swimin`, `bob`, `bobflip`) and the e2e helpers all match the SCH-057, SCH-058 and SCH-059 tickets.
6. Size: about 150 LOC. Dependencies are stated. Note: TASK-GRAPH previously listed only SCH-058 and SCH-059 (see report 2), so the manager should keep the row in sync.
7. Diagrams: not needed.
8. Decisions: consistent.
9. On merge `none`: correct.
10. Risk standard: correct, since `criticalPaths` is empty and no trigger applies.
11. Docs: no README or doc describes the phrase or the card layout. The README claims about the 375 px fit and `long-text-wrap` stay true.
12. Input validation: no trust-boundary input is added.
13. Quoted code matches the base. It is a Feature with milestone M5 and changes rendered output, so the Type is right.
14. No other open ticket rewrites `reveal-view.tsx`.
15. Unverified assumptions list the animation utility, the fill mode, delay precedence, and no animation restart on poll re-render.
16. Not applicable (standard risk).
17. No rule exceptions are added.

## Notes

- Criterion 3 repeats a phrase: "in the player's color in the player's color". Trivial wording; fix when the ticket is next touched.
- The stamp delay is "a little after its card arrives" and is untested. The mockup uses the card delay plus 0.15 s. Not a gap.

## Verdict
verdict: READY
