# SCH-013 review 6

- Ticket: SCH-013 (Add game service rounds: finalize step, submit answer, advance, end of game), Feature, risk high
- Branch: `sch-013-game-service-rounds`, tip `ffd102d96611809c49adc4674e80b60d9d9296c2`, base `origin/main`
- Mode: full review (first review of this ticket)
- Implementer report: `SCH-013-implementer-5.md`

## Verdict: REQUEST CHANGES

The production code in `service.ts` is correct against the design and the ticket. I found no correctness,
invariant, or contract defect in it. The blocking findings are all in `service.test.ts`: two assertions
with no recorded failing break, one test name that claims more than its assertions check, and one setup
sequence copied into 7 test blocks instead of a helper.

## Blocking findings

1. `src/lib/game/service.test.ts:1040` - test - No recorded break fails the `expectGameError(call(r), code)`
   line in the "auth and role checks on a round due to close" table (`"%s gives %s and writes nothing"`).
   Breaks 24, 25, and 26 fail each row on the snapshot line (:1042), not on the code. Break 53 (role check
   removed) is recorded only against the two `not_host` rows of "advanceRoom ordering". Why it matters:
   the review rules count each assertion on its own, and the code is part of what the criterion states
   ("each of ... (`not_host`) ... (`unauthorized`) ... (`not_in_round`)"). An assertion with no entry is
   unproven. Direction: no test change is needed, only the record. In the mutate scratch, delete the
   `not_host` check at `src/lib/game/service.ts:407-409`. Precondition: in the row "a player's advance",
   every round player has answered (:1035), so the finalize step closes round 0 and `from` =
   `{ phase: "revealed", roundIndex: 0 }` matches. Before the break the call rejects with `not_host`.
   After it, the call resolves into round 1 and the test fails at :1040 (inside `expectGameError`,
   `toBeInstanceOf(GameError)` on `null`). Record that row and line. If the break does not fail the
   line, delete the assertion.

2. `src/lib/game/service.test.ts:504` - test - No recorded break fails the post-close doc check
   `toEqual({ ...before, phase: "revealed", version: before.version + 1 })` in the changed SCH-010 test
   "is read-only before the deadline plus grace, and %s's view closes the round at it". Break 1 fails
   the pre-close check (:497). Breaks 2 and 3 fail `view.phase` (:503). Break 74 fails `bobEntry` (:506).
   This line is an assertion the diff adds to a pre-existing test, so it is in the checked unit. Why it
   matters: it is the only check in this test that the stored doc, not just the returned view, moved to
   `revealed` exactly once. Direction: record a break. At `src/lib/game/service.ts:309`, replace
   `await deps.store.swapRoom(roomId, current.version, next)` with `true`, so the step returns the
   revealed doc without writing it. Precondition: Ann and Cy answered and Bob did not, and the clock is
   at `deadline + ROUND_GRACE_MS`, so `roundIsDue` is true on the first attempt. Before the break the
   stored doc is `{ ...before, phase: "revealed", version: before.version + 1 }`. After it, the stored
   doc equals `before` (phase `answering`, same version), while `view.phase` is still `revealed`, so the
   test fails at :504 on both rows. If it does not, delete the assertion.

3. `src/lib/game/service.test.ts:1033` - test (text) - The name `"%s gives %s and writes nothing"` claims
   that no write happens. The assertions check only the doc and the round-0 reveal (`snapshot`, :1042).
   The first write of the finalize step, the close marker from `closeRound`, is not checked, and neither
   is the answers hash. A rejection path that called `closeRound` before throwing would leave the round
   unanswerable, and this test would still pass. Direction: rename the test to match what it checks.
   Replace `"%s gives %s and writes nothing"` with
   `"%s gives %s and leaves the doc and the reveal unchanged"`. Facts kept: the row label (`%s`), the
   error code (`%s`), and the no-change claim, narrowed to what is asserted.
   (Alternative, not required: keep the name and add a close-marker probe after :1042,
   `expect(await storeAnswer(r, playerId(r.late), "probe")).toBe("ok")`. That needs its own recorded
   break, for example calling `deps.store.closeRound(roomId, 0, doc.expiresAt)` before the `not_host`
   throw at `service.ts:408`.)

