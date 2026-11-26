# Tech-lead report, batch SCH-022

Decision: no blockers, no untested hotspots. Draft PR opened.

PR: https://github.com/NicholasKChoi/schools/pull/22 (base main), new, head 67652377104c587dfd49ac9806a8a07adf6455c0.

## Merge risk
**medium** - adds an optional field to the `RevealEntry` payload (public surface, backward-compatible); a revert undoes it and stored reveals without it still render.

## Review focus
- `src/lib/game/match.ts:79-89` - heading one value per group from the first member, never listed text or key; pinned by match.test.ts heading tests (first-member order, empty fallback, accepted-answer/key leak).
- `src/components/room/reveal-view.tsx:42-67` - stored reveal without `heading` falls back to first entry's answer; pinned by reveal-view.test.tsx fallback test.

## Reviewed
Range ccac500..6765237 (3 commits), 8 files, +196/-50 (about +72 non-test production). Invariants checked: no answer before reveal, one matching function, accepted answers host-only (heading derived from player text only), room password, prompts hidden. No violation. No issue line (ticket Source names no GitHub issue). Stack footer lists only #22 (SCH-023 has no PR).

## Notes
Rework-1 items were test-only mutation records; no production change. SCH-022 ticket doc updates to the M1 design are the manager's task per ticket Scope.
