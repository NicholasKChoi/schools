# SCH-060: Voice pass for loading, errors, join, create, and confirm labels, plus the README tone guide

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M5
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played (their `Paths:` match files this ticket edits; it changes only wording, the confirm-label props, and the loading line, and reads no answer, prompt, or password)
- **Unverified assumptions**: none
- **LOC estimate**: ~65 (`room-screen.tsx` ~15, `create-room-form.tsx` ~15, `confirm-action.tsx` ~8, `host-controls.tsx` ~6, `how-to-play.tsx` ~5, `join-form.tsx` ~5, `r/[roomId]/page.tsx` ~3, `player-list.tsx` ~3, `service.ts` 2, `layout.tsx` 1; the README tone guide, the tests, and the e2e spec are not counted)
- **Depends on**: SCH-057, SCH-058
- **On merge**: none
- **Source**: outline D of `plans/M5.md` (with its Design questions rows 1 to 4); `design/M5.md` (Behavior rules "loading" and "copy", Defaults); copy from the agreed mockup `discovery/flair-2026-11-28-1.mockup.html` (copy table, tone guide) and `discovery/flair-2026-11-28-1.md` (A1, A2, B1, H1, I1; Owner decisions 2026-11-28)

## Context

M5 gives the game a dry-teacher-at-an-aquarium voice (M5.2). This ticket lands the words for the screens no later screen ticket owns: the two loading lines (now `LoadingStatus` from SCH-057), the reconnect and not-found and removed lines, the join and create forms, the two server messages the join form shows, the confirm-pair labels, the host's too-few-players line, the How to play bullets, and the page description, then writes the tone rules into the README so later copy follows them. Error codes and the client's branching on `code` do not change; only message text does.

## Scope

All paths are read at `origin/main`, except what SCH-057 and SCH-058 add (their end state is assumed: SCH-057's `BubbleLoader` and `LoadingStatus({ label })` in `src/components/fish/bubble-loader.tsx` and its e2e helpers `expectFitsBothThemes(page)` and `expectStillUnderReducedMotion(page)` in `e2e/helpers.ts`; SCH-058's edit of `joinRoom` in `src/lib/game/service.ts`). Copy comes from the mockup's copy table, then discovery A1, A2, B1, H1 for the screens the mockup does not draw. All new classes are token classes; SCH-057's palette guard keeps passing.

1. `src/components/room/room-screen.tsx`
   - `Loading` renders `LoadingStatus` with "Finding the tank…".
   - `Reconnecting` says "Lost you for a second. Looking." (plain text, no loader; it still has `role="status"` and shows both when there is no view yet and as the banner above a view).
   - `NotFound` heading says "No such room. Check the link, or the person who sent it."; the link home stays.
   - The removed notice says "The host removed you from this room. Hall pass revoked. You can join again with a new name." The instruction stays in the notice; "Hall pass revoked." is the join screen's one pun.
2. `src/app/r/[roomId]/page.tsx`: the `Suspense` fallback renders the same `LoadingStatus` "Finding the tank…" (`room-screen.tsx` and this file show the one line, so they must not drift: both use the same label).
3. `src/components/room/join-form.tsx`: the submit button reads "Dive in" and, while submitting, "Diving in…", and its accessible name is "Join" in both states. The field errors ("Enter the room password.", "Enter a name of 1 to N characters.") and the focus-on-`code` branches (`wrong_password` to the password field, `name_taken` to the name field) stay as they are.
4. `src/lib/game/service.ts` `joinRoom`: the `wrong_password` message becomes "Wrong password. The host knows it." and the `name_taken` message becomes "Someone here already has that name. Pick another." The codes, statuses, and every other message are unchanged. The packs unlock message ("That pack password is not right.") is a different sentence and stays.
5. `src/components/create-room-form.tsx`
   - The submit button reads "Create room" idle and "Filling the tank…" while submitting, with `BubbleLoader` before the text (the loader is `aria-hidden`, so the accessible name is the text).
   - The per-card draft status shown while a draft is pending ("Drafting…") reads "Making a list of acceptable answers…" (plain text, no loader). The two failure lines stay.
   - The prompt-text placeholder is chosen by card index, cycling through "Name a US state", "Name a pizza topping", "Name a sea creature" (never random: the form renders on the server and must hydrate to the same text).
