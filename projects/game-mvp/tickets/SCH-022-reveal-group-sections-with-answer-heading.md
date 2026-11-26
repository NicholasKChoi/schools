# SCH-022: Show each schooled group on the reveal as one section headed by its shared answer

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M2
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 90 (readable-form function in `normalize.ts`; heading rule in `computeReveal` in `match.ts`; optional `heading` field and its comment on `RevealEntry` in `types.ts`; section markup in `reveal-view.tsx`). Stays one ticket: the readable form is about 25 lines on one shared module and has no other consumer.
- **Depends on**: SCH-021
- **On merge**: none
- **Source**: BACKLOG.md item "Reveal: show each schooled group as one section..." (owner via session, 2026-11-24), a visible change to the reveal of M1.5 ("every phone reveals all answers at once and marks schooled players"), carried by design/M2.md criterion M2.1 (readable reveal); owner answers to board items Q23 (heading source) and Q24 (readable form)

## Context

The reveal repeats the shared answer on every row of a schooled group. The owner wants one section per schooled group, headed by the group's shared answer and listing only the schooled players' names; the heading is a readable form derived by normalization from the group's answers (never the host's accepted-answer text and never a player's raw text), so accepted answers still reach only the host and the reveal still does not show whether an answer was on the list. `normalizeAnswer` (strict, drops spaces, singularizes: "Mac and cheese" gives `macandchees`) is the matching key and is too unreadable to show, so the owner chose a second, readable form of the same normalization that keeps spaces and leaves plurals and trailing letters alone. This is a visible change to the reveal layout (a Feature, so acceptance-test runs on it), but no game rule changes (matching, grouping, `schooled`, entry order): the server computes the heading and the client only displays it. The shared matching code is touched only by adding a function beside `normalizeAnswer`; its output stays identical, which is why Risk stays `standard`.

## Scope

At `origin/main` (SCH-021 integrated): every no-answer entry is `schooled: true` with `group: null`, entries are ordered schooled answered groups, unschooled answered entries, then no-answer entries, and `groupRuns` in `reveal-view.tsx` already puts neighbouring no-answer entries in one run. Build on that.

