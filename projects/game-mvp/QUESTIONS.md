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

next: Q63

## Q61: SCH-061 suite blocked on 63 Redis-gated skips: accept them as a known tooling gap?
kind: handoff
blocks: SCH-061 (Reveal: schools of fish, SCHOOLED stamp, lone fish)
options: A) Accept: add a Tooling gaps line to REPO.md saying Redis store tests need a live endpoint and skip in the factory; I rerun the suite | B) Provide a Redis test endpoint via shellSetup (REDIS_TEST_URL/REDIS_TEST_TOKEN) | C) Not now
recommendation: A: earlier tickets merged on the same skips; CI covers Redis
research: reports/batch-SCH-061-SCH-061-suite-1.md
thread: 1577146028258361345

The suite for SCH-061 (reveal screen, M5) passed 1783 tests with no failures, but its agent returned BLOCKER because 63 tests skip: the Redis store suites in src/lib/store/redis.test.ts and draft-store.test.ts need REDIS_TEST_URL and REDIS_TEST_TOKEN, which the factory never sets. Earlier suites (SCH-058, SCH-059, ...) passed with the same skips as 'environmental'; this one was stricter. SCH-061 has passed review (APPROVE) and acceptance (PASS) and is parked at blocked until you decide.
- Report: reports/batch-SCH-061-SCH-061-suite-1.md

### Answer

## Q62: SCH-061 follow-ups: 2 items (keep the mirror bug, delete the word-break nit?)
kind: decision
options: A) Keep defects only: the mirror bug becomes a standalone fix, the word-break nit is deleted | B) Triage each: one question per item | C) Drop all: no work, the mirror bug stays
recommendation: A: the mirror bug is wrong behavior, the word-break is only cosmetic
research: reports/SCH-061-research-10.md
priority: low
thread: 1577146327198990438

Nothing waits on this; you decide what the backlog keeps after the fish reveal (SCH-061).
- Bug (medium): with reduced motion on, a fish that should be mirrored and also bobs shows unmirrored (fish.tsx:31). Recommended as a standalone fix.
- Nit (low): at 375 px the player list breaks words mid-word ("Remo/ve", "yo/u"). Cosmetic; A deletes it.

### Answer
