# Schools MVP: Milestones

<!-- One section per milestone. The planner turns a milestone into tickets; status reports coverage. -->

## M1: A room of friends can play schools on their phones

**Outcome:** The host creates a room with a password and a list of prompts, each with its accepted
answers, and shares a link. Players join on their phones with a display name, answer each prompt
before a timer runs out, and see every answer revealed at once with schooled players marked. The
starter page is gone.

### Exit criteria

Each criterion gets an id so tickets and evidence can point at it. Mark the kind:
`code` (tickets can satisfy it), `ops` (a human action: rollout, agreement, sign-off), or `evidence`
(a measurement or report).

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M1.1 | The home page (replacing the starter page and "Create Next App" metadata) lets a host create a room with a password, a list of prompts each with its accepted answers, and get a shareable room link. | code | SCH-004, SCH-008, SCH-010, SCH-011, SCH-015, SCH-016 | done |
| M1.2 | A player opens the room link, enters the password and a display name, and joins; every phone in the room sees the player list update without a reload. Rooms accept at least 30 players. | code | SCH-004, SCH-008, SCH-010, SCH-012, SCH-015, SCH-016 | done |
| M1.3 | The host starts the game and advances prompts; each player sees only the current prompt, never unplayed prompts or accepted-answer lists. | code | SCH-004, SCH-007, SCH-013, SCH-014, SCH-015 | done |
| M1.4 | Each player submits one answer per round; all phones show who has answered but not what. The round ends when every player has answered or the timer expires; a player who timed out has no answer. | code | SCH-004, SCH-007, SCH-013, SCH-014, SCH-015 | done |
| M1.5 | When the round ends, every phone reveals all answers at once and marks schooled players: answers are normalized (case, punctuation, whitespace, plurals) and matched exactly to the accepted-answer list; two unlisted answers match when identical after normalization. | code | SCH-005, SCH-013, SCH-014 | done |
| M1.6 | Room state lives in an external store, so it is consistent across Vercel function instances; the game ends after the last prompt. | code | SCH-006, SCH-007, SCH-009, SCH-013, SCH-015, SCH-016 | done |
| M1.7 | A full game with at least 3 phones is played on a Vercel preview deployment. | evidence | | done |

### Delivery sequence

1. Room creation (password, prompts with accepted-answer lists) and joining with a display name.
2. Live room state on every phone.
3. Rounds: answering with a timer, simultaneous reveal.
4. Matching: normalization and exact match to the accepted-answer list.

### Safety and contracts

- Room state must live outside a single function instance (Vercel functions share no memory).
- The UI never shows another player's answer before the reveal.

## M2: A full evening of play

**Outcome:** A room runs smoothly for a couple of hours with ~30 players: fuzzy answer matching,
drink counting with a screenshot-able summary, host controls (skip prompt, kick player, end game),
rejoining after a dropped connection, and rooms expiring after 1 day.

**Host review on reveal (owner request, 2026-11-24):** on the reveal, the host's phone can **merge**
two answer groups (e.g. `NYC` + `New York`, schooling those players) and **reject** an off-topic
answer (counts as no answer); every phone updates. This replaces the per-prompt accepted-answer list,
which becomes optional host prep or goes away. Fuzzy matching may shrink to suggested merges the host
confirms. Open: are merges/rejects final, can they change after the next round starts, and does a
rejected answer cost a drink.

### Exit criteria

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|

### Delivery sequence

1. Drink counting and summary.
2. Host controls, including host review on reveal (merge / reject answers).
3. Fuzzy matching.
4. Rejoin and room expiry.

### Safety and contracts

- Score must survive reconnects for the whole evening.
