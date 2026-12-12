# SCH-086 review 5 (delta, text-only rework)

- Ticket: SCH-086 (Docs, risk low). Branch `sch-086-document-late-join-rule`, tip `e69b7443126b52d90df8618264a5ea2534f8fd99`. Previously bounced tip: `ba3c64e685148c157c1ec1cc2c308d2ae0ef77f6` (reports/SCH-086-review-3.md).
- Delta checked: `git diff ba3c64e..e69b744` touches `README.md` only, +2/-1, and that is the one sentence.

## Required fix check

- Review 3 required README.md:118 to read "The password and name checks apply in each of those phases; a join to an ended game gets `game_ended` before either check runs." The tip has exactly this text, with a line wrap after "either". It lands verbatim.
- Facts kept: the password check and the name check apply in the lobby, `answering`, and `revealed`. The ended-game claim now matches `joinRoom` (`src/lib/game/service.ts:166-169`), which throws `game_ended` before `verifyPassword`.
- Nothing else changed since ba3c64e. Every other sentence was approved in review 3.

## Blocking findings

None.

## Acceptance criteria

All pass, unchanged from review 3. Criterion 4, the one that failed there, now passes.

## Non-blocking notes

The two notes in review 3 (the `skipRound` wording at README.md:121-122, and `game_ended` being reported before the password check) still stand and are optional.

## Coverage

- Delta only, per the manager's instructions. No lint or UI inspection was run, because the delta is a one-sentence README change.

## Verdict

verdict: APPROVE
tip: e69b7443126b52d90df8618264a5ea2534f8fd99
