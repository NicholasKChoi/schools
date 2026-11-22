# Schools MVP: Questions

Open owner questions. The manager adds and deletes items with `bot/board.py`; the Discord bot fills
`thread` and the Answer section. An answered item stays until the manager routes the answer (manage.md
Owner answers), then the manager deletes it.

The owner answers on a phone, in Discord, without the repo: by tapping an option button or replying in
the item's thread. A research agent drafts each item (manage.md Owner questions), and the debugger
drafts repro items. Write every item to these rules:

- **Title**: the decision in plain words. A yes/no item also says what happens on yes. Never
  "Approve <file>": name what is decided, not the document it sits in.
- **Why you**: the body's first line says what only the owner can settle here (taste, risk, cost,
  intent, access) and what waits on it.
- **Owner's terms**: say what the owner would see, pay, or risk. No ticket, contract, criterion, or
  section ids, and no env var or function names the owner never sets. An id that must appear carries
  its title (board.py glosses `blocks`).
- **One decision per item**: separate choices go in separate items. Entries share an item only when
  each gets the same options and the owner would likely answer them alike (standalone bugs to fix). Never
  bundle choices behind one approval.
- **Tappable options**: every option is a complete answer. No "change: <what>", "name them", or
  "all except". The button shows `<letter>) <option>` cut at 80 characters, so lead with the choice
  and put the tradeoff after a colon. Anything the options miss, the owner sends as a reply.
- **List, never count**: each entry the answer covers gets its own line saying what it is and its
  recommendation. Past about 6 entries, split into items titled `<topic> 1/3`, `2/3`, ...
- **Owner tasks can be skipped**: an item that asks the owner to do something (reproduce, run a
  live check, test on a device) has a tappable option to skip it, and the body says what proceeds on
  skip and what is left unverified.
- **Handoffs**: a `handoff` item asks the owner to run something a headless drive cannot (a retro,
  an upgrade, a command outside the sandbox). The title is the action; the body gives the exact
  command and where to run it, what waits on it, and what proceeds without it.
- **Answerable as is**: the owner never has to open a file. The research report is for later
  reading. At most three findings, each with its numbers; Discord cuts a message near 1900
  characters.

Each item has this shape:

    ## Q<n>: <the question, one line>
    kind: decision | confirmation | repro | handoff
    blocks: <task ids or milestone, comma-separated; glossed with titles on add>
    options: A) <option>: <tradeoff> | B) <option>: <tradeoff>
    recommendation: <option letter>: <one line why>
    research: <report path relative to PROJECT_DIR>
    priority: high | standard | low   (optional; orders the queue, default standard)
    queued: yes                       (board.py only: over PROJECT.md maxOpenQuestions, not posted yet)
    thread: <Discord thread id; bot only>
    answered: <UTC time> <source>

    <why only the owner can answer, and what waits on it>
    - <entry or finding, with numbers>

    ### Answer
    <the owner's answer; empty while open. The bot saves files the owner attaches under
    reports/attachments/ and appends one `Attached: <path>` line per file>

An example, one of three items split from a backlog triage:

    ## Q64: Bug fixes 1/3: fix these 3 as standalone tickets? Yes: tickets now, PRs follow
    kind: confirmation
    blocks: backlog
    options: A) Fix all 3: about 3 small PRs to review | B) None now: they stay in the backlog
    recommendation: A: each is small, and the first breaks saving for anyone reusing a name

    You decide which defects are worth your review time now; nothing else waits on this.
    - Saving a build under a name already taken shows a server error instead of "name taken". High.
    - The timeline's last row hides behind the footer at 1280x800. Medium.
    - A deleted build's link shows a blank page instead of "not found". Low.

next: Q6

## Q1: Confirm the 7 things that must work for the first playable game? Yes: tickets get planned against them
kind: confirmation
blocks: M1 (A room of friends can play schools on their phones)
options: A) Approve all 7: planning starts on them | B) Not yet: I will reply with what to change
recommendation: A: they cover the whole loop from create room to finished game on real phones
research: reports/M1-research-1.md
priority: high
thread: 1573913333424328885
answered: 2026-11-22T04:12Z discord

