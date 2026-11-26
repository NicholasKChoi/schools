# SCH-023 ticket author report 3 (re-spec 1)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-023-fun-phrase-per-schooled-group.md

## Summary

The ticket is "Give each schooled group on the reveal a fun phrase picked from a fixed list". It is a web-app Chore, Milestone none, Risk standard, about 60 LOC, and depends on SCH-022. Re-spec 1 folds in all four gaps from reports/SCH-023-spec-gate-2.md and the owner's answer to Q23. I read the code at origin/main 23a8d51: `match.ts`, `normalize.ts`, `types.ts`, `service.ts` `storeReveal`, `reveal-view.tsx`, `server-only-boundary.test.ts`, `eslint.config.mjs`, `match.test.ts`, and `limits.ts` id patterns. I read SCH-022 as its file stands and did not edit it.

- **Gap 1 (contract shape).** The phrase is now an optional `RevealEntry.phrase`. Every entry of a schooled run carries the same value, including every no-answer entry. Unschooled entries have none. `RevealView` reads the phrase from the run's entries, so SCH-023 no longer depends on where SCH-022 puts the heading. The criterion now says "same value for every member" instead of "one value per group".
- **Q23.** The SCH-022 end-state paragraph in Scope now says the following:
  - The heading of each answered schooled group is the group's normalized answer value, i.e. `normalizeAnswer` of the members' answers. Every member shares that value because grouping is by it.
  - The heading is never the first player's text and never the host's accepted-answer text.
  - No host accepted-answer text reaches players.
  - The no-answer run keeps its client "No answer" heading.
- **Gap 2.** I dropped the untestable "list holds no accepted answer text" clause and the matching Scope wording. The leak criterion is now a test on the serialized reveal: no `a:`/`n:` key, and no accepted-answer text, matched or unmatched, when no player typed it.
- **Gap 3.** The phrase module starts with `import "server-only"`, is added to `MATCHING_MODULES` in `server-only-boundary.test.ts`, and stays off the eslint shared-file list. A new criterion requires that the boundary test fails when the marker is dropped or a client file imports the module. Scope also says to keep the list's name and the `describe` titles accurate for every member.
- **Gap 4.** The seed must be unambiguous. A criterion requires distinct seeds for triples that collide under bare concatenation, and a no-answer marker that differs from every group number.
- **Spec-gate notes.** The service-level two-rooms test now first asserts that the two room ids give different phrases. The poll criterion now targets the stored-once behavior. The view criterion uses phrases that are not on the list, so it catches a client-side pick.

## Lint and searches

- `ticket-lint.py --graph ... --spec /home/choin/git/schools origin/main <ticket>` printed nothing: no errors and no warnings.
- **Test impact search** over `RevealEntry`, `RoundReveal`, `entries:`, `computeReveal`, and `MATCHING_MODULES` in `src/`:
  - Covered by Scope's rule: `match.test.ts`, `service.test.ts` (`expectedReveal`), `server-only-boundary.test.ts`, `reveal-view.test.tsx`, `room-screen.test.tsx`.
  - Stored fixtures that stay as they are because the field is optional: `rules.test.ts`, `src/lib/store/memory.test.ts`, `src/lib/store/redis.test.ts`, `room-store.contract.ts`.
  - The Redis store round-trips the reveal through `JSON.stringify`/`parseStored` with no schema, so an extra optional field passes through unchanged.
- **Docs search:** `README.md`, `AGENTS.md` and `docs/` in the code repo do not describe the reveal. The manager updates the M1 design doc in the state dir.
- **Self-check:** skipped, because Risk is standard and spec-gate runs the checklist.

## Diagrams

None. It is a single-component change outside the core control loop.

## Open questions

None. Q23 is resolved and folded into Scope.

## Overlap and notes for the manager

- **SCH-022 heading for answers that normalize to empty.** SCH-022 is being re-specced at the same time. Under the owner's answer, a group whose answers normalize to the empty string has an empty heading. The existing `match.test.ts` row "answers normalizing to empty" (`"?!"` and `"..."`) is such a group: schooled, group 0. SCH-022's re-spec should say what that heading shows. SCH-023 is not affected, because the phrase is set per group regardless of the heading.
- **SCH-022 leak criterion.** The old SCH-022 criterion 3 banned "the normalized text" from the payload. That is no longer true, because the normalized value is now the heading. SCH-023's leak criterion bans only the `a:`/`n:` key forms and the host's accepted-answer text.
- **No throwaway work.** SCH-023 adds a field next to SCH-022's output and replaces none of it.

## Proposed docs item

Not applicable (Chore).
