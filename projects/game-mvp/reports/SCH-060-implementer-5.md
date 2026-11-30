# SCH-060 implementer report 5

- Ticket: SCH-060 (voice pass), branch `sch-060-voice-pass`, base `origin/main` (a331609, which holds SCH-057 and SCH-058).
- Tip: d46aebd9700e914f58bda6abf9ed4298d6e72639 (one commit on top of a331609).
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-060-voice-pass`.
- The checkout was created fresh by `checkout.sh task`, so no pre-call record or own-commit check applied.

## Files touched

- `src/components/room/room-screen.tsx`: `Loading` uses `LoadingStatus`, exports `LOADING_LABEL` ("Finding the tank…"). New reconnect, not-found, and removed-notice text.
- `src/app/r/[roomId]/page.tsx`: Suspense fallback is `LoadingStatus` with `LOADING_LABEL`, so both sites share one string.
- `src/components/room/join-form.tsx`: button "Dive in" / "Diving in…", `aria-label="Join"`.
- `src/lib/game/service.ts`: the two `joinRoom` messages (codes and statuses unchanged).
- `src/components/create-room-form.tsx`: "Filling the tank…" with `BubbleLoader`, the new draft status, `PROMPT_PLACEHOLDERS[i % 3]`.
- `src/components/room/confirm-action.tsx`: optional `confirmLabel` / `cancelLabel` (defaults "Confirm" / "Cancel"). The aria-label logic is untouched.
- `src/components/room/host-controls.tsx`: End game pair "Yes, end it" / "Never mind", plus the too-few-players line.
- `src/components/room/player-list.tsx`: Remove pair "Remove them" / "Never mind".
- `src/components/how-to-play.tsx`, `src/app/layout.tsx`: no drinking. Bullet: "Match someone and you joined a school. You got schooled." Description: "A party game: everyone answers the same prompt, and anyone who names the same thing as someone else got schooled."
- `README.md`: new `## Tone` section.
- Tests: `room-screen.test.tsx`, `join-form.test.tsx`, `create-room-form.test.tsx`, `how-to-play.test.tsx`, `confirm-action.test.tsx`, `host-controls.test.tsx`, `player-list.test.tsx`, `src/app/api/rooms/api.test.ts`, new `src/app/layout.test.ts`, new `src/app/r/[roomId]/page.test.tsx`.
- E2E: `e2e/confirm-action-focus.spec.ts`, `e2e/draft-answers-form.spec.ts`, new `e2e/look-copy.spec.ts`.

## Tests run

- `npm test`: 55 files passed, 1757 passed, 63 skipped (skips pre-existing). Run again at the final tip.
- Invariants the tests encode:
  - The accessible name of the join button stays "Join" while its visible text changes.
  - The open Confirm button keeps its subject-based name.
  - The default confirm pair is unchanged.
  - The placeholder is chosen by card index, with no randomness.
  - The server returns the new message with the same code and status.
  - The too-few-players line is shown only below the minimum.
  - Both loading sites render a `role="status"` line with the loader.
  - The matching bullet has "schooled" and no "drink" anywhere.
- Acceptance spec `e2e/look-copy.spec.ts`:
  - Command: `npx playwright test e2e/look-copy.spec.ts` (via run.sh, after `npx playwright install chromium`).
  - Result: 5 passed, rerun at the final tip.
  - Also ran `e2e/confirm-action-focus.spec.ts`, `e2e/draft-answers-form.spec.ts`, and `e2e/room-page.spec.ts` once: all passed.
  - I did not run the whole `commands.acceptance` suite.

## Pre-existing tests edited (ticket Scope 11 allows string and query edits)

- `room-screen.test.tsx`:
  - The not-found text, in the 4-row `it.each`, the uppercase case, and the `room_not_found` table row.
  - The loading text, changed to a `role="status"` query.
  - The SSR assertion, now also checks `role="status"`.
  - The removed notice, now compared to its full text.
  - The "reconnecting" queries, changed to the new text.