6. `src/components/room/confirm-action.tsx`: new optional props `confirmLabel` and `cancelLabel`, defaulting to "Confirm" and "Cancel". They change the visible text of the open pair only; the trigger, the open Confirm button's accessible name when a `subject` is set (`Confirm <label lowercased> <subject>`), focus return, and Escape stay. Callers that pass neither (the pack picker's replace pair) are unchanged.
7. `src/components/room/host-controls.tsx`: the `ConfirmAction` for End game and End game early passes "Yes, end it" and "Never mind". The host's too-few-players line becomes "Waiting for at least N players to join. A school of one is just a fish." (N from `MIN_PLAYERS_TO_START`). Start game, Next prompt, Skip prompt, and the End game trigger labels stay (no pun on a button that ends or deletes).
8. `src/components/room/player-list.tsx`: the Remove `ConfirmAction` passes "Remove them" and "Never mind", and keeps the accessible name `Confirm remove <name>` and the trigger label "Remove".
9. `src/components/how-to-play.tsx` and the `metadata.description` in `src/app/layout.tsx` stop mentioning drinking. Proposed wording (the owner reads it in the PR): the second bullet becomes "Match someone and you joined a school. That costs you one." and the description becomes "A party game: everyone answers the same prompt, and anyone who names the same thing as someone else got schooled." The other bullets stay. The PR body quotes both new lines and says they are for the owner's read. The `README.md` product line is docs, not game copy, and stays.
10. `README.md`: a new `## Tone` section holding the five rules and the do/don't table from the mockup's tone guide (the `.rules` list and the `.dodont` table in the mockup's tone section), and the rule that drinking is never mentioned outright except in the "N drinks" counts. It states that there is at most one pun per screen and none on the round screen or on any button that removes, ends, or deletes. It describes rules, not a list of today's strings.
11. Tests and specs that change with the strings (a rule, not a closed list): every unit and e2e test that pins a string this ticket changes gets the new expected value; any other test keeps its expectations. Found by search, as examples: `room-screen.test.tsx` ("Room not found", "Loading room", the removed notice), `join-form.test.tsx` (the button's name pattern and its visible text), `create-room-form.test.tsx` ("Creating room…", "Drafting…", the create-button query), `how-to-play.test.tsx` (the drink pattern), `confirm-action.test.tsx` (new rows for the props), `host-controls.test.tsx` and `player-list.test.tsx` (queries for the open pair's "Confirm" and "Cancel" on End game and Remove), `e2e/confirm-action-focus.spec.ts` (the End game Confirm and Cancel queries), `e2e/draft-answers-form.spec.ts` ("Drafting…"). Tests that click the join button by the name "Join" (`e2e/room-page.spec.ts`, `e2e/answer-correction*.spec.ts`, `e2e/long-text-wrap.spec.ts`, `join-form.test.tsx`) keep working through the unchanged accessible name. The pack picker's tests keep "Confirm" and "Cancel". `src/app/page.test.tsx` is not edited (the home screen's tests belong to another ticket and its checks still hold). The implementer lists every test it edits.
12. `e2e/look-copy.spec.ts` (new, using `e2e/helpers.ts`): the not-found screen, the join form showing the `wrong_password` error and the `name_taken` error, and the removed notice, each through `expectFitsBothThemes`; and the loading line through `expectStillUnderReducedMotion`.
13. `src/app/layout.test.ts` (new) for the description's wording (criterion below).

Docs searched: `README.md` names the product line, the room store, and "Join" nowhere as a button label; no README or design text describes the loading, not-found, or removed lines, the confirm labels, or the two server messages, so the only doc edit is the new `## Tone` section. `docs/` does not exist.

