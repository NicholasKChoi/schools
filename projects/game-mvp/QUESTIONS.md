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

next: Q20

## Q12: Install Upstash Redis on the schools Vercel project
kind: handoff
blocks: M1.7 (A full game with at least 3 phones is played on a Vercel pr…)
options: A) Done | B) Not now
thread: 1574100644577677392

Room state in production needs Upstash Redis on the Vercel project schools. Nothing blocks ticket work now; it is needed before the M1.7 phone test.
- Run in a terminal in /home/choin/git/schools: vercel integration add upstash/upstash-kv (connect to Preview and Production)

### Answer

## Q17: SCH-009: how should the Redis scripts get tested before merge?
kind: decision
blocks: SCH-009 (Add Upstash Redis store and env-based store selection)
options: A) Real Upstash DB: use the Vercel integration from Q12 | B) Local Redis test path: no hosted DB needed, extra tooling
recommendation: A: Q12 already installs it; fewest moving parts
research: reports/SCH-009-spec-gate-2.md
thread: 1574107085170278636

SCH-009 (Upstash Redis store) cannot merge until its Lua scripts run against a real database; the contract suite skips without one.
- Option A: you provide a reachable Upstash DB (vercel env pull once the integration is installed, see Q12).
- Option B: a local Redis path for tests (needs a tool choice).

### Answer

## Q18: Merge PR #3 (add typecheck script)?
kind: handoff
blocks: SCH-003 (Add typecheck script)
options: A) Done | B) Not now
thread: 1574107087737323601

PR #3 (SCH-003 typecheck script, merge risk low) is an open draft. Auto-merge was denied by the permission classifier.
- Merge it on GitHub, or run allow.sh --with-merge from a normal shell.

### Answer

## Q19: Merge PR #4 (game foundations)?
kind: handoff
blocks: SCH-004 (Add game foundations: shared types, limits, request schemas…), SCH-006 (Add the RoomStore seam, the memory store, and the store con…), SCH-012 (Add room state polling hook), SCH-014 (Add round, countdown, reveal views and host controls)
options: A) Done | B) Not now
priority: high
thread: 1574111432457592922

PR #4 (game foundations, merge risk low) is an open draft; PR #3 (Q18) is waiting too. Both gates passed. Auto-merge was denied by the permission classifier, and the project's later tickets cannot start until #4 merges.
- Merge #4 on GitHub (and #3), or run from a normal shell: bash /home/choin/git/code-factory/scripts/allow.sh --with-merge /home/choin/git/schools

### Answer