- `join-form.test.tsx`: the `button()` helper name pattern is now `"Join"`.
- `create-room-form.test.tsx`: the create-button pattern, the "Creating room…" assertion, and three "Drafting…" assertions.
- `how-to-play.test.tsx`: the `matches someone else.*schooled.*drink` row was replaced by a test of the content rule.
- `host-controls.test.tsx`:
  - The queries for the open End game pair.
  - The `/at least \d+ players/` regex, now the full new line with `MIN_PLAYERS_TO_START`.
  - One redundant assertion deleted (see below).
- `player-list.test.tsx`: the "Cancel" queries, now "Never mind". Added `textContent` "Remove them". One redundant assertion deleted.
- `e2e/confirm-action-focus.spec.ts`: "Cancel" is now "Never mind", and the End game "Confirm" is now "Yes, end it".
- `e2e/draft-answers-form.spec.ts`: "Drafting…" is now "Making a list of acceptable answers…".
- `src/app/api/rooms/api.test.ts`: only added a test (no existing assertion changed).
- `confirm-action.test.tsx`: only added tests.

## Doc claims

- `README.md` `## Tone`: "This section governs in-game copy: the words the app shows. The product line at the top of this README describes the game and is not in-game copy."
  - Intent: the README product line stays and is not read as breaking the drinking rule.
- `README.md` `## Tone`: "Drinking is never mentioned outright in game copy, except in the "N drinks" counts."
  - Code: `drinkLabel` in `player-list.tsx`.
  - Code: How to play and `layout.tsx` no longer contain "drink" (`how-to-play.test.tsx`, `layout.test.ts`).
- The five rules and the do/don't table copy the mockup's tone guide (`discovery/flair-2026-11-28-1.mockup.html` lines 296-320). No copy outside the mockup is quoted. The "words that work both ways" word bank was not copied.
- The one-pun and exception rule sits in rule 2: "At most one pun per screen. None on the timed round screen or on any button that removes, ends, or deletes."
- Code comment on `confirmLabel` in `confirm-action.tsx`: "Visible text of the open Confirm button; its accessible name still comes from `label` and `subject`."
  - True when a `subject` is set. Without one, the visible text is the name, as before for "Confirm".

## PR body note (ticket requirement)

The PR body must quote both new lines for the owner's read:

- How to play bullet: "Match someone and you joined a school. You got schooled."
- Page description: "A party game: everyone answers the same prompt, and anyone who names the same thing as someone else got schooled."

## Mutation checks

- Run from `mutation-items.sh` at the final tip: `at d46aebd9700e914f58bda6abf9ed4298d6e72639 cac44c99f2d04043`.
- Earlier runs at 182295b were rebuilt after I deleted five assertions, added the card-removal case to the placeholder test, and squashed. The table below is for the final text.
- Breaks ran in the `mutate-sch-060` scratch.
  - Provisioned with `npm ci` and `npx playwright install chromium`, both through run.sh.
  - A driver script outside the checkout applied each break, ran the named test, and reset with `git checkout -- <file>` plus `git diff --exit-code`.
  - The scratch was removed afterwards.
- `tree-record.sh` of the task checkout:
  - Before the scratch was created (at 182295b): status empty, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
  - After (at d46aebd): status empty, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
  - They match. The task checkout was never touched by a break. I edited it between the two calls (test edits and commits), and both calls read a clean tree.

