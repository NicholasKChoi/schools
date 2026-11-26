# SCH-023: Give each schooled group on the reveal a fun phrase picked from a fixed list

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M2
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 60 (new server-only phrase module with the list and a seeded pick; called from `computeReveal` in `match.ts`, with the room id passed from `storeReveal` in `service.ts`; optional field on `RevealEntry` in `types.ts`; one line in the section markup of `reveal-view.tsx`; the list itself is data)
- **Depends on**: SCH-022
- **On merge**: none
- **Source**: BACKLOG.md item "Reveal: give each schooled group a fun phrase..." (owner via session, 2026-11-24); design/M2.md `phrases.ts` contract, criterion M2.1

## Context

The owner wants each schooled group on the reveal to carry a light-hearted phrase (for example "Be a shark, not a minnow") chosen at random from a hand-written list, with no AI. Every phone must show the same phrase for a group and it must not change between polls, so the server picks it once, deterministically, and the client only displays it.

## Scope

The base already has the reveal sections (SCH-022 is integrated), per the owner's answers Q23 and Q24 (2026-11-25): `computeReveal` in `src/lib/game/match.ts` computes, for every answered schooled group, a heading from the normalizer's readable form (spaces kept, plurals untouched, case, punctuation and whitespace tidied), which is shared by the group's members; matching still uses the strict normalized key. The heading is never the host's accepted-answer list text, and no accepted-answer text from the host's list reaches players. The heading travels as the optional `RevealEntry.heading` in `src/lib/game/types.ts`. `RevealView` in `src/components/room/reveal-view.tsx` renders each schooled run (an answered group of 2+, or the run of no-answer entries, which SCH-021 makes schooled and `groupRuns` puts in one run) as one section: the heading emphasized at the top (the no-answer run's heading is client text saying the players gave no answer), then only the names, with the schooled marker once. The phrase does not read the heading; it has its own field, below. This ticket adds a phrase the owner sees on the reveal, so it is a Feature and goes through acceptance-test.

- New module under `src/lib/game/` (next to `match.ts`): the hand-written list of phrases (plain strings, more than one) and a pure function that picks one deterministically from a seed built from (room id, round index, group), where the group is the group number for an answered group and a fixed no-answer marker for the no-answer run. The module's exports are fixed by `design/M2.md`: `phraseSeed(roomId, roundIndex, group | "none" | "rejected")` (group is a group number, `"none"` the no-answer run, `"rejected"` the host-rejected run that a later ticket adds), `pickPhrase(seed, list)` (the list is an argument, so one pick serves every list), `SCHOOLED_PHRASES` (used for answered schooled groups and the no-answer run), and `REJECTED_PHRASES` (used by a later ticket for rejected entries; this ticket defines it, so the module has one defining ticket and one list test, and no code here reads it). A test reads the seed string directly. The seed is unambiguous: distinct triples never produce the same seed string (bare concatenation is not enough; the `"none"` and `"rejected"` markers never equal each other or any group number's form). Each list avoids any string containing `K2`, `Lhotse`, or `a:0` (the existing leak test in `match.test.ts` searches the reveal for them). The pick hashes the seed and takes it modulo the list length; no `Math.random`, no clock. It is the one place that decides the phrase. The module's first statement is `import "server-only"` (like `match.ts` and `normalize.ts`), and it is not added to the shared-file list in `eslint.config.mjs`.
- `src/lib/game/server-only-boundary.test.ts`: add the new module to `MATCHING_MODULES`, so the marker check and the no-client-importer check cover it. Keep the list's name and the `describe` titles true for every member (rename to a server-only wording if "matching" no longer fits).
- `src/lib/game/types.ts`, `RevealEntry`: add an optional `phrase` string. Every entry of a schooled run carries the same value (each member of an answered schooled group, and each no-answer entry); an unschooled answered entry has no `phrase`. Optional in the type because reveals already stored for open rooms lack it. State in a comment that it is picked on the server once per group and that clients only display it.
- `src/lib/game/match.ts`, `computeReveal`: set `phrase` on every entry of every schooled group as above. `RevealInput` gains the room id; `storeReveal` in `src/lib/game/service.ts` is the production caller and passes its `roomId`. The phrase is a presentation extra: it is a fixed string from the list, never built from the heading, an answer, or a player name; matching, group numbers, `schooled`, headings, and entry order are unchanged.
- `src/components/room/reveal-view.tsx`: show the run's phrase (read from the run's entries, which all carry the same value) once inside its section, visibly secondary to the heading (for example under it). The client never picks, hashes, or randomizes a phrase and never imports the phrase module; it renders the server's string as given. A section whose entries lack `phrase` (stored reveal) renders as it does at the base, without throwing and without a placeholder. An unschooled entry's row shows no phrase.
- Existing tests: a test that pins the changed output gets the new expected value; any other test keeps its assertions. Found by search, as examples: `src/lib/game/match.test.ts` (every `computeReveal` call needs the room id; the "returns the round index and only RevealEntry fields" test pins whole entries with `toEqual`; the `rows` helper does not start asserting the phrase), `src/lib/game/service.test.ts` (`expectedReveal` calls `computeReveal` and needs the room id), `src/lib/game/server-only-boundary.test.ts` (the `MATCHING_MODULES` set, above), `src/components/room/reveal-view.test.tsx` and `src/components/room/room-screen.test.tsx` (reveal fixtures and section expectations). Fixtures that hand-build a reveal for store or rules tests (`src/lib/store/room-store.contract.ts`, `src/lib/store/*.test.ts`, `src/lib/game/rules.test.ts`) are stored data and need no phrase because the field is optional; leave them.
- Docs and comments made untrue: `README.md`, `AGENTS.md`, and the code repo have no `docs/` description of the reveal layout (searched); none to edit in the code repo beyond the boundary test's list name above. The M1 design doc in the state dir (`RoundReveal`/`RevealEntry` contract, `computeReveal` Behavior, RevealView row) is outside the implementer's checkout; the manager updates it.
- Reveals already stored for open rooms keep no phrase; rooms live 1 day, no migration.

