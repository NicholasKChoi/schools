# SCH-041 spec gate 3

Ticket: `tickets/SCH-041-submit-time-correction.md` (risk high, M3, depends on SCH-040, a `draft` row with no branch).
Read at `origin/main` (8f6681c), with SCH-040's end state taken from its ticket.
`git fetch` printed one non-fatal "unable to update local ref" for `origin/code-factory-state`; `origin/main` is current.
`code-repo.sh` printed `/home/choin/git/schools`. `ticket-lint.py` printed no errors and no warnings.

## Verdict: NEEDS_SPEC

Two gaps remain, both `mechanical`. Everything else checked out.

## Gaps

1. **Acceptance criteria, `suggestEntry` table (item 2: testable criteria)**. `mechanical`.
   - The row reads "a prompt with no `answers`, and an entry with no `aliases` key, give `null` or work as names only without error". It has an "or", so it states no expected value. `Prompt.answers` is a required array at base (`types.ts` line 4), so "no `answers`" can only mean `answers: []`.
   - An implementer or reviewer cannot tell which result the test must assert.
   - Fix: state the rule.
     - `answers: []` gives `null` for any text.
     - An entry without an `aliases` key matches by its name only: an exact name gives `null`, and a close typo of the name gives the name.

2. **Acceptance criteria, boundary criterion (item 16: untested hotspot)**. `mechanical`.
   - The second half of the `server-only-boundary.test.ts` criterion says "the client and `AnswerForm` only render the entry the server returned and compare nothing themselves". Only a reviewer reading the diff can meet it.
   - The risk is concrete: the "One server-side matching function" invariant breaks if the form normalizes or fuzzy-compares the typed text. For example, it could keep the suggestion after a case-only edit, or rebuild `to` instead of sending the server's string.
   - Fix: replace that clause with a test case in the `AnswerForm` criterion.
     - Edit the typed text by a change that normalizes away (a case-only change, or an added trailing space or punctuation) after a suggestion. The `<from> -> <to>` line disappears, and the next Submit sends the edited text, not `to`.
     - With a suggestion whose `to` differs from `from` only in case or spacing, Submit sends the server's `to` string unchanged.
     - A mutation that compares `normalizeAnswer(text)` to `normalizeAnswer(from)` fails the first case.
   - Scope already states "any change to the text" and "text still equal to `from`".

## Checks that passed

- **Item 1, grounded scope.**
  - `submitAnswer` and the unexported `loadPrompt(deps, roomId, index)` exist in `service.ts`. `loadPrompt` throws `internal` when `getPrompt` returns null.
  - The `AnswerForm` and `RoundPanel` `send` prop shape, the `api.ts` `submitAnswer`, and `answer/route.ts` match the ticket's description.
  - `suggest.ts` is new, as the ticket says.
  - The `api.test.ts` "answer returns 200" test and the `calls` rows "submitAnswer (player)" and "(host)" exist.
  - `round-view.test.tsx` mocks `@/lib/client/api` with only `{submitAnswer, skipPrompt, endGame}`, and its `pending()` helper is typed `ApiResult<RoomView>`.
  - `room-screen.test.tsx` mocks `@/lib/client/api` with an explicit factory that lacks `isAnswerSuggestion`.
  - `room-rejoin.test.tsx` uses `importOriginal`, so it is unaffected. No other test file renders `RoundView` or `RoomScreen`.
- **Item 2, tests the change touches.**
  - I searched `src/` and `e2e/` for `submitAnswer` callers.
    - In `service.test.ts`, the `answer` helper (line 614), the `say` helper (line 1880), the direct `check(await submitAnswer(...))` at line 1325, and the `own.phase` / `own.round` reads at lines 1108-1118 all read the new union. The ticket's "every helper or test that reads the RoomView" rule covers them.
    - `api.test.ts` and `store/*` tests need no change.
  - The ticket's claim that no existing answer text is an alias or close to a test prompt's entries holds. The test entries are `New York`, `California`, `Mango` and `Papaya`, and the texts used (`Ohio`, `Idaho`, `Pizza`, `Tacos`, `Apple`, `Banana`, `Cherry`, `Dog`, `a0`, `b0`, player ids and similar) are not within `maxEdits` of them.
  - `server-only-boundary.test.ts` holds a plain list, so adding `suggest` is safe.
  - Criteria are behavioral and carry no stale counts or lists.
- **Items 3 and 8, open questions and decisions.**
  - The ticket has no open question.
  - It agrees with the M3 design: the four rules, the empty-name exclusion, the order of steps, the already-answered case, and the Answer form rules.
  - The INVARIANTS.md "Prompts stay hidden" exception for this feature is already written.
- **Item 4, invariants.** The four listed invariants match the paths touched, and no criterion contradicts them.
- **Item 5, contracts.** `AnswerSuggestion`, `SubmitAnswerResult`, `suggestEntry`, `isAnswerSuggestion` and the `suggestion` state shape match the design's Types, Caller tables and Answer form rules. The SCH-040 end state (`AcceptedAnswer`, `fuzzy.ts` exports) matches SCH-040's ticket.
- **Item 6, size.** The 125-line estimate is within the limit. The dependency is stated.
- **Item 7, diagrams.** The diagram is present and consistent with Scope.
- **Item 9, On merge.** `none` is valid.
- **Item 10, risk.** `high` is right: an invariant exception, a changed API result contract, and an auth-adjacent path.
- **Item 11, docs.** README, `how-to-play.tsx`, `types.ts`, `errors.ts` and `schemas.ts` say nothing about close answers or the answer result, so none is stale.
- **Item 12, input validation.** No new input. `SubmitAnswerRequestSchema` is unchanged.
- **Item 13, correct as written.** Every name the ticket quotes from current code exists with the described behavior.
- **Item 14, throwaway work.** SCH-042 edits `buildView` and `RoundReveal`, which are disjoint from the `submitAnswer` and `types.ts` hunks here. No overlap.
- **Item 15, unverified assumptions.**
  - `none` is acceptable. Playwright exercises the browser focus behavior for real.
- **Item 16, hotspots.** Apart from gap 2, each has a failing-test criterion:
  - A write or `finalizeRound` on the suggestion path (criterion 63).
  - Rule 1 checked after rule 3, tie-break order, and the empty-name target (criterion 62).
  - The prompt loaded before the earlier checks (criterion 65).
  - A leak of other entry names or aliases (criterion 67).
  - An unauthenticated request learning a suggestion (criterion 68).
  - The second Submit resending the typed text (criterion 70).
- **Item 17, rule exceptions.** None added.

## Notes (non-blocking)

- **E2e second case.** It must use a fresh room or a fresh player, since the first case stores an answer and replaces the form with `Your answer: Krillin`. Say "separate test" in the ticket.
- **Auth ordering row.** Criterion 68's "as before" could name the row: no credentials plus close text gives `unauthorized` with no `suggestion` key.
- **Unmounted-result branch.** In `AnswerForm`'s `!mounted.current` branch, a suggestion result takes the `result.ok` path and calls `refresh()`. This is harmless, but the ticket could say a suggestion on an unmounted form does nothing.
- **Stale PROJECT.md open question.** It says "TODO: fuzzy-match heuristic and threshold (M2)". The approved M3 design settles it (`maxEdits`), so the manager can retire the line.
- **CONTEXT.md.** After merge, add `suggest.ts`, `fuzzy.ts` and the new types to the Key surfaces list.
