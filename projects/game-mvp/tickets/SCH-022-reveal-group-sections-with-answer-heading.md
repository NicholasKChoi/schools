# SCH-022: Show each schooled group on the reveal as one section headed by its shared answer

- **Type**: Chore
- **Component**: web-app
- **Milestone**: none
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 90 (readable-form function in `normalize.ts`; heading rule in `computeReveal` in `match.ts`; optional `heading` field and its comment on `RevealEntry` in `types.ts`; section markup in `reveal-view.tsx`). Stays one ticket: the readable form is about 25 lines on one shared module and has no other consumer.
- **Depends on**: SCH-021
- **On merge**: none
- **Source**: BACKLOG.md standalone chore "Reveal: show each schooled group as one section..." (owner via session, 2026-11-24); owner answers to board items Q23 (heading source) and Q24 (readable form)

## Context

The reveal repeats the shared answer on every row of a schooled group. The owner wants one section per schooled group, headed by the group's shared answer and listing only the schooled players' names; the heading is a readable form derived by normalization from the group's answers (never the host's accepted-answer text and never a player's raw text), so accepted answers still reach only the host and the reveal still does not show whether an answer was on the list. `normalizeAnswer` (strict, drops spaces, singularizes: "Mac and cheese" gives `macandchees`) is the matching key and is too unreadable to show, so the owner chose a second, readable form of the same normalization that keeps spaces and leaves plurals and trailing letters alone. No game rule changes (matching, grouping, `schooled`, entry order): the server computes the heading and the client only displays it. The shared matching code is touched only by adding a function beside `normalizeAnswer`; its output stays identical, which is why Risk stays `standard`.

## Scope

End state of SCH-021 (not yet integrated): every no-answer entry is `schooled: true` with `group: null`, entries are ordered schooled answered groups, unschooled answered entries, then no-answer entries, and `groupRuns` in `reveal-view.tsx` already puts neighbouring no-answer entries in one run. Build on that.

