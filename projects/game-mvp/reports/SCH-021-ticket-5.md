# SCH-021 ticket, report 5 (re-spec 1)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-021-no-answer-counts-as-schooled.md

## Summary

"Mark every no-answer player schooled and show them as one group". Component web-app, standalone (Milestone none), Risk standard, about 30 business-logic lines, Depends on none. Re-spec 1 folds in review report 4 (NEEDS_SPEC) and the spec-gate report 2 note.

- **Type changed from Chore to Bug, not Feature.** The review recommended Feature. But the template and ticket-lint require a Feature to name a milestone ("a Feature names its milestone; bugs and chores are standalone tickets"), and this ticket is standalone. Bug fits the owner-visible change: the owner's 2026-11-24 decision makes the old no-answer result wrong. As a Bug, the ticket now has:
  - the root cause (`computeReveal` schooled rule and partition in `match.ts`, `groupRuns` in `reveal-view.tsx`);
  - why the tests missed it (they pinned the earlier intended rule);
  - a `Docs:` line;
  - criteria requiring the regression tests to fail at the base, with a recorded failure.

  Acceptance-test now runs, because the ticket is not a Chore.
- **Priority medium to high**, as Bug severity (an edge path, timeout, gives wrong results). Revert if the manager prefers the triage priority.
- **Review blocking finding 1** (misplaced JSDoc) is folded in as a Scope rule: each doc comment sits on the function it describes, and the run-splitting comment sits directly above `groupRuns`. It also has a (respec 1) criterion.
- **Review blocking finding 2** (unbroken assertions in the "marks a lone no-answer entry as schooled" test) is folded in as a rule: every assertion the change adds has a recorded break that fails it on that assertion, or is deleted. It has a Scope line and a (respec 1) criterion.
- **Spec-gate note on `design/M1.md`**: the update is still the manager's. It is now in On merge, listing the four places: the `RevealEntry.schooled` comment, the `computeReveal` Behavior, the no-answer row of the edge-case table, and the RevealView row. It is still noted in Scope as outside the implementer's checkout.
- **README.md and `src/app/layout.tsx`** wording: Scope now says these are left unchanged. They describe schooled as naming the same thing, but they do not state that a match is required. Rewording them is listed in Out of scope.

Branch work at 28b8d5b still stands. The remaining rework is:
1. move the `groupRuns` comment;
2. record breaks for the two unbroken assertions, or delete them;
3. record the base failures of the regression tests.

## Checks

- Code at origin/main was re-read: `computeReveal` (`schooled: group !== null && groupSizes[group] > 1`, and the partition filters on `entry.schooled`), and `groupRuns` with its comment.
- On the branch tip, `reveal-view.tsx` has the comment above `sameRun`. The lone no-answer test's assertions are as the review describes.
- The search for docs and comments over README.md, AGENTS.md, and `src/` found only the `types.ts` comment stating the rule, plus the looser product wording in `README.md:3` and `src/app/layout.tsx`.
- Test sites: the same as before, with `room-screen.test.tsx` added to the stored-data fixtures to leave alone.
- ticket-lint (`--graph`, `--spec` /home/choin/git/schools origin/main): no errors or warnings, exit 0.
- Risk is standard, so the spec-gate self-check is skipped; spec-gate runs it.

## Diagrams

None (single component, not a core control loop).

## Open questions

none

## Overlap

SCH-022 (reveal groups as sections with an answer heading) depends on SCH-021 and builds on the same `groupRuns` and run rendering. There is no throwaway work: SCH-021 only changes the run rule.
