# Simplify batch SCH-015, SCH-016

## sch-015-http-api-route-handlers (trimmed)

Invoked /simplify via the Skill tool in the task checkout. I reviewed the diff directly instead of launching the four cleanup agents (the diff is small).

- Fixed: removed the test "a player advancing from answering gets 400, not not_host" in `src/app/api/rooms/api.test.ts`. The row "advance, from answering" in the body-validation table already sends the same request with the player's credentials against an existing room, so the test could not fail on its own.
- Fixed: added a missing space in `VIEW_KEYS` in the same file.
- Skipped: factoring the shared try/catch and auth parsing out of the five route handlers. It would move code the ticket does not call for.
- `npm test`: 27 files passed, 683 tests passed, 58 skipped.
- Committed locally; nothing pushed.
- Old tip: a1ab7f46d0832c06b0d0443af7ef9e526d62c76e
- New tip: 686d519b701b3218c86aa549af382c070988ecc5

simplify-proof: sch-015-http-api-route-handlers commit 686d519b701b3218c86aa549af382c070988ecc5

## sch-016-room-screen (skipped trim)

Not trimmed; no member work done. Tip unchanged: 036f7ab1b9ab052d4f0573c166d3ac09b2d46d18
