# M1 research 1: board items for M1 criteria and backlog triage

Depth: frame. Sources read: MILESTONES.md section M1 (lines 5-26), templates/QUESTIONS.md, templates/ticket.md (Priority: blocker | high | medium | low, line 13). No web, no new facts gathered. The reports/ directory was empty, so this is n=1.

Note on priority: the board's `priority` field takes high | standard | low. The ticket template's Priority (blocker | high | medium | low) is a different scale, so for items 2-5 the ticket priority is stated in the recommendation and body, and the board priority is left at the default (standard). Item 1 uses priority=high.

Unverified: whether the BACKLOG.md bullets carry more detail than the one-line titles given in the task. Wording of items 2-5 rests on the manager's rationale only.

## Item 1 (board.py add)

- question=Confirm the 7 things that must work for the first playable game? Yes: tickets get planned against them
- kind=confirmation
- blocks=M1
- priority=high
- options=A) Approve all 7: planning starts on them | B) Not yet: I will reply with what to change
- recommendation=A: they cover the whole loop from create room to finished game on real phones
- research=reports/M1-research-1.md

Body lines:

You set what "done" means for the first milestone; planning cannot start until you agree.
- Home page: host makes a room with a password and a list of prompts, each with accepted answers, and gets a shareable link (the starter page goes away).
- Joining: a player opens the link, enters the password and a name; every phone sees the player list update with no reload. At least 30 players per room.
- Host runs the game: starts it and advances prompts. Players see only the current prompt, never later prompts or the answer lists.
- Answering: one answer per player per round; phones show who has answered, not what. Round ends when everyone answered or the timer runs out; a timed-out player has no answer.
- Reveal: all answers show at once; schooled players are marked. Answers are compared after ignoring case, punctuation, spacing, plurals, and must match the accepted list exactly. Two unlisted answers count as the same if identical after that cleanup.
- Shared storage: room state lives in an external store so every Vercel server instance agrees; the game ends after the last prompt.
- Proof: a full game with at least 3 phones is played on a Vercel preview.
- Not in this milestone (comes next): fuzzy (typo-tolerant) matching, drink counting and summary, host controls (skip, kick, end game), rejoining, rooms expiring after 1 day.

## Item 2 (board.py add)

- question=Add a browser test setup (Playwright) as a standalone chore? Yes: one ticket, one PR
- kind=decision
- blocks=backlog
- options=A) Standalone bug | B) Standalone chore: one ticket now, medium priority | C) Debug it first | D) Make it a milestone | E) Docs only | F) Drop it
- recommendation=B: medium priority; the automatic acceptance check skips every ticket without it, and milestone 1 is multi-phone realtime
- research=reports/M1-research-1.md

Body lines:

You decide whether browser-test infrastructure is worth a PR to review now; the first milestone's tickets run without automatic acceptance checks until it exists.
- Backlog entry: build an acceptance harness with Playwright (browser end-to-end tests).
- Without it every ticket's acceptance gate is skipped, so multi-phone behavior is only checked by hand.
- Suggested ticket priority: medium.

## Item 3 (board.py add)

- question=Add a unit test runner (Vitest) and an npm test command as a standalone chore? Yes: one ticket, one PR
- kind=decision
- blocks=backlog
- options=A) Standalone bug | B) Standalone chore: one ticket now, high priority | C) Debug it first | D) Make it a milestone | E) Docs only | F) Drop it
- recommendation=B: high priority; builders have no way to check the answer-matching logic without it
- research=reports/M1-research-1.md

Body lines:

You decide whether this goes ahead of the game tickets; the answer cleanup and matching rules cannot be tested properly until it exists.
- Backlog entry: add Vitest and an `npm test` script.
- Today there is no test command at all, so matching and normalization code ships unchecked.
- Suggested ticket priority: high.

## Item 4 (board.py add)

- question=Add GitHub Actions CI (checks on every PR) as a standalone chore? Yes: one ticket, one PR
- kind=decision
- blocks=backlog
- options=A) Standalone bug | B) Standalone chore: one ticket now, medium priority | C) Debug it first | D) Make it a milestone | E) Docs only | F) Drop it
- recommendation=B: medium priority; useful once tests and a typecheck exist, so it should follow them
- research=reports/M1-research-1.md

Body lines:

You decide whether automated checks on every pull request are worth setting up now; nothing else waits on this.
- Backlog entry: add GitHub Actions CI.
- Most useful after the test runner and typecheck chores land, since it would run those.
- Suggested ticket priority: medium.

## Item 5 (board.py add)

- question=Add a typecheck npm script as a standalone chore? Yes: one small ticket, one PR
- kind=decision
- blocks=backlog
- options=A) Standalone bug | B) Standalone chore: one small ticket now, low priority | C) Debug it first | D) Make it a milestone | E) Docs only | F) Drop it
- recommendation=B: low priority; a tiny change that gives builders and CI a type check
- research=reports/M1-research-1.md
- priority=low

Body lines:

You decide whether this small cleanup is worth a PR now; nothing else waits on it.
- Backlog entry: add a typecheck script (type errors checked without a full build).
- Suggested ticket priority: low.

## Open points for the manager

- Options for items 2-5 are one-line labels; board buttons cut at 80 characters, and these stay under that for the leading choice text. Letter C (debug) and D (milestone) are included because the manager's option set lists them; they are unlikely answers for these four.
- Item 1's option B is "Not yet" with the change sent as a reply, per the template's rule against "change: <what>" options.
