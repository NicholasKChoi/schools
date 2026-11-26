# SCH-021 review, report 8

**Verdict: NEEDS_SPEC** (the ticket must change; the branch needs no code change)

Branch `sch-021-no-answer-counts-as-schooled`, tip 153df98d7e37a392b444cb722e8d2098a378ce0d. I reviewed the full branch against `origin/main` (23a8d51): 2 commits, 6 files. This is a rework after re-spec 1, so I re-checked every criterion, and both review-4 findings in particular.

## Spec gaps (NEEDS_SPEC)

**The Regression-tests Scope line asks for a base failure that no view test with hand-built data can produce.** The ticket's Scope "Regression tests" line lists "lone no-answer row showing the schooled marker" among the tests that "fail at the base on the assertion that names the rule".

- **Why it cannot fail at the base.** `RevealView` renders `Schooled!` straight from `entry.schooled` (`reveal-view.tsx:47`), and the base has the same line. The view test "marks a lone no-answer entry as schooled" passes it an entry with `schooled: true`, so the base view already renders the marker. The ticket's own Scope says reveal-view fixtures are hand-built stored data. That makes this the case the Bar names: the item "already holds at the base, so no setup could make it fail".
- **This is a ticket wording problem, not a defect in the branch.** The lone-player result was wrong at the base because the server computed `schooled` wrongly, and the ticket's Context places the cause in `computeReveal`. Two tests that do fail at the base cover that cause, and the implementer recorded both failures:
  - the `match.test.ts` "a player without an answer" row;
  - the two `service.test.ts` close-on-deadline rows (Bob `schooled: true`).

  The view test is not dead either: mutation 5 (gating the marker on `entry.group !== null`) fails it on `rows[1]`.
- **Correction to implementer report 7.** It says criterion 4 has the same contradiction. It does not. Criterion 4 asks only for "a test [that] counts the rendered groups and fails at the base", plus "a test [that] checks the lone no-answer row shows the schooled text", and the second test has no base-failure clause. The branch meets criterion 4 as written. The contradiction is between the Scope line and criterion 4.
- **What to decide, and who.** The ticket agent or manager edits the Scope "Regression tests" line. Drop "lone no-answer row showing the schooled marker" from the list of tests that must fail at the base, so that list reads "(lone no-answer schooled, several no-answer schooled, no-answer last in order, neighbouring no-answer entries in one rendered group)". Then add: "The lone no-answer view test need not fail at the base: the view renders the server's `schooled`, and the lone rule fails at the base in `match.test.ts`."

  The other option is to keep the clause and make the implementer render `computeReveal` output in `reveal-view.test.tsx`. I do not recommend it. It tests `computeReveal` again through the view, against the ticket's own fixture rule.

Once the ticket is edited, the branch at 153df98 has no blocking findings and can be approved as it stands.

## Blocking findings

None against the code.

## Review-4 findings

1. `reveal-view.tsx` doc comment: **fixed**. Line 18 is now the exact text `/** Splits entries into runs of neighbours that share a server-assigned group, or that all have no answer, keeping the server's order. */`, directly above `groupRuns` (line 19). `sameRun` (lines 13-16) has no comment. Every fact survived: runs of neighbours, a shared server-assigned group, all with no answer, server order kept. The sentence is true of the code: `groupRuns` appends when `sameRun(last[0], entry)` holds, and it iterates in input order.
2. The two lone-test assertions with no recorded break: **fixed by deletion**. `toHaveLength(2)` and `rows[0]` `not.toMatch` are gone. Only `expect(rows[1]).toMatch(/no answer.*Schooled!/)` remains, and mutation 5 fails it.

## Acceptance criteria

1. Every no-answer entry is schooled, with `group: null`, for one player and for several; the lone test fails at the base: **pass**. `match.ts:69` is `group === null || groupSizes[group] > 1`. The "a player without an answer" row and the "several players without answers" row both expect `null, null, true`. Report 7 records the lone row failing at the base (23a8d51) on the deep-equal, and mutation 1 (the base rule) fails both rows.
2. A lone answered player stays unschooled and a 2+ answered group stays schooled: **pass**. The existing rows are unchanged; the answered row in "several" (`p2`, group 0) is `false`.
3. No-answer entries sort after every answered entry, including schooled groups: **pass**. `match.ts:74` filters `entry.answer !== null` out of the schooled part. The ordering test has schooled groups, an unschooled `zoe`, and a no-answer `ada`, and it expects `ada` last. Mutation 2 (drop the filter) fails it. It also fails at the base, as recorded.
4. `RevealView` groups neighbouring no-answer entries and marks a lone one schooled: **pass**.
   - "shows neighbouring no-answer entries as one group" fails at the base, as recorded (`[["Tom"],["Nia"],["Ned"]]`), and under mutation 3.
   - "marks a lone no-answer entry as schooled" checks for `Schooled!` on the no-answer row. The criterion does not require that test to fail at the base (see the spec gap).
