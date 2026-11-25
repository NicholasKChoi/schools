# SCH-021 spec gate, report 2

**Verdict: READY**

ticket-lint (with --graph and --spec at origin/main) printed no errors or warnings.

## Checks
- Scope matches the base. `computeReveal` in `match.ts` sets `schooled: group !== null && groupSizes[group] > 1`, and its partition filters on `entry.schooled`, so a no-answer entry that becomes schooled would sort into the schooled part unless the partition changes. The ticket states this.
- `groupRuns` in `reveal-view.tsx` joins neighbours only by non-null `group`. The ticket's change fits it.
- Tests that pin the old behavior and are named in Scope all exist at the base:
  - `match.test.ts`: the "a player without an answer" row and the ordering test, where `ada` has no answer and is `false` today.
  - `reveal-view.test.tsx`: the Eve fixture row, the rows expectation, and the groups expectation `[["Zoe","Ann"],["Mia"],["Bob"],["Eve"]]`.
  - `service.test.ts:506`: Bob's `toMatchObject` with `schooled: false`.
- The other `schooled` sites are stored-data fixtures, not computed output, and the ticket leaves them: `room-store.contract.ts`, `rules.test.ts`, `service.test.ts:527`, `memory.test.ts`, `redis.test.ts`, `room-screen.test.tsx`. `service.test.ts:815-816` has no no-answer player.
- Criterion 3 can fail. If the partition keys on `schooled` alone, `ada` lands in group 0 of the schooled part, and the existing ordering test's shape catches that.
- No search criterion over code. Criterion 6 is a doc and comment wording search, which is allowed.
- Invariants listed fit. The client still computes no sameness.
- No open questions. The decision is in PROJECT.md Decisions (2026-11-24). Risk `standard` and LOC 30 are fine.
- No new input at a trust boundary. No external-service assumptions. No rule-exception clauses.

## Gaps
None.

## Notes (non-blocking)
- Stale docs outside the code repo, which the ticket assigns to the manager. In `design/M1.md`: line 116 (the `schooled` comment), lines 390-392 (the `computeReveal` Behavior), line 552 (the no-answer edge row, `schooled: false`), and line 602 (the RevealView row, "entries of one group visually grouped"). The manager must make this edit; the implementer cannot.
- Looser product wording, probably fine to leave. `README.md:3`, `src/app/layout.tsx:7`, and `CONTEXT.md:18` say a player is schooled for naming the same thing as someone else. That is incomplete now that a no-answer player is also schooled, though none of them states the old rule. The criterion 6 search should not flag them. Optionally, add a clause about a timeout.
- Risk: `RevealEntry.schooled` changes value semantics, not shape, and the only consumer just renders it. `standard` is defensible. Raise it only if the owner counts this as a cross-component contract change.
