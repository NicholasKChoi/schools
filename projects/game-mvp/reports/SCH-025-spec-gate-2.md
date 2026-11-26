# SCH-025 spec gate (report 2)

Ticket: tickets/SCH-025-host-review-core-reviewed-reveal-and-round-drinks.md (risk high, M2, depends on SCH-023)
Base read: origin/main (fetched). ticket-lint.py: no errors, no warnings.

## Verdict: NEEDS_SPEC

The ticket is close. Names match design/M2.md Contracts, the existing-test claim holds (searched `api.test.ts`, `match.test.ts`, `reveal-view.test.tsx`, `server-only-boundary.test.ts`; none pins the new keys or exports), size, invariants, On merge format and input validation are fine. The gaps below are one design conflict and several mechanical fixes.

## Gaps

1. **Decisions / Contracts (design conflict) - ordering differs from the design with no sign-off.**
   - Design "Reviewed reveal" step 7 and "Review edits" say cluster members, no-answer entries and rejected entries are in join order, and `RoundReview.rejected` is "join order".
   - Scope and criterion 67 instead order rejected entries, and members across raw groups, by raw group number then raw entry order. At base, `computeReveal` lays entries out as schooled by group, then unschooled, then unanswered, so rejected-by-raw-order is not join order.
   - The deviation is reasonable because the raw reveal has no join index. But the ticket contradicts the design, and nothing amends the design or lists it under On merge.
   - Fix: the manager/designer amends design/M2.md (step 7 and the `rejected` comment) to the raw-order rule, or the owner decides to add a join index. Then the ticket cites the amended design. Marked `owner`: it is a behavior decision, and the visible order on every phone depends on it.

2. **`RoundReview.rejected` order is unstated - mechanical.** Scope says "each once" but gives no order. The design says "join order" and `nextReview` "adds the player". A test that compares reviews (no-op equals `current`, "same ops in two orders") fails or passes depending on whether the implementer appends in click order or sorts. Fix: state the rule for `rejected` order in the `RoundReview` invariants, and add it to the criterion 69 order-independence check (the same ops in two orders give equal `rejected` too).

3. **Docs (item 11) - stale doc comments in `src/lib/game/types.ts` - mechanical.** The change makes these untrue for a reviewed reveal, and Scope fixes none of them:
   - `RevealEntry.group` says "Null iff answer is null". A rejected entry has group null with an answer.
   - `RevealEntry.schooled` says "True iff the answer is null, or another entry has the same group". A merged or rejected entry is schooled by other rules.
   - SCH-022's end-state `heading` comment says "present iff the entry has an answer and is schooled". A rejected entry has an answer and is schooled but has no heading. SCH-023's `phrase` comment ("every entry of a schooled run carries the same value") likewise breaks, because a rejected entry's phrase comes from `REJECTED_PHRASES`.
   - `RoundReveal` / `RoomView.reveal` wording ("for round.index", raw vs reviewed) also needs a check.
   - Fix: add to Scope an edit of the `group`, `schooled`, `heading` and `phrase` doc comments in `types.ts` to say what holds for the raw reveal versus the reviewed one. The Docs bullet says the CONTEXT.md and M1 design doc updates are in On merge, but On merge names no M1 design doc item. Either add that item or fix the sentence.

4. **Untested hotspot (item 16, high risk) - `nextReview` mutating `current` - mechanical.** `nextReview` is pure, and its `current` is the `doc.review` object the service will later hand it, possibly several times in the compare-and-swap retry loop. Criterion 59 deep-freezes only the raw reveal for `applyReview`. Nothing fails if `nextReview` mutates `current` or `raw`, and "unchanged equals `current`" cannot detect an in-place edit. Fix: add a criterion that `nextReview` deep-freezes `raw` and `current`, across every op including the throwing ones, and that a throwing op leaves `current` as it was.

5. **Untested hotspot (item 16) - schooled and `merged` when a merged cluster loses a whole raw group - mechanical.** The cluster's schooled/merged/heading decision is the core logic. Criterion 62 covers a merged cluster that drops to one non-rejected member. Not covered: a cluster of two raw groups (for example 2 members and 1 member) where the lone member is rejected. Two non-rejected members remain, all in one raw group, yet the cluster is still a merge. Scope's wording ("joins 2 or more raw groups through a host merge") implies `merged: true` and the merged heading rule here, but a reader could take the remaining members' raw groups instead. Fix: add a criterion for this case that names the outcome (schooled stays true, `merged: true` kept so Split stays available, heading by the merged-cluster rule from the first non-rejected member), with a test that fails if `merged` is derived from the non-rejected members' raw groups.

6. **Contracts - phrase module path unnamed - mechanical.** Scope imports "the phrase module" without a path, and SCH-023 does not fix it either ("new module next to `match.ts`"). The design fixes `src/lib/game/phrases.ts`. Fix: name `src/lib/game/phrases.ts` in Scope and in the boundary test's `MATCHING_MODULES` entry guidance, and confirm SCH-023 uses the same path.

7. **Decisions (item 8) - PROJECT.md is stale - manager action, not a ticket edit.** PROJECT.md Open questions still lists "TODO: drink scoring rules: how many drinks per schooling (M2)", and Decisions does not hold the owner's 2026-11-25 answer (1 drink per schooling, including no-answer and rejected). The ticket relies on the design's citation of that answer. Fix: record the decision in PROJECT.md Decisions and delete the TODO. This does not block the ticket's main path once the design is the source, but the board and the ticket disagree until it is done.

## Notes

- INVARIANTS.md "One server-side matching function" says no client computes sameness and the one shared function is applied to every pair. The host merge is a second, manual source of sameness, and `applyReview` decides `schooled` for it. The ticket calls this out, but the invariant text will mislead later reviewers. Consider an owner-approved amendment: host merges and rejects are the only other source, applied only on the server.
- The boundary test also has `clientImportersOfMatching` and the `it("has no client file importing the matching modules")` title. The ticket should say the rename covers the function name and `it` titles, not only `describe` titles.
- On merge: the CONTEXT.md Key surfaces `types.ts` list should also gain `RoundReview`.
- Criterion 65's "a different room id can change it" cannot fail by itself. The seed assertions already carry it, so reword it to "the pick depends on the room id".
- Checked and fine: Open questions `none`; Unverified assumptions `none` is right for pure functions and a mocked `fetch`; no overlap with SCH-027 or SCH-028 (they consume these functions); LOC 220; zod is used for the nested request schema; `GameError`, `invalid_request`, `PLAYER_ID_PATTERN`, `MAX_PLAYERS`, `request` and `advanceRoom` all exist at base with the shapes the ticket assumes. SCH-022's `readableAnswer(text)` and optional `heading` match the names the ticket uses.
- No scratch checkout was made; judged from file reads. Nothing to remove.
