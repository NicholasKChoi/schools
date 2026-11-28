# SCH-040 ticket report 9 (re-spec 2)

File: `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-040-aliases-and-fuzzy-closeness.md`

## Summary

SCH-040, "Add aliases to accepted answers, the fuzzy closeness functions, and the new prompt and entry limits" (web-app, M3, standard risk, about 150 LOC, no dependencies). This re-spec changes one thing. The `(rework 1)` criterion allowed either `break-all` or `wrap-anywhere`. It is now a `(respec 2)` criterion that requires `wrap-anywhere` on the shared field error `<p>` and forbids `break-all` there. A long unbroken entry name must wrap with no horizontal scroll at 375 px, and ordinary words in any field error must never split mid-word at 375 or 1280 px. The create-form test of the too-long message asserts that the error paragraph's class contains `wrap-anywhere` and does not contain `break-all`. The implementer records the break "class removed from the error `<p>`". Scope gained a bullet under `create-room-form.tsx` that requires `errorText`'s `<p>` to use `wrap-anywhere` and gives review 8's reason. All other criteria are unchanged.

`## Re-spec 2 - 2026-11-27` lists the single fix the implementer makes on the existing branch at 03e0a2f:
- `src/components/create-room-form.tsx` `errorText`: `break-all` -> `wrap-anywhere`.
- `src/components/create-room-form.test.tsx`, test "shows a different message for an alias or name that is too long" (branch line 256): `toContain("wrap-anywhere")` plus `not.toContain("break-all")`.
- Record the break.

The rest of the branch passed review 8 and still stands.

I left the line numbers out of the criterion on purpose, because ticket-lint flags criteria that pin `file:line`. Scope and Re-spec 2 point to the code by file and symbol.

## Searches

`git grep "break-all|wrap-anywhere"` over `src`, `e2e`, `README.md` and `docs` at 03e0a2f found three sites:
- `create-room-form.tsx:205` (changed by this ticket)
- `create-room-form.test.tsx:256` (changed by this ticket)
- `room/lobby-view.tsx:57`: a `<code>` room-link token where `break-all` is correct. It is not a field error and is out of scope.

No doc describes the class.

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/schools origin/main <ticket>`: no errors, no warnings.

## Diagrams

None. This is a single-component change, and the ticket keeps its "no diagram required" line.

## Open questions

none

## Overlap

None found.
