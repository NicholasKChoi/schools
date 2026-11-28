# Tech-lead gate: batch SCH-041-SCH-044

## Decision

PASS: no blockers and no untested hotspots. I pushed all four branches and opened four stacked draft PRs. All four are new.

## PRs (bottom to top)

### #37 https://github.com/NicholasKChoi/schools/pull/37
Base `main`, branch `sch-041-submit-time-correction`, new, head pushed `eb2fe20aa2a7acf6015957f75c651e577d732fa0`.

## Merge risk
**high** - the `/answer` success body changes from always a room view to a room view or a suggestion, a contract an open phone tab still running the previous bundle reads (it would apply `{ suggestion }` as a room view until reloaded).

## Review focus
- [`src/lib/game/service.ts:387-388`](https://github.com/NicholasKChoi/schools/pull/37/files#diff-1969cdbeff6edb4ca39959047cb6deee991ff4d44004353c13c587302ce0362dR387-R388) - if the suggestion check moved after the store write, a close answer would be stored as typed and could close the round on the last answer - check the check runs after the auth, round, deadline, and empty checks and before `store.submitAnswer` and `finalizeRound` - pinned by [`src/lib/game/service.test.ts`: returns the suggestion for a close answer, stores nothing, and does not close the round on the last answer](https://github.com/NicholasKChoi/schools/pull/37/files#diff-a87cf852718c5c4aad3bb3903fe2079ffbcb5f0b89179862e24acc37b1988163R814-R834)
- [`src/components/room/round-view.tsx:98-124`](https://github.com/NicholasKChoi/schools/pull/37/files#diff-9451290c0b7c772cdc4b618c3514f4c44a0871444e57b845f3339d942c6c358bR98-R124) - a stale suggestion could send the entry name for text the player has since changed, or a suggestion could be applied as a room view - check `sent` uses the entry only while the text still equals the text that produced it, and a suggestion never reaches `applyView` or `refresh` - pinned by [`src/components/room/round-view.test.tsx`: RoundView answer correction](https://github.com/NicholasKChoi/schools/pull/37/files#diff-3a17e07df63d3e3b8bc4306c1aa9b3897d866887f2ea07be2f5c72f6ce5ed286R302-R377)
- [`src/lib/game/suggest.ts:24-38`](https://github.com/NicholasKChoi/schools/pull/37/files#diff-ebb0b710b73f27d40df0acf1cec2c540af572a0913e6a519bf22e82c27a512b4R24-R38) - a wrong precedence (alias before exact name, or a tie going to a later entry) corrects a valid answer to the wrong entry - check exact name returns null first, then the lowest-index alias hit, then the smallest distance with ties to the lower entry - pinned by [`src/lib/game/suggest.test.ts`: suggestEntry table](https://github.com/NicholasKChoi/schools/pull/37/files#diff-b0ec2de63ecd3969aeff368f6335436ca2a31efdd266424e8964cad68e3d2b05R21-R41)

### #38 https://github.com/NicholasKChoi/schools/pull/38
Base `sch-041-submit-time-correction`, branch `sch-042-reveal-merge-suggestions`, new, head pushed `42848711856d0c7852529bee929a6774610ddef1`.

## Merge risk
**medium** - the room view's reveal gains an optional host-only `suggestions` field and the stored reveal gains the same optional field; both are additive and a revert undoes them.

## Review focus
- [`src/lib/game/rules.ts:248-277`](https://github.com/NicholasKChoi/schools/pull/38/files#diff-948dd3c43863b4a97002fa4e5fd583cb8757f5e1669bf3f817c386f19c02c143R248-R277) - a filter that read group numbers from the reviewed reveal (renumbered after a merge) would keep merged pairs or drop live ones, and a missed role or phase check would send the pairs to every player - check membership is read from `rawReveal`, the field is always deleted before it is set, and only host plus revealed gets it - pinned by [`src/lib/game/rules.test.ts`: buildRoomView suggestions](https://github.com/NicholasKChoi/schools/pull/38/files#diff-38f6521fc075581ed938f86c8de4fbdf4175f47c096daeecaef4860a7d13f024R610-R637)
- [`src/lib/game/match.ts:60-74`](https://github.com/NicholasKChoi/schools/pull/38/files#diff-df29d11cf4830f5a5bcf7015ae6e5e71d17cbbbfea16996b4aa1c9289911f7a7R60-R74) - pairing a listed group, or numbering a pair by position in the unlisted subset instead of its raw group, makes Merge join the wrong groups - check pairs use raw group numbers, `a < b`, and skip listed heads - pinned by [`src/lib/game/match.test.ts`: computeReveal suggestions table](https://github.com/NicholasKChoi/schools/pull/38/files#diff-8d4633775cc1adaa376f5720710e2050a5d445cfa243386aa5f8a6b7085aafbaR433-R455)

### #39 https://github.com/NicholasKChoi/schools/pull/39
Base `sch-042-reveal-merge-suggestions`, branch `sch-043-draft-answers-server`, new, head pushed `3a31e55bede48c5e0d9d74d9fc3c65012bc8df3d`.

## Merge risk
**high** - a new unauthenticated endpoint that spends on a paid external API: the rate limit and the fail-closed counter are the only per-client spend guard, and a spent call cannot be reverted.

## Review focus
- [`src/lib/draft/draft.ts:94-109`](https://github.com/NicholasKChoi/schools/pull/39/files#diff-9e3823fb1cecc9512201ecd0cca3b695bfae36931f6a26703fe98ddd56036011R94-R109) - a counter that failed open (a thrown or non-integer count treated as zero) lets one client spend without limit - check every thrown or non-positive-integer count is `draft_unavailable` and only a count above the hourly cap is `rate_limited` - pinned by [`src/lib/draft/draft.test.ts`: draftAnswers rate limit](https://github.com/NicholasKChoi/schools/pull/39/files#diff-6f6fa44f84826bce5073dfcd2b1b3cad812392b91740babeb7ff6a11f88f5664R188-R219)
- [`src/lib/draft/draft.ts:138-162`](https://github.com/NicholasKChoi/schools/pull/39/files#diff-9e3823fb1cecc9512201ecd0cca3b695bfae36931f6a26703fe98ddd56036011R138-R162) - counting before the cache read would rate-limit free cache hits, and a regenerate that read the cache would never reach Claude - check the order: key, cache read unless regenerate, count, generate, cache write - pinned by [`src/lib/draft/draft.test.ts`: serves a hit with cached: true without counting it or calling the generator; on regenerate skips the cache read, counts, generates, and overwrites the cache](https://github.com/NicholasKChoi/schools/pull/39/files#diff-6f6fa44f84826bce5073dfcd2b1b3cad812392b91740babeb7ff6a11f88f5664R136-R160)
- [`src/lib/draft/claude.ts:34-68`](https://github.com/NicholasKChoi/schools/pull/39/files#diff-2d303335e4146dc24f5f1733f37f07945973048e9960e9a4a352e239e0e14336R34-R68) - a deadline per attempt instead of one over the call lets a timeout plus a retry outlive the route's 150 s, so the platform kills the function after the spend - check one signal and one timer cover both attempts and the timer is cleared - pinned by [`src/lib/draft/claude.test.ts`: rejects by DRAFT_TIMEOUT_MS from the start, with the one signal of every attempt aborted](https://github.com/NicholasKChoi/schools/pull/39/files#diff-f423c72964e67b1c361e6309c8fa2178be14433d63e6d19a61a11d0192808b2eR111-R128)

### #40 https://github.com/NicholasKChoi/schools/pull/40
Base `sch-043-draft-answers-server`, branch `sch-044-draft-answers-form`, new, head pushed `3a2e5c5204a22c5cfa0f8df45ab3ca8bae1b6e84`.

## Merge risk
**low** - a revert fully undoes it, it changes no public surface (it calls the existing draft endpoint), and component tests pin the queue, the collapsed cards, Regenerate, and Create while drafting.

## Review focus
- [`src/components/create-room-form.tsx:220-249`](https://github.com/NicholasKChoi/schools/pull/40/files#diff-e878efce88b564cb0108d874ae9182017b7394c37cf315cddcaee054402145e5R220-R249) - a slot that is not freed on failure or on a removed card stalls the queued cards in "Drafting…", which keeps Create disabled until reload - check every settled call decrements `activeDrafts` and starts the next job, and removed cards leave the queue - pinned by [`src/components/create-room-form.test.tsx`: a failed call / a call whose card was removed in flight frees its slot for the next queued target](https://github.com/NicholasKChoi/schools/pull/40/files#diff-18efb37bd7a1976e63aba60fb8a9a1d25d61409d0438e8ff2570f2b161442c9bR480-R500)

## What I reviewed

- Scratch checkout `tech-lead-SCH-041-SCH-044` at `3a2e5c5`. The bottom base is `1ad9933`, the merge-base with `origin/main` and also the tip of `origin/main`. The combined diff is `1ad9933...3a2e5c5`: 15 commits across the four tasks.
- Stack check: linear. Each branch is an ancestor of the one above it, and each per-task diff holds only that task's files. None of the branches had a PR or a remote branch before this run.
- Per-task diffs, every file of production code read:
  - SCH-041: 16 files, +677/-29. Hand-written code is +87/-11 (`suggest.ts`, `service.ts`, `round-view.tsx`, `api.ts`, `types.ts`, the answer route).
  - SCH-042: 14 files, +709/-13. Hand-written code is +171/-10 (`match.ts`, `rules.ts`, `review.ts` comment, `service.ts`, `types.ts`, `merge-suggestions.tsx`, `reveal-view.tsx`, `review-controls.tsx`).
  - SCH-043: 25 files, +1627/-19. Hand-written code is +468/-15, excluding the lockfile: `draft.ts`, `claude.ts`, `deps.ts`, `draft-store.ts`, `store/index.ts`, `redis.ts` exports, the drafts route, limits, errors, schemas, types, the client wrapper, README, `package.json`.
  - SCH-044: 4 files, +1072/-32. Hand-written code is +194/-23 (`create-room-form.tsx`).
- Checked against INVARIANTS.md (all five rules), the M3 design doc's Safety and contracts section, and PROJECT.md Decisions and Open questions. Neither open question (timer length; normalization beyond case, punctuation, and whitespace) is answered by this batch.
- For each Review focus entry I read the assertions of the test cited for it. The PR bodies have no `Fixes`/`Refs` line, because no ticket Source names a GitHub issue. Preview checks appear only on #39, the one ticket with Unverified assumptions.

## Non-blocking notes

- **Deploy skew on `/answer` (#37):** a phone tab still running the bundle from before the deploy would hand a `{ suggestion }` body to `applyView` as a room view. This is transient and a reload fixes it. I recorded it as #37's high Merge risk factor rather than a blocker.
- **`/api/drafts` and the prompt rule (#39):** the endpoint is unauthenticated and keyed only by prompt text, as the design specifies. A player who knows a played prompt's text can fetch the cached Claude draft for it, which may be the host's starting list. This is consistent with the "players are honest" decision and the approved design. I note it against "Prompts stay hidden until played" only as a known exposure, not a violation.
- **Rate limit relies on Vercel (#39):** the limit trusts the first `x-forwarded-for` value. That holds only because Vercel sets this header itself. It is listed as an Unverified assumption and a Preview check, and the Console spend cap is the backstop.
- **Possible double draft (#40):** a double tap on Draft answers before the next render could queue the same targets twice. The button is disabled once `drafting` renders and the server rate limit bounds the cost, so this is minor and I cite no producer beyond a fast double tap.
- **Attribution line placement:** the factory template puts the stack footer last ("from here to the end"), so I placed the "Generated with Claude Code" line just above the `<!-- cf-stack -->` marker in each body instead of at the very end.
- Titles were set by `pr.sh create`.
- Deferred cleanup: none expected. The scratch is removed after this report is written.
