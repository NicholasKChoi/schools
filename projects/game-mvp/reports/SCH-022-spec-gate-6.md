# SCH-022 spec gate (report 6)

**Verdict: NEEDS_SPEC** (two gaps, both mechanical)

Read at `origin/main` plus the SCH-021 branch tip (`sch-021-no-answer-counts-as-schooled`, 153df98) via its task checkout. `ticket-lint.py` printed no errors or warnings. The owner answers Q23/Q24 are reflected, and the earlier owner-level conflict (accepted-answer text in the heading) is gone: the heading is derived from the first member's answer, so no list text reaches players and the reveal still does not show whether an answer was on the list.

## Gaps

1. **Testable criteria (item 2), acceptance criterion 7 - `mechanical`.**
   - What is wrong: the criterion says the test "fails if the unschooled entry's readable or normalized answer appears anywhere in the serialized reveal". The unschooled entry's own `answer` field is in the serialized reveal. When the player typed lowercase, single-word text (for example "pizza"), its readable form equals its display text, so the criterion fails on a correct implementation. The ticket's own fixture style (Pizza, PIZZA) makes this likely.
   - Why an implementer would guess: the literal criterion cannot hold, so they pick their own reading.
   - Fix: restate the leak check as "no `heading` value of any entry equals the unschooled entry's readable form or strict normalized value, and the unschooled entry carries no `heading` property". Alternatively, search the serialized reveal with that entry's own `answer` field excluded.

2. **Contracts and docs (items 5, 11) - `mechanical`.**
   - What is missing: the new exported function has only "for example `readableAnswer`" as its name. Contracts need a fixed name, because the design's Contracts table lists `normalize.ts` exports and criteria 1 to 3 refer to the function. The manager's design-doc update list in Scope does not include the Contracts table row for `normalize.ts` (`/home/choin/git/schools/.claude/code-factory/projects/game-mvp/design/M1.md` line 41: "`normalizeAnswer(text: string): string` | `match.ts`, service (empty-answer check)"). That row becomes stale: it omits the readable form and that `match.ts` also uses it.
   - Why an implementer would guess: they choose the name, and the design and CONTEXT.md then disagree with the code.
   - Fix: Scope fixes the function's name and signature (`(text: string): string`) and adds the M1.md Contracts table `normalize.ts` row (and the `match.ts` consumer) to the list of design statements the manager updates. Item 5 also allows adding the name to CONTEXT.md. CONTEXT.md line 46 is generic and needs no change.

## Checked, no gap

- Grounded scope: `normalize.ts`, `match.ts` (`computeReveal`, `displayText`), `types.ts` (`RevealEntry`), `reveal-view.tsx` (`groupRuns`, `sameRun` on the SCH-021 tip) all exist as described.
- Existing tests: the search finds no test beyond those the ticket names. The `Schooled!` length assertions at `room-screen.test.tsx` lines 304 and 314 are named by rule. The `match.test.ts` leak test (line 175) pins the whole reveal and the leak list stays valid under the new heading: heading "kilimanjaro" does not contain `n:kilimanjaro`, and `mounteverest` is absent because the unschooled entry has no heading. `service.test.ts` `otherWriters(expectedReveal)` is derived from `computeReveal`. `server-only-boundary.test.ts` already covers `normalize` and `match`, and the new function lives in `normalize.ts`.
- `readable` empty exactly when `normalizeAnswer` is empty: holds for the current `singularize`, since no word of 1 or more letters reduces to empty.
- The Ann/Bob "Ohio" fixture in `room-screen.test.tsx` has no `heading`; the stored-reveal fallback handles it.
- Dependencies, size (~90 LOC), risk (`criticalPaths` is empty, no strongModelTriggers: no schema, auth or store change, matching output unchanged), diagrams, open questions (none), On merge (`none`), input validation (no trust boundary), unverified assumptions (none), rule exceptions (none added), throwaway work (SCH-023 is independent of the heading field and builds on SCH-022's end state).

## Notes

- Criterion 9 needs the `reveal-view.test.tsx` fixture to carry `heading` on its schooled entries for the primary path, with a separate fixture without it for the fallback; the existing fixture has none. Worth stating so the implementer does not test only the fallback.
- `README.md`, `AGENTS.md` and `docs/` hold no stale reveal text (consistent with the ticket's search).
