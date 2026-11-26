# SCH-022 implementer 14 (rework pass)

Ticket SCH-022, branch sch-022-reveal-group-sections-with-answer-heading, tip 67652377104c587dfd49ac9806a8a07adf6455c0 (base origin/main ccac500), checkout /home/choin/git/schools/.claude/code-factory/worktrees/sch-022-reveal-group-sections-with-answer-heading.

Status: needs_review

No `origin/<branch>` ref existed in the checkout, so no own-commit check applied. 52ae3fe stands; two commits added on top (d99ebfb, 6765237).

## Files touched in this pass
- `src/lib/game/types.ts`: `RevealEntry.heading` doc comment now states the empty-readable-form fallback (review's replacement text, verbatim in substance).
- `src/lib/game/match.test.ts`: "keeps accepted-answer text and keys out of the serialized reveal" rewritten: `prompt("Mac and Cheese","Boston","Chicago")`, answers "Macs & Cheeses!" / "mac and cheeses"; first asserts `answerKey(...)` is `a:0` and both entries are `[true, 0]`; then the JSON holds none of `Mac and Cheese`, `mac and cheese"`, `macandchees`, `Boston`, `Chicago`, `a:`, `n:`.
- `src/components/room/reveal-view.test.tsx`: the two separate row assertions (`rows[1]`, `rows[2]`) merged into one `expect(rows.slice(1, 3)).toEqual(["MiaPizza", "BobPIZZA"])` so a break reaches it.
- No production code changed in this pass.

## Doc claims
- `types.ts:RevealEntry.heading`: "the readable form of the group's first member's answer, or that member's answer text when the readable form is empty; the same on every entry of the group. Absent on unschooled and no-answer entries, and on reveals stored before it existed." True per `match.ts:computeReveal` (`heading = readableAnswer(first) || first`, set only in the loop over `schooled` answered entries; unschooled and no-answer entries never get the property).

## Tests
`npm test`: 31 files, 756 passed, 58 skipped (pre-existing skips). `src/lib/game` + `src/components/room`: 19 files, 474 passed. No pre-existing test assertions edited in this pass (the earlier pass's edits to named tests stand).

## Mutation checks
Run in scratch `mutate-sch-022` (made from the branch at tip 6765237, nothing uncommitted in the task checkout, so nothing to copy). Provisioning: `npm ci` via run.sh. `tree-record.sh` on the task checkout before (after first commit) and after the scratch was removed: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, match. Every break reset with `git checkout -- src` and `git diff --exit-code` (rc 0). Scratch removed.

normalize.test.ts
- `normalize.ts:words` drop `.replace(/&/g, " and ")` vs "is non-empty when normalizeAnswer is": fails line 71 `expected '' to be 'and'`.
- `normalizeAnswer` filters out "and" words vs same test: fails line 72 `expected '' not to be ''` (the `normalizeAnswer("&")` assertion, line 71 passes).
- `normalizeAnswer` returns `|| "x"` vs "is empty exactly when" table (4 rows): fails line 66 `expected 'x' to be ''` (the `normalizeAnswer` assertion; the `readableAnswer` one is untouched).

match.test.ts, "keeps accepted-answer text and keys out of the serialized reveal"
- `answerKey` always returns `n:` form: fails line 245 `expected 'n:macandchees' to be 'a:0'`.
- `schooled: groupSizes[group] > 2` (rejected: two-member group not schooled): fails line 246, `[[false,0],[false,0]]` vs `[[true,0],[true,0]]`.
- heading = the matched listed text (the realistic leak, `prompt.answers[index.get(normalizeAnswer(first))].text`): fails line 252 `not to contain 'Mac and Cheese'`.
- heading = readable form of the listed text: fails `not to contain 'mac and cheese"'`.
- heading = strict `normalizeAnswer(first)`: fails `not to contain 'macandchees'`.
- heading = `answers[1].text`: fails `'Boston'`. heading = `answers[2].text`: fails `'Chicago'`.
- heading = `answerKey(first, index)`: fails `'a:'`. heading = `n:` + readable form: fails `'n:'`.
(Each loop item has its own break; all fail at line 252 on that item.)

match.test.ts, "is present only on schooled answered entries"
- final order `[...unschooled, ...schooled, ...unanswered]`: fails line 232 (playerId order precondition).
- heading also set on unschooled entries: fails line 233 (`"heading" in e` flags).
- heading set on no-answer entries: fails line 233 (last flag).
- heading = raw display text: fails line 234 (values `'Taco'` vs `'taco'`).

match.test.ts, whole-reveal test ("returns the round index...")
- heading = raw display text: fails the `toEqual` (line 186).
- heading = `answerKey` form: fails the leak loop line 184 `not to contain 'n:kilimanjaro'`.

reveal-view.test.tsx, "renders one section per schooled group..."
- prompt rendered as `h3`: fails line 66 (no level-2 heading).
- `sameRun` always false (split per row): fails line 68, 3 sections vs 2.
- heading text ignores `heading` (uses `answer`): fails line 71 `'Taco'` vs `'taco'`.
- names reversed for answered runs: fails line 72.
- marker rendered twice on answered runs: fails line 73.
- extra paragraph repeating answers in the section: fails line 74 `not to match /tacos|Taco/`.
- no-answer heading text "Nobody": fails line 76.
- no-answer run renders no names: fails line 77 `[] vs ['Eve']`.
- no-answer run marker twice: fails line 78.

reveal-view.test.tsx, "renders an unschooled entry..."
- `sameRun` also joins by lowercase answer text (the rejected regroup-by-text alternative; group still compared): fails the merged `rows.slice(1,3)` assertion (`'MiaPizzaBobPIZZA'`).
- empty `<h3 />` in the unschooled branch: fails the headings-list assertion (line 86).
- extra `Schooled!` outside the rows when an unschooled entry exists: fails the count-2 assertion (line 87, 3 vs 2).

reveal-view.test.tsx, "falls back..." : fallback `heading ?? ""`: fails line 94 (no heading named "Taco").

reveal-view.test.tsx, no-answer tests
- no-answer run takes the unschooled branch: "neighbouring" fails line 113 (0 sections vs 1).
- no-answer null `sameRun` false (rejected: no grouping): "neighbouring" fails line 113 (2 sections).
- run renders only its first name: "neighbouring" fails line 114 `['Nia']` vs `['Nia','Ned']`.
- section heading as `h4`: "lone" fails line 122 (no level-3 heading). Heading text "Nobody": fails line 122 `toBe('No answer')`. No names: fails line 123. Marker twice: fails line 124.

room-screen.test.tsx
- extra `Schooled!` marker when the run has more than one name (Ann/Bob group): "maps revealed..." fails line 304 (2 vs 1) and "maps ended..." fails line 314 (2 vs 1).

Earlier-pass breaks (implementer-9: join(""), singularize, article strip, "x" for empty in `readableAnswer`, heading strict/raw/no-fallback/later-member/key/listed-text, reveal-view role="none", no fallback, marker removed, answer per name, unschooled as section, no-answer heading emptied) were not re-run; they stand as recorded there.

## Acceptance criteria 8, 9, 10 (this pass)
Criterion 8: the leak test now has the required setup, precondition and a break matching the realistic leak (heading = matched listed text), which fails on it. Criterion 9 (doc comment fallback) done. Criterion 10 (every assertion has a recorded break): above; I added no pure-precondition deletions because each precondition now has a break that reaches it.

## Codegen, build, lint
No codegen configured. `npm run lint` and `npm run typecheck` clean, `npm run build` succeeds.

## Invariants
Unchanged from the prior pass: heading derived only in `computeReveal` from the first member's own answer; no prompt answer text or key reaches the reveal (now tested with a listed-matching group); client does no normalization.

## Unverified assumptions added
None.

## Out-of-scope findings
Review's non-blocking notes remain unaddressed (no `break-words` on long headings; heading loop placement in `match.ts`; mixed `Array.from`/`querySelectorAll` styles in the test; reveals stored before the no-answer change render a no-answer player's name with no text). Manager still owes the M1 design-doc updates listed in the ticket Scope.
