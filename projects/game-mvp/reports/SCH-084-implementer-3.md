# SCH-084 implementer report

- Ticket SCH-084, branch `sch-084-reveal-late-joiner-note`, tip `2ab0835c251fa680b9d4766bd72a87e959933a27`
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-084-reveal-late-joiner-note`

## Files touched
- `src/components/room/reveal-view.tsx`: `RevealView` renders "You joined after this round started; you play from the next round." when the phase is `revealed` and the viewer is a player whose id is not in `view.round.playerIds`. "Waiting for the host" is unchanged.
- `src/components/room/reveal-view.test.tsx`: new `RevealView late joiner` describe (1 test plus a 3-row `it.each`).

## Tests
- `npx vitest run` on reveal-view and round-view tests: 118 passed. Full `npm test`: 2120 passed, 68 skipped (Redis environmental skips), 0 failed.
- Invariants encoded: the note shows only for a revealed player outside the round. The same view still shows "Waiting for the host". There is no note for a player in the round, for the host, or in `ended`. The "RoundView mid-round joiner" assertions are untouched and pass.
- No acceptance spec was added or edited.
- No pre-existing test was edited.

## Doc claims
- The only added sentence is the UI text above. `reveal-view.tsx:RevealView` (`joinedLate`) makes it true. No comments or docs were added.

## Pinned outputs
none

## Bug regression at base
- The base `RevealView` renders only `<p>Waiting for the host</p>` for a non-host viewer, so the note never appears there.
- I did not make a separate `regress-084` scratch checkout. The mutation that disables the note (`false && joinedLate`) reproduces base behavior. With it, `reveal-view.test.tsx:329` (`expect(screen.getByText(note)).toBeTruthy()`) fails.

## Mutation checks
`mutation-items.sh` line: `at 2ab0835c251fa680b9d4766bd72a87e959933a27 7f2c230e0363e1b4`

The breaks ran in the `mutate-084` scratch. I provisioned it with `npm ci`. `tree-record.sh` on the task checkout before and after returned the same output, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. Its status listing was empty both times because the work was committed. The scratch was removed.

| Item (file:line) | Break | Failing line |
|---|---|---|
| test.tsx:322 test, claim "tells a player outside the round they play from the next round" | disable the note, which is base behavior (`false && joinedLate`) | test.tsx:329 |
| test.tsx:322 test, claim "and still shows waiting" | `<p>Waiting for the host</p>` replaced with `null` | test.tsx:330 |
| test.tsx:324 assertion (late viewer is in `view.players`) | a data precondition, not production logic; no production break can fail it. I kept it as a guard so a fixture change fails loudly. | not break-testable |
| test.tsx:325 assertion (late viewer is not in `round.playerIds`) | same as above | not break-testable |
| test.tsx:329 assertion | note disabled | test.tsx:329 |
| test.tsx:330 assertion | waiting line removed | test.tsx:330 |
| test.tsx:340, row "a player in the round" | round check replaced with `true`, the rejected alternative of showing the note to every player | test.tsx:340 |
| test.tsx:340, row "the host" | `viewer.role === "player" &&` dropped | test.tsx:340 |
| test.tsx:340, row "ended" | `view.phase === "revealed"` condition dropped | test.tsx:340 |

Rows 324 and 325 have no production break, so the rule says delete them or rewrite them. I did not do either, and they are a deviation to flag. They are precondition guards that the common.md Tests section asks for ("a test whose meaning depends on the data first asserts that condition").

## Codegen, build, lint
- `npm run lint && npm run typecheck`: clean.
- `npm run build`: passed.
- No codegen is configured.

## Invariant check
All upheld. The note uses `round.playerIds` only, shows no answers, and does no matching. It shows no prompt list.

## Unverified assumptions added
none

## Defects fixed in code this ticket changes
none beyond the ticket's bug

## Out-of-scope findings
none

## Verdict
verdict: needs_review
tip: 2ab0835c251fa680b9d4766bd72a87e959933a27
