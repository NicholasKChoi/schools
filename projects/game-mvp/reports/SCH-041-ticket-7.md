# SCH-041 ticket report 7 (re-spec 3)

- Ticket: `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-041-submit-time-correction.md`
- Base: `origin/main` 1ad9933 (SCH-040 integrated). Branch `sch-041-submit-time-correction` at 3d96a281 stands; rework continues on it.
- Lint: `ticket-lint.py --graph ... --spec /home/choin/git/schools origin/main <ticket>` printed no errors or warnings.

## Summary

SCH-041, "Correct a close answer at submit time" (web-app, M3, high risk, about 125 business LOC, depends on SCH-040, which is now integrated). The ticket was grounded at 8f6681c, before SCH-040 added `e2e/answer-aliases.spec.ts`. In that spec, two tests send the exact alias `nyc` to `/answer`. With this change they get `{ suggestion: "New York" }`, nothing is stored, and the room never reaches `revealed`.

Re-spec 3 makes these changes:
- It moves the grounding to 1ad9933.
- It adds a Scope rule for any existing unit or e2e test that submits an exact alias or close text and expects it stored. Such a test keeps what it proves and its expected values, and its submit step resends the suggested entry name once.
- It names the one file the search found, `e2e/answer-aliases.spec.ts` "alias matching in a played round":
  - `playRound` resends the suggested name and reports which name each player was offered.
  - The two `nyc` tests keep every grouping and schooled assertion and also assert the `nyc` sender was offered `New York`.
  - The third test (`A`, `NY`, `Z`) asserts no player was offered a name. It stays the e2e case where a stored alias form groups at the reveal.
- It adds a criterion: the implementer runs that spec alone, records the result, and records that `playRound` without the resend fails the two `nyc` tests on the phase check.
- It widens the "edited only to narrow the union" criterion so that this resend edit is allowed.

It also adds one Scope line: the `RoomView` doc comment in `types.ts` ("Body of every state, answer, ... success") becomes untrue and is fixed. The implementer had listed this as out of scope. SCH-042's `types.ts` hunks do not touch that line.

## Implementer gaps folded in (wording only)

- The name-vs-alias tie row at equal distance and index cannot be observed, so the `suggestEntry` criterion no longer asks for that row. The rule stays in Scope, per the design.
- Criterion (c), the normalize mutation, now says it is applied where the component decides an edit clears the suggestion. A mutation only in the send-path comparison does not need to fail a test.
- The unmount criterion now asserts no `refresh()` and no `applyView` call. It no longer asserts "no state set", which React 19 gives no signal for.

## Searches

- `e2e/`: only `answer-aliases.spec.ts` and `room-page.spec.ts` exist. `room-page.spec.ts` submits no aliased or close text.
- Unit tests: `match.test.ts` alias cases call the reveal directly and are unaffected. The implementer's full `npm test` passed at 3d96a281.
- Sibling branches:
  - `sch-042` and `sch-043` change no e2e files.
  - SCH-042's new service tests submit `Krillion` and `Krillin` against the `New York` and `California` prompt. Those are not close to an entry, so they are unaffected. The Scope rule covers them in any case.
- Docs: `README.md`, `AGENTS.md`, and `docs/` (absent) say nothing about aliases or correction.

## Diagrams

The existing read/act/record flowchart of the `submitAnswer` path is unchanged.

## Open questions

none

## Overlap

There is no ticket overlap. SCH-042 also edits `service.ts` and `types.ts`. The ticket already limits its own edits there, and the `RoomView` comment line sits outside SCH-042's hunks.

## Self-check

Skipped: the ticket is `high` risk, so spec-gate runs it.
