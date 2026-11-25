# SCH-016 review 6

- Branch `sch-016-room-screen`, tip `36c9be1ec40b7a877f261b11d69e5c33096ec1df`, base `origin/main` (999f472). Full review (first review of this ticket).
- **Verdict: REQUEST CHANGES.** The production code meets the contract and I found no correctness defect in it. The blocking findings are all in the tests: one assertion that can never fail, one assertion that the realistic wrong implementation still passes, and items the implementer's mutation record does not cover.

## Blocking findings

1. `src/components/room/room-screen.test.tsx:233` - test - `expect(start.disabled).toBe(false)` in the reconnecting rows has no break in the record (A10-A13 all fail on earlier assertions), and the realistic wrong implementation passes it. If `room-screen.tsx:103` wraps `<PhaseView {...props} />` in `<fieldset disabled={error !== null}>`, the advance button is disabled for the user, but `HTMLButtonElement.disabled` reflects only the button's own attribute. I checked this in the repo's jsdom: in a disabled fieldset, `button.disabled` is `false` and `button.matches(":disabled")` is `true`. - why it matters: the criterion "a host's advance button is still enabled" is not actually tested. - direction: assert `expect(start.matches(":disabled")).toBe(false)`. Precondition: the view has 2 players, which is at least `MIN_PLAYERS_TO_START` (2), so `HostControls` enables the button by itself. The break to record is the fieldset wrap above at `room-screen.tsx:103`. The value is `false` before the break and `true` after it.

2. `src/components/room/room-screen.test.tsx:88` - test - in the bad-id rows, `expect(joinMock).not.toHaveBeenCalled()` cannot fail. The test never submits a form, and `joinRoom` is only called from a `JoinForm` submit. Also, `loadMock` returns the host session by default, so no `JoinForm` would even render if the pattern check were removed. - why it matters: an assertion no break can fail. - direction: delete this line. The `loadMock` and `hookMock` assertions on the next lines carry the criterion's "no request or session read". The hook is the only request path that needs no user action.

3. Mutation record gaps (test, blocking per the review rule "every item of the checked unit has a failing break in the implementer's record"). These items have no entry in `SCH-016-implementer-5.md`, or their only recorded break fails on another assertion. Record one break per item, run in the scratch. Each break below fails the named item first:
   - `room-screen.test.tsx:75-89`: the four bad-id rows. A1 targets only the upper-case test. Breaks: at `room-screen.tsx:41`, use `/^[a-z0-9]{10}$/`. This fails the "outside the alphabet" (`l`) and "a zero" rows on the not-found text. Also use `/^[a-hjkmnp-z2-9]+$/`, which fails the "too short" and "too long" rows.
   - `room-screen.test.tsx:103` (every hook call gets the lowercased id) and `:104` (the link shows the lowercased id). A2 fails first at `:101` (`loadSession`). Breaks: at `room-screen.tsx:85`, `useRoomState(roomId.toUpperCase(), session)`. At `lobby-view.tsx:23`, `<RoomLink roomId={roomId.toUpperCase()} />`. C9 is recorded against `lobby-view.test.tsx` only.
   - `room-screen.test.tsx:120` (`saveSession` gets the lowercased id). A2 fails first at `:119`. Break: at `join-form.tsx:57`, `saveSession(roomId.toUpperCase(), session)`.
   - `room-screen.test.tsx:142` (`loadSession` re-read with the new id). A3 (dropping the key) fails only `:144`, because the effect's `[roomId]` dependency still re-reads. Break: drop `key={roomId}` at `room-screen.tsx:42` and change the effect deps at `:53` to `[]`.
   - `room-screen.test.tsx:286` (the `lobby` phase row). A14 swaps answering and revealed, and A15-A17 target `ended`, so nothing breaks the lobby row. Break: in `PhaseView`, `case "lobby": return <RevealView {...props} />`.
   - `join-form.test.tsx:77-79` (the inline error text via `aria-describedby`). B3 and B5 fail at `:74`, and B15 and B16 at `:76`. Break: remove the `<p id="join-name-error">` block at `join-form.tsx:110-114`, keeping the aria attributes. This fails the two name rows at `:79`. Remove the `join-password-error` block at `:86-90` for the password row.
   - `join-form.test.tsx:82-98`, the "on Enter" case the name claims. No break is recorded. Break: move `handleSubmit` from `<form onSubmit>` (`join-form.tsx:67`) to the button's `onClick`. The `fireEvent.submit(form)` then sends nothing, so the call count is 1, not 2.
   - `join-form.test.tsx:161-162` (`saveSession` and the callback not called on failure). No break is recorded. Break: at `join-form.tsx:51`, change the condition to `result.ok || result.error.code === "room_full"`, with the session built from `(result as any).data ?? {}`. This fails the `room_full` row.
   - `player-list.test.tsx:35-36` (`password-secret-value` and `host-secret-value`). The implementer's report says only D7 (token) was isolated. D6 fails on the `playerId` iteration first. Either record breaks that render `(view as any).password` and `(view as any).hostToken`, or drop the two strings.

