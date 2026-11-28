# SCH-041: Correct a close answer at submit time: server check and the phone's `<typed> -> <entry>` line

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M3
- **Priority**: high
- **Risk**: high
- **Invariants**: Prompts stay hidden until played; One server-side matching function; No answer shown before the reveal; Room password gates the room
- **Unverified assumptions**: none
- **LOC estimate**: 125 (`suggest.ts` 50, `submitAnswer` in `service.ts` 20, types 4, client `api.ts` 10, `AnswerForm` 40, route 1; tests and the e2e spec excluded)
- **Depends on**: SCH-040
- **On merge**: CONTEXT.md Key surfaces: add `suggest.ts` (`suggestEntry`, server-only), `fuzzy.ts` (`editDistance`, `maxEdits`, `isClose`, server-only), `AnswerSuggestion`, and `SubmitAnswerResult` (and `submitAnswer` now returns the latter)
- **Source**: M3 criterion M3.3 (`design/M3.md` Submit correction, Behavior rules "Submit" and "Answer form", Caller tables); `plans/M3-20261127.md` outline B

## Context

Today a typo or an alias of a listed answer is stored as typed, so two players who meant the same thing may not be schooled together. Before storing, the server now checks the typed text against the current prompt's entries; an alias hit or a fuzzy-close answer is not stored, the server returns the entry name, the phone shows `<typed> -> <entry name>`, and the player's second Submit stores the entry name. This is the one place a player sees an entry name, only for their own typed answer (the invariant's M3 exception is already written).

## Scope

Grounded in `origin/main` (1ad9933), where SCH-040 is integrated: `AcceptedAnswer = { text; aliases? }` (absent or empty means none), and `src/lib/game/fuzzy.ts` (server-only) exporting `editDistance`, `maxEdits`, `isClose` over `normalizeAnswer` keys. Use the design's names exactly. SCH-042 also edits `service.ts` (`buildView`) and `types.ts` (`RoundReveal`, `RoomView` fields): keep this ticket's edits there to `submitAnswer`, the two new types, and the `RoomView` doc comment below.

- `src/lib/game/suggest.ts` (new, `import "server-only"` first): `suggestEntry(prompt: Prompt, text: string): string | null`, exactly the design's four rules over `n = normalizeAnswer(text)`. Each entry's forms are its `text` then its `aliases`, normalized, empty forms skipped. An entry whose `text` normalizes to empty (for example `?!`) is never a suggestion target, since its name could not be submitted (`answer_empty`): none of its forms is matched by rules 2 or 3, while its aliases still group at the reveal through `buildAnswerIndex` (unchanged). First match wins: (1) `n` equals the normalized `text` of any entry gives `null`; (2) `n` equals a normalized alias gives the lowest-index such entry's `text`; (3) some form `f` has `isClose(n, f)` gives the `text` of the entry with the smallest `editDistance`, ties to the lowest entry index, then the name before an alias; (4) otherwise `null`.
- `src/lib/game/types.ts`: add `AnswerSuggestion = { suggestion: string }` and `SubmitAnswerResult = RoomView | AnswerSuggestion` (design Types). (respec 3) The `RoomView` doc comment says it is the body of every answer success, which becomes untrue: fix that claim only, leaving the type's fields alone.
- `src/lib/game/service.ts` `submitAnswer`: returns `Promise<SubmitAnswerResult>`. The existing checks (auth, `round_closed`, `not_in_round`, the deadline check, `answer_empty`) keep their order; after them it loads the round's prompt with the existing `loadPrompt(deps, roomId, round.index)` and calls `suggestEntry` with the request text. A non-null result returns `{ suggestion }` and does nothing else: no store write, no `finalizeRound`. A null result stores and finalizes as today. A missing prompt gives `internal` as `loadPrompt` does. Because the store write is what detects `already_answered`, a player who already answered and sends close text gets the suggestion first (design Behavior rules).
- `src/app/api/rooms/[roomId]/answer/route.ts`: returns the service result as is with 200 (the `view` variable and its type are the only change, if any).
- `src/lib/client/api.ts`: `submitAnswer` resolves to `ApiResult<SubmitAnswerResult>`; export `isAnswerSuggestion(data)`, true when `"suggestion" in data`, narrowing the union.
- `src/components/room/round-view.tsx` `AnswerForm` (and the `send` prop type in `RoundPanel`): the design's Answer form rules. State `suggestion: { from: string; to: string } | null`, set from an `AnswerSuggestion` result with `from` the text sent; while set, a line under the input shows `<from> -> <to>` in an `aria-live="polite"` region, the input keeps the typed text and keeps focus, and the Submit button is enabled again. Submit or Enter with a suggestion set and the text still equal to `from` sends `to`. Any change to the text clears the suggestion. Any error result clears it and shows the error as today. A `RoomView` result goes to `applyView` as today. Keyboard handling is otherwise unchanged (no Escape handling).
- `src/lib/game/server-only-boundary.test.ts`: add `src/lib/game/suggest` to `SERVER_ONLY_MODULES`.
- `e2e/answer-correction.spec.ts` (new), following `e2e/room-page.spec.ts` (API room creation, join through the page, 375 px viewport): a room created by API with one entry `Krillin | Kuririn`; two players are needed to start, so one joins in the browser and one by API, and the host starts by API (`/advance` from the lobby); the browser player types `krillion`, sees `krillion -> Krillin`, submits again, and the round shows `Your answer: Krillin`. A second case types the alias `Kuririn` and sees `Kuririn -> Krillin`, in a fresh room or with a fresh player, since the first case stores an answer. No change to the harness or `playwright.config.ts`.
- Tests that this change alters (a search of `src/` and `e2e/` found these; the implementer lists every test it edits):
  - Every `service.test.ts` helper or test that reads the `RoomView` returned by `submitAnswer` (the `answer` helper in `roundRoom` setup and its callers) now gets a union: narrow it with a type guard or cast in the helper (design leaves the choice to the ticket); no test's expectation changes, since none of the existing answer texts is an alias or close to an entry of the test prompts.
  - Tests that mock `@/lib/client/api` with a factory listing only some exports (`round-view.test.tsx`, `room-screen.test.tsx`) must also provide `isAnswerSuggestion` (for example by spreading the actual module), or the component fails on access. `round-view.test.tsx`'s `pending()` helper types its result as `ApiResult<RoomView>`; it follows the new union.
  - `src/lib/client/api.test.ts` pins one `calls` row per wrapper; the `submitAnswer` rows keep their request expectations and need a row or test for the suggestion body.
  - `src/app/api/rooms/api.test.ts` "answer returns 200 ..." and its error-matrix rows keep their values; add one row for a suggestion body.
  - (respec 3) Rule for any existing test, unit or e2e, that submits through `submitAnswer` or `/answer` a text that is an exact alias of, or close to, a listed entry, and expects it stored: it now gets a suggestion and stores nothing. Such a test keeps what it proves and its expected values; its submit step follows the suggestion by sending the suggested entry name once, the way a player's second Submit does. The search of `src/` and `e2e/` at 1ad9933 found one such file, `e2e/answer-aliases.spec.ts` (added by SCH-040), describe "alias matching in a played round": its `playRound` helper posts each typed text and expects the room `revealed`, and two tests send the exact alias `nyc` for entry `New York | NYC` ("an alias groups with its entry name and both players are schooled", "an alias does not group with an unrelated unlisted answer"). `playRound` follows a suggestion body by resending the suggested name and reports which players were offered which name; those two tests also assert the `nyc` sender was offered `New York`, and keep every reveal assertion they have (grouping, schooled values). The third test ("a form listed under two entries groups under the earlier entry") sends only entry names, gets no suggestion, keeps its assertions, and asserts no player was offered one; it remains the e2e case where a stored alias form (`NY`, also an earlier entry's alias) groups at the reveal. The spec's other describes ("create room API", "create form") do not submit answers and are unchanged. `match.test.ts` alias cases call the reveal directly and are unaffected.