- `src/lib/game/types.ts`, `RevealEntry`: add one optional field `heading?: string`. It is set on an entry iff the entry has an answer and is `schooled` (an answered group of 2+ members), and every entry of one group carries the same value. It is omitted (the property is absent, not `null` or `undefined`-valued in the serialized payload) on unschooled entries and on no-answer entries. Optional because reveals stored for open rooms before this change lack it. Its doc comment states what the code does and no more: the server sets it and clients only display it; it is present iff the entry has an answer and is schooled; its value is the readable form of the group's first member's answer, or that member's answer text when the readable form is empty (the fallback in `computeReveal` below); it is the same on every entry of the group; it is absent on unschooled entries, no-answer entries, and reveals stored before it existed. The existing fields and `group`'s meaning are unchanged; `RoundReveal` is unchanged.
- `src/lib/game/normalize.ts`: add and export `readableAnswer(text: string): string` beside `normalizeAnswer`; it returns a readable tidy form of an answer: the same folding as `normalizeAnswer` for accents and compatibility characters, case, "&" as "and", apostrophes and other punctuation, with words kept separate by single spaces and no leading or trailing space; plurals, leading articles and trailing letters are left as typed (so "The Tacos" stays "the tacos", unlike the key). It returns the empty string exactly when `normalizeAnswer` does. Share the folding steps with `normalizeAnswer` rather than copying them, but `normalizeAnswer`'s output for every input is unchanged, and it stays the only function matching uses. The module stays `server-only`.
- `src/lib/game/match.ts`, `computeReveal`: set `heading` on every entry of each answered group of 2+ members to the readable form of the group's first member's answer in join order (the group's members share a strict key, but their readable forms can differ, for example "Taco" and "tacos"; the first member's form is the one rule that gives one value per group). When that readable form is empty (an answer such as `"?!"`, which `submitAnswer` rejects in play but `computeReveal` accepts), the heading is instead that first member's display text (`displayText`). The heading is never the key form (`a:<index>` or `n:<normalized>`), never an accepted answer's text from `prompt.answers`, and never taken from the strict normalized value. `answerKey`, `buildAnswerIndex` and their behavior are unchanged. This is the one place that decides the heading; the client does not normalize or compare answers.
- `src/components/room/reveal-view.tsx`: render each run of a schooled group (an answered group of 2+, or the no-answer run) as one section: a heading element at a lower level than the prompt's `h2`, visibly emphasized at the top, then only the players' names, with no per-name answer text, and the schooled marker once for the section, not once per name. An answered section's heading text is the run's `heading`; when the run's first entry has no `heading` (a stored reveal from before this change), it is the run's first entry's `answer`. The no-answer run's heading is client text saying the players gave no answer. An unschooled answered entry (alone in its group) renders as it does today: name and answer, no marker, no section heading. Sections stay in the server's order and `groupRuns` keeps grouping by the server data.
- Existing tests: a test of the changed output gets the new expected value; every other test keeps its assertions. Found by search, as examples:
  - `src/lib/game/normalize.test.ts`: existing tests keep every assertion (they pin `normalizeAnswer`); readable-form tests are new, in the same file.
  - `src/lib/game/match.test.ts`: the "returns the round index and only RevealEntry fields, leaking no key or accepted answer" test pins the whole reveal with `toEqual`, so its schooled entries gain `heading`; its leak list keeps every item (the unschooled listed answer's normalized text stays absent because unschooled entries carry no heading). The `rows` helper's tuple (id, answer, group, schooled) does not include `heading` and keeps its shape, so the `computeReveal` table rows and the ordering test keep their expected values; heading checks are new, separate tests. The new test that keeps accepted-answer text and keys out of the serialized reveal uses a schooled group whose strict key matches a listed entry (so the group's key is the `a:` form) while no member's raw or readable text equals that listed text; it first asserts that precondition (the key is listed, the members are schooled in one group), so a working implementation that sets the heading to the matched listed entry's text fails it. A group that matches no listed entry (the branch's "NYC!"/"nyc" against "New York City") cannot catch that leak.
  - `src/components/room/reveal-view.test.tsx`: the row expectations that read `li li` children as name, answer and marker, the fixture's explanatory comment, and the no-answer tests' per-row text assertions are rewritten for sections; what they establish (server order, which names share a group, Taco/tacos together and Pizza/PIZZA apart, neighbouring no-answer entries together) still holds.
  - `src/components/room/room-screen.test.tsx`: the `getAllByText("Schooled!")` length assertions in the "maps revealed to the reveal view..." and "maps ended to Game over..." tests count once per schooled section now (the Ann/Bob "Ohio" fixture is one group).
  - Hand-built reveal fixtures in store, rules and service tests (`src/lib/store/room-store.contract.ts`, `src/lib/store/*.test.ts`, `src/lib/game/rules.test.ts`, `src/lib/game/service.test.ts` `revealPhaseRoom`) are stored data and need no `heading` because the field is optional; leave them. `service.test.ts` compares stored reveals against `computeReveal` output (`expectedReveal`) or with `toMatchObject`, and `src/app/api/rooms/api.test.ts` reads only `answer` and searches the payload for accepted answers that no heading contains in its scenarios; none needs a change.
- Docs and comments made untrue: `README.md` and `AGENTS.md` do not describe the reveal layout and the repo has no `docs/` (searched); in the code repo only the `RevealEntry` comments in `types.ts` change. Outside the implementer's checkout, the manager updates the M1 design doc in the state dir: the `RevealEntry` type block (no `heading`), the Contracts table row for `normalize.ts` (lists only `normalizeAnswer` and its consumers; add `readableAnswer` and `match.ts` as a consumer), the normalization description (no readable form), the `computeReveal` bullet under Matching (no heading rule), and the RevealView row of the screens table ("name, answer or 'no answer', a schooled marker on schooled entries; entries of one group visually grouped"). INVARIANTS.md "Prompts stay hidden until played" and the M1 Decision "The reveal never shows accepted answers or whether an answer was on the list" stay true and are not edited.
- Reveals already stored for open rooms lack `heading`; the view falls back as stated above. No migration (rooms live 1 day).
- Mutation record: every assertion in a test this ticket adds or changes (in `normalize.test.ts`, `match.test.ts`, `reveal-view.test.tsx`, `room-screen.test.tsx`) has a recorded break that fails on that assertion, not only on an earlier assertion of the same test; an assertion no break can reach first (a pure precondition) is deleted, or the test is split so a break reaches it. The review found unrecorded assertions on the branch, for example: both assertions of the "is non-empty when normalizeAnswer is" test and the `normalizeAnswer` assertion of the "is empty exactly when" table, the entry-order precondition in "is present only on schooled answered entries", the prompt heading assertion and the no-answer section assertions in the first `reveal-view.test.tsx` test, the one-section assertion of the neighbouring no-answer test, and the two changed `Schooled!` counts in `room-screen.test.tsx`.

**Out of scope:** random phrases per group (SCH-023), showing the host's accepted-answer text anywhere on the reveal, changing matching, `normalizeAnswer`'s output, grouping, `schooled`, or entry order, a heading rule for groups whose members have different strict keys (M2 host review merges), singularizing or article-stripping in the readable form, a client-side heading computation, drink scoring, migrating stored reveals, reveals stored before the no-answer change (their no-answer entries have `schooled: false`, so they render as unschooled rows with the name and no "no answer" text; rooms live 1 day).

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
- [ ] (respec 4) The serialized reveal contains no `a:` or `n:` key, no strict normalized value, and no accepted answer's text from the prompt's list: a test whose schooled group matches a listed entry (it first asserts the group's key is that listed entry's `a:` key and the members are schooled in one group) while the list also holds other entries, and whose players' typed text never equals any listed text in raw or readable form, fails if the heading is set to the matched listed entry's text, and fails if any other listed text or a key form appears in it.
- [ ] (respec 4) The `RevealEntry.heading` doc comment states the empty-readable-form fallback to the first member's answer text, alongside the facts Scope lists (set by the server, only displayed by clients, present iff answered and schooled, same on every member, absent on unschooled, no-answer, and older stored entries); review checks it against `computeReveal`.
- [ ] (respec 4) Every assertion in a test this ticket adds or changes has a recorded mutation that fails on that assertion itself, or the assertion is deleted or its test split so one can; the implementer's report lists each assertion with its break.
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

## Re-spec 4 - 2026-11-25
- Underspecified: the ticket was typed Chore though it changes the visible reveal and pre-existing assertions; the leak criterion did not force a group that matches a listed entry; no criterion required a per-assertion mutation record; the `heading` doc comment rule omitted the empty-readable-form fallback.
- Changed: Type Feature (Milestone M1, the reveal of M1.5) so acceptance-test runs; leak test setup and precondition, per-assertion break record, and the full doc comment facts added to Scope and criteria; reveals stored before the no-answer change named out of scope.
- Branch work: 52ae3fe stands (normalize, match, types, reveal-view and the test edits); the rework replaces the leak test setup, fixes the `heading` doc comment, and adds or records breaks for the listed assertions.

## Re-spec 5 - 2026-11-26
- Underspecified: the header said Milestone M1; the work is now criterion M2.1 of the M2 design, which adds no contract change to this ticket (`readableAnswer`, `heading`, sections as specced).
- Changed: Milestone M2 and the Source names M2.1; Scope and criteria are unchanged.
- Branch work: 52ae3fe stands, with the Re-spec 4 rework items still to do.

## Rework 1 - 2026-11-26 (review)

Findings (review-15, tip 67652377; passed no other gate yet):
- `src/lib/game/match.test.ts:218`: the reversed-order assertion (`tacos`/`Taco` -> `["tacos","tacos"]`) has no recorded break that fails on it; the only recorded break fails first on line 217.
- `src/lib/game/match.test.ts:211-213`: the test name claims "not ... an n: key" but no key-form break is recorded against it.

Required fixes:
- [ ] Run a break setting each group's heading to the alphabetically lowest `readableAnswer` among its members; confirm line 217 still passes and line 218 fails (`["taco","taco"]`); record it against line 218 in the report.
- [ ] Run a break replacing `match.ts:85` with `heading = answerKey(first, index)`; confirm it fails on line 213 (`"n:bigapple"`) and record it. If it does not fail there, remove "or an n: key" from the test name.
- [ ] Reset each break; no production change. Lint, typecheck, tests clean.
