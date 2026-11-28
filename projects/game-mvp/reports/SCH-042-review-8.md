# SCH-042 review (8)

- Branch: `sch-042-reveal-merge-suggestions`, tip `b101777e341e346cdb4ef4ad78ddb546f11652d0` (one commit), base `origin/main`.
- Mode: full review (first review of this ticket).
- Scratch: `worktrees/review-sch-042-reveal-merge-suggestions`, removed at the end.

## Verdict: REQUEST CHANGES

## Blocking findings

1. `src/components/room/merge-suggestions.tsx:36-44` - convention - The suggestion's Merge button is a hand-written copy of the repo's shared `ReviewButton` (`src/components/room/review-controls.tsx:147-169`). That helper is a `<button type="button" className={BUTTON_CLASS} aria-label={label} disabled={review.busy} onClick={() => review.send(op)}>{text}</button>`, and `reveal-view.tsx` uses it for every other review-op button (Undo at `reveal-view.tsx:56`, Reject at `:72`, Split at `:96`). Why it matters: a later change to how review-op buttons behave (busy handling, styling, a pending indicator) would reach every review button except this one. A maintainer would ask for the helper. Direction: render the Merge button as `<ReviewButton review={review} op={{ type: "merge", groups: [...suggestion.groups] }} text="Merge" label={`Merge ${pair}`} />`. Ignore is not a review op, so it stays a plain button with `BUTTON_CLASS`, and that export stays. Re-run the mutation breaks C1, C1b, C2, C4, C4b, C10, V5 and V7 against the new code and record them.

2. `src/components/room/reveal-view.test.tsx:580` - test - The precondition assertion of "keeps the review control lists free of suggestion buttons" (`expect(screen.queryByRole("button", { name: "Ignore cake and Pizza" })).not.toBeNull()`) has no failing break anywhere in the implementer's mutation record. V5 mentions the precondition only to say that it uses the Ignore button. V3 (not rendered for the host) is recorded as failing only `:561`. Why it matters: every assertion a test adds needs a break that fails it on its own check. Without that record, nothing shows that this guard can fail, and the guard is what makes the `controlButtons` list check meaningful. Direction: in the next implementer report, record a break that fails `:580` on its own check. One option is MergeSuggestions not rendered in `HostReview`'s children (V3), run against `reveal-view.test.tsx`; the precondition goes from finding the button to null. Another is the Ignore `aria-label` set to a bare "Ignore". If no break fails it, delete the assertion.

## Spec gaps

None.

## Acceptance criteria

