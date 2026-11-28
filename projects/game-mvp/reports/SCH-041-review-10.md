# SCH-041 review 10

- Ticket: SCH-041 (Feature, risk high), Re-spec 3
- Branch: `sch-041-submit-time-correction`, tip `2b32345661ec5a404273d4230c30c9e0d3b6ec86` (3d96a28, 2b32345 on `origin/main` 1ad9933)
- Mode: full review (no earlier review)
- Diff: `git diff origin/main...HEAD`, 15 files, +496/-29

## Verdict: REQUEST CHANGES

## Blocking findings

1. `src/components/room/round-view.test.tsx:367-374` ("does not refresh for a suggestion that settles after unmount") - test / contract - The criterion (respec 3) says this test "asserts no `refresh()` and no `applyView` call". The test asserts only `expect(refresh).not.toHaveBeenCalled()`. A change that hands an ok result to the room hook after unmount passes the test. - Why it matters: the acceptance criterion is not met as written, and the unmounted path's `applyView` side is not covered by any test. - Direction: add `expect(applyView).not.toHaveBeenCalled();` after the `refresh` assertion. The break it fails on: in `round-view.tsx:105-108`, put `if (result.ok) { applyView(result.data as RoomView); return; }` at the top of the `!mounted.current` branch, so an ok result goes to the room state even after unmount. Precondition: `applyView` is a `vi.fn` cleared by `vi.clearAllMocks()` in `afterEach` (test file lines 63 and 138), so it starts at 0 calls. Before the break: 0 calls (passes). After: 1 call with `{ suggestion: "Krillin" }` (fails). Record that break in the implementer report's Mutation checks.

2. `src/components/room/round-view.tsx:150-152` - correctness (visible UI defect) - The new suggestion line `<p aria-live="polite" className="min-h-5 text-sm">` has no wrap rule. A typed text and an entry name are each up to `ANSWER_MAX_LEN` (80) characters, and `normalizeAnswer` joins words without spaces, so an unbroken token can be close to an entry. The inspection at 375 px showed the line overflowing the viewport: state "long-suggestion" (entry `a`x79+`b`, typed `a`x80), `document.documentElement.scrollWidth > clientWidth` (horizontal page scroll), and the screenshot shows both tokens running past the right edge of the 343 px column. At about 7.8 px per `text-sm` character, any unbroken token of 44 or more characters overflows there. At 1280 px it fits. - Why it matters: on a phone, the page scrolls sideways and the entry name is cut off at the screen edge. - Direction: add `wrap-anywhere` to the line's classes (`className="min-h-5 wrap-anywhere text-sm"`). This is the repo's existing handling of user text, at `src/components/create-room-form.tsx:205`. It breaks a token only when the token cannot fit on a line by itself, so normal answers like `krillion -> Krillin` render unchanged. No spec constraint conflicts: the ticket names no width for the line.

## Spec gaps

None.

## Acceptance criteria

