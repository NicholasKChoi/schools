# SCH-042: Suggest merges for close unlisted answer groups on the host's reveal

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M3
- **Priority**: high
- **Risk**: high
- **Invariants**: One server-side matching function; No answer shown before the reveal; Room password gates the room; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 190 (`computeReveal` pairs 35, `types.ts` 12, `rules.ts` filter and `ViewInput` 40, service `buildView` wiring 5, `MergeSuggestions` 70, `reveal-view.tsx` 10, `RevealView` props 5; tests excluded)
- **Depends on**: SCH-040
- **On merge**: none
- **Source**: M3 criterion M3.1 (`design/M3.md` Types `MergeSuggestion`/`RoundReveal.suggestions`, Behavior rules "Reveal suggestions", Caller tables); `plans/M3-20261127.md` outline D and Manager notes

## Context

Two unlisted answers such as `krillion` and `krillin` never group today, so the host must spot the near-miss and merge by hand. When a round is revealed the server now pairs unlisted raw groups whose normalized keys are close (SCH-040's `isClose`), stores the pairs with the raw reveal, and shows them to the host only; the host confirms one through the existing M2 merge op or ignores it. The server never merges by closeness, so the matching invariant holds, and a player's view must never carry the pairs.

## Scope

Grounded in `origin/main`. Names are the design's. `isClose` (`src/lib/game/fuzzy.ts`, new in SCH-040; normalized keys in, boolean out) and the alias-aware `buildAnswerIndex` are the end state of SCH-040, not yet integrated.

- `src/lib/game/types.ts`: add `MergeSuggestion` (`groups: [number, number]`, raw group numbers with `a < b`; `answers: [string, string]`, one display text per group in `groups` order). Add optional `RoundReveal.suggestions?: MergeSuggestion[]`; its doc comment states the stored-versus-view meaning from the design (stored: every close pair of unlisted raw groups, absent on reveals stored before M3; view: host and `revealed` only, filtered). No store change: the Redis and memory stores keep the reveal as whole JSON (`putReveal`, `getReveal` in `src/lib/store/redis.ts` and `memory.ts`), so the field round-trips.
- `src/lib/game/match.ts` `computeReveal`: after grouping, collect every pair of raw groups whose keys are both unlisted (`n:` keys, never an `a:` key) and whose normalized keys are `isClose`. Each pair appears once with `a < b`, sorted by first then second group. `answers[i]` is the group's heading text when the group has one, else `readableAnswer` of the first member's answer (raw display text when that is empty) - the same text a group heading shows. The result carries `suggestions` only when at least one pair exists, so reveals with no close pair are shaped as today. It adds no sameness decision: groups, `schooled`, and entry order are unchanged by closeness.
- `src/lib/game/rules.ts`:
  - `ViewInput` gains `rawReveal: RoundReveal | null`, the stored raw reveal (non-null whenever `reveal` is non-null); `reveal` stays the reviewed reveal. Update `ViewInput`'s doc comments to match.
  - `buildRoomView` always sets or removes `reveal.suggestions` itself on the reveal it returns, never passing through whatever `input.reveal` carries (`applyReview` returns the raw reveal unchanged when there is no review, so stored pairs would otherwise reach players). It builds a copy; it never mutates the input reveal object.
  - The suggestions are present only for a host viewer in phase `revealed` with a non-empty filtered list. The stored pairs are read from `rawReveal`, then filtered: drop a pair whose two raw groups are in one `doc.review` merge cluster; drop a pair where either raw group has every member rejected (`doc.review.rejected`, members taken from `rawReveal` entries by raw `group`). A review for another round than `doc.round.index` is ignored (as `applyReview` ignores it). Group membership always comes from `rawReveal`, never from the reviewed reveal, whose groups are renumbered.
  - A player viewer, any non-`revealed` phase (including `ended`), a missing `rawReveal`, and a stored reveal without `suggestions` all give a view with no `suggestions` key.
- `src/lib/game/service.ts` `buildView` (wiring only; leave `submitAnswer` alone, SCH-041 changes it): pass the stored raw reveal it already holds (`raw`) as `rawReveal` next to the reviewed `reveal`. `storeReveal` needs no change beyond `computeReveal` returning the pairs, which `putReveal` stores.
- `src/components/room/merge-suggestions.tsx` (new, client): `MergeSuggestions` takes the suggestion list and the `Review` object (`src/components/room/review-controls.tsx`) and renders one row per suggestion with both `answers`, a Merge button, and an Ignore button. Each button's accessible name contains both answers of its pair, so two rows' buttons never share a name. Merge calls `review.send` with `{ type: "merge", groups: [a, b] }`, so busy, error and `stale_state` handling stay M2's. While `review.busy`, only Merge is disabled (it sends a review op); Ignore is client-local and stays enabled. Ignore hides that pair in the Ignore set, which is local state of `MergeSuggestions` (no round prop is passed). The set is reset for a new round because `HostReview` is keyed by `roundIndex` and remounts, so a pair ignored in one round does not hide a same-numbered pair in another round (the design's "client-side set keyed by round index" is met by that remount). The set must not live above `HostReview` (for example in `RevealView` or at module level); it is lost on reload and sends nothing. Renders nothing when the list is empty or every pair is ignored.
- `src/components/room/reveal-view.tsx` `RevealView`: in the host-and-`revealed` branch, render `MergeSuggestions` inside `HostReview`'s children render prop (the only place the `Review` object exists; `HostReview` is keyed by `roundIndex`, which remounts it for a new round), above the entry list and the review controls, fed from `view.reveal.suggestions` (absent renders no list). Players and the `ended` screen render none. The Escape handler in `HostReview` is untouched (it clears the selection only).
- Docs: the milestone design already states all of this; the README and `docs/` do not describe merge suggestions or the reveal shape (searched `README.md`, `src/`). The comments this makes untrue or incomplete, each updated against the code built:
  - `src/lib/game/rules.ts` `ViewInput.reveal` comment ("already reviewed"): it no longer says where suggestions come from (`rawReveal`).
  - `src/lib/game/types.ts` `RoundReveal`: has no doc comment today, so it gets one stating the stored-versus-view meaning of `suggestions`.
  - `src/lib/game/types.ts` `RoomView.reveal` doc ("for round.index, with the host's review applied"): it must also say `suggestions` is present only for the host in `revealed`.
  - `src/lib/game/review.ts` `applyReview` doc ("The reveal every phone shows: the stored raw reveal with the host's review applied"): with no review it returns the raw reveal, which now carries `suggestions` no phone may see, and with a review it does not copy them. The comment must say it is not the final view for `suggestions` and that `buildRoomView` sets them.
