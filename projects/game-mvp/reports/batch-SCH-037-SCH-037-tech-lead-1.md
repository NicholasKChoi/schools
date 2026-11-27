# Tech-lead gate: batch SCH-037-SCH-037

## Decision

APPROVE: draft PR opened. No blockers and no untested hotspots.

## PRs

- https://github.com/NicholasKChoi/schools/pull/35, base `main`, **new**, head pushed `bc68999136cf902a572ab77cc6e2d83047fde7c5` (branch `sch-037-remove-player-never-lands-on-a-due-round`). Title set by `pr.sh create`; body set by `pr.sh body` ("body #35 rewritten").

### Merge risk
**low** - a revert fully undoes it; no API, schema, or error-code change (it reuses `stale_state`); the changed retry ordering is pinned by three new service tests.

### Review focus
- [`src/lib/game/service.ts:514-518`](https://github.com/NicholasKChoi/schools/pull/35/files#diff-1969cdbeff6edb4ca39959047cb6deee991ff4d44004353c13c587302ce0362dR514-R518) - if the due check is skipped or runs on a stale doc, a removal lands on a due `answering` round and the reveal silently omits the removed player's no-answer (schooled) entry - check that every attempt finalizes the doc it holds and that `continue` after a still-due finalize writes no removal - pinned by [`src/lib/game/service.test.ts`: on a due round whose finalize loses all its swaps, closes the round before any removal lands; on a due round where every swap is lost, gives stale_state without offering the removal while answering; finalizes a round that turned due during a lost swap before retrying the removal](https://github.com/NicholasKChoi/schools/pull/35/files#diff-a87cf852718c5c4aad3bb3903fe2079ffbcb5f0b89179862e24acc37b1988163R1713-R1756)

## What I reviewed

- Range: `9a0bb4c..bc68999` (merge base with origin/main `9a0bb4c`; 2 commits: 6b14313 fix, bc68999 test).
- Files: `src/lib/game/service.ts` (+5/-2, `removePlayer`), `src/lib/game/service.test.ts` (+83, three tests plus helpers in "removePlayer swap retries").
- Full check (risk high): read `removePlayer`, `finalizeRound`, `roundIsDue`, `storeReveal` in full. `finalizeRound` returns the re-read doc after its last lost swap, so the `continue` path re-finalizes a fresh doc on the next attempt; worst case is bounded at SWAP_ATTEMPTS x SWAP_ATTEMPTS swaps. Guards still run on each attempt after the finalize. Host check and `authenticate` unchanged.
- Test pinning: the three new tests assert no winning (or offered) swap writes the removal onto an `answering` doc, the `stale_state` code on exhaustion, and the removed player's no-answer entry in the reveal; the third asserts the round is `answering` before the hook (rework 1).
- Stack check: standalone on main; diff holds only this task. `git merge-tree` against current origin/main (`4ffc34c`, SCH-038/039 merged) is clean, so no rebase needed.
- Invariants (password gate, one matching function, prompts hidden, no answer before reveal): none violated. No open question answered. No issue line (ticket Source names no `GitHub issue #<n>`).

## Non-blocking notes

- Small behavior shift: on a due round where every swap is lost, the call now returns `stale_state` before evaluating the not-found / already-removed guards (previously those guards could answer first). Both are existing codes; `stale_state` is retryable, so a retry reaches the guard. Stated in the PR's Invariants and scope section.
- Each attempt adds one `listAnsweredIds` read (`roundIsDue` after the finalize). Negligible.
- Report counter: written at the `-1` path the manager gave (no file there), although `batch-SCH-037-SCH-037-suite-1.md` already uses n=1 for this id.
