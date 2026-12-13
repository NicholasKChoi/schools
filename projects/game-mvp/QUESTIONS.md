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
    followup: Q<m>                    (optional; the item this one continues: the bot posts this item
                                      in Q<m>'s thread and keeps the thread open until this item closes)
    retro: <milestone id>             (manager only, on the milestone-close retro handoff; not glossed)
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

next: Q78

## Q74: SCH-081 follow-ups: 1 item (a doc-comment wording nit)
kind: decision
blocks: none
options: A) Keep defects only: none are defects, so this deletes it | B) Triage each: ask about it on its own | C) Drop all: delete it
recommendation: C: it is a wording nit, nothing behaves wrongly
priority: low
thread: 1581181820135800872

SCH-081 left one follow-up in the backlog.
- Nit: the doc comment on typedAnswer (src/lib/game/normalize.ts:40) says it skips plural and trailing-e stripping, but it skips all of singularize, including the ie-to-y rewrite. Wording only; no behavior is wrong.

### Answer

## Q75: Host notice for a late join: how should it be handled?
kind: decision
blocks: none
options: A) milestone: needs a design | B) standalone bug | C) standalone chore | D) docs | E) drop
recommendation: A: it adds visible behavior and may change the RoomView contract
research: reports/SCH-085-ticket-1.md
thread: 1581362299296415764

The host gets no notice when a player joins after the game has started; the name just appears in the player list. The ticket agent says this adds visible behavior and needs a design, so it is not a chore.
- Open design choices: notice form (toast, banner, or mark on the row), duration and dismissal, which phases count as after start, and client-side detection versus a new server field on RoomView/PlayerView.

### Answer

## Q77: M7 is done: run the milestone retro
kind: handoff
blocks: M7 (The host can end a round early and reveal what is in)
options: A) Done | B) Not now
recommendation: A: run it when you are at a terminal
priority: low
thread: 1581723717447454770
retro: M7

M7 (host ends a round early) is fully done: M7.4 was confirmed on a preview. The milestone retro is due and runs only in an interactive session. Nothing else waits on it; the next milestone does not start until it runs.
- In a terminal in the code repo, run: /code-factory:manage game-mvp retro
- Proceeds without it: Q74 and Q75 below, which you can answer from here.

### Answer
