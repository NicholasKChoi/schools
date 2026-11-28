# SCH-050 review 3

Tip reviewed: 442438a6e7d21ca3160a9dee1132f0c3c314cc2f (base origin/main). Docs check, full branch.

## Blocking findings

None.

## Acceptance criteria

1. Pass. The submit-time claims match `service.ts:388-389` (`suggestEntry` runs before the store write and returns `{ suggestion }`) and `suggest.ts`. A listed name returns null, so it is stored as typed. The alias hit uses `targets.find`, which gives the lowest index. The closest form wins on a strict `<` while iterating in entry order, so ties go to the lower index. `fuzzy.ts` `maxEdits` returns 0 below 4 characters, so very short answers are never close, and the allowance grows with length.
2. Pass. `round-view.tsx:101` sends `suggestion.to` when the text equals `suggestion.from`. Line 154 renders `from -> to`. `onChange` (line 149) clears the suggestion. The entry name normalizes to a listed name, so it is stored.
3. Pass. The suggestion carries `answer.text` of one entry only.
4. Pass.
   - `match.ts` `closePairs` pairs only groups with `!head.listed`, and `listed` is `index.has(normalized)` over names and aliases.
   - `rules.ts` `viewReveal` deletes `suggestions` for everyone, and `hostSuggestions` returns them only for the host in the `revealed` phase.
   - The same function drops pairs already in one merge cluster and pairs whose group has all members rejected.
   - `MergeSuggestions` is the host's merge or ignore control, so nothing merges without the host.
5. Pass. The README quotes no threshold, count, or line number. The closing sentence only says where the thresholds are tuned.
6. Pass. `git diff --name-only origin/main...HEAD` lists only `README.md`.
7. Pass. See invariants below.

## Invariants touched

- No answer shown before the reveal: holds. Nothing under `src/` changed, and the doc matches the code.
- Room password gates the room: holds. No code change.
- One server-side matching function: holds. The doc says sameness stays with the server's matching function plus the host's ops.
- Prompts stay hidden until played: holds. The doc says only one entry name is returned, and that matches the code.

## Bot reconciliation

Not run. This check was scoped to the Docs check. Lint is not applicable to a README-only diff.

## Non-blocking notes

- "the player has not answered yet" is accurate. The suggestion path returns before `store.submitAnswer`.

## Coverage

Reviewed `README.md` (new section, 30 lines) against `service.ts`, `suggest.ts`, `fuzzy.ts`, `match.ts`, `rules.ts`, `round-view.tsx`, and `merge-suggestions.tsx`. I did not read REVIEW.md, INVARIANTS.md, or spec-checklist.md in full. No UI inspection (docs only). The `Every diff` checklist items concern Next.js code and do not apply to this diff.

## Verdict
verdict: APPROVE
tip: 442438a6e7d21ca3160a9dee1132f0c3c314cc2f
