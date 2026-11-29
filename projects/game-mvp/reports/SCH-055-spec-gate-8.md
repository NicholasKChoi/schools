# SCH-055 spec-gate 8 (re-spec 2 check)

Ticket: `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-055-pack-picker.md`. Base `origin/main` after `git fetch`. Lint printed one warning (`review-only` on the README criterion) and no errors.

## Checked against re-spec 2

- Pack API specs at base: `e2e/packs-api.spec.ts` has the `configured` const read from `process.env`, the 503 test "an unset or blank PACKS_PASSWORD is 503 packs_unavailable whatever password is sent" with its `test.skip`, and two per-test skip guards with `configured!` assertions. `e2e/packs-classics.spec.ts` has the describe-level skip guard and `configured` used in `unlockedPacks` and the wrong-password test. Every item in Scope's deletion list exists and matches the ticket's wording.
- The id list `["classics"]` and the test name "holds exactly one pack" are in both specs. Leaving them to the base at merge time is a coherent rule against SCH-054, with no stale count.
- `playwright.config.ts` `webServer.env` exists and holds only the four store variables, so adding `PACKS_PASSWORD` fits.
- The 503 unit tests named, `src/app/api/packs/route.test.ts` and `src/lib/packs/unlock.test.ts`, exist at base, so the 503 path stays covered.
- Search for other `PACKS_PASSWORD` readers found only README line 88 (SCH-051 text, which Scope places the new statement beside), the two specs, and the packs source. No other test or doc depends on the unset-password case.
- README: "Browser tests" at line 18 and the in-memory store statement at line 34 are the sites Scope edits.
- Item 16 (high risk): each hotspot has a test that fails on a break. The pure replacement function covers ids and `removedIds`. The exact-keys `createRoom` test plus the server-only-boundary test cover the pack-content boundary. The Enter default-prevented unit test plus the e2e no-submit check cover Enter. The pending-disabled criterion covers the draft case. The respec-2 criterion on own-line breaks for the spec's assertions covers the e2e side.
- Item 17: the retried-Enter "setup only" rule is scoped to this one spec and is not a rule exception against a stated rule elsewhere.
- Items 1 to 15 hold as in spec-gate-4. The re-spec added no new contract, risk, size, or invariant concern. Size is 170 LOC business code, with the spec edits being deletions.

## Notes

- The README criterion's `review-only` lint warning stands: it is doc text no test can run.
- SCH-054's rework wording that the two pack specs "skip without" `PACKS_PASSWORD` goes stale once this merges (ticket-7 already notes it). It does not block this ticket.
- No spec gaps found.

## Verdict
verdict: READY
