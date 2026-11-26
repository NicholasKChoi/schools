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

next: Q30

## Q27: In what order should merged and rejected answers be listed?
kind: decision
blocks: SCH-025 (Host review core: reviewed reveal and round drinks)
options: A) Existing group order: simplest, no new data, update the design doc | B) Join order: matches the design doc, needs a join index per answer
recommendation: A: least change; order is cosmetic
thread: 1575597286493265993
answered: 2026-11-26T20:16Z discord

Only you can settle the ordering rule the host-review feature builds on; the work item waits on it.
- When the host merges answers into one group or rejects an answer, the app must list the members in a stable order.
- The design doc says join order, but the code today lists answers by match group, which is not join order.
- Keeping raw group order is simplest; join order needs one extra field recorded per answer.

### Answer
A) Existing group order: simplest, no new data, update the design doc

## Q28: Should the host Merge/Reject buttons wait until the server side has merged?
kind: decision
blocks: SCH-028 (Reveal review controls and rejected section)
options: A) Yes, merge the server side first: safe, slightly later | B) No, ship the buttons first: they fail until the server lands
recommendation: A: avoids shipping broken buttons
thread: 1575597289991438460
answered: 2026-11-26T20:16Z discord

Only you can say whether a half-working host screen may ever reach production; the reveal-controls work item waits on it.
- The Merge, Reject and Undo buttons need a server route that is built in a different work item (review and drinks in the service).
- Without that item merged first, those taps would fail in production.

### Answer
B) No, ship the buttons first: they fail until the server lands

## Q29: Append the SCH-026 Re-spec 1 section
kind: handoff
blocks: SCH-026 (Remove player (server))
options: A) Done | B) Not now
thread: 1575602256102031490
answered: 2026-11-26T20:15Z discord

SCH-026 (needs_spec) needs its Re-spec 1 section appended; the ticket agent's edit was denied by the classifier.
- Text is in reports/SCH-026-ticket-3.md; append it to the end of tickets/SCH-026-*.md in the state dir (a normal shell), or tell me to do it.
- SCH-023, 027, 029-032 proceed without it; SCH-025/028 wait on Q27/Q28 anyway.

### Answer
Do the edit urself