| # | Criterion | Verdict | Evidence |
|---|---|---|---|
| 1 | `suggestEntry` table | pass | `suggest.test.ts`: 17 rows plus a precondition test of the distances. The rows cover: a name gives null, including a name that is also an earlier alias; an alias, with the shared-alias lower index; a typo of a name and of an alias give the name; smaller distance; equal distance goes to the lower index; nothing close; `answers: []`; no `aliases` key; an empty form is skipped; and three empty-name-entry rows. Each row fails under a break in implementer-6 M1-M15. The name-vs-alias row is waived by respec 3. |
| 2 | Suggestion stores nothing and does not finalize | pass | `service.test.ts` "returns the suggestion ... does not close the round on the last answer". It compares store/finalize call counts, listed answers, the `answering` phase, and `answeredPlayerIds` (M17, M18). `service.ts:387-388` returns before `store.submitAnswer`/`finalizeRound`. |
| 3 | The second submit stores the name; a repeat gets the same suggestion; an edit is checked again | pass | "gives the same suggestion to a repeated text..." and "checks an edited text again from scratch" (M15, M17b, M3) |
| 4 | Ordering | pass | The it.each rows round_closed, not_in_round (host, mid-round joiner), deadline, and answer_empty with the prompt missing (M19-M22). Already answered gives the suggestion, then `already_answered` (M17, M15). A missing prompt gives `internal` (M26). `service.ts:368-388` keeps the order. |
| 5 | No entries, or nothing close: stored as before | pass | it.each "stores as typed for %s" (M10, M11) |
| 6 | The suggestion reveals one name only | pass | The serialization test: suggestion body `toEqual({suggestion:"Krillin"})` and no other forms; the stored view carries no forms (M24, M24b, M24c, M25) |
| 7 | Route 200 bodies and auth | pass | `api.test.ts` "answer returns 200 with only the suggestion..." and 6 credential rows with close text that use `expectError` (exact error-only body) (M28). The route only renames `view` to `result`. |
| 8 | Client `isAnswerSuggestion` and pass-through | pass | `api.test.ts` "submitAnswer bodies" table (M29-M31) |
| 9 | `AnswerForm` behavior | pass | The `RoundView answer correction` describe covers the line text in the live region, input value, focus, enabled Submit, Submit and Enter sending `to`, edit rows, the error row, and `applyView` (M32-M43b). The inspection confirmed it in the browser: `aria-live` line "krillion -> Krillin", focus on `#answer`, Submit enabled, and the line cleared after an edit, at 375 and 1280. |
| 10 | Boundary list | pass | `server-only-boundary.test.ts:15` (M16) |
| 11 | (a)-(c) edit and verbatim cases | pass | Case-only and whitespace-only edit rows; case and spacing verbatim rows. M40 (normalized onChange compare) fails (a). The M40b send-path compare is waived by (c). |
| 12 | Unmount does nothing observable | **fail** | Blocking finding 1: the `applyView` assertion is missing |
| 13 | `e2e/answer-correction.spec.ts` | pass | Read the spec, which matches the Scope. Implementer-6 ran it alone: 2 passed at 375 px with the in-memory store. Breaks M3, M34, M36, and M37 fail it. |
| 14 | Edited tests only narrow, or follow the suggestion | pass | `service.test.ts` `answer`, `say`, and the prompt-secrecy direct call are wrapped in `storedView`. The `round-view`/`room-screen` mocks spread the actual module, and `pending()` uses the union type. `answer-aliases.spec.ts` `playRound` resends once and returns `offered`. No pre-existing expected value changed (checked in the diff). |
| 15 | `answer-aliases.spec.ts` played round | pass | Read the spec: the `nyc` tests assert `offered` `{Ben/Ann: "New York"}` and keep every reveal assertion; test 3 asserts `{}`. Implementer-9 ran it alone: 20 passed. B1 (resend deleted) fails both `nyc` tests on `expect(view.phase).toBe("revealed")`, which is the record the criterion asks for. B2-B4 cover the `offered` assertions. |
| 16 | lint, typecheck, test, build | pass | I ran them in the scratch: `npm run lint` 0 issues, `npm run typecheck` ok, `npm test` 38 files / 1349 passed / 58 skipped, `npm run build` ok |
| 17 | No invariant regressions | pass | See below |

Mutation-record check: every added test, row, and assertion in the diff has a failing break in implementer-6 (code at 3d96a28, unchanged since) or implementer-9 (the `answer-aliases.spec.ts` edits). Pre-existing tests edited only for narrowing add no checked items.

## Invariants touched

- **Prompts stay hidden until played**: holds. A player receives an entry name only as `{ suggestion }` on their own `/answer`, after `authenticate`, the round checks, and `not_in_round` (which covers the host). `buildView` is unchanged, so a stored view carries no accepted answers (serialization test).
- **One server-side matching function**: holds. Closeness is decided only in `suggest.ts` through `normalizeAnswer`/`isClose`/`editDistance`. The client's `text === suggestion.from` (`round-view.tsx:101`) checks whether the input changed, as the design's Answer form rule requires. It decides no sameness and imports no normalizer.
- **No answer shown before the reveal**: holds. The line shows only the sender's own text and the server's name.
- **Room password gates the room**: holds. `authenticate` runs first; the route test sends close text under 6 bad credentials, each gives 401 with an error-only body.
- spec-checklist "Room-state payloads ... the only entry text a player receives is the single `suggestion`": holds.

## Contract, scope, conventions

