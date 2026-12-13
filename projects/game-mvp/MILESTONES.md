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

**Outcome:** A room runs smoothly for a couple of hours with ~30 players: a readable reveal, host
review of answers, drink counting with a screenshot-able summary, host controls (skip prompt, kick
player, end game), and rejoining after a dropped connection. Rooms already expire after 1 day (M1).
Fuzzy matching moved to M3 (owner, 2026-11-25).

**Host review on reveal (owner request, 2026-11-24):** on the reveal, the host's phone can **merge**
two answer groups (e.g. `NYC` + `New York`, schooling those players) and **reject** an off-topic
answer (counts as no answer); every phone updates. This replaces the per-prompt accepted-answer list,
which becomes optional host prep or goes away. Fuzzy matching may shrink to suggested merges the host
confirms. Open: are merges/rejects final, can they change after the next round starts, and does a
rejected answer cost a drink.

### Exit criteria

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M2.1 | The reveal shows each schooled group as one section headed by its answer, with the players' names under it and a fun phrase for the group; no-answer players form their own section; unschooled answers show as before. | code | SCH-022, SCH-023 | done |
| M2.2 | On the reveal, the host can merge two answer groups (the merged players are schooled) and reject an answer (it counts as no answer); every phone shows the result. | code | SCH-025, SCH-027, SCH-028 | done |
| M2.3 | Each schooling adds to the player's drink tally, which lasts the whole game; the reveal shows the round's drinks, and the end screen shows every player's total as a summary that fits one phone screen for a screenshot. | code | SCH-025, SCH-027, SCH-030 | done |
| M2.4 | The host can skip the current prompt, remove a player, and end the game early; every phone updates. | code | SCH-026, SCH-029, SCH-032 | done |
| M2.5 | A player whose phone closed the tab or lost connection reopens the room link on the same phone and is back as the same player with their tally, also mid-round (the stored session already does this; tests prove it). | code | SCH-031 | done |
| M2.6 | A game of at least 10 prompts with at least 5 phones is played on a Vercel preview deployment, with the host using merge, reject, and remove player at least once each. | evidence | | done |

### Delivery sequence

1. Readable reveal (sections, headings, fun phrases).
2. Host review on reveal (merge / reject answers).
3. Drink counting and summary.
4. Host controls (skip, remove player, end game) and rejoin.

### Safety and contracts

- Score must survive reconnects for the whole evening.

## M3: Fuzzy answer matching

**Outcome:** Close but not identical answers are caught without the host spotting each one, building
on M2's host merge.