- `computeReveal` pairs two close unlisted groups with `a < b` and display texts in order: **pass**. `match.ts:closePairs`; row "two close unlisted groups" (Krillion!/KRILLIN gives `[0,1]` with "krillion", "krillin"); breaks M3 and M5.
- Each pair once, sorted, with mutually close and interleaved groups: **pass**. `slice(i + 1)` over `unlisted` in group order. The interleaved row's data puts sort-by-second in a different order; breaks M3, M4 and M2.
- A listed group is never paired, and answers that normalize to the same text are one group: **pass**. `heads.push({ listed: index.has(normalized) ... })` matches `answerKey`'s `a:` test exactly (`index.get(normalized)`). Name and alias rows; breaks M1 and M2.
- Groups, `schooled`, headings, phrases and order unchanged, and no key without a pair: **pass**. `...(suggestions.length > 0 && { suggestions })`. The "leaves groups ..." test with its precondition; breaks M6, M7 and M7b.
- Host and revealed get the pair, while a player and the host in `ended` get no key even when the given reveal carries pairs: **pass**. `viewReveal` deletes the key on a copy, and `hostSuggestions` checks role and phase. Rows for the player and `ended`; break R4 is the "filter skipped" alternative.
- Merged pair dropped (cluster of 2 or 3+), wholly rejected group dropped, partially rejected kept, other-round review ignored, membership from the raw reveal: **pass**. Rows in `rules.test.ts` "buildRoomView suggestions"; breaks R5 to R10. The renumbering row has its own precondition test (S2).
- No mutation, and no key (not an empty list) when nothing is left: **pass**. `{ ...input.reveal }` plus `delete`; breaks R11 and R12.
- Service: the host view has the stored pair, the player view does not, a merge drops it, a reveal stored without the field gives none, and the pair survives a renumbering merge of other groups: **pass**. `service.ts:264 rawReveal: raw`; three tests in "reveal merge suggestions"; break S1 (reviewed reveal as `rawReveal`) fails the renumber test.
- `MergeSuggestions` shows both answers, Merge sends `{type:"merge",groups}` with raw numbers, Ignore hides one row and sends nothing and stays hidden across a same-round re-render, and empty or absent renders nothing: **pass**. Breaks C1, C1b, C5 to C9, C11 and C13.
- (respec 1) Busy disables every Merge, and Ignore stays enabled and still works: **pass**. `disabled={review.busy}` on Merge only; breaks C3, C4, C4b and C12.
- (respec 1) Accessible names hold both answers: **pass**. `aria-label={`Merge ${pair}`}` and `Ignore ${pair}`; break C2.
- (respec 2) The Ignore set is local and reset by the `HostReview` remount: **pass**. `useState` in `MergeSuggestions`, mounted inside `HostReview`'s children, which `ReviewState key={roundIndex}` remounts. Cross-round `RevealView` test; break V4 is the hoisted alternative.
- (respec 1) The `controlButtons` lists are unchanged and suggestion buttons are excluded: **pass**. The pattern is narrowed to `Merge$` (allowed by the ticket's rule), and the existing lists are unchanged; break V5. The precondition's missing break is finding 2.
- `RevealView` renders the list above the review controls for host+revealed only: **pass**. Breaks V1, V2, V3 and V6. The UI inspection confirms the placement.
- Pre-existing tests keep their assertions except under Scope's rule, and edits are listed: **pass**. Only the `viewInput` builder (`rawReveal`) and the `controlButtons` pattern changed, both named by the ticket's rules and listed in the report.
- lint, typecheck, test, build pass: **pass** for lint and typecheck, which I ran (clean), and for unit tests of the five touched files, which I ran (431 passed). `npm test` (full) and `npm run build` are **unverified** by me; the implementer's report records both passing.
- No INVARIANTS.md regressions: **pass** (below).

## Invariants touched

- **One server-side matching function**: holds. Closeness is computed only in `match.ts` (server-only) via `fuzzy.ts:isClose`, and it adds no grouping decision: `groupByKey` and `schooled` are untouched, and M7 and M7b fail the tests. The client keys Ignore by group numbers only (`pairKey`) and compares no answers. Merge goes through the existing op and `nextReview`'s raw-group validation (`requireRawGroup`).
- **No answer shown before the reveal**: holds. Pairs exist only in a stored reveal and reach a view only in `revealed` for the host.
- **Room password gates the room**: holds. There is no new route or read path, and the data travels on the authorized `buildView`.
- **Prompts stay hidden until played**: holds. Pairs contain only unlisted player answers (listed groups are excluded), and players never receive them (`hostSuggestions` role check; rules and service tests).

## Contract checks

- Names match `design/M3.md` Types and Caller tables: `MergeSuggestion`, `RoundReveal.suggestions?`, `ViewInput.rawReveal`, `merge-suggestions.tsx`/`MergeSuggestions`. The design's `answers` doc ("readableAnswer ... raw text when empty") is reworded in `types.ts` as the heading text, which is equivalent: `computeReveal` builds the heading as `readableAnswer(first) || first` on the same first member.
- spec-checklist: the Contracts, Scope, Naming and Game rules items hold. No open question is answered with a constant: the thresholds come from SCH-040's `isClose`.
- Out of scope: no submit-time change, no server merge by closeness, no persisted Ignore, no new op or route, and no acceptance spec.
- Doc claims checked against the code: `MergeSuggestion`, `RoundReveal.suggestions` (stored and view), `RoomView.reveal`, `ViewInput.reveal`/`rawReveal` (the service passes `raw`, which is null only when `reveal` is null), `hostSuggestions`, `applyReview` (it returns `raw` with no review or another round's, and otherwise builds a literal without `suggestions`), `GroupHead`, `closePairs`, `MergeSuggestions`, and the test comments. All hold.

## Mutation record check

Every added row, case and assertion maps to a failing break in `SCH-042-implementer-7.md`, except `reveal-view.test.tsx:580` (finding 2).

## Linter

`npm run lint && npm run typecheck`: no issues.

## Review bot

`REPO.md` has no `reviewBot` block, so this section was skipped.

## Conventions

- Finding 1 (`ReviewButton`).
- `MergeSuggestions` row layout (`li` with `flex flex-wrap items-center gap-2`) matches `reveal-view.tsx:51` and `:117`. The Ignore set update `new Set([...ignored, key])` matches `ReviewState.toggle` (`review-controls.tsx:69`).
- The tests use `makeRoomView` and the existing `renderHost`/`renderReveal` helpers, and `it.each` tables for the rows. `rules.test.ts` uses one builder (`suggestionsInput`) shared by the rows. The service tests reuse `roundRoom`, `answer`, `reviewAs` and `revealPhaseRoom`.
- No new trust-boundary input, so no schema check is needed.

## Correctness

No defects found. Notes on the reasoning:

- `hostSuggestions` checks the review's round with `doc.review?.roundIndex === doc.round?.index`. That is equivalent to `applyReview`'s `review.roundIndex !== raw.roundIndex`, because `buildRoomView` already throws when the reveal's round differs from `round.index`.
- `clusterOf` represents a cluster by `cluster[0]` rather than by its smallest group. The code only compares for equality, so the representative does not matter.
- An empty normalized key cannot pair, because `maxEdits` is 0 for length below 4.

## UI inspection

- How it ran: preview of the task checkout through `serve.sh` (port 3871, `npm run dev`), with a Playwright script in the scratch using the task checkout's `playwright`. The bundled browser revision 1255 is not installed, so the script launched the installed `chromium_headless_shell-1248`.
- Setup: the rooms were created through the API (one prompt listing only "Goku") with four players answering, and loaded as host via the stored session.
- Scenarios and widths:
  - "short" (Krillion, Pizza, Krillin, Sushi), one pair, at 375 and 1280 px.
  - "long" (two 35-letter answers differing in the last letter, plus Vegeta and Vegetta), two pairs, at 375 and 1280 px.
- States: the initial render, hover on a suggestion Merge, after Ignore, and after a suggestion Merge (long scenario).
- Overflow (clipped boxes, li past viewport, document horizontal scroll): none at either width.
- Overlap between row siblings: none.
- Mid-word wraps: none. The long answers wrap between words onto their own lines at 375 px.
- Ignore: 1 row became 0 (short) and 2 became 1 (long).
- Suggestion Merge: the remaining pair went away, and the Vegeta/Vegetta group shows merged with Split. Rows after the merge: 0.
- Screenshots viewed: short-375, long-375, long-375-merged, long-1280. The list sits above the entry list and the M2 Merge control, and nothing is clipped. The server stopped, and the port is free.

## Bot reconciliation

There is no review bot.

## Non-blocking notes

- In `rules.test.ts`, the null rows of "buildRoomView suggestions" assert `view.reveal !== null && "suggestions" in view.reveal` is false. That also passes if `viewReveal` returned null (break R14 is caught only by the service test). `expect(view.reveal).not.toBeNull()` before the key check would make the rows stand alone.
- The "a raw reveal stored without suggestions" row builds `{ ...raw, suggestions: undefined }`, a present-but-undefined key rather than an absent one. The behavior is the same (`?? []`), and the service test covers a truly absent field.

## Coverage

- Files reviewed in full:
  - `src/lib/game/{match,rules,review,service,types}.ts`
  - `src/components/room/{merge-suggestions,reveal-view,review-controls}.tsx`
  - every test diff
  - `fuzzy.ts`
  - the `design/M3.md` suggestion sections
- Checklists:
  - The REPO.md "Every diff" Next.js items: no Next.js API is used.
  - The one `"use client"` file imports only react, types, and `review-controls` (client).
  - "App UI" (`src/app/**`) is not touched.
  - "Shared code" has no `next.config.ts` change.
- LESSONS.md has no entries.
- Not run by me: full `npm test` and `npm run build` (the implementer's record covers them).
