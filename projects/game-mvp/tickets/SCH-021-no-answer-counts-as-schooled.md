# SCH-021: Mark every no-answer player schooled and show them as one group

- **Type**: Bug
- **Component**: web-app
- **Milestone**: none
- **Priority**: high
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 30 (`computeReveal` schooled rule and entry order in `match.ts`; run grouping in `reveal-view.tsx`; comment in `types.ts`)
- **Depends on**: none
- **On merge**: design/M1.md: state that every no-answer entry is schooled in the `RevealEntry.schooled` comment, the `computeReveal` Behavior, the no-answer row of the edge-case table, and the RevealView row (no-answer entries shown as one group)
- **Source**: BACKLOG.md standalone item "No answer counts as schooled" (owner decision 2026-11-24); PROJECT.md Decisions 2026-11-24

## Context

The owner decided (PROJECT.md Decisions, 2026-11-24) that every player with no answer (timed out) is schooled on the reveal, even when only one player has no answer; the reveal screen today shows a timed-out player as not schooled, which the owner now counts as wrong game results (answered players keep today's behavior). Cause: `computeReveal` in `src/lib/game/match.ts` sets `schooled` only for an entry with a non-null `group` whose group has 2+ members, and `RevealView`'s `groupRuns` in `src/components/room/reveal-view.tsx` joins neighbours only by equal `group`, so no-answer entries (`group: null`) are each their own unschooled run. The existing tests did not catch it because they pinned the earlier, intended rule (`match.test.ts` "a player without an answer" row, the `reveal-view.test.tsx` Eve row, the `service.test.ts` close-on-deadline Bob expectation); no other site computes `schooled`.

Docs: `README.md`

## Scope

- `src/lib/game/match.ts`, `computeReveal`: an entry with no answer is `schooled: true` whatever the number of no-answer players. Answered entries keep the 2+ members rule. `group` stays `null` for a no-answer entry (the `RevealEntry.group` contract: null iff answer is null) and group numbers of answered entries are unchanged. Entry order stays: schooled answered groups, then unschooled answered entries, then the no-answer entries last, each part in its current inner order. The final partition must put the no-answer entries in the last part even though they are now `schooled`.
- `src/components/room/reveal-view.tsx`, `groupRuns`: neighbouring no-answer entries (`answer === null`) form one run, shown as one group like any schooled group; answered entries keep grouping by `group`. The client only reads the server's `answer`/`group`/`schooled` and computes no sameness. Each doc comment sits on the function it describes: the comment describing how entries are split into runs stays directly above `groupRuns`, and a helper added for it carries no comment that describes `groupRuns` (respec 1; on the branch the comment sits above the new `sameRun` helper).
- `src/lib/game/types.ts`, `RevealEntry.schooled` doc comment: "True iff another entry has the same group" becomes untrue for no-answer entries; state the new rule.
- Regression tests: the tests that pin the corrected rule (lone no-answer schooled, several no-answer schooled, no-answer last in order, neighbouring no-answer entries in one rendered group) fail at the base on the assertion that names the rule; the implementer's report records each failing at the base. The lone no-answer view test (the row showing the schooled marker) need not fail at the base: the view renders the server's `schooled`, and the lone rule fails at the base in `match.test.ts` (respec 2). Every assertion a new or changed test adds has a recorded break that fails it on that assertion, or is deleted (respec 1; on the branch, the "marks a lone no-answer entry as schooled" test in `reveal-view.test.tsx` has two assertions, the row count and the answered row's not-schooled check, with no recorded break).
- Existing tests: a test of the changed no-answer behavior gets the new expected value; any other test keeps its assertions. Found by search, as examples: `src/lib/game/match.test.ts` (the "a player without an answer" row, the ordering test's no-answer player, and any row with a no-answer entry), `src/components/room/reveal-view.test.tsx` (the fixture's Eve row and the grouping and "schooled" row expectations), `src/lib/game/service.test.ts` (the Bob no-answer `toMatchObject` with `schooled: false` in the close-on-deadline test). Fixtures that hand-build a reveal for store, rules, or screen tests (`src/lib/store/*.test.ts`, `room-store.contract.ts`, `src/lib/game/rules.test.ts`, `service.test.ts` `revealPhaseRoom`, `room-screen.test.tsx`) are stored data, not computed output; leave them unless a test asserts the computed rule.
- Docs and comments made untrue: only the `types.ts` comment states the old rule in the code repo. `README.md` (its opening description) and the `metadata.description` in `src/app/layout.tsx` say a player is schooled for naming the same thing as someone else; they do not state that schooled requires a match, so they stay true and are left unchanged. The milestone M1 design doc (in the state dir, not the code repo) also states the old rule; it is outside the implementer's checkout, so the manager updates it (On merge).
- Reveals already stored for open rooms keep `schooled: false` for no-answer entries; rooms live 1 day and no migration is written.

**Out of scope:** schooled group headings or sections showing the shared answer, random phrases (separate tickets), drink scoring, changing `group` to non-null for no-answer entries, any change to answer matching or normalization, migrating stored reveals, rewording `README.md` or the site description.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `computeReveal` marks every no-answer entry schooled: a test with exactly one no-answer player and a test with several both expect `schooled: true` and `group: null` for them; the lone-player test fails at the base (respec 1).
- [ ] An answered player alone in a group is still unschooled, and a group of 2+ answered players is still schooled (existing rows keep their expected values).
- [ ] Entry order puts the no-answer entries after every answered entry, including schooled groups; a test with a schooled answered group, an unschooled answer, and a no-answer player fails if the no-answer entry sorts among the schooled ones.
- [ ] `RevealView` renders two or more neighbouring no-answer entries as one group and a lone no-answer entry with the schooled marker; a test counts the rendered groups and fails at the base, where each no-answer entry is its own group, and a test checks the lone no-answer row shows the schooled text (respec 1).
- [ ] Answered entries are still grouped by the server `group` (Taco/tacos together, Pizza/PIZZA apart), unchanged by the new run rule.
- [ ] Every assertion the change adds to a test fails under a recorded break of the code it checks, each break failing on that assertion; an assertion with no such break is deleted (respec 1).
- [ ] The doc comment describing how reveal entries are split into runs sits on the function that splits them, and no helper carries a comment describing another function (respec 1).
- [ ] The `RevealEntry.schooled` comment states the new rule, and no doc or comment in `README.md`, `AGENTS.md`, or `src/` still states that a schooled entry requires another entry in the same group.
- [ ] Every test that pinned the old no-answer result has the new expected value; every other test keeps its assertions.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-24

- Underspecified: the ticket was typed Chore, but it changes what players see on the reveal and edits pre-existing assertions; review returned NEEDS_SPEC. Retyped Bug (a standalone ticket cannot be a Feature; the owner's 2026-11-24 decision makes the old no-answer result wrong), with the root cause, a `Docs:` line, and regression tests that fail at the base; Priority set to high as Bug severity (an edge path gives wrong results).
- Changed: added the rule that each doc comment sits on the function it describes (review finding 1) and the rule that every added assertion has a recorded failing break or is deleted (review finding 2); moved the M1 design doc update to On merge.
- Still stands: all of branch `sch-021-no-answer-counts-as-schooled` at 28b8d5b (the `computeReveal` rule and order, `groupRuns`/`sameRun`, the `types.ts` comment, the edited tests); the rework is moving the `groupRuns` comment, recording or deleting the two unbroken assertions, and recording the base failures of the regression tests.

## Re-spec 2 - 2026-11-24

- Underspecified: the Scope "Regression tests" line listed the lone no-answer view test among tests that must fail at the base, which no view test with hand-built data can do (the view renders the server's `schooled`).
- Changed: dropped that test from the must-fail-at-base list and stated it need not fail at the base because the lone rule fails at the base in `match.test.ts`.
- Still stands: all of branch `sch-021-no-answer-counts-as-schooled` at 153df98; no code change.
