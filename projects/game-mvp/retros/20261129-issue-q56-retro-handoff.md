# Issue draft (engine, standard): A drive clears the milestone-close retro handoff while the retro is still due

**Problem.** In game-mvp, M4 closed without a retro, and nothing flagged it:

- `run-20261129-123230.md` 12:32: `pick: retro (M4 criteria all done, retro.lastRun 2026-11-28 predates SCH-054 integrated ...)`. The drive filed the handoff Q56 ("run the M4 retro") and stopped.
- `run-20261129-123320.md` 12:33: the next pass logged `answer: Q56 deleted (retro ran 2026-11-28)`, then `pick: milestone M5`, and filed the M5 design handoff (Q57).
- The 2026-11-28 retro (`retros/20261128.md`) covered M3, with the window ending at state commit `52eee2e` (2026-11-28 11:42). Every M4 ticket came later. SCH-051 was created at 17:25 that day, and PRs #47 to #51 merged on 2026-11-29. None of M4 (29 state-branch commits) is in any retro window.

Nothing changed between the two passes. `checkpoint.json` `retro` was still `{lastRun: 2026-11-28, ...}`, and the `next` trigger ("every criterion is `done`, and `retro.lastRun` predates the last row reaching `integrated`") still held: 2026-11-28 is before SCH-054's 2026-11-29 integration. The 12:33 pass skipped the retro rule and went to "Next milestone", which comes later in the list.

**Cause.**

1. `commands/manage.md:1157` (handoff items): "On an answer, or once its condition clears (the retro ran, `stateVersion` is current), delete it." "The retro ran" is not tied to anything checkable. The manager read it as "a `retro.lastRun` exists", matched the M3 retro's date, and deleted the handoff for a retro that had not run. The rule that files the handoff is precise, but the rule that clears it is not.
2. With Q56 gone, the pass picked M5 even though the retro row in `next` (`commands/manage.md:1000`) comes before "Next milestone" and still matched. This suggests the manager treated the deleted handoff as proof that the retro was done.
3. Separately, the trigger compares dates, so a retro and a milestone's last integration on the same day never trigger. Here M4's work began on the same date as the M3 retro (2026-11-28). If M4 had closed that day, the trigger itself would have missed it. `retro.sha` (the pinned window end that `retro-gather.sh record` writes) already gives an exact test.

**Fix.**

- `commands/manage.md` handoff clearing: a retro handoff clears only when `checkpoint.json` `retro` was recorded after the handoff was filed, meaning `retro.sha` differs from its value at filing (write that value into the handoff item, or compare it with the handoff's commit). Never clear it on the date alone. Keep the other examples (`stateVersion` is current) as they are.
- `commands/manage.md:994` and `:1000` (both retro triggers): "`retro.lastRun` predates its last row reaching `integrated`" becomes "the milestone's last row reached `integrated` in a state-branch commit after `retro.sha`" (`git merge-base --is-ancestor retro.sha <that commit>` with the two not equal). Fall back to the date comparison only when `retro.sha` is absent.
- A deterministic check would make this testable. Either `next.sh` reports `retro-due` (it reads the graph and the checkpoint), or the handoff-clearing step runs the same check before deleting. Prose alone let two passes disagree about the same state.

**Acceptance.**

- A drive pass with every criterion `done`, the last row integrated after `retro.sha`, and an open retro handoff keeps the handoff and does not pick the next milestone.
- A retro recorded on the same date as the milestone's last integration, but before it in the state branch, still triggers the retro.
- After `retro-gather.sh record` advances `retro.sha` past the milestone's last integration, the next pass deletes the handoff and picks the next milestone.

**Evidence.** game-mvp `reports/run-20261129-123230.md`, `reports/run-20261129-123320.md`, `reports/run-20261129-123400.md`. State commits `0223801` (SCH-054 integrated, retro handoff) and `92e084e` (Q56 cleared, M5 handoff). `retros/20261128.md` header (window `7d7b9fb..52eee2e`).

**Related (separate, same checkpoint).** game-mvp's `checkpoint.json` holds `retro: {lastRun, stateSha}`, from an earlier retro. `scripts/retro-gather.sh:129` accepts only `lastRun` and `sha` and exits 1 on any other key, so the next retro fails at Gather until the key is renamed. Either add a `migrate-state.sh` step (`stateSha` → `sha`), or have `retro-gather.sh` read `stateSha` as a legacy alias.