You set what "done" means for the first milestone; planning cannot start until you agree.
- Home page: host makes a room with a password and a list of prompts, each with accepted answers, and gets a shareable link (the starter page goes away).
- Joining: a player opens the link, enters the password and a name; every phone sees the player list update with no reload. At least 30 players per room.
- Host runs the game: starts it and advances prompts. Players see only the current prompt, never later prompts or the answer lists.
- Answering: one answer per player per round; phones show who has answered, not what. Round ends when everyone answered or the timer runs out; a timed-out player has no answer.
- Reveal: all answers show at once; schooled players are marked. Answers are compared after ignoring case, punctuation, spacing, plurals, and must match the accepted list exactly. Two unlisted answers count as the same if identical after that cleanup.
- Shared storage: room state lives in an external store so every Vercel server instance agrees; the game ends after the last prompt.
- Proof: a full game with at least 3 phones is played on a Vercel preview.
- Not in this milestone (comes next): fuzzy (typo-tolerant) matching, drink counting and summary, host controls (skip, kick, end game), rejoining, rooms expiring after 1 day.

### Answer
A) Approve all 7: planning starts on them

## Q2: Add a browser test setup (Playwright) as a standalone chore?
kind: decision
blocks: backlog
options: A) Standalone bug | B) Standalone chore | C) Debug it first | D) Make it a milestone | E) Docs only | F) Drop it
recommendation: B, Priority medium: the acceptance check skips every ticket without it, and M1 is multi-phone realtime
research: reports/M1-research-1.md
thread: 1573913336528244778
answered: 2026-11-22T04:12Z discord

You decide whether browser-test infrastructure is worth a PR to review now; the first milestone's tickets run without automatic acceptance checks until it exists.
- Backlog entry: build an acceptance harness with Playwright (browser end-to-end tests).
- Without it every ticket's acceptance gate is skipped, so multi-phone behavior is only checked by hand.
- Suggested ticket priority: medium.

### Answer
F) Drop it

## Q3: Add a unit test runner (Vitest) and npm test as a standalone chore?
kind: decision
blocks: backlog
options: A) Standalone bug | B) Standalone chore | C) Debug it first | D) Make it a milestone | E) Docs only | F) Drop it
recommendation: B, Priority high: builders have no way to check the answer-matching logic without it
research: reports/M1-research-1.md
thread: 1573913339564920934
answered: 2026-11-22T04:12Z discord

You decide whether this goes ahead of the game tickets; the answer cleanup and matching rules cannot be tested properly until it exists.
- Backlog entry: add Vitest and an `npm test` script.
- Today there is no test command at all, so matching and normalization code ships unchecked.
- Suggested ticket priority: high.

### Answer
B) Standalone chore

## Q4: Add GitHub Actions CI (checks on every PR) as a standalone chore?
kind: decision
blocks: backlog
options: A) Standalone bug | B) Standalone chore | C) Debug it first | D) Make it a milestone | E) Docs only | F) Drop it
recommendation: B, Priority medium: useful once tests and a typecheck exist
research: reports/M1-research-1.md
thread: 1573913342924296263
answered: 2026-11-22T04:12Z discord

You decide whether automated checks on every pull request are worth setting up now; nothing else waits on this.
- Backlog entry: add GitHub Actions CI.
- Most useful after the test runner and typecheck chores land, since it would run those.
- Suggested ticket priority: medium.

### Answer
B) Standalone chore

## Q5: Add a typecheck npm script as a standalone chore?
kind: decision
blocks: backlog
options: A) Standalone bug | B) Standalone chore | C) Debug it first | D) Make it a milestone | E) Docs only | F) Drop it
recommendation: B, Priority low: a tiny change that gives builders and CI a type check
research: reports/M1-research-1.md
priority: low
thread: 1573913346036731994
answered: 2026-11-22T04:12Z discord

You decide whether this small cleanup is worth a PR now; nothing else waits on it.
- Backlog entry: add a typecheck script (type errors checked without a full build).
- Suggested ticket priority: low.

### Answer
B) Standalone chore
