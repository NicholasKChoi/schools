# SCH-010 review 8 (delta)

- Tip: c1e54713c98420d161855638bf1c1e47c1f4b7ce. Bounced tip: 6909c1c. Both trees are 462534502b93a8ab2ab7c1bf322fe2f4a1308971, so no code or test changed.

## Verdict: APPROVE

## Required fixes from review 6

1. Commit message (text): the body now reads "joinRoom and getRoomView run their checks in a fixed order: room id pattern, room lookup, then the password or session token, so a client without the room's password cannot join or read state." This is the replacement text, with the `createRoom` subject removed. The other facts survive: the fixed order, the three steps, the consequence for a client without the password, and the buildRoomView sentence. Landed.
2. `service.test.ts:202`: implementer-7 records a break at `service.ts:54` (`throw roomNotFound()` to `throw new GameError("invalid_request", ...)`). It reports the pattern-failure test failing at `service.test.ts:72:35` (the code check, reached from L202) with `expected 'invalid_request' to be 'room_not_found'`. The break is the one I directed, the failure is on the named assertion, and the scratch was reset and checked clean. Landed.

## Blocking findings

None.

## Notes

- Delta scope: nothing in the code differs from the tip review 6 covered, so the earlier pass results for acceptance criteria 1-9, the invariants, lint, and conventions stand.
- Review 6's non-blocking notes still apply: the missing distinct-room-ids assertion, and the room id in the `internal` message.
- Not run: lint, tests, and the UI inspection, since the tree is identical and the diff has no UI.