- Tests (examples marked; the implementer lists every test it edits): a test of the changed behavior gets the new expected value; any other test keeps its expected value and gives its fixtures the new field. Every `ViewInput` builder (example: `viewInput` and `phaseInput` in `src/lib/game/rules.test.ts`) supplies `rawReveal`. Tests that compare a computed reveal with `toEqual` (examples: `src/lib/game/match.test.ts`, `src/lib/game/service.test.ts` reveal comparisons) keep their values where their answers have no close unlisted pair. New: `match.test.ts` pair rows, `rules.test.ts` filter rows, a `service.test.ts` cases through the stored reveal (including one where the host first merges two other raw groups), new `merge-suggestions.test.tsx`, `reveal-view.test.tsx` rows. Component tests build views with `makeRoomView` from `src/components/room/room-view-fixture.ts`. The `controlButtons` helper in `src/components/room/reveal-view.test.tsx` (a name pattern starting `Merge`) must keep matching only the M2 review controls, so the suggestion buttons never enter its lists: narrow its pattern or name the suggestion buttons so they do not match it; the existing `controlButtons` assertions keep their expected lists.

**Out of scope:** submit-time correction (`suggestEntry`, `submitAnswer`, SCH-041), merging by closeness on the server, persisting Ignore, any new review op or API route, an acceptance spec (needs two answering players; the unit tests cover it, per the design), listed (`a:`) groups in pairs.

## Diagrams

```mermaid
flowchart LR
  Close[storeReveal] -- "computeReveal: close unlisted pairs" --> Store[(stored raw reveal + suggestions)]
  Store -- "rawReveal + reviewed reveal" --> View[buildRoomView]
  View -- "host, revealed: filtered pairs" --> Host[MergeSuggestions]
  View -- "player or other phase: none" --> Player[RevealView]
  Host -- "merge groups [a,b] via HostReview.send" --> Review[review route and nextReview]
  Review -- "next view drops the pair" --> View
```

## Acceptance criteria

