# SCH-005 spec gate 3

Ticket: tickets/SCH-005-answer-normalization-and-matching.md (base origin/main; SCH-004 not integrated, read as its ticket)

**Verdict: NEEDS_SPEC**

ticket-lint: exit 0, no errors, no warnings.

## Gaps

1. **Acceptance criteria (the `server-only` / no-client-import criterion) and item 16 (untested hotspot, high risk)** - The criterion "`normalize.ts` and `match.ts` each begin with `import "server-only"` ... a leftover reference ... from a `"use client"` file does not exist ... (checked by review against the diff)" is met only by a reviewer reading the diff. This is the "One server-side matching function" invariant, which is where a defect does the most damage (a client importing the matcher, or the marker dropped). No test fails when it breaks: SCH-004's Vitest alias resolves `server-only` to an empty stub, so deleting the import still passes `npm test`, lint, tsc and build. Also, a criterion that is a plain search over code is a gap by item 2. An implementer has no concrete check to write. Proposed fix: add a Vitest test (node environment) that (a) reads `normalize.ts` and `match.ts` and asserts the first statement of each is `import "server-only"`, and (b) walks `src/**/*.{ts,tsx}`, finds files whose first statement is `"use client"`, and asserts none of them imports `@/lib/game/normalize`, `@/lib/game/match`, or a relative path to them (one level of imports, or transitive if cheap). State the mutation check: removing the `server-only` import from either module, or adding a `"use client"` file that imports `normalize`, fails the test. Replace "checked by review" with that test. (This also protects the later ticket SCH-013 and the client tickets.)

## Notes (non-blocking)

- Checked the sample rules against the algorithm by hand: `Beatles` -> `beatl`, `Shoes` -> `sho`, `Glasses` -> `glass`, `Cherries` -> `cherry`, `Macy's` -> `macy`. The `Bus`/`Buses` example for the single-pass check holds (`bus` -> `bu`, `buses` -> `bus`, and a second pass gives `bu`), so it can fail.
- The ES2017 claim holds: `\p{M}`, `\p{L}`, `\p{N}` with the `u` flag pass `tsc --target ES2017 --strict` (I ran it).
- Types and names (`Prompt`, `PlayerRecord`, `RoundReveal`, `RevealEntry`, `normalizeAnswer`, `buildAnswerIndex`, `answerKey`, `computeReveal`) match design/M1.md Contracts and SCH-004's Scope. SCH-004 adds the `server-only` alias and `src/test/server-only-stub.ts`. The `server-only` package is not installed; side-effect imports are not resolved by tsc and Next aliases it, as SCH-004's context says.
- The criterion that the result holds no `a:`/`n:` key text and no accepted-answer list: the test must pick listed accepted answers that no player gave (and a player answer that is not a listed text), otherwise the reveal legitimately contains the listed text and the check cannot be made meaningful. Worth one clause in the criterion.
- Risk `high` is right (invariant-guarded behavior). Dependencies, Diagrams, On merge (`none`), Unverified assumptions (`none`, pure code), Docs, input validation (no trust boundary), open questions (`none`), and overlap with other tickets (SCH-013 only calls these) all check out. Existing tests: only `harness-fixture.test.tsx` exists at base, unaffected.
