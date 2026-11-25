# SCH-014 implementer report (7)

- Ticket: SCH-014, Add the round, countdown, reveal views and host controls (Feature, risk high)
- Branch: `sch-014-round-countdown-reveal-views`, base `origin/main` (2562055)
- Tip SHA: `a641703a821f99f2dd34ce5044cf699e2ad960d5` (one commit on the base)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-014-round-countdown-reveal-views`
- Status: **needs_review**

## Setup and the interrupted run

- Both dependencies are in the base. SCH-008 (`src/lib/client/api.ts`) and SCH-012 (`src/lib/client/use-room-state.ts`, `RoomStateHook`) are on `origin/main`.
- `checkout.sh task` reused the checkout at 2562055 with exit 0.
- The own-commit check was skipped. The checkout had no `origin/sch-014-round-countdown-reveal-views` ref, and the branch had no commits of its own.
- The earlier run left four untracked component files with no tests: `countdown.tsx`, `round-view.tsx`, `reveal-view.tsx`, `host-controls.tsx`. I backed them up first and checked each against the Scope.
- I kept all four as they were. The one change was adding `role="timer"` to the Countdown `<p>` so tests can find the displayed seconds. Then I wrote the four test files.

## Files touched

- `src/components/room/countdown.tsx`: `Countdown`. Keyed by `deadline`, so a new deadline re-arms it. It shows the ceil of the server-clock seconds left (`Date.now() + clockOffsetMs`), clamped at 0, and ticks every 1000 ms. It calls `onExpire` once per deadline: at the first tick at or after the deadline, or right away when mounted past it. Its interval is cleared on 0 and on unmount.
- `src/components/room/round-view.tsx`: `RoundView`, which renders an inner `RoundPanel` keyed by `round.index`. This resets the time's-up lock, typed text, in-flight flag, and inline error on each new round.
  - It shows the prompt number, the prompt, a `Countdown`, and "Time's up".
  - Players in the round get the answer `<form>`. Its submit handler uses the same `canSubmit` condition as the Submit button.
  - "Your answer: …" replaces the form once `myAnswer` is set. Mid-round joiners get a note instead.
  - The progress list has one row per id in `round.playerIds`, showing answered or waiting.
  - Late results: a `mounted` ref in the keyed panel. A stale `ok`, `already_answered`, or `round_closed` calls `refresh()`; any other stale result is dropped.
  - It does not import the wire `RoundView` type; the round type comes from `RoomView["round"]`.
- `src/components/room/reveal-view.tsx`: `RevealView`. It renders the prompt and the entries in server order. Entries are grouped into runs of neighbours with the same server `group`, comparing group numbers only, never answer text. It shows "no answer" for null answers and the readable marker "Schooled!" only on `schooled: true`. In `revealed` the host gets `HostControls` and a player gets "Waiting for the host"; `ended` shows neither.
- `src/components/room/host-controls.tsx`: `HostControls`. It renders nothing unless the viewer is the host and the phase is `lobby` or `revealed`.
  - The inner `AdvanceButton` is keyed by `phase:roundIndex`, so its in-flight flag and error reset when that pair changes.
  - Labels are Start game / Next prompt / End game. In the lobby, below `MIN_PLAYERS_TO_START` players, the button is disabled with a visible reason.
  - `from` is built from the rendered view.
  - On `ok`: calls `applyView` and stays disabled. On `stale_state`: calls `refresh()` and shows no text. On any other failure: shows the message and re-enables.
  - A late result calls `refresh()` for `ok` or `stale_state` and is otherwise dropped.
- `src/components/room/countdown.test.tsx`: 6 tests.
- `src/components/room/round-view.test.tsx`: 21 tests (including table rows).
- `src/components/room/reveal-view.test.tsx`: 6 tests.
- `src/components/room/host-controls.test.tsx`: 15 tests.

Business logic and markup: 379 lines (countdown 55, round-view 167, reveal-view 57, host-controls 100), against the ticket's estimate of 280. Tests: 774 lines.

## Tests run

- Component tests (`npx vitest run src/components/room`): 48 passed, 0 failed.
- Full suite (`npm test`): 25 files, 550 passed, 58 skipped (the existing Redis-gated store tests), 0 failed.
- What the tests check:
  - **Countdown**: ceil of server-clock time; the offset is used, not the raw client clock (a 4.2 s remainder gives 5, which floor and round would get wrong); one change per second; never below 0. The parent is not told before the deadline and is told once within one tick after it. Mounted past the deadline it shows 0 and reports once. A new deadline re-arms and reports again. No interval is left after unmount.
  - **RoundView**:
    - The host has no input, sees progress, the countdown, and "Time's up" at 0.
    - The progress list shows statuses only, for `round.playerIds` only. Distinctive `myAnswer` text is absent from the host's whole page; for a player it appears only once, as "Your answer: …".
    - Answer path, for both a click and Enter (`fireEvent.submit`): `maxLength` is 80; Submit is disabled while empty or spaces-only; one call is sent with `roundIndex: 3`; Submit is disabled while pending; the returned view goes to `applyView`; the input is replaced once `myAnswer` is set.
    - Enter guard rows: pending, whitespace, time's up.
    - Error rows: `already_answered`, `answer_empty`, `round_closed`, `store_unavailable`.
    - Focus: on the first round and on an index change, not on a re-render with the same index.
    - Mid-round joiner; time's up at 0 and on mount past the deadline; per-round reset.
    - Late results: a failure dropped after the index changes; an `ok` refreshed instead of applied; an `ok` after unmount.
    - The import guard.
  - **RevealView**: server order kept; name, answer or "no answer"; the marker only on schooled entries. Grouping follows the server's `group`: "Taco"/"tacos" share a group; "Pizza"/"PIZZA" are in different groups. Role and phase table. Import guard (it also covers `host-controls.tsx`).
  - **HostControls**:
    - Label table over lobby, not-last, last, answering, ended, and a player viewer.
    - Lobby with the minimum minus one and with the minimum.
    - Request rows (lobby: `roundIndex: null`; revealed at index 3): one call with `from` taken from the rendered view; disabled while pending; `applyView` on `ok`; stays disabled for the same pair; re-enabled with the new label for a new pair.
    - Error rows. Late results: a failure dropped, an `ok` refreshed.
- No acceptance spec was added or edited (`acceptanceHarness` is empty).

## Pre-existing tests edited

None.

## Doc claims (comments added)

- `countdown.tsx:CountdownProps.deadline`: "Epoch ms on the server clock." True: `RoundView` passes `round.deadline`, which `types.ts` documents as server-clock epoch ms.
- `countdown.tsx:CountdownProps.clockOffsetMs`: "Server time minus client time." True: `secondsLeft` takes server now as `Date.now() + clockOffsetMs`.
- `countdown.tsx:CountdownProps.onExpire`: "Called once per deadline, at the first tick at or after it (at once when mounted past it)."
  - "Once per deadline" holds because the inner component is keyed by `deadline` and guards with the `reported` ref.
  - "At the first tick at or after it" holds because `tick` reports when `left <= 0`.
  - "At once when mounted past it" holds because the effect calls `tick()` right away.
- `round-view.tsx:SERVER_CHANGED`: "Failures after which the server's round state has changed or may have." The set is exactly `already_answered` and `round_closed`.
- `reveal-view.tsx:groupRuns`: "Splits entries into runs of neighbours that share a server-assigned group, keeping the server's order." The loop appends to the last run only when `entry.group` is non-null and equals that run's group, and it never reorders.
- `countdown.test.tsx:OFFSET_MS`: "The phone's clock is 5 s behind the server's." True: `SERVER_NOW = CLIENT_NOW + 5000`.
- `reveal-view.test.tsx:entries`: "Server order: the schooled group first, then unschooled answers, then no answer. Regrouping by displayed text would split "Taco"/"tacos" and join "Pizza"/"PIZZA"." True for the fixture: comparing the text with or without case would split "Taco"/"tacos"; comparing it case-insensitively would join "Pizza"/"PIZZA".

## Pinned outputs

None. The ticket did not ask to pin any engine output.

## Mutation checks

All breaks ran in the `mutate-SCH-014` scratch (`checkout.sh scratch … mutate-SCH-014 <branch> <branch>`), never in the task checkout.

- **Provisioning**: `npm ci --cache /tmp/claude-1000/sch014/npm-cache` through `run.sh`. The sandbox makes `~/.npm/_cacache` read-only, so a plain `npm ci` fails with EROFS. There is no codegen or acceptance setup.
- **Runner**: `/tmp/claude-1000/sch014/mutate.sh`. For each break it makes one literal substitution (or copies in a full alternative file) in the scratch, runs that one test file, prints the failing tests and the assertion lines, then runs `git checkout -- <file>` and `git diff --quiet`.
- **Reset**: every break printed `RESET OK`. No substitution failed to apply.
- **Exploratory pass**: an earlier pass in the same scratch found dead items. I deleted or rewrote them before the recorded cycles. Changes:
  - Removed:
    - setup preconditions no production break can fail (`Date.now()` faked, `activeElement` after `.focus()`);
    - second-click call counts, which a disabled button already guarantees;
    - "no Submit" where "no input" already covers it;
    - a Dashiell-absent check already covered by the row check;
    - a pre-settle "no alert" check;
    - a duplicate "0" display check and an early report check after the re-arm.
  - Merged the post-round state checks into a single `formState()` object assertion.
  - Changed the HostControls revealed request row to a next view with a different label (End game).
- **Recorded cycles**: the final tests went through two recorded cycles. Each started from a tree record, created the scratch, provisioned it, ran the breaks, removed the scratch, and recorded again.
  - Cycle 1 (tip 34d0641): all 112 breaks, countdown, round-view, host-controls, reveal-view.
  - Cycle 2 (tip a641703, after the host-controls row change and the new break V18): every host-controls and reveal-view break (46) again. The round-view and countdown tests are byte-identical between the two tips.
- **tree-record.sh output**, before and after each cycle: status listing empty, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. All four records match.
- **Removal**: `checkout.sh remove … mutate-SCH-014` succeeded both times.

Each entry below lists the break, then the item it failed, as `test:line` or a row. All lines are test-file lines at tip a641703.

### countdown.tsx -> countdown.test.tsx

- C01 raw client clock (`Date.now()` without offset): l.31 (65 vs 60), l.41, l.50, l.66, l.79.
- C02 floor (rejected rounding): l.41 ([4,3,…] vs [5,4,…]), l.50.
- C03 round (rejected rounding): l.41, l.50.
- C04 no clamp at 0: l.66 (-3 vs 0).
- C05 no clamp and keeps ticking: l.41 (`[…,0,-1,-2]`).
- C06 reports on every tick: l.58 and l.70 (6 calls vs 1).
- C07 reports at 1 s left: l.51 (called before the deadline).
- C08 2 s tick: l.54 (shows 1 one interval after the deadline).
- C09 no tick on mount: l.67 (past-deadline mount not reported).
- C10 no `deadline` key: l.85 (shows 0, not 3, after the new deadline).
- C11 one report per process, not per deadline (run with `-t re-arms`): l.88 (1 call vs 2).
- C12 no clear on unmount: l.98 (timer count 1).
- C13 never reports: l.55, l.67, l.80.
- C14 no interval: l.95 (timer count 0).

### round-view.tsx (and countdown.tsx) -> round-view.test.tsx

- R01 host gets the form: l.133 (input present); progress host row l.167 (host page shows `myAnswer`).
- R28 `round.index` without +1: l.134.
- R29 offset +1000: l.135 (59).
- R03 progress shows answer text: l.136, l.159 (both rows).
- R04 progress over `view.players`: l.136, l.159, l.275.
- R05 status flipped: l.136, l.159.
- R43 "Time's up" always shown: l.141, l.287, l.315, l.332.
- R44 (countdown.tsx) display frozen: l.144.
- R02 no "Time's up" text: l.145, l.292, l.300, l.311, l.326.
- R27 `onExpire` ignored: l.145, l.221, l.290, l.298, l.311, l.326.
- R45 extra span carrying `myAnswer`: l.164 (both rows).
- R08 input stays after `myAnswer`: l.169 (player row), l.201.
- R46 "Your answer:" label dropped: l.170, l.202.
- R30 no `maxLength`: l.183.
- R31 no text check in `canSubmit`: l.184.
- R10a untrimmed check: l.186; whitespace Enter row l.230.
- R32 Submit always disabled: l.188, l.286.
- R12 Submit is `type="button"` (click does not submit): click row l.191.
- R13 no form `onSubmit`, click-only handler (Enter does not submit): Enter row l.191; pending-row setup l.212.
- R06 `roundIndex: 0`: l.192 (both rows).
- R33 trimmed text sent: l.192.
- R09a button enabled while pending: l.193.
- R07 `ok` not applied: l.197.
- R34 refresh on `ok`: l.198.
- R26 input not disabled at 0: time's-up row setup l.221, l.290, l.298.
- R09b handler ignores pending: pending row l.230.
- R10b handler ignores blank: whitespace row l.230.
- R11 handler ignores time's up: time's-up row l.230.
- R14 `already_answered` treated as an error: already row l.246.
- R47 refresh on every failure: answer_empty and store rows l.246.
- R16 `round_closed` not refreshed: round_closed row l.246.
- R48 `already_answered` falls through to the error: already row l.247.
- R15b `answer_empty` silent: l.247.
- R49 `round_closed` silent: l.247.
- R17 `store_unavailable` silent: l.247, l.310.
- R15a text cleared on failure: answer_empty and store rows l.248, l.312.
- R18 `applyView` on failure: l.249 (all four rows).
- R19 no `autoFocus`: l.258.
- R20 focus on every render (callback ref): l.262.
- R21 no `round.index` key: l.265, l.315, l.332, l.346.
- R24 joiner has no prompt: l.274.
- R25 joiner has no progress: l.275.
- R22 joiner treated as in round: l.276.
- R23 joiner note missing: l.277.
- R50 input always disabled: l.285.
- R35 Submit ignores time's up: l.291, l.299; time's-up Enter row l.230.
- R38 a stale result applied: l.333, l.346, l.359.
- R36 a stale result always refreshes: l.334.
- R37 a stale `ok` not refreshed: l.347, l.360.
- R39 `import "server-only"` in round-view.tsx, and R40 the same in countdown.tsx: the import test fails at its `import("./round-view")` (l.368) because the throwing `server-only` mock fires.
- **Rejected alternative**: one long-lived instance that resets per-round state in effects and handles every settled submit against what is rendered now (`/tmp/claude-1000/sch014/alts/round-view.alt1.tsx`).
  - R41: l.332 (the `error` field shows the stale message), l.346, l.359 (`applyView` called).
  - R42, the same alternative restoring the sent text on failure: l.332 (`value` "Pizza" vs "Taco").

### host-controls.tsx -> host-controls.test.tsx

- H01 last-prompt label off by one: last-prompt row l.100.
- H02 next-prompt label off by one: not-last row l.100, l.166.
- H03 lobby label: lobby row l.100.
- H04 renders in answering and ended: rows l.99.
- H05 renders for a player: player row l.99.
- H06 `<=` minimum: minimum row l.108.
- H07a below the minimum enabled: minimum-minus-one row l.108.
- H07b no reason text: minimum-minus-one row l.109.
- H24 reason always shown: minimum row l.109.
- H25 always disabled: l.120.
- H26 click does nothing: l.123.
- H08 `from.roundIndex: 0` instead of the rendered view's index: l.124 (lobby row and index-3 row).
- H09a not disabled while pending: l.127, l.151.
- H10 `ok` not applied: l.130.
- H11 re-enabled after `ok`: l.131.
- H27 re-enabled on any new view object: l.134.
- H12 no pair key: l.137, l.172, l.189.
- H23 label latched to the first state (alternative file with `ALT_LATCH_LABEL=1`): l.138 (both rows).
- H14 `stale_state` not refreshed: stale row l.155.
- H15 refresh on every failure: not_enough_players and store rows l.155.
- H13 `stale_state` shows an error: stale row l.156.
- H17 errors not shown: not_enough_players and store rows l.156.
- H18 `applyView` on failure: l.157 (all rows).
- H16 not re-enabled on error: l.158.
- H21 a stale result applied: l.177, l.190.
- H20 a stale result always refreshes: l.178.
- H19 a stale `ok` not refreshed: l.191.
- **Rejected alternative**: one long-lived button that resets on a pair change and handles every settled advance against what is rendered now (`/tmp/claude-1000/sch014/alts/host-controls.alt.tsx`).
  - H22: l.172 (error shown), l.190 (`applyView` called).

### reveal-view.tsx (and host-controls.tsx) -> reveal-view.test.tsx

- V07 prompt not rendered: l.62.
- V02 marker on every answered entry: l.68.
- V03 marker omitted: l.68.
- V04 entries sorted by name: l.68.
- V05 blank for no answer: l.68.
- V06 playerId shown instead of the name: l.68.
- V01 **rejected alternative**: grouping by comparing answer text (lowercased, trailing `s` dropped) instead of the server `group`: l.79.
- V11 no grouping: l.79.
- V08 the host waits: revealed-host row l.92.
- V15 a player gets an advance button: revealed-player row l.92.
- V14 the host gets controls in ended: ended-host row l.92.
- V18 a player gets controls in ended: ended-player row l.92.
- V16 the host also sees the waiting text: revealed-host row l.93.
- V09 the player's waiting text missing: revealed-player row l.93.
- V17 ended shows the waiting text: ended-host and ended-player rows l.93.
- V10 ended renders the role branch: ended-player row l.93.
- V12 `import "server-only"` in reveal-view.tsx, and V13 the same in host-controls.tsx: the import test fails at `import("./reveal-view")` (l.101).

The full run logs are `/tmp/claude-1000/sch014/out-cycle1.txt` and `out-cycle2.txt`, with condensed `summary-cycle1.txt` and `summary-cycle2.txt`. They sit in a shared temp dir and are not kept.

## Codegen, build, lint

- `codegen`: not set.
- `npm run build`: passes. It needed `fonts.googleapis.com` and `fonts.gstatic.com` allowed for `next/font` in the sandbox; without network it fails fetching the Geist fonts, which is unrelated to this change.
- `npm run lint && npm run typecheck` (`next typegen && tsc --noEmit`): 0 issues.
- `npm test`: passes (counts above).
- `git diff --stat origin/main`: only the 8 files above. No lockfile, formatting, or editor changes.
- Every stage ran; no acceptance spec was blocked.

## Invariant check

- **No answer shown before the reveal**: upheld. The progress list renders only the name and an answered or waiting status from `answeredPlayerIds`. `myAnswer` appears only in the viewer's own "Your answer: …", never for the host. Tested on l.159–170; breaks R03 and R45 fail those checks.
- **One server-side matching function**: upheld. `groupRuns` compares only the server's `group` numbers, and `schooled` is rendered as sent. No answer text is normalized or compared; break V01 fails l.79. No new file imports `normalize.ts` or `match.ts`.
- **Room password gates the room**: upheld. The components call only `submitAnswer` and `advanceRoom` with the given `Session`, and add no read path.
- **Prompts stay hidden until played**: upheld. Only `view.round.prompt` is rendered; no prompt list or accepted answers reach any component.
- **Imports**: none of the new files imports `server-only`, a `node:` module, `src/lib/store/**`, or `useRoomState`. `RoomStateHook` and `AdvanceRequest` are type-only imports. The two import-guard tests show this, and they fail under R39, R40, V12, and V13.

## Unverified assumptions added

None. The fakes stand in only for what the ticket's field already lists:
- fake timers and `Date` for `setInterval` and `Date.now`;
- jsdom `document.activeElement` for focus;
- `vi.mock("@/lib/client/api")` for `submitAnswer` and `advanceRoom`, which never reject.

## Out-of-scope findings

- Tooling: in this sandbox `npm ci` needs `--cache <writable dir>`, because `~/.npm/_cacache` is read-only (EROFS). `npm run build` needs network access to `fonts.googleapis.com` for `next/font/google` in `src/app/layout.tsx`. Neither is a code defect.
- Process: `/tmp/claude-1000` is shared with other agents' runs (other `mutate.sh` and `b.log` files are there). I kept my files under `/tmp/claude-1000/sch014/`.

## Status

`needs_review`. Committed to `sch-014-round-countdown-reveal-views` at `a641703`; not pushed.