**Out of scope:** AI generated phrases, per-player phrases, a phrase for an unschooled entry, host-editable or per-room lists, the heading's text or placement (SCH-022), matching, grouping, `schooled`, or entry order, a client-side pick, drink scoring, migrating stored reveals.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `computeReveal` is deterministic: two calls with identical input return identical phrases, and the pick uses no randomness or clock; a test fails if the pick calls `Math.random` or `Date.now` (for example a spy that throws, or equal output across repeated calls). (respec 4) The pick is `pickPhrase(seed, list)`: a test passes two different lists with one seed and gets a member of the list passed each time.
- [ ] (respec 3) (respec 4) The seed is unambiguous: a test calls the exported `phraseSeed` over (room id, round index, group) triples that would collide under bare concatenation, and over the `"none"` and `"rejected"` markers against each other and against group numbers, asserts the seed strings are pairwise distinct (comparing picked phrases cannot show this, since modulo can map distinct seeds to one phrase), and fails if the seed is built by plain concatenation or a marker equals another marker's or a group number's form.
- [ ] The pick depends on each of room id, round index, and group: a test over a sample of each (the other two fixed), large enough that a correct pick yields more than one phrase, gets more than one distinct phrase for each, and fails if any of the three is left out of the seed.
- [ ] (respec 1) Every entry of a schooled group carries a phrase that is a member of the list, and every member of one group, including every entry of the no-answer run, carries the same value; an unschooled answered entry carries none. A test with two schooled groups, one unschooled player, and two no-answer players checks each case and fails if members of one group get different phrases.
- [ ] (respec 4) `SCHOOLED_PHRASES` and `REJECTED_PHRASES` each have more than one entry, and every entry of each is non-blank, unique within its list, and contains none of `K2`, `Lhotse`, `a:0`; a test loops over both lists and fails on a blank, duplicate, or leak-string entry.
- [ ] (respec 1) The phrase module is server-only: the boundary test checks it starts with `import "server-only"` and fails when that line is dropped, and its no-client-importer check fails when a `"use client"` file imports the module.
- [ ] `storeReveal` passes the real room id: a service-level test closes a round in two rooms that differ only by room id, first asserting that `computeReveal` gives different phrases for the two ids, and checks each stored reveal's phrases match what `computeReveal` returns for that room's id; it fails if a fixed or missing room id is passed.
- [ ] Every viewer of a revealed round gets the same phrase for a group on every poll: a service-level test reads the room view as the host and as a player more than once and gets equal phrases each time, and fails if the view recomputes the reveal per request instead of returning the stored one.
- [ ] (respec 1) `RevealView` shows the server's phrase string once inside the section of its group, and not in the unschooled player's row: a test with two schooled groups (one the no-answer run) and one unschooled player, using phrases that are not on the list, checks each phrase's text appears once, in its own section, and fails if a phrase is shown in the wrong section, repeated per name, or replaced by a client-side pick.
- [ ] A stored reveal without a phrase renders without throwing and shows no phrase text and no placeholder.
- [ ] Matching, group numbers, `schooled` values, headings, and entry order are unchanged: pre-existing `computeReveal` rows keep their expected values, and every test not named in Scope's rule keeps its assertions.
- [ ] (respec 3) A phrase is always a member of the list, never text derived from the group's answers: a test with a schooled group whose raw answers and readable forms are not substrings of any list entry fails if any phrase contains one of those answers.
- [ ] (respec 1) The serialized reveal holds no group key (the `a:<index>` or `n:<normalized>` form) and no accepted-answer text from the host's list, matched or unmatched: a test with a prompt whose accepted answers differ in text from every player's answer, one of them matched by a schooled group, fails if any accepted answer's text or a key appears in the JSON of the reveal with phrases added.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-24

