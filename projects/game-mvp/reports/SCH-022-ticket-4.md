# SCH-022 ticket author report 4 (re-spec 1)

**File**: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-022-reveal-group-sections-with-answer-heading.md

## Summary

"Show each schooled group on the reveal as one section headed by its shared answer". Chore, web-app, Risk `standard`, about 50 LOC, depends on SCH-021 (read as its ticket's end state plus its branch `sch-021-no-answer-counts-as-schooled` at 28b8d5b). Read at origin/main 23a8d51. Following the owner's Q23 answer, the heading is the group's normalized answer value: `normalizeAnswer` of a member's answer, which every member of a group shares because `answerKey` depends only on it. The host's accepted-answer text and the first player's text are no longer used. The contract is now fixed:

- **Field**: optional `RevealEntry.heading?: string`.
- **When set**: on every answered schooled entry, with the same value across the group.
- **When omitted**: on unschooled entries and no-answer entries.
- **Empty normalized value**: when an answer such as `"?!"` normalizes to `""` (`computeReveal` accepts it, though play rejects it with `answer_empty`), the heading is the first member's display text.
- **Stored reveals without `heading`**: the view shows the run's first entry's `answer` as the heading.

Because the field is optional, the hand-built store, rules and service fixtures are left unchanged. The criteria cover:

- the heading for a listed group and for an unlisted group;
- the empty-normalization fallback;
- `heading` missing on unschooled and no-answer entries;
- no `a:` key and no listed text in the payload;
- one section per group;
- the heading rendered as a heading element below the prompt's `h2`;
- the schooled marker shown once per section;
- the no-answer section;
- the stored-reveal fallback;
- matching, grouping and order unchanged.

## Findings folded in

- **Gap 1 (invariants/decisions)**: resolved by the owner answer. The accepted-answer branch and the leak carve-out are removed. INVARIANTS.md "Prompts stay hidden until played" and the M1 Decision "reveal never shows accepted answers or whether an answer was on the list" stay true. Scope says so, and criterion 5 tests it.
- **Gap 2 (risk)**: stays `standard`. Gap 2 asked for `high` only under option A, and the ticket no longer changes behavior an invariant guards. The new field is optional and additive, so no current caller breaks. The leak criterion runs on `computeReveal`'s serialized output. Players receive the stored reveal unchanged (`revealInput` in `service.ts`; the redis/memory stores round-trip JSON).
- **Gap 3 (contract)**: the field's name, placement, optionality and per-kind value are fixed. The fixture-edit sentence is replaced by "leave them; the field is optional".
- **Gap 4 (existing tests, mechanical)**: Scope now names:
  - the `Schooled!` count assertions in the two room-screen phase tests;
  - the `li li` row expectations, the fixture comment and the no-answer per-row assertions in reveal-view.test;
  - the `rows` helper rule (unchanged tuple, so the table rows keep their values; heading checks are separate tests);
  - the whole-reveal `toEqual` test, which gains `heading` and keeps its leak list;
  - service.test and api.test, which need no change.
- **Gap 5 (docs, mechanical)**: the M1 design statements for the manager to update are listed: the `RevealEntry` type block, the `computeReveal` Matching bullet, and the RevealView screens row. The INVARIANTS entry and the M1 Decision are no longer made untrue.
- **Spec-gate notes**:
  - Heading element: the ticket now requires heading role below `h2`, not `strong`.
  - Key parsing: the ticket no longer parses keys at all.
  - `create-room-form` label "(optional, not used yet in this version)": still accurate in effect, since the list changes nothing a user sees. No action.

## Self-check / searches

- **Self-check**: Risk is `standard`, so the spec-gate self-check is skipped (spec-gate runs it).
- **Searches run**:
  - tests for `schooled`, `RevealEntry`/`RoundReveal` fixtures, `Schooled!`, and the serialized-payload `not.toContain` checks (match.test, api.test);
  - `README.md`, `AGENTS.md`, `docs/` (absent) for reveal docs;
  - M1 design for RevealEntry, computeReveal and RevealView statements.
- **ticket-lint**: `ticket-lint.py --spec` against origin/main is clean after one fix (a `design/M1.md` path that lives in the state dir, not the code repo).
- **Diagrams**: none; the "no diagram required" sentence is used.

## Open questions

None in the ticket. For the manager:

- **Heading readability (owner may want to know).** `normalizeAnswer` output drops spaces, strips leading articles and a plural `s`, and trims a trailing `e`. So "Mac and cheese" gives the heading `macandchees` and "The Tacos" gives `taco`. This is what the owner chose ("use the normalized value"), and the ticket implements it literally. If the owner expected a spaced or readable form, the rule needs a new answer before implementation. That would be a new display function, which is a designer/owner decision.
- **Empty-normalized fallback.** The fallback to the first member's display text is my rule for an input play cannot produce. It is not an owner decision; spec-gate may check it.
- **PROJECT.md Decisions.** Consider recording: "2026-11-25: A schooled group's reveal heading is its normalized answer value; the host's accepted answers never appear on the reveal (M2 host review replaces the explicit list)." M2's host-review note is already in MILESTONES.md.

## Overlap

- **SCH-023** (needs_spec, depends on SCH-022): its Scope and criteria still describe SCH-022's old end state and need a re-spec:
  - "accepted-answer text other than the matched schooled group's heading";
  - "same placement rule as the heading";
  - phrase "next to SCH-022's heading".
- **Placement for SCH-023**: the heading now lives per entry on `RevealEntry`. SCH-023 can follow the same placement, an optional per-entry field shared by a group (the no-answer run included), or define its own.
- **SCH-021**: no overlap beyond the dependency; that ticket was not edited.
