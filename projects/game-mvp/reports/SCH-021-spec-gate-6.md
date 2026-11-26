# SCH-021 spec gate, report 6

**Verdict: READY**

ticket-lint (with --graph and --spec at origin/main) printed no errors or warnings. origin/main is still 23a8d51, so the base is unchanged since gate 2.

## Checks
- Grounded scope. `computeReveal` at the base sets `schooled: group !== null && groupSizes[group] > 1` (match.ts:69). Its partition filters on `entry.schooled` (lines 73-77) and puts unanswered entries last (line 83). The ticket's note that the partition must keep no-answer entries last is correct. `groupRuns` and the `RevealEntry.schooled` comment (types.ts:76) exist as described.
- Tests that pin the old rule, searched at origin/main, all match the ticket's list:
  - `reveal-view.test.tsx:21` (Eve fixture) and `:73` (rows expectation).
  - The `match.test.ts` computeReveal rows.
  - `service.test.ts:506` (Bob no-answer).
  - Hand-built fixtures that are stored data, left alone as the ticket says: `rules.test.ts:184`, `service.test.ts:527` and `:816`, `room-store.contract.ts:61`, `memory.test.ts`, `redis.test.ts`. `service.test.ts:816` has no no-answer player.
  - No other computed `schooled` consumer. `server-only-boundary.test.ts` only mentions `computeReveal` in import strings.
- Criteria are observable and none searches code. The two search-style criteria cover doc and comment wording only.
- The re-spec 1 rules can be checked from the implementer's report and the diff:
  - Each doc comment sits on the function it describes.
  - Every added assertion has a recorded break that fails it.
  - On the branch (28b8d5b), the `groupRuns` comment still sits above `sameRun`, and the lone no-answer test still has two assertions (`toHaveLength(2)`, `rows[0]` not-schooled) with no recorded break. These are the two rework items the re-spec names. They are implementation work, not spec gaps.
- Docs. `README.md:3` and `src/app/layout.tsx` say a player is schooled for naming the same thing as someone else. They do not state a match requirement, so the ticket leaves them unchanged, and that is consistent. `AGENTS.md` has no schooled text.
- Invariants listed fit. The client still computes no sameness: `sameRun` only compares the server's `answer` and `group`.
- Risk `standard` and LOC 30 are fine. No open questions: the decision is in PROJECT.md Decisions 2026-11-24. There is no trust-boundary input, no external-service assumption, and no rule-exception clause. The `On merge` field is one valid item. Bug type has failing-at-base regression criteria.

## Gaps
None.

## Notes (non-blocking)
- The manager must make the `design/M1.md` edit on merge. It is outside the implementer's checkout.
- `CONTEXT.md:18` has the same looser "same thing as someone else" wording as the README. It is not wrong per se, and it is a factory file the ticket does not cover.
- In `reveal-view.tsx`, `sameRun` could test `a.answer === null && b.answer === null` directly to make it obvious that no answer texts are compared. This is optional, taken from review 4.
