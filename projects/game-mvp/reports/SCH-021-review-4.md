# SCH-021 review, report 4

**Verdict: NEEDS_SPEC**

Branch `sch-021-no-answer-counts-as-schooled`, tip 28b8d5b216a5e387725084679cc8e9bdd76dd658. Full review against `origin/main` (one commit, 6 files, +55/-12).

The code does what the ticket's Scope asks, and the behavior is correct. The verdict is NEEDS_SPEC because of the ticket Type. The ticket says Chore, but its whole purpose is a change the owner can see, and it requires editing pre-existing test assertions. The review rule for a Chore forbids both. Since the change cannot be made without them, this is not a Chore. Acceptance-test does not run on a Chore, so with the wrong Type the change would ship without that gate. There are also two blocking findings the implementer must fix in the same pass (below).

## Spec gaps (NEEDS_SPEC)

- **Ticket Type: Chore → Feature.** The ticket (`tickets/SCH-021-no-answer-counts-as-schooled.md` line 3) says `Type: Chore`. The change is owner-visible: a timed-out player now shows "Schooled!" and is grouped with other no-answer players on the reveal screen. It also changes pre-existing assertions:
  - `match.test.ts`: the "a player without an answer" row and the ordering test's `ada` row;
  - `reveal-view.test.tsx`: the Eve rows expectation;
  - `service.test.ts:506`: the Bob `toMatchObject`.

  Both break the Chore rule. Who decides: the manager or ticket agent retypes the ticket, as the owner's decision of 2026-11-24 in PROJECT.md Decisions already intends. Feature is the right Type: the base behavior was what the owner specified before, not a defect, so this is not a Bug. After the retype, acceptance-test runs. The existing Scope line "Tests that pin the old behavior get the new expected value; any other test keeps its assertions" can stay as the rule for existing tests. Per BACKLOG precedent, this can be a one-question retype rather than a full re-spec cycle.

## Blocking findings

1. `src/components/room/reveal-view.tsx:13` - contract (text) - The diff inserted `sameRun` between the `groupRuns` JSDoc and `groupRuns`. The comment "Splits entries into runs of neighbours that share a server-assigned group, or that all have no answer, keeping the server's order." now documents `sameRun`, a two-entry predicate that splits nothing. `groupRuns` is left undocumented. Editors and the TS language service show the false sentence on hover over `sameRun`.
   - Direction: move the existing line, unchanged, so it sits directly above `function groupRuns(entries: RevealEntry[]): RevealEntry[][] {` (line 19), with `sameRun` above it and no comment on `sameRun`. Keep the exact text: `/** Splits entries into runs of neighbours that share a server-assigned group, or that all have no answer, keeping the server's order. */`.
   - Facts to keep: runs are of neighbours; joined by a shared server-assigned group; or all no answer; server order kept.

2. `src/components/room/reveal-view.test.tsx:109-110` - test - In the new test "marks a lone no-answer entry as schooled", two of the three assertions have no failing break in any implementer report: `expect(rows).toHaveLength(2)` and `expect(rows[0]).not.toMatch(/schooled/i)`. Mutation 6 (gating the marker on `entry.group !== null`) fails only `rows[1]`. That break leaves Tom's row unschooled and both rows rendered. Every assertion the diff adds needs a recorded failing break. For each assertion, either record a break or delete the assertion:
   - `rows[0]` not matching `/schooled/i`: break `reveal-view.tsx:47` by rendering `<strong>Schooled!</strong>` with no `entry.schooled &&` gate. Precondition: the Tom fixture is `schooled: false`. Tom's row text is "TomTaco" before the break and "TomTacoSchooled!" after, so the assertion fails.
   - `toHaveLength(2)`: break `reveal-view.tsx:43-49` by rendering nothing for an entry with `answer === null` (e.g. `if (entry.answer === null) return null;` inside `run.map`). Length is 2 before and 1 after. Alternatively, delete the assertion: a missing `rows[1]` already fails the `rows[1]` assertion.

   Record the breaks in the next implementer report's Mutation checks. Each must fail on its own assertion.

## Acceptance criteria

1. Every no-answer entry is schooled, lone and several, with `group: null`: **pass**. `match.ts:69` gives `schooled: group === null || groupSizes[group] > 1`. The `match.test.ts` "a player without an answer" row (lone) and the new "several players without answers" row (3 of them) both expect `null, null, true`. Mutation 1 (the base rule) fails both. I ran them: they pass at the tip.
2. A lone answered player stays unschooled and a 2+ answered group stays schooled: **pass**. The existing rows ("unlisted different answers", "listed match", "zero accepted answers", and others) are unchanged and pass.
3. No-answer entries sort after every answered entry: **pass**. `match.ts:74` adds `entry.answer !== null` to the schooled filter. The ordering test, with schooled groups mia/bea and lou/eve, unschooled zoe, and no-answer ada joined between them, expects ada last. Mutation 2 (drop the filter) sorts ada to the front of group 0 and fails it.
4. `RevealView` groups neighbouring no-answer entries and marks a lone one schooled: **pass** on behavior. The new test counts `ol > li` groups (`[["Tom"], ["Nia","Ned"]]`). It fails under mutations 3 and 4, and the base `groupRuns` gives `[["Tom"],["Nia"],["Ned"]]`. The lone test checks for "Schooled!". The extra assertions in that test are blocking finding 2.
5. Answered entries still grouped by server `group` (Taco/tacos together, Pizza/PIZZA apart): **pass**. `sameRun` compares `group` when both answers are non-null. The existing groups expectation `[["Zoe","Ann"],["Mia"],["Bob"],["Eve"]]` is unchanged, and mutation 5 fails it.
6. The `RevealEntry.schooled` comment states the new rule, and no doc still states the old one: **pass**. `types.ts:76` reads "True iff the answer is null, or another entry has the same group." That matches `match.ts:69`, because `group` is null iff the answer is null. I grepped README.md, AGENTS.md, and `src/`: `README.md:3` and `src/app/layout.tsx:7` describe schooled as naming the same thing as someone else. That is incomplete now, but neither says a schooled entry *requires* another in its group, which matches spec-gate's note.
7. Tests that pinned the old no-answer result have new values, and other tests keep their assertions: **pass** against the ticket's own rule. The four edited assertions are exactly the old-behavior pins Scope names. Stored-data fixtures are untouched. This is the edit the Chore rule forbids, which is the NEEDS_SPEC.
8. No INVARIANTS.md regressions: **pass** (see below).

