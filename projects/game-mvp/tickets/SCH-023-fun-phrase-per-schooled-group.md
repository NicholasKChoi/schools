# SCH-023: Give each schooled group on the reveal a fun phrase picked from a fixed list

- **Type**: Chore
- **Component**: web-app
- **Milestone**: none
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 60 (phrase list module and a seeded pick, called from `computeReveal` in `match.ts` and passed a room id from `storeReveal` in `service.ts`; contract field in `types.ts`; one line in the section markup of `reveal-view.tsx`; the list itself is data)
- **Depends on**: SCH-022
- **On merge**: none
- **Source**: BACKLOG.md standalone chore "Reveal: give each schooled group a fun phrase..." (owner via session, 2026-11-24)

## Context

The owner wants each schooled group on the reveal to carry a light-hearted phrase (for example "Be a shark, not a minnow") chosen at random from a hand-written list, with no AI. Every phone must show the same phrase for a group and it must not change between polls, so the server picks it once, deterministically, and the client only displays it.

## Scope

End state of SCH-022 (not yet integrated): `computeReveal` in `src/lib/game/match.ts` computes a per-group heading on the server and puts it in the reveal contract in `src/lib/game/types.ts`; `RevealView` in `src/components/room/reveal-view.tsx` renders each schooled run (answered group of 2+, or the no-answer run) as one section with the heading emphasized at the top, then only the names, with the schooled marker once. The no-answer run is a schooled group (SCH-021). Build on that.

- New module under `src/lib/game/` (next to `match.ts`): the hand-written list of phrases (plain strings, several, none containing an answer or a player name) and a pure function that picks one from a seed string deterministically (a string hash taken modulo the list length; no `Math.random`, no clock). It is the one place that decides the phrase.
- `src/lib/game/match.ts`, `computeReveal`: for every schooled group (each answered group of 2+ members, and the no-answer run) compute a phrase and put it in the reveal contract next to SCH-022's heading, one value per group (same placement rule as the heading). The seed combines the room id, the round index, and the group (the group number for an answered group; a fixed marker for the no-answer run). `RevealInput` gains the room id; `storeReveal` in `src/lib/game/service.ts` is the production caller and passes it. An unschooled answered entry gets no phrase. The phrase is a presentation extra: matching, group numbers, `schooled`, and entry order are unchanged.
- `src/lib/game/types.ts`: add the phrase to the reveal contract, optional in the type because reveals already stored for open rooms lack it. State in a comment that it is picked on the server once per group and that clients only display it.
- `src/components/room/reveal-view.tsx`: show the section's phrase in its section, visibly secondary to the heading (for example under it), once per section. The client never picks, hashes, or randomizes a phrase; a section whose phrase is absent (stored reveal) renders as it does after SCH-022, without throwing and without a placeholder.
- Tests that pin the old output get the new expected value; any other test keeps its assertions. Found by search, as examples: `src/lib/game/match.test.ts` (every `computeReveal` call needs the room id now; the test that pins the whole reveal with `toEqual` and its leak list; the `rows` helper must not start asserting the phrase), `src/lib/game/service.test.ts` (reveals computed in the close-on-deadline tests), `src/components/room/reveal-view.test.tsx` and `src/components/room/room-screen.test.tsx` (reveal fixtures and section expectations). Fixtures that hand-build a reveal for store or rules tests (`src/lib/store/room-store.contract.ts`, `src/lib/store/*.test.ts`, `src/lib/game/rules.test.ts`) are stored data and need no phrase because the field is optional; leave them.
- Docs and comments made untrue: `README.md` and `AGENTS.md` do not describe the reveal layout (searched); none to edit in the code repo. The M1 design doc in the state dir (`RoundReveal`/`RevealEntry` contract, `computeReveal` Behavior, RevealView row) is outside the implementer's checkout; the manager updates it.
- Reveals already stored for open rooms keep no phrase; rooms live 1 day, no migration.

**Out of scope:** AI generated phrases, per-player phrases, a phrase for an unschooled entry, host-editable or per-room lists, changing the heading rule, matching, grouping, `schooled`, or entry order, a client-side pick, drink scoring, migrating stored reveals.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `computeReveal` is deterministic: two calls with identical input return identical phrases, and the pick uses no randomness or clock; a test fails if the pick calls `Math.random` or `Date.now` (for example a spy that throws, or equal output across repeated calls).
- [ ] The seed includes the room id, round index, and group: a test over a sample of room ids (and, separately, of round indexes and of group numbers) with the other inputs fixed gets more than one distinct phrase for each, and fails if any of the three is left out of the seed.
- [ ] Every schooled group, including the no-answer run, carries a phrase that is a member of the list, one value per group and not per player; an unschooled answered entry carries none. A test with two schooled groups, one unschooled player, and one no-answer player checks each case.
- [ ] The phrase list has more than one entry and every entry is non-blank and unique; a test loops over the list and fails on a blank or duplicate entry.
- [ ] `storeReveal` passes the real room id: a service-level test closes a round in two rooms that differ only by room id, and the stored reveal's phrase matches what `computeReveal` returns for that room id; a test fails if a fixed or missing room id is passed.
- [ ] Every viewer of a revealed round gets the same phrase for a group on every poll: a service-level test reads the room view as the host and as a player more than once and gets equal phrases each time, and fails if the phrase is recomputed with different input per request.
- [ ] `RevealView` shows the phrase once inside the section of its group, and not in the unschooled player's row; a test with two schooled groups and one unschooled player checks each phrase's text appears once, in its own section, and fails if a phrase is shown in the wrong section or repeated per name.
- [ ] A stored reveal without a phrase renders without throwing and shows no phrase text and no placeholder.
- [ ] Matching, group numbers, `schooled` values, headings, and entry order are unchanged: pre-existing `computeReveal` rows keep their expected values, and every test not listed above keeps its assertions.
- [ ] The payload still contains no group key and no accepted-answer text other than the matched schooled group's heading; the phrase list holds no accepted answer text.
- [ ] No INVARIANTS.md regressions

## Open questions

none
