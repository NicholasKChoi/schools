# SCH-028 implementer report 5

Ticket: SCH-028. Branch: `sch-028-reveal-review-controls` (base origin/main, 1121213; SCH-025 already in it: `reviewRound`, `ReviewOp`, `RevealEntry.rejected/merged` exist).
Tip SHA: a1fa2374e0e4c045d24aed10259fcf24641150a2
Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-028-reveal-review-controls
Status: needs_review

## Files touched
- `src/components/room/review-controls.tsx` (new): `HostReview` (keyed by round index; selection set, busy, inline error, `document` Escape listener, pruning of vanished groups, shared request handling with the `useMounted` guard, the Merge button and alert), `SelectToggle`, `ReviewButton`.
- `src/components/room/reveal-view.tsx`: `sameRun` puts every rejected entry in one run; split into `RejectedSection`, `SchooledSection`, `UnschooledRow`, `EntryRun`, `EntryList`; controls rendered only for host + `revealed` + round non-null; no answer comparison or reordering; imports only types from game modules.
- `src/components/room/reveal-view.test.tsx`: edits to existing tests plus new describe blocks (rejected section, review controls).

## Tests
`npm test`: 34 files passed, 957 passed / 58 skipped (pre-existing skips). reveal-view.test.tsx: 39+ tests, all passing. Invariants encoded: the client sends group numbers and player ids as given; Merge needs 2+ selected groups; Split only on `merged`; Reject only on answered non-rejected names; Undo only on rejected names; controls gated on host and revealed; in-flight disables every control; per-code result handling; `network_error` shows the client text and keeps the selection; vanished groups dropped; Escape on `document`; round change resets; Next prompt not disabled by a review request. The existing import test (server-only throwing) is unchanged and covers the new file since `reveal-view` imports it.
No acceptance spec added or edited (no harness).

## Pre-existing tests edited (Scope names them)
- `reveal-view.test.tsx` mock factory: added `reviewRound`.
- `RevealView role` table: columns now `next`/`buttons`; revealed-host row asserts the "Next prompt" button by name; player and ended rows still assert no button. Test name unchanged.
- `sectionNames` helper now reads each `li`'s first element child (the name); new `unschooledRows` helper reads name + answer elements. "renders one section per schooled group...", "renders an unschooled entry...", "shows each group's server phrase once..." keep their expected values (`["Zoe","Ann"]`, `"MiaPizza"`, `"BobPIZZA"`, `not.toMatch(/tacos|Taco/)`), still on the host view. Row reads dropped `.slice(1, 3)` because the helper selects only unschooled rows (same values).
- `makeView` gained an optional `roundIndex` param (default 1). `room-screen.test.tsx` not edited: no test there reaches a control and the suite passes (its mock factory is lacking `reviewRound` but it is never called).

## Doc claims
No docs. Comments added: `reveal-view.tsx:groupRuns` doc ("...or that are all rejected, keeping the server's order") true per `sameRun`.

## Pinned outputs
None.

## Mutation checks
Run in the `mutate-SCH-028` scratch (task branch tip, `npm ci` run in it); `tree-record.sh` on the task checkout before and after: empty status, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match). After each break `git checkout -- <file>` and `git diff --exit-code` passed; scratch removed. Each break failed the named test(s) on its own assertion:
- reveal-view.tsx `sameRun` rejected line removed; and the rejected-alternative (group-equality only): "renders every rejected entry as one section..." host and player.
- review-controls.tsx `selected.size < 2` -> `< 1`: Merge enabled-at-one tests; `busy ||` dropped from Merge: in-flight test; groups duplicated: merge-op test and drop test.
- `first.merged &&` -> `true &&`: gating test (Split names list). `entry.answer === null` guard removed: gating test (Reject Eve shows).
- Reject / Undo fixed ids: the per-target rows Ann, Mia, Rex fail (Zoe/Ray rows pass for the fixed id by design; each id differs per row).
- Toggle and review button `disabled={false}`: in-flight test. Send `roundIndex: 0`: every op row and "sends the round's index".
- Success, stale, invalid not clearing selection; invalid not refreshing; stale not refreshing; other code clearing selection: the result-table row for that code (and in-flight/round-reset tests).
- `network_error` shows result message; `network_error` refreshes and clears: network_error test. Error not cleared at request start: "clears the error when the next request starts".
- Pruning disabled: "drops a selected group...". Escape key changed: Escape test; listener removal dropped: unmount test; `key` on `ReviewState` removed: round reset test.
- Toggle add-only: deselect test; toggle shown on no-answer section / unschooled guard dropped: gating names list and others.
- `<del>` -> `span`, marker removed, phrase per name, phrase dropped, phrase placeholder, "Rejected" heading always on a no-answer section, controls in `ended`: the rejected-section tests, phrase tests, gating and role rows.
- The `if (busy) return;` guard in `send` was unreachable through tests (every button is disabled while busy, so a click cannot reach it); I deleted it rather than keep an untestable line.
Not mutated: the Rejected-section name check in the player-view row is covered by the same test as the host row; "keeps Next prompt enabled" (no code to break: Next prompt has no relation to review state).

## Build, lint, codegen
`npm run lint` and `npm run typecheck`: zero issues. `npm run build`: compiled. `npm test`: above. No codegen configured; no acceptance harness.

## Invariant check
One server-side matching function: no comparison, normalization or reorder of answers in the client; `groupRuns` only checks `rejected`, `answer === null` and `group` equality as before. No answer before reveal / prompts hidden / password: no change to data fetched. Controls only render in `revealed`.

## Unverified assumptions
No additions. The ticket's existing assumption (missing route 404 becomes `network_error`) is faked by mocking `reviewRound` to resolve `network_error`.

## Out-of-scope findings
- `src/components/room/host-controls.tsx:AdvanceButton` and the new `HostReview.send` duplicate the unmounted-result handling; not worth extraction here.
- The Merge button and alert render after the entry list and before Next prompt; layout polish left open.