- Docs: README and `docs/` do not describe answer submission (searched `README.md`; no `docs/` directory), so no README or docs changes; the M3 design already carries the contracts. (respec 3) The one seam comment the change makes untrue is the `RoomView` doc comment in `types.ts` (bullet above).

**Out of scope:** reveal merge suggestions (`computeReveal`, `buildRoomView`), drafting, any change to `fuzzy.ts` or `maxEdits`, a separate `/check` endpoint, persisting the suggestion, Escape handling, the create form, store changes.

## Diagrams

```mermaid
flowchart LR
  subgraph read
    A[AnswerForm: POST /answer] --> B[submitAnswer: auth, round, deadline, answer_empty]
    B --> C[loadPrompt via store.getPrompt]
    C --> D[suggestEntry]
  end
  subgraph act
    D -- entry name --> E["return { suggestion }"]
    D -- null --> F[store.submitAnswer, finalizeRound]
  end
  subgraph record
    E -- "nothing written" --> G[AnswerForm shows from -> to]
    F --> H[RoomView to applyView]
    G -- "Submit with to" --> A
  end
```

## Acceptance criteria

- [ ] `suggestEntry` table, one row per case: typed text equal (after normalization) to an entry name gives `null`, including when the same form is also an alias of an earlier entry; a normalized alias gives that entry's `text`, and when two entries share the alias the lower index wins; a close typo of a name gives that name; a close typo of an alias gives the entry's `text`, not the alias; of two close entries the one with the smaller `editDistance` wins; at equal distance the lower entry index wins; (respec 3) the "name before an alias" tie at equal distance and index needs no row, since both forms belong to one entry and the result is that entry's `text` either way; text with nothing close gives `null`; (respec 2) a prompt with `answers: []` gives `null` for any text, and an entry without an `aliases` key matches by its name only (alias rules never fire for it); an entry form that normalizes to empty is skipped; (respec 1) an entry whose name normalizes to empty is never a target: typing one of its aliases exactly, or a close typo of it, gives `null` (submitted as typed, no suggestion), while another entry that is close still gets its suggestion. A test fails if such an entry's name is returned as a suggestion, and if rule 1 is checked after rule 3 (a listed name would be "corrected" to a neighbor), and if the tie-breaks are reversed.
- [ ] `submitAnswer` with a suggestion: for a prompt entry `Krillin | Kuririn`, text `krillion` returns `{ suggestion: "Krillin" }`, stores no answer (the store's listed answers are unchanged and the player is not in `answeredPlayerIds`), and runs no `finalizeRound` (the phase stays `answering` even when it was the last player's expected answer). A test fails if the suggestion path writes to the store or finalizes.
- [ ] The second `submitAnswer` with the entry name stores it and returns a `RoomView` whose `myAnswer` is the entry name; the stored value is the entry name, not the typed text. Re-sending the same typed text twice gives the same suggestion both times and stores nothing. Editing the text and submitting checks again from scratch.
- [ ] Ordering: `answer_empty` for text with no letters or digits, `round_closed`, `not_in_round`, and the deadline check all still happen before the prompt is loaded and win over a suggestion; a player who already answered and sends close text gets the suggestion, and then `already_answered` when sending the entry name; a missing prompt gives `internal` (the store returns null for it). A test per ordering case fails if the prompt check is moved before it.
- [ ] A prompt with no entries, or text not close to any form, stores exactly as before (a `RoomView` result).
- [ ] The suggestion reveals only the one entry name for the sender's own text: the `{ suggestion }` body has no other key and no list, and a `RoomView` returned after a store never carries accepted answers (a test serializes both bodies and checks other entry names and aliases are absent).
- [ ] The answer route returns 200 with the suggestion body for a close answer and with a `RoomView` otherwise, authorized as today (respec 2) (a request with no credentials and close text gives `unauthorized` with no `suggestion` key; wrong credentials fail as before and learn no suggestion).
- [ ] Client `api.ts`: `isAnswerSuggestion` is true for `{ suggestion }` and false for a `RoomView`; `submitAnswer` passes the 200 body through for both shapes.
- [ ] `AnswerForm`: after a suggestion result the line `<typed> -> <entry>` is visible in an `aria-live="polite"` region (the rendered text is asserted), the input still holds the typed text and has focus, and Submit is enabled; Submit with the text unchanged sends the entry name (the mocked `submitAnswer` receives `to`, not the typed text); Enter does the same; any edit of the text removes the line, and the next Submit sends the edited text; an error result removes the line and shows its message as today; a `RoomView` result goes to `applyView`. A test fails if the second Submit resends the typed text, and if an edit leaves the line.
- [ ] `server-only-boundary.test.ts` lists `src/lib/game/suggest` and fails when `import "server-only"` is removed from `suggest.ts`.
- [ ] (respec 2) `AnswerForm` tests: (a) after a suggestion, a case-only edit and a whitespace-only edit each clear the line, and the next Submit sends the edited text; (b) Submit sends the server's `to` string verbatim even when it differs from `from` only in case or spacing; (c) (respec 3) a mutation that compares `normalizeAnswer(text)` to `normalizeAnswer(from)` instead of the raw text, applied where the component decides an edit clears the suggestion, must fail case (a); when the send path also compares text to `from`, that comparison is reached only with the text unchanged, so a mutation there alone need not fail a test.
- [ ] (respec 3) A suggestion result that arrives after `AnswerForm` has unmounted does nothing observable: a test unmounts before resolving the send and asserts no `refresh()` and no `applyView` call. React gives no signal for a state set after unmount, so the test does not assert one.
- [ ] `e2e/answer-correction.spec.ts` passes against the in-memory store at 375 px: typing `krillion` shows `krillion -> Krillin`, the second Submit shows `Your answer: Krillin`, and typing the alias `Kuririn` shows `Kuririn -> Krillin`; the implementer runs this file alone (common.md Processes) and records the result.
- [ ] (respec 3) Every test the type change breaks is edited only to narrow the new union, and every test the Scope rule on submitted aliases covers is edited only to follow the suggestion by sending the entry name (plus the offered-name assertions Scope adds); no pre-existing assertion changes its expected value.
- [ ] (respec 3) `e2e/answer-aliases.spec.ts` "alias matching in a played round" passes against the in-memory store: the two `nyc` tests reach `revealed` with their grouping and schooled assertions unchanged and assert the `nyc` sender was offered `New York`; the third test asserts no player was offered a name. The implementer runs this file alone (common.md Processes), records the result, and records that `playRound` without the resend step fails the two `nyc` tests on the `revealed` phase check.
- [ ] `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-27

- Underspecified: `suggestEntry` could return an entry name that normalizes to empty, which the second Submit then rejects as `answer_empty`.
- Changed: Scope and the `suggestEntry` criterion now exclude such entries as suggestion targets (design rule); the open question is deleted.
- Existing branch work: none yet; the rest of the ticket stands.

## Re-spec 2 - 2026-11-27

- Underspecified: an "or" in the empty-prompt row, a review-only "compares nothing" clause, and unstated cases (unauthenticated close text, a suggestion after unmount, e2e state reuse, the CONTEXT.md update).
- Changed: exact `answers: []` and no-`aliases` rules; `AnswerForm` test cases (a)-(c) with the normalize mutation; auth-ordering and unmount criteria; e2e fresh room; On merge lists the CONTEXT.md surfaces.
- Existing branch work: none yet; the rest of the ticket stands.

## Re-spec 3 - 2026-11-27

- Underspecified: grounding predated SCH-040's `e2e/answer-aliases.spec.ts`, whose two exact-alias (`nyc`) tests now get a suggestion and never reach the reveal; the `RoomView` doc comment becomes untrue; three criteria asked for unobservable checks (name-vs-alias tie row, normalize mutation in the send path, state set after unmount).
- Changed: grounding moved to 1ad9933; a Scope rule and criterion for tests that submit an alias or close text (`playRound` resends the suggested name, offered-name assertions added, reveal assertions kept); `RoomView` comment fix; the three criteria reworded to their observable parts.
- Existing branch work: commit 3d96a281 stands as is; rework adds the `answer-aliases.spec.ts` edit and run and the `RoomView` comment fix.

## Rework 1 - 2026-11-27 (review)

Findings (reports/SCH-041-review-10.md, tip 2b32345):
- src/components/room/round-view.test.tsx:367-374: the unmount test asserts only that `refresh` is not called; the Re-spec 3 criterion also requires no `applyView` call.
- src/components/room/round-view.tsx:150: the suggestion line has no wrap rule; 80-character unbroken answers (ANSWER_MAX_LEN) make the page scroll sideways at 375 px.

Required fixes:
- [ ] Add `expect(applyView).not.toHaveBeenCalled();` to the unmount test, with a recorded failing break: in round-view.tsx:105-108 put `if (result.ok) { applyView(result.data as RoomView); return; }` at the top of the `!mounted.current` branch.
- [ ] Add `wrap-anywhere` to the suggestion line's classes (as create-room-form.tsx:205 does for user text); normal answers render the same.