| item | break (production line) | failing line |
|---|---|---|
| e2e/confirm-action-focus.spec.ts:26 | `confirm-action.tsx` drop `autoFocus` | confirm-action-focus.spec.ts:26 |
| e2e/draft-answers-form.spec.ts:69 | draft status text back to "Drafting…" | draft-answers-form.spec.ts:69 |
| look-copy.spec.ts:20 test / :23 | heading text back to "Room not found" | look-copy.spec.ts:23 (statement ends at :25) |
| look-copy.spec.ts:26 | NotFound link `href="/x"` | look-copy.spec.ts:26 |
| look-copy.spec.ts:30 test / :34 | join button text "Join" | look-copy.spec.ts:34 |
| look-copy.spec.ts:37 | `service.ts` wrong_password message old | look-copy.spec.ts:37 |
| look-copy.spec.ts:41 test / :48 | `service.ts` name_taken message old | look-copy.spec.ts:48 |
| look-copy.spec.ts:52 test / :56 | `join-form.tsx` drop `onJoined(session)` | look-copy.spec.ts:56 |
| look-copy.spec.ts:66 | remove route returns 500 | look-copy.spec.ts:66 |
| look-copy.spec.ts:68 | notice loses "Hall pass revoked. " | look-copy.spec.ts:68 (statement ends at :70) |
| look-copy.spec.ts:71 | removed state omits `JoinForm` | look-copy.spec.ts:71 |
| look-copy.spec.ts:75 test / :88 | label "Loading room…" | look-copy.spec.ts:88 |
| api.test.ts:311 | wrong_password message old; name_taken message old (two rows) | api.test.ts:311 for both |
| layout.test.ts:4 / :5 | description "did the same." | layout.test.ts:5 |
| layout.test.ts:6 | description "and drinks." | layout.test.ts:6 |
| page.test.tsx:7 / :15 | fallback label "Loading room…" | page.test.tsx:15 |
| page.test.tsx:16 | fallback `<p role="status">` with no loader | page.test.tsx:16 |
| create-room-form.test.tsx:193 / :196 | `PROMPT_PLACEHOLDERS[0]` | create-room-form.test.tsx:196 |
| create-room-form.test.tsx:199 (cycle by index) | rejected alternative: placeholder by card id (`p.id % 3`) | create-room-form.test.tsx:199 |
| create-room-form.test.tsx:202 / :209 (same on server and browser) | `Math.random()` choice (random, the rejected choice) and constant `[0]` | create-room-form.test.tsx:209 for both |
| create-room-form.test.tsx:348 | loader span with visible "..." text, still `aria-hidden` | create-room-form.test.tsx:348 |
| create-room-form.test.tsx:349 | loader removed from the button | create-room-form.test.tsx:349 |
| create-room-form.test.tsx:773 | `applyDraft` keeps `pending` after settle | create-room-form.test.tsx:773 |
| create-room-form.test.tsx:815, :902 | status text "Drafting…" | create-room-form.test.tsx:815 and :902 |
| how-to-play.test.tsx:30 / :33 | bullet "You lost." (no "schooled") | how-to-play.test.tsx:33 |
| how-to-play.test.tsx:34 | other bullet ends "Drink." | how-to-play.test.tsx:34 |
| host-controls.test.tsx:130 | line without the pun (row blocked=true); `true &&` (row blocked=false) | host-controls.test.tsx:130 for both |
| host-controls.test.tsx:219 | `ConfirmAction` `useState(true)` | host-controls.test.tsx:219 |
| host-controls.test.tsx:231 | cancel label hard-coded "Cancel" | host-controls.test.tsx:231 |
| host-controls.test.tsx:232 | no `autoFocus` | host-controls.test.tsx:232 |
| host-controls.test.tsx:264, :276 | confirm label hard-coded "Confirm" | host-controls.test.tsx:264 and :276 |
| host-controls.test.tsx:280 | panel `key` drops the round index | host-controls.test.tsx:280 |
| host-controls.test.tsx:291 | panel `key` drops the phase | host-controls.test.tsx:291 |
| join-form.test.tsx:105 test / :110 | idle text "Join"; and the rejected alternative, no `aria-label` so the name follows the text | join-form.test.tsx:110 for both |
| join-form.test.tsx:113 | pending text "Joining…" | join-form.test.tsx:113 |
| join-form.test.tsx:116 | `setSubmitting(false)` dropped | join-form.test.tsx:116 |
| player-list.test.tsx:146 | cancel label hard-coded | player-list.test.tsx:146 |
| player-list.test.tsx:147 | `confirmLabel` removed from the Remove caller | player-list.test.tsx:147 |
| player-list.test.tsx:237 | rows keyed by index | player-list.test.tsx:237 |
| confirm-action.test.tsx:52 test / :56 | aria-label set to `confirmLabel` (a custom label replaces the subject name) | confirm-action.test.tsx:56 |
| confirm-action.test.tsx:57 | cancel label hard-coded | confirm-action.test.tsx:57 |
| confirm-action.test.tsx:58 | extra "Cancel" button | confirm-action.test.tsx:58 |
| confirm-action.test.tsx:59 | extra "Confirm" button | confirm-action.test.tsx:59 |
| confirm-action.test.tsx:62 test / :66 | confirm label hard-coded | confirm-action.test.tsx:66 |
| confirm-action.test.tsx:67 | confirm button `aria-label="Confirm"` | confirm-action.test.tsx:67 |
| confirm-action.test.tsx:69 | `onConfirm()` dropped | confirm-action.test.tsx:69 |
| confirm-action.test.tsx:72 test / :77 | `triggerRef.current?.focus()` dropped | confirm-action.test.tsx:77 |
| confirm-action.test.tsx:78 | cancel also calls `onConfirm` | confirm-action.test.tsx:78 |
| room-screen.test.tsx:88 | heading "Room not found" | room-screen.test.tsx:88 |
| room-screen.test.tsx:97 | pattern tested on the raw id | room-screen.test.tsx:97 |
| room-screen.test.tsx:162, :170 | label "Loading room…" | :162 and :170 |
| room-screen.test.tsx:171 | `<p>` without the status role | room-screen.test.tsx:171 |
| room-screen.test.tsx:243 | notice loses "Hall pass revoked. " | room-screen.test.tsx:243 |
| room-screen.test.tsx:279 | banner never shown | room-screen.test.tsx:279 |
| room-screen.test.tsx:286 | banner never cleared | room-screen.test.tsx:286 |
| room-screen.test.tsx:294 | no-view case renders Loading | room-screen.test.tsx:294 |

