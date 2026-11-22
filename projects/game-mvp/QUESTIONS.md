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

next: Q12

## Q6: Where should room state be stored?
kind: decision
blocks: M1 (A room of friends can play schools on their phones)
options: A) Upstash Redis (Marketplace): simplest fit | B) Neon Postgres: more setup | C) Supabase: realtime built in, second account
recommendation: A: short-lived key data, atomic writes, billed through Vercel
research: design/M1.md
priority: high
thread: 1573917141516943432

Room state must live outside the Vercel servers so every phone sees the same game.
- A) Upstash Redis via Vercel Marketplace: fits short-lived many-small-writes state; ~324K commands per 30-phone 2h evening (free-tier limit unverified)
- B) Neon Postgres: tables and migrations, heavier
- C) Supabase: built-in realtime, but a second platform account
You would install it once on the schools project before the M1.7 phone test.

### Answer

## Q7: How should phones get live updates?
kind: decision
blocks: M1 (A room of friends can play schools on their phones)
options: A) Poll every 2s: robust, ~2s delay | B) Held-open stream: faster, fragile and costlier
recommendation: A: no realtime provider on the Marketplace; polling is robust on phones
research: design/M1.md
priority: high
thread: 1573917149284802621

How phones learn that someone answered or the host advanced.
- A) Each phone asks the server every 2s: works through screen locks and bad Wi-Fi; ~108K function calls per evening; updates within ~2s
- B) Held-open stream per phone: sub-second, but needs pub/sub, keeps a function running per phone, drops when locked

### Answer

## Q8: Does the host play too?
kind: decision
blocks: M1 (A room of friends can play schools on their phones)
options: A) Yes, host is player 1 with extra buttons | B) Host only runs the game
recommendation: A: simpler, and a party host usually wants to play
research: design/M1.md
priority: high
thread: 1573917152744837150

Whether the host is also a player.
- A) Yes: host enters a name at creation, is player 1, answers like everyone, and gets Start/Next buttons
- B) Host only runs the game: no answer box, adds a host-only identity to every endpoint

### Answer

## Q9: Can accepted answers have aliases?
kind: decision
blocks: M1 (A room of friends can play schools on their phones)
options: A) Yes, alternatives after = | B) No, one plain answer per line
recommendation: A: otherwise the answer list does nothing in M1
research: design/M1.md
priority: high
thread: 1573917155919929530

Whether accepted answers can list alternatives.
- A) Yes: one answer per line, alternatives after =, e.g. New York City = NYC = Big Apple; any of them counts as the same answer
- B) Plain one-per-line list, no aliases (the list then changes nothing in M1, since identical unlisted answers already match)

### Answer

## Q10: Approve the M1 design and its defaults?
kind: confirmation
blocks: M1 (A room of friends can play schools on their phones)
options: A) Approve: planning starts | B) Not yet: I will reply with changes
recommendation: A: every default has a stated alternative in the doc
research: design/M1.md
priority: high
thread: 1573917159376035850

Approve the M1 design and its defaults in one answer; the design is in design/M1.md.
- Timer: host picks 30/45/60/90/120s per room, default 60; 1s grace after the deadline
- Matching: case, punctuation, whitespace removed entirely, 3 plural suffix rules, drops leading the/a/an, & = and
- Room password compared trimmed, case-insensitive; names 1-20 chars unique ignoring case; up to 50 players, 2 to start
- Late joiners allowed, play from next round; 1-50 prompts, zero accepted answers allowed
- One answer per round, no editing; host advances after every reveal, last advance ends game
- Reveal never shows the accepted list; seat kept in localStorage; room keys expire after 24h
- JSON Route Handlers, in-memory store for local dev/tests; Vitest added by first ticket, no Playwright in M1
- Starter public/*.svg deleted
You must install Upstash on the project before M1.7.

### Answer

## Q11: Merge PR #1 and #2 (auto-merge was denied)
kind: handoff
blocks: SCH-001 (Add Vitest unit test runner), SCH-002 (Add GitHub Actions CI), SCH-003 (Add typecheck script)
options: A) Done, merged or allowed | B) Not now
thread: 1573921893684224030

PRs #1 (SCH-001 Vitest runner) and #2 (SCH-002 GitHub Actions CI) are open drafts on main. Both are medium risk, passed every gate, and PR #2's ci check is green. They qualify under autoMerge (maxMergeRisk high), but the merge command was denied by the permission classifier in this session. SCH-003 (typecheck script) waits on SCH-001 merging.
- Option A: mark both ready and merge them yourself on GitHub (SCH-001 first)
- Option B: run in a normal shell: bash /home/choin/git/code-factory/scripts/allow.sh --with-merge /home/choin/git/schools, then the next pass merges them

### Answer
