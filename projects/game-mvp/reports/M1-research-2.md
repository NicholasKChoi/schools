# M1-research-2: backlog triage drafts (depth: frame)

Source: /home/choin/git/schools/.claude/code-factory/BACKLOG.md (lines 3-8), MILESTONES.md for context. No new facts gathered; unverified beyond what the backlog bullets state.

## Item 1

question: Ready-made, editable prompt packs for hosts: how should this be tracked?
kind: decision
blocks: backlog
options: A) Standalone bug | B) Standalone chore | C) Debug: cause unknown | D) Milestone: plan it as its own feature | E) Docs | F) Drop: not wanted
recommendation: D: it adds new behavior (packs the host can start from and edit) and needs design, so it is not a bug or chore

body:
Only you can decide whether starting from a ready-made pack belongs in the product and where it is tracked; nothing else waits on this.
- The idea: a host starts a game from a hand-written pack of prompts with accepted answers (no AI), then edits it, instead of typing every prompt.
- Why: Jackbox and Kahoot both ship content, so hosts do not start from a blank page.
- Fit: it extends "host creates a room with prompts" in the first milestone, so it would be a new milestone or a late addition to M1, not a fix.
- Cost: someone has to write the packs, and the edit flow needs design.

## Item 2

question: Host picks when a round starts: how should this be tracked?
kind: decision
blocks: backlog
options: A) Standalone bug | B) Standalone chore | C) Debug: cause unknown | D) Milestone: plan it in M2 | E) Docs | F) Drop: not wanted
recommendation: D: it is your own request, adds host control behavior, and fits M2's host controls

body:
Only you can decide where your own request lands; nothing else waits on this.
- The request: the host chooses when each round starts instead of it starting automatically. You raised it when approving the M1 design.
- Not a bug: nothing is broken today, this is new behavior.
- Fit: M2 already lists host controls (skip prompt, kick player, end game), so this sits beside them.
- Alternative: moving it into M1 would grow the first milestone before anyone has played it.

## Item 3

question: 3 old follow-ups from the setup ticket: keep the defects only?
kind: decision
blocks: backlog
options: A) Keep defects only | B) Triage each | C) Drop all
recommendation: A: all three are defects in the dev tooling, and two of them overlap, so one fix covers both

body:
Only you can decide how much cleanup is worth your review time; nothing else waits on this. All three are dev-tooling issues, none changes what players see.
- Typecheck fails on a fresh checkout until a generated types folder exists, which affects the planned typecheck script and CI step order. Defect (the check fails now). Tag: chore.
- Lint (which includes the typecheck) fails the same way on a fresh checkout; earlier "lint passed" may have relied on a leftover build. Defect, same cause as the line above. Tag: chore. Fix both by generating types first.
- Running the tests in the main checkout also picks up tests from the factory's work folders, so results can be wrong. Defect. Tag: chore.
- Nits: none.

## Item 4

question: 1 old follow-up from the page-styling ticket: drop it?
kind: decision
blocks: backlog
options: A) Keep defects only | B) Triage each | C) Drop all
recommendation: C: nothing is wrong today; it is a risk that a Google Fonts outage could fail a build

body:
Only you can decide whether a rare outside outage is worth a ticket; nothing else waits on this.
- The app loads its fonts from Google at build time, so if Google Fonts is down, the CI build fails until it recovers. Nothing fails now. Nit (risk only). Tag if kept: chore (host the fonts locally).
- Defects: none.
