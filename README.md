# schools

A party drinking game: everyone answers the same prompt — if you name the same thing as someone else, you got schooled. Drink.

Built with Next.js, deployed on Vercel. Play it at https://schools-nu-five.vercel.app.

## Development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Run the unit tests with `npm test`. It runs the suite once and exits, rather than watching for changes.

### Browser tests

The browser specs in `e2e/` run in Chromium at a phone-sized viewport. `npm test` does not run them.
Install the browser once:

```bash
npx playwright install chromium
```

On a CI runner or a fresh Linux or WSL machine, install the system libraries with it:

```bash
npx playwright install --with-deps chromium
```

Run the specs with `npm run test:e2e`. Playwright starts its own dev server on port 3100 and stops it
afterwards, always with the in-memory room store, whatever store variables are set, and with a test
`PACKS_PASSWORD` (`e2e/packs-password.ts`) in place of any value a `.env` file sets. Stop `npm run dev`
first: `next dev` locks the project directory, so a second dev server cannot start beside it.

### Phone screen fit

On the lobby, round, and reveal screens at a 375 px wide phone screen, the page does not scroll
sideways for user-entered text of any allowed length: player names up to `NAME_MAX_LEN` and answers up
to `ANSWER_MAX_LEN` (`src/lib/game/limits.ts`).

The `body` rule in `src/app/globals.css` sets `overflow-wrap: anywhere`, and every element inherits
it, so no element needs its own wrap class. Ordinary text still breaks at spaces; an unbroken token
breaks only when it cannot fit on its own line. The one exception by design is the room URL in
`src/components/room/lobby-view.tsx`, which uses `break-all` and may break at any character.

A new view that renders user-entered text should inherit the `body` wrap. An element that sets
`white-space: nowrap`, or gives a flex or grid child a `min-width`, can defeat it and needs checking at
375 px.

`e2e/long-text-wrap.spec.ts` checks the lobby, round, and reveal with maximum-length unbroken text at
the browser specs' 375 px viewport.

### Fish motion props

`Fish` (`src/components/fish/fish.tsx`) takes two boolean props, both off by default:

- `flip` mirrors the fish horizontally. It adds the `-scale-x-100` class, whatever `bob` is.
- `bob` makes the fish bob up and down. It adds the `motion-safe:animate-bob` class, whatever `flip`
  is. The `bob` keyframes in `src/app/globals.css` animate the `translate` property, not `transform`,
  so the bob does not override a `transform` a caller passes in `style`.

The two are independent: any of the four combinations is valid.

Under `prefers-reduced-motion: reduce` the fish does not bob, because the `motion-safe:` variant drops
the animation and the reduced-motion rule in `src/app/globals.css` sets `animation: none`. A flipped
fish stays mirrored, since the mirror is a class and does not depend on an animation running.

`src/components/fish/fish.test.tsx` checks the four combinations.

### Player name colors

A player's name is drawn in the same color as that player's fish. `PlayerName`
(`src/components/room/player-name.tsx`) takes a `name` and a `color` and sets the span's text color to
`fishColorVar(color)` from `src/lib/game/fish-color.ts`.

These screens draw names through `PlayerName`, so a name and its fish match wherever the two appear
on the same screen:

- the lobby player list (`player-list.tsx:PlayerList`), from the player's `PlayerView.color`;
- the answering progress list (`round-view.tsx:ProgressList`), from the player's `PlayerView.color`;
- the reveal (`reveal-view.tsx`: `Names`, `RejectedSection`, `LoneAnswer`), through `playerColor`;
- the summary (`summary-view.tsx:Row`), through `playerColor`.

`playerColor` in `fish-color.ts` returns the `color` of the matching `PlayerView`, and
`fallbackFishColor(playerId)` when no player in the room view has that id. A reveal entry for a player
who is no longer in the room is that case: its name and its fish both take the fallback color, which
is derived from the player id and is the same on every render.

In the progress list, an answer id with no matching player shows the `Unknown player` placeholder in
the default text color, not a fish color.

Names inside accessible labels (such as the `aria-label` of the `Remove` button in `PlayerList` and of
the reveal's `Reject` and `Select` buttons) are plain strings and stay uncolored.

### Joining after a removal

When the host removes a player, a new join may use that player's name. `joinRoom`
(`src/lib/game/service.ts`) compares names by `nameKey` from `normalizeName`
(`src/lib/game/schemas.ts`), so a variant that differs only in case or spacing counts as the same
name. It passes `removedIds(doc)` to `RoomStore.addPlayer` (`src/lib/store/types.ts`), and a stored
record whose id is on that list does not hold its `nameKey`.

The new join is a new player with its own id and token. The removed player's old token still gets
`player_removed`. Once the name is taken over, the new player holds it, and a further join with it
gets `name_taken`.

Removed records stay in the store. A removed player still counts toward `MAX_PLAYERS`
(`src/lib/game/limits.ts`), so the room can report `room_full` while some of its players are
removed. The record also still counts in the `nextFishColor` input in `joinRoom`, so its fish color
slot is never reused.

### Joining after a room has started

`joinRoom` (`src/lib/game/service.ts`) accepts a join in every phase except `ended`: the lobby,
`answering`, and `revealed`. A join to an ended game is refused with `game_ended`. The password and
name checks apply in each of those phases; a join to an ended game gets `game_ended` before either
check runs.

A round's players are fixed when it starts. `startRound` (`src/lib/game/rules.ts`, through
`answeringRound`) stores `playerIds` on the round from the players in the room then, leaving out
removed ones. A player who joins later is not in `round.playerIds`, so `submitAnswer` refuses them with
`not_in_round`, and the reveal lists none of their answers. They play from the next round that starts,
which includes them. A player who joins in the lobby is in the first round.

