# SCH-046 spec-gate report 2

Read at origin/main after fetch. ticket-lint printed no errors or warnings.

## Checked and fine

- Scope files and symbols exist: `src/app/globals.css` (body rule has no overflow-wrap), `round-view.tsx` line 153 (`aria-live` paragraph with `wrap-anywhere`), `lobby-view.tsx` line 57 (`break-all` on the room URL `<code>`), `create-room-form.tsx` line 326, and `limits.ts` (`NAME_MAX_LEN` 20, `ANSWER_MAX_LEN` 80).
- The only tests that mention `wrap-anywhere` are in `create-room-form.test.tsx` (lines 268-269). The ticket leaves that component alone, so the claim about existing tests holds.
- `e2e/room-page.spec.ts` has `expectNoHorizontalOverflow` as described.
- The LESSONS.md entry named under On merge exists, and its Retire-when matches this change.
- No stale docs: `README.md`, `AGENTS.md`, `CLAUDE.md`, and `docs` have no mention of `wrap-anywhere`, `word-break`, or `overflow-wrap`.
- Items 3-12 and 14-17 raise no gap. There are no open questions, no dependencies, and no unverified assumptions. LOC is small, and the Risk of standard is fair because there are no `criticalPaths`.

## Notes

- A name of `NAME_MAX_LEN` (20) unbroken characters is about 200 px wide, so it probably fits at 375 px even without the fix. The 80-character answer is what can overflow. This is harmless, since criterion 1 only needs one view to fail.
- Criterion 2's computed `word-break: normal` check already holds at base. It only guards against someone adding `break-all`. That is fine as a regression guard, but it does not show that ordinary words break only at spaces.
- `overflow-wrap: anywhere` also lowers min-content width for flex and grid items, so "alters no visible behavior" is not strictly true. The spec's overflow check covers the three views named.

## Spec gaps

- Type - Scope changes rendered output (long tokens now wrap on every page, and the implementer must fix any element that still overflows), and the ticket is standalone (Milestone none) and corrects wrong behavior (375 px horizontal scroll), yet it is typed Chore - a Chore may not change rendered output, so the implementer or reviewer cannot tell whether the change is allowed - retype it as Bug (the new e2e spec is then the regression test, and on a Bug one mutation reproduces the base's behavior, which criterion 1's declaration-removal mutation already does).
- Acceptance criteria 1 and Scope (round view) - the round view is asserted on "the answer or its `-> ` suggestion line", but nothing says which one the round shows or how to get it. The suggestion line appears only when the typed token is a close match to an accepted answer, and before reveal the round may not show the submitted answer at all. The implementer must guess which element carries the 80-character token and how to reach it - name the round-view element or state under test (for example the suggestion line, which needs an accepted answer that is itself an `ANSWER_MAX_LEN` token so the typed entry is close to it), and state that the overflow check runs while the round is open and the answer is not yet revealed.

## Verdict

verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=0