- Names match the design and the On merge surfaces: `suggestEntry`, `AnswerSuggestion`, `SubmitAnswerResult`, `isAnswerSuggestion`. The `types.ts` edits are limited to the two new types and the `RoomView` doc comment. In `service.ts`, only `submitAnswer` changed. Nothing out of scope was touched (`fuzzy.ts`, `computeReveal`, `buildRoomView`, store, Escape).
- Doc claims checked against the code. All true:
  - `RoomView` "Body of every state, advance, review, remove, skip, and end success, and of an answer success that stored the answer."
  - `AnswerSuggestion` and `SubmitAnswerResult` docs.
  - `suggestionTargets` and `suggestEntry` docs.
  - The `round-view.tsx:106` comment.
- Review checklist, Every diff: no new Next.js API use (the route only renames a variable). No new component reads request data. `round-view.tsx` ("use client") imports `@/lib/client/api`, `use-mounted`, `limits`, and types, none of them server-only. `suggest.ts` is reached only from `service.ts`.
- The Shared code section applies; `next.config.ts` is untouched. App UI (`src/app/**`): only the route rename, and normalization stays in one place.
- Tests follow the exemplars: `startSubmit`/`pending` plus a `suggested()` helper, it.each tables (`round-view.test.tsx`); `setup()`/`roundRoom` (`service.test.ts`); an it.each table (`api.test.ts`). The e2e spec follows `room-page.spec.ts` and `answer-aliases.spec.ts`, each of which defines its own `PASSWORD`/`bearer` (`answer-aliases.spec.ts:10,30`).

## UI inspection

Served the task checkout (`npm run dev -- --port 3217`, in-memory store) with `serve.sh` and ran `inspect.cjs` with the repo's Playwright (chromium 1255) at 375x800 and 1280x800. For each width it ran room creation by API, a browser join, a second player by API, and a host start by API.

| State | 375 | 1280 |
|---|---|---|
| answering (empty line) | no overflow/overlap/mid-word wraps; line `""` 20 px; Submit disabled; focus `#answer` | same |
| suggestion (`krillion`) | line "krillion -> Krillin", 14 px; Submit enabled; focus `#answer`; nothing flagged | same |
| edited (`krillio`) | line `""`; Submit enabled; nothing flagged | same |
| stored (second Submit) | "Your answer: Krillin"; nothing flagged | same |
| long suggestion (80-char tokens) | **page scrolls horizontally**; line 60 px tall with both tokens past the column (blocking finding 2). The input's own internal scroll was flagged too; that is normal input behavior. | input scroll only; line fits |

I read the 375 screenshots for "suggestion" (clean) and "long-suggestion" (overflow). The suggestion and edited states differ in the line's text only, as the design specifies; there is no distinct styling to compare. The server was stopped (`stopped: port 3217 free`).

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## Non-blocking notes

- `round-view.tsx:101,110`: the input is not disabled while a send is in flight (that was already so at the base). If the player edits during the send and a suggestion then arrives, the line shows `<sent> -> <to>` above a different input text. The next Submit sends the input text, because it no longer equals `from`, so nothing wrong is stored. The line is only stale. This matches the design's "`from` = the text sent".
- `round-view.tsx:150`: the always-rendered live region (`min-h-5`) adds 20 px plus one `gap-2` between the input and Submit in the base answering state. A live region has to exist before its content changes to be announced reliably, so this is reasonable.
- `service.test.ts:801-809`: `outcome` and `myAnswerOf` overlap with `storedView`/`expectGameError`. The duplication is small and readable, so I am not flagging it.
- Design-accepted exposure: a player can probe entry names by sending guesses, because a suggestion stores nothing. The design and the invariant exception accept this.

## Coverage

- Reviewed every file in the diff:
  - `suggest.ts`, `suggest.test.ts`
  - `service.ts`, `service.test.ts` (diff hunks plus `loadPrompt`, `expectGameError`)
  - `types.ts`
  - `answer/route.ts`, `src/app/api/rooms/api.test.ts` (with `expectError`, `credentials`, `startedRoom`)
  - `src/lib/client/api.ts`, `src/lib/client/api.test.ts`
  - `round-view.tsx` (whole component), `round-view.test.tsx`, `room-screen.test.tsx`
  - `server-only-boundary.test.ts`
  - `e2e/answer-correction.spec.ts`, `e2e/answer-aliases.spec.ts`
- Also read `fuzzy.ts`, `normalize.ts:normalizeAnswer`, and `create-room-form.tsx:205`.
- I ran no acceptance or e2e specs; I judged them from the implementer's runs and break records.
- LESSONS.md has no entries. The LSP tool was not available. `src/lib/game/service.ts:submitAnswer` callers, found by grep: the route and tests only.