What a late joiner sees, while the round they missed is still on screen:

- During `answering`, `RoundPanel` (`src/components/room/round-view.tsx`) shows a note that they play
  from the next round, in place of the answer form.
- During `revealed`, `RevealView` (`src/components/room/reveal-view.tsx`) shows a note of the same kind
  below the reveal, and "Waiting for the host" like any other non-host viewer.
- Both notes appear only when a next round exists. A joiner who arrives during the last prompt's round
  sees no note, because no round follows it.

### Screen stays awake while a round is answered

A phone's auto-lock would hide the countdown mid-round, so the room screen asks the browser to keep
the screen on while a round is being answered.

`useWakeLock` (`src/lib/client/use-wake-lock.ts`) requests a screen wake lock while its `active`
argument is true. `useRoomState` (`src/lib/client/use-room-state.ts`) calls it with whether the room's
current phase is `answering`. Players and the host both use that hook, so both keep the screen on, and
only during `answering`: not in the lobby, after the reveal, or on the ended screen.

- A browser drops the lock when the tab is hidden, and a dropped lock cannot be reused. When the tab
  becomes visible again while the phase is still `answering`, the hook requests a new lock.
- The lock is released when the phase leaves `answering` or the room screen unmounts.
- On a browser without the Screen Wake Lock API, or when a request or release is refused, nothing
  happens and the player sees no message.

`src/lib/client/use-wake-lock.test.tsx` covers the hook, and the "screen wake lock" cases in
`src/lib/client/use-room-state.test.tsx` cover the phase-following. jsdom has no wake lock, so both
tests install a fake `navigator.wakeLock`.

### Room store

