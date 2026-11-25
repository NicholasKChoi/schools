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

next: Q24

## Q22: M1.7: play a 3-phone game on a Vercel preview and report
kind: handoff
blocks: M1.7 (A full game with at least 3 phones is played on a Vercel pr…)
options: A) Done: played, all fine | B) Done: played, found problems (describe) | C) Not now
recommendation: C: do it when 3 people are together
thread: 1574986441866354811

M1's code criteria (M1.1 to M1.6) are all merged and marked done. The last criterion, M1.7, needs a person: play a full game with at least 3 phones on a Vercel preview deployment of main.
- Create a room on the preview URL, join from 2+ other phones, play every prompt to the end.
- Report what you saw (anything broken or confusing) in your answer.
- Nothing else is queued; the factory proceeds with a retro once M1.7 is done.

### Answer

## Q23: Reveal group heading: may it show the host's accepted-answer text?
kind: decision
blocks: SCH-022 (Reveal groups as sections with answer heading), SCH-023 (Fun phrase per schooled group)
options: A) Allow it: heading is the host listed text, e.g. "Mac and cheese"; players can tell it was listed | B) Dont: heading is the first players own text, e.g. "mac & cheese!!"; nothing from the host list is shown
recommendation: B: the list only changes the heading, so A buys looks at the cost of changing a privacy rule; revisit if headings look messy
research: reports/SCH-022-research-3.md
thread: 1575008762736148571
answered: 2026-11-25T04:44Z discord

Only you can settle this: you asked for the group heading to be the matched accepted answer, but a standing rule says the host's accepted answers never reach players and the reveal never hints whether an answer was on the list. Both reveal tickets wait on it.
- Grouping is the same either way: "mac & cheese!!" and "Mac and cheese" already land in one group because answers are compared after tidying case, punctuation, "&" and plurals.
- A: heading is the host's text for that group only (not the rest of the list). Players can infer it was on the list when the heading differs from what they typed. Needs the rule, the M1 design and the decision log amended, and a stricter review.
- B: heading is whatever the first player to join typed, tidied for spaces. May look messy, no rule change, smaller ticket.

### Answer
We should have already logged for M2 that there will be a host review process instead of an explicit list. So we should be able to use the normalized value instead of the first players value or the lists value
