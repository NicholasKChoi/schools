# SCH-042 review (10)

- Branch: `sch-042-reveal-merge-suggestions`, tip `03aac30b5bdbaeef60d4e767f7ab04021edc79a4`, base `origin/main`.
- Mode: delta, against `b101777e341e346cdb4ef4ad78ddb546f11652d0`, the tip review 8 bounced. I checked that each Required fix landed and that the change touches nothing else.
- Scratch: `worktrees/review-sch-042-reveal-merge-suggestions`, removed at the end.

## Verdict: APPROVE

## Blocking findings

None.

## Required fixes from review 8

1. **ReviewButton (convention): landed verbatim.** `git diff b101777..HEAD` touches one file, `src/components/room/merge-suggestions.tsx` (+7/-10).
   - The hand-written Merge `<button>` is replaced by `<ReviewButton review={review} op={{ type: "merge", groups: [...suggestion.groups] }} text="Merge" label={`Merge ${pair}`} />`, exactly as directed.
   - `ReviewButton` is added to the existing `./review-controls` import. It was already exported at `review-controls.tsx:147`, and that file is not changed.
   - Ignore is unchanged: a plain button with `BUTTON_CLASS`, `aria-label={`Ignore ${pair}`}`, and no `disabled`. `BUTTON_CLASS` stays exported and used.
   - `ReviewButton` renders the same markup as the removed button: `type="button"`, `BUTTON_CLASS`, `aria-label`, `disabled={review.busy}`, `onClick={() => review.send(op)}`. So behavior, accessible names, and busy handling are identical.
   - The implementer's report 9 records the component breaks C1 to C13 and V1 to V9 re-run against the new code. Each one fails on its own check.
2. **`reveal-view.test.tsx:580` precondition (test): resolved.** Report 9 records two breaks that fail it, each on that assertion with `expected null not to be null`:
   - V3: MergeSuggestions not rendered in HostReview's children.
   - V9: the Ignore `aria-label` set to a bare "Ignore".

   The assertion is kept, as the direction allowed.

## Delta scope

- No test file changed in the delta. So the branch-wide test diff is the same as the one review 8 checked, and no test was weakened or deleted.
- No doc or comment sentence was added or changed.
- No other file was touched.

## Spec gaps

None.

## Acceptance criteria

The delta adds or changes no criterion tagged `(rework N)` or `(respec N)`. The Rework 1 section asks only for review 8's two fixes, and both pass (above). Every criterion from review 8 still stands as **pass**. The only code change is a rendering change that produces the same markup, and both component test files pass at the tip (57 of 57, which I ran).

## Invariants touched

- **One server-side matching function**: holds. The client still sends the existing merge op with the raw group numbers, now through the shared button.
- **No answer shown before the reveal**, **room password gates the room**, **prompts stay hidden until played**: hold. The delta does not touch them.

## Mutation record check

- In report 9, every item in the delta's unit has a failing break. That covers the Merge button's op, label, busy state and send-once behavior: C1, C1b, C2, C4, C4b, C10, V5 and V7.
- The `:580` precondition is covered by V3 and V9.
- The server-side breaks in report 7 cover code the delta does not touch, so they stand.

## Linter

`npm run lint && npm run typecheck`: no issues. I ran it in the scratch after `npm ci`.

## Review bot

`REPO.md` has no `reviewBot` block, so this section was skipped.

## Conventions

The finding is resolved: `MergeSuggestions` now uses the same shared helper as `reveal-view.tsx:56`, `:72` and `:96`.

## Correctness

No defects. The `op` object is built fresh on each render, with the groups copied, as it was before.

## UI inspection

Not run. The delta replaces a button with a helper that renders the same element and attributes, so nothing on screen changes. The full inspection in review 8 still applies.

## Bot reconciliation

There is no review bot.

## Non-blocking notes

The two notes from review 8 (on the null rows in `rules.test.ts`, and on the `suggestions: undefined` row) still apply and remain optional.

## Coverage

- Reviewed: `git diff b101777..HEAD` (`merge-suggestions.tsx`), `review-controls.tsx` `ReviewButton`, and `reveal-view.test.tsx:578-590`.
- Read: implementer report 9's fixes and mutation record.
- Ran: lint, typecheck, and the two component test files.
- Not run by me: full `npm test` and `npm run build`. Report 9 records both passing.
