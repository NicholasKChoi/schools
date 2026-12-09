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

next: Q74

## Q71: Triage: add client import-boundary rule to CONTEXT.md?
kind: decision
blocks: backlog
options: A) Standalone bug: not a fit, wrong behavior is not at issue | B) Standalone chore: treat as a ticket | E) Docs: a missing doc line | F) Drop: skip it
recommendation: E: only a doc line is missing
priority: low
thread: 1580361506472591485

Backlog item from the 2026-12-08 retro: add a rule to CONTEXT.md (state dir) after line 44 saying a client module that must import no server-only module is proven by a test that mocks server-only to throw, then imports and renders it.
- Evidence: SCH-076 Re-spec 1; six such tests already exist; repeats retro pattern G, whose fix covered only the server side.
- It edits state-dir files only, no code, so nothing owner-visible changes.

### Answer

## Q72: Triage: add import-boundary test to REPO.md exemplars?
kind: decision
blocks: backlog
options: B) Standalone chore: treat as a ticket | E) Docs: a missing doc line | F) Drop: skip it
recommendation: E: only a doc line is missing
priority: low
thread: 1580361511543509163

Backlog item from the 2026-12-08 retro: add src/lib/client/use-room-state.imports.test.ts to REPO.md exemplars, showing the client import-boundary test (throwing server-only mock, then the import).
- Evidence: SCH-076 Re-spec 1; pairs with the CONTEXT.md rule item.
- It edits state-dir files only, no code.

### Answer

## Q73: Start M7: run '/code-factory:manage game-mvp milestone M7' in a session
kind: handoff
blocks: M7
options: A) Done | B) Not now
recommendation: A: nothing else is in flight
thread: 1580361713084268608

M6 is closed and its retro is done. Starting M7 asks its criteria questions in chat (designQuestions: chat), so a drive cannot do it.
- Run in an interactive session in the code repo: /code-factory:manage game-mvp milestone M7
- Candidates tagged (milestone) in BACKLOG.md: QR-code join, play again with the same group, host closes a round early.
- Nothing else waits on this; no tickets are open.

### Answer