Assertions deleted because no break could fail them on their own line:
- `host-controls.test.tsx`: the `toBeNull` after Cancel/Escape. The next line, `End game` not null, fails first.
- `player-list.test.tsx`: the `Never mind` toBeNull after Cancel/Escape. The line before, `remove("Bob")` not null, fails first.
- `create-room-form.test.tsx`: the `container.innerHTML` check, since `placeholders()` reads the same DOM.
- `look-copy.spec.ts`: `expect(blake).toBeDefined()`. The non-null assertion would throw anyway.
- `join-form.test.tsx`: the `getByRole("button", { name: "Join" })` check, since `button()` already asserts the name.

Also checked, but without a distinct row:
- The `.each` rows of `host-controls.test.tsx:130`: the two rows are the two breaks in its row.

## Codegen, build, lint

- Codegen: not set.
- `npm run build`: passed (run before the last test-only edits; production code unchanged since).
- `npm run lint`: 0 issues. `npm run typecheck`: clean.
- `npm test`: passed (see above).
- Not run by me: the whole `npm run test:e2e` suite (acceptance-test's job).

## Invariant check

- No answer shown before the reveal: no answer is read or rendered.
- One server-side matching function: untouched.
- Room password gates the room: only message text changed; the checks and codes are unchanged (`api.test.ts` still pins codes and statuses).
- Prompts stay hidden until played: untouched.

## Unverified assumptions added

None.

## Out-of-scope findings

- `join-form.tsx` sets `aria-label="Join"` while the visible text is "Dive in" or "Diving in…". This is what the ticket specifies (owner decision B1), but it breaks the WCAG "label in name" rule (speech-control users would say "Dive in"). Worth a backlog item.
- The `README.md` product line ("Drink.") still has the old wording, kept per ticket.

## Verdict

verdict: needs_review
tip: d46aebd9700e914f58bda6abf9ed4298d6e72639
