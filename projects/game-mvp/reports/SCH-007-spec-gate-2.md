# SCH-007 spec gate (report 2)

Verdict: NEEDS_SPEC

Method: fetched origin; read the ticket, design/M1.md (lines 1-546, which hold Modules, Contracts, and Behavior rules), the SCH-004 ticket, PROJECT.md, TASK-GRAPH.md, REPO.md, INVARIANTS.md, and CONTEXT.md. ticket-lint.py printed no errors or warnings. SCH-004 is `draft` with no branch, so `types.ts`, `limits.ts`, and the `server-only` alias do not exist yet. Names and shapes were checked against the SCH-004 ticket and the design. No scratch checkout was needed.

Checked and fine: the export names and signatures match design Modules and "View input"; the id alphabet has 31 characters and matches `ROOM_ID_PATTERN` and `PLAYER_ID_PATTERN`; the 248 rejection threshold is right; the invariants listing, risk `high`, `On merge: none`, the diagram, the docs claim, the existing-tests claim (only `harness-fixture.test.tsx`), and no overlap with other tickets all hold.

## Gaps

1. **Untested hotspot (item 16)** - Acceptance criterion "Review confirms `verifyPassword` and `verifyToken` compare with `timingSafeEqual` on equal-length buffers and check lengths first" is met only by a reviewer reading the code.
   - Why it matters: the auth ordering of the "Room password gates the room" invariant rests on these two functions. tech-lead returns NEEDS_SPEC for a hotspot with no failing test.
   - Fix: make it testable. A test partially mocks `node:crypto` (`vi.mock` with `importActual`, or a spy) so `timingSafeEqual` is observable. It asserts the following.
     - `verifyToken` and `verifyPassword` call it with two buffers of equal length.
     - The result is the mock's return value: when the mock returns `false` for equal strings, verify returns `false`.
     - A wrong-length `tokenHash` or `stored` returns `false` without calling it, or without it throwing. The real function throws `RangeError` on unequal lengths.
   - Also require that the length check uses the decoded buffer lengths. Replacing `timingSafeEqual` with `===` or `Buffer.equals` must fail a test.

2. **Testable criteria / ambiguity (item 2)** - The criterion for the `crypto.getRandomValues` stub does not say which `crypto` object is stubbed or when it is read.
   - Why an implementer would guess: Scope says "`node:crypto` and `crypto.getRandomValues`". An implementer could use `import { webcrypto }` or `randomFillSync` from `node:crypto`, or capture the function at import. A stub on `globalThis.crypto.getRandomValues` then never fires, and the bias test passes or fails for the wrong reason.
   - Fix: state "call the global `globalThis.crypto.getRandomValues`, looked up at call time, filling the array it is given". The test stubs it with `vi.spyOn(globalThis.crypto, "getRandomValues")`. The stub fills the passed array, so the number of bytes requested per call stays the implementer's choice.

3. **Search criterion over code (item 2)** - "`rules.ts` imports no `node:` module (checked by review against the diff)" and "both files start with `import "server-only"`" are code searches.
   - Why: only doc and comment wording may be proven by search. Removal or absence of code is proven by a test or the typecheck.
   - Fix, either of these:
     - Drop the `node:` clause. Purity is already shown by the `rules.ts` tests, which call every function with fixed inputs and compare deep-equal results with the input unmutated.
     - Add a test that reads `rules.ts` and fails on a `node:` import, with `server-only` checked the same way.
   - `server-only` itself cannot fail under the stub alias, so it can stay a review item. Name it as the one review-only check and justify it.

4. **Ambiguity in `verifyPassword` (items 2 and 13)** - "over-long (> `PASSWORD_MAX_LEN`)" does not say whether the length is measured before or after `trim().toLowerCase()`. The design's Password rule measures after trim.
   - Why an implementer would guess: a padded 64-character password such as `"  "+64 chars` is valid on create but over-long if raw length is checked. Whether an explicit guard exists at all is also unstated; the design says only that the input "cannot equal". An explicit guard also keeps scrypt off huge inputs.
   - Fix: state "the length after trim is compared to `PASSWORD_MAX_LEN` and `0`, before scrypt runs". Add a test row for a value whose trimmed length is exactly `PASSWORD_MAX_LEN` and which has surrounding whitespace, which verifies against its own hash.

## Notes (non-blocking)

- PROJECT.md Open questions still carries a TODO for "timer length, and whether the host sets it per room". The design has decided it with `TIMER_OPTIONS` and a per-room `timerSeconds`. Clean this up in PROJECT.md; the ticket takes `timerSeconds` as input and is unaffected.
- The "any prompt text other than `round.prompt`" assertion in the visibility test is trivially true, because `ViewInput` carries no other prompt text. It is harmless, but the real leak guard is the whole-view `toEqual`.
- The `startRound` criterion "never a host id" cannot fail by itself: `players` never holds the host, because the host has no `PlayerRecord`. The assertion that `playerIds` equals the sorted passed players covers the case.
- The ticket states scrypt parameters as the implementer's choice, which matches the design's "Left to tickets". Scrypt's default maxmem accepts the default N=16384. A larger N needs a `maxmem` option, which is worth knowing.
