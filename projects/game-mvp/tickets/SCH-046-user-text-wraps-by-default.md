# SCH-046: Wrap user-entered text by default and cover the lobby, round, and reveal at 375 px

- **Type**: Bug
- **Component**: web-app
- **Milestone**: none
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played (their `Paths:` match the touched globs; this change moves no data, adds no view, and changes no matching or access rule)
- **Unverified assumptions**: none
- **LOC estimate**: 5 (business logic: one CSS declaration in `src/app/globals.css`, one class dropped in `round-view.tsx`; the new e2e spec is test code)
- **Depends on**: none
- **On merge**: LESSONS.md: delete the entry "An element that renders user-entered text ... wraps a long unbroken token with `wrap-anywhere`" (its Retire when is this merge)
- **Source**: BACKLOG.md item, retro 2026-11-28 standard pattern 1 (evidence: SCH-035, SCH-040 rework 1 and re-spec 2, SCH-041 rework 1)

## Context

At 375 px a long unbroken player name or answer pushes the room page wider than the screen, so the page scrolls sideways; for example the round's "Your answer: ..." line after a player submits an `ANSWER_MAX_LEN` token. Four tickets shipped or nearly shipped this because each element that renders user-entered text had to remember its own `wrap-anywhere` class.

### Cause

`src/app/globals.css`: the `body` rule sets no `overflow-wrap`, so every element inherits `normal` and an unbroken token cannot break; only elements carrying a per-element class wrap (`round-view.tsx` `AnswerForm`'s suggestion paragraph, `create-room-form.tsx`'s `errorText` paragraph). Elements without the class, such as `RoundPanel`'s "Your answer" paragraph, overflow; the name and answer spans in `reveal-view.tsx` carry no wrap class either. No test caught it: the only 375 px overflow check, `e2e/room-page.spec.ts`, joins with a short name and stops at the lobby, no e2e spec plays a round or reveal with limit-length text, and jsdom unit tests do not lay out CSS.

Docs: none, `Document that the room screens fit a 375 px phone screen without horizontal scroll`

## Scope

- `src/app/globals.css`: the `body` rule gets `overflow-wrap: anywhere`, so every descendant inherits it. Ordinary words must still break only at spaces: `anywhere` breaks a token only when it would not fit on its own line, and no `word-break: break-all` is introduced.
- `src/components/room/round-view.tsx`: the suggestion paragraph in `AnswerForm` (the `aria-live="polite"` `<p>` that shows `from -> to`) drops its now-redundant `wrap-anywhere` class. No test asserts that class (searched `src/**/*.test.tsx` and `e2e/`).
- `src/components/room/lobby-view.tsx`: keep `break-all` on the room URL `<code>`; a URL has no word boundaries and `break-all` is right there.
- `src/components/create-room-form.tsx` is not changed. Its `errorText` paragraph keeps `wrap-anywhere` because the unit test "shows a different message for an alias or name that is too long" in `create-room-form.test.tsx` asserts that class (a jsdom test cannot evaluate `globals.css`, so the class is that test's only handle on the wrap). `e2e/answer-aliases.spec.ts` ("wraps a long unbroken entry name in the error ...") already proves that paragraph wraps in a browser.
- New e2e spec `e2e/long-text-wrap.spec.ts` (name is an example), the regression test, at the harness's 375 px viewport, following the helper style of `e2e/room-page.spec.ts` (`expectNoHorizontalOverflow`: `documentElement.scrollWidth <= clientWidth`, and `clientWidth` equals the viewport width so the check cannot pass on a wide page) and the room setup of `e2e/answer-correction.spec.ts` (`startedRoom`: the browser player joins through the page, a second player joins by API, the host starts the round by API). Import `NAME_MAX_LEN` and `ANSWER_MAX_LEN` from `src/lib/game/limits.ts` instead of writing the numbers (the backlog's "80-character name" is the answer limit; a name is capped far lower). The flow and the state each view is checked in:
  - Room: created through `/api/rooms` with one prompt whose accepted answer is an unbroken token (letters only, no spaces) of exactly `ANSWER_MAX_LEN` characters.
  - Lobby: the browser player joins with an unbroken name of exactly `NAME_MAX_LEN` characters; checked once the name shows in the player list.
  - Round, suggestion line: with the round open and no answer revealed, the browser player types the accepted token with one character substituted (a close match under `src/lib/game/fuzzy.ts` `isClose`) and presses Submit; checked once `AnswerForm`'s suggestion paragraph shows `<typed> -> <accepted token>`. That submit stores nothing.
  - Round, own answer line: the player presses Submit again, which stores the accepted token; checked once `RoundPanel`'s "Your answer: <token>" paragraph shows, while the second player has not answered, so the round is still open and the reveal has not happened.
  - Reveal: the second player answers by API; once every player has answered the room reaches `revealed`, and the check runs once the reveal shows the browser player's name and the accepted token in its entries.
  When a view shows an overflow the body rule does not fix (an element with `white-space: nowrap`, or `min-width` on a flex or grid child), fix that element in this ticket and name it in the report.