### Exit criteria

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M3.1 | On the reveal, two answer groups whose answers are not on the accepted list and do not match exactly but are close (fuzzy match) appear as a suggested merge the host confirms (through M2's merge) or ignores. | code | SCH-040, SCH-042 | done |
| M3.2 | An accepted answer can list aliases that count as the same answer (e.g. `New York \| NYC \| NY`); answers matching any alias of one entry form one group. Today each list line is its own group (`src/lib/game/match.ts`). | code | SCH-040 | done |
| M3.3 | When a player taps Submit, the server checks the answer: when it hits an entry's alias exactly, or is close (fuzzy match) to an entry's name or any of its aliases, nothing is submitted and the phone shows `<typed> -> <entry name>`; tapping Submit again submits the entry name, and editing the text checks again. An answer equal to an entry name, or close to none, submits at once. The accepted-answer list never reaches the phone. | code | SCH-040, SCH-041 | done |
| M3.4 | While creating a room, the host can have Claude Sonnet 5.5 (`claude-sonnet-5-5`) draft each prompt's accepted answers with aliases, then edit them before starting. Drafted results stay readable on a phone with many prompts: each prompt shows a compact summary (entry count) collapsed by default, and the host opens one prompt at a time to edit its entries and aliases. The call runs server-side only; the result for a normalized prompt text is cached in Redis and reused across rooms. | code | SCH-040, SCH-043, SCH-044 | done |
| M3.5 | `ANTHROPIC_API_KEY` is set as a server-only Vercel env var, and a monthly spend limit (e.g. $20) is set in the Anthropic Console. | ops | | done |

### Delivery sequence

1. Alias format in the accepted-answer list and the matcher.
2. Submit-time correction: the server suggests the entry for an alias or close answer, and the player's second Submit sends it.
3. Claude-drafted answer lists at room creation, cached by prompt text.
4. Fuzzy merge suggestions on the reveal for close unlisted answers, confirmed through M2's merge.

### Safety and contracts

- Matching stays programmatic, never AI (PROJECT.md Decisions). Claude only drafts the lists the matcher reads.
- Usage limits: one draft call per prompt (each card has its own draft button, unlimited and bounded only by the server's hourly rate limit), at most 7 prompts a room (`MAX_PROMPTS`, owner 2026-11-27), up to 250 entries per prompt with `max_tokens` ~16K per call, structured output so the result is always valid JSON. A failed or refused call leaves the list for the host to write; room creation never blocks on it.
- The API key never reaches the client.

## M4: Hosts can start a game from a ready-made prompt pack

**Outcome:** A host with no prep can create a room in about a minute by picking a ready-made prompt
pack, then edit it like prompts they wrote themselves. Packs are a starting point, not a replacement
for host-written prompts (PROJECT.md Decisions 2026-11-21: the host sets prompts).

### Exit criteria

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M4.1 | The create form's "Prompt packs" section asks for the pack password. After a correct one it shows the packs (name, one-line theme, prompt count). Picking one replaces the prompt cards with the pack's 7 prompts and their accepted answers (with aliases), each card collapsed like a drafted card. The host can edit, remove, redraft, or add their own cards before creating the room. One pack fills the form at a time; packs are not mixed per card. Picking a pack when any card holds text asks before replacing it. | code | SCH-052, SCH-055 | done |
| M4.2 | Packs are checked-in, server-only data that reach the browser only from `POST /api/packs` after the pack password (`PACKS_PASSWORD`) matches; a wrong password gets `wrong_password` and an unset one `packs_unavailable`. No AI call. Every pack prompt and accepted-answer list obeys the same limits and alias format as a host-entered one; a unit test fails on any pack that does not. | code | SCH-051, SCH-055 | done |
| M4.3 | The app ships at least 2 packs (Classics, Pop culture) of exactly 7 prompts each (`MAX_PROMPTS`, played in order), each prompt a bounded answer set of at most 60 entries written by the ticket's implementer under the in-app drafter's rules. | code | SCH-053, SCH-054 | done |
| M4.4 | The owner has read every pack's prompts and accepted-answer lists and approved them before they merge. | ops | | done |
| M4.5 | `PACKS_PASSWORD` is set as a server-only Vercel env var. | ops | | done |

### Delivery sequence

1. Pack data format, the password-gated endpoint, and the validation test, with one pack.
2. Pack picker on the create form, filling the cards.
3. The remaining packs' content, reviewed by the owner.

### Safety and contracts

- Matching stays programmatic (PROJECT.md Decisions). A pack is only a prefilled accepted-answer list the matcher reads.
- Pack contents reach the browser only after the pack password, on the create form, before a room exists; once a room is created its prompts and lists are stored and hidden exactly like host-written ones (invariants: prompts stay hidden until played, no answer shown before the reveal).

## M5: Schools looks and sounds like a school

**Outcome:** The app gets its own identity: a quiet chalkboard look, fish that show the mechanic
(matching answers swim together as a school, a lone answer swims alone), and dry fish-school plus
classroom copy, so the game feels like itself without getting in the way of play. The agreed design
is `discovery/flair-2026-11-28-1.mockup.html` (state dir), the source of truth for tokens, copy, and
layouts, with the owner decisions in `discovery/flair-2026-11-28-1.md` (2026-11-28): one pun per
screen, none on the round screen or destructive controls; each player keeps their own fish color;
never mention drinking outright; no haptic buzz, no sound.

### Exit criteria

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M5.1 | Every screen uses the mockup's chalkboard color and font tokens, in both light and dark themes. Shared SVG `Fish` and `Bubble` components exist, and each player's fish keeps one color for the whole game. | code | SCH-057, SCH-058, SCH-059, SCH-064 | done |
| M5.2 | Voice pass: loading, error, and join lines; round and submit copy (including "4 of 6 locked in" and "Locked in: X. No take-backs."); the words for the reveal, report card, lobby, and countdown; and confirm-button labels all match the mockup's copy. API error codes stay the same, and exact-string tests are updated with the copy. The tone guide is saved in README.md. | code | SCH-059, SCH-060, SCH-061, SCH-062, SCH-063 | done |
| M5.3 | On the reveal, matching answers form a school of fish (each fish in its player's color) under a red-chalk SCHOOLED stamp, and a lone answer is a single fish captioned "Swam alone. Safe." The M2 fun phrase is no longer shown (owner, 2026-11-29). The no-answer section, host merge and reject, and merge suggestions behave as before. | code | SCH-061 | done |
| M5.4 | The lobby shows a fish tank where each player's fish swims in as they join, the round countdown drains as a water line, and loading shows the bubble loader. | code | SCH-060, SCH-062 | done |
| M5.5 | The end screen is a report card: each player's drinks as a fish tally plus the number, with "Most schooled" and "Teacher's pet" labels, still fitting one 375 px phone screen for a screenshot. | code | SCH-063 | done |
| M5.6 | Every changed screen fits a 375 px screen without horizontal scroll in both themes, shows a still version under `prefers-reduced-motion`, and wraps long names and answers (acceptance specs check all three). | code | SCH-057, SCH-059, SCH-060, SCH-061, SCH-062, SCH-063 | done |
| M5.7 | A full game with at least 3 phones is played on a Vercel preview deployment, and the owner confirms the screens match the mockup. | evidence | | done |

### Delivery sequence

1. Chalkboard tokens and the shared `Fish` and `Bubble` components; voice pass and tone guide.
2. The reveal: schools, the SCHOOLED stamp, and lone fish.
3. Lobby tank, water-line countdown, and bubble loader.
4. The report card.

### Safety and contracts

- Look and copy only: no change to matching, scoring, room state, or API error codes.
- Invariants still hold: no answer shown before the reveal, and prompts stay hidden until played.
- Motion is decorative and turns off under `prefers-reduced-motion`; no sound, no haptics.

## M6: Hosts can save and reuse their own prompt packs

**Outcome:** A host who has written prompts (by hand, Claude-drafted, or edited from a ready-made
pack) saves them from the create form as their own pack and picks it at a later party, instead of
re-entering them every time. Saved packs stay on that phone (owner, 2026-12-01). There are still no accounts (PROJECT.md Decisions 2026-11-21). Builds
on M4's `PromptPack` type, `PROMPT_PACKS`, and the `unlockPacks` seam (design/M4.md Extension points:
per-pack passwords). QR join and play again stay in the backlog for a later milestone (owner,
2026-12-01).

### Exit criteria

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M6.1 | On the create form, the host can save the current prompt cards (prompts with accepted answers and aliases) as a named pack. A saved pack obeys the same limits and alias format as host-entered prompts; cards that would fail room creation block the save with the same messages. | code | SCH-075, SCH-077, SCH-078 | done |
| M6.2 | The "Prompt packs" section shows the host's saved packs next to the ready-made ones (name, prompt count). Picking one fills the cards exactly as a ready-made pack does: collapsed cards, editable, and a confirm before replacing cards that hold text. | code | SCH-076, SCH-078 | done |
| M6.3 | The host can overwrite a saved pack with the current cards and delete a saved pack; the list updates at once. | code | SCH-075, SCH-076, SCH-077, SCH-078 | done |
| M6.4 | Saved packs live only on the host's phone (browser storage; owner, 2026-12-01): no server change, no password, and they survive a reload and a browser restart. Another phone, or a phone whose browser data was cleared, sees none. Once a room is created from a saved pack, its prompts and lists are stored and hidden exactly like host-written ones. | code | SCH-075, SCH-078 | done |
| M6.5 | A host saves a pack on a Vercel preview deployment, then creates a new room from it in a later session and plays one round. | evidence | | done |

### Delivery sequence

1. Saved-pack storage on the phone.
2. Save, overwrite, and delete on the create form.
3. Saved packs in the pack picker.

### Safety and contracts

- Matching stays programmatic (PROJECT.md Decisions). A saved pack is only a prefilled accepted-answer list the matcher reads.
- Invariants still hold: prompts stay hidden until played, no answer shown before the reveal.
- Ready-made packs stay behind `PACKS_PASSWORD`; saving a pack never exposes them.

## M7: The host can end a round early and reveal what is in

**Outcome:** While a round is being answered, the host can end it now instead of waiting on the
slowest phone or the timer. The round reveals with the answers already in, exactly as when the timer
runs out, so one distracted guest no longer holds a 30-person room for up to 2 minutes. Players with
no answer when the host ends the round count as no answer: schooled, one drink (Decisions
2026-11-24, 2026-11-25; owner, 2026-12-11: keep the rule). Wanted before the party on 2026-12-12.
QR join and play again stay in the backlog.

### Exit criteria

| id | criterion | kind | covered by | status |
|----|-----------|------|------------|--------|
| M7.1 | While a round is answering, the host's controls offer "Pencils down" next to Skip prompt and End game, behind a confirm step like End game's (owner, 2026-12-11). Confirming closes the round and moves it to `revealed` with the answers stored so far, through the same reveal, review, and drink counting as a timer expiry; Skip prompt and End game keep their behavior. | code | SCH-080 | done |
| M7.2 | Every player with no stored answer when the host ends the round counts as no answer on the reveal: schooled, one drink, as after a timeout. | code | SCH-080 | done |
| M7.3 | Only the host can end a round (others get `not_host`). An answer sent after the host ended the round is refused as after the deadline, and a repeated or late end request (double tap, the round already revealed) changes nothing and returns the current state. | code | SCH-080 | done |
| M7.4 | The host ends a round early on a Vercel preview deployment with at least 2 phones, one of which has not answered, and sees that phone marked no answer on the reveal. | evidence | owner check, 2026-12-13 | done |

### Delivery sequence

1. The server action that ends an answering round early.
2. The host control on the round screen.

### Safety and contracts

- Matching stays programmatic; no change to normalization, matching, or the review.
- Invariants still hold: no answer shown before the reveal, prompts stay hidden until played.
- The phase machine gains one transition (`answering` to `revealed` on the host's request) that must
  converge with the timer and all-answered paths under concurrent writes.
