# Tech-lead gate: batch SCH-029 - SCH-031

## Decision

PASS: both draft PRs are opened against `main`. There are no blockers and no untested hotspots.

## Opened PRs (independent, each on main)

1. https://github.com/NicholasKChoi/schools/pull/28 (SCH-029): base `main`, **new**, head `2dd8d09cf6c6be0054f29393e251ffa05a5475cd`. Title "feat: Skip the prompt and end the game early (server)", draft.

   ## Merge risk
   **high** - new concurrency (close-then-swap ordering against a racing finalize and submit) and a changed contract: `RoomView.reveal` may now be null in `ended`, which existing clients read.

   ## Review focus
   - [`src/lib/game/service.ts:556-568`](https://github.com/NicholasKChoi/schools/pull/28/files#diff-1969cdbeff6edb4ca39959047cb6deee991ff4d44004353c13c587302ce0362dR556-R568) - if the close ran after the swap, or not at all, a late answer could land in a round the room already left. If it ran before the guard, a stale skip would close the live round and every answer would get `round_closed`. - check that `closeRound` runs after the guard and before `swapRoom` on each attempt. - pinned by [`src/lib/game/service.test.ts`: closes the skipped round before the swap, so a late answer for it is round_closed](https://github.com/NicholasKChoi/schools/pull/28/files#diff-a87cf852718c5c4aad3bb3903fe2079ffbcb5f0b89179862e24acc37b1988163R2283-R2292)
   - [`src/lib/game/service.ts:596-602`](https://github.com/NicholasKChoi/schools/pull/28/files#diff-1969cdbeff6edb4ca39959047cb6deee991ff4d44004353c13c587302ce0362dR596-R602) - ending from `revealed` could count drinks from the raw reveal instead of the reviewed one, or count them twice when a lost swap is retried. Either way the final tally on the end screen is wrong. - check that the drinks are locked from the doc of the current attempt and that the ended view adds no live round. - pinned by [`src/lib/game/service.test.ts`: on %s locks the reviewed drinks once and ends with the review kept](https://github.com/NicholasKChoi/schools/pull/28/files#diff-a87cf852718c5c4aad3bb3903fe2079ffbcb5f0b89179862e24acc37b1988163R2412-R2444) and [end from revealed locks the drinks once when its first swap is lost and retried](https://github.com/NicholasKChoi/schools/pull/28/files#diff-a87cf852718c5c4aad3bb3903fe2079ffbcb5f0b89179862e24acc37b1988163R2590-R2609)
   - [`src/lib/game/service.ts:243-244`](https://github.com/NicholasKChoi/schools/pull/28/files#diff-1969cdbeff6edb4ca39959047cb6deee991ff4d44004353c13c587302ce0362dR243-R244) - a finalize that stored its reveal but lost the race to the end would otherwise show every player's answers from the discarded round on the ended screen. - check that a discarded `ended` doc never reads the stored reveal. - pinned by [`src/lib/game/service.test.ts`: %s leaves the room as the operation left it, never shows the reveal, and adds no drinks](https://github.com/NicholasKChoi/schools/pull/28/files#diff-a87cf852718c5c4aad3bb3903fe2079ffbcb5f0b89179862e24acc37b1988163R2637-R2656)

2. https://github.com/NicholasKChoi/schools/pull/29 (SCH-031): base `main`, **new**, head `4fb9b018a2dd810d11dc009e915e647914dd2a3d`. Title "chore: Prove a stored session resumes every phase with the drink tally", draft.

   ## Merge risk
   **low** - test-only: a revert fully undoes it, and it touches no public surface.

   ## Review focus
   No hotspots: the change adds tests only and modifies no production code or existing test.

## What I reviewed

- Scratch: `/home/choin/git/schools/.claude/code-factory/worktrees/tech-lead-SCH-029-SCH-031`. Both branches are based on `origin/main` 4267149028f04110691d41224ca5d00f8186aadb (merge-base).
- SCH-029: `4267149..2dd8d09` (a79a615, 2dd8d09), 12 files, +930/-11. Reviewable (production, non-test): +230/-8 across service.ts, rules.ts, types.ts, schemas.ts, the two new routes (skip, end), and client api.ts. I read every production hunk in full. I also read the test blocks that pin the Review focus entries (service.test.ts 2283-2292, 2412-2444, 2590-2609, 2637-2656) and the rules.test.ts discarded rows.
- SCH-031: `4267149..4fb9b01` (86102ea, 4fb9b01), 2 files, +205/-0, all tests (`room-rejoin.test.tsx`, a new `describe` in service.test.ts). No production change.
- Stack check: each branch's diff against `main` holds only its own two commits. The branches are independent, and no PR existed for either before this run.
- Checked against: INVARIANTS.md (all four apply to SCH-029's paths), PROJECT.md Open questions (none answered by this batch), and M2 Safety and contracts ("score must survive reconnects": end-from-revealed locks drinks in the same swap, and SCH-031 proves that reads do not change drinks).

## Blocker analysis (none found)

- Invariants. Room password gate: both routes call `authenticate`, then the host check, before any store read beyond auth. No answer before the reveal: a discarded round returns `answeredPlayerIds: []` and `myAnswer: null`, and `revealInput` ignores any stored reveal for it. Prompts hidden: no prompt list is added to any view. Matching: untouched.
- Contract: `RoomView.reveal` may be null in `ended`. The only existing consumer, `room-screen.tsx:138-146`, renders `RevealView`, which returns null for a null reveal (`reveal-view.tsx:154`), so nothing crashes. No current UI can produce a discarded room until the host-controls UI ticket lands.
- Concurrency: guard, then close, then swap, with a re-read on each retry. A finalize that races the operation either wins its swap first (the operation then gets `stale_state`) or loses and leaves an orphaned reveal that is never read. Lost swaps after the close leave the round closed in `answering`. The design accepts this: the next deadline-driven finalize reveals it, or the host retries.
- Security: no secrets, no new unauthenticated path, no widened permissions.

## Non-blocking notes

- Revert of #28 after a discarded room exists: a pre-change `revealInput` reads `getReveal` for a discarded `ended` doc and gets `internal` (or, if a finalize raced, the orphaned reveal). The impact is bounded by the 1-day room TTL, and it only matters once a host has used skip/end. Revert-safety therefore depends on how soon after merge it would happen. This is noted under the high rating, not a blocker.
- After every swap in a skip or end from `answering` is lost, the round is already closed. Players then get `round_closed` until the deadline plus grace triggers the reveal, or until the host retries. This is intended by the ticket (respec 1), but it is player-visible behavior under heavy contention.
- #28 and #29 both append a new `describe` at the same spot in `src/lib/game/service.test.ts` (after the `drinks` describe). Whichever merges second will need a trivial rebase conflict resolution.
- Neither PR names a GitHub issue (`Source` has no `GitHub issue #<n>`), so there is no Fixes or Refs line.

## Cleanup

Scratch removed after this report (see the handback for its status).
