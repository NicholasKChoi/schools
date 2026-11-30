# SCH-062 ticket report 3 (re-spec 1)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-062-lobby-tank-water-line.md

- Scope 3 now names the mechanism: CSS only (`hidden motion-safe:block`, the mockup's `.still .bar .bub { display: none }`), with no matchMedia call in Countdown, so a missing matchMedia is not a case there.
- New (respec 1) e2e criterion in look-lobby-round.spec.ts: under reducedMotion "reduce" no bubble is visible. With no preference three bubbles are displayed and running an animation.
- Scope 5 now says how unit tests query the slip: by the answer element plus the surrounding words, never one getByText on the whole sentence. Playwright getByText is unaffected.
- Appended `## Re-spec 1 - 2026-11-29`. Other content is unchanged. ticket-lint printed no errors, only the sibling-overlap warnings already in the gate report (shared read-only names, no shared edits except long-text-wrap.spec.ts, where the edits are in different places, so parallel is fine).

## Verdict

verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-062-lobby-tank-water-line.md
risk: standard
questions: 0
