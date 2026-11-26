# SCH-031: Prove a stored session resumes every phase with the drink tally

- **Type**: Chore
- **Component**: web-app
- **Milestone**: M2
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; Room password gates the room; Prompts stay hidden until played; One server-side matching function
- **Unverified assumptions**: the Redis store returns `RoomDoc.drinks` unchanged on a later request (it round-trips the whole `RoomDoc` as JSON), which the memory-store service tests cannot show; the browser `localStorage` is replaced by jsdom's, which `saveSession`/`loadSession` use for real in the component test
- **LOC estimate**: 0 business logic; about 150 lines of tests (a new component test file and a new `describe` in `service.test.ts`)
- **Depends on**: SCH-027
- **On merge**: none
- **Source**: M2 criterion M2.5; design/M2.md (Criteria map M2.5, Behavior rules "rejoin (same phone)", "drinks")

## Context

M2 adds a locked drink tally to the room and changes the state machine a returning phone reads (`lockDrinks` in the swap that leaves `revealed`); the design says same-phone rejoin stays the M1 behavior (`RoomGate` polls with the stored session) and asks for proof by tests only. This ticket changes no production code and no behavior the owner sees: it adds the tests that fail if a stored session stops resuming a phase, or if a fresh request returns different drinks than the request before it.

## Scope

Names from SCH-027 (not yet integrated) are its end state: `PlayerView.drinks` (required), `lockDrinks` run by `advanceRoom` in the swap that leaves `revealed`, `buildRoomView` adding the live round's drinks in `revealed` only, and `makePlayers`/`makeRoomView` in `src/components/room/room-view-fixture.ts` carrying `drinks`.

- Service test, `src/lib/game/service.test.ts` (a new `describe`, built on the file's `roundRoom`, `answer`, `advance`, `fromRevealed`, `view`, `storedDoc` helpers; a third player joins through `roundRoom`'s `extraNames` so the tally differs between players):
  - Play round 0 so that some players are schooled and at least one is not, then advance, so drinks are locked. For the host and every player, read the view in the next round (`answering`), in its `revealed` phase, and after the last advance (`ended`); at each of the three phases read it again as a "fresh request": a new `GameDeps` over the same underlying store and clock, the same `Session` value the player held (the credential a stored session holds), not the first call's deps. The re-read has equal `viewer`, `players` (with `drinks`), `phase`, `round` and `reveal` to the first read.
  - Reads write nothing: across the re-reads the stored `drinks` and `version` are unchanged in `revealed` and `ended` (a read must not lock a round, and must not add the last round a second time).
  - Existing helpers and the `RoomDoc` shape SCH-027 defines are reused; this ticket adds no export to production code.
- Component test, a new file `src/components/room/room-rejoin.test.tsx` next to `room-screen.test.tsx` (the design's criteria map names `room-screen.test.tsx`; the existing file mocks `useRoomState` and the session module for the whole file with `vi.mock`, which would make a rejoin test pass on its mocks, so the rejoin tests live in a sibling file):
  - It renders the real `RoomScreen` with the real `saveSession`/`loadSession` (jsdom `localStorage`) and the real `useRoomState`, and fakes only the network call `fetchRoomState` from `src/lib/client/api.ts` (the file's `vi.mock` of that module, as `use-room-state.test.tsx` does). The session is stored with `saveSession` before the render, never injected through a mocked `loadSession`.
  - Cases: a stored player session when the server returns `answering` with `myAnswer` null (the answer form shows), `answering` with `myAnswer` set (the stored answer text shows and no answer form), `revealed` (the reveal content shows), and a stored host session in `revealed` (the host's advance button shows). Every case shows no join form (no "Room password" field), and the fetch fake was called with the room id and the stored session's token. A "closed tab" is an unmount followed by a fresh render with the storage left as it was.
  - The opposite state is asserted first so the tests can fail: with nothing stored, the same fake view shows the join form and `fetchRoomState` is never called.
  - Views come from `makeRoomView`/`makePlayers` (with `drinks`), built so that the tally is in the view the screen receives. Whether the screen renders the tally is not asserted: the player list in `answering` and `revealed` belongs to the UI tickets.
- Existing tests: none depend on this change (searched `service.test.ts`, `room-screen.test.tsx`, `use-room-state.test.tsx`, `session.test.ts` for what a new test file and a new `describe` alter: nothing). This ticket edits no existing test.
- Docs and comments: none become untrue; no docs describe rejoin (searched `README.md`, `AGENTS.md`).

**Out of scope:** any production code change (a failing new test is a finding to report, not a fix to write here); rejoin on another phone; a removed player's rejoin (SCH-026 and the UI tickets); rendering the tally in the player list or summary; end-to-end or browser tests.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] The component tests store a session with the real `saveSession`, render the real `RoomScreen` with the real `useRoomState`, and fake only `fetchRoomState`; no test in the new file mocks `loadSession`, `saveSession`, `clearSession` or `useRoomState`.
- [ ] For a stored player session, each of `answering` without `myAnswer`, `answering` with `myAnswer`, and `revealed` renders that phase's content (the answer form; the stored answer and no form; the reveal) and no join form; for a stored host session, `revealed` renders the host's advance control and no join form. Each test first checks that the join form shows when nothing is stored, and that `fetchRoomState` was called with the stored token and the room id; a test fails if the screen ignores the stored session.
- [ ] The service tests show that a fresh request with the same `Session` (new `GameDeps` over the same store) returns the same `viewer`, `players` including each `drinks`, `phase`, `round` and `reveal` in `answering`, `revealed` and `ended`, for the host and for every player; the tally is not uniform across players and at least one player has non-zero drinks (asserted before the comparison, so a test with all zeros fails loudly); a test fails if a player's drinks differ after the re-read or if the re-read of `ended` adds the last round again.
- [ ] Repeated reads in `revealed` and `ended` leave the stored `version` and `drinks` unchanged; a test fails if a state read locks drinks.
- [ ] No production file is changed, and every pre-existing test keeps its assertions.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Rework 1 - 2026-11-26 (review)

Findings (reports/SCH-031-review-4.md; tip 86102eac2d6b6366368f32b4d720c3e175983086). Tests are sound; the mutation record is incomplete:
- service.test.ts:2269: drinks equality is shadowed by the version check on line 2268.
- room-rejoin.test.tsx:122 shadowed by line 121; :131, :77, :85-86 have no recorded break.

Required fixes:
- [ ] Move the drinks check before the version check at service.test.ts:2269; record a break that locks drinks on a read in revealed (fails on drinks) and one that rewrites the doc with a bumped version in ended (fails on version).
- [ ] Swap lines 121 and 122 in room-rejoin.test.tsx; re-run the loadSession break (fails on 122) and record a RoomGate break staying in loading with no stored session (fails on 121).
- [ ] Record a break where RoomGate's active case also renders JoinForm (line 131).
- [ ] Record a break where round-view.tsx:61-62 renders the answer form too (line 77).
- [ ] Record breaks for lines 85-86: reveal-view.tsx:86 heading as <p> instead of <h3>, and UnschooledRow returning null.
