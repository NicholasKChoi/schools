# SCH-049 review 3

Branch sch-049-merge-suggestions-spec-fix, tip d5b6edb680487fc68467863505efcec92c9bb1df, base origin/main. Type Bug, test-only, risk low.

## Blocking findings

None.

## Acceptance criteria

1. Passes in full / fails at base: pass by record. The implementer ran the file (6 passed) and ran the named test at base 88b16f3c, where it failed at spec:84 with `reading 'entries'` of null. I ran no acceptance test.
2. Correction assertion: pass. `expect(listed.corrections).toEqual({ Player1: "krillion" })` at spec:91 fails when `krillin` is swapped for `plankton`. This is recorded in the implementer's mutation table.
3. No `suggestions` key and same group: pass. spec:92 checks the key, spec:95 checks Player1 and Player0 share a group, and spec:96 checks Player2 does not. The rejected alternative (the corrected answer stored as something other than the entry) is recorded as failing at spec:95.
4. Other tests keep their assertions and titles: pass. The diff touches only `playRound` and the named test. The first test still gets its pair with no listed entry, because `corrections` is only filled when a suggestion comes back.
5. No product code changes: pass, since the diff is one e2e file. `npm run lint` and `npm run typecheck` ran clean in the task checkout. I did not rerun `npm test` and rely on the implementer's record.
6. Invariants: none touched. No product code changed.

## Mutation-record check

`mutation-items.sh` lists 5 items: spec:40, 41, 91, 95 and 96. The implementer's table has a failing row at the item's own line for each. The Bug regression record is present: base failure on `reveal` null, which is the named bug.

## Checks

- Contract: scope and Out of scope respected. No shared helper module, other specs untouched, test titles unchanged. The entry count of 3 is pinned.
- Hygiene: no ticket ids or factory pointers, and no comments added.
- Conventions: `playRound` is changed in place. The two `byName` lookups match the style of the later tests in the same file (spec:113-116). The `send` helper removes the duplicated post.
- Correctness: `"suggestion" in body` matches the `SubmitAnswerResult` union. The resubmit asserts status 200 and no second suggestion, so the setup now tells a stored answer from a correction.
- Bot: REPO.md has no `reviewBot` block, so skipped.
- UI inspection: not applicable (no UI change).

## Non-blocking notes

- `.json()` is called on the first response before any check of its status. If the status were not 200, the status assertion fails first, so there is no hidden problem.

## Coverage

Reviewed `e2e/merge-suggestions.spec.ts` in full, the ticket, the implementer report, REPO.md, LESSONS.md and spec-checklist.md. LESSONS.md has no entries. The REPO.md checklist's Every-diff steps concern Next.js APIs and client files, which this diff does not touch. The App UI section's Paths do not match. I did not run acceptance, mutation or unit tests.

## Verdict
verdict: APPROVE
tip: d5b6edb680487fc68467863505efcec92c9bb1df