4. `src/lib/game/service.test.ts:690-691, 699-700, 1090-1091, 1099-1100, 1107-1108, 1146-1147, 1182-1183`
   - convention - Seven test blocks the diff adds repeat the same setup: `roundRoom()` followed by
   `await answer(r, r.ann, "a0"); await answer(r, r.bob, "b0");` to close round 0. Two of them (:699-703
   and :1107-1111) also repeat the whole play-to-end sequence word for word (advance from `revealed` 0,
   all three round-1 players answer, advance from `revealed` 1). Why it matters: common.md Tests requires
   a fixture or builder helper for setup shared by three or more tests, and the Bar makes this blocking.
   A change to how a round is closed in tests would have to be made 7 times. Direction: next to
   `roundRoom` (:582), add two helpers to the test file and call them from those blocks:
   `async function revealFirstRound(r: RoundRoom)`, which answers "a0"/"b0" for Ann and Bob, and
   `async function playToEnd(r: RoundRoom)`, which calls `revealFirstRound`, advances from `revealed` 0,
   has Ann, Bob, and Late answer round 1, and advances from `revealed` 1. Assertions must not change.
   Re-run the affected tests. No new mutation record is needed when only setup moves, but say so in the
   report.

## Spec gaps

None.

## Acceptance criteria

