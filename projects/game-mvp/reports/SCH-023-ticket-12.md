# SCH-023 ticket 12 (re-spec 5)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-023-fun-phrase-per-schooled-group.md

## Summary

SCH-023 "Give each schooled group on the reveal a fun phrase picked from a fixed list" (web-app, M2 / M2.1, standard risk, about 60 LOC, depends on SCH-022, which is integrated). Re-spec 5 folds in the spec gap from review 11. The Type changes from Chore to Feature, because the ticket adds a phrase the owner sees in `reveal-view.tsx` and requires a change to a pre-existing `toEqual` in `match.test.ts`. As a Feature, acceptance-test now applies. Source now says "BACKLOG.md item" instead of "chore". The Scope opening now describes SCH-022's reveal sections and the optional `RevealEntry.heading` (checked in `src/lib/game/types.ts` at origin/main 5f633a8) as the base, replacing the "not yet integrated" wording. The reveal-view bullet's "as it does after SCH-022" became "as it does at the base".

The 14 acceptance criteria are unchanged, so none carries a `(respec 5)` tag. They cover: a deterministic pick, an unambiguous seed, a pick that depends on room, round, and group, the same phrase across a group, both lists clean, the module server-only, the real room id passed in `storeReveal`, a stable phrase across polls, the RevealView placement, a stored reveal without a phrase, no matching changes, no phrase derived from answers, no leak in the serialized reveal, and the invariants.

The four mutation-record findings in review 11 were left out of the ticket, as directed; they are implementer rework. Re-spec 5 notes that branch `sch-023-fun-phrase-per-schooled-group` at 6c84668 stands in full.

## Diagrams

None: one component, outside the core control loop (unchanged).

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/schools origin/main`: no errors, no warnings.

Standard risk, so spec-gate runs the self-check. No new search was needed: Scope's files, tests, and doc sites are unchanged. Only the type and the base wording changed.

## Open questions

none

## Overlap

None new. SCH-025 depends on SCH-023 and will use `REJECTED_PHRASES` and the `"rejected"` marker, as before.

## Cleanup

No scratch checkout was created.