## Invariants touched

- **No answer shown before the reveal** (`src/components/**`): holds. `RevealView` still returns null without `view.reveal`. Only the grouping of already-revealed entries changed.
- **One server-side matching function** (`src/**`): holds. Answer equivalence is still decided only by `answerKey` in `match.ts`. The client's `sameRun` either reads the server `group` or tests `answer === null`. `a.answer === b.answer` is evaluated only when at least one side is null, so two answer strings are never compared on the client.
- **Room password gates the room** (`src/lib/**`): holds. No route, action, or store read was added or changed.
- **Prompts stay hidden until played** (`src/**`): holds. The reveal payload shape is unchanged. Only the `schooled` value changed.

spec-checklist: the Contracts names in Key surfaces are unchanged. Scope: nothing out of scope is implemented (no headings, phrases, scoring, non-null group, or migration), and no constant was invented. Naming: `sameRun` and `defaultEntries` are fine. Game-rules items: the four above hold.

## Chore check (ticket Type)

Owner-visible behavior changes, and pre-existing assertions change → NEEDS_SPEC above. This is not a separate `contract` finding against the implementer: the ticket requires both.

## Mutation-record check (implementer report 3)

- Covered: the match.test.ts no-answer row (m1); the new several-no-answer row (m1, m2); ordering `ada` (m1, m2); the reveal-view Eve fixture and rows expectation (m4, m6); the new "neighbouring no-answer entries as one group" test (m3, m4); the `rows[1]` assertion in the lone test (m6); service.test.ts Bob (m1).
- Not covered: `toHaveLength(2)` and `rows[0]` `not.toMatch` in the lone test → blocking finding 2.
- The rejected alternative is present: m1 reproduces the base `schooled` rule, and m3 reproduces the base `groupRuns`.

## Linter

`npm run lint && npm run typecheck` in the review scratch, after `npm ci`: zero issues. Unit tests: I ran `npx vitest run` on match.test.ts, reveal-view.test.tsx, and service.test.ts: 135 passed.

## Bot reconciliation

REPO.md has no `reviewBot` block. Skipped.

## UI inspection

Did not run. Playwright is not installed: it is not in `package.json` or `node_modules` of either the task checkout or the scratch. I judged from the code instead. The no-answer run uses the same `<li>` and border markup as every other group, and the "Schooled!" `<strong>` already renders in the existing `flex flex-wrap` row. No new styles, widths, or text. No visible defect is likely.

## Non-blocking notes

- `reveal-view.test.tsx:16`: the fixture const was renamed `entries` → `defaultEntries` so `makeView` could take an `entries` parameter. The rename is small and justified. Naming the parameter differently would have avoided it.
- `reveal-view.tsx:15`: `return a.answer === b.answer` is correct, but `a.answer === null && b.answer === null` would make it plain at a glance that the client never compares two answer texts. Optional.
- The `reveal-view.test.tsx` fixture `taco` has `schooled: false` with `group: 0`. That is consistent: it is a lone answer.
- Reveals stored before merge keep `schooled: false` for no-answer entries. After merge, those entries now render as one group without "Schooled!". This is accepted by the ticket (1-day TTL, no migration).
- The M1 design doc (`design/M1.md`) still states the old rule. Per the ticket, the manager updates it.

## Coverage

Reviewed:
- `src/lib/game/match.ts` (all of `computeReveal`)
- `src/lib/game/types.ts` (`RevealEntry`)
- `src/components/room/reveal-view.tsx` (whole file)
- `src/lib/game/match.test.ts` (`computeReveal` tests)
- `src/components/room/reveal-view.test.tsx` (whole file)
- `src/lib/game/service.test.ts` (the hunk)
- siblings `room-view-fixture.ts` and `round-view.test.tsx` `makeView`
- every `schooled` consumer under `src/`

REPO.md Review checklist:
- Every diff: no Next.js API use, no new request-data reads. The `"use client"` file `reveal-view.tsx` imports only types and `./host-controls`, nothing server-only.
- App UI (`src/app/**`): the diff does not touch it.
- Shared code: there is no `next.config.ts` change. The answer-normalization path is unchanged.

LESSONS.md has no entries. REPO.md `exemplars` is empty. Not reviewed: the browser rendering (no Playwright).