- `src/lib/game/types.ts`, `RevealEntry`: add one optional field `heading?: string`. It is set on an entry iff the entry has an answer and is `schooled` (an answered group of 2+ members), and every entry of one group carries the same value. It is omitted (the property is absent, not `null` or `undefined`-valued in the serialized payload) on unschooled entries and on no-answer entries. Optional because reveals stored for open rooms before this change lack it. Its doc comment states the rule above and that the server sets it and clients only display it. The existing fields and `group`'s meaning are unchanged; `RoundReveal` is unchanged.
- `src/lib/game/normalize.ts`: add and export `readableAnswer(text: string): string` beside `normalizeAnswer`; it returns a readable tidy form of an answer: the same folding as `normalizeAnswer` for accents and compatibility characters, case, "&" as "and", apostrophes and other punctuation, with words kept separate by single spaces and no leading or trailing space; plurals, leading articles and trailing letters are left as typed (so "The Tacos" stays "the tacos", unlike the key). It returns the empty string exactly when `normalizeAnswer` does. Share the folding steps with `normalizeAnswer` rather than copying them, but `normalizeAnswer`'s output for every input is unchanged, and it stays the only function matching uses. The module stays `server-only`.
- `src/lib/game/match.ts`, `computeReveal`: set `heading` on every entry of each answered group of 2+ members to the readable form of the group's first member's answer in join order (the group's members share a strict key, but their readable forms can differ, for example "Taco" and "tacos"; the first member's form is the one rule that gives one value per group). When that readable form is empty (an answer such as `"?!"`, which `submitAnswer` rejects in play but `computeReveal` accepts), the heading is instead that first member's display text (`displayText`). The heading is never the key form (`a:<index>` or `n:<normalized>`), never an accepted answer's text from `prompt.answers`, and never taken from the strict normalized value. `answerKey`, `buildAnswerIndex` and their behavior are unchanged. This is the one place that decides the heading; the client does not normalize or compare answers.
- `src/components/room/reveal-view.tsx`: render each run of a schooled group (an answered group of 2+, or the no-answer run) as one section: a heading element at a lower level than the prompt's `h2`, visibly emphasized at the top, then only the players' names, with no per-name answer text, and the schooled marker once for the section, not once per name. An answered section's heading text is the run's `heading`; when the run's first entry has no `heading` (a stored reveal from before this change), it is the run's first entry's `answer`. The no-answer run's heading is client text saying the players gave no answer. An unschooled answered entry (alone in its group) renders as it does today: name and answer, no marker, no section heading. Sections stay in the server's order and `groupRuns` keeps grouping by the server data.
- Existing tests: a test of the changed output gets the new expected value; every other test keeps its assertions. Found by search, as examples:
  - `src/lib/game/normalize.test.ts`: existing tests keep every assertion (they pin `normalizeAnswer`); readable-form tests are new, in the same file.
  - `src/lib/game/match.test.ts`: the "returns the round index and only RevealEntry fields, leaking no key or accepted answer" test pins the whole reveal with `toEqual`, so its schooled entries gain `heading`; its leak list keeps every item (the unschooled listed answer's normalized text stays absent because unschooled entries carry no heading). The `rows` helper's tuple (id, answer, group, schooled) does not include `heading` and keeps its shape, so the `computeReveal` table rows and the ordering test keep their expected values; heading checks are new, separate tests.
  - `src/components/room/reveal-view.test.tsx`: the row expectations that read `li li` children as name, answer and marker, the fixture's explanatory comment, and the no-answer tests' per-row text assertions are rewritten for sections; what they establish (server order, which names share a group, Taco/tacos together and Pizza/PIZZA apart, neighbouring no-answer entries together) still holds.
  - `src/components/room/room-screen.test.tsx`: the `getAllByText("Schooled!")` length assertions in the "maps revealed to the reveal view..." and "maps ended to Game over..." tests count once per schooled section now (the Ann/Bob "Ohio" fixture is one group).
  - Hand-built reveal fixtures in store, rules and service tests (`src/lib/store/room-store.contract.ts`, `src/lib/store/*.test.ts`, `src/lib/game/rules.test.ts`, `src/lib/game/service.test.ts` `revealPhaseRoom`) are stored data and need no `heading` because the field is optional; leave them. `service.test.ts` compares stored reveals against `computeReveal` output (`expectedReveal`) or with `toMatchObject`, and `src/app/api/rooms/api.test.ts` reads only `answer` and searches the payload for accepted answers that no heading contains in its scenarios; none needs a change.
- Docs and comments made untrue: `README.md` and `AGENTS.md` do not describe the reveal layout and the repo has no `docs/` (searched); in the code repo only the `RevealEntry` comments in `types.ts` change. Outside the implementer's checkout, the manager updates the M1 design doc in the state dir: the `RevealEntry` type block (no `heading`), the Contracts table row for `normalize.ts` (lists only `normalizeAnswer` and its consumers; add `readableAnswer` and `match.ts` as a consumer), the normalization description (no readable form), the `computeReveal` bullet under Matching (no heading rule), and the RevealView row of the screens table ("name, answer or 'no answer', a schooled marker on schooled entries; entries of one group visually grouped"). INVARIANTS.md "Prompts stay hidden until played" and the M1 Decision "The reveal never shows accepted answers or whether an answer was on the list" stay true and are not edited.
- Reveals already stored for open rooms lack `heading`; the view falls back as stated above. No migration (rooms live 1 day).

**Out of scope:** random phrases per group (SCH-023), showing the host's accepted-answer text anywhere on the reveal, changing matching, `normalizeAnswer`'s output, grouping, `schooled`, or entry order, a heading rule for groups whose members have different strict keys (M2 host review merges), singularizing or article-stripping in the readable form, a client-side heading computation, drink scoring, migrating stored reveals.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] (respec 2) The readable-form function keeps spaces between words and tidies case, accents, punctuation, "&" as "and" and whitespace: a table test covers "Mac and cheese", "mac & cheese!!" and extra whitespace (the last two give the same value as the first), and fails if words are joined without spaces.
- [ ] (respec 2) The readable form leaves plurals, a leading article and trailing letters as typed: a test with a plural, an `-ies` word and a leading "The" fails if the result is singularized or the article is stripped as `normalizeAnswer` does.
- [ ] (respec 2) The readable form is empty exactly when `normalizeAnswer` is empty (for example "?!"), and `normalizeAnswer` returns the same value as before for every input: the existing `normalize.test.ts` assertions pass unedited.
- [ ] (respec 2) For a schooled group whose answer is on the prompt's list, and whose members typed text that differs from the listed text and from each other (for example in case, punctuation, or "&" versus "and"), every member's `heading` equals the readable form of the first member's answer; a test fails if the heading is the listed text, a later member's text, the strict normalized value, or a key form (`a:`/`n:` prefix).
- [ ] (respec 2) For a schooled group whose answer is not on the list, with members that differ in case or spacing, every member's `heading` is the same readable form; a test fails if it is a member's raw display text, the strict normalized value, or carries the `n:` prefix. A test with members whose readable forms differ (for example "Taco" and "tacos") checks all members carry the first member's form.
- [ ] (respec 2) A group whose answers normalize to the empty string gets its first member's display text (join order) as `heading`; a test fails if the heading is empty or is a later member's text.
- [ ] (respec 3) Unschooled answered entries and no-answer entries carry no `heading` property, and members of one group never carry different headings; a test with two schooled groups, one unschooled answer and one no-answer player checks each kind, and fails if the unschooled or the no-answer entry has a `heading` property (the check is on the property, not a search of the serialized reveal, which holds the unschooled entry's own `answer`).
- [ ] (respec 2) The serialized reveal contains no `a:` key and no accepted answer's text from the prompt's list: a test whose list holds the matched entry and other entries, with players' typed text never equal to any listed text in raw or readable form, fails if any listed text appears in it.
- [ ] `RevealView` renders one section per schooled group: a test with two schooled groups and one unschooled player counts the sections, fails if a group is split per row, and checks that the section's heading text appears once in it, each member name appears under it, and no member's answer text is repeated per name.
- [ ] (respec 1) The heading renders as a heading element (heading role) at a lower level than the prompt heading, so a test can tell it from the names and from the schooled marker; the test fails if the heading text is only plain or `strong` text.
- [ ] The schooled marker text appears once per schooled section, and not at all for the unschooled player's row, whose name and answer still show.
- [ ] The no-answer run renders as one section whose heading says no answer, also for a lone no-answer player, with the schooled marker once.
- [ ] (respec 1) A stored reveal whose schooled entries lack `heading` renders without throwing and shows the run's first entry's answer as the section heading.
- [ ] (respec 1) Matching, group numbers, `schooled` values and entry order are unchanged: the `computeReveal` table rows and ordering test keep their expected values through the unchanged `rows` helper, and every test not named in Scope keeps its assertions.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-24
- Underspecified: the heading source conflicted with the "accepted answers reach only the host" invariant, and the contract field had no name, placement, or optionality; existing-test and stale-doc lists were incomplete.
- Changed: the heading is the group's normalized answer value (owner answer), carried as optional `RevealEntry.heading` on schooled answered entries only, with an empty-normalization fallback; the accepted-answer branch and its leak carve-out are gone; named the `Schooled!` count assertions, the `rows` helper rule, and the M1 design statements to update.
- Branch work: none exists for this ticket.

## Re-spec 2 - 2026-11-25
- Underspecified: the heading used the strict `normalizeAnswer` value, which reads like "macandchees"; owner answers: derive it from normalization (not the host's list or the first player's raw text) and use a readable form that keeps spaces.
- Changed: added a readable-form function in `normalize.ts` and its criteria; the heading is that form of the first member's answer; strict matching output unchanged; Risk stays `standard`.
- Branch work: none exists for this ticket.

## Re-spec 3 - 2026-11-25
- Underspecified: the unschooled-entry criterion could not hold (an entry's own `answer` is in the reveal), and the readable function had no fixed name or signature; the M1 Contracts row for `normalize.ts` was not in the design-doc update list.
- Changed: criterion restated as no `heading` property on unschooled entries and no heading equal to its own readable or strict form; `readableAnswer(text: string): string` fixed in Scope; Contracts row added to the update list; the no-answer heading stays client text saying the players gave no answer.
- Branch work: none exists for this ticket.
