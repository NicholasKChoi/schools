# SCH-079 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-079-short-answer-typo-suggestion.md

Summary: Bug, web-app, standalone, medium priority, risk standard, about 40 LOC, no dependencies. Cause: `singularize` in `src/lib/game/normalize.ts` shortens `blue` to key `blu`, and `maxEdits` in `src/lib/game/fuzzy.ts` then gives 0 edits (shorter key under 4). The same `isClose` call in `closePairs` (`match.ts`) has the same defect for the host's reveal suggestions, so the fix covers both. The ticket makes the edit allowance follow the answer's typed length (so a 4-letter word keeps its 1-edit tolerance) and keeps the 4-character floor, so `cat`/`bat` and `red`/`rod` stay not close. `normalizeAnswer`, grouping, and listed-answer matching do not change. Criteria cover: `bleu` suggests `blue`; the same pair merges at the reveal; short unrelated pairs do not collide; the longer-word behavior is pinned; listed and alias precedence are unchanged; README is fixed.

Diagram: none (single-component).

Notes:
- `git fetch origin` failed in the sandbox (ssh publickey denied), so I read the local `origin/main` (794de18), which may lag the real remote. The spec rests on `fuzzy.ts`, `normalize.ts`, `suggest.ts` and `match.ts` as they read there.
- I did not run a test to reproduce `bleu`; the cause is read from the code (`normalizeAnswer("blue")` gives `blu`, `bleu` stays `bleu`, distance 1, allowance 0).
- Design conflict to hand to the designer: M3.md Fuzzy section says all three fuzzy functions take `normalizeAnswer` keys. The fix measures the allowance on typed length, so that sentence needs an update. The ticket leaves the design doc out of scope. It sets no Open question, to avoid blocking before 2026-12-12.
- The implementer picks the mechanism (second key vs typed forms passed to a shared closeness function). The rule is fixed by the criteria.
- No overlap with open tickets. Lint passes (`ticket-lint.py --graph --spec`). A `low` self-check does not apply (risk standard).
- Docs line: README.md Answer correction. Not Docs: none, so no proposed docs item.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-079-short-answer-typo-suggestion.md
risk: standard
questions: 0
