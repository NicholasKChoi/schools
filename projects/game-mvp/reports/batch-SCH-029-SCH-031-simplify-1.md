# Batch SCH-029-SCH-031 simplify pass 1

## SCH-029 (sch-029-skip-prompt-end-game, tip 2dd8d09): trimmed pass, no change

Invoked /simplify via the Skill tool in the checkout. The skill's cleanup agents were not launched
as subagents; I applied its four angles (reuse, simplification, efficiency, altitude) to the
non-test diff against origin/main by hand, and found nothing worth changing:

- Skip and end routes mirror the sibling route handlers (same shape as remove/advance).
- skipRound and startRound share `answeringRound`; no duplication left.
- `matchesFrom` is already reused for end. The per-attempt `closeRound` in the retry loops is
  deliberate (documented in the doc comments).
- Considered collapsing the two identical-shaped `EndRequestSchema` variants into one
  `z.enum` object; skipped because the discriminated union matches `AdvanceRequestSchema`'s style
  and the change is churn with no real gain.

No files changed, no commit made, nothing pushed. No tests run (no code change).

simplify-proof: sch-029-skip-prompt-end-game no-change /simplify ran on this branch and changed nothing.

## SCH-031 (sch-031-rejoin-proof, tip 4fb9b01)

Not trimmed; skipped as instructed. No proof line.