## Spec gaps (NEEDS_SPEC)

None.

## Acceptance criteria

| # | Criterion | Verdict | Evidence |
|---|-----------|---------|----------|
| 1 | Files and names; typegen+tsc, lint, test, build | pass | I ran these in the scratch: `npm run lint` clean, `npm run typecheck` clean, `npm test` (29 files, 658 passed, 58 skipped), and `npm run build` (`/r/[roomId]` shown as Partial Prerender, no Suspense or server-only error). |
| 2 | Bad id test | pass (code) / tests blocked | `room-screen.tsx:39-43` lowercases the id, then tests the pattern, before any `RoomGate` mounts. The rows exist, but they have no recorded break (finding 3), and the `joinRoom` assertion cannot fail (finding 2). |
| 3 | Lowercased-id test | pass (code) / record gaps | `RoomScreen` passes only the lowercased `roomId` to `RoomGate`. The test covers `loadSession`, the hook, the link, `joinRoom`, `saveSession`, and `clearSession` (`:97-128`). Record gaps for `:103`, `:104`, and `:120` are in finding 3. |
| 4 | Room change test | pass (code) / record gap | The keyed `RoomGate` remounts, so the session is dropped and re-read. The test asserts the re-read, the `JoinForm` for the new id, and no hook call with the new id. The `:142` gap is in finding 3. |
| 5 | No-session test | pass | `room-screen.test.tsx` "shows JoinForm and never calls the hook…" and "polls with the id and stored session…". A18 is recorded. |
| 6 | Session-read timing test | pass | The `renderToString` test. A4 is recorded. The read happens in `useEffect` (`room-screen.tsx:48-53`). |
| 7 | Terminal-error test | pass | The table at `:193-209`: clear once with the id, the next screen, an unchanged hook call count over two re-renders, and no second clear. "No phase view" holds by construction: `RoomGate`'s switch renders `JoinForm` or `NotFound` instead of `ActiveRoom`. A6-A9 are recorded. |
| 8 | Join-then-poll test | pass | `:170-190` checks that `saveSession` comes before the hook's first call in invocation order, and that the hook gets the response session. A19 is recorded. |
| 9 | Reconnecting test | fail (test) | The banner, view kept, no clear, banner clearing, and no-view reconnecting state are all covered (A10-A13). The "advance button still enabled" check is finding 1. |
| 10 | Phase table test | pass (code) / record gap | All four phases map correctly (`room-screen.tsx:121-139`). The ended row asserts the heading, the prompt, the reveal, the home link, and no buttons. The lobby row has no break (finding 3). Note: the rows share player names (see notes). |
| 11 | JoinForm input test | pass (code) / record gaps | `normalizeName` is shared, `maxLength={NAME_MAX_LEN}`, `autoFocus` is on the first field, and values are sent as typed. Gaps for the inline-error and Enter cases are in finding 3. |
| 12 | JoinForm submit test | pass (code) / record gap | The pending guard, the save-then-callback order, the failure rows, and focus are covered by B8-B14 and B19. The no-save-on-failure gap is in finding 3. |
| 13 | LobbyView test | pass | `lobby-view.test.tsx`, C1-C3 and C10-C12, D2 and D3. |
| 14 | Room link test | pass | The link is built from `window.location.origin` and `roomId`. Copy is checked once with the exact link. The absent and rejecting clipboard rows check that the link stays visible and the fallback hint shows (C4-C9). Vitest fails a run on an unhandled rejection, and C6 is recorded. |
| 15 | PlayerList test | pass (code) / record gap | Order (D1), empty list, and no-id/token checks (D4-D7). The password and hostToken strings are a gap (finding 3). |
| 16 | No server-only imports; page has no I/O and no `params` outside Suspense | pass | I read the imports in the diff: only `@/lib/client/{api,session,use-room-state}`, `@/lib/game/{limits,schemas,types}`, sibling room components, and `next/link`. `page.tsx` awaits `params` in `Room` under `<Suspense>`, which matches `migrating-to-cache-components.md` "Await `params` inside `<Suspense>`". `npm run build` passes. |
| 17 | No INVARIANTS.md regressions | pass | See below. |