- Underspecified: where the phrase sits in the contract (the no-answer run had no heading field to sit beside), the seed's form, the new module's server-only status, and an untestable "phrase list holds no accepted answer" clause; the heading contract also changed with the owner's answer (normalized value, no host text to players).
- Changed: phrase is an optional `RevealEntry.phrase`, the same on every member of a schooled run, independent of SCH-022's heading placement; seed must be unambiguous; phrase module is `server-only` and covered by the boundary test; leak criterion is now a serialized-payload test; SCH-022 end state restated per the owner's answer.
- No branch exists for this ticket; no work to keep.

## Re-spec 2 - 2026-11-25

- Underspecified: the SCH-022 end state still described the heading as the strict normalized value; the owner (Q23, Q24 option C) settled that it is the normalizer's readable form and never the host list text, and nothing said whether the phrase may use the heading.
- Changed: SCH-022 end-state paragraph restated; phrase must be a fixed list member, never built from the heading (new criterion); no open questions remained to delete.
- No branch exists for this ticket; no work to keep.

## Re-spec 3 - 2026-11-25

- Underspecified: the seed builder was private so the seed criterion could not see seeds; the derived-text criterion depended on SCH-022's heading field.
- Changed: the module exports the seed builder and the criterion asserts its strings; the derived-text criterion is over the group's answers; no-answer heading wording left to SCH-022; list must avoid `K2`, `Lhotse`, `a:0`.
- No branch exists for this ticket; no work to keep.

## Re-spec 4 - 2026-11-26

- Underspecified: the exported names were not fixed and the seed had no marker for the host-rejected run that design/M2.md adds; the list test covered one list; Milestone still `none`.
- Changed: Milestone M2 (criterion M2.1); exports fixed as `phraseSeed`, `pickPhrase`, `SCHOOLED_PHRASES`, `REJECTED_PHRASES`; `"rejected"` marker in the seed-unambiguity criterion; `REJECTED_PHRASES` in the list test with the leak-string rule.
- No branch exists for this ticket; no work to keep.

## Re-spec 5 - 2026-11-26

- Underspecified: the ticket was typed Chore, yet it adds a phrase the owner sees on the reveal and requires a pre-existing `toEqual` in `match.test.ts` to change, so acceptance-test would have been skipped; Scope still called SCH-022 not integrated.
- Changed: Type is Feature, with Scope and criteria otherwise unchanged; the Scope opening now describes SCH-022's sections and `RevealEntry.heading` as the base.
- Branch `sch-023-fun-phrase-per-schooled-group` at 6c84668 stands in full; review 11 found the code correct against every criterion.

## Rework 1 - 2026-11-26 (review)

Findings (review 11, `reports/SCH-023-review-11.md`; the code is correct, these are mutation-record gaps; branch tip passed review: 6c84668):

- `src/lib/game/match.test.ts:294` "is identical across calls": no recorded break fails it.
- `src/lib/game/match.test.ts:298` "differs between rooms and between rounds": no recorded break fails it.
- `src/lib/game/phrases.test.ts:79` "rejects an empty list": no recorded break.
- `src/lib/game/phrases.test.ts:10-22` list tests (run once per list): record does not name the list per break; no break for the `SCHOOLED_PHRASES` K2 row or a single-entry `SCHOOLED_PHRASES`.

Required fixes:

- [x] Record a break that fails "is identical across calls" (e.g. `Math.random` pick at `phrases.ts:55`), or delete the test.
- [x] Record two breaks at `match.ts:95` that fail "differs between rooms and between rounds": a fixed room id, and a fixed round index.
- [x] Remove the throw at `phrases.ts:54` and record that "rejects an empty list" fails.
- [x] For the `phrases.test.ts` list tests, record one break per row naming the list, including the `SCHOOLED_PHRASES` K2 row and a single-entry `SCHOOLED_PHRASES`.