**Out of scope:** the home page (`page.tsx`, `page.test.tsx`, `look-home.spec.ts`: the tagline and header fish); the reveal, lobby screen, round, countdown, and report card words (they land with each screen's ticket); `merge-suggestions.tsx` and `review-controls.tsx` copy; the `typed -> entry` line; the empty-lobby hint and copy-button text; the font faces; any API error code or status; the pack picker's wording.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] Both loading sites (the room component's loading state and the `Suspense` fallback of the room page) render a `role="status"` line whose text is "Finding the tank…" with the bubble loader before it; a test fails if either site still shows "Loading room…" or loses the status role. The server-rendered room component output contains the new text.
- [ ] The reconnect line reads "Lost you for a second. Looking." both when no view has arrived yet and as the banner over an existing view; a test covers both placements.
- [ ] An invalid room id and a `room_not_found` error both show the heading "No such room. Check the link, or the person who sent it." and a link to `/`; a test fails if the old heading remains on either path.
- [ ] After a `player_removed` error the notice reads "The host removed you from this room. Hall pass revoked." followed by "You can join again with a new name.", sits above the join form, and is gone after the player joins again; a test fails if either sentence is missing or the notice stays after rejoining.
- [ ] The join button's visible text is "Dive in" idle and "Diving in…" while submitting, and its accessible name is "Join" in both states (a test queries by role and name "Join" in both states and also reads the visible text); a test fails if the name follows the visible text.
- [ ] The join form still focuses the password field on `wrong_password` and the name field on `name_taken`, and shows the server message above the button; a test fails if focus is chosen by message text instead of `code`.
- [ ] Through the real route handlers, joining with a wrong password returns `wrong_password` with the message "Wrong password. The host knows it.", and joining with a name already in the room (a different case or spacing) returns `name_taken` with the message "Someone here already has that name. Pick another."; the status codes are unchanged, and a test fails if a message or code differs.
- [ ] The create button's text is "Create room" idle and "Filling the tank…" while submitting with the bubble loader before it (the accessible name is the text only); a test fails if the loader is read as part of the name.
- [ ] The per-card draft status while a draft is pending reads "Making a list of acceptable answers…" and the other two draft status lines are unchanged; a test fails on the old "Drafting…" text.
- [ ] The prompt-text placeholders of cards 1, 2, 3, and 4 are, in order, "Name a US state", "Name a pizza topping", "Name a sea creature", and "Name a US state"; and the same input renders the same placeholder on every render (a server render and a client render of a form with two prompt cards give identical markup). A test fails if the choice is random or does not cycle by index.
- [ ] `ConfirmAction` with no `confirmLabel` or `cancelLabel` shows "Confirm" and "Cancel" exactly as before; with both set, the open pair shows those texts and nothing else changes. With a `subject`, the open Confirm button's accessible name is still `Confirm <label lowercased> <subject>` and the Cancel button's name is the `cancelLabel`. Cancel, Escape, and focus return behave as before with custom labels (the existing focus table runs with them). A test fails if a custom label replaces the subject-based accessible name, or if the default pair changes.
- [ ] On the host controls, the open End game and End game early confirmations show "Yes, end it" and "Never mind", and confirming and cancelling work as before; on the player list, the open Remove confirmation shows "Remove them" and "Never mind" with the Confirm button still named `Confirm remove <name>`; `e2e/confirm-action-focus.spec.ts` passes with the new queries. A test fails if the pairs revert, or if the Remove trigger or End game trigger text becomes a pun.
- [ ] The host's too-few-players line contains both "Waiting for at least N players to join." (N the configured minimum, not a literal) and "A school of one is just a fish."; it is absent once the room has enough players; the host's button labels are unchanged. A test fails if the line shows with enough players or loses the minimum.
- [ ] How to play and the page description contain no "drink" in any letter case, How to play still says that matching someone means being schooled and that no answer counts as schooled, and the description still says anyone who names the same thing as someone else got schooled (tests in `how-to-play.test.tsx` and `src/app/layout.test.ts`); the PR body quotes the two lines for the owner.
- [ ] `README.md` has a `## Tone` section that holds the five rules and a do/don't table from the mockup's tone guide, the one-pun-per-screen rule with its round-screen and remove/end/delete exceptions, and the no-outright-drinking rule; it quotes no copy that is not in the tone guide (review reads it against the mockup).
- [ ] `e2e/look-copy.spec.ts` at 375 px: the not-found screen, the join form with the `wrong_password` error shown, the join form with the `name_taken` error shown (the name already taken by a player joined through the API), and the removed notice (the player removed by the host through the API after joining in the page) each show their new text and pass `expectFitsBothThemes`; with the room-state request held open, the "Finding the tank…" line is visible and passes `expectStillUnderReducedMotion`. A spec step fails if its text or the fit check breaks.
- [ ] Every other existing unit and e2e test still passes with only the string and query edits above; the API error `code` values and statuses are unchanged (the existing API and client tests pass without edit apart from message text).
- [ ] `npm run lint`, `npm run build`, `npm test`, and `npm run test:e2e` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none
