# SCH-021: Mark every no-answer player schooled and show them as one group

- **Type**: Chore
- **Component**: web-app
- **Milestone**: none
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 30 (`computeReveal` schooled rule and entry order in `match.ts`; run grouping in `reveal-view.tsx`; comment in `types.ts`)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md standalone chore "No answer counts as schooled" (owner decision 2026-11-24); PROJECT.md Decisions 2026-11-24

## Context

The owner decided that a player with no answer (timed out) is schooled on the reveal, even when only one player has no answer. Today `computeReveal` in `src/lib/game/match.ts` sets `schooled` only for answered entries whose group has 2+ members, so a lone no-answer shows no schooled text, and `RevealView` renders each no-answer entry as its own run because `groupRuns` joins neighbours only by a non-null `group`. No behavior change is intended for answered players.

## Scope

- `src/lib/game/match.ts`, `computeReveal`: an entry with no answer is `schooled: true` whatever the number of no-answer players. Answered entries keep the 2+ members rule. `group` stays `null` for a no-answer entry (the `RevealEntry.group` contract: null iff answer is null) and group numbers of answered entries are unchanged. Entry order stays: schooled answered groups, then unschooled answered entries, then the no-answer entries last, each part in its current inner order. The final partition must put the no-answer entries in the last part even though they are now `schooled`.
- `src/components/room/reveal-view.tsx`, `groupRuns`: neighbouring no-answer entries (`answer === null`) form one run, shown as one group like any schooled group; answered entries keep grouping by `group`. The client only reads the server's `answer`/`group`/`schooled` and computes no sameness.
- `src/lib/game/types.ts`, `RevealEntry.schooled` doc comment: "True iff another entry has the same group" becomes untrue for no-answer entries; state the new rule.
- Tests that pin the old behavior get the new expected value; any other test keeps its assertions. Found by search, as examples: `src/lib/game/match.test.ts` (the "a player without an answer" row, the ordering test, and any row with a no-answer entry), `src/components/room/reveal-view.test.tsx` (the `entries` fixture's Eve row and the grouping and "schooled" row expectations), `src/lib/game/service.test.ts` (the Bob no-answer `toMatchObject` with `schooled: false` in the close-on-deadline test). Fixtures that hand-build a reveal for store or rules tests (`src/lib/store/*.test.ts`, `room-store.contract.ts`, `src/lib/game/rules.test.ts`, `service.test.ts` `revealPhaseRoom`) are stored data, not computed output; leave them unless a test asserts the computed rule.
- Docs and comments made untrue: search `README.md`, `AGENTS.md`, and comments under `src/` for the old rule; none beyond the `types.ts` comment were found at the base. The milestone M1 design doc (in the state dir, not the code repo) also states the old rule (`RevealEntry.schooled`, `computeReveal` Behavior, the no-answer row of the edge-case table, the RevealView row); it is outside the implementer's checkout, so the manager updates it.
- Reveals already stored for open rooms keep `schooled: false` for no-answer entries; rooms live 1 day and no migration is written.

**Out of scope:** schooled group headings or sections showing the shared answer, random phrases (separate BACKLOG items), drink scoring, changing `group` to non-null for no-answer entries, any change to answer matching or normalization, migrating stored reveals.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `computeReveal` marks every no-answer entry schooled: a test with exactly one no-answer player and a test with several both expect `schooled: true` and `group: null` for them; a test fails if a lone no-answer is unschooled.
- [ ] An answered player alone in a group is still unschooled, and a group of 2+ answered players is still schooled (existing rows keep their expected values).
- [ ] Entry order puts the no-answer entries after every answered entry, including schooled groups; a test with a schooled answered group, an unschooled answer, and a no-answer player fails if the no-answer entry sorts among the schooled ones.
- [ ] `RevealView` renders two or more neighbouring no-answer entries as one group and a lone no-answer entry with the schooled marker; a test counts the rendered groups and fails if each no-answer entry is its own group, and checks the lone no-answer row shows the schooled text.
- [ ] Answered entries are still grouped by the server `group` (Taco/tacos together, Pizza/PIZZA apart), unchanged by the new run rule.
- [ ] The `RevealEntry.schooled` comment states the new rule, and no doc or comment in `README.md`, `AGENTS.md`, or `src/` still states that a schooled entry requires another entry in the same group.
- [ ] Every test that pinned the old no-answer result has the new expected value; every other test keeps its assertions.
- [ ] No INVARIANTS.md regressions

## Open questions

none
