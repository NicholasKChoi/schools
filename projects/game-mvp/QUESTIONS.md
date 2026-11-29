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

next: Q48

## Q46: SCH-051 follow-ups: 2 items
kind: decision
blocks: backlog
options: A) Keep defects only | B) Triage each | C) Drop all
recommendation: A: the over-long password is wrong behavior, the test gap harms nothing today
priority: low
thread: 1576459566105890977

SCH-051 follow-ups, one per line. Recommend A: keep the defect, drop the nit.
- Defect: a PACKS_PASSWORD longer than 64 characters can never be unlocked, because the request schema caps the sent password at 64 (src/lib/packs/unlock.ts, src/lib/game/schemas.ts). Only a misconfigured env var triggers it. Recommended: standalone bug.
- Nit: the server-only boundary test's resolveSpecifier does not map a directory import to its index file, so a future client file importing a server-only index that way would slip past the test. Nothing breaks today. Recommended: drop.

### Answer

## Q47: Set PACKS_PASSWORD on Vercel (M4.5)
kind: handoff
blocks: M4.5 (`PACKS_PASSWORD` is set as a server-only Vercel env var.)
options: A) Done | B) Not now
recommendation: B: nothing needs it until the pack picker ships
priority: low
thread: 1576459629301604372

M4.5: pack content only reaches a browser once PACKS_PASSWORD is set. SCH-051 is merged, so POST /api/packs returns packs_unavailable until it is.
- Where: Vercel project settings, Environment Variables, add PACKS_PASSWORD (server-only, not NEXT_PUBLIC), then redeploy.
- Waits on it: the live check of M4.2 and M4.5; the pack picker (SCH-055) is not built yet.
- Proceeds without it: all code tickets (SCH-053 onward).

### Answer