## Invariants touched

- No answer shown before the reveal (`src/app/**`, `src/components/**`): holds. The lobby, player list, join form, and screen render no answer text. The phase views are mounted with the server's `RoomView` unchanged.
- One server-side matching function (`src/**`): holds. No comparison of answers anywhere in the diff.
- Room password gates the room: holds. The password goes only into `joinRoom`, and no route, action, or `src/lib/**` file is touched.
- Prompts stay hidden until played: holds. No prompt list is held or rendered. `promptCount` is a count only.

## Spec checklist

- Contracts: names match CONTEXT.md and design/M1.md (`RoomScreen`, `JoinForm`, `LobbyView`, `PlayerList`, `useRoomState`, `saveSession`, `clearSession`, `normalizeName`, `NAME_MAX_LEN`, `ROOM_ID_PATTERN`). Holds.
- Scope: nothing out of scope (no metadata, rejoin, summary, or Playwright). No open question is answered with an invented constant. Holds.
- Naming: holds (`Gate` kinds `loading`, `join`, `active`, `gone` are all reachable).
- Game rules: answers, sameness, password, and prompt payload all hold, as above.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## UI inspection

Not run. Playwright is not installed in the repo (no `playwright` or `@playwright/test` in `package.json` or the task checkout's `node_modules`), so I judged the UI from the code. Nothing visibly broken. The URL `<code>` uses `break-all`, which is the right way to wrap a single token that would otherwise overflow at 375 px.

## Non-blocking notes

- `room-screen.test.tsx:286-318`: the phase "table" is four separate `it` blocks, and every row uses the same players (Ann, Bob), while the criterion says the rows use distinct prompts and player names. The row-specific assertions (the "Answers in" list, the "Schooled!" count, the "Game over" heading, the button set) still fail on a wrong mapping, so I am not blocking on it. An `it.each` over `[phase, view, assert]` would match the criterion's wording.
- `room-screen.tsx:94` `if (terminal !== null) return null;` has no test, as the implementer reported (A5). It prevents a one-frame stale view or a Reconnecting flash before the effect unmounts `ActiveRoom`.
- `src/components/room/room-view-fixture.ts` has no `"use client"`. The Scope sentence "every new file under `src/components/room/` is `"use client"`" is aimed at components, and the ticket explicitly allows a shared test helper next to the tests. Only test files import it.
- The room page has no `<h1>`: its headings start at `<h2>` ("Room not found", "You are hosting this room", "Game over"), while the home page has an `<h1>`. This is accessibility polish only.
- `JoinForm` does not cap the password at `PASSWORD_MAX_LEN` the way `CreateRoomForm` does. An over-long password gets the server's error message above the button. The ticket does not require a cap.
- The `eslint-disable-next-line react-hooks/set-state-in-effect` at `room-screen.tsx:51` is justified: the ticket forbids a state-initializer read, and the comment above it states the hydration reason.

## Coverage

- Reviewed all 10 changed files: `src/app/r/[roomId]/page.tsx`, `src/components/room/{room-screen,join-form,lobby-view,player-list}.tsx` and their tests, and `room-view-fixture.ts`.
- Compared against `create-room-form.tsx` (inFlight ref plus `submitting`, inline errors, alert styling), `host-controls.tsx:72-91` (button and alert classes), `round-view.tsx:117`, `reveal-view.tsx:7`, `round-view.tsx:13` (prop types picked from `RoomStateHook`), `use-room-state.ts`, `session.ts`, and the sibling tests' `makeView` builders.
- Next docs checked: `migrating-to-cache-components.md` "Await `params` inside `<Suspense>`".
- `REPO.md` review checklist: Every diff (Next docs, Suspense for `params`, "use client" imports) done; App UI (game state ownership: the server owns `RoomView`, the client owns only the session and the gate; no client answer matching) done; Shared code (no `next.config.ts` change) done.
- There is no REVIEW.md, LESSONS.md has no entries, and `exemplars` is empty.
- No acceptance-test report exists for this ticket, so every test in the diff is the implementer's. I ran no mutations.
