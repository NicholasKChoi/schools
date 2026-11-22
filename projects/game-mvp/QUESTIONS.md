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

next: Q17

## Q12: Install Upstash Redis on the schools Vercel project
kind: handoff
blocks: M1.7 (A full game with at least 3 phones is played on a Vercel pr…)
options: A) Done | B) Not now
thread: 1574100644577677392

Room state in production needs Upstash Redis on the Vercel project schools. Nothing blocks ticket work now; it is needed before the M1.7 phone test.
- Run in a terminal in /home/choin/git/schools: vercel integration add upstash/upstash-kv (connect to Preview and Production)

### Answer

## Q13: Ready-made, editable prompt packs for hosts: how should this be tracked?
kind: decision
blocks: backlog
options: A) Standalone bug | B) Standalone chore | C) Debug: cause unknown | D) Milestone: plan it as its own feature | E) Docs | F) Drop: not wanted
recommendation: D: it adds new behavior and needs design, so it is not a bug or chore
research: reports/M1-research-2.md
priority: low
thread: 1574102087351140535

Only you can decide whether starting from a ready-made pack belongs in the product and where it is tracked; nothing else waits on this.
- The idea: a host starts a game from a hand-written pack of prompts with accepted answers (no AI), then edits it, instead of typing every prompt.
- Why: Jackbox and Kahoot both ship content, so hosts do not start from a blank page.
- Cost: someone has to write the packs, and the edit flow needs design.

### Answer

## Q14: Host picks when a round starts: how should this be tracked?
kind: decision
blocks: backlog
options: A) Standalone bug | B) Standalone chore | C) Debug: cause unknown | D) Milestone: plan it in M2 | E) Docs | F) Drop: not wanted
recommendation: D: your own request, new host-control behavior, fits M2
research: reports/M1-research-2.md
priority: low
thread: 1574102098239299725

Only you can decide where your own request lands; nothing else waits on this.
- The request: the host chooses when each round starts instead of it starting automatically; you raised it when approving the M1 design.
- Fit: the second milestone already lists host controls (skip prompt, kick player, end game).

### Answer

## Q15: 2 old follow-ups from the test-runner ticket: keep the defects only?
kind: decision
blocks: backlog
options: A) Keep defects only | B) Triage each | C) Drop all
recommendation: A: both are real failures on a fresh checkout with one shared fix
research: reports/M1-research-2.md
priority: low
thread: 1574102101590544385

Only you can decide how much cleanup is worth your review time; nothing else waits on this. Dev tooling only; nothing changes for players.
- Typecheck fails on a fresh checkout until a generated types folder exists. Defect. Tag: chore.
- Lint (includes the typecheck) fails the same way; earlier 'lint passed' may have relied on a leftover build. Defect, same cause. Tag: chore.
- (The third old item, tests picking up the factory's work folders, is already folded into the first game ticket.)

### Answer

## Q16: 1 old follow-up from the CI ticket: drop it?
kind: decision
blocks: backlog
options: A) Keep defects only | B) Triage each | C) Drop all
recommendation: C: nothing is wrong today; it is a risk only
research: reports/M1-research-2.md
priority: low
thread: 1574102105059238020

Only you can decide whether a rare outside outage is worth a ticket; nothing else waits on this.
- The app loads fonts from Google at build time, so a Google Fonts outage would fail the CI build until it recovers. Nothing fails now. Nit. Tag if kept: chore (host fonts locally).

### Answer
