# SCH-005 spec gate 5

Ticket: tickets/SCH-005-answer-normalization-and-matching.md (base origin/main; SCH-004 not integrated, read as its ticket)

**Verdict: READY**

ticket-lint: exit 0, no errors, no warnings.

## Gaps

None. The gap from gate 3 (server-only / no-client-import invariant checked only by review reading the diff) is closed by respec 2: `src/lib/game/server-only-boundary.test.ts` asserts the first statement of both modules and runs a table-tested client-import checker over `src/`, with a stated mutation check for each break.

## Checks

- Grounded scope: `src/lib/game/` does not exist at base; all new files are marked new. `types.ts` and the `server-only` Vitest alias come from SCH-004's Scope (confirmed in its ticket). Base has `vitest.config.mts`, only `harness-fixture.test.tsx` as a test, tsconfig target `ES2017`.
- Contracts: `normalizeAnswer`, `buildAnswerIndex`, `answerKey`, `computeReveal`, `AnswerIndex`/`RevealInput`, `RevealEntry` fields, and the entry order and group numbering all match design/M1.md Normalization, Matching, and Contracts. The totality of `answerKey` for `""` matches the design (line 386).
- Hand-checked the algorithm against the samples: `Beatles` -> `beatl`, `Shoes` -> `sho`, `Cherries` -> `cherry`, `Glasses` -> `glass`, `Macy's` -> `macy`. The `Bus`/`Buses` single-pass pair holds (`bus` -> `bu`, `buses` -> `bus`, and a second pass makes them equal), so that test can fail.
- Hotspots (high risk): grouping and key choice, entry order and numbering, the empty-key case, no leak of key or accepted list, and the server-only boundary each have a criterion naming a test that fails on the break. None rests on review reading.
- Invariants, risk, On merge (`none`), Unverified assumptions (`none`, pure code), Docs (README is setup only), input validation (no trust boundary), open questions (`none`), and overlap (SCH-013 only calls these modules) check out. Item 17: no exception clause is added against a rule stated elsewhere.
- The eslint override SCH-004 adds covers only its five shared files, so `import "server-only"` in these modules does not trip lint.

## Notes (non-blocking)

- The boundary checker's transitive coverage is "only if cheap", while design/M1.md line 59 says "transitively". The real `server-only` package makes `next build` fail when a client bundle reaches a marked module, and the first-statement check keeps the marker in place, so a transitive import is still caught by `npm run build`. The implementer could still add the transitive walk.
- The boundary test's own source contains `"use client"` and the alias strings in its in-memory rows. Its first statement is not a directive, so the on-disk scan does not flag it, but the checker must read only the first statement, not a substring.
- For the non-Latin-letter row, pick a script whose letters are not `\p{M}`, since NFKD plus mark removal strips combining vowel signs (for example Devanagari). A CJK word or Greek word works.