- [ ] `computeReveal` returns a pair for two unlisted groups whose normalized keys are close (for example answers `krillion` and `krillin` with neither listed), and the pair holds raw group numbers with `a < b` and the two display texts in that order.
- [ ] `computeReveal` returns each close pair once, sorted by first then second group, when three or more unlisted groups are mutually close or interleaved with unrelated groups; a test fails if a pair appears twice, in reverse order, or unsorted.
- [ ] `computeReveal` never pairs a listed group: an answer that is a listed form (name or alias) and an unlisted answer close to it produce no pair, and a test fails if the `a:` key is allowed into a pair. Two answers that normalize to the same text are one group and give no pair.
- [ ] `computeReveal` leaves groups, `schooled` flags, headings, phrases and entry order exactly as they are without suggestions (a close pair does not merge or school anyone), and omits `suggestions` when there is no pair.
- [ ] For a host viewer in `revealed` with a stored pair and no review, `buildRoomView` returns `reveal.suggestions` with that pair; for a player viewer in the same state, and for the host in `ended`, the view has no `suggestions` key even though the reveal passed in carries them (the no-review case where `applyReview` returns the raw reveal as is); a test fails if the filter is skipped when there is no review.
- [ ] A pair is dropped once the review merges its two raw groups into one cluster, including a cluster of three or more groups that contains both; a pair is dropped when every member of either of its groups is rejected, and kept when one member of each group is still not rejected; a review for another round does not drop anything. Group membership is read from the raw reveal: a test with a merge that renumbers the reviewed groups keeps a pair that still refers to different raw groups, and fails if the reviewed reveal is used for membership.
- [ ] `buildRoomView` does not mutate the reveal objects it is given, and its result for a host with no remaining pair has no `suggestions` key (not an empty list).
- [ ] The service's host view after a round is revealed carries the pair stored for that round, a player's view of the same room does not, and after the host's merge of the pair's two groups through the review path the next host view no longer lists it. A reveal stored without `suggestions` gives a view without them. (respec 2) When the host first merges two other raw groups, so the reviewed groups are renumbered, a pair that still refers to different raw groups stays in the next host view with its raw group numbers; a test fails if `buildView` passes the reviewed reveal as `rawReveal`.
- [ ] `MergeSuggestions` shows both answers of each pair; its Merge button sends the review op `{ type: "merge", groups: [a, b] }` with the pair's raw group numbers; its Ignore button removes only that row and sends nothing, and the row stays hidden across a re-render with an updated view for the same round; it renders nothing for an empty or absent list; and a test fails if Merge sends the pair's answers or reviewed group numbers instead of `groups`.
- [ ] (respec 1) While a review request is in flight, every suggestion's Merge button is disabled and every Ignore button stays enabled and still hides its row; a test fails if Ignore is disabled while busy or Merge is enabled while busy.
- [ ] (respec 1) Each row's Merge and Ignore buttons have accessible names that contain both answers of that pair; with two rows shown, a test finds each button by its pair's answers and fails if a button's name is a bare label without them.
- [ ] (respec 2) The Ignore set is local state of `MergeSuggestions`, reset because `HostReview` remounts per `roundIndex`. A `RevealView` test ignores a pair, then rerenders with the next round's view whose suggestion has the same group numbers, and expects the row shown; a test fails if the Ignore set is hoisted above `HostReview` (for example into `RevealView`) and keyed by pair only.
- [ ] (respec 1) The `controlButtons` assertions in `reveal-view.test.tsx` keep their expected lists, and no suggestion button is counted among the M2 review controls when the view carries suggestions.
- [ ] `RevealView` renders the suggestions for the host during `revealed` (above the review controls), and renders none for a player, for the host in `ended`, or when `reveal.suggestions` is absent.
- [ ] Pre-existing tests keep their assertions except where Scope's rule changes them, and the implementer's report lists each edited test.
- [ ] `npm run lint`, `npm run typecheck` (as `commands.lint`), `npm test`, and `npm run build` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-27

- Underspecified: two doc comments the change makes untrue (`RoomView.reveal`, `applyReview`), the buttons' accessible names and the per-round Ignore reset had no criterion, which buttons disable while busy was a guess, and where `MergeSuggestions` mounts and how `controlButtons` treats the new buttons were unstated.
- Changed: Docs bullet lists all four comments; Scope says only Merge disables while busy (manager decision), Ignore is keyed by round, and `MergeSuggestions` renders inside `HostReview`'s render prop; the busy criterion replaces the "DOM order" one, plus new criteria for accessible names, the cross-round Ignore case, and the `controlButtons` lists.
- Branch work: no branch exists yet; nothing to keep or redo.

## Re-spec 2 - 2026-11-27

- Underspecified: the cross-round Ignore criterion could not fail because `MergeSuggestions` holds no round key and `HostReview` remounts per round; the service criterion lacked a renumbered-groups case that catches a wrong `rawReveal` wiring.
- Changed: Scope names the Ignore set as local state of `MergeSuggestions`, reset by the remount, with the `RevealView` rerender test and the hoisting mutation; the service criterion adds the merge-of-other-groups case; the `RoundReveal` Docs bullet says it gets a comment.
- Branch work: no branch exists yet; nothing to keep or redo.

## Rework 1 - 2026-11-27 (review)

Findings (review report reports/SCH-042-review-8.md, tip b101777):
- src/components/room/merge-suggestions.tsx:36-44: the Merge button is a hand-written copy of the shared `ReviewButton` (review-controls.tsx:147), which reveal-view.tsx uses for Undo, Reject and Split.
- src/components/room/reveal-view.test.tsx:580: the precondition assertion ("Ignore cake and Pizza" button is not null) in "keeps the review control lists free of suggestion buttons" has no failing break recorded in reports/SCH-042-implementer-7.md.

Required fixes:
- [x] Replace the Merge button with `<ReviewButton review={review} op={{ type: "merge", groups: [...suggestion.groups] }} text="Merge" label={`Merge ${pair}`} />`; keep Ignore, the in-flight disabling and the accessible names unchanged.
- [x] Re-run the component mutation breaks against the new code and record them in the implementer report.
- [x] Record a failing break for the reveal-view.test.tsx:580 precondition assertion (for example the list not rendered inside HostReview's children, or a bare "Ignore" label); if no break fails it, delete the assertion.