5. Answered entries are still grouped by the server `group` (Taco/tacos together, Pizza/PIZZA apart): **pass**. The groups expectation `[["Zoe","Ann"],["Mia"],["Bob"],["Eve"]]` is unchanged. Mutation 4 (client-side text comparison, the rejected alternative) fails it.
6. Every assertion the change adds has a recorded break that fails on that assertion: **pass**. The record is the Mutation checks in implementer reports 3 and 7. The code under test did not change between 28b8d5b and 153df98, apart from moving the comment.

   | Item | Break that fails it |
   |---|---|
   | match "a player without an answer" row | m1 |
   | match "several players without answers" row | m1, m2 |
   | ordering `ada` row | m1, m2 |
   | `service.test.ts` Bob, both `it.each` rows | m1 |
   | reveal-view Eve fixture and rows expectation | m5 |
   | neighbouring no-answer groups | m3 |
   | lone `rows[1]` | m5 |

   The base behaviour is reproduced by m1 and m3.
7. The `groupRuns` doc comment sits on `groupRuns`, and no helper carries another function's comment: **pass** (review-4 finding 1).
8. The `RevealEntry.schooled` comment states the new rule, and no doc in `README.md`, `AGENTS.md`, or `src/` says schooled requires a match: **pass**.
   - `types.ts:76` reads "True iff the answer is null, or another entry has the same group." That matches `match.ts:69`, given the `group` contract (null iff answer is null).
   - `README.md:3` and `src/app/layout.tsx:7` are loose wording without a requirement, and the ticket says to leave them.
   - `AGENTS.md` does not mention schooled.
9. Tests that pinned the old no-answer result have the new value, and other tests keep their assertions: **pass**. The edited assertions are exactly the old-behaviour pins the Existing-tests rule names: the match no-answer row, the ordering `ada` row, the reveal-view Eve fixture and row, and `service.test.ts` Bob. The stored-data fixtures are untouched.
10. No INVARIANTS.md regressions: **pass**.

Bug checks:
- **Base failure recorded:** each regression test fails at 23a8d51 on its own assertion. The one exception is the lone view test, which is the spec gap.
- **Fix at the cause the ticket names:** yes, `computeReveal`.

## Invariants touched

- **No answer shown before the reveal**: holds. `RevealView` still returns null when `view.reveal === null`.
- **One server-side matching function**: holds. `sameRun` reads the server `group`, or compares `answer` only when at least one side is null. Two answer texts are never compared on the client.
- **Room password gates the room**: holds. No route, action, or store read was changed.
- **Prompts stay hidden until played**: holds. The payload shape is unchanged.

spec-checklist:
- **Contracts:** Key surfaces names are unchanged.
- **Scope:** nothing out of scope (no headings, phrases, scoring, non-null `group`, or migration), and no invented constant.
- **Naming:** fine.
- **Game rules:** all four items hold.

## Linter

I ran `npm ci`, then `npm run lint && npm run typecheck` in the review scratch: zero issues. I also ran `npx vitest run` on `match.test.ts`, `service.test.ts`, and `reveal-view.test.tsx`: 135 passed.

## Bot reconciliation

REPO.md has no `reviewBot` block, so this step was skipped.

## UI inspection

Not run. Playwright is not installed (there is no `node_modules/playwright`). I judged the UI from the code instead. The no-answer run reuses the existing group `<li>` markup and the existing `Schooled!` `<strong>`, and the diff adds no new styles or text.

## Non-blocking notes

- `reveal-view.tsx:14`: `a.answer === null && b.answer === null` would state the intent more plainly than `a.answer === b.answer` under the null guard. Optional; noted before in review 4 and spec-gate 6.
- `design/M1.md` still states the old rule. The manager updates it on merge.
- Reveals stored before the merge keep `schooled: false` for no-answer entries. After the merge they render as one group without the marker. The ticket accepts this (1-day TTL, no migration).

## Coverage

Files reviewed:
- `match.ts` (`computeReveal`)
- `types.ts` (`RevealEntry`)
- `reveal-view.tsx` (whole file)
- `reveal-view.test.tsx` (through the role tests)
- the `computeReveal` hunks of `match.test.ts`
- the close-on-deadline test in `service.test.ts`
- every `schooled` consumer under `src/`, `README.md`, and `AGENTS.md`

REPO.md Review checklist:
- **Every diff:** no Next.js API use and no request-data reads. The `"use client"` file `reveal-view.tsx` imports only types and `./host-controls`.
- **App UI:** `src/app/**` is not touched.
- **Shared code:** `next.config.ts` is unchanged, and so is the normalization path.

LESSONS.md has no entries and `exemplars` is empty. Not reviewed: rendering in a browser.
