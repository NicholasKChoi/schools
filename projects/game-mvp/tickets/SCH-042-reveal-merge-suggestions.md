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
- `src/components/room/merge-suggestions.tsx` (new, client): `MergeSuggestions` renders one row per suggestion with both `answers` and a Merge and an Ignore button, each with an accessible name that names both answers. Merge calls `HostReview`'s `send` (`src/components/room/review-controls.tsx`, type `Review`) with `{ type: "merge", groups: [a, b] }`, so busy, error and `stale_state` handling stay M2's; buttons are disabled while `review.busy`. Ignore hides that pair in client-local state that resets for another round and on reload; it sends nothing. Renders nothing when the list is empty or every pair is ignored.
- `src/components/room/reveal-view.tsx` `RevealView`: in the host-and-`revealed` branch, render `MergeSuggestions` above the entry list and the review controls, fed from `view.reveal.suggestions` (absent renders no list). Players and the `ended` screen render none. The Escape handler in `HostReview` is untouched (it clears the selection only).
- Docs: the milestone design already states all of this; the README and `docs/` do not describe merge suggestions or the reveal shape (searched `README.md`, `src/`). The `ViewInput.reveal` comment in `rules.ts` ("already reviewed") and the `RoundReveal` doc comment are the comments this makes incomplete; update them.
- Tests (examples marked; the implementer lists every test it edits): a test of the changed behavior gets the new expected value; any other test keeps its expected value and gives its fixtures the new field. Every `ViewInput` builder (example: `viewInput` and `phaseInput` in `src/lib/game/rules.test.ts`) supplies `rawReveal`. Tests that compare a computed reveal with `toEqual` (examples: `src/lib/game/match.test.ts`, `src/lib/game/service.test.ts` reveal comparisons) keep their values where their answers have no close unlisted pair. New: `match.test.ts` pair rows, `rules.test.ts` filter rows, a `service.test.ts` case through the stored reveal, new `merge-suggestions.test.tsx`, `reveal-view.test.tsx` rows. Component tests build views with `makeRoomView` from `src/components/room/room-view-fixture.ts`.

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
- [ ] The service's host view after a round is revealed carries the pair stored for that round, a player's view of the same room does not, and after the host's merge of the pair's two groups through the review path the next host view no longer lists it. A reveal stored without `suggestions` gives a view without them.
- [ ] `MergeSuggestions` shows both answers of each pair; its Merge button sends the review op `{ type: "merge", groups: [a, b] }` with the pair's raw group numbers; its Ignore button removes only that row and sends nothing, and the row stays hidden across a re-render with an updated view for the same round; it renders nothing for an empty or absent list; and a test fails if Merge sends the pair's answers or reviewed group numbers instead of `groups`.
- [ ] Merge and Ignore are in DOM order, and Merge is disabled while a review request is in flight.
- [ ] `RevealView` renders the suggestions for the host during `revealed` (above the review controls), and renders none for a player, for the host in `ended`, or when `reveal.suggestions` is absent.
- [ ] Pre-existing tests keep their assertions except where Scope's rule changes them, and the implementer's report lists each edited test.
- [ ] `npm run lint`, `npm run typecheck` (as `commands.lint`), `npm test`, and `npm run build` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none