Rooms, the answer-draft cache, and the draft rate counters live in Upstash Redis. The app reads the REST URL and token from `KV_REST_API_URL` and
`KV_REST_API_TOKEN` (the names the Vercel Marketplace integration sets), or else from
`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Without a URL and token, local dev and tests
keep rooms in memory, lost when the process stops. In a production deployment without them, every
room store call fails with `store_unavailable` (HTTP 503) until the Upstash integration is
installed.

The Redis tests of the room store and the draft store run only when `REDIS_TEST_URL` and
`REDIS_TEST_TOKEN` are set; they never read
the store variables above. To run them against a local Redis behind the Upstash REST proxy (needs
Docker):

```bash
npm run redis-test:up
REDIS_TEST_URL=http://localhost:8079 REDIS_TEST_TOKEN=local-test-token npm test
npm run redis-test:down
```

### Answer drafting

`POST /api/drafts` has Claude draft a prompt's accepted answers. It needs `ANTHROPIC_API_KEY`, a
server-only variable: never give it a `NEXT_PUBLIC_` name, which would ship it to the browser.
Without it, the endpoint answers `draft_unavailable` (HTTP 503). Drafts are cached by the prompt's
normalized text, so a prompt drafted before is served from the cache, while the entry lasts, without
calling Claude; a regenerate request skips the cache and replaces the entry. Calls that
miss the cache are rate-limited per client address per clock hour (`rate_limited`, HTTP 429); the
address is stored only as a hash.

### Prompt packs

`POST /api/packs` takes the pack password in its body and returns the ready-made prompt packs. It needs
`PACKS_PASSWORD`, a server-only variable: never give it a `NEXT_PUBLIC_` name, which would ship it to
the browser. Without it, or with a blank value, the endpoint answers `packs_unavailable` (HTTP 503)
whatever password is sent, once the body holds one of 1 to 64 characters after trimming (anything else
is `invalid_request`, HTTP 400). The server checks the password (trimmed on both sides) and answers a wrong
one with `wrong_password` (HTTP 403); pack content reaches the browser only in the response to the
right password. Every call checks again, with no rate limit.

The create form's "Prompt packs" section asks for the pack password and unlocks the packs through
`POST /api/packs`, then shows one button per pack. Picking a pack replaces all cards with the pack's
prompts; when any card holds text or answers, it asks first. The unlock lasts until the page reloads.

### Saved packs

A host can keep named prompt packs on their own phone. Saved packs live only in that phone's browser
storage (`localStorage`, key `schools:packs`). Nothing is sent to the server until a room is created from
one, and a different phone, or cleared browser data, has none.

The create form shows a "Your packs" list, with Load and Delete for each pack, once at least one is
saved, and a "Save as pack" button under the cards. Load replaces the cards (it asks first when any card
holds text or answers); Delete asks first and leaves the cards alone. A save holds the prompts and their
accepted answers only, not the room password or the timer, and the cards must pass the same checks as
Create room. A pack name is 1 to `SAVED_PACK_NAME_MAX_LEN` characters, and a phone keeps at most
`MAX_SAVED_PACKS` packs (both in `src/lib/game/limits.ts`). Saving under the name of an existing pack,
ignoring case and spacing, replaces that pack after a confirm.

A stored value the app cannot read, or one written by another version, reads as no saved packs; the next
save or delete writes it afresh.

### Answer correction and merge suggestions

Two aids deal with close answers. Neither merges anything on its own: sameness stays the server's
matching function plus the host's explicit review ops.

**At submit.** `submitAnswer` (`src/lib/game/service.ts`) asks `suggestEntry` (`src/lib/game/suggest.ts`)
about the typed text before it stores anything.

- A typed answer that normalizes to a listed entry name is stored as typed.
- An exact alias of an entry, or a text close to an entry name or alias (`isClose` in
  `src/lib/game/fuzzy.ts`: the tolerance grows with the length of the answer as typed, before plural
  or trailing-`e` stripping, and an answer under 4 typed characters is never close), is not stored. The call returns `{ suggestion }` carrying the entry's name instead.
- An alias goes to the lowest-index entry that lists it. Otherwise the closest form wins, and a tie goes
  to the lower entry index.
- A suggestion changes no round state: the player has not answered yet.
- The suggestion is only that one entry name, never the prompt's list of accepted answers.

On the phone, `src/components/room/round-view.tsx` shows the suggestion as a `<typed> -> <entry>` line
under the input. Submitting the same text again sends the entry name, which is stored, so the player
never has to retype it. Editing the text drops the suggestion.

**Unlisted answers.** A typed answer that gets no suggestion and matches no entry name or alias (by
`buildAnswerIndex` in `src/lib/game/match.ts`, the index the reveal groups with) is unlisted: only the
host's review can count it. `isUnlisted` (`src/lib/game/suggest.ts`) decides this.

- Unless the request sets `confirmUnlisted: true`, `submitAnswer` stores nothing for an unlisted
  answer and returns `{ unlisted: true }`, changing no round state.
- With `confirmUnlisted: true` the answer is stored as typed. The flag never skips a suggestion.
- A prompt that lists no entry leaves every answer to the host, so no answer to it is unlisted.
- The response says only that the answer is unlisted, never which answers are listed.

The phone shows "Off the answer key. Extra credit is up to the host. Submit again to hand it in." under the
input. Submitting the same text again sends it with `confirmUnlisted: true`. Editing the text drops
the warning.

**At the reveal.** `computeReveal` (`src/lib/game/match.ts`) records each pair of unlisted answer
groups, meaning groups that match no listed entry or alias, whose answers are close by `isClose`. A
listed group is never in a pair. `buildRoomView` (`src/lib/game/rules.ts`) strips these pairs from
every viewer but the host. The host gets them only in the revealed phase, minus pairs already merged
and pairs with a group whose members are all rejected. The host acts on a pair through the review
merge control (`src/components/room/merge-suggestions.tsx`); a pair the host leaves alone stays unmerged.

The closeness thresholds are tuned in `src/lib/game/fuzzy.ts`.

Pushes to `main` deploy to production; pull requests get preview deployments.

## Tone

This section governs in-game copy: the words the app shows. The product line at the top of this README
describes the game and is not in-game copy. The voice is a dry teacher standing next to an aquarium.

1. **Instruction first, pun second.** Labels, buttons and error fixes stay in plain words.
2. **At most one pun per screen.** None on the timed round screen or on any button that removes, ends,
   or deletes.
3. **Prefer the picture over the pun.** A lone fish next to "Swam alone." beats wordplay.
4. **Tease the situation, never the person.** Roast the matching answer, not a player.
5. **Drinking is a fact, not a goal.** Never urge more, never celebrate the top drinker.

Drinking is never mentioned outright in game copy, except in the "N drinks" counts.

| Do | Don't |
|----|-------|
| Wrong password. The host knows it. | That password is just not reef-ally right! |
| Swam alone. Safe. | Loner alert! |
| Class is in session. | Class is in session, so fin-ish your drinks, you glub-lovely lot |
| Waiting on 2 more. | Dana is holding everyone up! |
| Hall pass not required. | Who can drink the most? |

The join button in `src/components/room/join-form.tsx` is named by its visible text, "Dive in" and
"Diving in…" while submitting, and carries no `aria-label` of its own. A speech-control user says the
words they see, so a button's accessible name must contain its visible text; a button whose copy changes
keeps its name in step by not overriding it. The unit test in `src/components/room/join-form.test.tsx`
queries the button by role and name in both states.
