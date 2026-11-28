# SCH-042 implementer report (7)

- Ticket: SCH-042, suggest merges for close unlisted answer groups on the host's reveal
- Branch: `sch-042-reveal-merge-suggestions`
- Base: `origin/main` 1ad99332e046383bbd93d3d93f868adc46baafe3 (SCH-040 is integrated, so `isClose` and the alias-aware `buildAnswerIndex` are in the base)
- Tip SHA: `b101777e341e346cdb4ef4ad78ddb546f11652d0` (one commit)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-042-reveal-merge-suggestions`
- First pass: the checkout did not exist before the call, so no pre-call record or own-commit check was needed.

## Files touched

- `src/lib/game/types.ts`: adds `MergeSuggestion`. `RoundReveal` now spans several lines with optional `suggestions` and a doc comment saying what the field means when stored and in the view. `RoomView.reveal` doc extended.
- `src/lib/game/match.ts`: adds `GroupHead` and `closePairs`. `computeReveal` records each group's first member (normalized text, whether it is listed, display text) and adds `suggestions` only when at least one pair exists.
- `src/lib/game/rules.ts`: `ViewInput.rawReveal` and updated `ViewInput.reveal` doc. New `hostSuggestions` (role, phase and review filter) and `viewReveal` (copies the reveal, always deletes `suggestions`, then sets them when the filtered list is non-empty). `buildRoomView` returns `viewReveal(input)`.
- `src/lib/game/service.ts`: `buildView` passes `rawReveal: raw` (one line).
- `src/lib/game/review.ts`: `applyReview` doc comment only.
- `src/components/room/merge-suggestions.tsx` (new, client): `MergeSuggestions`.
- `src/components/room/reveal-view.tsx`: renders `MergeSuggestions` above `EntryList` inside `HostReview`'s render prop.
- `src/components/room/review-controls.tsx`: `BUTTON_CLASS` is now exported so the suggestion buttons share the review button style. No other change.
- Tests: `match.test.ts`, `rules.test.ts`, `service.test.ts`, `reveal-view.test.tsx`, new `merge-suggestions.test.tsx`.

Business logic is about 180 lines, tests excluded.

## Tests run

- Unit tests of the touched files, then `npm test` (the full suite): 38 files, 1337 passed, 58 skipped, 0 failed.
- Invariants the new tests encode:
  - `match.test.ts` "computeReveal suggestions":
    - Close unlisted groups pair once, with `a < b`, sorted by first then second group.
    - Answers are the heading text (the readable form), not the raw display text.
    - A listed name or alias is never in a pair.
    - Answers that normalize to the same text are one group, so they give no pair.
    - No pair means no `suggestions` key.
    - A close pair does not change groups, `schooled`, headings, phrases or entry order.
  - `rules.test.ts` "buildRoomView suggestions":
    - Only the host in `revealed` gets suggestions. A player, the host in `ended`, a null `rawReveal`, and a raw reveal stored without suggestions all give no key, even when the given reveal carries pairs.
    - A merge cluster that holds both groups drops the pair, including a cluster of three.
    - A pair is dropped when every member of one of its groups is rejected (a one-member and a two-member group), and kept while one member of each group is not rejected.
    - A review for another round drops nothing.
    - Group membership comes from the raw reveal. A renumbering merge keeps the pair, and a precondition test checks that the merge really renumbers.
    - No pair left gives no key.
    - The given reveal objects are not mutated.
  - `service.test.ts` "reveal merge suggestions":
    - The stored reveal holds the pair.
    - The host view carries it and the player view does not.
    - After the host merges the pair's two groups, the next host view drops it.
    - After the host merges two other raw groups (group 3 renumbered away), the next host view keeps the pair with its raw numbers.
    - A stored reveal without suggestions gives a view without them.
  - `merge-suggestions.test.tsx`:
    - Each row shows both answers.
    - Merge sends `{ type: "merge", groups }` with the raw group numbers, once.
    - Button names contain both answers.
    - Ignore hides only its own row, sends nothing, and the row stays hidden when an equal list made of new objects comes in.
    - Nothing renders for an empty list, an absent list, or once every pair is ignored.
    - While busy, every Merge is disabled and every Ignore stays enabled and still hides its row.
  - `reveal-view.test.tsx` "merge suggestions":
    - The list renders for the host in `revealed`, above the entry list and above the M2 Merge control.
    - It renders for no player, not for the host in `ended`, and not when the reveal has no suggestions.
    - The `controlButtons` list is unchanged when the view carries suggestions.
    - A suggestion's Merge goes through `reviewRound` with the round index.
    - A pair ignored in round 1 stays hidden on a same-round rerender and shows again in round 2 with the same group numbers.
- No acceptance spec was added or edited (the ticket rules one out).

## Pre-existing tests edited

- `src/lib/game/rules.test.ts` `viewInput` builder: adds `rawReveal: over.reveal ?? null`, which an explicit override replaces, plus a one-line comment. `phaseInput` picks it up through `viewInput`. Ticket rule: "Every `ViewInput` builder ... supplies `rawReveal`". No assertion changed.
- `src/components/room/reveal-view.test.tsx` `controlButtons` helper: the pattern goes from `/^(Select|Merge|Split|Reject|Undo)/` to `/^(Select|Merge$|Split|Reject|Undo)/`, plus a one-line comment. Ticket rule: "narrow its pattern or name the suggestion buttons so they do not match it; the existing `controlButtons` assertions keep their expected lists". Every existing list is unchanged and passes.
- No other pre-existing test changed. The `toEqual` reveal comparisons in `match.test.ts` and `service.test.ts` pass unchanged, because none of their answers form a close unlisted pair.

## Doc claims

- `types.ts:MergeSuggestion`, "Two raw groups the server finds close; for the host only.": `match.ts:closePairs` builds them and `rules.ts:hostSuggestions` returns `[]` unless the viewer is the host.
- `types.ts:MergeSuggestion.groups`, "Raw group numbers, a < b.": `closePairs` pairs `a` only with `unlisted.slice(i + 1)`, and `unlisted` is in group-number order.
- `types.ts:MergeSuggestion.answers`, "Each group's heading text (the readable form of its first member's answer, or that answer when empty), in `groups` order.":
  - `closePairs` `answerOf` is `readableAnswer(answer) || answer`, where `answer` is the first member's `displayText`.
  - `computeReveal`'s heading uses the same formula on the same first member.
  - So this is the ticket's "heading when the group has one, else readableAnswer of the first member's answer". The code computes it once.
- `types.ts:RoundReveal.suggestions`:
  - "Stored raw reveal: every close pair of unlisted raw groups, sorted by groups[0], then groups[1]; absent when there is none, and on reveals stored before it existed.": `closePairs`, plus `...(suggestions.length > 0 && { suggestions })` in `computeReveal`.
  - "RoomView.reveal: present only when the viewer is the host and the phase is "revealed", minus the pairs the host's review already merged or whose group is wholly rejected; absent when none is left.": `rules.ts:hostSuggestions` and `viewReveal`.
- `types.ts:RoomView.reveal`, "Its `suggestions` are present only for the host in "revealed".": `rules.ts:hostSuggestions` and `viewReveal`.
- `rules.ts:ViewInput.reveal`, "Its `suggestions` are ignored: the view's come from `rawReveal`.": `viewReveal` deletes `suggestions` from its copy, and `hostSuggestions` reads `rawReveal.suggestions`.
- `rules.ts:ViewInput.rawReveal`, "The stored raw reveal `reveal` was reviewed from; non-null whenever `reveal` is. Read for its `suggestions` and for raw group membership only.":
  - `service.ts:buildView` passes `raw`, which is null only when `reveal` is null.
  - `hostSuggestions` is its only reader, and it reads `.suggestions` and `.entries` (group and playerId).
- `rules.ts:hostSuggestions`, "The stored pairs the host still has to decide: minus pairs already in one review cluster and pairs with a group whose every member is rejected. Membership is by raw group, from `rawReveal`.": the `clusterOf` and `liveGroups` filter over `rawReveal.entries`.
- `review.ts:applyReview`, "The stored raw reveal with the host's review applied. Not the final view for `suggestions`: with no review for its round it returns the raw reveal, pairs included, and with one it does not copy them; `buildRoomView` sets them.":
  - `applyReview` returns `raw` when the review is null or for another round.
  - Otherwise its result literal has only `roundIndex` and `entries`.
- `match.ts:GroupHead`, "One raw group, from its first member in join order.": `heads.push` runs only when a group is created, and `input.players` is "The round's players in join order" (`RevealInput`).
- `match.ts:closePairs`, "Every pair of unlisted groups whose normalized answers are close, each once with a < b, sorted.": the filter on `!head.listed`, `isClose(a.normalized, b.normalized)`, and the `slice(i + 1)` loop.
- `merge-suggestions.tsx:MergeSuggestions`, "The server's close pairs, for the host to merge or ignore. Ignored pairs live in this component's state, so they reset when `HostReview` remounts for a new round and are lost on reload.":
  - The `useState` set is local.
  - `review-controls.tsx:HostReview` renders `<ReviewState key={props.roundIndex}>`, and `MergeSuggestions` is inside its children.
  - Nothing persists the set.
- Test comments:
  - `rules.test.ts` viewInput ("`rawReveal` defaults to the given `reveal`, as it is when the doc has no review"): `applyReview` returns the raw reveal when there is no review.
  - `rules.test.ts` fixture ("Group 2 has two members, so rejecting one of them leaves the group in play").
  - `merge-suggestions.test.tsx` ("Raw group numbers that differ from the row positions...").
  - `reveal-view.test.tsx` controlButtons ("`Merge` alone is the M2 control; a suggestion's Merge button names its pair after the word"): `review-controls.tsx` Merge button text and the `aria-label={`Merge ${pair}`}` in `merge-suggestions.tsx`.

## Pinned outputs

None. No ticket rule asked me to pin an engine output. The expected pairs are hand-derived from the `fuzzy.ts` thresholds:

- `krillion`/`krillin`: m=7, d=1.
- `batmon`/`batman`/`batmen`: m=6, d=1 each.
- `kuririm`/`kuririn`.
- `vegeta`/`vegetta` exists only as a fixture: rules and components never compute closeness.

## Bug ticket

Not applicable (Feature).

## Mutation checks

- Where: the `mutate-SCH-042` scratch (`checkout.sh scratch ... mutate-SCH-042 sch-042-reveal-merge-suggestions sch-042-reveal-merge-suggestions`) at tip `b101777`.
- Provisioning: `npm ci --cache $TMPDIR/npm-cache --no-audit --no-fund` through run.sh. The sandbox makes `~/.npm` read-only, hence the scratch cache. There is no codegen and no acceptance spec.
- How each break ran: a runner script (`/tmp/claude-1000/sch042-mut/run.mjs`, lists `mutations.json` and `components.json`) made one break at a time in the scratch and ran the named test files with the vitest JSON reporter. It then ran `git checkout -- <file>` and `git diff --exit-code`, which printed "reset clean: true" after every break, so breaks never stacked.
- `tree-record.sh` on the task checkout gave `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` with an empty status listing both before the scratch was created and after it was removed, so the two records match.
- The scratch was removed with `checkout.sh remove`.
- Two earlier rounds in scratches since removed led to test fixes, and every break below was re-run on the final commit:
  - The R11 no-mutate test now uses fresh fixtures.
  - The sort row now uses data where "by second" differs.
  - Assertions no break could fail on their own were deleted: a literal-fixture precondition, a duplicate review-response check, and a textContent check.

Server side. Each row gives: break (`file`: change), then test, row or assertion, then the assertion that failed.

- M1, `match.ts closePairs`: removed `.filter((head) => !head.listed)`. Failed: rows "an unlisted answer close to a listed name" and "... listed alias", `"suggestions" in result` expected false (match.test.ts:453).
- M2 (rejected alternative: pair every answered entry by readable text instead of each group by normalized key), `match.ts` heads push moved out of the new-group branch. Failed: row "answers that normalize to the same text are one group" (:453), and the interleaved row.
- M3, `closePairs`: `slice(i + 1)` changed to `filter((_, j) => j !== i)` (both orders). Failed: rows "two close unlisted groups", "mutually close ... each pair once and sorted" (:454), and the first assertion of "leaves groups ..." (:459).
- M4 (alternative: sort by second group), `closePairs` return. Failed: row "mutually close ... sorted" (:454).
- M5 (alternative: raw display text instead of heading text), `answerOf` returns `answer`. Failed: row "two close unlisted groups, with each group's heading text" (:454).
- M6, `computeReveal`: `suggestions` always set. Failed: row "no close pair" (:453), the other null rows, and pre-existing "returns the round index and only RevealEntry fields".
- M7 (alternative: server merges close unlisted groups), `computeReveal` `groupByKey.get(key)` falls back to a close key. Failed: first assertion of "leaves groups ..." (:459) and the pair rows.
- M7b (alternative: close-pair members are schooled), `entries` `schooled`. Failed: the entries assertion of "leaves groups, schooled flags, headings, phrases and order ..." (:466 area, `toEqual` entries).
- M13, `computeReveal`: never sets `suggestions`. Failed: service `closeRound` stored-pair assertion (service.test.ts:2059) and the match pair rows.
- R1, `rules.ts hostSuggestions`: dropped the role check. Failed: rules row "a player in revealed gets none ..." (rules.test.ts:635) and service "player's view" (service.test.ts:2068).
- R2, dropped the phase check. Failed: row "the host in ended gets none" (:635).
- R3 (alternative: fall back to the given reveal when `rawReveal` is null). Failed: row "the host with no raw reveal gets none" (:635).
- R4 (alternative: pass the given reveal's suggestions through), dropped `delete reveal.suggestions`. This is the "filter skipped when there is no review" alternative. Failed: rows "a player ..." and "a raw reveal stored without suggestions gives none" (:635), and service :2068.
- R5, cluster test replaced with `true`. Failed: rows "a merge of the pair's two groups drops it" and "no pair left gives no suggestions key" (:636 / :635), and service "after the host merges ... next host view" (:2071).
- R6 (alternative: drop a pair only for a two-group cluster). Failed: row "a cluster of three that holds both groups drops the pair" (:636).
- R7 (alternative: drop the pair when any member of a group is rejected). Failed: row "one member of each group not rejected keeps the pair" (:636).
- R8, rejections ignored. Failed: rows "every member of one group rejected ..." and "every member of a two-member group rejected ..." (:636).
- R9, the review applied whatever its round. Failed: row "a review for another round drops nothing" (:636).
- R10 (alternative: membership from the reviewed reveal). Failed: row "a merge that renumbers the reviewed groups keeps pairs ..." (:636).
- R11, `viewReveal` uses `input.reveal` without copying it. Failed: "does not mutate the reveals it is given" (:653), plus host rows.
- R12 (alternative: an empty list instead of no key). Failed: row "no pair left gives no suggestions key" (:635), and service "a reveal stored without them" `hasSuggestions` (:2089).
- R13, stored pairs never read. Failed: row "the host in revealed with no review gets every stored pair" (:636), and service host-view assertions (:2067, :2080).
- R14, `viewReveal` returns null when no pair. Failed: service "a reveal stored without them" entries assertion (:2088).
- S1 (alternative: `buildView` passes the reviewed reveal as `rawReveal`), `service.ts` `rawReveal: reveal`. Failed: service "keeps the pair by raw group numbers after the host merges two other groups", host view (:2080).
- S2, `review.ts applyReview` keeps raw group numbers. Failed: the rules precondition "renumbers the reviewed groups in the renumbering row ..." (:641) and the service renumber precondition (:2079).

Components. Same format.

- C1 (alternative: Merge sends the pair's answers). Failed: both rows of "Merge on the %s row sends the merge op with that pair's raw group numbers" (`toHaveBeenCalledWith`).
- C1b (alternative: Merge sends row positions). Failed: both rows, same assertion.
- C10, Merge sends twice. Failed: both rows, `toHaveBeenCalledTimes(1)` (merge-suggestions.test.tsx:45).
- C2, bare `aria-label` "Merge" and "Ignore". Failed: "names each row's buttons by both answers of its pair" (:58).
- C9, row shows one answer. Failed: "shows both answers of each pair in one row" (:33).
- C11, renders the first row only. Failed: the precondition of "hides only the ignored row" (length 2), plus "shows both answers".
- C5, Ignore also sends. Failed: "hides only the ignored row, sends nothing ..." `send not called`.
- C6, Ignore hides every row. Failed: the same test, the first `rowTexts` after the click.
- C7 (alternative: Ignore keyed by object identity). Failed: the same test, the assertion after the rerender with cloned pairs.
- C13, Ignore is a no-op. Failed: "renders nothing once every pair is ignored" (:81), and reveal-view cross-round first null check (:615).
- C8b, always renders nothing. Failed: "renders nothing once every pair is ignored" precondition (:77).
- C8, renders an empty section. Failed: "renders nothing for an empty list" and "... an absent list" (:90), and reveal-view row "the host when the reveal has no suggestions" `queryByText("Same answer?")` (reveal-view.test.tsx:575).
- C4b, Merge always disabled. Failed: busy test precondition, enabled when not busy (:96).
- C4 (Merge enabled while busy). Failed: busy test, Merge disabled (:100).
- C3 (alternative: Ignore disabled while busy). Failed: busy test, Ignore enabled (:102).
- C12, Ignore does nothing while busy. Failed: busy test, the row hidden after Ignore (:104).
- V1, suggestions rendered for players and in ended. Failed: rows "a player" and "the host in ended" (reveal-view.test.tsx:574).
- V2, suggestions below the entry list. Failed: "renders the suggestions ... above the entries and the review controls", the entry-list check (:563).
- V6, `HostReview` children rendered after the M2 Merge control. Failed: the same test, the Merge-control check (:564).
- V3, not rendered for the host. Failed: the same test's `not.toBeNull` (:561).
- V5, the suggestion Merge named exactly "Merge". Failed: "keeps the review control lists free of suggestion buttons", the `controlButtons` list. Its precondition uses the Ignore button.
- V7, suggestion Merge not wired to `review.send`. Failed: "sends a suggestion's Merge through the host review request for the round".
- V8b (alternative: Ignore set reset whenever the list prop changes). Failed: cross-round test, the same-round rerender check (:618).
- V8, suggestions remount on every render. Failed: same (:618).
- V4 (alternative: Ignore set hoisted into `RevealView`, keyed by pair only, with an `onIgnore` prop added to `MergeSuggestions`). Failed: cross-round test, the next-round row shown (:621).

Every test, row and assertion added or changed has a break above that fails it on its own check.

## Codegen, build, lint

- `codegen`: not set.
- `npm run build`: passes.
- `npm run lint && npm run typecheck` (`commands.lint`): zero issues.
- `npm test`: passes (counts above).
- No stage was skipped. `git status` was clean after the build, and `git diff --stat origin/main` lists only the files above.

## Invariant check

- **One server-side matching function: upheld.**
  - Closeness is computed only in `match.ts` (server-only) with `fuzzy.ts:isClose`, and it never changes grouping (M7 and M7b fail the tests).
  - The client renders the server's pairs and sends the existing M2 merge op. It never compares answers.
- **No answer shown before the reveal: upheld.** Suggestions exist only in a stored reveal and are shown only to the host in `revealed`.
- **Room password gates the room: upheld.** There is no new route or read path. Suggestions ride on the existing authorized views.
- **Prompts stay hidden until played: upheld.**
  - Pairs hold only players' unlisted answers (readable form), never accepted-list text. Listed groups are excluded.
  - Players never receive pairs (`rules.ts:hostSuggestions`; rules and service tests).

## Unverified assumptions added

None. No external behavior is faked.

## Out-of-scope findings

None in the code. Environment note: `npm ci` in this sandbox fails with EROFS on `~/.npm/_cacache`. It needs `--cache $TMPDIR/npm-cache`, and `registry.npmjs.org` has to be reachable.

## Status

`needs_review`