- Existing tests: none depends on the change (searched `src/**/*.test.tsx` and `e2e/` for `wrap-anywhere`, `break-all`, `overflow-wrap`, `word-break`, and the suggestion paragraph); the only class assertion is the `create-room-form.test.tsx` one above, on a file this ticket leaves alone.
- Docs and comments made untrue: none found (searched `README.md`, `AGENTS.md`, `src/**` comments, and the milestone designs for `wrap-anywhere`, `break-all`, `overflow-wrap`, `375`, `horizontal`; the only mentions are the classes above and the LESSONS.md entry handled under On merge).
- Acceptance specs run through `bash /home/choin/git/code-factory/scripts/run.sh <dir> "<command>"` with `commands.acceptanceSetup` first, so the sandboxed npm and Playwright caches are redirected.

**Out of scope:** `create-room-form.tsx` and its unit test (see above; a follow-up may drop `errorText`'s class and replace the unit assertion with the e2e check), the room URL's `break-all`, `summary-view.tsx`'s deliberate `nowrap` score cells, any change to limits or fuzzy thresholds, and views other than lobby, round, and reveal.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] (respec 1) In a browser at 375 px, with a `NAME_MAX_LEN` unbroken player name and an `ANSWER_MAX_LEN` unbroken accepted answer, the new spec asserts no horizontal scroll separately in each state Scope names: the lobby with the name listed, the open round showing the suggestion line, the open round showing the player's own stored answer before the reveal, and the reveal showing the name and answer. Before each overflow check the spec asserts the long text is visible in that state, so the check cannot pass on a view that does not show it.
- [ ] (respec 1) The spec is a regression test that fails at the base: run against the base `globals.css` (no `overflow-wrap` declaration), it fails on at least one state, and the implementer's report names which. Deleting the declaration on the branch is the mutation that reproduces the base.
- [ ] (respec 1) The wrap comes from the page default, not a per-element class: the spec asserts the computed `overflow-wrap` of the round's own-answer paragraph and of the suggestion paragraph is `anywhere` (neither carries a wrap class after the change) and their computed `word-break` is `normal`, so ordinary words are not split. The `overflow-wrap` assertion fails with the `globals.css` declaration removed.
- [ ] The room URL in the lobby still wraps without horizontal scroll at 375 px (the existing `room-page.spec.ts` lobby test keeps passing unchanged).
- [ ] Pre-existing unit and e2e tests keep their assertions; the change edits no existing assertion.
- [ ] `npm run lint`, `npm run typecheck`, and `npm test` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-28

- Underspecified: the ticket was typed Chore though it fixes a visible 375 px horizontal scroll, and the round view's assertion named "the answer or its suggestion line" without the state that shows either.
- Changed: retyped to Bug with a Cause subsection and a `Docs:` line; Scope now names each checked state (lobby, suggestion line from a one-character typo of an `ANSWER_MAX_LEN` accepted answer, own stored answer while the round is still open, reveal); criteria 1-3 rewritten, with the regression-at-base criterion split out and the computed-style check moved to `overflow-wrap` on both round paragraphs.
- No branch work exists yet.

## Rework 1 - 2026-11-28 (review)

Bounced at tip 62af4aec456a42935a56fe5ee7fb7f8be77c1389 (review REQUEST_CHANGES, not text-only; no other gate had run).

### Findings

- `e2e/long-text-wrap.spec.ts:76`: the mutation record for the reveal-state overflow check is stale. It says ":18, called from :75", but the `const group` locator line was added after it was recorded, so the call is now at :76 and no current break covers that check.

### Required fixes

- [ ] e2e/long-text-wrap.spec.ts:76 - Re-run the mutation break for the reveal-state overflow check (the reveal heading `<h3>` `wrap-normal` break) against the current tip, confirm it fails on the `expectNoHorizontalOverflow` call at :76 (the helper at :18), and record it in the new implementer report as `:18` called from `:76`. Change code only if that break no longer fails.