| # | Criterion (short) | Verdict | Evidence |
|---|---|---|---|
| 1 | (respec 1) exports, `server-only`, typegen + tsc, lint, build, test | pass | `service.ts:1` is `import "server-only"`. `submitAnswer`/`advanceRoom` signatures match design Service (`service.ts:328`, `:400`). I ran `npm run lint && npm run typecheck` (clean), `npm test` (21 files, 563 passed, 58 skipped), and `npm run build` (passed, with Google Fonts hosts allowed). |
| 2 | `submitAnswer` error ordering | pass | Ordering table at :634-676. Each row also sets up a later failure: no auth / wrong token with a wrong round index, unknown room, host and mid-round joiner past the deadline with `"?!"`, wrong round index, empty text past the deadline (room `revealed`). Phase table :678-711 covers `lobby`/`revealed`/`ended`. `answer_empty` :713, `already_answered` :721, boundary -1 ms / 0 ms :728. Breaks 26-41 are recorded. |
| 3 | Trimmed text, `myAnswer`, ids, concurrent double submit | pass | :742-759; breaks 38, 42-45. |
| 4 | Close on the last submit; host and mid-round joiner not waited for; getRoomView closes at deadline + grace, not 1 ms earlier | pass (one item unrecorded, finding 2) | :763-771 and the changed test :484-508. Breaks 1-4, 74. The service code (`roundIsDue` filtering to `round.playerIds`, `shouldCloseRound` with `>=`) is correct. |
| 5 | (respec 1) Stray answers do not count | pass | :773-788, break 5 (and 6 for the mid-round joiner's entry). The `answeringRoom` fixture also has a stray answer from Late, so the changed test guards the trigger count too. |
| 6 | (respec 1) Reveal content and the one matching function | pass | :791-809. Round 1 groups `The Beatles`/`beatles` only through `normalizeAnswer` (leading article dropped). Break 7, a realistic lowercase grouping, fails round 1. The test compares against `computeReveal` called directly (`expectedReveal`, :603). |
| 7 | Late answer excluded; store `round_closed` runs the finalize step | pass | :813-857, breaks 8-10 and 49. The criterion's "reveal has no answer from that player" is not asserted. The store rejected the write, so no break can fail it, and the implementer deleted it under the mutation rule. I accept that. |
| 8 | Finalize idempotence, concurrency, lost swap, exhaustion, crash | pass | :861-973; breaks 3, 11-17, 19-23. The concurrency test starts the views from inside the last store write, so every view meets a due round. |
| 9 | (respec 1) `putReveal`'s returned reveal; null re-read | pass | :975-990 (break 18); :992-1023 (breaks 3, 11, 50). |
| 10 | (respec 1) Auth and role checks before every write | pass (one item unrecorded, finding 1; name overclaims, finding 3) | :1025-1044. Doc and reveal are unchanged for all 6 rows (breaks 24-26). Code: `authenticate` runs before `finalizeRound` everywhere. `not_host` (`service.ts:407`) and `not_in_round` (`:344`) come before it. |
| 11 | `answering` view holds ids only | pass | `getRoomView`: the pre-existing SCH-010 test :460. `submitAnswer`: :1047-1058 (breaks 43, 44, 47, 48). `advanceRoom`: :1060-1069 (break 44). Host `myAnswer` is nulled both in `answeringInput` and in `buildRoundView`, so no single break fails it there. Reads no answers after the reveal: :918-930 (break 21). |
| 12 | `advanceRoom` ordering and results | pass | :1072-1167; breaks 51-65. |
| 13 | Finalize before `from`; concurrent advances | pass | :1169-1210; breaks 54, 55, 66, 67. |
| 14 | (respec 1) Bounded advance swap retry | pass | :1212-1245 (breaks 14, 15, 61, 67, 68); null re-read :1017 (break 50). |
| 15 | Prompt secrecy; missing prompt is `internal` | pass | :1247-1310; breaks 71-73. All 4 phases are seen (asserted). |
| 16 | Store failure surfaces unchanged | pass | :1312-1342; breaks 69, 70, 19. |
| 17 | No INVARIANTS.md regressions | pass | See below. |

## Invariants touched

- **One server-side matching function** (Paths `src/**`): holds. `computeReveal` is called only in
  `storeReveal` (`service.ts:280`). `normalizeAnswer` is used only for the empty check (`:351`). The
  `trim().replace(/\s+/g, " ")` at `:354` builds the display text only and compares nothing.
- **No answer shown before the reveal** (`src/**` per the ticket): holds. Every `answering` view goes
  through `buildView` -> `answeringInput` (`:188-202`). That returns ids filtered to `round.playerIds`
  and the viewer's own text only.
- **Prompts stay hidden until played** (`src/**`): holds. `advancedDoc` reads one prompt through
  `loadPrompt` (`:396`). `startRound` copies `prompt.text` only. `storeReveal` reads the current round's
  prompt for `computeReveal` server-side, and `RoundReveal` carries no accepted-answer list. No code
  path reads the prompt list.
- **Room password gates the room** (`src/lib/**`): holds. `submitAnswer`, `advanceRoom`, and
  `getRoomView` call `authenticate` first (`:323`, `:334`, `:406`), before any read other than `getRoom`
  and before any write.

## Contract and scope

- Names match design Service and CONTEXT.md Key surfaces: `submitAnswer`, `advanceRoom`, `GameDeps`,
  `AuthInput`, and the `RoomStore` methods.
- Ordering matches design Behavior rules:
  - finalize step: `closeRound` -> `listAnswers` -> `getPrompt` -> `listPlayers` filtered to round
    players -> `computeReveal` -> `putReveal` -> `swapRoom` (`markRevealed`, version + 1);
  - a lost swap re-reads, and a missing room is `room_not_found`;
  - exhaustion returns the re-read doc with no error;
  - `submitAnswer` and `advanceRoom` orderings match their rows exactly, including `not_host` before
    the finalize step.
- `SWAP_ATTEMPTS = 3` comes from the design ("max 3 attempts"). It is not an invented constant, and it
  is separate from `ROOM_ID_ATTEMPTS`, as the ticket requires.
- Scope: only `service.ts` and `service.test.ts` change. No route handlers, store, `rules.ts`,
  `match.ts`, or UI changes. Nothing from the Out of scope lists is implemented.
- Pre-existing tests: one SCH-010 test changed ("is read-only, and leaves a round past its deadline in
  answering"). The ticket's Existing-tests rule allows it explicitly. No other pre-existing assertion
  changed (`git diff` shows only that hunk and the imports).
- Comments: no comment says `getRoomView` is read-only, at the base or the tip.

## Linter

`npm run lint && npm run typecheck` (commands.lint): clean, no findings.

## Review bot

Skipped: `REPO.md` has no `reviewBot` block.

## Bot reconciliation

None (no bot).

## Correctness notes (checked, no defect)

- The success-path finalize in `submitAnswer` starts from the pre-write doc. If another request already
  swapped, the CAS loses, the re-read is `revealed`, the trigger fails, and the view reads `getReveal`.
  This converges.
- A stale doc whose round was already revealed and advanced:
  - `storeReveal` on the old round is harmless (`closeRound` is idempotent, `putReveal` is NX and returns
    the stored reveal);
  - the swap loses, and the re-read newer round is checked on its own.
- `buildView` gets `knownReveal` only from a successful finalize swap, so the reveal it uses matches the
  doc's round.
- Concurrency and resources: no locks, timers, or handles. Each loop is bounded by `SWAP_ATTEMPTS`.
  Errors propagate: nothing is caught.

## Non-blocking notes

- `service.ts:292-296`, `finalizeRound` doc comment: "After `SWAP_ATTEMPTS` lost swaps it returns the
  still-`answering` doc". The last re-read (`:313`) can be `revealed` if another writer closed the round.
  The step then returns that doc, which is correct, but the sentence reads as if the doc is always
  `answering`. Suggested: "After `SWAP_ATTEMPTS` lost swaps it returns the last re-read doc without an
  error; if that doc is still `answering`, a later request closes the round."
- `service.ts:61`: "Doc swaps one finalize step or one advance tries before it stops." This is accurate
  but hard to parse. Suggested: "How many doc swaps one finalize step or one advance tries before it
  stops."
- `service.ts:420-422`: after the third lost advance swap, the loop re-reads once more before it throws
  `stale_state`. A null on that last read gives `room_not_found` instead of `stale_state`. Both are
  valid outcomes for a vanished room.
- `service.ts:354` repeats `match.ts:33` `displayText`, which is private, and the ticket forbids
  changing `match.ts`. The same one-liner appears at `schemas.ts:55` and `parse-answer-lines.ts:7`.
  Sharing it is a BACKLOG candidate, not this ticket's work.
- `service.test.ts:1248-1249` derives `promptTexts`/`acceptedTexts` from `createReq`. The file already
  has `promptSecrets` (:43), which lists the same strings. Either one works.
- The `advanceRoom` view test (:1060) stores an answer for round 0 before round 0 starts. This is a
  contrived state, but it is the only way to get a non-empty `answeredPlayerIds` in a freshly started
  round's view.

## Mutation-record check

I ran no mutations. I matched every item the diff adds or changes in `service.test.ts` against the 74
breaks in `SCH-013-implementer-5.md`. These have no entry: :1040 (finding 1) and :504 (finding 2).

Excluded as data-precondition and setup guards, which common.md Tests requires:
- `roundRoom`'s phase and `playerIds` checks;
- `storeAnswer(...)` returning `"ok"`;
- `toHaveLength(5)` and `stored?.roundIndex` in the concurrency test;
- `before.reveal?.roundIndex`, `lastReveal?.roundIndex`, and the "every round player answered" guards;
- the opposite-state checks (`(await answer(r, r.ann, "Utah")).phase` is `answering`, `closed.phase` in
  the stray rows, `own.phase` in the submit-view test);
- the phase preconditions in the phase, due-round, and secrecy tests (`seen`, `round.prompt` per
  advance).

## UI inspection

Not run: the diff changes no UI (server-side `src/lib/game/` only).

## Coverage

- Files reviewed in full: `src/lib/game/service.ts` (whole file) and `src/lib/game/service.test.ts`
  (the whole diff, plus the SCH-010 fixtures and helpers it builds on).
- Read for context: `rules.ts`, `match.ts`, `normalize.ts`, and the memory store's closed-marker
  handling.
- Contract sources: design `M1.md` (Service, Store seam, Errors, Behavior rules), the ticket, CONTEXT.md,
  INVARIANTS.md, spec-checklist.md, and PROJECT.md.
- LESSONS.md has no entries. `exemplars` is empty.
- REPO.md Review checklist:
  - "Every diff" items: no Next.js API, `"use client"`, or request-data use in the diff, so nothing to
    check.
  - "Shared code" applies to `src/lib/**`: no `next.config.ts` change.
  - "App UI" does not apply.
- LSP not available. Callers checked by grep: `getRoomView`, `submitAnswer`, and `advanceRoom` have no
  callers outside the test file yet (route handlers are later tickets).
