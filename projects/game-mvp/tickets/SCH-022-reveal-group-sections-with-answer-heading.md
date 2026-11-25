# SCH-022: Show each schooled group on the reveal as one section headed by its shared answer

- **Type**: Chore
- **Component**: web-app
- **Milestone**: none
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 60 (heading rule in `computeReveal` in `match.ts`; reveal contract field in `types.ts`; section markup and `groupRuns` use in `reveal-view.tsx`)
- **Depends on**: SCH-021
- **On merge**: none
- **Source**: BACKLOG.md standalone chore "Reveal: show each schooled group as one section..." (owner via session, 2026-11-24)

## Context

The reveal repeats the shared answer on every row of a schooled group. The owner wants one section per schooled group, with the shared answer highlighted as a readable heading and only the schooled players' names listed under it. No game rule changes (matching, grouping, `schooled`, entry order); this is presentation plus the server-computed heading text the client cannot derive itself.

## Scope

End state of SCH-021 (not yet integrated): every no-answer entry is `schooled: true` with `group: null`, entries are ordered schooled answered groups, unschooled answered entries, then no-answer entries, and `groupRuns` in `reveal-view.tsx` already puts neighbouring no-answer entries in one run. Build on that.

- `src/lib/game/types.ts`: add to the reveal contract (`RevealEntry` or `RoundReveal`, implementer's choice, one value per answered schooled group, not repeated per player if placed on `RoundReveal`) the group's heading text. Keep the existing fields and `group`'s meaning unchanged.
- `src/lib/game/match.ts`, `computeReveal`: compute the heading on the server for every answered group of 2+ members. It is the matched accepted answer's text when the group's key came from the prompt's accepted-answer list (the `a:<index>` case of `answerKey`; `AnswerIndex` gives the list index), otherwise the display text (`displayText`) of the group's first member in join order. It is never the raw key (`a:0`, `n:macandchees`). Only the text of the matched accepted answer of a schooled group reaches the payload; no other accepted answer text and no key is sent. This is the one place that decides the heading; the client does not re-normalize or compare answers.
- `src/components/room/reveal-view.tsx`: render each run of a schooled group (answered group or the no-answer run) as one section: the heading visibly emphasized (highlighted) at the top, then only the players' names, with no per-row answer text and the schooled marker once for the section, not once per name. The no-answer run's heading is the text "No answer". An unschooled answered entry (alone in its group) renders as it does today (name and answer). Sections stay in the server's order. `groupRuns` keeps grouping by the server `group`; read the heading from the server data.
- Tests that pin the old output get the new expected value; any other test keeps its assertions. Found by search, as examples: `src/lib/game/match.test.ts` (the "returns the round index and only RevealEntry fields, leaking no key or accepted answer" test pins the whole reveal with `toEqual` and its leak list names accepted answers; the listed-answer table rows), `src/components/room/reveal-view.test.tsx` (the `entries` fixture and the per-row answer and "schooled" expectations), `src/components/room/room-screen.test.tsx` (the reveal fixture around the Ann/Bob "Ohio" entries). Every fixture that hand-builds a `RevealEntry` or `RoundReveal` (also `src/lib/store/room-store.contract.ts`, `src/lib/store/*.test.ts`, `src/lib/game/rules.test.ts`, `src/lib/game/service.test.ts`) must satisfy the new type; add the field there without changing what those tests assert.
- Docs and comments made untrue: `README.md` and `AGENTS.md` do not describe the reveal layout (searched); none to edit in the code repo. The M1 design doc in the state dir (`RevealEntry` contract, `computeReveal` Behavior, the RevealView row "entries of one group visually grouped", and its statement that accepted answers reach only the host) is outside the implementer's checkout; the manager updates it.
- Reveals already stored for open rooms lack the new field; the view must not crash on a stored reveal without it (fall back to the first player's answer text for the heading). No migration (rooms live 1 day).

**Out of scope:** random phrases per group (separate BACKLOG item), changing matching, normalization, grouping, `schooled`, or entry order, a client-side heading computation, drink scoring, migrating stored reveals.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] For a schooled group whose key matched an accepted answer, the computed heading is that accepted answer's text, even when the players typed different spellings (for example a normalized-equal variant); a test fails if the heading is the first player's text or the raw key.
- [ ] For a schooled group whose answer is not on the list, the heading is the first member's display text (trimmed, whitespace collapsed) in join order; a test with differently-cased members fails if a later member's text or the normalized key is used.
- [ ] The payload contains no group key (`a:`/`n:` forms or the normalized text) and no accepted-answer text other than the matched schooled group's heading; a test with an unmatched accepted answer in the list fails if it appears in the serialized reveal.
- [ ] `RevealView` renders one section per schooled group: a test with two schooled groups and one unschooled player counts the sections, fails if a group is split per row, and checks that the heading text appears once per section, each member name appears under it, and a member's answer text is not repeated per name.
- [ ] The schooled marker text appears once per schooled section, and not at all for the unschooled player's row, whose name and answer still show.
- [ ] The no-answer run renders as one section headed "No answer", also for a lone no-answer player (per SCH-021).
- [ ] The heading is visibly emphasized relative to the names: the test asserts it renders in a heading or strong element, not only that the text is present.
- [ ] A stored reveal lacking the new field renders without throwing and shows the first player's answer text as the heading.
- [ ] Matching, group numbers, `schooled` values and entry order are unchanged: pre-existing `computeReveal` rows keep their expected values, and every test not listed above keeps its assertions.
- [ ] No INVARIANTS.md regressions

## Open questions

none
