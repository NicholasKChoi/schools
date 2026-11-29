# SCH-063 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-063-report-card.md

Summary: "Turn the ended screen into a report card with a fish tally and the class superlatives". Feature, component web-app, milestone M5, risk standard, about 150 business-logic lines (`fish-tally.tsx`, `superlatives.ts`, `summary-view.tsx`, the ended branch of `room-screen.tsx`). Depends on SCH-057, SCH-058, SCH-059, SCH-060. Criteria cover `FishTally` (cap, groups of five, slash on full groups only, empty line height), `superlatives` (every tie case in the design), rank order, row content, the 15/16 player switch (one column cap 10, two columns cap 6), ended-screen order and the single "Report card" region, and the e2e fit (30 players, 375x667, both themes, no internal scroll). A second e2e case covers `MAX_PLAYERS` players with long names and reduced motion.

Diagrams: none (single-component change; the one-line sentence is used).

Open questions: none.

Notes for the manager:
- Fit risk. `r/[roomId]/page.tsx` has `py-8`, so the card starts at about 32 px. Fifteen compact rows at about 38 px take about 570 px, leaving about 65 px for the heading, "Class dismissed.", the water line and the link. This is tight. The ticket leaves the layout to the implementer. If it cannot fit, expect a bounce that trims the card chrome or the page padding.
- Fonts. The fit is measured with whatever font stack is loaded when this merges. SCH-064 (fonts) can change row heights, so it should re-run `look-report-card.spec.ts`. This is listed under Unverified assumptions.
- Overlap with siblings. SCH-062 (lobby/round/countdown) likely edits `room-screen.test.tsx` in other hunks (lobby and round tests). This ticket edits only the ended-phase tests and the `queryByText("Game over")` absence checks. SCH-061 and SCH-062 were not on disk when I wrote this, so I set no dependency on them. A merge conflict is possible but unlikely.
- Left out: the mockup's decorative doodle fish (not in the design's report card rules). Also dependent on SCH-060: the ended branch of `room-screen.tsx` after its edits.
- Lint: `ticket-lint.py --graph --spec` exits 0. It first flagged `src/components/fish/fish.tsx` as missing at the base, since SCH-059 adds it. I reworded the line to say it is a new file.

Lint self-check for low tickets: not applicable (risk standard; spec-gate runs the check).

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-063-report-card.md
risk: standard
questions: 0
