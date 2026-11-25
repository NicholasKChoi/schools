# Simplify report: SCH-013, SCH-014

Style sources (AGENTS.md, eslint.config.mjs, tsconfig.json) and common.md loaded; LESSONS.md has no entries.

## SCH-013 (sch-013-game-service-rounds)
/simplify ran with 4 review agents (reuse, simplification, efficiency, altitude).
Applied in src/lib/game/service.ts:
- `storeReveal` reads answers, prompt, and players in parallel after `closeRound`.
- `submitAnswer` shares one `closeAndThrow` for its two finalize-then-`round_closed` paths.
- Reworded the `SWAP_ATTEMPTS` comment.

Skipped (behavior or scope risk, or outside the diff):
- Shared swap-retry helper (the two loops differ in how they exhaust).
- Finalize-on-load moved into `authenticate`.
- Exporting one display-text helper across match.ts, parse-answer-lines.ts, schemas.ts (touches files outside the diff).
- Reusing `room.players` or one answers read to cut store reads (changes read-timing semantics).
- Test-helper merges (`losingSwaps`, `settledCodes`).

Tests, lint, typecheck: pass (563 passed, 58 skipped).

simplify-proof: sch-013-game-service-rounds commit 0be897cdafa7e68c10661f628759ae34ca11cfc7

## Rebase
- `checkout.sh fetch` exited 0 (run before merge-base, because the 013 branch did not exist in the 014 checkout and merge-base could not resolve it).
- Fork point: 2562055ce3bdad1067c642ca72c0d8a63144a5b4.
- `git rebase --onto sch-013-game-service-rounds 2562055ce3bdad1067c642ca72c0d8a63144a5b4 sch-014-round-countdown-reveal-views` exited 0 with no conflicts. 014 is now stacked on the trimmed 013 tip.

## SCH-014 (sch-014-round-countdown-reveal-views)
/simplify ran on the new base. Applied: extracted the duplicated mounted-ref effect from host-controls.tsx and round-view.tsx into `useMounted` in src/lib/client/use-mounted.ts. The other components were already clean.

Tests, lint, typecheck: pass (611 passed, 58 skipped).

simplify-proof: sch-014-round-countdown-reveal-views commit 101cfda9ce7a475649fd5986660451bc619cefab

## Final tips
- sch-013-game-service-rounds: 0be897cdafa7e68c10661f628759ae34ca11cfc7
- sch-014-round-countdown-reveal-views: 101cfda9ce7a475649fd5986660451bc619cefab (parent chain: 014 commits, then 013 tip)

Nothing pushed.
