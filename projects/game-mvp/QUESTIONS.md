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

next: Q38

## Q36: SCH-026 follow-ups: 3 items
kind: decision
blocks: none
options: A) Keep defects only: tag item 2 as a standalone bug, delete items 1 and 3 | B) Triage each: ask one question per item | C) Drop all
recommendation: A: only item 2 shows wrong behavior; the other two change nothing the players see
priority: low
thread: 1575757016721526889

Three untagged follow-ups from SCH-026 sit in BACKLOG.md.
- (1) design/M2.md says createRoom writes removedPlayerIds, but the code does not and a test pins the doc shape: design and code disagree, no behavior change (nit).
- (2) removePlayer in src/lib/game/service.ts: if finalize loses all three swaps, a removal lands on an already-due round and the next reveal omits the player (defect, rare race; would be a standalone bug).
- (3) Tests that join players on the same clock tick depend on a random id tie-break, so they can flake (nit; test-only).

### Answer

## Q37: Run the M2 retro, then start M3
kind: handoff
blocks: none
options: A) Done | B) Not now
priority: standard
thread: 1575757048090599494

M2 (a full evening of play) is closed: every exit criterion is done and no PRs are open. The retro is due and is interactive, so a drive pass cannot run it.
- Run: /code-factory:manage game-mvp retro, in a Claude Code session in the schools repo.
- Waits on it: starting M3 (fuzzy answer matching), which needs the retro first. Nothing else is pending.

### Answer
