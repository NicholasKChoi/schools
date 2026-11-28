# SCH-040 implementer (7), rework 1

- Branch `sch-040-aliases-and-fuzzy-closeness`, tip `03e0a2f453007bafb3f4df050b543285ffe3d68a` (on top of 3cdebd4), checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-040-aliases-and-fuzzy-closeness`.
- Status: **needs_review**

`checkout.sh task` reused the checkout at the same tip (3cdebd4); no sync, so no own-commit check was needed.

## Files touched
- `src/components/create-room-form.tsx`: `errorText` `<p>` class gains `break-all`.
- `src/components/create-room-form.test.tsx`: the too-long test now asserts the two exact messages and that the error `<p>` class contains `break-all`; `tooMany`, its `cleanup()`, and the `not.toBe`/`not.toMatch` lines are gone.
- `src/lib/game/parse-answer-lines.test.ts`: over-limit alias row built from `MAX_ALIASES_PER_ENTRY + 1`; the round-trip rows run over `cases` without the empty input.
- `src/lib/game/schemas.test.ts`: deleted the valid "entry with aliases" row.

## Required-fixes checklist (all ticked in substance)
1. `break-all` added to the field error `<p>`, with a class assertion in the test.
2. Alias row from `MAX_ALIASES_PER_ENTRY + 1`.
3. Empty-string round-trip row dropped; two breaks recorded below.
4. Schema row deleted.
5. `aliases: undefined` break recorded.
6. Break naming every entry recorded.
7. Exact-string checks added; breaks recorded.

## Tests
- `vitest run src/lib/game src/components/create-room-form.test.tsx`: 15 files, 729 passed (731 before, minus the deleted schema row and the empty round-trip row).
- Full `npm test`: 37 files, 1296 passed, 58 skipped.
- `npm run lint`: clean. `npm run typecheck`: clean. `npm run build`: passes. No codegen command is set.
- No acceptance spec was added or edited, so none was run.
- The 375 px page overflow was not re-measured in a browser. jsdom has no layout, so the test pins the `break-all` class the review named. Review's 375 px check is the visual confirmation.

## Pre-existing tests edited
- `create-room-form.test.tsx` "shows a different message for an alias or name that is too long": exact strings replace `toContain` and the two `not` checks, as the Rework 1 checklist directs.
- `parse-answer-lines.test.ts` row "more aliases than the limit...": input built from the constant, same expectation.
- `parse-answer-lines.test.ts` "is undone by parseAnswerLines": filtered to non-empty inputs.
- `schemas.test.ts`: the "entry with aliases" row deleted (checklist item 4).

## Doc claims
None added or changed.

## Mutation checks
All ran in the `mutate-SCH-040` scratch (branch at 03e0a2f, `npm ci` with a scratchpad cache; no codegen set; no acceptance spec). Each break was reset with a file restore and `git diff --stat` came back empty. The scratch was removed. `tree-record.sh` on the task checkout before the scratch and after removal: clean status, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, matching.

- `parse-answer-lines.ts` `formatAnswerLines` `.join("\n")` -> `.join(" | ")`: 7 failures in `parse-answer-lines.test.ts`. The join test failed with `'New York | NYC | NY | Ohio | A'`. The round-trip rows for design sample, whitespace-only lines, CRLF, duplicates, design sample with aliases and CRLF with aliases failed too. This is the alternative separator written as a working implementation.
- `formatAnswerLines` `answers` -> `answers.slice(1)`: 18 failures, including the join test (`'Ohio\nA'`) and every single-entry round-trip row (for example "edges trimmed": `[]` against `[{text:"New York"}]`).
- `parseAnswerLines` aliases `.slice(0, 5)`: fails "more aliases than the limit kept for the schema to reject" alone.
- `parseAnswerLines` returning `{ text: name, aliases: aliases.length > 0 ? aliases : undefined }`: fails the `Object.keys` assertion in "sends aliases after | and no aliases key..." (`['text','aliases']` against `['text']`). The `toEqual` before it passes. The payload test with the key loop fails too.
- `describeAnswerIssue` `name` = every entry joined with ", ": "names the entry when it has more aliases than allowed" fails on `not.toContain("Ohio")` (received `"Ohio, New York" can have at most 5 aliases.`), so `toContain("New York")` passed first.
- `describeAnswerIssue` final return replaced by the alias-count message: the `longAlias` exact check fails (received `"New York" can have at most 5 aliases.`).
- `describeAnswerIssue` `if (entryKey === "text") return` the entry-count message, placed before the alias branch: `longAlias` passes and the `longName` exact check fails (received `At most 250 accepted answers per prompt.`).
- `errorText` class without `break-all`: the class assertion fails (`'text-sm text-red-700 dark:text-red-400'` does not contain `break-all`), after both exact checks pass.

## Invariants
Unchanged. This pass changed only a Tailwind class and tests.

## Unverified assumptions added
None.

## Out-of-scope findings
None.
